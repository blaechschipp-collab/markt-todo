/* Leitstand – Upload-Funktionen von meinMarkt, WÖRTLICH übernommen.
   ERZEUGT von berichte/uploads_pruefung/bau.mjs aus markt-todo.html (v2026.12.07-03) – nicht von Hand ändern, sondern neu erzeugen.
   70 Anweisungen, Herkunft je Block als Kommentar (Zeilennummern der alten Datei), Liste in berichte/uploads_pruefung/herkunft.json.
   Die Funktionen sprechen wie in meinMarkt mit `document`, `db` und den Bibliotheken – hier kommen diese aus der Umgebung u:
   ein nachgestelltes Dokument (Dateifelder und Meldungsfelder) und ein Datenbank-Zugang, der über die ls_upload-Funktionen schreibt (uploads.js).
   Die Rechte prüft die Datenbank (Rolle Verwaltung); adminUnlocked ist hier deshalb fest wahr.
   Auffrischungen der alten Reiter (fillAnalyticsMarkets, fillAnalyticsAreas, fillDispoListTypeFilter, loadDispo, renderDispo) sind leer. */
/* eslint-disable */
export const ALT_VERSION = "v2026.12.07-03";
export const ALT_FUNKTIONEN = ["clearAllMetrics","uploadMetricsExcel","uploadDispoPdfs","clearAllDispo","uploadWerbungPdf","clearWerbungPdf","autoErkenne","autoSortieren","autoPruefen","autoHochladen","uploadWareneingang","uploadNegativbestand","uploadUmsatzWoche","uploadArtikelumsatz","uploadSpannenanalyse","uploadBestandsverlauf","uploadRegaldaten","uploadAktionsumsatz","uploadWochenumsatz","uploadScanquote","uploadWerbungUmsatz","clearWerbungUmsatz"];
export function altUploads(u) {
  const { document, window, XLSX, pdfjsLib, alert, confirm, DataTransfer, setTimeout, db } = u;
  const adminUnlocked = true;
  const fillAnalyticsMarkets = async () => {};
  const fillAnalyticsAreas = async () => {};
  const fillDispoListTypeFilter = async () => {};
  const loadDispo = async () => {};
  const renderDispo = async () => {};
/* ---- markt-todo.html Z. 1161–1161 ---- */
const KNOWN_EDEKA_MARKETS=["Billigheim-Ingenheim","Steinfeld","Freckenfeld","Gossersweiler-Stein"];
/* ---- markt-todo.html Z. 1166–1168 ---- */
function normalizeMarketName(name){
  return String(name == null ? "" : name).trim().replace(/\d+$/, "");
}
/* ---- markt-todo.html Z. 1169–1169 ---- */
function todayISO(){return formatDate(new Date())} function formatDate(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`} function formatDateDE(s){if(!s)return"";const[y,m,d]=s.split("-");return`${d}.${m}.${y}`} function formatDateTimeDE(v){if(!v)return"";return new Date(v).toLocaleString("de-DE",{timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"})} function berlinNowForDB(){const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});return`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`} function berlinDateISO(v){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v))} function isLateLog(log){return Boolean(log&&log.done_at&&log.done_date&&berlinDateISO(log.done_at)>log.done_date)} function addDays(date,days){const d=new Date(date);d.setDate(d.getDate()+days);return d} function getMonday(date){const d=new Date(date),day=d.getDay(),diff=day===0?-6:1-day;d.setDate(d.getDate()+diff);d.setHours(0,0,0,0);return d} function dateForDayName(day){const select=document.getElementById("day");const selected=select?.options[select.selectedIndex];if(selected?.dataset?.date)return selected.dataset.date;return formatDate(addDays(getMonday(new Date()),DAY_NAMES.indexOf(day)))} function dayNameFromISO(s){const idx=new Date(s+"T00:00:00").getDay();return idx===0?"Sonntag":DAY_NAMES[idx-1]} function monthFromISO(s){return s.slice(0,7)} function tomorrowISO(){const today=new Date();const dow=today.getDay();if(dow===6)return formatDate(addDays(today,2));return formatDate(addDays(today,1))} function tomorrowDayName(){return dayNameFromISO(tomorrowISO())}
/* ---- markt-todo.html Z. 1169–1169 ---- */
function todayISO(){return formatDate(new Date())} function formatDate(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`} function formatDateDE(s){if(!s)return"";const[y,m,d]=s.split("-");return`${d}.${m}.${y}`} function formatDateTimeDE(v){if(!v)return"";return new Date(v).toLocaleString("de-DE",{timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"})} function berlinNowForDB(){const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});return`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`} function berlinDateISO(v){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v))} function isLateLog(log){return Boolean(log&&log.done_at&&log.done_date&&berlinDateISO(log.done_at)>log.done_date)} function addDays(date,days){const d=new Date(date);d.setDate(d.getDate()+days);return d} function getMonday(date){const d=new Date(date),day=d.getDay(),diff=day===0?-6:1-day;d.setDate(d.getDate()+diff);d.setHours(0,0,0,0);return d} function dateForDayName(day){const select=document.getElementById("day");const selected=select?.options[select.selectedIndex];if(selected?.dataset?.date)return selected.dataset.date;return formatDate(addDays(getMonday(new Date()),DAY_NAMES.indexOf(day)))} function dayNameFromISO(s){const idx=new Date(s+"T00:00:00").getDay();return idx===0?"Sonntag":DAY_NAMES[idx-1]} function monthFromISO(s){return s.slice(0,7)} function tomorrowISO(){const today=new Date();const dow=today.getDay();if(dow===6)return formatDate(addDays(today,2));return formatDate(addDays(today,1))} function tomorrowDayName(){return dayNameFromISO(tomorrowISO())}
/* ---- markt-todo.html Z. 1169–1169 ---- */
function todayISO(){return formatDate(new Date())} function formatDate(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`} function formatDateDE(s){if(!s)return"";const[y,m,d]=s.split("-");return`${d}.${m}.${y}`} function formatDateTimeDE(v){if(!v)return"";return new Date(v).toLocaleString("de-DE",{timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"})} function berlinNowForDB(){const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});return`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`} function berlinDateISO(v){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v))} function isLateLog(log){return Boolean(log&&log.done_at&&log.done_date&&berlinDateISO(log.done_at)>log.done_date)} function addDays(date,days){const d=new Date(date);d.setDate(d.getDate()+days);return d} function getMonday(date){const d=new Date(date),day=d.getDay(),diff=day===0?-6:1-day;d.setDate(d.getDate()+diff);d.setHours(0,0,0,0);return d} function dateForDayName(day){const select=document.getElementById("day");const selected=select?.options[select.selectedIndex];if(selected?.dataset?.date)return selected.dataset.date;return formatDate(addDays(getMonday(new Date()),DAY_NAMES.indexOf(day)))} function dayNameFromISO(s){const idx=new Date(s+"T00:00:00").getDay();return idx===0?"Sonntag":DAY_NAMES[idx-1]} function monthFromISO(s){return s.slice(0,7)} function tomorrowISO(){const today=new Date();const dow=today.getDay();if(dow===6)return formatDate(addDays(today,2));return formatDate(addDays(today,1))} function tomorrowDayName(){return dayNameFromISO(tomorrowISO())}
/* ---- markt-todo.html Z. 1169–1169 ---- */
function todayISO(){return formatDate(new Date())} function formatDate(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`} function formatDateDE(s){if(!s)return"";const[y,m,d]=s.split("-");return`${d}.${m}.${y}`} function formatDateTimeDE(v){if(!v)return"";return new Date(v).toLocaleString("de-DE",{timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"})} function berlinNowForDB(){const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});return`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`} function berlinDateISO(v){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v))} function isLateLog(log){return Boolean(log&&log.done_at&&log.done_date&&berlinDateISO(log.done_at)>log.done_date)} function addDays(date,days){const d=new Date(date);d.setDate(d.getDate()+days);return d} function getMonday(date){const d=new Date(date),day=d.getDay(),diff=day===0?-6:1-day;d.setDate(d.getDate()+diff);d.setHours(0,0,0,0);return d} function dateForDayName(day){const select=document.getElementById("day");const selected=select?.options[select.selectedIndex];if(selected?.dataset?.date)return selected.dataset.date;return formatDate(addDays(getMonday(new Date()),DAY_NAMES.indexOf(day)))} function dayNameFromISO(s){const idx=new Date(s+"T00:00:00").getDay();return idx===0?"Sonntag":DAY_NAMES[idx-1]} function monthFromISO(s){return s.slice(0,7)} function tomorrowISO(){const today=new Date();const dow=today.getDay();if(dow===6)return formatDate(addDays(today,2));return formatDate(addDays(today,1))} function tomorrowDayName(){return dayNameFromISO(tomorrowISO())}
/* ---- markt-todo.html Z. 1299–1299 ---- */
const ART_PREFIX = "__art__||";
/* ---- markt-todo.html Z. 2653–2669 ---- */
function normalizeExcelDate(value){
  if(!value) return "";
  if(typeof value === "number"){
    const parsed = XLSX.SSF.parse_date_code(value);
    if(!parsed) return "";
    return parsed.y + "-" + String(parsed.m).padStart(2,"0") + "-" + String(parsed.d).padStart(2,"0");
  }
  const s = String(value).trim();
  if(s.length === 10 && s.charAt(4) === "-" && s.charAt(7) === "-") return s;
  if(s.length === 10 && s.charAt(2) === "." && s.charAt(5) === "."){
    const parts = s.split(".");
    return parts[2] + "-" + parts[1] + "-" + parts[0];
  }
  const d = new Date(s);
  if(!isNaN(d)) return formatDate(d);
  return "";
}
/* ---- markt-todo.html Z. 2670–2672 ---- */
function cleanHeader(value){
  return String(value || "").trim().toLowerCase().replaceAll(" ","").replaceAll("_","").replaceAll("-","");
}
/* ---- markt-todo.html Z. 2673–2682 ---- */
function getExcelValue(row, aliases){
  const keys = Object.keys(row);
  const cleaned = {};
  keys.forEach(k => cleaned[cleanHeader(k)] = k);
  for(const alias of aliases){
    const hit = cleaned[cleanHeader(alias)];
    if(hit !== undefined && row[hit] !== undefined && row[hit] !== null && String(row[hit]).trim() !== "") return row[hit];
  }
  return "";
}
/* ---- markt-todo.html Z. 2683–2686 ---- */
function isIgnoredMetricColumn(header){
  const h = cleanHeader(header);
  return ["market","markt","area","bereich","abteilung","metricname","kennzahl","name","metricvalue","wert","value","metricunit","einheit","unit","metricdate","datum","date","monat","month"].includes(h);
}
/* ---- markt-todo.html Z. 2687–2691 ---- */
function isProbablyNumber(value){
  if(value === null || value === undefined || value === "") return false;
  const n = Number(String(value).replace(",","."));
  return !Number.isNaN(n);
}
/* ---- markt-todo.html Z. 2696–2708 ---- */
function findCellInMatrix(matrix, value, maxRow){
  const limit = Math.min(matrix.length, maxRow !== undefined ? maxRow : matrix.length);
  for(let r=0; r<limit; r++){
    const row = matrix[r] || [];
    for(let c=0; c<row.length; c++){
      const cell = row[c];
      if(cell !== null && cell !== undefined && String(cell).trim() === value){
        return {row:r, col:c};
      }
    }
  }
  return null;
}
/* ---- markt-todo.html Z. 2712–2733 ---- */
function expandMergedCells(ws, matrix){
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
/* ---- markt-todo.html Z. 2738–2773 ---- */
function detectZeitraumFromWorkbook(workbook){
  for(const sn of workbook.SheetNames){
    if(String(sn).toLowerCase() !== "filter") continue;
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sn], {header:1, defval:null, raw:false});
    const flach = rows.map(r => (r||[]).map(c => String(c==null?"":c)).join(" ")).join(" ");
    const m = flach.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
    if(!m) continue;
    const von = new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    const bis = new Date(Number(m[6]), Number(m[5])-1, Number(m[4]));
    const p = n => String(n).padStart(2,"0");
    const iso = d => `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
    /* EINZELNER TAG bleibt ein einzelner Tag.
       Bis zum 26.08.2026 wurde JEDER Bericht auf den Donnerstag seiner Woche
       gezogen - auch der TAEGLICHE Kennzahlen-Dashboard-Bericht mit
       "AJ: 25.08.2026 - 25.08.2026". Folgen, beide belegt am 26.08.2026:

         1. Der Tageswert landete auf einem Donnerstag in der ZUKUNFT.
            Der Bericht vom 26.08. (Daten vom 25.08.) stand auf dem 27.08.
         2. Schlimmer: Er LOESCHTE die Wochenwerte desselben Donnerstags und
            setzte sich an ihre Stelle. Auf dem 20.08. stand danach
            56.789 EUR fuer Billigheim - das ist der Umsatz von Samstag,
            dem 22.08., nicht der Woche 17.-23.08. (254.007 EUR).
            Die Umsatzkurve sah aus, als sei das Geschaeft eingebrochen.

       Der Donnerstag als Stichtag gilt weiterhin - aber nur fuer echte
       Wochenberichte, bei denen von und bis auseinanderliegen. */
    if(iso(von) === iso(bis)){
      return {datum: iso(bis), von: iso(von), bis: iso(bis), einTag: true};
    }
    // Donnerstag der Woche als Stichtag - ISO 8601, wie im uebrigen Bestand
    const dow = bis.getDay() || 7;
    const do_ = new Date(bis); do_.setDate(bis.getDate() - dow + 4);
    return {datum: iso(do_), von: iso(von), bis: iso(bis), einTag: false};
  }
  return null;
}
/* ---- markt-todo.html Z. 2775–2859 ---- */
function detectEdekaBoFormat(matrix){
  if(!matrix || matrix.length < 4) return null;

  /* --- Flaches Berichtsformat (ab 17.08.2026) -------------------------
     Markt und Abteilung stehen als ZEILEN, nicht als Spalten:
        Markt | Abteilung | Artikel | Artikel2 | GTIN | Kennzahl 1 | Kennzahl 2 ...
     So aufgebaut umgeht der Bericht das SAP-Zellenlimit, an dem die
     Kreuztabellen abbrachen. Muss vor der Kreuztabellen-Erkennung geprueft
     werden, weil "Markt" auch hier in der Kopfzeile steht. */
  for(let r = 0; r < Math.min(matrix.length, 12); r++){
    const z = (matrix[r] || []).map(c => String(c == null ? "" : c).trim());
    if(z[0] !== "Markt" || z[1] !== "Abteilung") continue;
    const kennzahlAb = z.findIndex((c, i) => i >= 2 && c !== "" &&
      !/^(artikel|artikel2|gtin)$/i.test(c));
    if(kennzahlAb < 2) continue;
    return {
      type: "flach",
      kopfRow: r,
      dataStartRow: r + 1,
      marktCol: 0, deptCol: 1, articleCol: 2, nameCol: 3, gtinCol: 4,
      kennzahlStartCol: kennzahlAb
    };
  }

  // Header kann ab Zeile 1 (alte Datei) oder Zeile 4 (neue Datei mit Titel-Vorlauf) starten
  const marktPos = findCellInMatrix(matrix, "Markt", 12);
  if(!marktPos) return null;
  const wochePos = findCellInMatrix(matrix, "Woche", 12);
  // Seit 17.08.2026 gibt es Berichte OHNE Spaltendimension "Woche" - die Woche
  // wurde entfernt, weil der Export sonst am SAP-Zellenlimit abbrach. Dieses
  // Format muss erkannt werden, sonst faellt der Upload auf das blinde
  // Flachformat zurueck und schreibt vertauschte Spalten in die Datenbank.
  if(!wochePos || wochePos.col !== marktPos.col){
    const zeile = matrix[marktPos.row] || [];
    const trefferOhneWoche = zeile.some(cell => KNOWN_EDEKA_MARKETS.includes(normalizeMarketName(cell)));
    if(!trefferOhneWoche) return null;
    return {
      type:"umsatz",
      marketRow: marktPos.row,
      weekRow: -1,                 // keine Woche-Zeile: Datum kommt aus dem Filter-Blatt
      dataStartRow: marktPos.row + 1,
      dataStartCol: marktPos.col + 1,
      deptCol: 0,
      kpiCol: marktPos.col
    };
  }
  const marketRow = matrix[marktPos.row] || [];
  const hasKnownMarket = marketRow.some(cell => KNOWN_EDEKA_MARKETS.includes(normalizeMarketName(cell)));
  if(!hasKnownMarket) return null;
  const dataStartCol = marktPos.col + 1;
  // KPI-Zeile fuer Abschriften: enthaelt "Artikel" und "GTIN" — ein Stueck unter Markt/Woche
  let kpiRow = -1;
  for(let r = wochePos.row; r < Math.min(matrix.length, wochePos.row + 4); r++){
    const cells = matrix[r] || [];
    const hasArticle = cells.some(c => String(c||"").trim() === "Artikel");
    const hasGtin = cells.some(c => String(c||"").trim() === "GTIN");
    if(hasArticle || hasGtin){ kpiRow = r; break; }
  }
  if(kpiRow !== -1){
    const kpiCells = matrix[kpiRow] || [];
    const gtinCol = kpiCells.findIndex(c => String(c||"").trim() === "GTIN");
    return {
      type:"abschriften",
      marketRow: marktPos.row,
      weekRow: wochePos.row,
      kpiRow,
      dataStartRow: kpiRow + 1,
      dataStartCol,
      deptCol: 0,
      articleCol: 1,
      nameCol: 2,
      gtinCol: gtinCol !== -1 ? gtinCol : 3
    };
  }
  // Umsatz-Format: Daten beginnen unmittelbar unter der Woche-Zeile
  return {
    type:"umsatz",
    marketRow: marktPos.row,
    weekRow: wochePos.row,
    dataStartRow: wochePos.row + 1,
    dataStartCol,
    deptCol: 0,
    kpiCol: 1
  };
}
/* ---- markt-todo.html Z. 2860–2869 ---- */
function thursdayOfISOWeek(year, week){
  // Donnerstag der ISO-Kalenderwoche liegt immer im richtigen Kalenderjahr
  const jan4 = new Date(year, 0, 4);
  const dow = jan4.getDay() || 7; // Sonntag = 7
  const week1Monday = new Date(jan4);
  week1Monday.setDate(jan4.getDate() - dow + 1);
  const thu = new Date(week1Monday);
  thu.setDate(week1Monday.getDate() + (week - 1) * 7 + 3);
  return thu;
}
/* ---- markt-todo.html Z. 2870–2876 ---- */
function inferMetricUnit(kpiName){
  const n = String(kpiName||"").toLowerCase();
  if(n.includes("%")) return "%";
  if(n.includes("kunden")) return "Kunden";
  if(n.includes("d-bon") || n.includes("umsatz") || n.includes("abschrift") || n.includes("warenrohg") || n.includes("nettoertrag") || n.includes("ertrag")) return "€";
  return "";
}
/* ---- markt-todo.html Z. 2877–2895 ---- */
function detectYearFromWorkbook(workbook){
  // Sucht nach DD.MM.YYYY in den Metadaten- oder Filter-Sheets, sonst aktuelles Jahr
  for(const name of workbook.SheetNames){
    const lower = String(name).toLowerCase();
    if(lower.includes("metadaten") || lower.includes("filter")){
      const ws = workbook.Sheets[name];
      const arr = XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:false});
      for(const row of arr){
        for(const cell of (row || [])){
          if(typeof cell === "string"){
            const m = cell.match(/(\d{2})\.(\d{2})\.(\d{4})/);
            if(m) return parseInt(m[3], 10);
          }
        }
      }
    }
  }
  return new Date().getFullYear();
}
/* ---- markt-todo.html Z. 2899–2912 ---- */
function forwardFillHeaderRow(row, startCol, resetIfTextMatches){
  if(!row || !row.length) return;
  let last = null;
  for(let c = startCol; c < row.length; c++){
    const v = row[c];
    const vStr = (v !== null && v !== undefined) ? String(v).trim() : "";
    if(vStr !== ""){
      // Wenn dieser Wert ein "Reset" ist (Beispiel: neuer Markt-Name), übernehmen wir ihn als neues last
      last = v;
    } else if(last !== null){
      row[c] = last;
    }
  }
}
/* ---- markt-todo.html Z. 2913–3070 ---- */
function parseEdekaBoSheet(matrix, format, year, zeitraum){
  const out = [];

  /* --- Flaches Format: Markt und Abteilung als Zeilen ------------------
     Zeilenarten:
       Markt = "Gesamtergebnis"  -> Summe ueber alle Maerkte, wird uebersprungen
                                    (laesst sich jederzeit nachrechnen, doppelt
                                     gespeicherte Summen sind eine Fehlerquelle)
       Abteilung = "Ergebnis"    -> Marktsumme        -> area "Markt Gesamt"
       Artikel   = "Ergebnis"    -> Abteilungssumme   -> area = Abteilung
       sonst                     -> Artikeldetailzeile mit __art__-Praefix     */
  if(format.type === "flach"){
    const kopf = (matrix[format.kopfRow] || []).map(c => String(c == null ? "" : c).trim());
    const datum = zeitraum && zeitraum.datum;
    if(!datum){
      throw new Error("Flacher Bericht ohne lesbaren Zeitraum im Blatt „Filter“ – "
        + "der Stichtag lässt sich nicht bestimmen. Upload abgebrochen.");
    }
    for(let r = format.dataStartRow; r < matrix.length; r++){
      const row = matrix[r] || [];
      const t = i => String(row[i] == null ? "" : row[i]).trim();
      const marktRoh = t(format.marktCol), dept = t(format.deptCol), artikel = t(format.articleCol);
      if(!marktRoh || marktRoh === "Gesamtergebnis") continue;
      const market = normalizeMarketName(marktRoh);
      if(!KNOWN_EDEKA_MARKETS.includes(market)) continue;

      let area, istArtikel = false;
      if(dept === "Ergebnis"){ area = "Markt Gesamt"; }
      else if(!dept || dept === "#"){ continue; }
      else { area = dept; istArtikel = (artikel !== "" && artikel !== "Ergebnis"); }

      let name = "", gtin = "";
      if(istArtikel){
        name = t(format.nameCol).replace(/\|\|/g, " ").replace(/\|/g, " ");
        gtin = t(format.gtinCol);
      }
      for(let c = format.kennzahlStartCol; c < Math.max(row.length, kopf.length); c++){
        const kpi = kopf[c]; if(!kpi) continue;
        const roh = row[c];
        if(roh === null || roh === undefined || roh === "") continue;
        const num = (typeof roh === "number") ? roh : Number(String(roh).replace(",", "."));
        if(!Number.isFinite(num)) continue;
        out.push({
          market, area,
          metric_name: istArtikel ? `${ART_PREFIX}${artikel}||${name}||${gtin}||${kpi}` : kpi,
          metric_value: num,
          metric_unit: inferMetricUnit(kpi),
          metric_date: datum
        });
      }
    }
    return out;
  }

  // marketRow & weekRow per Forward-Fill robust machen (für den Fall, dass Merges
  // nicht durch expandMergedCells gefangen wurden, z.B. bei manchen .xlsm-Files)
  if(matrix[format.marketRow]) forwardFillHeaderRow(matrix[format.marketRow], format.dataStartCol);
  if(format.weekRow >= 0 && matrix[format.weekRow]) forwardFillHeaderRow(matrix[format.weekRow], format.dataStartCol);
  const markets = matrix[format.marketRow] || [];
  const weeks = format.weekRow >= 0 ? (matrix[format.weekRow] || []) : [];
  // Bericht ohne Spaltendimension "Woche": Stichtag kommt aus dem Filter-Blatt.
  // Ohne diesen Wert darf NICHT geraten werden - lieber ein sichtbarer Abbruch.
  const festesDatum = format.weekRow < 0 ? (zeitraum && zeitraum.datum) : null;
  if(format.weekRow < 0 && !festesDatum){
    throw new Error("Bericht ohne Spalte „Woche“ und ohne lesbaren Zeitraum im Blatt „Filter“ – "
      + "der Stichtag lässt sich nicht bestimmen. Upload abgebrochen, damit keine falsch "
      + "datierten Werte in der Datenbank landen.");
  }
  const kpis = format.type === "abschriften" ? (matrix[format.kpiRow] || []) : null;
  let lastDept = "";
  for(let r = format.dataStartRow; r < matrix.length; r++){
    const row = matrix[r] || [];
    const deptRaw = row[format.deptCol];
    let dept = (deptRaw !== null && deptRaw !== undefined && String(deptRaw).trim() !== "") ? String(deptRaw).trim() : lastDept;
    if(!dept || dept === "#") continue;
    lastDept = dept;
    let umsatzKpi = null;
    let isArticleRow = false;
    let articleNo = "";
    let articleName = "";
    let articleGtin = "";
    if(format.type === "umsatz"){
      const kpiRaw = row[format.kpiCol];
      if(kpiRaw === null || kpiRaw === undefined || String(kpiRaw).trim() === "") continue;
      umsatzKpi = String(kpiRaw).trim();
    } else {
      // Abschriften: Abteilungssummen, Markt-Gesamt UND Artikel-Detailzeilen speichern
      const articleRaw = row[format.articleCol];
      const articleStr = articleRaw === null || articleRaw === undefined ? "" : String(articleRaw).trim();
      if(dept === "Gesamtergebnis"){
        // Markt Gesamt rollup
      } else if(articleStr === "Ergebnis"){
        // Abteilungs-Summe
      } else if(articleStr !== "" && articleStr !== "Gesamtergebnis"){
        // Artikel-Detailzeile (Artikel-Nummer in Spalte B)
        isArticleRow = true;
        articleNo = articleStr;
        const nameCol = format.nameCol !== undefined ? format.nameCol : 2;
        const gtinCol = format.gtinCol !== undefined ? format.gtinCol : 3;
        articleName = String(row[nameCol] !== undefined && row[nameCol] !== null ? row[nameCol] : "").trim();
        articleGtin = String(row[gtinCol] !== undefined && row[gtinCol] !== null ? row[gtinCol] : "").trim();
        // Sonderzeichen | aus Artikelnamen entfernen, weil wir es als Trenner nutzen
        articleName = articleName.replace(/\|\|/g, " ").replace(/\|/g, " ");
      } else {
        continue;
      }
    }
    const maxC = Math.max(row.length, markets.length, weeks.length);
    for(let c = format.dataStartCol; c < maxC; c++){
      const marketRaw = markets[c];
      if(marketRaw === null || marketRaw === undefined) continue;
      const market = normalizeMarketName(marketRaw);
      if(!KNOWN_EDEKA_MARKETS.includes(market)) continue;
      let weekNum = null;
      if(format.weekRow >= 0){
        const weekRaw = weeks[c];
        if(weekRaw === null || weekRaw === undefined) continue;
        const weekStr = String(weekRaw).trim();
        if(weekStr === "" || weekStr.toLowerCase() === "ergebnis") continue;
        weekNum = parseInt(weekStr, 10);
        if(!Number.isInteger(weekNum) || weekNum < 1 || weekNum > 53) continue;
      }
      const cellVal = row[c];
      if(cellVal === null || cellVal === undefined || cellVal === "") continue;
      let num;
      if(typeof cellVal === "number"){
        num = cellVal;
      } else {
        num = Number(String(cellVal).replace(",", "."));
        if(!Number.isFinite(num)) continue;
      }
      let kpiName;
      if(format.type === "umsatz"){
        kpiName = umsatzKpi;
      } else {
        const kpiRaw = kpis[c];
        if(kpiRaw === null || kpiRaw === undefined) continue;
        kpiName = String(kpiRaw).trim();
      }
      if(!kpiName) continue;
      const area = (dept === "Gesamtergebnis") ? "Markt Gesamt" : dept;
      const dateISO = (weekNum === null) ? festesDatum : formatDate(thursdayOfISOWeek(year, weekNum));
      if(!dateISO) continue;
      const storedName = isArticleRow
        ? `${ART_PREFIX}${articleNo}||${articleName}||${articleGtin}||${kpiName}`
        : kpiName;
      out.push({
        market,
        area,
        metric_name: storedName,
        metric_value: num,
        metric_unit: inferMetricUnit(kpiName),
        metric_date: dateISO
      });
    }
  }
  return out;
}
/* ---- markt-todo.html Z. 3075–3090 ---- */
async function clearAllMetrics(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const msg = document.getElementById("metricsUploadMsg");
  const sure1 = confirm("Wirklich ALLE Kennzahlen aus der Datenbank löschen?\n\nDie Auswertungen sind danach leer, bis du wieder Excel-Dateien hochlädst.");
  if(!sure1){ msg.innerHTML = "Abgebrochen. Es wurde nichts gelöscht."; return; }
  msg.innerHTML = "Lösche alle Kennzahlen ...";
  // Trick: gte auf ein sehr frühes Datum trifft alle Zeilen
  const r = await db.from("metrics").delete().gte("metric_date", "1900-01-01");
  if(r.error){
    msg.innerHTML = "Fehler beim Löschen: " + r.error.message;
    return;
  }
  msg.innerHTML = "Alle Kennzahlen wurden gelöscht. Du kannst jetzt die Excel-Dateien neu hochladen.";
  await fillAnalyticsMarkets();
  await fillAnalyticsAreas();
}
/* ---- markt-todo.html Z. 3095–3379 ---- */
async function uploadMetricsExcel(){
  if(!adminUnlocked){
    alert("Admin-PIN erforderlich.");
    return;
  }
  const input = document.getElementById("metricsExcelFile");
  const msg = document.getElementById("metricsUploadMsg");
  if(!input.files || !input.files.length){
    alert("Bitte Excel-Datei(en) auswählen.");
    msg.innerHTML = "";
    return;
  }
  const fallbackMarket = document.getElementById("metricsUploadMarket").value;
  const fallbackArea = document.getElementById("metricsUploadArea").value;
  const fallbackDate = document.getElementById("metricsUploadDate").value || todayISO();
  const fileList = Array.from(input.files);
  msg.innerHTML = `${fileList.length} Datei(en) werden gelesen ...`;
  const inserts = [];
  const debug = [];

  for(const file of fileList){
    let workbook;
    try{
      const buffer = await file.arrayBuffer();
      workbook = XLSX.read(buffer, {type:"array"});
    }catch(e){
      debug.push(`<strong>${file.name}:</strong> Fehler beim Öffnen — ${e.message}`);
      continue;
    }
    debug.push(`<strong>📄 ${file.name}</strong>`);

  for(const sheetName of workbook.SheetNames){
    {
      const sn = String(sheetName).toLowerCase();
      if(sn.includes("metadaten") || sn === "filter") continue;
    }
    const ws = workbook.Sheets[sheetName];
    let matrix;
    try{
      matrix = expandMergedCells(ws, XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:true}));
    }catch(e){
      debug.push(`Sheet "${sheetName}": Fehler beim Lesen / Merge-Expand: ${e.message}`);
      continue;
    }
    const fmt = detectEdekaBoFormat(matrix);
    if(fmt){
      const year = detectYearFromWorkbook(workbook);
      const zeitraum = detectZeitraumFromWorkbook(workbook);
      let parsed = [];
      try{
        parsed = parseEdekaBoSheet(matrix, fmt, year, zeitraum);
      }catch(e){
        debug.push(`Sheet "${sheetName}": <strong style="color:#c62828">Parser-Fehler: ${e.message}</strong>`);
        continue;
      }
      inserts.push(...parsed);
      const arts = parsed.filter(p => (p.metric_name || "").startsWith(ART_PREFIX)).length;
      const markets = {};
      parsed.forEach(p => { markets[p.market] = (markets[p.market] || 0) + 1; });
      const marketSummary = Object.entries(markets).map(([m,c]) => `${m}: ${c}`).join(", ");
      debug.push(`Sheet "${sheetName}": EDEKA-BO ${fmt.type.toUpperCase()} (Jahr ${year}) erkannt – <strong>${parsed.length} Werte</strong> (davon ${arts} Artikel-Details). Märkte: ${marketSummary || "—"}.`);
      continue;
    }
    debug.push(`Sheet "${sheetName}": Format NICHT erkannt (kein EDEKA-BO-Format gefunden).`);
    // Fallback: flaches Format
    const rows = XLSX.utils.sheet_to_json(ws, {defval:""});
    if(!rows.length){
      debug.push(`Sheet "${sheetName}": leer.`);
      continue;
    }
    /* ---- Schutz gegen blindes Spaltenraten (17.08.2026) ----------------
       Der Fallback nahm bisher JEDE Spaltenueberschrift als Kennzahlnamen und
       jeden Marktnamen als Wertespalte. Bei einem BO-Bericht, den die Erkennung
       nicht fasste, landeten dadurch 17.517 Zeilen mit vertauschten Spalten in
       der Datenbank - in `market` stand der Kennzahlname, in `metric_name` der
       Markt. Der Lauf meldete trotzdem "ok".
       Deshalb: Das Flachformat greift nur noch, wenn die Kopfzeile tatsaechlich
       wie ein flaches Format aussieht. Sonst wird abgebrochen. Ein sichtbarer
       Abbruch kostet Minuten, falsche Daten kosten das Vertrauen in alle Zahlen. */
    const spalten = Object.keys(rows[0]).map(s => String(s).trim());
    const kleinSpalten = spalten.map(s => s.toLowerCase());
    const hatMarktSpalte = kleinSpalten.some(s => ["market","markt","filiale","standort"].includes(s));
    const hatWertSpalte  = kleinSpalten.some(s => ["metric_value","wert","value","betrag"].includes(s));
    const leereSpalten   = spalten.filter(s => /^__EMPTY/i.test(s)).length;
    const marktAlsSpalte = spalten.filter(s => KNOWN_EDEKA_MARKETS.includes(normalizeMarketName(s))).length;
    if(!hatMarktSpalte || !hatWertSpalte || leereSpalten > 0 || marktAlsSpalte > 0){
      debug.push(`Sheet "${sheetName}": <strong style="color:#c62828">Abbruch – kein auswertbares Format.</strong> `
        + `Gefundene Spalten: ${spalten.slice(0,10).join(" | ")}${spalten.length>10?" …":""}. `
        + (marktAlsSpalte > 0 ? `Es stehen ${marktAlsSpalte} Marktnamen als Spaltenüberschrift – das ist eine `
            + `Kreuztabelle, die die BO-Erkennung nicht gefasst hat. ` : "")
        + (leereSpalten > 0 ? `${leereSpalten} Spalten ohne Überschrift. ` : "")
        + `Es wird nichts gespeichert, damit keine vertauschten Spalten in die Datenbank gelangen.`);
      continue;
    }
    debug.push(`Sheet "${sheetName}": flaches Format. Spalten: ` + spalten.join(" | "));
    rows.forEach(row => {
      const market = String(getExcelValue(row, ["market","Markt","Filiale","Standort"]) || fallbackMarket).trim();
      const area = String(getExcelValue(row, ["area","Bereich","Abteilung","Warengruppe"]) || fallbackArea).trim();
      const dateValue = getExcelValue(row, ["metric_date","Datum","Date","Tag"]);
      const metric_date = normalizeExcelDate(dateValue) || fallbackDate;
      const metric_unit_direct = String(getExcelValue(row, ["metric_unit","Einheit","Unit"])).trim();
      const directName = String(getExcelValue(row, ["metric_name","Kennzahl","Name","KPI"])).trim();
      const directValueRaw = String(getExcelValue(row, ["metric_value","Wert","Value","Betrag"])).replace(",",".").trim();
      if(market && area && directName && directValueRaw !== "" && metric_date && isProbablyNumber(directValueRaw)){
        inserts.push({market, area, metric_name: directName, metric_value: Number(directValueRaw), metric_unit: metric_unit_direct, metric_date});
        return;
      }
      Object.keys(row).forEach(header => {
        if(isIgnoredMetricColumn(header)) return;
        const raw = row[header];
        if(!isProbablyNumber(raw)) return;
        inserts.push({
          market,
          area,
          metric_name: String(header).trim(),
          metric_value: Number(String(raw).replace(",",".")),
          metric_unit: metric_unit_direct,
          metric_date
        });
      });
    });
  }
  } // end of file loop

  if(!inserts.length){
    msg.innerHTML = "Keine gültigen Zeilen gefunden.<br>" + debug.join("<br>") +
      "<br><br>Unterstützt wird:<br>" +
      "• EDEKA-BO Kreuztabellen (Umsatzbericht & Abschriften) – wird automatisch erkannt.<br>" +
      "• Flach: Markt | Bereich | Kennzahl | Wert | Einheit | Datum<br>" +
      "• Flach: Markt | Bereich | Datum | Umsatz | Abschriften | ...";
    return;
  }

  // === Auto-Dedup (genau pro Markt + Bereich + Datum + Kennzahl) ===
  // WICHTIG: Wir loeschen nur die Zeilen, deren `metric_name` auch im aktuellen Upload
  // vorkommt. So bleiben z.B. Umsatz-Werte stehen, wenn nur Abschriften neu hochgeladen
  // werden, und umgekehrt.
  // Artikel-Details (Praefix __art__||) werden separat per LIKE-Filter geloescht
  // (sie sind potentiell zu viele Tausende, um sie einzeln per IN-Filter zu loeschen).
  msg.innerHTML = `${inserts.length} Werte gelesen — bereinige überlappende Wochen ...`;
  const dedupGroups = {}; // market||area||date -> {kpis: Set<name>, hasArticles: bool}
  inserts.forEach(r => {
    const key = `${r.market}||${r.area}||${r.metric_date}`;
    if(!dedupGroups[key]) dedupGroups[key] = {kpis: new Set(), hasArticles: false};
    const isArt = (typeof r.metric_name === "string" && r.metric_name.startsWith(ART_PREFIX));
    if(isArt) dedupGroups[key].hasArticles = true;
    else dedupGroups[key].kpis.add(r.metric_name);
  });
  let deletedRows = 0;
  let dateMin = null, dateMax = null;
  const marketsSet = new Set();
  const tupleCount = Object.keys(dedupGroups).length;
  let processed = 0;
  for(const [key, group] of Object.entries(dedupGroups)){
    const [market, area, date] = key.split("||");
    marketsSet.add(market);
    if(!dateMin || date < dateMin) dateMin = date;
    if(!dateMax || date > dateMax) dateMax = date;
    // 1. KPI-Namen (z.B. "Umsatz", "Abschriften VK [br]") in Batches loeschen
    const kpiArr = [...group.kpis];
    for(let i = 0; i < kpiArr.length; i += 200){
      const slice = kpiArr.slice(i, i + 200);
      /* 20.10.2026: bei "statement timeout" bis zu zweimal wiederholen (Pause 2 s) - am 18.10.
         brach die Abschriften-Datei genau hier ab (BI/SB Fleisch/2026-10-08). Ursache war der
         fehlende Index (market, area, metric_date), seit 20.10. angelegt; die Wiederholung bleibt
         als zweite Sicherung gegen Lastspitzen. */
      let dr = null;
      for(let versuch = 0; versuch < 3; versuch++){
        dr = await db.from("metrics").delete({count: "exact"})
          .eq("market", market).eq("area", area).eq("metric_date", date)
          .in("metric_name", slice);
        if(!dr.error || !/statement timeout/i.test(String(dr.error.message||""))) break;
        await new Promise(w => setTimeout(w, 2000));
      }
      if(dr.error){
        msg.innerHTML = `Fehler beim Bereinigen (${market}/${area}/${date}): ${dr.error.message}<br>` + debug.join("<br>");
        return;
      }
      if(typeof dr.count === "number") deletedRows += dr.count;
    }
    // 2. Artikel-Details: alle Zeilen mit __art__|| Praefix loeschen (nur wenn im Upload)
    if(group.hasArticles){
      let dr = null;
      for(let versuch = 0; versuch < 3; versuch++){
        dr = await db.from("metrics").delete({count: "exact"})
          .eq("market", market).eq("area", area).eq("metric_date", date)
          .like("metric_name", ART_PREFIX + "%");
        if(!dr.error || !/statement timeout/i.test(String(dr.error.message||""))) break;
        await new Promise(w => setTimeout(w, 2000));
      }
      if(dr.error){
        msg.innerHTML = `Fehler beim Bereinigen (Artikel, ${market}/${area}/${date}): ${dr.error.message}<br>` + debug.join("<br>");
        return;
      }
      if(typeof dr.count === "number") deletedRows += dr.count;
    }
    processed++;
    if(processed % 20 === 0){
      msg.innerHTML = `Bereinige überlappende Wochen … ${processed} / ${tupleCount}`;
    }
  }

  // Insert neue Zeilen in Batches
  msg.innerHTML = `${inserts.length} Werte werden gespeichert ...`;
  const BATCH = 500;
  let inserted = 0;
  for(let i=0; i<inserts.length; i+=BATCH){
    const slice = inserts.slice(i, i+BATCH);
    const r = await db.from("metrics").insert(slice);
    if(r.error){
      msg.innerHTML = `Fehler nach ${inserted} Zeilen: ${r.error.message}<br>` + debug.join("<br>");
      return;
    }
    inserted += slice.length;
  }

  /* Kontrollsumme. Gerade hier: Am 26.08.2026 landete ein Tageswert in
     dieser Tabelle auf dem Platz eines Wochenwerts und loeschte ihn dabei.

     BERICHTIGT 31.08.2026 - derselbe Fehler wie beim Bestandsverlauf.
     Vorher wurde alles gezaehlt, was im Zeitfenster steht:
       .in("market", …).gte("metric_date", von).lte("metric_date", bis)
     In metrics liegen aber die Werte ALLER Berichte nebeneinander - Umsatz,
     Frequenz, Abschriften, Artikeldetails. Der Abschriftenbericht schreibt
     2.684 Zeilen, im selben Fenster stehen 4.146. Der Fehlalarm hat die
     Datei am 31.08. um 08:19 gesperrt; um 16:06 lag sie immer noch da.

     Jetzt wird genau der Ausschnitt gezaehlt, den der Importer vorher
     geloescht hat: je Markt, Bereich und Tag nur die Kennzahlen dieser
     Datei. Dieselbe Filterung wie beim Loeschen oben, also dieselbe Anzahl
     Abfragen - kein zusaetzlicher Aufwand. */
  /* 20.10.2026: Die Zaehlung laeuft als Funktion und wird bei Abweichung oder Fehler
     nach 3 s EINMAL wiederholt. Am 19.10. meldete der Lauf 2748 von 2798, obwohl alle
     2798 Zeilen in der Tabelle standen (am 20.10. nachgezaehlt) - die Zaehlung lief
     waehrend einer Lastspitze (im selben Lauf: statement timeout beim Wochenabsatz).
     Eine zweite Zaehlung mit Abstand trennt Zaehlfehler von echtem Datenverlust.
     Fehlt danach immer noch etwas, bleibt die Datei wie bisher im Eingang. */
  async function kennzahlenZaehlen(){
    let ist = 0, fehler = null;
    for(const [key, group] of Object.entries(dedupGroups)){
      if(fehler) break;
      const [market, area, date] = key.split("||");
      const kpiArr = [...group.kpis];
      for(let i = 0; i < kpiArr.length; i += 200){
        const slice = kpiArr.slice(i, i + 200);
        const r = await db.from("metrics").select("*", {count:"exact", head:true})
          .eq("market", market).eq("area", area).eq("metric_date", date)
          .in("metric_name", slice);
        if(r.error){ fehler = r.error.message; break; }
        ist += r.count || 0;
      }
      if(!fehler && group.hasArticles){
        const r = await db.from("metrics").select("*", {count:"exact", head:true})
          .eq("market", market).eq("area", area).eq("metric_date", date)
          .like("metric_name", ART_PREFIX + "%");
        if(r.error) fehler = r.error.message;
        else ist += r.count || 0;
      }
    }
    return {ist, fehler};
  }
  let {ist: kontrollIst, fehler: kontrollFehler} = await kennzahlenZaehlen();
  let kontrollWiederholt = false;
  if(kontrollFehler || kontrollIst !== inserted){
    await new Promise(w => setTimeout(w, 3000));
    const zweite = await kennzahlenZaehlen();
    kontrollWiederholt = true;
    debug.push(`Kontrollsumme wiederholt: erste Zählung ${kontrollFehler ? "Fehler " + kontrollFehler : kontrollIst}, zweite ${zweite.fehler ? "Fehler " + zweite.fehler : zweite.ist} (gelesen ${inserted})`);
    kontrollIst = zweite.ist; kontrollFehler = zweite.fehler;
  }
  const kMet = kontrollFehler
    ? {tabelle:"metrics", soll:inserted, ist:null, ok:false, fehler:kontrollFehler}
    : {tabelle:"metrics", soll:inserted, ist:kontrollIst, ok: kontrollIst === inserted};

  // Erfolgsmeldung mit Zusammenfassung
  const marketList = [...marketsSet].join(", ");
  const periodStr = (dateMin && dateMax) ? ((dateMin === dateMax) ? formatDateDE(dateMin) : `${formatDateDE(dateMin)} bis ${formatDateDE(dateMax)}`) : "—";
  msg.innerHTML = `${kMet.ok?"✅":"⚠"} <strong>${inserted} Kennzahlen</strong> gelesen für Märkte: <strong>${marketList}</strong>.<br>` +
    `Zeitraum: <strong>${periodStr}</strong> · ${deletedRows} alte Werte in diesem Zeitraum wurden ersetzt.<br>` +
    kontrollzeile(kMet, `Kennzahlen ${periodStr}`) +
    `<details style="margin-top:8px"><summary style="cursor:pointer;color:#0284c7">Details anzeigen</summary><span class="small">${debug.join("<br>")}</span></details>`;
  input.value = "";
  await fillAnalyticsMarkets();
  await fillAnalyticsAreas();
}
/* ---- markt-todo.html Z. 4799–4804 ---- */
const DISPO_MARKET_BY_NUMBER = {
  "043028": "Freckenfeld",
  "045311": "Gossersweiler-Stein",
  "046206": "Steinfeld",
  "046336": "Billigheim-Ingenheim"
};
/* ---- markt-todo.html Z. 4814–4819 ---- */
const DISPO_DOC_TYPE_LABEL = {
  "Dashboard": "📊 Dashboard",
  "WE_Prognose_Kolli": "📦 WE-Prognose (Kolli)",
  "WE_Prognose_Palette": "📦 WE-Prognose (Palette)",
  "WE_Prognose_Rolli": "📦 WE-Prognose (Rolli)"
};
/* ---- markt-todo.html Z. 4820–4820 ---- */
const DISPO_DOC_TYPES = new Set(Object.keys(DISPO_DOC_TYPE_LABEL));
/* ---- markt-todo.html Z. 4821–4821 ---- */
const DISPO_COOLDOWN_UPLOADS = 2;
/* ---- markt-todo.html Z. 4822–4822 ---- */
let dispoState = { items: [], filteredOpen: 0, filteredDone: 0, filteredCooldown: 0 };
/* ---- markt-todo.html Z. 4824–4855 ---- */
function dispoParseFilename(name){
  // Ablage-Praefix des Mail-Holers abstreifen: "2026-08-15_2234_<Originalname>"
  // Seit 08.09.2026 stempelt der Mail-Holer mit Sekunden: "2026-09-08_144604_<Originalname>".
  // Deshalb 3 bis 6 Ziffern. NICHT mehr: ein 8-stelliges Datum (20260831_...) muss
  // hier durchfallen, sonst frisst der Praefix die FEA-Datumsgruppe.
  // Das Datum daraus dient als Ersatz, wenn im Originalnamen keines steckt.
  let rest = String(name || "");
  let ablageDatum = null;
  const praefix = rest.match(/^(\d{4}-\d{2}-\d{2})_\d{3,6}_(.+)$/);
  if(praefix){ ablageDatum = praefix[1]; rest = praefix[2]; }

  // FEA: 20260511_046206_FEA_<rest>.pdf
  let m = rest.match(/^(\d{8})_(\d{6})_(FEA_[^.]+?)(?:\s*\(\d+\))?\.pdf$/i);
  if(m){
    const dateStr = m[1]; // YYYYMMDD
    const marketNo = m[2];
    const listType = m[3];
    const upload_date = `${dateStr.slice(0,4)}-${dateStr.slice(4,6)}-${dateStr.slice(6,8)}`;
    const market = DISPO_MARKET_BY_NUMBER[marketNo] || marketNo;
    return {market, listType, upload_date, marketNo};
  }
  // Marktnummer-PDFs: 043028_<Listentyp>.pdf
  m = rest.match(/^(\d{6})_([^.]+?)(?:\s*\(\d+\))?\.pdf$/i);
  if(m){
    const marketNo = m[1];
    const listType = m[2];
    const upload_date = ablageDatum || todayISO();
    const market = DISPO_MARKET_BY_NUMBER[marketNo] || marketNo;
    return {market, listType, upload_date, marketNo};
  }
  return null;
}
/* ---- markt-todo.html Z. 4857–4888 ---- */
async function dispoExtractText(pdf){
  // PDF.js Text-Extraktion pro Seite – robust per Y-Toleranz
  const allLines = [];
  const TOL = 3; // Pixel-Toleranz fuer "gleiche Zeile"
  for(let p = 1; p <= pdf.numPages; p++){
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = (content.items || []).filter(it => it.str !== undefined && it.transform);
    // Sortiere: Y absteigend (top-to-bottom), bei Gleichheit X aufsteigend
    items.sort((a,b) => {
      const yA = a.transform[5], yB = b.transform[5];
      if(Math.abs(yA - yB) > TOL) return yB - yA;
      return a.transform[4] - b.transform[4];
    });
    let currentLineItems = [];
    let currentY = null;
    const flush = () => {
      if(!currentLineItems.length) return;
      const line = currentLineItems.map(x => x.str).join(" ").replace(/\s+/g, " ").trim();
      if(line) allLines.push(line);
      currentLineItems = [];
    };
    for(const it of items){
      const y = it.transform[5];
      if(currentY === null){ currentY = y; }
      if(Math.abs(y - currentY) > TOL){ flush(); currentY = y; }
      currentLineItems.push(it);
    }
    flush();
  }
  return allLines;
}
/* ---- markt-todo.html Z. 4890–4892 ---- */
function dispoFormatDebugLines(lines, n){
  return lines.slice(0, n).map((l, i) => `[${i+1}] ${l}`).join("<br>");
}
/* ---- markt-todo.html Z. 5032–5115 ---- */
function dispoParseFEA(lines, ctx){
  // PDF.js-Struktur (aus der Diagnose abgeleitet):
  //   [...]  Anmerkungs-Vorzeile (optional, z.B. "Bestand + Etikett")
  //   [N]    <Rolle>: <Artikeltext> <DMK> <Bestand> <RGNR> <RGP> [<Anmerkung-Teil1>]
  //   [N+1]  *<ArtNr>* *<EAN>* [<Anmerkung-Teil2>]
  //   [N+2]  Anmerkungs-Nachzeile (optional, z.B. "Regalplatz löschen")
  //   [N+3]  <ArtNr> <EAN>   (Wiederholung ohne Sterne)
  const items = [];
  let currentWG = "";
  const wgPattern = /^(TS|FD|TK|FW|GT)$/;
  const rolePattern = /^(Ordersatz|Ersatz|Ursprung|Folge):\s+(.+?)\s+([A-Z]{2})\s+(-?\d+|\*)\s+(\d+|\*)\s+(\d+|\*)\s*(.*)$/;
  const starPattern = /^\*(\d+)\*\s+\*(\d+)\*\s*(.*)$/;
  const isStructural = (ln) => {
    if(!ln) return true;
    const t = ln.trim();
    if(wgPattern.test(t)) return true;
    if(rolePattern.test(t)) return true;
    if(starPattern.test(t)) return true;
    if(/^\d{6,}\s+\d{8,}$/.test(t)) return true;
    if(/^(Artikelnummer Artikeltext|Dieser Bericht|Betrieb:|Bestandsbereinigung|Regalplatzpflege|Regalplatzlöschung|Kurzbeschreibung|Diese Artikelliste|Bearbeitungshinweis|Prüfen Sie|Artikelkombinationen|Warenbeschaffung|Etikettierung|korrekte|Diese Liste|Wir empfehlen|Stand der Auswertung|Ø-Wochenabsatz|Langsamdreher|Sie erhalten|Insgesamt|Sortiment|Bei diesen|automatischen|Preisauszeichnung|Ersatzartikel|Folgeartikel|Restbestand|Negativbestände|Löschen Sie|Regalplätze|Regalen|Korrigieren|Diese Ordersatz|gepflegt|fehlende|ggs|Etiketten)/.test(t)) return true;
    return false;
  };
  for(let i = 0; i < lines.length; i++){
    const ln = lines[i];
    const t = ln.trim();
    if(wgPattern.test(t)){ currentWG = t; continue; }
    const m = ln.match(rolePattern);
    if(!m) continue;
    const role = m[1];
    const text = m[2].trim();
    const dmk = m[3];
    const bestand = m[4];
    const rgnr = m[5];
    const rgp = m[6];
    let anmerkung = (m[7] || "").trim();
    // Naechste 1-3 Zeilen nach *ArtNr* *EAN* absuchen
    let artNr = "", ean = "", starIdx = -1;
    for(let j = i+1; j <= Math.min(i+3, lines.length-1); j++){
      const sm = lines[j].match(starPattern);
      if(sm){
        artNr = sm[1]; ean = sm[2]; starIdx = j;
        const extra = (sm[3] || "").trim();
        if(extra) anmerkung = (anmerkung ? anmerkung + " " : "") + extra;
        break;
      }
    }
    if(!artNr || !ean){
      // Fallback: plain "ArtNr EAN"-Zeile
      for(let j = i+1; j <= Math.min(i+4, lines.length-1); j++){
        const pm = lines[j].trim().match(/^(\d{6,12})\s+(\d{8,14})$/);
        if(pm){ artNr = pm[1]; ean = pm[2]; break; }
      }
    }
    if(!artNr || !ean) continue;
    // Anmerkungs-Wrap davor und danach
    if(i > 0){
      const prev = lines[i-1];
      if(!isStructural(prev)){
        anmerkung = (prev.trim() + (anmerkung ? " " + anmerkung : "")).trim();
      }
    }
    if(starIdx >= 0 && starIdx + 1 < lines.length){
      const after = lines[starIdx + 1];
      if(!isStructural(after)){
        anmerkung = (anmerkung ? anmerkung + " " : "") + after.trim();
      }
    }
    items.push({
      market: ctx.market,
      list_type: ctx.listType,
      upload_date: ctx.upload_date,
      warengruppe: currentWG,
      role,
      article_no: artNr,
      article_text: text,
      ean,
      bestand,
      regal_nr: (rgnr === "*") ? null : rgnr,
      regal_platz: (rgp === "*") ? null : rgp,
      anmerkung: anmerkung || ""
    });
  }
  return items;
}
/* ---- markt-todo.html Z. 5117–5176 ---- */
function dispoParseAktionsartikel(lines, ctx){
  // PDF.js-Struktur:
  //   [N-1] <ArtikelText Anfang>           (optional, kann wegfallen)
  //   [N]   <WG> <ArtNo> <GTIN> <Bestand|-> <Empfehlung> <SKZ> <AKW>
  //         (oder ohne WG, dann WG vom letzten Block geerbt)
  //   [N+1] <ArtikelText Rest> *<GTIN>*    (manchmal nur *<GTIN>*)
  const items = [];
  const formA = /^([A-Za-zäöüÄÖÜß][^*]*?)\s+(\d{6,12})\s+(\d{8,14})\s+(\S+)\s+(.+?)\s+(\d+)\s+(\d+)$/;
  const formB = /^(\d{6,12})\s+(\d{8,14})\s+(\S+)\s+(.+?)\s+(\d+)\s+(\d+)$/;
  const starOnlyRe = /^\s*\*(\d{8,14})\*\s*$/;
  const isJunk = (s) => {
    const t = (s || "").trim();
    if(!t || t === "*") return true;
    if(/^(Frischdienst|Tiefkühl|Trockensortiment)$/.test(t)) return true;
    if(/^(Aktionsartikel|Betrieb:|Warenguppe|Dieser Bericht|Achtung:|Kurzbeschreibung|Übersicht|Nachstehend|Insgesamt|Sortiment|Sie erhalten|Diese|Wir empfehlen|Artikel ohne)/.test(t)) return true;
    if(/^\d{6,}\s+\d{8,}$/.test(t)) return true;
    if(formA.test(t) || formB.test(t)) return true;
    if(starOnlyRe.test(t)) return true;
    return false;
  };
  let currentWG = "";
  for(let i = 0; i < lines.length; i++){
    const ln = lines[i];
    let wg, artNo, gtin, bestand, empf, skz, akw;
    let m = ln.match(formA);
    if(m){
      wg = m[1].trim(); artNo = m[2]; gtin = m[3];
      bestand = m[4]; empf = m[5]; skz = m[6]; akw = m[7];
      currentWG = wg;
    } else {
      m = ln.match(formB);
      if(!m) continue;
      wg = currentWG; artNo = m[1]; gtin = m[2];
      bestand = m[3]; empf = m[4]; skz = m[5]; akw = m[6];
    }
    // Text-Anfang: Zeile davor (wenn nicht Junk)
    const before = (i > 0 && !isJunk(lines[i-1])) ? lines[i-1].trim() : "";
    // Text-Rest: Zeile danach, ohne den *GTIN*-Anhang
    let after = "";
    if(i + 1 < lines.length){
      const nxt = lines[i+1];
      if(!starOnlyRe.test(nxt) && !isJunk(nxt)){
        after = nxt.replace(/\s*\*\d+\*\s*$/, "").trim();
      }
    }
    const text = (before + " " + after).trim() || "(siehe Bürosystem)";
    items.push({
      market: ctx.market,
      list_type: ctx.listType,
      upload_date: ctx.upload_date,
      warengruppe: wg,
      article_no: artNo,
      article_text: text,
      ean: gtin,
      bestand: (bestand === "-") ? null : bestand,
      anmerkung: (empf || "").trim() + " · SKZ " + skz + " · AKW " + akw
    });
  }
  return items;
}
/* ---- markt-todo.html Z. 5178–5217 ---- */
function dispoParseDistribution(lines, ctx){
  // PDF.js-Struktur:
  //   [N]   <WG> <GTIN> <Artikeltext> <SKZ> <Listung> [<Distribution>] [<Bestand>]
  //   [N+1] *<GTIN>*
  const items = [];
  // ArtikelText kann inline drinstehen oder leer sein. Optional Distribution/Bestand am Ende.
  const rowRe = /^([A-Za-zäöüÄÖÜß][^*]*?)\s+(\d{8,14})\s+(.+?)\s+(\d+)\s+(\S+)(?:\s+(.+?))?$/;
  const isJunk = (s) => {
    const t = (s || "").trim();
    if(!t) return true;
    if(/^Distributionsanalyse|^Betrieb:|^Warenguppe|^Dieser Bericht|^Prüfen Sie|^Diese Liste|^Bearbeitungshinweis|^Stand der Auswertung|^Sortiment|^Frischdienst$|^Tiefkühl$|^Trockensortiment$|^Fleischwerk$|^Getränke Markt$|^Legende|^Neu =|^sichern =|^erweitern =|^gelb =|^mit oder ohne|^Wochen lang|^Artikel$|^Kurzbeschreibung|^Übersicht|^Diese Liste|^Großhandlung|^Sortimentskennzeichen|^Regalplatz/.test(t)) return true;
    // Aggregat-Zeilen wie "Frischdienst 266"
    if(/^(Frischdienst|Tiefkühl|Trockensortiment|Fleischwerk|Insgesamt)\s*[:]?\s*[\d.]+$/.test(t)) return true;
    return false;
  };
  for(let i = 0; i < lines.length; i++){
    const ln = lines[i];
    if(isJunk(ln)) continue;
    const m = ln.match(rowRe);
    if(!m) continue;
    const wg = m[1].trim();
    const gtin = m[2];
    const text = m[3].trim();
    const skz = m[4];
    const listung = m[5];
    const rest = (m[6] || "").trim(); // kann Distribution und/oder Bestand sein
    items.push({
      market: ctx.market,
      list_type: ctx.listType,
      upload_date: ctx.upload_date,
      warengruppe: wg,
      article_no: gtin, // Distri-Liste hat nur GTIN, keine separate Art.-Nr.
      article_text: text,
      ean: gtin,
      bestand: rest || null,
      anmerkung: "SKZ " + skz + " · " + listung + (rest ? " · " + rest : "")
    });
  }
  return items;
}
/* ---- markt-todo.html Z. 5219–5346 ---- */
async function uploadDispoPdfs(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  if(typeof pdfjsLib === "undefined"){ alert("PDF-Bibliothek nicht geladen. Seite neu laden und nochmal versuchen."); return; }
  const inputEl = document.getElementById("dispoPdfFiles");
  const msg = document.getElementById("dispoUploadMsg");
  if(!inputEl.files || !inputEl.files.length){ alert("Bitte mindestens eine PDF auswählen."); return; }
  msg.innerHTML = "Lese PDFs ...";
  const allInserts = [];
  const debug = [];
  let dokumente = 0;      // als Download hinterlegte Info-PDFs (Dashboard, WE-Prognose)
  for(const file of inputEl.files){
    const ctx = dispoParseFilename(file.name);
    if(!ctx){ debug.push(`⚠️ ${file.name}: Dateiname nicht erkannt – wird übersprungen.`); continue; }
    // Info-PDFs (Dashboard, WE_Prognose): hochladen statt parsen
    if(DISPO_DOC_TYPES.has(ctx.listType)){
      try{
        const storagePath = `${ctx.market}/${ctx.listType}/${Date.now()}_${file.name}`;
        // alte Versionen des selben (market, doc_type) entfernen
        const oldQ = await db.from("dispo_documents").select("id, file_path").eq("market", ctx.market).eq("doc_type", ctx.listType);
        if(oldQ.data && oldQ.data.length){
          for(const od of oldQ.data){
            try{ await db.storage.from("dispo-docs").remove([od.file_path]); }catch(e){}
            await db.from("dispo_documents").delete().eq("id", od.id);
          }
        }
        // Hochladen
        const up = await db.storage.from("dispo-docs").upload(storagePath, file, {cacheControl: "3600", upsert: true, contentType: "application/pdf"});
        if(up.error) throw up.error;
        const pub = db.storage.from("dispo-docs").getPublicUrl(storagePath);
        const publicUrl = pub?.data?.publicUrl || "";
        const ins = await db.from("dispo_documents").insert({
          market: ctx.market,
          doc_type: ctx.listType,
          upload_date: ctx.upload_date,
          file_name: file.name,
          file_size: file.size,
          file_path: storagePath,
          public_url: publicUrl
        });
        if(ins.error) throw ins.error;
        dokumente++;
        debug.push(`📥 ${file.name} → ${ctx.market} / ${DISPO_DOC_TYPE_LABEL[ctx.listType] || ctx.listType} hochgeladen`);
      }catch(e){
        debug.push(`❌ ${file.name}: Download-Datei – ${e.message || e}`);
      }
      continue;
    }
    try{
      const buf = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({data: buf}).promise;
      const lines = await dispoExtractText(pdf);
      let parsed;
      if(ctx.listType.startsWith("FEA_")) parsed = dispoParseFEA(lines, ctx);
      else if(/Aktionsartikel/i.test(ctx.listType)) parsed = dispoParseAktionsartikel(lines, ctx);
      else if(/Distributionsanalyse/i.test(ctx.listType)) parsed = dispoParseDistribution(lines, ctx);
      else { debug.push(`⚠️ ${file.name}: Listentyp "${ctx.listType}" wird (noch) nicht erkannt.`); continue; }
      if(parsed.length === 0){
        debug.push(`⚠️ ${file.name} → 0 Artikel. Erste extrahierte Zeilen zur Diagnose:<br><pre style="background:#f1f5f9;padding:8px;border-radius:6px;font-size:11px;white-space:pre-wrap;word-break:break-word">${dispoFormatDebugLines(lines, 30).replace(/</g,"&lt;")}</pre>`);
      } else {
        debug.push(`✅ ${file.name} → ${ctx.market} / ${ctx.listType} → ${parsed.length} Artikel`);
      }
      allInserts.push({ctx, items: parsed});
    }catch(e){
      debug.push(`❌ ${file.name}: Fehler beim Parsen – ${e.message || e}`);
    }
  }
  /* Schlussmeldung, wenn keine Artikelzeilen entstanden sind (18.08.2026).

     Vorher stand hier immer "Keine verwertbaren PDFs." - auch dann, wenn
     Info-PDFs (Dashboard, WE-Prognose) sauber als Download hinterlegt
     wurden. Die Meldung war damit gleichzeitig richtig und falsch, und die
     geplante Aufgabe "marktdaten-hochladen" prueft genau auf diesen Satz:
     sie wertete jeden solchen Lauf als Fehlschlag und liess die Dateien
     liegen. Am 18.08. haben sich so 42 Dispo-PDFs gestapelt, obwohl alle
     drei WE-Prognosen nachweislich hochgeladen waren.

     Deshalb: Wenn Dokumente hinterlegt wurden, ist der Lauf erfolgreich -
     und die Meldung darf keines der Reizwoerter enthalten. */
  window.__dispoErgebnis = {dokumente, gruppen: allInserts.length, zeilen: 0};
  if(!allInserts.length){
    msg.innerHTML = (dokumente > 0
      ? `<b>${dokumente} Info-PDF(s) als Download hinterlegt.</b> Artikelzeilen entstehen daraus nicht – Dashboard und WE-Prognose werden bewusst nur abgelegt.<br>`
      : "Keine verwertbaren PDFs.<br>") + debug.join("<br>");
    return;
  }
  // Pro (market, listType) eine neue Upload-Sequenz vergeben
  msg.innerHTML = "Speichere ...";
  let totalRows = 0;
  for(const group of allInserts){
    const {market, listType, upload_date} = group.ctx;
    // Naechste upload_seq fuer (market, list_type)
    const seqQ = await db.from("dispo_items").select("upload_seq").eq("market", market).eq("list_type", listType).order("upload_seq", {ascending: false}).limit(1);
    const nextSeq = (seqQ.data && seqQ.data.length) ? (seqQ.data[0].upload_seq + 1) : 1;
    // Cooldown-Check: fuer jeden Artikel pruefen, ob er in den letzten 2 Uploads erledigt wurde
    const cooldownThresholdSeq = nextSeq - DISPO_COOLDOWN_UPLOADS; // alles >= dieser seq mit done_date counts als cooldown
    const rows = [];
    for(const it of group.items){
      // letztes Done pro (market, art-no, list_type, anmerkung) im aktuellen Markt
      let inCooldown = false;
      const dq = await db.from("dispo_items")
        .select("upload_seq")
        .eq("market", it.market)
        .eq("list_type", it.list_type)
        .eq("article_no", it.article_no || "")
        .eq("anmerkung", it.anmerkung || "")
        .not("done_date", "is", null)
        .order("upload_seq", {ascending: false})
        .limit(1);
      if(dq.data && dq.data.length){
        const lastDoneSeq = dq.data[0].upload_seq;
        if((nextSeq - lastDoneSeq) <= DISPO_COOLDOWN_UPLOADS) inCooldown = true;
      }
      rows.push({...it, upload_seq: nextSeq, in_cooldown: inCooldown});
    }
    // In Batches einfuegen
    const BATCH = 500;
    for(let i = 0; i < rows.length; i += BATCH){
      const slice = rows.slice(i, i + BATCH);
      const r = await db.from("dispo_items").insert(slice);
      if(r.error){ msg.innerHTML = "Fehler beim Speichern: " + r.error.message + "<br>" + debug.join("<br>"); return; }
      totalRows += slice.length;
    }
  }
  msg.innerHTML = `✅ ${totalRows} Artikel gespeichert.<br>` + debug.join("<br>");
  inputEl.value = "";
  await fillDispoListTypeFilter();
  if(document.getElementById("dispoSection").style.display !== "none") loadDispo();
}
/* ---- markt-todo.html Z. 5348–5371 ---- */
async function clearAllDispo(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  if(!confirm("Wirklich ALLE Dispo-Einträge löschen (inkl. Downloads)?\n\nDie Liste ist danach leer, bis du wieder PDFs hochlädst.")) return;
  const msg = document.getElementById("dispoUploadMsg");
  msg.innerHTML = "Lösche ...";
  // 1. Dokumente aus Storage entfernen
  try{
    const dq = await db.from("dispo_documents").select("file_path");
    if(dq.data && dq.data.length){
      const paths = dq.data.map(d => d.file_path).filter(Boolean);
      if(paths.length){
        try{ await db.storage.from("dispo-docs").remove(paths); }catch(e){}
      }
      await db.from("dispo_documents").delete().gte("uploaded_at", "1900-01-01");
    }
  }catch(e){}
  // 2. Items loeschen
  const r = await db.from("dispo_items").delete().gte("upload_seq", 0);
  if(r.error){ msg.innerHTML = "Fehler: " + r.error.message; return; }
  msg.innerHTML = "Alle Dispo-Einträge (Listen + Downloads) wurden gelöscht.";
  dispoState.items = [];
  dispoState.documents = [];
  renderDispo();
}
/* ---- markt-todo.html Z. 6386–6386 ---- */
const WERBUNG_LINE_RE = /^(.+?)\s+([A-Z]{1,3})\s+(\d+)\s+([\dA-Za-z]{1,3})\s+(\d{6,12})(?:\s+\*\d{6,12}\*)?\s+(\d+[,.]?\d*)\s+(\d+[,.]?\d*)\s+(\d+[,.]?\d*)\s+(\d+[,.]?\d*)\s+(-?\d+[,.]?\d*)(.*)$/;
/* ---- markt-todo.html Z. 6392–6392 ---- */
const WERBUNG_SKZ_TEXT = { S: "Sonderartikel", Z: "Zweitplatzierung" };
/* ---- markt-todo.html Z. 6398–6398 ---- */
const WERBUNG_TK_SECTION_KW = ["TIEFKUHL","TIEFKÜHL","TIEFKUEHL","TK-SORT","TK SORT"];
/* ---- markt-todo.html Z. 6402–6412 ---- */
const WERBUNG_TK_NAME_KW = [
  " EIS ", " EIS-", "EISCREME", "SPEISEEIS", "SORBET",
  " ICE ", " ICE-", "ICE-CR", "ICECREAM", "ICE POP",
  "MAGNUM", "CORNETTO", "PIRULO", "MOEVENPICK", "MÖVENPICK",
  "SCHOELLER", "SCHÖLLER", "LANGNESE", "NUII", "SOLERO",
  "S.BIG SANDWICH", "MINI SANDWICH", "BIG POPS", "KAKTUS ICE",
  "PIZZA", "POMMES", "FRITE",
  "FISCHSTAEBCH", "FISCHSTÄBCH", "SEELACHS",
  "TIEFK", "BOFROST",
  "SPINAT-BLATT", "RAHMSPINAT"
];
/* ---- markt-todo.html Z. 6413–6413 ---- */
const WERBUNG_FRISCHE_KEYWORDS = ["FRISCHE","MOPRO","MOLKEREI","OBST","GEMUESE","GEMÜSE","FLEISCH","WURST","KÄSE","KAESE","BEDIENUNG","BROT","BACKWAREN","BACKSHOP"];
/* ---- markt-todo.html Z. 6414–6435 ---- */
function detectSection(headerCandidate){
  const s = String(headerCandidate || "").toUpperCase().trim();
  if(!s) return null;
  if(s.length < 4) return null;
  // Ziffern erlauben (Header koennen "KW 32" o.ae. enthalten), aber nur wenn ein
  // Sektions-Keyword vorkommt und der Text nicht wie eine Datenzeile aussieht.
  // Datenzeilen enthalten typisch eine 10-stellige SAP-Nummer - die schliessen wir aus.
  if(/\b\d{6,}\b/.test(s)) return null;
  /* 01.10.2026: Ein Abschnitt ist im Ordersatz komplett GROSS geschrieben
     ("TROCKENSORTIMENT t nt", "DROGERIE t nt" - die Spaltenkuerzel hinten
     sind klein). Die Hinweiszeilen zu den Artikeln sind gemischt geschrieben
     ("Einleger - nur E-Center, CD Getränke, Alle") und enthielten mit
     "Getränke" ein Abschnittswort - sie wurden deshalb als Abschnitt
     gewertet, der Hinweis ging verloren und die Bevorratung empfahl
     E-Center-Artikel (DEIT 12x1L, Steinfeld, KW 41). */
  const kern = String(headerCandidate || "").trim().replace(/\s+(t|nt)\s+nt$/i, "");
  if(kern !== kern.toUpperCase()) return null;
  for(const kw of ["TROCKENSORTIMENT","MOPRO","FRISCHE","TIEFKUHL","TIEFKÜHL","TIEFKUEHL","OBST","GEMUESE","GEMÜSE","FLEISCH","WURST","KÄSE","KAESE","BROT","BACKWAREN","GETRAENKE","GETRÄNKE","NON FOOD","NONFOOD","DROGERIE","BAZAR"]){
    if(s.includes(kw)) return s;
  }
  return null;
}
/* ---- markt-todo.html Z. 6436–6446 ---- */
function categoryFromSectionAndName(section, name){
  const sec = String(section || "").toUpperCase();
  const nm  = String(name || "").toUpperCase();
  // 1) Explizite TK-Sektion
  if(WERBUNG_TK_SECTION_KW.some(kw => sec.includes(kw))) return "tk";
  // 2) TK aus Artikelnamen (Eis, Pizza, Pommes etc.)
  if(WERBUNG_TK_NAME_KW.some(kw => nm.includes(kw))) return "tk";
  // 3) Frische aus Sektion
  if(WERBUNG_FRISCHE_KEYWORDS.some(kw => sec.includes(kw))) return "frische";
  return "haltbar";
}
/* ---- markt-todo.html Z. 6448–6646 ---- */
async function uploadWerbungPdf(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  if(typeof pdfjsLib === "undefined"){ alert("PDF-Bibliothek nicht geladen. Seite neu laden."); return; }
  const input = document.getElementById("werbungPdfFile");
  const msg = document.getElementById("werbungPdfMsg");
  if(!input.files || !input.files.length){ alert("Bitte Werbe-PDF wählen."); return; }
  const file = input.files[0];
  // KW/Jahr aus Dateinamen ableiten (z.B. "WW 32-26-...")
  let kw = null, year = null;
  const kwm = file.name.match(/WW\s*(\d{1,2})[-\s](\d{2,4})/i);
  if(kwm){ kw = parseInt(kwm[1], 10); const y = parseInt(kwm[2], 10); year = y < 100 ? 2000 + y : y; }
  msg.style.color = "#0c1f3c";
  msg.innerHTML = "Lese PDF …";
  try{
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({data: buf}).promise;
    const articles = [];
    let currentSection = "";
    /* 01.10.2026: Die Spalten "Hinweis / Werbegebiete" stehen im Ordersatz
       in einer eigenen Zeile OBERHALB der Artikelzeile ("Einleger - nur
       E-Center, Alle", "Umleger, 20", "Payback, Alle"). Bisher ging nur der
       Rest der Artikelzeile selbst in den Hinweis. Jetzt werden die
       Zeilen seit der letzten Artikelzeile (hoechstens drei, ohne
       Tabellenkopf) vorangestellt. Das letzte Wort ist das Werbegebiet:
       "Alle" oder eine Zahl (unser Gebiet ist 23, Vorgabe Benedikt 01.10.). */
    let pendingNotes = [];
    const istKopfzeile = (l) => /^(Sortimen|Artikelbezeichnung|Barcode|Seite \d|WW \d|Sortiment|Aktion|hlag)/.test(l) || /\.xlsx$/.test(l) || /\b\d{6,}\b/.test(l) || /^(.*\s)?(t|nt)\s+nt$/i.test(l.trim()) || / = /.test(l);   // 07.10.2026: Legendenzeilen "nur ueber VVK = ..." sind kein Hinweis
    let hatFagSpalte = false;   // 07.10.2026: Tabellenkopf mit "FAG-W-Gruppe" (ab KW 42)   // Warengruppen-Kopf wie "AFG t nt", "BIER t nt" oder nur "t nt"
    let totalLines = 0;
    let failedSapCount = 0;      // Anzahl 10-stelliger SAP-Nrn in Zeilen, die NICHT gematcht wurden
    const failedSaps = new Set(); // eindeutige Beispiel-SAPs die nicht gematcht wurden
    const sampleFails = [];
    for(let pnum = 1; pnum <= pdf.numPages; pnum++){
      const page = await pdf.getPage(pnum);
      const tc = await page.getTextContent();
      // Zeilen aus TextContent rekonstruieren: nach Y-Position gruppieren,
      // Toleranz 2 Pixel, damit leicht verschobene Items in der gleichen
      // visuellen Zeile landen.
      const raw = tc.items.map(i => ({str: i.str, y: i.transform[5], x: i.transform[4], w: (i.width || 0)}));
      raw.sort((a,b) => b.y - a.y || a.x - b.x);
      const lines = [];
      const TOL = 4.0;
      for(const it of raw){
        let placed = false;
        for(const ln of lines){
          if(Math.abs(ln.y - it.y) <= TOL){ ln.items.push(it); placed = true; break; }
        }
        if(!placed) lines.push({y: it.y, items: [it]});
      }
      for(const ln of lines){
        ln.items.sort((a,b) => a.x - b.x);
        // Leerzeichen zwischen Items einfuegen, wenn X-Distanz signifikant ist
        let parts = [];
        let lastEnd = null;
        for(const it of ln.items){
          if(lastEnd !== null && (it.x - lastEnd) > 1.5) parts.push(" ");
          parts.push(it.str);
          lastEnd = it.x + it.w;
        }
        const line = parts.join("").replace(/\s+/g, " ").trim();
        if(!line) continue;
        totalLines++;
        if(/FAG-W-/.test(line)) hatFagSpalte = true;
        const sec = detectSection(line);
        if(sec){ currentSection = sec; pendingNotes = []; continue; }
        const m = WERBUNG_LINE_RE.exec(line);
        if(!m){
          if(!istKopfzeile(line)){ pendingNotes.push(line.trim().replace(/^(t|nt)\s+nt\s+/i, "")); if(pendingNotes.length > 3) pendingNotes.shift(); }
          // Zeilen mit 10-stelliger Zahl (SAP-Nr) sammeln, die aber nicht matchen
          const sapM = line.match(/\b(\d{10})\b/);
          if(sapM){
            failedSapCount++;
            failedSaps.add(sapM[1]);
            if(sampleFails.length < 10) sampleFails.push(line);
          }
        }
        if(m){
          const wpS = parseFloat(m[6].replace(",", "."));
          const wpA = parseFloat(m[8].replace(",", "."));
          /* 07.10.2026: pendingNotes wurde hier VOR dem push geleert - die
             Hinweiszeile ging seit 01.10. immer verloren (KW 42: 0 von 54
             "nur E-Center" erkannt). Jetzt erst nach dem push leeren.
             Neue Spalte "FAG-W-Gruppe" (seit KW 42, 1-3-stellige Zahl am
             Zeilenende) wird abgeschnitten, sonst gilt sie als Werbegebiet
             und jeder Artikel faellt aus der Bevorratung. */
          let rest = m[11].trim();
          if(hatFagSpalte) rest = rest.replace(/\s*\d{1,3}$/, "").trim();
          articles.push({
            sap_artnr: m[5],
            name: m[1].trim(),
            einh_typ: m[2],
            einh_menge: parseInt(m[3], 10),
            skz: /^\d+$/.test(m[4]) ? parseInt(m[4], 10) : null,
            wp_sortiment: wpS,
            wp_aktion: wpA,
            ersparnis_pro_stueck: Math.max(0, wpS - wpA),
            hinweis: [( /^\d+$/.test(m[4]) ? "" : (WERBUNG_SKZ_TEXT[m[4].toUpperCase()] || ("SKZ " + m[4])) ), [...pendingNotes, rest].filter(Boolean).join(" ").replace(/\s+/g, " ")].filter(Boolean).join(" · "),
            section: currentSection || null,
            category: categoryFromSectionAndName(currentSection, m[1].trim()),
            is_frische: categoryFromSectionAndName(currentSection, m[1].trim()) === "frische",
            kw, year,
            uploaded_at: berlinNowForDB()
          });
          pendingNotes = [];
        }
      }
    }
    // Dedupe nach sap_artnr (letzter Eintrag gewinnt)
    const map = new Map();
    for(const a of articles){ map.set(a.sap_artnr, a); }
    const records = Array.from(map.values());
    if(!records.length){
      msg.style.color = "#c62828";
      let dbg = `Keine Werbe-Artikel erkannt. Gelesene Zeilen gesamt: ${totalLines}.`;
      if(sampleFails.length){
        dbg += "<br><br>Beispiel-Zeilen mit 10-stelliger Zahl, die NICHT gematcht werden konnten:";
        for(const f of sampleFails){
          dbg += `<br><code style="background:#f8fafc;padding:2px 4px;font-size:11px;display:inline-block;max-width:100%;overflow:auto">${escapeHtml(f)}</code>`;
        }
      } else {
        dbg += "<br>Keine Zeile mit 10-stelliger Zahl gefunden. Vielleicht andere Format-Struktur oder verschluesselte PDF.";
      }
      msg.innerHTML = dbg;
      return;
    }
    /* NUR DIE EIGENE WOCHE ERSETZEN - geaendert 25.08.2026.

       Vorher wurde der gesamte Ordersatz geloescht. Dadurch lag immer nur EINE
       Woche in der Datenbank, und in der Bevorratung liess sich keine Woche
       auswaehlen - es gab ja nur eine. Vorgabe Benedikt Paul: "hier sollte man
       selektieren koennen, welche Woche man sehen moechte."

       Jetzt wird nur die KW dieser Datei ersetzt. Aeltere Wochen bleiben
       stehen. Faellt die KW aus der Datei nicht heraus (kw oder year leer),
       gilt weiterhin das alte Verhalten - sonst haeuften sich Artikel ohne
       Wochenzuordnung unbemerkt an. */
    let del;
    if(kw && year){
      del = await db.from("promo_articles").delete().eq("kw", kw).eq("year", year);
    } else {
      del = await db.from("promo_articles").delete().gte("uploaded_at", "1900-01-01");
    }
    if(del.error){ msg.style.color = "#c62828"; msg.innerHTML = "Fehler beim Löschen: " + del.error.message; return; }
    const bs = 500;
    for(let i = 0; i < records.length; i += bs){
      const chunk = records.slice(i, i + bs);
      const r = await db.from("promo_articles").insert(chunk);
      if(r.error){ msg.style.color = "#c62828"; msg.innerHTML = "Fehler beim Speichern: " + r.error.message; return; }
    }
    msg.style.color = "#16a34a";
    msg.innerHTML = `${records.length} Werbeartikel gespeichert${kw?` · KW ${kw}/${year}`:""}. Prüfe Abteilungs-Zuordnung …`;
    // Abteilungs-Zuordnung: alle SAP-Nrn der Werbeartikel gegen article_sales joinen
    try {
      const artNrs = records.map(r => r.sap_artnr);
      const abtMap = new Map(); // sap_artnr -> abteilung
      const chunk = 500;
      for(let i = 0; i < artNrs.length; i += chunk){
        const slice = artNrs.slice(i, i + chunk);
        const r = await db.from("article_sales_schnitt").select("sap_artnr,abteilung").in("sap_artnr", slice);
        if(!r.error){
          for(const row of (r.data || [])){
            if(!abtMap.has(row.sap_artnr) && row.abteilung) abtMap.set(row.sap_artnr, row.abteilung);
          }
        }
      }
      const abtCount = {};
      let ohneZuord = 0;
      for(const rec of records){
        const abt = abtMap.get(rec.sap_artnr);
        if(!abt){ ohneZuord++; }
        else { abtCount[abt] = (abtCount[abt]||0) + 1; }
      }
      const sorted = Object.entries(abtCount).sort((a,b)=>b[1]-a[1]);
      let html = `${records.length} Werbeartikel gespeichert${kw?` · KW ${kw}/${year}`:""}.`;
      html += `<div class="small" style="color:#475569;margin-top:6px"><strong>Abteilungs-Zuordnung (aus Umsatz-Excel):</strong></div>`;
      html += `<div class="small" style="color:#475569;margin-top:2px">`;
      html += sorted.map(([a,n]) => `${escapeHtml(a)}: <strong>${n}</strong>`).join(" · ");
      if(ohneZuord > 0){
        html += `${sorted.length?` · `:""}<span style="color:#b45309">ohne Zuordnung: <strong>${ohneZuord}</strong></span>`;
      }
      html += `</div>`;
      if(ohneZuord > 0){
        html += `<div class="small" style="color:#94a3b8;margin-top:4px">"Ohne Zuordnung" heißt: der Werbeartikel steht nicht in der zuletzt hochgeladenen Umsatz-Excel. Diese Artikel bekommen im Bevorratungs-Tab die Standard-Wochen und keine Abteilungs-Kennung.</div>`;
      }
      if(failedSapCount > 0){
        html += `<div class="small" style="color:#b45309;margin-top:6px"><strong>⚠ ${failedSapCount} Zeilen mit 10-stelliger SAP-Nr wurden NICHT als Werbeartikel erkannt.</strong> (${failedSaps.size} verschiedene Artikel)</div>`;
        html += `<details style="margin-top:4px"><summary class="small" style="cursor:pointer;color:#b45309">Erste ${Math.min(sampleFails.length,10)} ungematchte Zeilen anzeigen</summary>`;
        html += sampleFails.slice(0,10).map(f => `<code style="background:#fef3c7;padding:2px 4px;font-size:11px;display:block;margin-top:2px;white-space:pre-wrap">${escapeHtml(f)}</code>`).join("");
        html += `</details>`;
      }
      msg.innerHTML = html;
    } catch(e){
      msg.innerHTML = `${records.length} Werbeartikel gespeichert. Abteilungs-Zuordnung konnte nicht ermittelt werden: ${escapeHtml(String(e.message||e))}`;
    }
  }catch(e){
    msg.style.color = "#c62828";
    msg.innerHTML = "Fehler beim Lesen: " + (e && e.message ? e.message : String(e));
  }
}
/* ---- markt-todo.html Z. 6648–6654 ---- */
async function clearWerbungPdf(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  if(!confirm("Werbe-Ordersatz komplett löschen?")) return;
  const r = await db.from("promo_articles").delete().gte("uploaded_at", "1900-01-01");
  if(r.error){ alert("Fehler: " + r.error.message); return; }
  document.getElementById("werbungPdfMsg").innerHTML = "Werbe-Ordersatz gelöscht.";
}
/* ---- markt-todo.html Z. 6677–6695 ---- */
const AUTO_ZIELE = {
  kennzahlen:    { feld: "metricsExcelFile",  msg: "metricsUploadMsg",   fn: "uploadMetricsExcel",  text: "Kennzahlen (Abschriften / Umsatz)", tabelle: "metrics", mehrere: true  },
  umsatzwoche:   { feld: "umsatzWocheFile",   msg: "umsatzWocheMsg",     fn: "uploadUmsatzWoche",   text: "Umsatzbericht je Woche",            tabelle: "kennzahlen", mehrere: true  },
  negbestand:    { feld: "negBestandFile",    msg: "negBestandMsg",      fn: "uploadNegativbestand",text: "Null- und Negativbestände",         tabelle: "negativbestand", mehrere: true  },
  frequenz:      { feld: "backshopExcelFile", msg: "backshopUploadMsg",  fn: "uploadBackshopExcel", text: "Backshop-Frequenz",                 tabelle: "backshop_sales",   mehrere: true  },
  artikeltag:    { feld: "artikelTagFile",    msg: "artikelTagMsg",      fn: "uploadArtikelumsatz", text: "Artikelumsatz je Markt (täglich)",  tabelle: "artikel_kennzahlen",  mehrere: true  },
  bevorratung:   { feld: "werbungUmsatzFile", msg: "werbungUmsatzMsg",   fn: "uploadWerbungUmsatz", text: "Bevorratung (Umsatz-Kreuztabelle)", tabelle: "article_sales_weekly",      mehrere: false },
  spannenanalyse:{ feld: "spannenFile",       msg: "spannenMsg",         fn: "uploadSpannenanalyse",text: "Spannenanalyse (wöchentlich)",      tabelle: "spannenanalyse",      mehrere: false },
  dispo:         { feld: "dispoPdfFiles",     msg: "dispoUploadMsg",     fn: "uploadDispoPdfs",     text: "Dispo",                             tabelle: "dispo_documents · dispo_items",       mehrere: true  },
  werbung:       { feld: "werbungPdfFile",    msg: "werbungPdfMsg",      fn: "uploadWerbungPdf",    text: "Werbe-Aktions-PDF",                 tabelle: "promo_articles · article_sales_schnitt",     mehrere: false },
  ordersatz:     { feld: "ordersatzPdfFile",  msg: "ordersatzUploadMsg", fn: "uploadOrdersatzPdf",  text: "Backshop-Ordersatz",                tabelle: "ordersatz_items",  mehrere: false },
  regaldaten:    { feld: "regalFile",         msg: "regalMsg",           fn: "uploadRegaldaten",    text: "Regaldaten (Artikel je Regal)",     tabelle: "artikel_regal",       mehrere: false },
  scanquote:     { feld: "scanquoteFile",     msg: "scanquoteMsg",       fn: "uploadScanquote",     text: "Scanquote je Kassierer",            tabelle: "scanquote",           mehrere: false },
  aktion:        { feld: "aktionFile",        msg: "aktionMsg",          fn: "uploadAktionsumsatz", text: "Aktionsumsatz (wöchentlich)",       tabelle: "aktion_woche · article_sales_weekly", mehrere: true  },
  wochenumsatz:  { feld: "wochenumsatzFile",  msg: "wochenumsatzMsg",    fn: "uploadWochenumsatz",  text: "Wochenumsatz je Markt (Kreuztabelle)", tabelle: "umsatz_woche",     mehrere: false },
  bestandsverlauf:{feld: "bestandFile",       msg: "bestandMsg",         fn: "uploadBestandsverlauf", text: "Bestandsverlauf je Abteilung",    tabelle: "bestandsverlauf",     mehrere: false },
  wareneingang:  { feld: "weFile",            msg: "weMsg",              fn: "uploadWareneingang",  text: "Wareneingangskontrollliste",        tabelle: "wareneingang",        mehrere: false },
  verwerfen:     { feld: null,                msg: null,                 fn: null,                  text: "Wird nicht gebraucht – verworfen",  tabelle: "—",                   mehrere: true  },
};
/* ---- markt-todo.html Z. 6700–6840 ---- */
async function autoErkenne(file){
  const name = String(file.name || "");

  if(/\.pdf$/i.test(name)){
    // Am 20.08.2026 von Benedikt als versehentlich weitergeleitet bestaetigt.
    if(/Artikel[_ ]?zur[_ ]?Bestandskontrolle/i.test(name))                               return {art:"verwerfen", grund:"Artikel zur Bestandskontrolle – wird nicht gebraucht"};
    if(/_FEA_|Aktionsartikel|Distributionsanalyse|WE[_ ]?Prognose|Dashboard/i.test(name)) return {art:"dispo", grund:"Dateiname (Dispo-Merkmal)"};
    if(/MeinGenuss|Sofortauslieferung|WW\s*\d{2}\s*-\s*\d{2}/i.test(name))                return {art:"werbung", grund:"Dateiname (MeinGenuss / WW KW-JJ)"};
    if(/ordersatz|OS[_ ]?Lager|bebildert/i.test(name))                                    return {art:"ordersatz", grund:"Dateiname (Ordersatz)"};
    return {art:null, grund:"PDF ohne bekanntes Merkmal im Namen"};
  }

  // Excel und CSV: in die Datei sehen
  let rows = [];
  /* wb liegt bewusst AUSSERHALB des try - die Umsatz-Erkennung weiter unten
     muss das Blatt "Filter" mitlesen koennen (25.08.2026). */
  let wb = null;
  try{
    wb = XLSX.read(await file.arrayBuffer(), {type:"array"});
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:false}).slice(0, 12);
  }catch(e){
    return {art:null, grund:"Datei nicht lesbar: " + (e && e.message ? e.message : e)};
  }
  const flach = rows.map(r => (r||[]).map(c => String(c==null?"":c)).join(" ")).join(" | ").toLowerCase();
  const titel = String(((rows[0]||[])[0]) || "").toLowerCase();

  /* Regaldaten zuerst pruefen: Die Datei heisst ebenfalls "UMSATZ..." und
     wuerde sonst bei den Kennzahlen landen. Eindeutig ist die Kopfzeile -
     "Regalnummer" kommt in keinem anderen Bericht vor. */
  /* Bestandsverlauf VOR den Regaldaten pruefen. Beide Berichte tragen eine
     Kopfzeile mit "Markt" und "Abteilung"; eindeutig ist nur der Titel in
     Zeile 1 bzw. die Spalte "Anfangsbestand". Ergaenzt 19.08.2026 - vorher
     gab es fuer diesen Bericht gar keinen Zweig, er landete deshalb seit
     Wochen unerkannt in unvollstaendig/. */
  /* Null- und Negativbestände zuerst: Der Titel ist eindeutig, und der Bericht
     traegt in der Kopfzeile "Bestandsartikel" - das kommt in keinem anderen vor. */
  if(/^null\s*und\s*negativbest/.test(titel))         return {art:"negbestand", grund:"Titelzelle „Null und Negativbestände“"};
  if(/negativbest/i.test(name))                       return {art:"negbestand", grund:"Dateiname „Negativbestände“"};
  if(/bestandsartikel/.test(flach))                   return {art:"negbestand", grund:"Kopfzeile enthält „Bestandsartikel“"};
  if(/^wareneingangskontrollliste/.test(titel))       return {art:"wareneingang", grund:"Titelzelle „Wareneingangskontrollliste“"};
  if(/wareneingangskontroll/i.test(name))            return {art:"wareneingang", grund:"Dateiname „Wareneingangskontrollliste“"};
  if(/^bestandsverlauf/.test(titel))                 return {art:"bestandsverlauf", grund:"Titelzelle „Bestandsverlauf“"};
  if(/anfangs\s*-?\s*bestand/.test(flach))           return {art:"bestandsverlauf", grund:"Kopfzeile enthält „Anfangsbestand“"};
  if(/bestandsverlauf/i.test(name))                  return {art:"bestandsverlauf", grund:"Dateiname „Bestandsverlauf“"};
  if(/regalnummer/.test(flach)) return {art:"regaldaten", grund:"Kopfzeile enthält „Regalnummer“"};
  if(/regaldaten/i.test(name))  return {art:"regaldaten", grund:"Dateiname „Regaldaten“"};
  if(/scanquote/.test(flach))   return {art:"scanquote", grund:"Titelzelle „Scanquote“"};
  if(/scanquote/i.test(name))   return {art:"scanquote", grund:"Dateiname „Scanquote“"};
  /* Aktionsumsatz - neu 02.09.2026. Der Bericht heisst im BO "Aktionen",
     die Datei aber "Aktionsumsatz_<TT_MM_JJJJ>_<HH_MM>.xlsm". Beides faengt
     die Regel, damit eine Umbenennung im BO sie nicht ins Leere laufen laesst. */
  /* 24.11.2026: zuerst am INHALT. Von Hand gezogene Exporte heissen
     "Aktionen_<Marktnr>_<Datum>.xlsm"; mit dem Zeitstempel-Vorsatz des Mail-Holers
     greift "^aktionen" unten nicht - zwei Dateien blieben "nicht zugeordnet".
     Merkmal: Titelzelle "Aktionen" UND eine Zelle genau "Aktionsumsatz"/"Aktionsumsatz Vj"
     in den ersten zwoelf Zeilen. Das hat kein anderer Bericht. */
  if(/^aktionen\s*$/.test(titel) && rows.some(r => (r||[]).some(c => /^aktionsumsatz( vj)?$/i.test(String(c==null?"":c).trim()))))
    return {art:"aktion", grund:"Titelzelle „Aktionen“ und Zeilen „Aktionsumsatz“"};
  if(/aktionsumsatz|^aktionen[_ ]/i.test(name)) return {art:"aktion", grund:"Dateiname „Aktionsumsatz“"};

  if(/^spannenanalyse/.test(titel)) return {art:"spannenanalyse", grund:"Titelzelle „Spannenanalyse“"};
  if(/spannenanalyse/i.test(name))  return {art:"spannenanalyse", grund:"Dateiname „Spannenanalyse“"};

  /* Drei Berichte tragen alle den Titel „Umsatz“. Unterschieden werden sie
     an der Kopfzeile, nicht am Namen:
       „Warenrohg.“  -> Artikelumsatz je Markt, Tagesbericht (artikeltag)
       „Menge Aktion“-> Bevorratungs-Kreuztabelle (bevorratung)
       sonst         -> Umsatzkennzahlen je Woche (kennzahlen)
     Bis 20.08.2026 fuehrten beide ersten Faelle auf den Bevorratungs-
     Importer; der Tagesbericht ist deshalb nie angekommen. */
  if(/warenrohg/.test(flach))                                    return {art:"artikeltag",  grund:"Kopfzeile enthält „Warenrohg.“ (Tagesbericht je Markt)"};
  if(/menge aktion/.test(flach) && /(artikel|gtin)/.test(flach))  return {art:"bevorratung", grund:"Kopfzeile enthält „Menge Aktion“ und Artikel/GTIN"};
  if(/^abschriften/.test(titel))  return {art:"kennzahlen", grund:"Titelzelle „Abschriften“"};
  if(/^frequenz/.test(titel))     return {art:"frequenz",   grund:"Titelzelle „Frequenz“"};

  /* WOCHENUMSATZ-KREUZTABELLE (Jahr x Woche x Markt), neu 02.09.2026.
     MUSS VOR dem Namensfallback „Umsatz“ weiter unten stehen. Beim Prüfen
     der Übergabe getestet: die Datei UMSATZ02092026103954202.xlsx wurde
     sonst als „kennzahlen“ erkannt und wäre in den metrics-Importer
     gelaufen - die falsche Tabelle, weil der Dateiname mit UMSATZ beginnt.
     Das Merkmal ist eindeutig und hat kein anderer Bericht: Kopfzeile in
     Zeile 1 mit „Jahr“ UND „Woche“ als erste beiden Spalten. */
  {
    const k1 = (rows[0]||[]).map(c=>String(c==null?"":c).trim().toLowerCase());
    if(k1[0]==="jahr" && k1[1]==="woche" && k1.some(c=>/^gesamtergebnis/.test(c)))
      return {art:"wochenumsatz", grund:"Kreuztabelle Jahr × Woche × Markt (Wochenumsatz)"};
  }

  /* WOCHEN-UMSATZBERICHT gegen TAGES-DASHBOARD (25.08.2026).

     Beide tragen den Titel „Umsatz“, beide sind Kreuztabellen mit den
     Maerkten als Spalten und der Kopfzeile in Zeile 4. Sie unterscheiden sich
     AUSSCHLIESSLICH im Zeitfilter:
       1 Tag   -> Kennzahlen-Dashboard  -> Tabelle metrics
       7 Tage  -> Wochen-Umsatzbericht  -> Tabelle kennzahlen

     Deshalb muss hier das Blatt „Filter“ mitgelesen werden. Ohne das ging der
     Wochenbericht acht Tage lang ins Leere: erkannt als „kennzahlen“,
     weitergereicht an den metrics-Importer, dort am Format gescheitert - und
     trotzdem als Erfolg verbucht. */
  if(/^umsatz/.test(titel) || /^abteilung/.test(titel)){
    /* Kopfzeile „Abteilung“ steht bei geplanter Auslieferung in Zeile 4,
       beim manuellen Abruf in Zeile 1. Beide Faelle pruefen. */
    const kreuz = [0,3].some(z => /^abteilung/.test(String(((rows[z]||[])[0])||"").trim().toLowerCase()));
    let tage=0;
    try{
      const fb=wb.SheetNames.find(n=>/^(Filter|Kreuztabelle Metadaten)$/i.test(n));
      if(fb){
        const zeilen=XLSX.utils.sheet_to_json(wb.Sheets[fb],{header:1,defval:null,raw:false});
        const ft=zeilen.map(r=>(r||[]).join(" ")).join(" \n ");
        const mz=ft.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
        if(mz){
          const a=new Date(`${mz[3]}-${mz[2]}-${mz[1]}`), b=new Date(`${mz[6]}-${mz[5]}-${mz[4]}`);
          tage=Math.round((b-a)/86400000)+1;
        }else{
          // Metadaten-Form: "Letzter Arbeitstag (von)" / "(bis)"
          let v="",bi="";
          for(const r of zeilen){
            const z=(r||[]).map(c=>String(c==null?"":c).trim());
            const nimm=(m)=>{const i=z.findIndex(x=>m.test(x)); return i<0?"":(z.slice(i+1).find(x=>x)||"");};
            const d=(w)=>{const x=String(w).match(/(\d{2})\.(\d{2})\.(\d{4})/); return x?`${x[3]}-${x[2]}-${x[1]}`:"";};
            if(!v) v=d(nimm(/^Letzter Arbeitstag \(von\)/i))||v;
            const b2=d(nimm(/^Letzter Arbeitstag \(bis\)/i)); if(b2&&!bi) bi=b2;
          }
          if(v&&bi) tage=Math.round((new Date(bi)-new Date(v))/86400000)+1;
        }
      }
    }catch(e){ /* ohne Filterblatt bleibt tage 0 -> faellt auf kennzahlen zurueck */ }
    if(kreuz && tage>=6) return {art:"umsatzwoche", grund:`Kreuztabelle „Umsatz“ über ${tage} Tage (Wochenbericht)`};
    if(/^abteilung/.test(titel)) return {art:"umsatzwoche", grund:"Kreuztabelle mit Kopfzeile „Abteilung“ in Zeile 1"};
    return {art:"kennzahlen", grund:tage?`Titelzelle „Umsatz“, Zeitraum ${tage} Tag(e)`:"Titelzelle „Umsatz“"};
  }
  // Rueckfallebene: der Dateiname
  if(/abschriften/i.test(name))   return {art:"kennzahlen",  grund:"Dateiname „Abschriften“"};
  if(/frequenz/i.test(name))      return {art:"frequenz",    grund:"Dateiname „Frequenz“"};
  if(/artikelumsatz/i.test(name)) return {art:"artikeltag",  grund:"Dateiname „Artikelumsatz“"};
  if(/bevorratung/i.test(name))   return {art:"bevorratung", grund:"Dateiname „Bevorratung“"};
  if(/umsatz/i.test(name))        return {art:"kennzahlen",  grund:"Dateiname „Umsatz“"};
  return {art:null, grund:"kein bekanntes Merkmal – Titelzelle: „" + (titel || "leer") + "“"};
}
/* ---- markt-todo.html Z. 6842–6853 ---- */
async function autoSortieren(){
  const input = document.getElementById("autoFiles");
  if(!input.files || !input.files.length) return null;
  const gruppen = {};
  const unbekannt = [];
  for(const f of Array.from(input.files)){
    const e = await autoErkenne(f);
    if(!e.art){ unbekannt.push({file:f, grund:e.grund}); continue; }
    (gruppen[e.art] = gruppen[e.art] || []).push({file:f, grund:e.grund});
  }
  return {gruppen, unbekannt};
}
/* ---- markt-todo.html Z. 6855–6886 ---- */
async function autoPruefen(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const msg = document.getElementById("autoMsg");
  const input = document.getElementById("autoFiles");
  if(!input.files || !input.files.length){ msg.style.color="#c62828"; msg.innerHTML="Bitte zuerst Dateien auswählen."; return; }
  msg.style.color = "#0c1f3c";
  msg.innerHTML = "Prüfe " + input.files.length + " Datei(en) …";

  const {gruppen, unbekannt} = await autoSortieren();
  let html = "";
  for(const art of Object.keys(gruppen)){
    const ziel = AUTO_ZIELE[art];
    html += `<div style="margin-top:8px"><strong>${escapeHtml(ziel.text)}</strong>`;
    html += ziel.fn
      ? ` <span style="color:#64748b">→ Tabelle <code>${escapeHtml(ziel.tabelle)}</code></span>`
      : ` <span style="color:#b45309">→ wird nicht gespeichert</span>`;
    if(ziel.fn && !ziel.mehrere && gruppen[art].length > 1) html += ` <span style="color:#b45309">— nacheinander, ${gruppen[art].length} Dateien</span>`;
    html += "</div>";
    for(const g of gruppen[art]){
      html += `<div class="small" style="color:#475569;margin-left:12px">• ${escapeHtml(g.file.name)} <span style="color:#94a3b8">(${Math.round(g.file.size/1024)} KB · erkannt an: ${escapeHtml(g.grund)})</span></div>`;
    }
  }
  if(unbekannt.length){
    html += `<div style="margin-top:10px;color:#c62828"><strong>Nicht zugeordnet – wird NICHT hochgeladen:</strong></div>`;
    for(const u of unbekannt){
      html += `<div class="small" style="margin-left:12px;color:#c62828">• ${escapeHtml(u.file.name)} <span style="color:#94a3b8">(${escapeHtml(u.grund)})</span></div>`;
    }
    html += `<div class="small" style="margin-left:12px;color:#64748b">Diese Dateien bitte über das passende Feld weiter unten einspielen.</div>`;
  }
  msg.style.color = "#0c1f3c";
  msg.innerHTML = html || "Keine Datei konnte zugeordnet werden.";
}
/* ---- markt-todo.html Z. 6888–6938 ---- */
async function autoHochladen(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const msg = document.getElementById("autoMsg");
  const input = document.getElementById("autoFiles");
  if(!input.files || !input.files.length){ msg.style.color="#c62828"; msg.innerHTML="Bitte zuerst Dateien auswählen."; return; }

  const {gruppen, unbekannt} = await autoSortieren();
  const arten = Object.keys(gruppen);
  if(!arten.length){ msg.style.color="#c62828"; msg.innerHTML="Keine Datei konnte zugeordnet werden – es wurde nichts hochgeladen."; return; }

  let bericht = "";
  for(const art of arten){
    const ziel = AUTO_ZIELE[art];
    // Bewusst verworfene Arten haben keine Zielfunktion - nur vermerken.
    if(!ziel.fn){
      bericht += `<div style="margin-top:6px;color:#b45309"><strong>${escapeHtml(ziel.text)}</strong> – `
               + `${gruppen[art].map(g=>escapeHtml(g.file.name)).join(", ")}<br>`
               + `<span class="small" style="margin-left:12px">erkannt, aber absichtlich nicht gespeichert.</span></div>`;
      continue;
    }
    const feld = document.getElementById(ziel.feld);
    const pakete = ziel.mehrere ? [gruppen[art].map(g => g.file)] : gruppen[art].map(g => [g.file]);

    for(const paket of pakete){
      msg.style.color = "#0c1f3c";
      msg.innerHTML = bericht + `<div style="margin-top:6px">→ ${escapeHtml(ziel.text)}: ${paket.map(f=>escapeHtml(f.name)).join(", ")} …</div>`;
      const dt = new DataTransfer();
      for(const f of paket) dt.items.add(f);
      feld.files = dt.files;
      try{
        await window[ziel.fn]();
      }catch(e){
        bericht += `<div style="color:#c62828">✗ ${escapeHtml(ziel.text)}: ${escapeHtml(e && e.message ? e.message : String(e))}</div>`;
        continue;
      }
      // Die Rueckmeldung der aufgerufenen Funktion uebernehmen - sie weiss am
      // besten, was passiert ist, und faerbt Fehler rot ein.
      const quelle = document.getElementById(ziel.msg);
      const rueck = quelle ? quelle.innerHTML : "";
      bericht += `<div style="margin-top:6px"><strong>${escapeHtml(ziel.text)}</strong> – ${paket.map(f=>escapeHtml(f.name)).join(", ")}<br>`
               + `<span class="small" style="margin-left:12px">${rueck || "abgeschlossen"}</span></div>`;
      feld.files = new DataTransfer().files;   // Feld wieder leeren
    }
  }
  if(unbekannt.length){
    bericht += `<div style="margin-top:10px;color:#c62828"><strong>Nicht zugeordnet und deshalb übersprungen:</strong> `
             + unbekannt.map(u=>escapeHtml(u.file.name)).join(", ") + "</div>";
  }
  msg.style.color = "#0c1f3c";
  msg.innerHTML = bericht;
}
/* ---- markt-todo.html Z. 6967–6982 ---- */
function zahlAusZelle(roh, text){
  if(typeof roh === "number" && isFinite(roh)) return roh;
  let s = String(roh==null ? (text==null?"":text) : roh).trim();
  if(s === "") return null;
  s = s.replace(/[^\d,.\-]/g, "");
  if(!/\d/.test(s)) return null;      // "#" oder "-" ist kein Umsatz, sondern leer
  const letzterPunkt = s.lastIndexOf("."), letztesKomma = s.lastIndexOf(",");
  const trenner = letzterPunkt > letztesKomma ? "." : (letztesKomma >= 0 ? "," : "");
  if(trenner){
    const teile = s.split(trenner);
    const nach = teile.pop();
    s = teile.join("").replace(/[.,]/g, "") + "." + nach;
  }
  const n = Number(s);
  return isFinite(n) ? n : null;
}
/* ---- markt-todo.html Z. 7002–7119 ---- */
async function uploadWareneingang(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input=document.getElementById("weFile"), msg=document.getElementById("weMsg");
  if(!input||!input.files||!input.files.length){ alert("Bitte die Wareneingangs-Excel wählen."); return; }
  msg.style.color="#0c1f3c"; msg.innerHTML="Lese Excel …";
  try{
    const wb=XLSX.read(await input.files[0].arrayBuffer(),{type:"array"});
    const sn=wb.SheetNames.find(n=>n.toLowerCase().includes("tabelle"))||wb.SheetNames[0];
    const txt=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:false});
    const roh=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:true});

    let kz=-1,kopf=[];
    for(let z=0;z<Math.min(txt.length,15);z++){
      const k=(txt[z]||[]).map(c=>String(c==null?"":c).replace(/\s+/g," ").trim().toLowerCase());
      if(k.some(x=>x.startsWith("markt"))&&k.some(x=>x.startsWith("abteilung"))&&k.some(x=>x.includes("lieferant"))){kz=z;kopf=k;break;}
    }
    if(kz<0){ msg.style.color="#c62828";
      msg.innerHTML="Keine Kopfzeile mit „Markt“, „Abteilung“ und „Lieferant“ gefunden."; return; }
    const sp=(...n)=>{for(const x of n){const i=kopf.findIndex(k=>k.replace(/[\s.\[\]]/g,"").startsWith(x));if(i>=0)return i;}return -1;};
    const cM=sp("markt"),cA=sp("abteilung"),cL=sp("tatsächlicherlieferant","tatsaechlicherlieferant","lieferant"),
          cEK=sp("week"),cBW=sp("webezugswert"),cVK=sp("wevk"),
          cBS=sp("webuchungssp"),cBZ=sp("webezugssp"),cAW=sp("abwspanne");

    // Zeitraum aus dem Blatt "Filter", Ende des aktuellen Jahres nehmen
    let stand=new Date().toISOString().slice(0,10);
    const fn=wb.SheetNames.find(n=>n.toLowerCase().includes("filter"));
    if(fn){
      const ft=XLSX.utils.sheet_to_json(wb.Sheets[fn],{header:1,defval:null,raw:false})
                .map(r=>(r||[]).join(" ")).join(" ");
      const m=ft.match(/AJ:\s*\d{2}\.\d{2}\.\d{4}\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
      if(m) stand=`${m[3]}-${m[2]}-${m[1]}`;
    }

    const ERG=new Set(["ergebnis","gesamtergebnis",""]);
    const zahl=(i,c)=>c<0?null:zahlAusZelle((roh[i]||[])[c],(txt[i]||[])[c]);
    const saetze=[], maerkte=new Set(), lfd={}; let ueber=0;
    for(let i=kz+1;i<txt.length;i++){
      const r=txt[i]||[];
      const markt=String(r[cM]==null?"":r[cM]).trim();
      const abt  =String(r[cA]==null?"":r[cA]).trim();
      const lief =String(r[cL]==null?"":r[cL]).trim();
      if(!markt||ERG.has(markt.toLowerCase())||ERG.has(abt.toLowerCase())||ERG.has(lief.toLowerCase())){ ueber++; continue; }
      maerkte.add(markt);
      /* lfd_nr MUSS hochgezaehlt werden. Der Primaerschluessel ist
         (markt, abteilung, lieferant, stand, lfd_nr); ich hatte hier am
         19.08. fest 1 eingetragen. Damit wirkte der Schluessel faktisch als
         (markt, abteilung, lieferant, stand) - und eine EINZIGE doppelte
         Kombination liess den GESAMTEN Import scheitern.

         Genau das ist am 21.08. passiert: die Datei enthielt
         (Freckenfeld, Food Abteilung, Benedikt Paul e.K.) in Zeile 89 UND 90.
         Ergebnis: "duplicate key value violates unique constraint
         wareneingang_pkey", nichts gespeichert, der Wareneingang blieb vier
         Tage auf dem Stand vom 19.08. stehen. Der Nachtlauf hat die Dublette
         lokal nachgewiesen.

         Doppelte Zeilen sind im Bericht LEGITIM - derselbe Lieferant kann an
         einem Tag zweimal in dieselbe Abteilung liefern. Sie gehoeren also
         beide gespeichert, nicht entfernt. */
      const schl = markt+"|"+abt+"|"+lief;
      lfd[schl] = (lfd[schl] || 0) + 1;
      saetze.push({markt, abteilung:abt, lieferant:lief, stand, lfd_nr:lfd[schl],
        we_ek:zahl(i,cEK), we_bezugswert_ek:zahl(i,cBW), we_vk_netto:zahl(i,cVK),
        we_buchungssp:zahl(i,cBS), we_bezugssp:zahl(i,cBZ), abw_spanne:zahl(i,cAW)});
    }
    if(!saetze.length){ msg.style.color="#c62828";
      msg.innerHTML="Keine Datenzeilen erkannt ("+ueber+" übersprungen)."; return; }

    /* KONTROLLSUMME - ergaenzt 22.08.2026, dieselbe Lehre wie beim
       Artikelumsatz. Dort kam der Bericht drei Tage lang abgeschnitten an,
       ohne dass irgendetwas einen Fehler meldete; aufgefallen ist es erst
       beim Bauen eines anderen Importers. Der Wareneingang haette dieselbe
       stille Luecke gehabt.

       Die Zeile "Gesamtergebnis" steht direkt unter der Kopfzeile und traegt
       den Wareneingang aller Maerkte. Gemessen am 22.08.2026: Summe der
       187 Datenzeilen 321.369 EUR gegen 321.374 EUR in der Zeile - 5 EUR
       Unterschied durch Zeilenrundung, also 0,002 %. Ein Prozent Toleranz
       ist reichlich und faengt jeden echten Abbruch. */
    let sollEK=null;
    for(let i=kz+1;i<Math.min(kz+4,txt.length);i++){
      if(String(((txt[i]||[])[cM])||"").trim().toLowerCase()==="gesamtergebnis"){ sollEK=zahl(i,cEK); break; }
    }
    const istEK=saetze.reduce((a,x)=>a+(x.we_ek||0),0);
    if(sollEK!=null && Math.abs(sollEK)>100 && Math.abs(istEK-sollEK)/Math.abs(sollEK) > 0.01){
      const fehlt=(1-istEK/sollEK)*100;
      msg.style.color="#c62828";
      msg.innerHTML=`<b>Datei unvollständig – nichts gespeichert.</b><br>
        Die ${saetze.length} Datenzeilen ergeben ${istEK.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} €,
        die Zeile „Gesamtergebnis“ nennt aber ${sollEK.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} € –
        es fehlen ${fehlt.toFixed(1)} %. Der Export im EDEKA-BO ist abgebrochen und muss neu gezogen werden.`;
      return;
    }

    msg.innerHTML=`${saetze.length.toLocaleString("de-DE")} Zeilen aus ${maerkte.size} Markt/Märkten – wird gespeichert …`;
    // Denselben Stand ersetzen, aeltere Staende bleiben stehen
    for(const m of maerkte){
      const del=await db.from("wareneingang").delete().eq("markt",m).eq("stand",stand);
      if(del.error) throw del.error;
    }
    for(let i=0;i<saetze.length;i+=500){
      const {error}=await db.from("wareneingang").insert(saetze.slice(i,i+500));
      if(error) throw error;
      msg.innerHTML=`Gespeichert: ${Math.min(i+500,saetze.length).toLocaleString("de-DE")} von ${saetze.length.toLocaleString("de-DE")} …`;
    }
    const k=await kontrollsumme("wareneingang",
      q=>q.eq("stand",stand).in("markt",[...maerkte]), saetze.length);
    const {count}=await db.from("wareneingang").select("*",{count:"exact",head:true});
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML=`${k.ok?"✅":"⚠"} <b>${saetze.length.toLocaleString("de-DE")} Zeilen</b> gelesen · Stand ${formatDateDE(stand)}<br>
      Märkte: ${[...maerkte].join(", ")} · in der Datenbank stehen jetzt <b>${(count||0).toLocaleString("de-DE")}</b> Zeilen.`
      + kontrollzeile(k, `Wareneingang ${formatDateDE(stand)}`);
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML="Fehler: "+escapeHtml(e.message||String(e));
  }
}
/* ---- markt-todo.html Z. 7188–7275 ---- */
async function uploadNegativbestand(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input=document.getElementById("negBestandFile");
  const msg=document.getElementById("negBestandMsg");
  if(!input||!input.files||!input.files.length){ alert("Bitte Datei auswählen."); return; }
  const bericht=[]; let gesamt=0;
  msg.style.color="#64748b"; msg.innerHTML="Datei wird gelesen …";
  try{
    for(const datei of Array.from(input.files)){
      const wb=XLSX.read(await datei.arrayBuffer(),{type:"array"});
      const sn=wb.SheetNames.find(n=>/^(Tabelle|Kreuztabelle)$/i.test(n))||wb.SheetNames[0];
      const fb=wb.SheetNames.find(n=>/^(Filter|Kreuztabelle Metadaten)$/i.test(n));
      const txt=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:false});
      const roh=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:true});

      /* Stand: der Zeitfilter heisst hier "LJ:", nicht "AJ:" - laufendes Jahr
         statt Vorjahresvergleich. Beide Formen zulassen. */
      let stand="";
      if(fb){
        const ft=XLSX.utils.sheet_to_json(wb.Sheets[fb],{header:1,defval:null,raw:false})
          .map(r=>(r||[]).join(" ")).join(" \n ");
        const m=ft.match(/(?:LJ|AJ):\s*(\d{2})\.(\d{2})\.(\d{4})/);
        if(m) stand=`${m[3]}-${m[2]}-${m[1]}`;
      }
      if(!stand){
        const dn=String(datei.name||"").match(/(\d{2})_(\d{2})_(\d{4})/);
        stand = dn ? `${dn[3]}-${dn[2]}-${dn[1]}` : todayISO();
      }

      let kz=-1,kopf=[];
      for(let z=0;z<Math.min(txt.length,12);z++){
        const k=(txt[z]||[]).map(c=>String(c==null?"":c).replace(/\s+/g," ").trim().toLowerCase());
        if(k.some(x=>x.startsWith("markt"))&&k.some(x=>x.startsWith("bestandsartikel"))){kz=z;kopf=k;break;}
      }
      if(kz<0){ bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Kopfzeile mit „Markt“ und „Bestandsartikel“.</div>`); continue; }
      const sp=(...n)=>{for(const x of n){const i=kopf.findIndex(k=>k.replace(/[\s.\[\]]/g,"").startsWith(x));if(i>=0)return i;}return -1;};
      const cM=sp("markt"), cNr=sp("bestandsartikel"), cMenge=sp("bestandinbasisme","bestandinbasis"),
            cEk=sp("bestandek"), cVk=sp("bestandvk");
      // Bezeichnung ist die ZWEITE Spalte, die mit "bestandsartikel" beginnt
      let cBez=-1;
      for(let i=cNr+1;i<kopf.length;i++){ if(kopf[i].replace(/[\s.]/g,"").startsWith("bestandsartikel")){cBez=i;break;} }

      const zahl=(i,c)=>c<0?null:zahlAusZelle((roh[i]||[])[c],(txt[i]||[])[c]);
      const saetze=[]; const gesehen=new Set(); let ueber=0;
      for(let i=kz+1;i<txt.length;i++){
        const r=txt[i]||[];
        const markt=String(r[cM]==null?"":r[cM]).trim();
        const nr=String(r[cNr]==null?"":r[cNr]).trim();
        if(!markt||!nr||/^gesamt/i.test(markt)||/^ergebnis$/i.test(nr)){ ueber++; continue; }
        if(!/\d/.test(nr)){ ueber++; continue; }
        const schl=markt+"|"+nr;
        if(gesehen.has(schl)){ ueber++; continue; }
        gesehen.add(schl);
        saetze.push({markt, sap_artnr:nr,
          bezeichnung: cBez<0?null:String(r[cBez]==null?"":r[cBez]).trim()||null,
          menge:zahl(i,cMenge), bestand_ek:zahl(i,cEk), bestand_vk:zahl(i,cVk), stand});
      }
      if(!saetze.length){
        bericht.push(`<div style="color:#15803d">✅ ${escapeHtml(datei.name)}: keine Null- oder Negativbestände für ${formatDateDE(stand)}. Das ist die gute Nachricht.</div>`);
        // Trotzdem den Tag als geprueft vermerken: alte Zeilen dieses Standes weg
        await db.from("negativbestand").delete().eq("stand",stand);
        continue;
      }
      // Denselben Stand vollstaendig ersetzen, aeltere Tage bleiben stehen
      const del=await db.from("negativbestand").delete().eq("stand",stand);
      if(del.error) throw del.error;
      for(let i=0;i<saetze.length;i+=500){
        const {error}=await db.from("negativbestand").insert(saetze.slice(i,i+500));
        if(error) throw error;
      }
      const k=await kontrollsumme("negativbestand", q=>q.eq("stand",stand), saetze.length);
      bericht.push(kontrollzeile(k, `Negativbestand ${formatDateDE(stand)}`));
      if(!k.ok) continue;      // nicht als verarbeitet zaehlen
      gesamt+=saetze.length;
      const jeMarkt={}; saetze.forEach(s=>{jeMarkt[s.markt]=(jeMarkt[s.markt]||0)+1;});
      bericht.push(`<div>✅ <b>${formatDateDE(stand)}</b> · ${saetze.length} Artikel mit Null- oder Negativbestand
        <div class="small" style="margin-left:12px;color:#475569">${
          Object.entries(jeMarkt).map(([m,n])=>`${escapeHtml(m)} ${n}`).join(" · ")}
          <span style="color:#94a3b8"> · ${ueber} Kopf-/Summenzeilen übersprungen</span></div></div>`);
    }
    msg.style.color = gesamt ? "#15803d" : "#64748b";
    msg.innerHTML = bericht.join("");
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML=bericht.join("")+`<div style="color:#c62828">Fehler: ${escapeHtml(e&&e.message?e.message:String(e))}</div>`;
  }
}
/* ---- markt-todo.html Z. 7277–7448 ---- */
async function uploadUmsatzWoche(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input=document.getElementById("umsatzWocheFile");
  const msg=document.getElementById("umsatzWocheMsg");
  if(!input||!input.files||!input.files.length){ alert("Bitte Datei auswählen."); return; }
  const dateien=Array.from(input.files);
  const bericht=[]; let gesamt=0;
  msg.style.color="#64748b"; msg.innerHTML="Datei wird gelesen …";
  try{
    for(const datei of dateien){
      const wb=XLSX.read(await datei.arrayBuffer(),{type:"array"});
      const sn=wb.SheetNames.find(n=>/^(Tabelle|Kreuztabelle)$/i.test(n))||wb.SheetNames[0];
      const kopfBlatt=wb.SheetNames.find(n=>/^(Filter|Kreuztabelle Metadaten)$/i.test(n));
      const txt=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:false});
      const roh=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:true});

      /* ZWEI LIEFERFORMEN, beide muessen gelesen werden (ergaenzt 25.08.2026):

         a) Geplanter Versand: Blaetter "Tabelle" + "Filter", Zeitfilter als
            "AJ: 17.08.2026 - 23.08.2026", Kopfzeile in Zeile 4.
         b) Manueller Abruf:  Blaetter "Kreuztabelle" + "Kreuztabelle
            Metadaten", Zeitraum als "Letzter Arbeitstag (von)" und "(bis)"
            in getrennten Zeilen, Kopfzeile in Zeile 1.

         Die erste Fassung dieses Importers kannte nur (a). Die Datei, die
         Benedikt Paul am 25.08.2026 von Hand gezogen hat, kam in Form (b) -
         und waere mit "kein Zeitfilter gefunden" abgewiesen worden. */
      let von="",bis="",stand="";
      if(kopfBlatt){
        const zeilen=XLSX.utils.sheet_to_json(wb.Sheets[kopfBlatt],{header:1,defval:null,raw:false});
        const ft=zeilen.map(r=>(r||[]).join(" ")).join(" \n ");
        const mz=ft.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
        if(mz){ von=`${mz[3]}-${mz[2]}-${mz[1]}`; bis=`${mz[6]}-${mz[5]}-${mz[4]}`; }
        /* Form (b): Die Beschriftung teilt sich ihre Zeile mit dem
           Gruppentitel "Variablen:" - deshalb die ganze Zeile durchsuchen und
           den naechsten gefuellten Wert dahinter nehmen. */
        for(const r of zeilen){
          const z=(r||[]).map(c=>String(c==null?"":c).trim());
          const nimm=(muster)=>{ const i=z.findIndex(x=>muster.test(x));
            return i<0 ? "" : (z.slice(i+1).find(x=>x)||""); };
          const alsDatum=(w)=>{ const d=String(w).match(/(\d{2})\.(\d{2})\.(\d{4})/);
            return d?`${d[3]}-${d[2]}-${d[1]}`:""; };
          if(!von) von = alsDatum(nimm(/^Letzter Arbeitstag \(von\)/i)) || von;
          const b = alsDatum(nimm(/^Letzter Arbeitstag \(bis\)/i)); if(b && !bis) bis=b;
          // Exportzeit als Stand, falls der Dateiname keines hergibt
          if(!stand){ const e=String(nimm(/^Exportzeit/i)).match(/(\d{2})-(\d{2})-(\d{4})/);
            if(e) stand=`${e[3]}-${e[2]}-${e[1]}`; }
        }
      }
      if(von && !bis) bis=von;
      const dn=String(datei.name||"").match(/(\d{2})_(\d{2})_(\d{4})/);
      if(dn) stand = `${dn[3]}-${dn[2]}-${dn[1]}`;
      if(!stand) stand = todayISO();
      if(!von){ bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: kein Zeitfilter im Blatt „Filter“ gefunden.</div>`); continue; }

      // Kopfzeile: erste Zeile, in der Spalte A "Abteilung" steht
      let kz=-1;
      for(let z=0;z<Math.min(txt.length,12);z++){
        const a=String(((txt[z]||[])[0])||"").trim().toLowerCase();
        if(a==="abteilung"){ kz=z; break; }
      }
      if(kz<0){ bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Kopfzeile mit „Abteilung“ gefunden.</div>`); continue; }

      /* Marktspalten: alles ab Spalte 3, ausser "Gesamtergebnis". Die Spalte
         "Gesamtergebnis" ist die Summe ueber alle Maerkte und gehoert nicht
         als eigener Markt in die Tabelle. */
      const kopf=(txt[kz]||[]).map(c=>String(c==null?"":c).trim());
      const maerkte=[];
      for(let s=2;s<kopf.length;s++){
        if(!kopf[s]) continue;
        if(/^gesamtergebnis$/i.test(kopf[s])) continue;
        maerkte.push({spalte:s, name:kopf[s]});
      }
      if(!maerkte.length){ bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: in der Kopfzeile stehen keine Märkte.</div>`); continue; }

      const zahl=(i,c)=>zahlAusZelle((roh[i]||[])[c],(txt[i]||[])[c]);
      const saetze=[]; const abteilungen=new Set(); let ueber=0;
      const sollUmsatz={};              // Markt -> Umsatz laut Zeile "Gesamtergebnis"
      let letzteAbteilung="";
      for(let i=kz+1;i<txt.length;i++){
        const r=txt[i]||[];
        const abtRoh=String(r[0]==null?"":r[0]).trim();
        const kennzahl=String(r[1]==null?"":r[1]).trim();
        if(abtRoh) letzteAbteilung=abtRoh;     // Abteilung steht nur in der ersten Zeile ihres Blocks
        const abt=letzteAbteilung;
        if(!abt||!kennzahl){ ueber++; continue; }
        abteilungen.add(abt);
        for(const m of maerkte){
          const w=zahl(i,m.spalte);
          if(w===null||w===undefined) continue;
          if(/^gesamtergebnis$/i.test(abt) && /^umsatz$/i.test(kennzahl)) sollUmsatz[m.name]=w;
          saetze.push({markt:m.name, bereich:null, abteilung:abt, wochentag:"Ergebnis",
                       kennzahl:kennzahl, wert:w, stand:stand,
                       periode_von:von, periode_bis:bis});
        }
      }

      /* KONTROLLSUMME - der Grund, warum es diesen Importer gibt.
         Der automatische Export bricht ab: am 17.08. nach 3 Abteilungen, am
         24.08. nach 2. Vollstaendig sind es 26. Wer weniger als die Haelfte
         mitbringt, wird NICHT gespeichert - sonst steht in der Zeitreihe ein
         Umsatzeinbruch, den niemand erklaeren kann. */
      const SOLL_ABTEILUNGEN=20;
      if(abteilungen.size < SOLL_ABTEILUNGEN){
        bericht.push(`<div style="color:#c62828">✗ <b>${escapeHtml(datei.name)}</b><br>
          <span class="small" style="margin-left:12px"><b>Bericht unvollständig – nichts gespeichert.</b>
          Es sind nur <b>${abteilungen.size}</b> Abteilungen enthalten, erwartet werden mindestens
          ${SOLL_ABTEILUNGEN}. Der Export im EDEKA-BO ist abgebrochen
          ${[...abteilungen].length?`– zuletzt bei „${escapeHtml([...abteilungen].pop())}“`:""}.
          Der Bericht muss dort neu gezogen werden, am besten aufgeteilt wie der Artikelbericht.</span></div>`);
        continue;
      }
      if(!saetze.length){ bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Werte erkannt.</div>`); continue; }

      // Ersetzt wird genau dieser Zeitraum, je Markt
      for(const m of maerkte){
        const del=await db.from("kennzahlen").delete()
          .eq("markt",m.name).eq("periode_von",von).eq("periode_bis",bis);
        if(del.error) throw del.error;
      }
      for(let i=0;i<saetze.length;i+=500){
        msg.innerHTML=`speichere ${Math.min(i+500,saetze.length).toLocaleString("de-DE")} von ${saetze.length.toLocaleString("de-DE")} …`;
        const {error}=await db.from("kennzahlen").insert(saetze.slice(i,i+500));
        if(error) throw error;
      }
      const k=await kontrollsumme("kennzahlen",
        q=>q.eq("periode_von",von).eq("periode_bis",bis)
             .in("markt",maerkte.map(m=>m.name)), saetze.length);
      bericht.push(kontrollzeile(k, `Umsatzwoche ${von} – ${bis}`));
      if(!k.ok) continue;
      gesamt+=saetze.length;
      const de=s=>s.split("-").reverse().join(".");
      bericht.push(`<div>✅ <b>${de(von)} – ${de(bis)}</b> · ${saetze.length.toLocaleString("de-DE")} Werte ·
        ${abteilungen.size} Abteilungen · ${maerkte.length} Märkte
        <div class="small" style="margin-left:12px;color:#475569">Umsatz je Markt:
        ${maerkte.map(m=>`${escapeHtml(m.name)} ${sollUmsatz[m.name]!=null?Math.round(sollUmsatz[m.name]).toLocaleString("de-DE")+" €":"–"}`).join(" · ")}</div></div>`);
    }
    /* Wochenumsatz fortschreiben. Der Wochencheck traegt unter
       "Gesamtergebnis" die volle Wochensumme je Markt - EINSCHLIESSLICH
       Sonntag, den es als Tageswert nicht gibt. Benedikt Paul, 02.09.2026:
       "der Sonntag kommt montags als differenz zwischen den einzeltagen
       und der Wochensumme." Genau so ist es; nachgerechnet fuer KW 34 und
       35, Abweichung zum BO-Export 0,00 EUR in allen acht Faellen.
       Die Funktion ERGAENZT nur und ueberschreibt nie - der Export ist die
       genauere Quelle. */
    let fortschreibung = "";
    if(gesamt){
      const fs = await db.rpc("umsatz_woche_fortschreiben");
      if(fs.error){
        fortschreibung = `<div style="color:#b45309;margin-top:6px">⚠ Wochenumsatz nicht fortgeschrieben:
          ${escapeHtml(fs.error.message)}</div>`;
      }else{
        const neu = (fs.data||[]).filter(r=>r.r_aktion==="neu eingetragen");
        fortschreibung = `<div class="small" style="margin-top:6px;color:#0369a1">Wochenumsatz:
          <b>${neu.length}</b> neue Werte in <code>umsatz_woche</code>`
          + (neu.length ? ` (${[...new Set(neu.map(r=>"KW "+r.r_kw))].join(", ")})` : "")
          + ` · ${(fs.data||[]).length - neu.length} standen schon drin.</div>`;
      }
    }

    msg.style.color = gesamt ? "#15803d" : "#c62828";
    const {count}=await db.from("kennzahlen").select("*",{count:"exact",head:true});
    msg.innerHTML = bericht.join("")
      + `<div style="margin-top:6px">Insgesamt <b>${gesamt.toLocaleString("de-DE")}</b> Werte gespeichert.
         In <code>kennzahlen</code> stehen jetzt <b>${(count||0).toLocaleString("de-DE")}</b> Zeilen.</div>`
      + fortschreibung;
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML=bericht.join("")+`<div style="color:#c62828">Fehler: ${escapeHtml(e&&e.message?e.message:String(e))}</div>`;
  }
}
/* ---- markt-todo.html Z. 7450–7661 ---- */
async function uploadArtikelumsatz(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input=document.getElementById("artikelTagFile"), msg=document.getElementById("artikelTagMsg");
  if(!input||!input.files||!input.files.length){ alert("Bitte mindestens eine Artikelumsatz-Excel wählen."); return; }
  msg.style.color="#0c1f3c";
  const dateien=Array.from(input.files);
  const bericht=[]; let gesamt=0;
  try{
    for(let d=0; d<dateien.length; d++){
      const datei=dateien[d];
      msg.innerHTML=`Lese Datei ${d+1} von ${dateien.length}: ${escapeHtml(datei.name)} …`;
      const wb=XLSX.read(await datei.arrayBuffer(),{type:"array"});
      /* Zwei Auslieferungswege, zwei Blattnamen:
           taeglich aus dem Zeitplan : "Tabelle"     + "Filter"
           von Hand aus dem BO gezogen: "Kreuztabelle"+ "Kreuztabelle Metadaten"
         Das Datenblatt ist immer das, das NICHT die Kopfangaben traegt. */
      const kopfBlatt=wb.SheetNames.find(n=>/filter|metadaten/i.test(n));
      const sn=wb.SheetNames.find(n=>n!==kopfBlatt)||wb.SheetNames[0];
      const txt=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:false});
      const roh=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:true});

      // Markt und Zeitraum aus dem Kopfblatt - beide Schreibweisen lesen
      let markt="", von="", bis="";
      if(kopfBlatt){
        const zeilen=XLSX.utils.sheet_to_json(wb.Sheets[kopfBlatt],{header:1,defval:null,raw:false});
        const ft=zeilen.map(r=>(r||[]).join(" ")).join(" \n ");
        // Schreibweise "Filter": AJ: 19.08.2026 - 19.08.2026
        const mz=ft.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
        if(mz){ von=`${mz[3]}-${mz[2]}-${mz[1]}`; bis=`${mz[6]}-${mz[5]}-${mz[4]}`; }
        const mm=ft.match(/Markt\s*:\s*([^|\n\r]+?)(?:\s{2,}|$)/i);
        if(mm) markt=mm[1].trim();
        /* Schreibweise "Metadaten": je Angabe eine Zeile. Die Beschriftung
           steht NICHT immer in der ersten Zelle - "Letzter Arbeitstag (von)"
           teilt sich seine Zeile mit dem Gruppentitel "Variablen:". Deshalb
           die ganze Zeile nach der Beschriftung durchsuchen und den naechsten
           gefuellten Wert dahinter nehmen. */
        for(const r of zeilen){
          const z=(r||[]).map(c=>String(c==null?"":c).trim());
          const nimm=(muster)=>{
            const i=z.findIndex(x=>muster.test(x));
            return i<0 ? "" : (z.slice(i+1).find(x=>x)||"");
          };
          const alsDatum=(w)=>{ const d=String(w).match(/(\d{2})\.(\d{2})\.(\d{4})/); return d?`${d[3]}-${d[2]}-${d[1]}`:""; };
          if(!von) von = alsDatum(nimm(/^Letzter Arbeitstag \(von\)/i)) || von;
          const b = alsDatum(nimm(/^Letzter Arbeitstag \(bis\)/i)); if(b) bis=b;
          if(!markt) markt = nimm(/^Markt$/i) || markt;
        }
      }
      if(!bis) bis=von;
      if(!markt || !von){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: im Blatt „${escapeHtml(kopfBlatt||"—")}“ stehen Markt oder Zeitraum nicht – übersprungen.</div>`);
        continue;
      }

      let kz=-1,kopf=[];
      for(let z=0;z<Math.min(txt.length,15);z++){
        const k=(txt[z]||[]).map(c=>String(c==null?"":c).replace(/\s+/g," ").trim().toLowerCase());
        if(k.some(x=>x.startsWith("abteilung"))&&k.some(x=>x.startsWith("artikel"))&&k.some(x=>x.startsWith("umsatz"))){kz=z;kopf=k;break;}
      }
      if(kz<0){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Kopfzeile mit „Abteilung“, „Artikel“ und „Umsatz“ gefunden.</div>`);
        continue;
      }
      const sp=(...n)=>{for(const x of n){const i=kopf.findIndex(k=>k.replace(/[\s.\[\]]/g,"").startsWith(x));if(i>=0)return i;}return -1;};
      const cMarkt=sp("markt"),
            cAbt=sp("abteilung"), cArt=sp("artikel"), cGtin=sp("gtin"),
            cUms=sp("umsatz"), cMng=sp("menge"), cUsp=sp("umsatzsp"),
            cNsp=sp("nettoertragssp"), cWrg=sp("warenrohg");
      // Bezeichnung ist die zweite Artikelspalte ("Artikel2")
      let cBez=-1;
      for(let i=cArt+1;i<kopf.length;i++){ if(kopf[i].replace(/[\s.]/g,"").startsWith("artikel")){cBez=i;break;} }

      const zahl=(i,c)=>c<0?null:zahlAusZelle((roh[i]||[])[c],(txt[i]||[])[c]);
      const ERG=new Set(["ergebnis","gesamtergebnis","",".","#","*"]);
      /* MEHRERE MAERKTE IN EINER DATEI - 25.08.2026.

         Bisher wurde der Markt aus dem Filterblatt genommen und in jede Zeile
         geschrieben. Am 25.08.2026 kam die Sonntagsnachlieferung als EINE
         Datei mit allen vier Maerkten; im Filter steht dann
         "Markt : Steinfeld; Billigheim-Ingenheim; Freckenfeld; ..." - dieser
         ganze String waere als Marktname in 2.011 Zeilen gelandet. Schlimmer
         noch: der Dublettenschutz lief ueber "Abteilung|Artikel" ohne Markt,
         haette also denselben Artikel im zweiten Markt verworfen.

         Jetzt gilt die Marktspalte der Zeile. Nur wo es sie nicht gibt,
         greift der Filter - und auch das nur, wenn er genau EINEN Markt
         nennt. */
      const filterMarkt = markt.indexOf(";") < 0 ? markt : "";
      const saetze=[]; const gesehen=new Set(); let ueber=0;
      const sollJeMarkt=new Map(); let sollGesamt=null;
      for(let i=kz+1;i<txt.length;i++){
        const r=txt[i]||[];
        const zMarkt=cMarkt<0 ? filterMarkt : (String(r[cMarkt]==null?"":r[cMarkt]).trim() || filterMarkt);
        const abt=String(r[cAbt]==null?"":r[cAbt]).trim();
        const art=String(r[cArt]==null?"":r[cArt]).trim();
        /* Summenzeilen sind keine Artikel - aber sie tragen die Sollwerte
           fuer die Kontrollsumme, deshalb hier einsammeln statt wegwerfen. */
        const istSummenzeile = !abt||!art||ERG.has(abt.toLowerCase())||ERG.has(art.toLowerCase());
        if(istSummenzeile){
          ueber++;
          /* Zwei Schreibweisen kommen vor: "Gesamtergebnis" steht mal in der
             Markt-, mal in der Abteilungsspalte. Die Marktsumme erkennt man
             daran, dass die ABTEILUNG selbst eine Summenmarkierung traegt -
             bei Abteilungssummen steht dort der Abteilungsname. */
          if(/^gesamtergebnis$/i.test(zMarkt) || /^gesamtergebnis$/i.test(abt)) sollGesamt=zahl(i,cUms);
          else if(zMarkt && ERG.has(abt.toLowerCase()) && !sollJeMarkt.has(zMarkt)) sollJeMarkt.set(zMarkt, zahl(i,cUms));
          continue;
        }
        if(!/\d/.test(art)){ ueber++; continue; }
        if(!zMarkt){ ueber++; continue; }
        // Der Primaerschluessel duldet keine Dublette innerhalb eines Laufs
        const schl=zMarkt+"|"+abt+"|"+art;
        if(gesehen.has(schl)){ ueber++; continue; }
        gesehen.add(schl);
        saetze.push({
          markt: zMarkt, abteilung:abt, sap_artnr:art,
          bezeichnung: cBez<0?null:String(r[cBez]==null?"":r[cBez]).trim()||null,
          gtin: cGtin<0?null:(String(r[cGtin]==null?"":r[cGtin]).trim().replace(/^#$/,"")||null),
          umsatz:zahl(i,cUms), menge:zahl(i,cMng), umsatzsp:zahl(i,cUsp),
          nettoertragssp:zahl(i,cNsp), warenrohgewinn:zahl(i,cWrg),
          periode_von:von, periode_bis:bis, stand:bis
        });
      }
      if(!saetze.length){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Artikelzeilen erkannt (${ueber} übersprungen).</div>`);
        continue;
      }

      /* KONTROLLSUMME - eingebaut 20.08.2026, weil es sonst niemand merkt.
         Die Zeile "Gesamtergebnis" direkt unter der Kopfzeile traegt den
         Tagesumsatz des Marktes. Stimmt die Summe der Artikelzeilen nicht
         damit ueberein, ist die Datei unvollstaendig - der BO-Export bricht
         bei Billigheim seit dem 18.08. mitten in der ersten Abteilung ab
         (35 statt 10.750 Zeilen). Ein solcher Tag darf NICHT gespeichert
         werden: er saehe in der Zeitreihe aus wie ein Umsatzeinbruch von
         98 %, ohne dass irgendwo ein Fehler stuende. */
      /* Seit 25.08.2026 wird JE MARKT geprueft und gespeichert, weil eine
         Datei mehrere enthalten kann. Sollwert ist die Marktsumme aus dem
         Bericht; gibt es nur einen Markt in der Datei, gilt ersatzweise das
         Gesamtergebnis. Ein Markt mit falscher Summe wird uebersprungen -
         die anderen laufen trotzdem durch. */
      const maerkteInDatei=[...new Set(saetze.map(s=>s.markt))];
      for(const mkt of maerkteInDatei){
      const zeilen=saetze.filter(s=>s.markt===mkt);
      const soll = sollJeMarkt.has(mkt) ? sollJeMarkt.get(mkt)
                 : (maerkteInDatei.length===1 ? sollGesamt : null);
      const ist=zeilen.reduce((a,x)=>a+(x.umsatz||0),0);
      if(soll!=null && Math.abs(soll)>0.01 && Math.abs(ist-soll)/Math.abs(soll) > 0.01){
        const fehlt=(1-ist/soll)*100;
        bericht.push(`<div style="color:#c62828">✗ <b>${escapeHtml(mkt)}</b> · ${escapeHtml(datei.name)}<br>`
          + `<span class="small" style="margin-left:12px"><b>Datei unvollständig – für diesen Markt nichts gespeichert.</b> `
          + `Die Artikelzeilen ergeben ${ist.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} €, `
          + `die Summenzeile nennt aber ${soll.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} € – `
          + `es fehlen ${fehlt.toFixed(1)} %. Nur ${zeilen.length} Artikelzeilen im Bericht. `
          + `Der Export im EDEKA-BO ist abgebrochen; der Bericht muss dort neu gezogen werden.</span></div>`);
        continue;
      }

      /* ERSETZT WIRD NUR, WAS IN DIESER DATEI STEHT - Markt, Zeitraum UND
         die enthaltenen Abteilungen.

         Seit 20.08.2026 kommt Billigheim in ZWEI Dateien (BI und BI2), weil
         der Export sonst abbricht; die Abteilungen sind aufgeteilt. Wuerde
         hier wie vorher der ganze Markttag geloescht, wuerfe die zweite
         Datei die Zeilen der ersten weg - und niemand saehe es, weil beide
         Laeufe "erfolgreich" meldeten. Ueber die Abteilungsliste passt es
         fuer geteilte wie fuer ungeteilte Berichte gleichermassen. */
      const abteilungen=[...new Set(zeilen.map(s=>s.abteilung))];
      for(let i=0;i<abteilungen.length;i+=50){
        const del=await db.from("artikel_kennzahlen").delete()
                    .eq("markt",mkt).eq("periode_von",von).eq("periode_bis",bis)
                    .in("abteilung",abteilungen.slice(i,i+50));
        if(del.error) throw del.error;
      }
      for(let i=0;i<zeilen.length;i+=500){
        msg.innerHTML=`${escapeHtml(mkt)} – speichere ${Math.min(i+500,zeilen.length).toLocaleString("de-DE")} von ${zeilen.length.toLocaleString("de-DE")} …`;
        const {error}=await db.from("artikel_kennzahlen").insert(zeilen.slice(i,i+500));
        if(error) throw error;
      }
      /* Der Bericht kann in mehreren Teilen kommen (Billigheim BI1/BI2/BI3).
         Deshalb NUR die Abteilungen dieses Teils zaehlen, sonst zaehlt man
         die Zeilen der uebrigen Teile mit und die Summe stimmt scheinbar. */
      const kZahl=await kontrollsumme("artikel_kennzahlen",
        q=>q.eq("markt",mkt).eq("periode_von",von).eq("periode_bis",bis)
             .in("abteilung",abteilungen), zeilen.length);
      bericht.push(kontrollzeile(kZahl, `Artikelumsatz ${mkt}`));
      if(!kZahl.ok) continue;
      gesamt+=zeilen.length;
      const zeitraum = von===bis ? formatDateDE(von) : formatDateDE(von)+" – "+formatDateDE(bis);
      bericht.push(`<div>✅ <b>${escapeHtml(mkt)}</b> · ${zeitraum} · ${zeilen.length.toLocaleString("de-DE")} Artikel `
        + `aus ${abteilungen.length} Abteilung(en) · `
        + (soll==null
            ? `<span style="color:#b45309">ohne Kontrollsumme – im Bericht steht keine Summenzeile für diesen Markt</span>`
            : `Kontrollsumme ${ist.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} € stimmt`)
        + `</div>`);
      }
      bericht.push(`<div class="small" style="color:#94a3b8;margin-left:12px">${escapeHtml(datei.name)} · `
        + `${maerkteInDatei.length} Markt/Märkte · ${ueber} Summen-/Leerzeilen übersprungen</div>`);
    }
    const {count}=await db.from("artikel_kennzahlen").select("*",{count:"exact",head:true});
    const {data:tage}=await db.from("artikel_kennzahlen").select("periode_von").order("periode_von",{ascending:false}).limit(400);
    const versch=new Set((tage||[]).map(t=>t.periode_von)).size;
    msg.style.color = gesamt ? "#15803d" : "#c62828";
    msg.innerHTML = bericht.join("")
      + `<div style="margin-top:6px">Insgesamt <b>${gesamt.toLocaleString("de-DE")}</b> Zeilen aus ${dateien.length} Datei(en).
         In <code>artikel_kennzahlen</code> stehen jetzt <b>${(count||0).toLocaleString("de-DE")}</b> Zeilen aus ${versch} Tag/Tagen.</div>`;
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML=bericht.join("")+"<div>Fehler: "+escapeHtml(e.message||String(e))+"</div>";
  }
}
/* ---- markt-todo.html Z. 7683–7823 ---- */
async function uploadSpannenanalyse(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input=document.getElementById("spannenFile"), msg=document.getElementById("spannenMsg");
  if(!input||!input.files||!input.files.length){ alert("Bitte die Spannenanalyse-Excel wählen."); return; }
  msg.style.color="#0c1f3c"; msg.innerHTML="Lese Excel …";
  try{
    const wb=XLSX.read(await input.files[0].arrayBuffer(),{type:"array"});
    const sn=wb.SheetNames.find(n=>n.toLowerCase().includes("tabelle"))||wb.SheetNames[0];
    const txt=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:false});
    const roh=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:null,raw:true});

    let von="", bis="";
    const fnm=wb.SheetNames.find(n=>n.toLowerCase().includes("filter"));
    if(fnm){
      const ft=XLSX.utils.sheet_to_json(wb.Sheets[fnm],{header:1,defval:null,raw:false})
                .map(r=>(r||[]).join(" ")).join(" ");
      const mz=ft.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
      if(mz){ von=`${mz[3]}-${mz[2]}-${mz[1]}`; bis=`${mz[6]}-${mz[5]}-${mz[4]}`; }
    }
    if(!von){ msg.style.color="#c62828"; msg.innerHTML="Blatt „Filter“ ohne Zeitraum (AJ: …) – nichts gespeichert."; return; }

    // Zeile mit den Marktnamen suchen, darunter steht die Kennzahlenzeile
    let mz=-1;
    for(let z=0;z<Math.min(txt.length,12);z++){
      if(String(((txt[z]||[])[0])||"").trim().toLowerCase()==="markt"){ mz=z; break; }
    }
    if(mz<0){ msg.style.color="#c62828"; msg.innerHTML="Keine Zeile gefunden, die in Spalte A mit „Markt“ beginnt."; return; }
    const kopfZ=mz+1;

    // Marktnamen fortschreiben (verbundene Zellen liefern sonst Luecken)
    const maerkteSp=[]; let letzter="";
    for(let c=1;c<(txt[mz]||[]).length;c++){
      const v=String((txt[mz]||[])[c]==null?"":(txt[mz]||[])[c]).trim();
      if(v) letzter=v;
      maerkteSp[c]=letzter;
    }
    // Gruppen bilden: je Markt der zusammenhaengende Spaltenblock
    const gruppen={};
    for(let c=1;c<maerkteSp.length;c++){
      const m=maerkteSp[c]; if(!m) continue;
      if(/^gesamtergebnis$/i.test(m)) continue;   // Summenspalten nicht speichern
      (gruppen[m]=gruppen[m]||[]).push(c);
    }
    const REIHE=["umsatzsp","umsatzsp_vj","abschr_ek","abschr_ek_vj",
                 "inventur_ek","inventur_ek_vj","nettoertragssp","nettoertragssp_vj"];
    // Gegenprobe: die Kennzahlenzeile muss zur erwarteten Reihenfolge passen
    const ersteGr=Object.values(gruppen)[0]||[];
    if(ersteGr.length!==8){
      msg.style.color="#c62828";
      msg.innerHTML=`Unerwarteter Aufbau: der erste Markt hat ${ersteGr.length} statt 8 Spalten. Nichts gespeichert.`;
      return;
    }
    const probe=String(((txt[kopfZ]||[])[ersteGr[0]])||"").replace(/\s+/g," ").trim().toLowerCase();
    if(!probe.startsWith("umsatzsp")){
      msg.style.color="#c62828";
      msg.innerHTML=`Unerwarteter Aufbau: erste Kennzahl ist „${escapeHtml(probe)}“ statt „Umsatzsp.“. Nichts gespeichert.`;
      return;
    }

    const zahl=(i,c)=>zahlAusZelle((roh[i]||[])[c],(txt[i]||[])[c]);
    const saetze=[]; let ueber=0;
    for(let i=kopfZ+1;i<txt.length;i++){
      const abt=String(((txt[i]||[])[0])||"").trim();
      if(!abt||/^gesamtergebnis$|^ergebnis$/i.test(abt)){ ueber++; continue; }
      for(const [markt,spalten] of Object.entries(gruppen)){
        const satz={markt, abteilung:abt, periode_von:von, periode_bis:bis, stand:bis};
        let hatWert=false;
        REIHE.forEach((feld,k)=>{
          const w = spalten[k]==null ? null : zahl(i,spalten[k]);
          satz[feld]=w;
          if(w!=null) hatWert=true;
        });
        if(hatWert) saetze.push(satz);   // leere Markt/Abteilung-Kombinationen weglassen
      }
    }
    if(!saetze.length){ msg.style.color="#c62828"; msg.innerHTML="Keine Datenzeilen erkannt."; return; }

    /* KONTROLLSUMME je Markt - ergaenzt 22.08.2026.
       Die Spannen selbst sind Prozentwerte und lassen sich nicht addieren.
       "Abschr. EK" dagegen ist ein Betrag: die Zeile "Gesamtergebnis"
       (direkt unter der Kennzahlenzeile) muss der Summe ueber die
       Abteilungen entsprechen. Gemessen am 22.08.2026 fuer Billigheim:
       -1.675 gegen -1.676 EUR, also 0,06 % - Zeilenrundung.
       Maerkte mit sehr kleinen Abschriften werden uebersprungen, sonst
       schlaegt der Prozentvergleich bei Kleinstbetraegen grundlos an.

       ERGAENZT 12.09.2026 - absolute Mindestabweichung von 25 EUR.
       Anlass: Am 11.09.2026 wurde die Spannenanalyse abgewiesen, weil
       Freckenfeld -157 EUR ergab, die Zeile "Gesamtergebnis" aber -155 EUR
       nannte. Zwei Euro auf einen Wert nahe null sind 1,3 Prozent und rissen
       damit die Prozentschwelle - die Datei blieb zwei Tage liegen, obwohl
       nichts fehlte. Eine reine Prozentschwelle ist bei Betraegen nahe null
       unbrauchbar. Es muss jetzt BEIDES zutreffen: mehr als ein Prozent UND
       mehr als 25 EUR. Ein echter Abbruch des BO-Exports laesst Hunderte von
       Euro fehlen und wird weiterhin sicher erkannt; Zeilenrundung nicht mehr.
       Entschieden von Benedikt Paul. */
    const MIND_ABW_EUR = 25;
    const AB = REIHE.indexOf("abschr_ek");
    const schief=[];
    for(const [markt,spalten] of Object.entries(gruppen)){
      const c = spalten[AB]; if(c==null) continue;
      const soll = zahl(kopfZ+1, c);
      if(soll==null || Math.abs(soll) < 100) continue;
      const ist = saetze.filter(s=>s.markt===markt)
                        .reduce((a,s)=>a+(s.abschr_ek||0),0);
      const abw = Math.abs(ist-soll);
      if(abw > MIND_ABW_EUR && abw/Math.abs(soll) > 0.01)
        schief.push(`${markt}: Abteilungen ergeben ${ist.toLocaleString("de-DE")} €, `
                  + `Gesamtergebnis nennt ${soll.toLocaleString("de-DE")} €`);
    }
    if(schief.length){
      msg.style.color="#c62828";
      msg.innerHTML="<b>Datei unvollständig – nichts gespeichert.</b><br>"
                  + schief.map(s=>"• "+escapeHtml(s)).join("<br>")
                  + "<br>Der Export im EDEKA-BO ist abgebrochen und muss neu gezogen werden.";
      return;
    }

    const maerkte=[...new Set(saetze.map(s=>s.markt))];
    msg.innerHTML=`${saetze.length} Zeilen aus ${maerkte.length} Märkten – wird gespeichert …`;
    // Dieselbe Woche ersetzen, aeltere Wochen bleiben stehen
    const del=await db.from("spannenanalyse").delete().eq("periode_von",von).eq("periode_bis",bis);
    if(del.error) throw del.error;
    for(let i=0;i<saetze.length;i+=500){
      const {error}=await db.from("spannenanalyse").insert(saetze.slice(i,i+500));
      if(error) throw error;
    }
    const k=await kontrollsumme("spannenanalyse",
      q=>q.eq("periode_von",von).eq("periode_bis",bis), saetze.length);
    const {count}=await db.from("spannenanalyse").select("*",{count:"exact",head:true});
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML=`${k.ok?"✅":"⚠"} <b>${saetze.length}</b> Zeilen gelesen · Zeitraum ${formatDateDE(von)} – ${formatDateDE(bis)}<br>
      Märkte: ${escapeHtml(maerkte.join(", "))} <span style="color:#94a3b8">(${ueber} Summenzeilen übersprungen)</span><br>
      In <code>spannenanalyse</code> stehen jetzt <b>${(count||0).toLocaleString("de-DE")}</b> Zeilen.`
      + kontrollzeile(k, `Spannenanalyse ${formatDateDE(von)} – ${formatDateDE(bis)}`);
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML="Fehler: "+escapeHtml(e.message||String(e));
  }
}
/* ---- markt-todo.html Z. 7850–7953 ---- */
async function uploadBestandsverlauf(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("bestandFile");
  const msg = document.getElementById("bestandMsg");
  if(!input || !input.files || !input.files.length){ alert("Bitte die Bestandsverlauf-Excel wählen."); return; }
  msg.style.color = "#0c1f3c"; msg.innerHTML = "Lese Excel …";
  try{
    const wb = XLSX.read(await input.files[0].arrayBuffer(), {type:"array"});
    const sn = wb.SheetNames.find(n=>n.toLowerCase().includes("tabelle")) || wb.SheetNames[0];
    const txt = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header:1, defval:null, raw:false});
    const roh = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header:1, defval:null, raw:true});

    // Kopfzeile suchen statt annehmen - sie steht in Zeile 4, aber das kann sich aendern
    let kz=-1, kopf=[];
    for(let z=0; z<Math.min(txt.length,15); z++){
      const k=(txt[z]||[]).map(c=>String(c==null?"":c).replace(/\s+/g," ").trim().toLowerCase());
      if(k.some(x=>x.startsWith("markt")) && k.some(x=>x.startsWith("abteilung"))){ kz=z; kopf=k; break; }
    }
    if(kz<0){ msg.style.color="#c62828";
      msg.innerHTML="Keine Kopfzeile mit „Markt“ und „Abteilung“ in den ersten 15 Zeilen gefunden."; return; }
    const sp=(...n)=>{ for(const x of n){ const i=kopf.findIndex(k=>k.replace(/[\s-]/g,"").startsWith(x)); if(i>=0) return i; } return -1; };
    const cM=sp("markt"), cA=sp("abteilung"), cT=sp("kalendertag","tag","datum"),
          cAnf=sp("anfangsbestand"), cZu=sp("zugang"), cAb=sp("abgang"),
          cEnd=sp("endbestand"), cVer=sp("bestandsver","veraenderung","veränderung");
    if(cM<0||cA<0||cT<0){ msg.style.color="#c62828";
      msg.innerHTML="Kopfzeile passt nicht. Erwartet: Markt, Abteilung, Kalendertag. Gefunden: "+escapeHtml(kopf.join(" | ")); return; }

    const ERG=new Set(["ergebnis","gesamtergebnis",""]);
    const zahl=(i,c)=> c<0 ? null : zahlAusZelle((roh[i]||[])[c], (txt[i]||[])[c]);
    const saetze=[], summen={}, maerkte=new Set();
    let uebersprungen=0;
    for(let i=kz+1;i<txt.length;i++){
      const r=txt[i]||[];
      const markt=String(r[cM]==null?"":r[cM]).trim();
      const abt  =String(r[cA]==null?"":r[cA]).trim();
      const tagR =String(r[cT]==null?"":r[cT]).trim();
      if(!markt || ERG.has(markt.toLowerCase())){ uebersprungen++; continue; }
      // Ergebniszeile je Abteilung: hier stehen Anfangs- und Endbestand
      if(ERG.has(tagR.toLowerCase())){
        if(abt && !ERG.has(abt.toLowerCase()))
          summen[markt+"|"+abt]={anf:zahl(i,cAnf), end:zahl(i,cEnd)};
        uebersprungen++; continue;
      }
      const m=tagR.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
      if(!m){ uebersprungen++; continue; }
      const tag=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
      const zu=zahl(i,cZu), ab=zahl(i,cAb), ver=zahl(i,cVer);
      /* 10.11.2026: Die erste Tageszeile je Abteilung ist die EROEFFNUNGSZEILE (Tag vor dem
         Berichtsfenster, nur Anfangsbestand, Bewegungen leer). Sie wurde bisher mit upsert
         gespeichert und hat so jeden Tag die echten Bewegungen des Vortags-vor-Fenster auf null
         gesetzt - deshalb standen Sept./Okt. 2026 in bestandsverlauf fast nur noch leere Zeilen
         (BI Okt: 2 von 712 mit Werten) und die Kachel sagte "keine Daten". Zeilen ohne jede
         Bewegung werden nicht mehr geschrieben. */
      if(zu==null&&ab==null&&ver==null){ uebersprungen++; continue; }
      maerkte.add(markt);
      saetze.push({markt, abteilung:abt, tag,
        anfangsbestand_ek:null, endbestand_ek:null,
        zugang_ek:zu, abgang_ek:ab, veraenderung_ek:ver});
    }
    if(!saetze.length){ msg.style.color="#c62828";
      msg.innerHTML="Keine Tageszeilen erkannt ("+uebersprungen+" Zeilen übersprungen)."; return; }

    /* Anfangsbestand an den ersten, Endbestand an den letzten Tag je
       Markt und Abteilung haengen - dort sucht die Fortschreibung sie. */
    const nachAbt={};
    saetze.forEach(s=>{ (nachAbt[s.markt+"|"+s.abteilung]=nachAbt[s.markt+"|"+s.abteilung]||[]).push(s); });
    let anker=0;
    Object.keys(nachAbt).forEach(k=>{
      const liste=nachAbt[k].sort((a,b)=>a.tag<b.tag?-1:1), su=summen[k];
      if(!su) return;
      if(su.anf!=null){ liste[0].anfangsbestand_ek=su.anf; anker++; }
      if(su.end!=null){ liste[liste.length-1].endbestand_ek=su.end; anker++; }
    });

    msg.innerHTML=`${saetze.length.toLocaleString("de-DE")} Tageszeilen aus ${maerkte.size} Markt/Märkten,
      ${anker} Bestandsanker – wird gespeichert …`;
    for(let i=0;i<saetze.length;i+=500){
      const teil=saetze.slice(i,i+500);
      const {error}=await db.from("bestandsverlauf").upsert(teil,{onConflict:"markt,abteilung,tag"});
      if(error) throw error;
      msg.innerHTML=`Gespeichert: ${Math.min(i+500,saetze.length).toLocaleString("de-DE")} von ${saetze.length.toLocaleString("de-DE")} …`;
    }
    /* Gegenprobe - eine Erfolgsmeldung allein ist kein Nachweis.
       Frueher wurde hier die GANZE Tabelle gezaehlt. Das ist keine
       Kontrollsumme: die Zahl steigt auch dann, wenn nur die Haelfte der
       neuen Zeilen ankam. Gezaehlt wird jetzt genau der geschriebene
       Ausschnitt - Maerkte dieser Datei, Tage dieser Datei. */
    const von=saetze.reduce((a,s)=>s.tag<a?s.tag:a,"9999"), bis=saetze.reduce((a,s)=>s.tag>a?s.tag:a,"0000");
    /* Nicht das Zeitfenster zaehlen, sondern Zeile fuer Zeile abgleichen -
       berichtigt 31.08.2026. Warum, steht bei kontrolleBestandsverlauf. */
    const k=await kontrolleBestandsverlauf(saetze);
    const {count}=await db.from("bestandsverlauf").select("*",{count:"exact",head:true});
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML=`${k.ok?"✅":"⚠"} <b>${saetze.length.toLocaleString("de-DE")} Tageszeilen</b> gelesen,
      ${anker} Anfangs- und Endbestände als Anker gesetzt.<br>
      Märkte: ${[...maerkte].join(", ")} · Zeitraum ${formatDateDE(von)} bis ${formatDateDE(bis)}<br>
      In der Datenbank stehen insgesamt <b>${(count||0).toLocaleString("de-DE")}</b> Zeilen.`
      + kontrollzeile(k, `Bestandsverlauf ${formatDateDE(von)}–${formatDateDE(bis)}`);
    input.value="";
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML="Fehler: "+escapeHtml(e.message||String(e));
  }
}
/* ---- markt-todo.html Z. 7955–8084 ---- */
async function uploadRegaldaten(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("regalFile");
  const msg = document.getElementById("regalMsg");
  if(!input || !input.files || !input.files.length){ alert("Bitte Regaldaten-Excel wählen."); return; }
  const file = input.files[0];
  msg.style.color = "#0c1f3c";
  msg.innerHTML = "Lese Excel …";
  try{
    const wb = XLSX.read(await file.arrayBuffer(), {type:"array"});
    const sheetName = wb.SheetNames.find(n => n.toLowerCase().includes("kreuztab")) || wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {header:1, defval:null, raw:false});
    /* Zweiter Durchgang mit den ROHWERTEN (18.08.2026).

       Warum: "raw:false" wendet das Zahlenformat der Datei an. In diesem
       Bericht steht in der Umsatzspalte das Format "0", "00" oder "000" -
       also OHNE Nachkommastellen. SheetJS liefert dann "54" statt 54,40 und
       "3" statt 2,68. Bei den 14 Zellen mit dem Format "0,000" scheitert die
       Formatierung ganz und SheetJS gibt die Rohzahl englisch zurueck
       ("-1523.93"); die Zeile darunter loeschte frueher den Punkt und machte
       daraus -152393 - Faktor 100.

       Gemessen am 18.08.2026: Steinfeld kam mit -125.868 EUR
       Gesamtumsatz in der Datenbank an, tatsaechlich sind es +25.085,20 EUR.

       Deshalb: Text nur noch fuer Kopfzeile und Beschriftungen, Zahlen
       kommen aus dem Rohdurchgang. */
    const rowsRoh = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {header:1, defval:null, raw:true});
    if(rows.length < 3){ msg.style.color="#c62828"; msg.innerHTML="Datei hat zu wenig Zeilen."; return; }

    /* Die Kopfzeile steht NICHT zwingend in Zeile 1. Im BO-Export vom
       18.08.2026 steht sie in Zeile 4 - darueber stehen Titel und Leerzeilen.
       Der Parser hat deshalb monatelang jede Datei abgewiesen, obwohl sie
       taeglich ankam: artikel_regal blieb leer.
       Deshalb wird die Kopfzeile jetzt gesucht statt angenommen. */
    let kopfZeile = -1, kopf = [];
    for(let z=0; z<Math.min(rows.length,15); z++){
      const k = (rows[z]||[]).map(c => String(c==null?"":c).trim().toLowerCase());
      if(k.some(x=>x.startsWith("markt")) && k.some(x=>x.startsWith("artikel"))){ kopfZeile=z; kopf=k; break; }
    }
    if(kopfZeile<0){
      msg.style.color="#c62828";
      msg.innerHTML="Keine Kopfzeile mit „Markt“ und „Artikel“ in den ersten 15 Zeilen gefunden.";
      return;
    }
    const sp = (n) => kopf.findIndex(k => k.startsWith(n));
    const cMarkt=sp("markt"), cArt=sp("artikel"), cGtin=sp("gtin"), cUms=sp("umsatz");
    /* Die Regalspalte heisst im Export nicht „Regalnummer“, sondern schlicht
       „Column1“. Drei Wege, in dieser Reihenfolge: richtiger Name, „column“,
       sonst die Spalte direkt hinter dem Markt - dort steht sie im Aufbau
       des Berichts immer. */
    let cRegal = sp("regal");
    if(cRegal<0) cRegal = kopf.findIndex(k => k.startsWith("column"));
    if(cRegal<0 && cMarkt>=0) cRegal = cMarkt+1;
    if(cMarkt<0||cRegal<0||cArt<0){
      msg.style.color="#c62828";
      msg.innerHTML="Kopfzeile passt nicht. Erwartet: Markt, Regal, Artikel. Gefunden: "+escapeHtml(kopf.join(" | "));
      return;
    }
    const cBez = cArt+1;   // Bezeichnung steht rechts vom Artikel („Artikel2“)

    // Stand aus dem Metadatenblatt, sonst heute
    let stand = new Date().toISOString().slice(0,10);
    const metaName = wb.SheetNames.find(n => n.toLowerCase().includes("metadaten"));
    if(metaName){
      const m = XLSX.utils.sheet_to_json(wb.Sheets[metaName], {header:1, defval:null, raw:false});
      for(const r of m){
        const z = (r||[]).map(c=>String(c==null?"":c)).join(" ");
        const t = z.match(/Exportzeit:\s*(\d{2})-(\d{2})-(\d{4})/);
        if(t){ stand = `${t[3]}-${t[2]}-${t[1]}`; break; }
      }
    }

    const SUM = new Set(["ergebnis","gesamtergebnis",""]);
    const saetze = [];
    const maerkte = new Set();
    let uebersprungen = 0;
    for(let i=kopfZeile+1;i<rows.length;i++){
      const r = rows[i] || [];
      const markt = String(r[cMarkt]==null?"":r[cMarkt]).trim();
      const regal = String(r[cRegal]==null?"":r[cRegal]).trim();
      const art   = String(r[cArt]==null?"":r[cArt]).trim();
      if(SUM.has(markt.toLowerCase())||SUM.has(regal.toLowerCase())||SUM.has(art.toLowerCase())
         || !/^\d{4,}$/.test(art)){ uebersprungen++; continue; }
      let gtin = cGtin>=0 ? String(r[cGtin]==null?"":r[cGtin]).trim() : "";
      if(gtin==="#") gtin="";
      const umsatz = zahlAusZelle(cUms>=0 ? (rowsRoh[i]||[])[cUms] : null,
                                  cUms>=0 ? r[cUms] : null);
      maerkte.add(markt);
      saetze.push({ markt, sap_artnr: art, regal_nr: regal,
        bezeichnung: String(r[cBez]==null?"":r[cBez]).trim(),
        gtin, umsatz,
        stand });
    }
    if(!saetze.length){
      msg.style.color="#c62828";
      msg.innerHTML="Keine Artikelzeilen erkannt ("+uebersprungen+" Zeilen übersprungen).";
      return;
    }

    const zweit = saetze.filter(s=>/^990000/.test(s.regal_nr)).length;
    msg.innerHTML = `${saetze.length.toLocaleString("de-DE")} Zeilen gelesen aus ${maerkte.size} Markt/Märkten
      – wird gespeichert …`;

    // Erst jetzt loeschen, dann schreiben. Je Markt einzeln, damit eine
    // Datei mit nur einem Markt nicht die anderen mitnimmt.
    for(const m of maerkte){
      const del = await db.from("artikel_regal").delete().eq("markt", m);
      if(del.error) throw del.error;
    }
    for(let i=0;i<saetze.length;i+=500){
      const teil = saetze.slice(i, i+500);
      const {error} = await db.from("artikel_regal").upsert(teil, {onConflict:"markt,sap_artnr"});
      if(error) throw error;
      msg.innerHTML = `Gespeichert: ${Math.min(i+500, saetze.length).toLocaleString("de-DE")} von ${saetze.length.toLocaleString("de-DE")} …`;
    }

    // Gegenprobe: nachzaehlen, was wirklich in der Datenbank steht.
    // Eine Erfolgsmeldung allein ist kein Nachweis.
    const k = await kontrollsumme("artikel_regal",
      q=>q.in("markt",[...maerkte]), saetze.length);
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML = `${k.ist == null ? "?" : k.ist.toLocaleString("de-DE")} Zeilen stehen in der Datenbank`
      + `.<br>Märkte: ${[...maerkte].join(", ")} · davon ${zweit} Zweitplatzierungen (Regal ab 990000) · Stand ${stand}.`
      + kontrollzeile(k, `Regaldaten ${[...maerkte].join(", ")}`);
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML="Fehler: "+escapeHtml(e && e.message ? e.message : String(e));
  }
}
/* ---- markt-todo.html Z. 8119–8126 ---- */
function isoKalenderwoche(iso){
  const d = new Date(iso + "T00:00:00Z");
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));      // Donnerstag der Woche
  const jahresbeginn = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const kw = Math.ceil(((t - jahresbeginn) / 86400000 + 1) / 7);
  return { jahr: t.getUTCFullYear(), kw: kw };
}
/* ---- markt-todo.html Z. 8128–8262 ---- */
async function uploadAktionsumsatz(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("aktionFile");
  const msg = document.getElementById("aktionMsg");
  if(!input || !input.files || !input.files.length){ alert("Bitte Aktionsumsatz-Excel wählen."); return; }
  msg.style.color = "#0c1f3c";
  const bericht = [];

  for(const datei of Array.from(input.files)){
    try{
      msg.innerHTML = `Lese ${escapeHtml(datei.name)} …`;
      const wb = XLSX.read(await datei.arrayBuffer(), {type:"array"});
      const datenBlatt = wb.SheetNames.find(n=>!/filter|metadaten/i.test(n)) || wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[datenBlatt], {header:1, defval:null, raw:false});

      /* Zeitraum. Der Bericht deckt genau eine Woche ab; die Kalenderwoche
         wird aus dem Montag gerechnet, nicht aus dem Dateinamen - der traegt
         das Erstellungsdatum und liegt regelmaessig in der Folgewoche. */
      let von=null, bis=null;
      const fBlatt = wb.SheetNames.find(n=>/filter/i.test(n));
      if(fBlatt){
        const f = XLSX.utils.sheet_to_json(wb.Sheets[fBlatt], {header:1, defval:null, raw:false});
        const text = f.map(r=>(r||[]).map(c=>String(c==null?"":c)).join(" ")).join(" ");
        const m = text.match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
        if(m){ von=`${m[3]}-${m[2]}-${m[1]}`; bis=`${m[6]}-${m[5]}-${m[4]}`; }
      }
      if(!von){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: Zeitraum („AJ: …“) im Blatt „Filter“ nicht gefunden. Nichts gespeichert.</div>`);
        continue;
      }
      const {jahr, kw} = isoKalenderwoche(von);

      // Kopfzeile suchen statt annehmen
      let kz=-1;
      for(let i=0;i<Math.min(rows.length,12);i++){
        const z=(rows[i]||[]).map(c=>String(c==null?"":c).toLowerCase());
        if(z.some(c=>c.startsWith("artikel")) && z.some(c=>c==="markt")){ kz=i; break; }
      }
      if(kz<0){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: Kopfzeile mit „Artikel“ und „Markt“ nicht gefunden.</div>`);
        continue;
      }
      const kopf = (rows[kz]||[]).map(c=>String(c==null?"":c).trim());
      const cMarkt = kopf.findIndex(k=>k.toLowerCase()==="markt");
      // Alles rechts von "Gesamtergebnis" sind die einzelnen Maerkte
      const maerkte = {};
      for(let i=cMarkt+1;i<kopf.length;i++){
        const n=kopf[i];
        if(n && !/^gesamtergebnis/i.test(n)) maerkte[i]=n;
      }
      if(!Object.keys(maerkte).length){
        bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: keine Markt-Spalten erkannt.</div>`);
        continue;
      }

      const saetze=[]; let artikelzeilen=0;
      for(let i=kz+1;i<rows.length;i++){
        const r=rows[i]||[];
        const art=String(r[0]==null?"":r[0]).trim();
        if(!art || /^gesamtergebnis$/i.test(art)) continue;
        const kennzahl=String(r[cMarkt]==null?"":r[cMarkt]).trim();
        if(!/^aktionsumsatz$/i.test(kennzahl)) continue;   // "Vj" wird nicht gebraucht
        artikelzeilen++;
        for(const sp of Object.keys(maerkte)){
          const w=zahlAusZelle(null, r[sp]);
          if(w!=null && w>0){
            saetze.push({markt:maerkte[sp], sap_artnr:art, jahr:jahr, kw:kw, umsatz:w});
          }
        }
      }
      if(!saetze.length){
        bericht.push(`<div style="color:#b45309">⚠ ${escapeHtml(datei.name)}: KW ${kw}/${jahr} – kein Artikel mit Aktionsumsatz. Nichts gespeichert.</div>`);
        continue;
      }

      // Dieselbe Woche vollstaendig ersetzen, andere Wochen bleiben stehen
      const del = await db.from("aktion_woche").delete().eq("jahr",jahr).eq("kw",kw);
      if(del.error) throw del.error;
      for(let i=0;i<saetze.length;i+=500){
        const {error} = await db.from("aktion_woche").insert(saetze.slice(i,i+500));
        if(error) throw error;
      }

      /* Kontrollsumme: gezaehlt wird genau der Ausschnitt, der vorher
         geloescht wurde - Jahr und Kalenderwoche dieser Datei. */
      const k = await kontrollsumme("aktion_woche", q=>q.eq("jahr",jahr).eq("kw",kw), saetze.length);

      let zeile = `<div style="color:${k.ok?"#15803d":"#b91c1c"}">${k.ok?"✅":"⚠"} <b>${escapeHtml(datei.name)}</b>: `
        + `KW ${kw}/${jahr} (${formatDateDE(von)}–${formatDateDE(bis)}) · `
        + `${artikelzeilen.toLocaleString("de-DE")} Artikel gelesen, `
        + `<b>${saetze.length.toLocaleString("de-DE")}</b> Artikel-Markt-Kombinationen in Aktion · `
        + `Märkte: ${Object.values(maerkte).join(", ")}</div>`
        + kontrollzeile(k, `Aktionsumsatz KW ${kw}/${jahr}`);

      // Wochenabsatz sofort neu rechnen - sonst bliebe der alte, verfaelschte Stand
      /* JE MARKT, nicht alle vier auf einmal (03.09.2026). Mit allen vier
         brauchte die Datenbankfunktion 5,3 s, spaeter mit Index 2,2 s - die
         anonyme Rolle hat 3 s. Am 02.09. brach sie deshalb ab, KW 34 fehlte
         in article_sales_weekly, und niemand hat es gesehen, weil die Meldung
         unter den gruenen Kontrollsummen stand. Je Markt sind es rund 0,9 s
         fuer Billigheim, weniger fuer die anderen. Ein Markt, der scheitert,
         wird einzeln genannt - die anderen drei sind dann trotzdem gerechnet. */
      if(k.ok){
        const summe = {geschrieben:0, geloescht:0, in_aktion:0, tage:null};
        const fehler = [];
        for(const m of Object.values(maerkte)){
          const r2 = await db.rpc("wochenabsatz_berechnen", {p_jahr: jahr, p_kw: kw, p_markt: m});
          if(r2.error){ fehler.push(`${m}: ${r2.error.message}`); continue; }
          const e = Array.isArray(r2.data) ? r2.data[0] : r2.data;
          if(!e) continue;
          summe.geschrieben += e.geschrieben||0;
          summe.geloescht   += e.geloescht||0;
          summe.in_aktion   += e.in_aktion||0;
          summe.tage = summe.tage==null ? (e.tage||0) : Math.min(summe.tage, e.tage||0);
        }
        if(fehler.length){
          zeile += `<div style="color:#b45309;margin-left:12px"><b>⚠ WOCHENABSATZ NICHT GERECHNET</b> für ${fehler.length} von ${Object.keys(maerkte).length} Märkten: ${escapeHtml(fehler.join(" · "))}</div>`;
        }
        if(summe.geschrieben || !fehler.length){
          zeile += `<div class="small" style="margin-left:12px;color:#0369a1">Wochenabsatz neu gerechnet (je Markt): `
            + `<b>${summe.geschrieben.toLocaleString("de-DE")}</b> Artikel-Markt-Werte aus <b>${summe.tage||0}</b> Tagen`
            + (summe.geloescht ? ` (${summe.geloescht.toLocaleString("de-DE")} alte Werte ersetzt)` : "")
            + ` · ${summe.in_aktion.toLocaleString("de-DE")} wegen Aktion übersprungen`
            + ((summe.tage||0) < 6 ? ` — <b style="color:#b45309">nur ${summe.tage||0} Tage, die Woche ist untererfasst</b>` : "")
            + `</div>`;
        }
      }
      bericht.push(zeile);
    }catch(e){
      bericht.push(`<div style="color:#c62828">✗ ${escapeHtml(datei.name)}: ${escapeHtml(e.message||String(e))}</div>`);
    }
  }
  msg.innerHTML = bericht.join("");
  input.value = "";
}
/* ---- markt-todo.html Z. 8288–8398 ---- */
async function uploadWochenumsatz(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("wochenumsatzFile");
  const msg = document.getElementById("wochenumsatzMsg");
  if(!input || !input.files || !input.files.length){ alert("Bitte Umsatz-Excel wählen."); return; }
  msg.style.color = "#0c1f3c"; msg.innerHTML = "Lese Excel …";
  try{
    const wb = XLSX.read(await input.files[0].arrayBuffer(), {type:"array"});
    const datenBlatt = wb.SheetNames.find(n=>/kreuztabelle/i.test(n))
                    || wb.SheetNames.find(n=>!/filter|metadaten/i.test(n)) || wb.SheetNames[0];
    /* ZWEIMAL LESEN, roh UND formatiert. Grund, gefunden am 02.09.2026:
       dieser Bericht formatiert die Zellen ENGLISCH. Der Wert 250.889,29 €
       steht als Text "250,889" da - Komma als TAUSENDERtrennung. Wer nur
       raw:false liest, gibt das an zahlAusZelle, die zu Recht deutsch
       denkt, das Komma als Dezimaltrenner nimmt und 250,889 zurueckgibt:
       Faktor 1000 zu klein. Die Jahressumme 2025 waere statt 22.400.698 €
       auf 22.401 € geschrumpft.
       zahlAusZelle(roh, text) nimmt genau deshalb zwei Werte: die Rohzahl
       gewinnt, der Text ist nur die Rueckfallebene. */
    const rows    = XLSX.utils.sheet_to_json(wb.Sheets[datenBlatt], {header:1, defval:null, raw:true});
    const rowsTxt = XLSX.utils.sheet_to_json(wb.Sheets[datenBlatt], {header:1, defval:null, raw:false});

    // Kopfzeile suchen statt annehmen
    let kz=-1;
    for(let i=0;i<Math.min(rows.length,15);i++){
      const z=(rows[i]||[]).map(c=>String(c==null?"":c).trim().toLowerCase());
      if(z.includes("jahr") && z.includes("woche")){ kz=i; break; }
    }
    if(kz<0){ msg.style.color="#c62828"; msg.innerHTML="✗ Kopfzeile mit „Jahr“ und „Woche“ nicht gefunden. Nichts gespeichert."; return; }

    const kopf = (rows[kz]||[]).map(c=>String(c==null?"":c).trim());
    const cJahr  = kopf.findIndex(k=>k.toLowerCase()==="jahr");
    const cWoche = kopf.findIndex(k=>k.toLowerCase()==="woche");
    const cGes   = kopf.findIndex(k=>/^gesamtergebnis/i.test(k));
    if(cGes<0){ msg.style.color="#c62828"; msg.innerHTML="✗ Spalte „Gesamtergebnis“ nicht gefunden – ohne sie lassen sich die Marktspalten nicht abgrenzen."; return; }
    const maerkte = {};
    for(let i=cGes+1;i<kopf.length;i++){ if(kopf[i]) maerkte[i]=kopf[i]; }
    if(!Object.keys(maerkte).length){ msg.style.color="#c62828"; msg.innerHTML="✗ Keine Markt-Spalten rechts von „Gesamtergebnis“."; return; }

    /* Grenze fuer Teilwochen: der Montag der laufenden Woche. Alles ab
       hier ist noch nicht abgeschlossen. */
    const heute = new Date();
    const mo = new Date(Date.UTC(heute.getFullYear(), heute.getMonth(), heute.getDate()));
    mo.setUTCDate(mo.getUTCDate() - ((mo.getUTCDay()||7) - 1));
    const grenze = isoKalenderwoche(mo.toISOString().slice(0,10));

    const saetze=[]; const wochen=new Set(); let uebersprungen=0, teilwochen=[];
    for(let i=kz+1;i<rows.length;i++){
      const r=rows[i]||[], rT=rowsTxt[i]||[];
      const jahrTxt = String(r[cJahr]==null?"":r[cJahr]).trim();
      const kwTxt   = String(r[cWoche]==null?"":r[cWoche]).trim();
      const jahr = parseInt(jahrTxt,10), kw = parseInt(kwTxt,10);
      // Ergebniszeilen ("2025 Ergebnis") und Leerzeilen fallen hier raus
      if(!(jahr>=2000 && jahr<=2100) || !(kw>=1 && kw<=53)){ if(jahrTxt||kwTxt) uebersprungen++; continue; }
      if(jahr>grenze.jahr || (jahr===grenze.jahr && kw>=grenze.kw)){
        teilwochen.push(`KW ${kw}/${jahr}`); continue;
      }
      wochen.add(jahr+"-"+kw);
      for(const sp of Object.keys(maerkte)){
        const w=zahlAusZelle(r[sp], rT[sp]);
        if(w!=null && w>0) saetze.push({jahr:jahr, kw:kw, markt:maerkte[sp], umsatz:Math.round(w*100)/100});
      }
    }
    if(!saetze.length){ msg.style.color="#b45309"; msg.innerHTML="⚠ Keine abgeschlossene Woche in der Datei. Nichts gespeichert."; return; }

    // Je Woche ersetzen - aeltere und juengere Wochen bleiben unberuehrt
    msg.innerHTML = `Speichere ${saetze.length.toLocaleString("de-DE")} Werte …`;
    for(const w of wochen){
      const [j,k] = w.split("-").map(Number);
      const del = await db.from("umsatz_woche").delete().eq("jahr",j).eq("kw",k);
      if(del.error) throw del.error;
    }
    for(let i=0;i<saetze.length;i+=500){
      const {error} = await db.from("umsatz_woche").insert(saetze.slice(i,i+500));
      if(error) throw error;
    }

    /* Kontrollsumme: gezaehlt wird genau der Ausschnitt, der geloescht
       wurde. NICHT mit .in("jahr",[…]).in("kw",[…]) - das ist ein
       Kreuzprodukt und zaehlt bei einer Datei mit 2025 KW 1 und 2026 KW 5
       auch 2025 KW 5 und 2026 KW 1 mit. Genau dieser Fehlertyp hat am
       01.09.2026 zwei falsche Kontrollsummen erzeugt. Also je Woche
       einzeln zaehlen und aufsummieren. */
    let ist = 0, zaehlFehler = null;
    for(const w of wochen){
      const [j,kwz] = w.split("-").map(Number);
      const {count, error} = await db.from("umsatz_woche")
        .select("*", {count:"exact", head:true}).eq("jahr",j).eq("kw",kwz);
      if(error){ zaehlFehler = error.message; break; }
      ist += Number(count||0);
    }
    const k = zaehlFehler
      ? {tabelle:"umsatz_woche", soll:saetze.length, ist:null, ok:false, fehler:zaehlFehler}
      : {tabelle:"umsatz_woche", soll:saetze.length, ist:ist, ok: ist === saetze.length};

    const summe = saetze.reduce((a,b)=>a+b.umsatz,0);
    const jahrListe = [...new Set([...wochen].map(w=>w.split("-")[0]))].sort();
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML = `${k.ok?"✅":"⚠"} <b>${saetze.length.toLocaleString("de-DE")}</b> Werte gespeichert · `
      + `<b>${wochen.size}</b> Wochen (${jahrListe.join(", ")}) · `
      + `Summe ${mepEur(summe)} · Märkte: ${Object.values(maerkte).join(", ")}`
      + kontrollzeile(k, `Wochenumsatz ${jahrListe.join(", ")}`)
      + (teilwochen.length ? `<div style="color:#b45309;margin-top:4px">⚠ Nicht abgeschlossen und deshalb verworfen: ${teilwochen.join(", ")}. `
          + `Die laufende Woche rechnet die Übersicht aus den Tageswerten.</div>` : "")
      + (uebersprungen ? `<div class="small" style="color:#64748b">${uebersprungen} Ergebnis-/Leerzeilen übersprungen.</div>` : "");
    input.value = "";
  }catch(e){
    msg.style.color = "#c62828";
    msg.innerHTML = "✗ " + escapeHtml(e.message||String(e));
  }
}
/* ---- markt-todo.html Z. 8400–8485 ---- */
async function uploadScanquote(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("scanquoteFile");
  const msg = document.getElementById("scanquoteMsg");
  if(!input || !input.files || !input.files.length){ alert("Bitte Scanquote-Excel wählen."); return; }
  msg.style.color = "#0c1f3c"; msg.innerHTML = "Lese Excel …";
  try{
    const wb = XLSX.read(await input.files[0].arrayBuffer(), {type:"array"});
    const datenBlatt = wb.SheetNames.find(n=>!/filter|metadaten/i.test(n)) || wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[datenBlatt], {header:1, defval:null, raw:false});

    // Zeitraum aus dem Filterblatt
    let von=null, bis=null;
    const fBlatt = wb.SheetNames.find(n=>/filter/i.test(n));
    if(fBlatt){
      const f = XLSX.utils.sheet_to_json(wb.Sheets[fBlatt], {header:1, defval:null, raw:false});
      const text = f.map(r=>(r||[]).map(c=>String(c==null?"":c)).join(" ")).join(" ");
      const m = text.match(/(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
      if(m){ von=`${m[3]}-${m[2]}-${m[1]}`; bis=`${m[6]}-${m[5]}-${m[4]}`; }
    }
    if(!von||!bis){
      msg.style.color="#c62828";
      msg.innerHTML="Im Blatt „Filter“ steht kein Zeitraum. Ohne Zeitraum wird nichts gespeichert – sonst ist später nicht klar, welche Woche gemeint ist.";
      return;
    }

    // Kopfzeile suchen statt annehmen
    let kopfZ=-1;
    for(let i=0;i<Math.min(rows.length,12);i++){
      const z=(rows[i]||[]).map(c=>String(c==null?"":c).toLowerCase());
      if(z.some(c=>c.startsWith("kassierer"))&&z.some(c=>c.startsWith("markt"))){ kopfZ=i; break; }
    }
    if(kopfZ<0){ msg.style.color="#c62828"; msg.innerHTML="Kopfzeile mit „Markt“ und „Kassierer“ nicht gefunden."; return; }
    const kopf=(rows[kopfZ]||[]).map(c=>String(c==null?"":c).replace(/\s+/g," ").toLowerCase());
    const sp=(...n)=>kopf.findIndex(k=>n.some(x=>k.includes(x)));
    const cM=sp("markt"), cK=sp("kassierer"), cQ=sp("scanquote"),
          cP=kopf.findIndex(k=>/^anz\. positionen$/.test(k.trim())),
          cS=sp("(scan"), cMan=sp("(manue"), cW=sp("(wdh"), cWG=sp("(wg"), cWeb=sp("(websh");
    const zahl=v=>{ if(v==null) return null; const t=String(v).replace(/\./g,"").replace(",","."); const n=Number(t); return isNaN(n)?null:n; };

    let markt=null; const saetze=[]; let uebersprungen=0;
    for(let i=kopfZ+1;i<rows.length;i++){
      const r=rows[i]||[];
      const m0=String(r[cM]==null?"":r[cM]).trim();
      if(m0) markt=m0;
      const k=String(r[cK]==null?"":r[cK]).trim();
      if(!markt||/gesamtergebnis/i.test(markt)||!k||/^ergebnis$/i.test(k)){ uebersprungen++; continue; }
      saetze.push({markt, kassierer:k, periode_von:von, periode_bis:bis,
        quote:zahl(r[cQ]), positionen:zahl(r[cP]), pos_scan:zahl(r[cS]),
        pos_manuell:zahl(r[cMan]), pos_wdh:zahl(r[cW]), pos_wg:zahl(r[cWG]),
        pos_webshop:zahl(r[cWeb]), stand:new Date().toISOString().slice(0,10)});
    }
    if(!saetze.length){ msg.style.color="#c62828"; msg.innerHTML="Keine Kassiererzeilen erkannt."; return; }

    msg.innerHTML=`${saetze.length} Kassierer gelesen (${von.split("-").reverse().join(".")} bis ${bis.split("-").reverse().join(".")}) – wird gespeichert …`;
    for(let i=0;i<saetze.length;i+=300){
      const {error}=await db.from("scanquote").upsert(saetze.slice(i,i+300),
        {onConflict:"markt,kassierer,periode_von,periode_bis"});
      if(error) throw error;
    }
    const maerkte=[...new Set(saetze.map(s=>s.markt))];
    /* Markt mit in die Kontrollsumme - berichtigt 31.08.2026.
       Die Zeile darueber berechnet die Maerkte der Datei, benutzt wurden sie
       aber nie. Gezaehlt wurde alles im Zeitraum.

       Warum das hier anders liegt als bei den uebrigen Importern: die
       schreiben mit delete + insert, das Loeschen raeumt den Ausschnitt
       vorher frei. Scanquote schreibt mit upsert auf
       (markt, kassierer, periode_von, periode_bis) und raeumt nichts.
       Kommt ein Markt getrennt nach, bleiben die Zeilen des ersten Laufs
       stehen und die Pruefung meldet ist>soll - derselbe Fehlalarm wie beim
       Bestandsverlauf am 29.08. und bei metrics am 31.08.

       Geprueft wurden an diesem Tag alle neun Importer. Die uebrigen acht
       zaehlen genau den Ausschnitt, den sie vorher geloescht haben. */
    const k=await kontrollsumme("scanquote",
      q=>q.eq("periode_von",von).eq("periode_bis",bis).in("markt",maerkte), saetze.length);
    msg.style.color = k.ok ? "#15803d" : "#b91c1c";
    msg.innerHTML = `${k.ist == null ? "?" : k.ist} Zeilen stehen in der Datenbank`
      + `.<br>Märkte: ${maerkte.join(", ")} · Zeitraum ${von.split("-").reverse().join(".")}–${bis.split("-").reverse().join(".")}.`
      + kontrollzeile(k, `Scanquote ${von}–${bis}`);
  }catch(e){
    msg.style.color="#c62828";
    msg.innerHTML="Fehler: "+escapeHtml(e && e.message ? e.message : String(e));
  }
}
/* ---- markt-todo.html Z. 8487–8814 ---- */
async function uploadWerbungUmsatz(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  const input = document.getElementById("werbungUmsatzFile");
  const msg = document.getElementById("werbungUmsatzMsg");
  if(!input.files || !input.files.length){ alert("Bitte Umsatz-Excel wählen."); return; }
  const file = input.files[0];
  msg.style.color = "#0c1f3c";
  msg.innerHTML = "Lese Excel …";
  try{
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, {type:"array"});
    // Erst Sheet mit "Kreuztabelle" im Namen bevorzugt
    let sheetName = wb.SheetNames.find(n => n.toLowerCase().includes("kreuztab")) || wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    // WICHTIG: gemergte Zellen expandieren (Marktnamen sind in BO-Excels ueber
    // die Spalten "Menge" + "Menge Aktion" gemerged, sonst finden wir nur die
    // erste Aktions-Spalte nicht).
    const rows = expandMergedCells(ws, XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:false}));
    if(rows.length < 3){ msg.style.color="#c62828"; msg.innerHTML="Datei hat zu wenig Zeilen."; return; }

    // ---- Kopfzeilen SUCHEN statt annehmen -----------------------------
    //
    // Bis 15.08.2026 stand hier fest rows[0] und rows[1]. Das galt fuer den
    // alten Quartalsexport, der ohne Vorspann begann. Die woechentlichen
    // Berichte haben oben drei Titelzeilen ("Umsatz", zwei leere), die
    // Marktnamen stehen in Zeile 4 und die Kennzahlen in Zeile 5 - der
    // Upload brach deshalb mit "Keine Markt-Spalten erkannt" ab.
    //
    // Gesucht wird jetzt die Zeile, die sowohl eine Mengen- als auch eine
    // Artikel-Spalte nennt. Die Marktnamen stehen immer direkt darueber.
    function kopfNorm(s){
      return String(s == null ? "" : s).replace(/[ ​ ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    }
    let kpiIdx = -1;
    for(let r = 0; r < Math.min(rows.length, 15); r++){
      const zeile = (rows[r] || []).map(kopfNorm);
      const hatMenge   = zeile.some(v => v === "menge" || v.startsWith("menge ") || v === "verkaufsmenge");
      const hatArtikel = zeile.some(v => v === "artikel" || v === "gtin" || v === "abteilung");
      if(hatMenge && hatArtikel){ kpiIdx = r; break; }
    }
    if(kpiIdx < 1){
      msg.style.color = "#c62828";
      let vorschau = "";
      for(let r = 0; r < Math.min(rows.length, 8); r++){
        const t = (rows[r] || []).slice(0, 9).map(c => String(c == null ? "" : c).slice(0, 18)).join(" | ");
        vorschau += `<code style="display:block;background:#f8fafc;font-size:11px;padding:2px 4px">Zeile ${r+1}: ${escapeHtml(t)}</code>`;
      }
      msg.innerHTML = "Die Kopfzeile wurde nicht gefunden.<br>"
        + "Gesucht wird eine Zeile mit <strong>„Menge“</strong> und zugleich <strong>„Artikel“, „GTIN“ oder „Abteilung“</strong>; "
        + "die Marktnamen müssen in der Zeile direkt darüber stehen.<br><br>Die ersten Zeilen der Datei:" + vorschau;
      return;
    }
    const marketRow = rows[kpiIdx - 1] || [];
    const kpiRow = rows[kpiIdx] || [];
    // Spalten dynamisch anhand der KPI-Zeile finden:
    //   "Abteilung" (optional, neuer BO-Export), "Artikel", "GTIN"
    function findCol(pattern){
      for(let c = 0; c < kpiRow.length; c++){
        const v = String(kpiRow[c] == null ? "" : kpiRow[c]).trim().toLowerCase();
        if(pattern.test(v)) return c;
      }
      return -1;
    }
    const colAbteilung = findCol(/^abteilung$/);
    const colArtikel   = findCol(/^artikel$/);
    const colGtin      = findCol(/^gtin$/);
    // Namens-Spalte ist typisch die Spalte direkt nach Artikel (ohne Header)
    const colName = colArtikel >= 0 ? colArtikel + 1 : 2;
    // Pro Markt: {mengeCol, aktionCol}
    // Nicht-druckbare Zeichen (NBSP, Zero-Width-Space etc.) rausfiltern, dann trim + lowercase
    function normKpi(s){
      return String(s == null ? "" : s).replace(/[ ​ ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    }
    const marketMap = {};
    for(let c = 0; c < Math.max(marketRow.length, kpiRow.length); c++){
      const mktRaw = String(marketRow[c] == null ? "" : marketRow[c]).replace(/[ ​ ]/g, " ").trim();
      if(!mktRaw || mktRaw === "Gesamtergebnis" || mktRaw === "Markt") continue;
      const kpi = normKpi(kpiRow[c]);
      const mkt = normalizeMarketName(mktRaw);
      if(!KNOWN_EDEKA_MARKETS.includes(mkt)) continue;
      if(!marketMap[mkt]) marketMap[mkt] = {menge:-1, aktion:-1};
      // "menge" = Normal + Aktion; "menge aktion" (auch "menge_aktion", "mengeaktion") = nur Aktion
      if(kpi.includes("aktion")){
        marketMap[mkt].aktion = c;
      } else if(kpi === "menge" || kpi.startsWith("menge ") || kpi === "verkaufsmenge") {
        marketMap[mkt].menge = c;
      }
    }
    if(!Object.keys(marketMap).length){
      msg.style.color="#c62828";
      msg.innerHTML="Keine Markt-Spalten erkannt. Erwartete Header: Markt-Namen in Zeile 1, 'Menge' / 'Menge Aktion' in Zeile 2.";
      return;
    }
    // Diagnose: zeige welche Spalten-Zuordnungen gefunden wurden
    const mapDbg = Object.entries(marketMap).map(([m,c]) => `${m}: Menge=Spalte ${c.menge+1}, Aktion=Spalte ${c.aktion+1}`).join(" · ");
    // ---- Zeitraum ermitteln -> Jahr und Kalenderwoche -----------------
    //
    // Geaendert 15.08.2026: Der Bericht kommt jetzt woechentlich statt
    // quartalsweise, und je Markt einzeln. Gespeichert wird deshalb pro
    // Kalenderwoche in article_sales_weekly - vorher ersetzte jeder Upload
    // den gesamten Bestand, was bei vier Markt-Dateien nur den letzten
    // Markt uebrig gelassen haette.
    //
    // Zwei Blattformate kommen vor:
    //   "Filter"    - neu, enthaelt "AJ: 03.08.2026 - 09.08.2026"
    //   "Metadaten" - aelter, mit "Letzter Arbeitstag (von)/(bis)"
    let vonISO = null, bisISO = null, zeitraumQuelle = "";

    const filterSheet = wb.SheetNames.find(n => n.toLowerCase().includes("filter"));
    if(filterSheet){
      const zeilen = XLSX.utils.sheet_to_json(wb.Sheets[filterSheet], {header:1, defval:null, raw:false});
      for(const r of zeilen){
        for(const cell of (r || [])){
          const m = String(cell || "").match(/AJ:\s*(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
          if(m){
            vonISO = `${m[3]}-${m[2]}-${m[1]}`;
            bisISO = `${m[6]}-${m[5]}-${m[4]}`;
            zeitraumQuelle = "Blatt „Filter“";
            break;
          }
        }
        if(vonISO) break;
      }
    }

    if(!vonISO){
      const metaSheet = wb.SheetNames.find(n => n.toLowerCase().includes("metadaten"));
      if(metaSheet){
        const meta = XLSX.utils.sheet_to_json(wb.Sheets[metaSheet], {header:1, defval:null, raw:false});
        for(const r of meta){
          for(const cell of (r || [])){
            const cs = String(cell || "").toLowerCase();
            if(cs.includes("letzter arbeitstag (von)")){
              for(const c2 of r){
                const m = String(c2 || "").match(/(\d{2})[.\-\/](\d{2})[.\-\/](\d{4})/);
                if(m){ vonISO = `${m[3]}-${m[2]}-${m[1]}`; break; }
              }
            }
            if(cs.includes("letzter arbeitstag (bis)")){
              for(const c2 of r){
                const m = String(c2 || "").match(/(\d{2})[.\-\/](\d{2})[.\-\/](\d{4})/);
                if(m){ bisISO = `${m[3]}-${m[2]}-${m[1]}`; break; }
              }
            }
          }
        }
        if(vonISO && bisISO) zeitraumQuelle = "Blatt „Metadaten“";
      }
    }

    if(!vonISO || !bisISO){
      msg.style.color = "#c62828";
      msg.innerHTML = "Der Zeitraum liess sich nicht ermitteln.<br>"
        + "Erwartet wird ein Blatt „Filter“ mit einer Zeile wie <code>AJ: 03.08.2026 - 09.08.2026</code> "
        + "oder ein Blatt „Metadaten“ mit „Letzter Arbeitstag (von)/(bis)“.<br>"
        + "Gefundene Blätter: " + escapeHtml(wb.SheetNames.join(", "));
      return;
    }

    const vonDat = new Date(vonISO), bisDat = new Date(bisISO);
    const tage = Math.round((bisDat - vonDat) / (1000*60*60*24)) + 1;

    // Kalenderwoche nach ISO 8601 - dieselbe Zaehlung, die auch im BO-Bericht
    // in der Zeile "Woche" steht.
    function isoWoche(d){
      const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const tag = t.getUTCDay() || 7;              // Mo = 1 ... So = 7
      t.setUTCDate(t.getUTCDate() + 4 - tag);      // auf den Donnerstag der Woche
      const jahresStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
      return { jahr: t.getUTCFullYear(), kw: Math.ceil((((t - jahresStart) / 86400000) + 1) / 7) };
    }
    const { jahr: bezugJahr, kw: bezugKw } = isoWoche(vonDat);

    // Mehr als eine Woche laesst sich keiner Kalenderwoche zuordnen. Ein
    // Quartalsexport wuerde sonst als eine einzelne Woche gezaehlt und die
    // Bevorratung um das Dreizehnfache verrechnen.
    if(tage > 8){
      msg.style.color = "#c62828";
      msg.innerHTML = `Dieser Bericht deckt <strong>${tage} Tage</strong> ab (${vonISO} bis ${bisISO}), erkannt aus ${zeitraumQuelle}.<br>`
        + "Der Upload speichert je <strong>Kalenderwoche</strong> und braucht deshalb genau eine Woche.<br>"
        + "Bitte den Bericht im BO auf eine Woche einstellen und erneut senden.";
      return;
    }
    // Zeilen: ab Zeile 2, Spalte 0 = SAP-Art-Nr, Spalte 1 = Name (falls vorhanden)
    // Manche Datei hat schon in Zeile 2 "Gesamtergebnis" – ueberspringen
    const records = [];
    function parseNum(s){
      if(s == null) return 0;
      // Wenn schon eine Zahl (z.B. raw:true), direkt zurueckgeben
      if(typeof s === "number") return isFinite(s) ? s : 0;
      let t = String(s).trim();
      if(!t || t === "*" || t === "#") return 0;
      // Trailing-Einheit entfernen (ST, KG, K, PA, KART, KA, LTR, L, ML, G, GR, STK)
      t = t.replace(/\s*[A-Za-z]{1,5}\s*$/, "").trim();
      if(!t) return 0;
      const hasComma = t.includes(",");
      const hasDot = t.includes(".");
      if(hasComma && hasDot){
        // Beide vorhanden: das letzte Zeichen ist der Dezimaltrenner
        if(t.lastIndexOf(",") > t.lastIndexOf(".")){
          // Deutsch: "1.234,56" → Punkte raus, Komma zu Punkt
          t = t.replace(/\./g, "").replace(",", ".");
        } else {
          // Englisch: "1,234.56" → Kommas raus
          t = t.replace(/,/g, "");
        }
      } else if(hasComma){
        // Nur Komma. "1,092" (3 Ziffern nach Komma) = Tausender (BO-Format). Sonst Dezimal.
        const parts = t.split(",");
        if(parts.length === 2 && /^\d{3}$/.test(parts[1]) && /^\d{1,3}$/.test(parts[0])){
          t = t.replace(",", "");
        } else {
          t = t.replace(",", ".");
        }
      }
      // Nur Punkt oder gar nichts: Standard-Parsing (Punkt = Dezimal)
      const v = Number(t);
      return isFinite(v) ? v : 0;
    }
    let stat = {rows: 0, artOk: 0, artFail: 0, sumMenge: 0};
    let sampleArtFails = [];
    let sampleValues = [];
    // Manche Zeilen haben keine eigene Abteilung, sondern erben von der vorigen (Sub-Total-Layout)
    let lastAbteilung = "";
    // Fallback wenn kein Artikel-Header gefunden: klassisch Spalte 0
    const artCol = colArtikel >= 0 ? colArtikel : 0;
    const nameCol = colArtikel >= 0 ? colArtikel + 1 : 1;
    // Daten beginnen direkt unter der gefundenen Kopfzeile - frueher stand
    // hier fest die 2, was bei Dateien mit Titelvorspann die Kopfzeilen
    // selbst als Datenzeilen gelesen haette.
    for(let r = kpiIdx + 1; r < rows.length; r++){
      const row = rows[r] || [];
      stat.rows++;
      // Abteilung
      if(colAbteilung >= 0){
        const abt = String(row[colAbteilung] == null ? "" : row[colAbteilung]).trim();
        if(abt) lastAbteilung = abt;
      }
      const artNr = String(row[artCol] == null ? "" : row[artCol]).trim();
      if(!artNr || artNr === "Artikel" || artNr === "Gesamtergebnis" || artNr === "Ergebnis") continue;
      if(!/^\d{4,12}$/.test(artNr)){
        stat.artFail++;
        if(sampleArtFails.length < 3) sampleArtFails.push(`Zeile ${r+1}: Art-Nr "${artNr}" · Name "${String(row[nameCol]||"").trim().slice(0,30)}"`);
        continue;
      }
      stat.artOk++;
      const name = String(row[nameCol] == null ? "" : row[nameCol]).trim();
      const abteilung = (colAbteilung >= 0 && lastAbteilung && lastAbteilung !== "Gesamtergebnis") ? lastAbteilung : null;
      let firstMkt = null;
      for(const [mkt, cols] of Object.entries(marketMap)){
        if(cols.menge < 0) continue;
        const rawMenge = row[cols.menge];
        const rawAktion = cols.aktion >= 0 ? row[cols.aktion] : null;
        const menge = parseNum(rawMenge);
        const aktion = parseNum(rawAktion);
        const normal = Math.max(0, menge - aktion);
        stat.sumMenge += normal;
        if(sampleValues.length < 3 && firstMkt === null){
          firstMkt = mkt;
          sampleValues.push(`Z${r+1} ArtNr ${artNr} (${abteilung||"?"}): ${mkt} rawMenge="${String(rawMenge)}" → ${menge}; Aktion="${String(rawAktion)}" → ${aktion}; normal=${normal}`);
        }
        if(normal <= 0) continue;
        records.push({
          sap_artnr: artNr,
          market: mkt,
          jahr: bezugJahr,
          kw: bezugKw,
          menge_normal: normal,
          name,
          abteilung,
          updated_at: berlinNowForDB()
        });
      }
    }
    if(!records.length){
      msg.style.color="#c62828";
      let dbg = `Keine gültigen Datenzeilen erkannt.<br>Gelesen: ${stat.rows} Zeilen · ${stat.artOk} mit gültiger ArtNr · ${stat.artFail} ohne · Summe-Menge: ${stat.sumMenge.toFixed(0)}<br>Spalten-Zuordnung: ${escapeHtml(mapDbg)}.`;
      if(sampleValues.length){
        dbg += "<br><br>Beispiel-Werte (fuer Debug):<br>" + sampleValues.map(x => `<code style="background:#f8fafc;padding:2px 4px;font-size:11px;display:block;white-space:pre-wrap">${escapeHtml(x)}</code>`).join("");
      }
      if(sampleArtFails.length){
        dbg += "<br>Beispiel-Zeilen ohne gültige ArtNr:<br>" + sampleArtFails.map(x => `<code style="background:#f8fafc;padding:2px 4px;font-size:11px">${escapeHtml(x)}</code>`).join("<br>");
      }
      msg.innerHTML = dbg;
      return;
    }
    // Dedupe: pro (sap_artnr, market) den letzten Datensatz behalten. Falls die
    // Excel den Artikel mehrfach zeigt (z.B. in mehreren Abteilungs-Bloecken),
    // wird der letzte Wert genommen, um PK-Konflikte zu vermeiden.
    const dedupMap = new Map();
    for(const rec of records){
      const key = rec.sap_artnr + "|" + rec.market + "|" + rec.jahr + "|" + rec.kw;
      dedupMap.set(key, rec);
    }
    const uniqueRecords = Array.from(dedupMap.values());
    const dupCount = records.length - uniqueRecords.length;

    // KEIN Loeschen mehr. Bis 15.08.2026 stand hier ein delete ueber den
    // gesamten Bestand - richtig, solange eine Datei alle Maerkte und ein
    // Quartal enthielt. Bei vier Markt-Dateien haette die zweite geloescht,
    // was die erste geschrieben hat. Stattdessen: upsert je Kalenderwoche.
    // Ein erneuter Upload derselben Woche ueberschreibt nur diese Woche.
    const bs = 1000;
    for(let i = 0; i < uniqueRecords.length; i += bs){
      const chunk = uniqueRecords.slice(i, i + bs);
      const r = await db.from("article_sales_weekly").upsert(chunk, {onConflict: "sap_artnr,market,jahr,kw"});
      if(r.error){ msg.style.color="#c62828"; msg.innerHTML="Fehler beim Speichern (Zeile "+i+"): " + r.error.message; return; }
    }

    // Wie viele Wochen liegen jetzt insgesamt vor?
    let wochenGesamt = "?";
    try{
      const w = await db.from("article_sales_weekly").select("jahr,kw").neq("jahr", 0);
      if(!w.error) wochenGesamt = new Set((w.data||[]).map(x => x.jahr + "-" + x.kw)).size;
    }catch(e){ /* nur Anzeige */ }

    const maerkteHier = Object.keys(marketMap).join(", ");
    msg.style.color = "#16a34a";
    msg.innerHTML = `${uniqueRecords.length} Artikelzeilen für <strong>KW ${bezugKw}/${bezugJahr}</strong> gespeichert `
      + `(${maerkteHier})${dupCount ? ` · ${dupCount} Duplikate zusammengefasst` : ""}.<br>`
      + `Zeitraum ${vonISO} bis ${bisISO}, erkannt aus ${zeitraumQuelle}. `
      + `Echte Wochen in der Datenbank: <strong>${wochenGesamt}</strong>.`;
    document.getElementById("werbungUmsatzStats").innerHTML =
      `Zuletzt: KW ${bezugKw}/${bezugJahr} · ${maerkteHier} · ${uniqueRecords.length} Zeilen`;
  }catch(e){
    msg.style.color="#c62828"; msg.innerHTML="Fehler: " + (e && e.message ? e.message : String(e));
  }
}
/* ---- markt-todo.html Z. 8816–8822 ---- */
async function clearWerbungUmsatz(){
  if(!adminUnlocked){ alert("Admin-PIN erforderlich."); return; }
  if(!confirm("Alle erfassten Wochen löschen?\n\nDer übernommene Altbestand (Jahr 0) bleibt erhalten – er lässt sich nicht wiederherstellen, weil der alte Quartalsexport am SAP-Zellenlimit scheitert.")) return;
  const r = await db.from("article_sales_weekly").delete().neq("jahr", 0);
  if(r.error){ alert("Fehler: " + r.error.message); return; }
  document.getElementById("werbungUmsatzMsg").innerHTML = "Alle erfassten Wochen gelöscht. Der Altbestand ist unberührt.";
}
/* ---- markt-todo.html Z. 8825–8827 ---- */
function escapeHtml(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
}
/* ---- markt-todo.html Z. 8857–8857 ---- */
let mepKontrollen = [];   // fuer die geplante Aufgabe zum Auslesen
/* ---- markt-todo.html Z. 8881–8910 ---- */
async function kontrolleBestandsverlauf(saetze){
  /* Markt und Tag werden im Eintrag mitgefuehrt und NICHT aus dem
     Schluessel zurueckgelesen: Marktnamen enthalten Leerzeichen und
     Bindestriche, ein Zerlegen waere eine Fehlerquelle. */
  const paare = new Map();
  saetze.forEach(s=>{
    const k = s.markt + "|" + s.tag;
    let e = paare.get(k);
    if(!e){ e = {markt:s.markt, tag:s.tag, abt:new Set()}; paare.set(k, e); }
    e.abt.add(s.abteilung);
  });
  const fehlend = [];
  let zusaetzlich = 0, sollGesamt = 0;
  try{
    for(const eintrag of paare.values()){
      const markt = eintrag.markt, tag = eintrag.tag, sollAbt = eintrag.abt;
      sollGesamt += sollAbt.size;
      const {data, error} = await db.from("bestandsverlauf")
        .select("abteilung").eq("markt", markt).eq("tag", tag);
      if(error) return {tabelle:"bestandsverlauf", soll:saetze.length, ist:null, ok:false, fehler:error.message};
      const istAbt = new Set((data||[]).map(r=>r.abteilung));
      sollAbt.forEach(a=>{ if(!istAbt.has(a)) fehlend.push(markt+" · "+a+" · "+formatDateDE(tag)); });
      istAbt.forEach(a=>{ if(!sollAbt.has(a)) zusaetzlich++; });
    }
  }catch(e){
    return {tabelle:"bestandsverlauf", soll:saetze.length, ist:null, ok:false, fehler:String((e&&e.message)||e)};
  }
  return {tabelle:"bestandsverlauf", soll:sollGesamt, ist:sollGesamt - fehlend.length,
          ok: fehlend.length === 0, fehlend:fehlend, zusaetzlich:zusaetzlich};
}
/* ---- markt-todo.html Z. 8912–8922 ---- */
async function kontrollsumme(tabelle, filter, soll){
  try{
    let q = db.from(tabelle).select("*", {count:"exact", head:true});
    if(typeof filter === "function") q = filter(q);
    const {count, error} = await q;
    if(error) return {tabelle, soll, ist:null, ok:false, fehler:error.message};
    return {tabelle, soll, ist:count, ok: Number(count) === Number(soll)};
  }catch(e){
    return {tabelle, soll, ist:null, ok:false, fehler:String((e&&e.message)||e)};
  }
}
/* ---- markt-todo.html Z. 8926–8955 ---- */
function kontrollzeile(k, was){
  mepKontrollen.push({...k, was, zeit:new Date().toISOString()});
  if(k.fehler){
    return `<div style="color:#b45309">⚠ ${escapeHtml(was)}: <b>Kontrollsumme nicht lesbar</b>
      (${escapeHtml(k.fehler)}). Ob der Inhalt angekommen ist, steht damit nicht fest.</div>`;
  }
  if(k.ok){
    /* Aeltere Zeilen im selben Zeitfenster sind kein Befund. Sie werden
       genannt, damit die Zahl nachvollziehbar bleibt - frueher hat genau
       dieser Ueberhang den Fehlalarm ausgeloest. */
    const alt = k.zusaetzlich
      ? ` · ${k.zusaetzlich} ältere Zeile${k.zusaetzlich===1?"":"n"} aus früheren Berichten
          stehen zusätzlich im selben Zeitraum – unbedenklich`
      : "";
    return `<div class="small" style="margin-left:12px;color:#16a34a">Kontrollsumme:
      ${k.ist} von ${k.soll} Zeilen in <b>${escapeHtml(k.tabelle)}</b> angekommen ✓${alt}</div>`;
  }
  /* Der Kern: NICHT als verarbeitet gelten lassen. Lieber eine Datei, die
     liegen bleibt und morgen noch einmal versucht wird, als eine Tabelle,
     in der stillschweigend die Haelfte fehlt. */
  return `<div style="color:#b91c1c;font-weight:600;background:#fef2f2;padding:8px 11px;
      border-left:4px solid #b91c1c;margin:6px 0">
      ✗ ${escapeHtml(was)}: <b>KONTROLLSUMME STIMMT NICHT</b><br>
      <span style="font-weight:normal">Gelesen wurden <b>${k.soll}</b> Zeilen, in
      <b>${escapeHtml(k.tabelle)}</b> stehen <b>${k.ist == null ? "?" : k.ist}</b>.
      ${(k.fehlend && k.fehlend.length) ? `<br>Es fehlen <b>${k.fehlend.length}</b>:
        ${escapeHtml(k.fehlend.slice(0,8).join(" | "))}${k.fehlend.length>8 ? " …" : ""}` : ""}
      Der Bericht gilt <b>nicht</b> als verarbeitet – die Datei bleibt im Eingang und
      wird erneut versucht.</span></div>`;
}
/* ---- markt-todo.html Z. 9202–9202 ---- */
const mepEur=n=>n==null?"–":Math.round(n).toLocaleString("de-DE")+" €";
  /* Die alte "Alles hochladen"-Funktion ruft ihre Ziele über window[name] auf. Ordersatz und Frequenz stellt uploads.js (baeckerei_upload.js). */
  const alle = { clearAllMetrics, uploadMetricsExcel, uploadDispoPdfs, clearAllDispo, uploadWerbungPdf, clearWerbungPdf, autoErkenne, autoSortieren, autoPruefen, autoHochladen, uploadWareneingang, uploadNegativbestand, uploadUmsatzWoche, uploadArtikelumsatz, uploadSpannenanalyse, uploadBestandsverlauf, uploadRegaldaten, uploadAktionsumsatz, uploadWochenumsatz, uploadScanquote, uploadWerbungUmsatz, clearWerbungUmsatz };
  for (const k of Object.keys(alle)) if (typeof window[k] !== 'function') window[k] = alle[k];
  return { ...alle, AUTO_ZIELE, dispoState, kontrollen: () => mepKontrollen, kontrollenLeeren: () => { mepKontrollen = []; },
    intern: { KNOWN_EDEKA_MARKETS, normalizeMarketName, todayISO, formatDate, formatDateDE, berlinNowForDB, ART_PREFIX, normalizeExcelDate, cleanHeader, getExcelValue, isIgnoredMetricColumn, isProbablyNumber, findCellInMatrix, expandMergedCells, detectZeitraumFromWorkbook, detectEdekaBoFormat, thursdayOfISOWeek, inferMetricUnit, detectYearFromWorkbook, forwardFillHeaderRow, parseEdekaBoSheet, DISPO_MARKET_BY_NUMBER, DISPO_DOC_TYPE_LABEL, DISPO_DOC_TYPES, DISPO_COOLDOWN_UPLOADS, dispoParseFilename, dispoExtractText, dispoFormatDebugLines, dispoParseFEA, dispoParseAktionsartikel, dispoParseDistribution, WERBUNG_LINE_RE, WERBUNG_SKZ_TEXT, WERBUNG_TK_SECTION_KW, WERBUNG_TK_NAME_KW, WERBUNG_FRISCHE_KEYWORDS, detectSection, categoryFromSectionAndName, zahlAusZelle, isoKalenderwoche, escapeHtml, kontrolleBestandsverlauf, kontrollsumme, kontrollzeile, mepEur } };
}
