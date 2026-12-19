/* Leitstand – Bäckerei: Uploads des Backshops als eigenständiges Modul OHNE Oberfläche.
   Gehört hinter die Anmeldung (Verwaltung) – NICHT auf die offene Seite baeckerei.html einbinden.

   Herkunft: markt-todo.html – uploadBackshopExcel / parseBackshopMatrix (Frequenz-Excel),
   uploadOrdersatzPdf / extractOrdersatzWithColors / parseOrdersatzLines (Ordersatz-PDF), clearOrdersatz, clearAllBackshop.
   Die Parser sind wörtlich übernommen. Die Schreibfunktionen haben denselben Ablauf wie in der heutigen App
   (gleiche Tabellen, gleiche Konfliktschlüssel, gleiche Blockgrößen); statt alert/confirm/innerHTML geben sie
   ein Ergebnisobjekt zurück und melden den Fortschritt über eine Rückruffunktion.

   Bibliotheken (dieselben Fassungen wie in der heutigen App, siehe BIBLIOTHEKEN):
   werden von der einbindenden Seite geladen oder über bibliothekenLaden() nachgeladen. */
import { artikelToBackprogramm, parsePcsFromOrdersatzName, backshopHourFromBucket } from "./baeckerei.js";

export const BIBLIOTHEKEN = {
  xlsx: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  pdf: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js",
  pdfWorker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js"
};
const WEEKDAYS_DE = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];

// Lädt xlsx und pdf.js als <script> nach, falls die Seite sie nicht schon eingebunden hat. was: "xlsx" | "pdf" | beides.
export async function bibliothekenLaden(was){
  const laden = src => new Promise((ok, nein) => {
    const s = document.createElement("script"); s.src = src; s.onload = ok;
    s.onerror = () => nein(new Error("Bibliothek nicht geladen: " + src)); document.head.appendChild(s);
  });
  const alle = !was || was === "alle";
  if((alle || was === "xlsx") && typeof globalThis.XLSX === "undefined") await laden(BIBLIOTHEKEN.xlsx);
  if((alle || was === "pdf") && typeof globalThis.pdfjsLib === "undefined") await laden(BIBLIOTHEKEN.pdf);
  if(globalThis.pdfjsLib) globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = BIBLIOTHEKEN.pdfWorker;
  return {XLSX: globalThis.XLSX, pdfjsLib: globalThis.pdfjsLib};
}

/* ===================================================================================
   Teil 1: reine Parser (ohne Datenbank, ohne Oberfläche)
   =================================================================================== */

/* ÜBERNOMMEN: normalizeMarketName (markt-todo.html Zeilen 1166–1168), unverändert */
export function normalizeMarketName(name){
  return String(name == null ? "" : name).trim().replace(/\d+$/, "");
}

/* ÜBERNOMMEN: expandMergedCells (markt-todo.html Zeilen 2712–2733), unverändert */
export function expandMergedCells(ws, matrix){
  if(!ws || !ws["!merges"] || !Array.isArray(ws["!merges"])) return matrix;
  ws["!merges"].forEach(range => {
    if(!range || !range.s || !range.e) return;
    // sicherstellen, dass die top-left-Zelle existiert
    while(matrix.length <= range.s.r) matrix.push([]);
    const topLeft = matrix[range.s.r][range.s.c];
    if(topLeft === null || topLeft === undefined || topLeft === "") return;
    for(let r = range.s.r; r <= range.e.r; r++){
      while(matrix.length <= r) matrix.push([]);
      if(!matrix[r]) matrix[r] = [];
      for(let c = range.s.c; c <= range.e.c; c++){
        if(r === range.s.r && c === range.s.c) continue;
        // Nur leere Zellen ueberschreiben (Sicherheit)
        if(matrix[r][c] === null || matrix[r][c] === undefined || matrix[r][c] === ""){
          matrix[r][c] = topLeft;
        }
      }
    }
  });
  return matrix;
}

/* ÜBERNOMMEN: parseBackshopMatrix (markt-todo.html Zeilen 4096–4180), unverändert */
export function parseBackshopMatrix(matrix, fallbackYear){
  // Erwartete Struktur (alt + neu):
  //   weeksRow: enthaelt "Woche" + KW-Zahlen
  //   daysRow:  enthaelt "Markt" "Stunde" "Artikel" ... Wochentage
  //   Daten danach
  // Alte Files: weeksRow = row 1 (Index 1), daysRow = row 2
  // Neue .xlsm-Files: 3 Leerzeilen + Titel am Anfang -> Header verschoben
  // Daher dynamisch suchen.
  const out = [];
  if(matrix.length < 4) return out;
  // Finde die "Markt"-Zeile (in den ersten 12 Zeilen, am Anfang der Zeile)
  let daysRowIdx = -1;
  for(let r = 0; r < Math.min(matrix.length, 12); r++){
    const row = matrix[r] || [];
    // "Markt" sollte in den ersten 2 Spalten stehen
    for(let c = 0; c < Math.min(row.length, 3); c++){
      if(String(row[c] || "").trim() === "Markt"){ daysRowIdx = r; break; }
    }
    if(daysRowIdx !== -1) break;
  }
  if(daysRowIdx === -1) return out;
  const daysRow = matrix[daysRowIdx] || [];
  const weeksRow = matrix[daysRowIdx - 1] || [];
  // Spalten-Anzeige: erste Daten-Spalte bestimmen.
  // Im neuen Format: Markt(0) Stunde(1) Artikel(2) Artikel(3) GTIN(4) Wochentag(5)
  // → Wochentag steht in daysRow ab Spalte 6 (Index 5 ist "Wochentag" als label, 6+ sind tatsächliche Wochentage)
  // Im alten Format ähnlich (ab Spalte 5)
  // Finde die erste Spalte, die einen Wochentag enthält
  let firstDataCol = -1;
  for(let c = 0; c < daysRow.length; c++){
    if(WEEKDAYS_DE.includes(String(daysRow[c] || "").trim())){ firstDataCol = c; break; }
  }
  if(firstDataCol === -1) firstDataCol = 5; // Fallback
  // Spalten-Meta sammeln: c -> {week, weekday}
  const colMeta = {};
  for(let c = firstDataCol; c < daysRow.length; c++){
    const w = weeksRow[c];
    const d = daysRow[c];
    if(w === null || w === undefined || d === null || d === undefined) continue;
    const ws = String(w).trim();
    const ds = String(d).trim();
    if(!/^\d{1,2}$/.test(ws)) continue;
    if(!WEEKDAYS_DE.includes(ds)) continue;
    colMeta[c] = {week: parseInt(ws, 10), weekday: ds};
  }
  // Datenzeilen (ab Zeile nach Header)
  const dataStartRow = daysRowIdx + 1;
  for(let r = dataStartRow; r < matrix.length; r++){
    const row = matrix[r] || [];
    const market = row[0];
    const stunde = row[1];
    const artikel = row[2];
    const name = row[3];
    if(!market || !stunde || !artikel) continue;
    const marketStr = normalizeMarketName(market);
    const stundeStr = String(stunde).trim();
    const artikelStr = String(artikel).trim();
    if(marketStr === "Gesamtergebnis") continue;
    if(stundeStr === "Ergebnis") continue;
    if(artikelStr === "Ergebnis") continue;
    const hour = backshopHourFromBucket(stundeStr);
    if(hour === null) continue;
    const ean = row[4] !== null && row[4] !== undefined ? String(row[4]).trim() : "";
    const cleanEan = (ean && ean !== "#" && /^\d+$/.test(ean)) ? ean : "";
    for(const cStr of Object.keys(colMeta)){
      const c = parseInt(cStr, 10);
      const v = row[c];
      if(v === null || v === undefined || v === "") continue;
      const num = typeof v === "number" ? v : Number(String(v).replace(",", "."));
      if(!Number.isFinite(num)) continue;
      out.push({
        market: marketStr,
        article_no: artikelStr,
        article_name: name ? String(name).trim() : "",
        ean: cleanEan,
        year: fallbackYear,
        iso_week: colMeta[c].week,
        weekday: colMeta[c].weekday,
        hour,
        menge: num
      });
    }
  }
  return out;
}


/* Liest EINE Frequenz-Arbeitsmappe (ArrayBuffer) und liefert die Zeilen für backshop_sales.
   Schritte wörtlich aus uploadBackshopExcel (markt-todo.html Zeile 4034): Blattwahl, verbundene Zellen, Jahr aus Metadaten/Filter. */
export function leseFrequenzArbeitsmappe(XLSX, buf){
  const wb = XLSX.read(buf, {type:"array"});
  // Sheet finden: bevorzugt "Kreuztabelle" oder "Tabelle". Filter/Metadaten überspringen.
  const sheetName = wb.SheetNames.find(n => /kreuztabelle/i.test(n) && !/metadaten/i.test(n))
    || wb.SheetNames.find(n => /^tabelle$/i.test(n))
    || wb.SheetNames.find(n => !/^(filter|metadaten)$/i.test(n))
    || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const matrix = expandMergedCells(ws, XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:true}));
  // Jahr aus Metadaten- oder Filter-Sheet
  let year = (new Date()).getFullYear();
  const metaSheet = wb.SheetNames.find(n => /metadaten/i.test(n) || /^filter$/i.test(n));
  if(metaSheet){
    const mArr = XLSX.utils.sheet_to_json(wb.Sheets[metaSheet], {header:1, defval:null, raw:false});
    outer:
    for(const row of mArr){
      for(const cell of (row || [])){
        if(typeof cell === "string"){
          const dm = cell.match(/(\d{2})\.(\d{2})\.(\d{4})/);
          if(dm){ year = parseInt(dm[3], 10); break outer; }
        }
      }
    }
  }
  return {zeilen: parseBackshopMatrix(matrix, year), jahr: year, blatt: sheetName};
}


/* ÜBERNOMMEN: extractOrdersatzWithColors (markt-todo.html Zeilen 4991–5030), unverändert */
export async function extractOrdersatzWithColors(pdf){
  // Vereinfachung: nur noch Text-Extraktion. Die Backprogramm-Zuordnung erfolgt
  // anhand des Artikelnamens via ARTIKEL_PATTERN_RULES — wesentlich zuverlaessiger
  // als Pixel-Sampling im PDF.
  const lines = [];
  const lineMeta = [];
  const colorByArtno = {}; // wird im uploadOrdersatzPdf per Pattern-Match befuellt
  const TOL = 3;

  for(let p = 1; p <= pdf.numPages; p++){
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = (content.items || []).filter(it => it.str !== undefined && it.transform);
    items.sort((a,b) => {
      const yA = a.transform[5], yB = b.transform[5];
      if(Math.abs(yA - yB) > TOL) return yB - yA;
      return a.transform[4] - b.transform[4];
    });
    let curItems = [], curY = null;
    const flush = () => {
      if(!curItems.length) return;
      const text = curItems.map(x => x.str).join(" ").replace(/\s+/g, " ").trim();
      if(text){
        const y = curItems[0].transform[5];
        lines.push(text);
        lineMeta.push({page: p, y});
      }
      curItems = [];
    };
    for(const it of items){
      const y = it.transform[5];
      if(curY === null) curY = y;
      if(Math.abs(y - curY) > TOL){ flush(); curY = y; }
      curItems.push(it);
    }
    flush();
  }
  const lookupColor = () => null;
  return {lines, lineMeta, lookupColor, colorByArtno};
}

/* ÜBERNOMMEN: parseOrdersatzLines (markt-todo.html Zeilen 3584–3667), unverändert */
export function parseOrdersatzLines(lines, lineMeta, lookupColor, colorByArtno){
  // Wichtig: PDF.js fügt ein Leerzeichen vor "EK-Artikel" / "VK-Artikel" ein, deshalb \s* davor
  const ekRe = /^(.+?)\s+(\d{6,12})\s+(\d{8,14})\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s*EK-Artikel\s*(\w*)\s*(.*)$/;
  const vkRe = /^(.+?)\s+(\d{6,12})\s+(\d{4,8})\s+([\d,]+)\s*VK-Artikel\s*$/;
  // VK-Zeile ohne Name (manchmal teilt PDF.js den Artikeltext in eine separate Zeile)
  const numVkRe = /^(\d{6,12})\s+(\d{4,8})\s+([\d,]+)\s*VK-Artikel\s*$/;
  const isNameOnly = (s) => {
    if(!s) return false;
    if(ekRe.test(s) || vkRe.test(s) || numVkRe.test(s)) return false;
    if(/^\*\d+\*$/.test(s.trim())) return false; // Sternchen-Barcode
    if(/^\d{6,12}\s+\d/.test(s.trim())) return false; // beginnt mit Nummern
    if(s.trim().length < 3) return false;
    return /[A-Za-zäöüÄÖÜß]/.test(s);
  };
  const blocks = [];
  let cur = null;
  let i = 0;
  while(i < lines.length){
    const ln = lines[i];
    let m = ln.match(ekRe);
    if(m){
      if(cur) blocks.push(cur);
      const pcs = parsePcsFromOrdersatzName(m[1]);
      // Farbe aus dem PDF (Backprogramm):
      //   1) bevorzugt aus colorByArtno-Map (direkt anhand der SAP-Artikelnr ueber Rechteck-Range)
      //   2) Fallback: ueber Y-Position der EK-Zeile (kann unter wechselnden PDF.js-Versionen verfehlen)
      let color = null;
      if(colorByArtno && colorByArtno[m[2]]){
        color = colorByArtno[m[2]];
      } else if(lineMeta && lookupColor && lineMeta[i]){
        color = lookupColor(lineMeta[i].page, lineMeta[i].y);
      }
      cur = {
        name: m[1].trim(),
        artno: m[2],
        ean: m[3],
        ek: parseFloat(m[4].replace(",", ".")),
        spanne: parseFloat(m[5].replace(",", ".")),
        uvp_carton: parseFloat(m[6].replace(",", ".")),
        pcs,
        skz: m[7] || "",
        anmerk: m[8] || "",
        color,
        children: []
      };
      i++;
      continue;
    }
    m = ln.match(vkRe);
    if(m && cur){
      cur.children.push({
        name: m[1].trim(),
        artno: m[2],
        plu: m[3],
        vk: parseFloat(m[4].replace(",", "."))
      });
      i++;
      continue;
    }
    // Numbers-only VK-Zeile: Name auf einer benachbarten Zeile suchen
    m = ln.match(numVkRe);
    if(m && cur){
      let name = "";
      // Bevorzugt nächste Zeile prüfen (PDF.js verschiebt den Text oft nach unten)
      if(i + 1 < lines.length && isNameOnly(lines[i+1])){
        name = lines[i+1].trim();
        i++; // Name-Zeile überspringen
      } else if(i > 0 && isNameOnly(lines[i-1])){
        name = lines[i-1].trim();
      }
      cur.children.push({
        name: name || "(Name in PDF nicht erkannt)",
        artno: m[1],
        plu: m[2],
        vk: parseFloat(m[3].replace(",", "."))
      });
      i++;
      continue;
    }
    i++;
  }
  if(cur) blocks.push(cur);
  return blocks;
}


/* Macht aus den Textzeilen des Ordersatz-PDF die Zeilen für ordersatz_items und die Farbzuordnung.
   Schritte wörtlich aus uploadOrdersatzPdf (markt-todo.html Zeile 3424): Backprogramm nach Artikelname,
   Verkaufsartikel erben vom Bestellartikel, Doppelte je Bestellnummer (das spätere Vorkommen gewinnt),
   uploaded_at wird IMMER mitgeschrieben (sonst greift "nur der jüngste Ordersatz" nicht). */
export function ordersatzAufbereiten(lines, lineMeta, lookupColor, colorByArtno, hochgeladenAm){
  colorByArtno = colorByArtno || {};
  const blocks = parseOrdersatzLines(lines, lineMeta, lookupColor, colorByArtno);
  // === Pattern-basierte Backprogramm-Zuordnung (auf Basis des EDEKA-Auflagenplans) ===
  blocks.forEach(b => {
    // EK-Artikel: Pattern auf Namen anwenden
    const ekKey = artikelToBackprogramm(b.name);
    b.color = ekKey || "auftau"; // Default: Auftau wenn kein Match
    colorByArtno[b.artno] = b.color;
    // Children erben automatisch von EK (selber Backprogramm bei Verkaufsvarianten)
    if(b.children){
      b.children.forEach(c => {
        if(c.artno){ colorByArtno[c.artno] = b.color; }
      });
    }
  });
  // VK-Artikel ohne EK-Parent: per Pattern matchen falls Name verfuegbar
  blocks.forEach(b => {
    if(!b.children) return;
    b.children.forEach(c => {
      if(c.artno && !colorByArtno[c.artno] && c.name){
        const k = artikelToBackprogramm(c.name);
        if(k) colorByArtno[c.artno] = k;
      }
    });
  });
  // Duplikate per artno entfernen (späteres Vorkommen gewinnt)
  const byArtno = {};
  blocks.forEach(b => { if(b.artno) byArtno[b.artno] = b; });
  const uniqueBlocks = Object.values(byArtno);
  const droppedDuplicates = blocks.length - uniqueBlocks.length;
  const colorStats = {};
  uniqueBlocks.forEach(b => { const c = b.color || "—"; colorStats[c] = (colorStats[c] || 0) + 1; });
  hochgeladenAm = hochgeladenAm || new Date().toISOString();
  const rows = uniqueBlocks.map(b => ({
    ean: b.ean,
    artno: b.artno,
    name: b.name,
    pcs_per_carton: b.pcs,
    ek_price: b.ek,
    vk_carton: b.uvp_carton,
    spanne_pct: b.spanne,
    skz: b.skz || null,
    vk_artnos: (b.children || []).map(c => c.artno),
    uploaded_at: hochgeladenAm,
    color: b.color || null
  }));
  return {rows, colorByArtno, blocks: uniqueBlocks, droppedDuplicates, colorStats,
          diagnoseZeilen: blocks.length ? [] : lines.slice(0, 40)};
}

/* ===================================================================================
   Teil 2: Schreibfunktionen. db = Supabase-Client der ANGEMELDETEN Verwaltung.
   Jede Funktion liefert {ok, ...} und wirft nicht; opt.fortschritt(text) ist freiwillig.
   =================================================================================== */
const melde = (opt, text) => { if(opt && typeof opt.fortschritt === "function") opt.fortschritt(text); };

// Zeilen in backshop_sales einfügen/aktualisieren (Konfliktschlüssel und Blockgröße wie heute).
export async function speichereFrequenz(db, zeilen, opt){
  const BATCH = 500;
  let gespeichert = 0;
  for(let i = 0; i < zeilen.length; i += BATCH){
    const slice = zeilen.slice(i, i + BATCH);
    const r = await db.from("backshop_sales").upsert(slice, {onConflict: "market,article_no,year,iso_week,weekday,hour"});
    if(r.error) return {ok: false, gespeichert, fehler: `Fehler nach ${gespeichert} Zeilen: ${r.error.message}`};
    gespeichert += slice.length;
    melde(opt, `Speichere ${gespeichert} von ${zeilen.length} Datenpunkten ...`);
  }
  return {ok: true, gespeichert};
}

// Frequenz-Excel: eine oder mehrere Dateien (File/Blob mit name und arrayBuffer()). opt.XLSX = Bibliothek (sonst global).
export async function uploadBackshopExcel(db, dateien, opt){
  const XLSX = (opt && opt.XLSX) || globalThis.XLSX;
  if(!XLSX) return {ok: false, gespeichert: 0, dateien: [], fehler: "Excel-Bibliothek nicht geladen."};
  const liste = Array.from(dateien || []);
  if(!liste.length) return {ok: false, gespeichert: 0, dateien: [], fehler: "Bitte mindestens eine Excel-Datei auswählen."};
  const allInserts = [], bericht = [];
  for(const file of liste){
    try{
      melde(opt, `${file.name} wird gelesen ...`);
      const buf = await file.arrayBuffer();
      const {zeilen, jahr} = leseFrequenzArbeitsmappe(XLSX, buf);
      allInserts.push(...zeilen);
      bericht.push({name: file.name, ok: true, zeilen: zeilen.length, jahr});
    }catch(e){
      bericht.push({name: file.name, ok: false, zeilen: 0, fehler: e.message || String(e)});
    }
  }
  if(!allInserts.length) return {ok: false, gespeichert: 0, dateien: bericht, fehler: "Keine gültigen Daten gefunden."};
  melde(opt, `Speichere ${allInserts.length} Datenpunkte ...`);
  const r = await speichereFrequenz(db, allInserts, opt);
  return {...r, dateien: bericht};
}

// Aufbereiteten Ordersatz speichern: ordersatz_items (Konflikt artno, Block 200) und die Farbzuordnung in app_settings.
export async function speichereOrdersatz(db, aufbereitet, opt){
  const rowsWithColor = aufbereitet.rows;
  const rowsBase = rowsWithColor.map(({color, ...rest}) => rest);
  // Upsert: erstmal MIT color versuchen; falls Spalte nicht existiert -> ohne color
  const BATCH = 200;
  let gespeichert = 0;
  let useColorColumn = true;
  for(let i = 0; i < rowsBase.length; i += BATCH){
    const slice = (useColorColumn ? rowsWithColor : rowsBase).slice(i, i + BATCH);
    const r = await db.from("ordersatz_items").upsert(slice, {onConflict: "artno"});
    if(r.error){
      // Wenn color-Spalte fehlt: ohne color nochmal versuchen
      if(useColorColumn && /column .*color.* does not exist/i.test(r.error.message)){
        useColorColumn = false;
        i -= BATCH; // Diesen Batch wiederholen
        continue;
      }
      return {ok: false, gespeichert, fehler: `Fehler nach ${gespeichert} Zeilen: ${r.error.message}`};
    }
    gespeichert += slice.length;
    melde(opt, `Speichere ${gespeichert} von ${rowsBase.length} Bestellartikeln ...`);
  }
  const rows = useColorColumn ? rowsWithColor : rowsBase;
  const verkaufsCodes = rows.reduce((s,r)=>s+(r.vk_artnos||[]).length, 0);
  const mitVerkaufsartikeln = rows.filter(r => (r.vk_artnos||[]).length > 0).length;
  // Zusaetzlich: colorByArtno (EK + VK Artikelnummern -> Farbgruppe) als JSON in app_settings.
  let farbenGespeichert = 0, farbFehler = null;
  try{
    const json = JSON.stringify(aufbereitet.colorByArtno || {});
    const r = await db.from("app_settings").upsert({key: "ordersatz_color_map", value: json}, {onConflict: "key"});
    if(r.error){ farbFehler = r.error.message; }
    else { farbenGespeichert = Object.keys(aufbereitet.colorByArtno || {}).length; }
  }catch(e){ farbFehler = e.message || String(e); }
  return {ok: true, gespeichert, mitVerkaufsartikeln, ohneVerkaufsartikel: rows.length - mitVerkaufsartikeln, verkaufsCodes,
          farbenGespeichert, farbFehler, mitFarbspalte: useColorColumn};
}

// Ordersatz-PDF: eine Datei (File/Blob mit arrayBuffer()). opt.pdfjsLib = Bibliothek (sonst global).
export async function uploadOrdersatzPdf(db, datei, opt){
  const pdfjsLib = (opt && opt.pdfjsLib) || globalThis.pdfjsLib;
  if(!pdfjsLib) return {ok: false, gespeichert: 0, fehler: "PDF-Bibliothek nicht geladen. Seite neu laden."};
  if(!datei) return {ok: false, gespeichert: 0, fehler: "Bitte PDF auswählen."};
  try{
    melde(opt, "Lese Ordersatz-PDF ...");
    const buf = await datei.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({data: buf}).promise;
    const {lines, lineMeta, lookupColor, colorByArtno} = await extractOrdersatzWithColors(pdf);
    const aufbereitet = ordersatzAufbereiten(lines, lineMeta, lookupColor, colorByArtno);
    if(!aufbereitet.rows.length){
      // Diagnose: die ersten 40 Zeilen, damit die Muster angepasst werden können
      return {ok: false, gespeichert: 0, fehler: "Keine Bestellartikel im PDF erkannt.", diagnoseZeilen: aufbereitet.diagnoseZeilen};
    }
    melde(opt, `Speichere ${aufbereitet.rows.length} Bestellartikel${aufbereitet.droppedDuplicates > 0 ? " (" + aufbereitet.droppedDuplicates + " Duplikate übersprungen)" : ""} ...`);
    const r = await speichereOrdersatz(db, aufbereitet, opt);
    return {...r, doppelte: aufbereitet.droppedDuplicates, farben: aufbereitet.colorStats,
            artikel: aufbereitet.blocks.map(b => ({artno: b.artno, name: b.name, color: b.color}))};
  }catch(e){
    return {ok: false, gespeichert: 0, fehler: "Fehler beim Parsen: " + (e.message || e)};
  }
}

/* Löschen (Reset) – wie clearOrdersatz und clearAllBackshop der heutigen App.
   ACHTUNG: endgültig. Die Rückfrage an den Benutzer gehört in die Oberfläche; ohne {bestaetigt: true} wird nichts gelöscht. */
export async function clearOrdersatz(db, opt){
  if(!opt || opt.bestaetigt !== true) return {ok: false, fehler: "Nicht bestätigt – nichts gelöscht."};
  const r = await db.from("ordersatz_items").delete().neq("artno", "__nonexistent__");
  if(r.error) return {ok: false, fehler: r.error.message};
  return {ok: true};
}
export async function clearAllBackshop(db, opt){
  if(!opt || opt.bestaetigt !== true) return {ok: false, fehler: "Nicht bestätigt – nichts gelöscht."};
  const r = await db.from("backshop_sales").delete().gte("year", 1);
  if(r.error) return {ok: false, fehler: r.error.message};
  return {ok: true};
}
