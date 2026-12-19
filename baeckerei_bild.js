/* Leitstand – Bäckerei: Backempfehlung aus dem Regalfoto, Verfahren "Bild (BETA)".
   ÜBERNOMMEN aus der heutigen App: backshop/backshop-test.html (Skriptblock Zeilen 150–653), Ablauf und Aufrufe unverändert.
   Geändert sind nur die mit LEITSTAND markierten Stellen: Konfiguration aus config.js, Vermerk "von",
   Klicks über data-akt statt onclick und Klassen statt style="" (die Content-Security-Policy des Leitstands
   lässt keine Inline-Skripte und keine Inline-Styles zu). */
import * as cfg from "./config.js";
// ---------------------------------------------------------------------------
// Testseite Backempfehlung (22.09.2026, Fortschritt/Sperre/parallel 08.10.2026). Kein Teil der App - liegt unter
// /backshop-test.html und geht mit Skript 22 mit (Ordner veroeffentlichen\).
// Ablauf (Vorgabe Benedikt 22.09.): 1 Foto je Modul -> Funktion "nur_lesen" (Uebersicht 1600 px +
// 12 Ausschnitte je Modul) -> 2 Ampel je Fach, Antippen = Artikel/Stueckzahl bestaetigen ->
// 3 Funktion "empfehlung_fuer": Empfehlung aus den bestaetigten Faechern, jede Bestaetigung wird
// in backshop_fach gelernt (bestaetigt schlaegt kuenftig die Lesung).
// ---------------------------------------------------------------------------
const SB_URL = cfg.SUPABASE_URL;
const SB_KEY = cfg.SUPABASE_KEY;
// LEITSTAND: Tabellen, Speicher und RPC laufen mit dem Schlüssel aus config.js (H).
// Die Edge Function "backempfehlung" hat verify_jwt = true und nimmt deshalb nur ein JWT an. Der Schlüssel aus
// config.js (sb_publishable_...) ist kein JWT. Für die Funktion gilt daher der bisherige öffentliche anon-Schlüssel
// (derselbe wie in backshop-test.html), solange config.js kein SUPABASE_ANON_JWT liefert.
const FN_KEY = cfg.SUPABASE_ANON_JWT || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlleGNqZnl4dWpkeG53ZmNmZGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzczMjc1NTIsImV4cCI6MjA5MjkwMzU1Mn0.EDMxLbiloqCAKRJA-gLUOiQiZmpagl1OeOpFjJtT5us";
const H = { "Authorization": "Bearer " + SB_KEY, "apikey": SB_KEY };
const FN_H = { "Authorization": "Bearer " + FN_KEY, "apikey": FN_KEY };
const VON = "Leitstand";   // Vermerk in backshop_foto / backshop_fach (vorher "Testseite")
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const kurz = s => esc(s).replace(/^G&amp;G /, "");
const status = t => { $("status").textContent = t; };
// Fortschritt (08.10.): Gesamtbalken 0-100 + Schritttext. Waehrend eines Funktionsaufrufs kriecht der Balken
// zeitgesteuert bis zur Obergrenze des Schritts, damit sichtbar bleibt, dass etwas laeuft.
let FORT_TIMER = null, FORT_WERT = 0;
function fortschritt(prozent, text, bisProzent, sekunden) {
  clearInterval(FORT_TIMER); FORT_TIMER = null;
  $("fort").classList.add("an"); FORT_WERT = prozent;
  $("fortBalken").style.width = prozent + "%"; $("fortText").textContent = text; $("fortProzent").textContent = Math.round(prozent) + " %";
  if (bisProzent != null && sekunden) {
    const t0 = Date.now();
    FORT_TIMER = setInterval(() => {
      const anteil = Math.min(1, (Date.now() - t0) / (sekunden * 1000));
      FORT_WERT = prozent + (bisProzent - prozent) * (1 - Math.pow(1 - anteil, 2));
      $("fortBalken").style.width = FORT_WERT + "%"; $("fortProzent").textContent = Math.round(FORT_WERT) + " %";
      $("fortText").textContent = `${text} (${Math.round((Date.now() - t0) / 1000)} s)`;
    }, 500);
  }
}
function fortschrittAus(text) { clearInterval(FORT_TIMER); FORT_TIMER = null; if (text) { $("fortBalken").style.width = "100%"; $("fortText").textContent = text; $("fortProzent").textContent = "100 %"; } else $("fort").classList.remove("an"); }
// hoechstens n Aufgaben gleichzeitig (Uploads, Ausschnitte)
async function parallel(liste, n, fn) {
  const aus = new Array(liste.length); let i = 0;
  await Promise.all(new Array(Math.min(n, liste.length)).fill(0).map(async () => { while (i < liste.length) { const k = i++; aus[k] = await fn(liste[k], k); } }));
  return aus;
}
// Bilder in Arbeit (08.10., Benedikt: "Faecher lesen" erst freigeben, wenn ALLE Bilder drin und verkleinert sind -
// beim ersten Versuch zu frueh gedrueckt, nur Modul 2+3 ausgewertet)
let IN_ARBEIT = 0, BILDER_GESAMT = 0;
function losPruefen() {
  const fertig = Object.keys(bilder).length;
  $("los").disabled = IN_ARBEIT > 0 || !fertig;
  $("los").textContent = IN_ARBEIT > 0 ? `Bild ${fertig + 1} von ${fertig + IN_ARBEIT} wird verkleinert …` : fertig ? `Fächer lesen (${fertig} Modul${fertig > 1 ? "e" : ""})` : "Fächer lesen";
}

const bilder = {};              // modul -> { blob, teile }
let ARTIKEL = [];               // Stamm des Markts aus der Sicht backshop_artikel
let LESUNG = null;              // Antwort von Schritt 1 (id + zaehlung)
let FAECHER = [];               // Arbeitsstand je Fach (wird in Schritt 2 bestaetigt)
let AKTIV = null;               // gerade bearbeitetes Fach

async function artikelLaden() {
  const markt = $("markt").value;
  const r = await fetch(`${SB_URL}/rest/v1/backshop_artikel?markt=eq.${encodeURIComponent(markt)}&select=sap_artnr,bezeichnung,gtin&order=bezeichnung`, { headers: H });
  ARTIKEL = r.ok ? await r.json() : [];
  $("artikelliste").innerHTML = ARTIKEL.map(a => `<option value="${esc(a.bezeichnung)}">${esc(a.sap_artnr)}${a.gtin ? " · " + esc(a.gtin) : ""}</option>`).join("");
}
function marktWaehlen(k) {
  document.querySelectorAll(".marktknopf").forEach(b => b.classList.toggle("aktiv", b === k));
  $("markt").value = k.dataset.markt;
  artikelLaden();
}

// Eingabe = Name (aus der Liste), SAP-Nr./PLU oder EAN -> Artikel. Der Stamm schreibt AE/OE/UE
// ("HAEHNCHENDOENER"), die Eingabe kommt mit Umlauten - beides wird vor dem Vergleich vereinheitlicht.
const norm = s => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");
function artikelFinden(text) {
  const t = String(text || "").trim(); if (!t) return null;
  const nurZiffern = t.replace(/\D/g, "");
  return ARTIKEL.find(a => a.bezeichnung === t)
      || (nurZiffern.length >= 3 && ARTIKEL.find(a => a.sap_artnr === nurZiffern || String(a.gtin || "") === nurZiffern || String(a.gtin || "").endsWith(nurZiffern) && nurZiffern.length >= 8))
      || ARTIKEL.find(a => norm(a.bezeichnung).includes(norm(t))) || null;
}

// ---- Bild aufbereiten: aufrecht (EXIF), Uebersicht 1600 px, 12 Ausschnitte ----
async function bitmap(file) {
  try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (_) {
    return await new Promise((ok, nein) => { const im = new Image(); im.onload = () => ok(im); im.onerror = nein; im.src = URL.createObjectURL(file); });
  }
}
function ausschnitt(bmp, x, y, w, h, max) {
  const f = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * f); c.height = Math.round(h * f);
  c.getContext("2d").drawImage(bmp, x, y, w, h, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", 0.82));
}
async function verkleinern(bmp) { return ausschnitt(bmp, 0, 0, bmp.width, bmp.height, 1600); }
// 12 Ausschnitte (4 Reihen x 3 Spalten). Senkrecht 35 % Ueberlappung: das Foto ist nie buendig (Kastenrand
// oben), so liegt jedes Fach samt Schild in mindestens einem Ausschnitt ganz. Waagerecht reichen 15 %.
async function kacheln(bmp) {
  const W = bmp.width, H = bmp.height, R = 4, S = 3, ux = 0.15, uy = 0.35, aus = [];
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
    const x0 = Math.max(0, (s - ux) * W / S), x1 = Math.min(W, (s + 1 + ux) * W / S);
    const y0 = Math.max(0, (r - uy) * H / R), y1 = Math.min(H, (r + 1 + uy) * H / R);
    aus.push({ reihe: r + 1, spalte: s + 1, blob: await ausschnitt(bmp, x0, y0, x1 - x0, y1 - y0, 1100) });
  }
  return aus;
}

// Gemeinsame Verarbeitung: Quelle ist ein ImageBitmap (Datei) oder ein Canvas (Kameraaufnahme)
async function bildUebernehmen(m, quelle) {
  IN_ARBEIT++; delete bilder[m]; losPruefen();
  status(`Modul ${m}: Bild wird verkleinert und in Fächer geschnitten … (Fächer lesen ist so lange gesperrt)`);
  try {
    const blob = await verkleinern(quelle);
    const teile = await kacheln(quelle);
    bilder[m] = { blob, teile, quelle };   // quelle bleibt fuer die engen Fach-Ausschnitte (Schritt 1b)
    const box = $("m" + m); box.classList.add("hat"); box.querySelector("img").src = URL.createObjectURL(blob);
    status(`Modul ${m}: ${quelle.width}×${quelle.height} px → Übersicht ${Math.round(blob.size / 1024)} KB + 12 Ausschnitte (${Math.round(teile.reduce((a, t) => a + t.blob.size, 0) / 1024)} KB).`);
  } catch (e) { status(`Modul ${m}: Bild konnte nicht verarbeitet werden (${e.message})`); }
  IN_ARBEIT--; losPruefen();
}
document.querySelectorAll(".modul input").forEach(inp => {
  inp.addEventListener("change", async () => {
    const m = inp.dataset.modul, file = inp.files[0]; if (!file) return;
    await bildUebernehmen(m, await bitmap(file));
  });
});

// ---- Kamera direkt in der Seite ----------------------------------------
let KAMERA_STROM = null, KAMERA_MODUL = null;
async function kameraOeffnen(m) {
  KAMERA_MODUL = m; $("kameraTitel").textContent = "Modul " + m + " – " + ({1:"links",2:"Mitte",3:"rechts"})[m];
  $("kameraHinweis").textContent = ""; $("kameraKnopf").disabled = true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status("Dieser Browser bietet keine Kamera – Dateiauswahl."); $("in" + m).click(); return; }
  $("kamera").classList.remove("versteckt");
  try {
    // Rueckkamera, so gross wie das Geraet hergibt (Ausschnitte kommen aus dem Original)
    KAMERA_STROM = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 4000 }, height: { ideal: 3000 } } });
    const v = $("kameraVideo"); v.srcObject = KAMERA_STROM; await v.play();
    const t = KAMERA_STROM.getVideoTracks()[0].getSettings();
    $("kameraHinweis").textContent = `${t.width}×${t.height} px · Modul frontal und so nah, dass es den weißen Rahmen füllt · ruhig halten`;
    rahmenLegen(); window.addEventListener("resize", rahmenLegen);
    $("kameraKnopf").disabled = false;
  } catch (e) {
    kameraSchliessen();
    status("Kamera nicht verfügbar (" + (e.name || e.message) + ") – Dateiauswahl wird geöffnet. Falls nichts passiert: Kamera-Freigabe in den Tablet-Einstellungen prüfen.");
    $("in" + m).click();
  }
}
// Rahmenhilfe (22.09.): Der weisse Rahmen ist das Bild, das ausgewertet wird - die Aufnahme wird darauf
// zugeschnitten. Die 12 Ausschnitte setzen voraus, dass das Modul das Bild fuellt. Beleg 22.09. 10:54 Billigheim
// (Foto von weiter weg, Modul nur ~55 % der Breite): alle Schilder "Unleserlich", 14 von 36 Faechern mit 0 gezaehlt;
// 11:06 (nah, Modul fuellt das Bild): Zaehlung bis auf +-1 richtig. Rahmen = 4 % Rand seitlich, 3 % oben/unten.
const RAHMEN = { x: 0.04, y: 0.03 };
function videoFlaeche() {
  // sichtbare Bildflaeche des Videos (object-fit: contain -> Letterbox), in Seitenpixeln relativ zur Buehne
  const v = $("kameraVideo"); const B = v.clientWidth, H = v.clientHeight;
  if (!v.videoWidth || !B || !H) return null;
  const f = Math.min(B / v.videoWidth, H / v.videoHeight);
  const w = v.videoWidth * f, h = v.videoHeight * f;
  return { x: v.offsetLeft + (B - w) / 2, y: v.offsetTop + (H - h) / 2, w, h };
}
function rahmenLegen() {
  const a = videoFlaeche(); const r = $("rahmen"); if (!a) { r.style.display = "none"; return; }
  r.style.display = "";
  r.style.left = Math.round(a.x + a.w * RAHMEN.x) + "px"; r.style.top = Math.round(a.y + a.h * RAHMEN.y) + "px";
  r.style.width = Math.round(a.w * (1 - 2 * RAHMEN.x)) + "px"; r.style.height = Math.round(a.h * (1 - 2 * RAHMEN.y)) + "px";
}
function kameraSchliessen() {
  if (KAMERA_STROM) { KAMERA_STROM.getTracks().forEach(t => t.stop()); KAMERA_STROM = null; }
  window.removeEventListener("resize", rahmenLegen);
  $("kameraVideo").srcObject = null; $("kamera").classList.add("versteckt");
}
async function kameraAufnehmen() {
  const v = $("kameraVideo"); if (!v.videoWidth) return;
  // nur den Rahmen uebernehmen (gleicher Ausschnitt wie die Hilfslinien)
  const sx = Math.round(v.videoWidth * RAHMEN.x), sy = Math.round(v.videoHeight * RAHMEN.y);
  const sw = v.videoWidth - 2 * sx, sh = v.videoHeight - 2 * sy;
  const c = document.createElement("canvas"); c.width = sw; c.height = sh;
  c.getContext("2d").drawImage(v, sx, sy, sw, sh, 0, 0, sw, sh);
  const m = KAMERA_MODUL; kameraSchliessen();
  await bildUebernehmen(m, c);
}

function stempel() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

// 08.10.2026: Aufruf aus der App (Reiter Meine Baeckerei, Verfahren "Bild (BETA)"): ?markt=<Markt>&einbettung=1
// setzt den Markt fest und blendet Marktwahl, Kopfzeile und "zur App" aus - die Seite laeuft dann im Rahmen der App.
(() => {
  const q = new URLSearchParams(location.search), m = q.get("markt");
  const knopf = m && [...document.querySelectorAll(".marktknopf")].find(b => b.dataset.markt === m);
  if (knopf) { document.querySelectorAll(".marktknopf").forEach(b => b.classList.toggle("aktiv", b === knopf)); $("markt").value = m; }
  if (q.get("einbettung") === "1") {
    document.body.classList.add("eingebettet");
    const l = document.querySelector("label");
    if (l && knopf) l.textContent = "Markt: " + m + " (aus der Bäckerei-Seite)";
  }
})();
artikelLaden();

// ---- Schritt 1: hochladen + lesen ----------------------------------------
$("los").onclick = async () => {
  if (IN_ARBEIT > 0) { status("Bitte warten – ein Bild wird noch verkleinert."); return; }   // 08.10.: nie mit halbem Satz starten
  $("los").disabled = true; $("ergebnis").innerHTML = ""; $("schritt2").classList.add("versteckt");
  const markt = $("markt").value, t0 = Date.now();
  const module = Object.keys(bilder).sort();
  try {
    const liste = [], kachelListe = [], st = stempel();
    const hoch = async (pfad, blob) => {
      const r = await fetch(`${SB_URL}/storage/v1/object/backshop/${pfad}`, { method: "PUT", headers: { ...H, "Content-Type": "image/jpeg", "x-upsert": "true" }, body: blob });
      if (!r.ok) throw new Error(`Upload ${pfad}: ${r.status} ${(await r.text()).slice(0, 120)}`);
    };
    // Alle Uploads parallel (08.10.; vorher Modul fuer Modul nacheinander): je Modul Uebersicht + 12 Ausschnitte
    const uploads = [];
    for (const m of module) {
      const basis = `${markt}/${st}_m${m}`;
      uploads.push({ pfad: `${basis}.jpg`, blob: bilder[m].blob });
      liste.push({ modul: Number(m), pfad: `${basis}.jpg` });
      for (const t of bilder[m].teile) {
        uploads.push({ pfad: `${basis}_r${t.reihe}s${t.spalte}.jpg`, blob: t.blob });
        kachelListe.push({ modul: Number(m), reihe: t.reihe, spalte: t.spalte, pfad: `${basis}_r${t.reihe}s${t.spalte}.jpg` });
      }
    }
    let hochFertig = 0;
    fortschritt(0, `Bilder werden hochgeladen (0 von ${uploads.length})`);
    await parallel(uploads, 6, async (u) => { await hoch(u.pfad, u.blob); hochFertig++; fortschritt(20 * hochFertig / uploads.length, `Bilder werden hochgeladen (${hochFertig} von ${uploads.length})`); });
    status(`${uploads.length} Bilder hochgeladen in ${Math.round((Date.now() - t0) / 1000)} s.`);
    fortschritt(20, `Schilder werden gelesen (${module.length} Modul${module.length > 1 ? "e" : ""} parallel)`, 55, 35);
    const r = await fetch(`${SB_URL}/functions/v1/backempfehlung`, { method: "POST", headers: { ...FN_H, "Content-Type": "application/json" },
      body: JSON.stringify({ markt, bilder: liste, kacheln: kachelListe, von: VON, nur_lesen: true }) });
    const j = await r.json();
    if (!r.ok || j.fehler) throw new Error(j.fehler || ("Funktion " + r.status));
    LESUNG = j;
    // Schritt 1b (22.09.): jedes Fach einzeln zaehlen. Die Funktion liefert je Fach eine Box (Bruchteile des
    // Originals, aus den Schildpositionen); die Seite schneidet den engen Ausschnitt, laedt ihn hoch und laesst
    // ihn mit einer einzigen Frage zaehlen. Beleg 22.09.: 36 Kacheln in einem Aufruf -> Baguettes 3 statt 6;
    // ein Fach je Aufruf -> 8-9 von 10 auf +-1. Faellt 1b aus, bleibt die Zaehlung aus Schritt 1.
    // 08.10.: Schneiden + Hochladen der Ausschnitte parallel (vorher Schleife nacheinander).
    let hinweis1b = "";
    try {
      // 01.12.2026: Faecher mit Fremdware werden nicht ausgeschnitten und nicht gezaehlt (spart den Modellaufruf)
      const fremdFaecher = new Set((j.zaehlung || []).filter(f => f.fremd).map(f => `${f.modul}/${f.reihe}/${f.spalte}`));
      const boxen = (Array.isArray(j.faecher_boxen) ? j.faecher_boxen : []).filter(b => bilder[b.modul] && bilder[b.modul].quelle && !fremdFaecher.has(`${b.modul}/${b.reihe}/${b.spalte}`));
      if (boxen.length) {
        let ausFertig = 0;
        fortschritt(55, `Fächer werden ausgeschnitten (0 von ${boxen.length})`);
        const fachListe = await parallel(boxen, 6, async (b) => {
          const q = bilder[b.modul].quelle;
          const W = q.width, Hq = q.height;
          const x = Math.round(b.x0 * W), y = Math.round(b.y0 * Hq), w = Math.max(50, Math.round((b.x1 - b.x0) * W)), h = Math.max(50, Math.round((b.y1 - b.y0) * Hq));
          const blob = await ausschnitt(q, x, y, w, h, 900);
          const pfad = `${markt}/${st}_m${b.modul}_f${b.reihe}${b.spalte}.jpg`;
          await hoch(pfad, blob);
          ausFertig++; fortschritt(55 + 10 * ausFertig / boxen.length, `Fächer werden ausgeschnitten und hochgeladen (${ausFertig} von ${boxen.length})`);
          return { modul: b.modul, reihe: b.reihe, spalte: b.spalte, pfad };
        });
        fortschritt(65, `Stückzahlen werden gezählt (${fachListe.length} Fächer, 12 parallel)`, 97, 30);
        const r2 = await fetch(`${SB_URL}/functions/v1/backempfehlung`, { method: "POST", headers: { ...FN_H, "Content-Type": "application/json" },
          body: JSON.stringify({ markt, zaehlen_fuer: j.id, faecher: fachListe }) });
        const j2 = await r2.json();
        if (!r2.ok || j2.fehler) throw new Error(j2.fehler || ("Funktion " + r2.status));
        if (Array.isArray(j2.zaehlung)) j.zaehlung = j2.zaehlung;
        j.tokens_ein += j2.tokens_ein || 0; j.tokens_aus += j2.tokens_aus || 0;
        hinweis1b = ` · ${j2.einzeln_gezaehlt}/${fachListe.length} Fächer einzeln gezählt (Boxen: ${boxen[0].quelle})` + (j2.zaehl_fehler ? `, ${j2.zaehl_fehler} ohne Ergebnis` : "") + (j2.mit_referenz ? `, ${j2.mit_referenz} mit Referenzbild aus Lesung #${j2.referenz_lauf}` : ", ohne Referenzbild");
      }
    } catch (e) { hinweis1b = ` · Einzelzählung ausgefallen (${e.message}) – Zählung aus Schritt 1`; }
    fortschrittAus(`Fertig in ${Math.round((Date.now() - t0) / 1000)} s`);
    FAECHER = (j.zaehlung || []).map(f => ({ ...f, hand: false })).sort((a, b) => a.modul - b.modul || a.reihe - b.reihe || a.spalte - b.spalte);
    rasterZeigen();
    $("schritt2").classList.remove("versteckt");
    $("schritt2").scrollIntoView({ behavior: "smooth" });
    const n = FAECHER.filter(f => ampel(f) === "gruen").length;
    const abw = (j.belegung_abweichung || []).length, ausBel = FAECHER.filter(f => f.aus_belegung).length;
    status(`Gelesen in ${Math.round((Date.now() - t0) / 1000)} s · ${j.modell} · ${j.tokens_ein}+${j.tokens_aus} Token · ${n}/${FAECHER.length} Fächer sicher · Lesung #${j.id}${hinweis1b}${abw ? ` · ${abw} Fächer anders als gespeichert (Schild gilt)` : ""}${ausBel ? ` · ${ausBel} Fächer aus Belegung (Schild nicht lesbar, bitte prüfen)` : ""}`);
  } catch (e) {
    fortschrittAus(); status(""); $("ergebnis").innerHTML = `<div class="box fehler">${esc(e.message)}</div>`;
  }
  losPruefen();
};

// ---- Schritt 2: Ampel und Bestaetigen --------------------------------------
// gruen: von Hand bestaetigt, in backshop_fach bestaetigt, oder Uebersicht und Ausschnitt nennen denselben Artikel
// gelb:  Artikel nur aus einer Quelle  ·  rot: kein Artikel
// 01.12.2026: Fach mit Fremdware (f.fremd) ist irrelevant - gilt als erledigt, wird nicht gezaehlt und nicht empfohlen
function ampelEinzel(f) {
  if (f.fremd) return "gruen";
  if (f.hand || f.lesung === "bestaetigt" || f.lesung === "sicher") return f.sap_artnr ? "gruen" : "rot";
  return f.sap_artnr ? "gelb" : "rot";
}
// Fach mit zwei Artikeln (zweit): die schlechtere Haelfte bestimmt die Farbe
function ampel(f) {
  const a = ampelEinzel(f);
  if (!f.zweit || f.fremd) return a;
  const b = ampelEinzel(f.zweit);
  const rang = { rot: 0, gelb: 1, gruen: 2 };
  return rang[a] <= rang[b] ? a : b;
}
function rasterZeigen() {
  const nachModul = {};
  for (const f of FAECHER) (nachModul[f.modul] ??= []).push(f);
  let h = "";
  for (const m of Object.keys(nachModul).sort()) {
    h += `<div class="abst8"><b>Modul ${m}</b> <span class="klein">(Reihe 1 oben)</span><div class="grid">`;
    for (const f of nachModul[m]) {
      const a = ampel(f), i = FAECHER.indexOf(f);
      const mark = a === "gruen" ? "✓" : a === "gelb" ? "?" : "!";
      if (f.fremd) { h += `<div class="fach fremd ${AKTIV === i ? "aktiv" : ""}" data-akt="bearbeiten" data-i="${i}"><span class="mark">–</span><div class="n">–</div>Fremdware<div class="klein">nicht relevant</div></div>`; continue; }
      const alt = f.hand ? "" : (f.belegung_alt ? `<div class="alt">war: ${kurz(f.belegung_alt)}</div>` : f.aus_belegung ? `<div class="alt">aus Belegung – prüfen</div>` : "") + (f.hinweis && ampel(f) !== "gruen" ? `<div class="alt">${esc(f.hinweis)}</div>` : "");
      if (f.zweit) {
        // halb/halb: links der erste, rechts der zweite Artikel desselben Fachs
        const z = f.zweit;
        h += `<div class="fach doppelt ${a} ${AKTIV === i ? "aktiv" : ""}" data-akt="bearbeiten" data-i="${i}"><span class="mark">${mark}</span>
          <div class="haelfte"><div class="n">${f.anzahl}</div>${kurz(f.bezeichnung || f.schild_text || "Artikel?")}<div class="klein">${f.preis != null ? f.preis.toFixed(2) + " €" : ""}</div></div>
          <div class="haelfte"><div class="n">${z.anzahl}</div>${kurz(z.bezeichnung || z.schild_text || "Artikel?")}<div class="klein">${z.preis != null ? Number(z.preis).toFixed(2) + " €" : ""}</div></div></div>`;
      } else {
        h += `<div class="fach ${a} ${AKTIV === i ? "aktiv" : ""}" data-akt="bearbeiten" data-i="${i}"><span class="mark">${mark}</span><div class="n">${f.anzahl}</div>${kurz(f.bezeichnung || f.schild_text || "Artikel?")}<div class="klein">${f.preis != null ? f.preis.toFixed(2) + " €" : ""}</div>${alt}</div>`;
      }
    }
    h += `</div></div>`;
  }
  $("raster").innerHTML = h;
  const offen = FAECHER.filter(f => ampel(f) !== "gruen").length;
  $("auswerten").textContent = offen ? `Auswertung (${offen} ${offen === 1 ? "Fach" : "Fächer"} noch nicht bestätigt)` : "Auswertung";
}
function bearbeiten(i) {
  AKTIV = i; const f = FAECHER[i];
  const ed = $("editor");
  ed.classList.remove("versteckt");
  ed.innerHTML = `<b>Modul ${f.modul}, Reihe ${f.reihe}, Spalte ${f.spalte}</b> <span class="klein">gelesen: ${esc(f.schild_text) || "–"} · ${f.preis != null ? f.preis.toFixed(2) + " €" : "–"}${f.schild_c ? ` · Ausschnitt: ${esc(f.schild_c)}${f.preis_c != null ? " " + Number(f.preis_c).toFixed(2) + " €" : ""}` : ""}${f.hinweis ? ` · ${esc(f.hinweis)}` : ""}</span>
    <div class="zeile"><div><label>Artikel (Name, PLU oder EAN)</label><input type="text" id="ed_art" list="artikelliste" value="${esc(f.fremd ? "" : (f.bezeichnung || f.schild_text || ""))}"></div>
    <div><label>Stück</label><input type="number" id="ed_n" min="0" step="1" value="${f.anzahl}"></div></div>
    ${f.zweit ? `<div class="zeile"><div><label>2. Artikel im selben Fach</label><input type="text" id="ed_art2" list="artikelliste" value="${esc(f.zweit.bezeichnung || f.zweit.schild_text || "")}"></div>
    <div><label>Stück</label><input type="number" id="ed_n2" min="0" step="1" value="${f.zweit.anzahl}"></div></div>
    <div class="klein">Gelesen: ${esc(f.zweit.schild_text) || "–"} · ${f.zweit.preis != null ? Number(f.zweit.preis).toFixed(2) + " €" : "–"} · <a href="#" data-akt="zweitEntfernen">zweiten Artikel entfernen</a></div>` : `<div class="klein"><a href="#" data-akt="zweitAnlegen">+ zweiter Artikel im selben Fach</a></div>`}
    <div class="knoepfe"><button type="button" data-akt="uebernehmen">Übernehmen</button><button type="button" class="zweit" data-akt="leer">Fach leer</button><button type="button" class="zweit" data-akt="fremdSetzen">Fremdware (nicht relevant)</button><button type="button" class="zweit" data-akt="editorZu">Abbrechen</button></div>
    <div class="klein abst6" id="ed_hinweis">${f.fremd ? `Dieses Fach ist als Fremdware markiert: Es wird nicht gezählt und nicht empfohlen. Liegt hier wieder eigene Ware, Artikel wählen und „Übernehmen“ – oder <a href="#" data-akt="fremdAufheben">Markierung aufheben</a>.` : ""}</div>`;
  rasterZeigen();
  ed.scrollIntoView({ behavior: "smooth", block: "nearest" });
  $("ed_art").focus();
}
function editorZu() { AKTIV = null; $("editor").classList.add("versteckt"); rasterZeigen(); }
function uebernehmen(leer) {
  const f = FAECHER[AKTIV];
  const a = artikelFinden($("ed_art").value);
  if (!a) { $("ed_art").style.borderColor = "#b3261e"; $("ed_hinweis").textContent = "Artikel nicht in der Liste dieses Markts – Name aus der Liste wählen oder PLU/EAN eingeben."; return; }
  let a2 = null;
  if (f.zweit) {
    a2 = artikelFinden($("ed_art2").value);
    if (!a2) { $("ed_art2").style.borderColor = "#b3261e"; $("ed_hinweis").textContent = "2. Artikel nicht in der Liste dieses Markts – Name aus der Liste wählen oder PLU/EAN eingeben."; return; }
  }
  f.fremd = false; if (f.lesung === "fremd") f.lesung = "unsicher";
  f.sap_artnr = a.sap_artnr; f.bezeichnung = a.bezeichnung;
  f.anzahl = leer === 0 ? 0 : Math.max(0, Math.round(Number($("ed_n").value) || 0));
  f.hand = true;
  if (f.zweit) { f.zweit.sap_artnr = a2.sap_artnr; f.zweit.bezeichnung = a2.bezeichnung; f.zweit.anzahl = leer === 0 ? 0 : Math.max(0, Math.round(Number($("ed_n2").value) || 0)); f.zweit.hand = true; }
  editorZu();
}
// 01.12.2026 (Benedikt): Fach als Fremdware bezeichnen - irrelevant fuer Zaehlung und Empfehlung; wird mit der Auswertung gespeichert
function fremdSetzen() { const f = FAECHER[AKTIV]; f.fremd = true; f.sap_artnr = null; f.bezeichnung = "Fremdware"; f.anzahl = 0; f.zweit = null; f.hand = true; f.belegung_alt = null; f.aus_belegung = false; f.hinweis = null; editorZu(); }
function fremdAufheben() { const f = FAECHER[AKTIV]; f.fremd = false; f.bezeichnung = null; f.hand = false; f.lesung = "unbekannt"; bearbeiten(AKTIV); }
// 03.12.2026 (Meldung aus dem Markt): "+ zweiter Artikel" / "zweiten Artikel entfernen" bauten den Editor aus den alten Werten neu auf -
// schon eingetippter Artikel und Stueckzahl des ersten Artikels gingen verloren. Jetzt werden die Eingaben mitgenommen.
function eingabenHolen() { const w = (id) => { const e = $(id); return e ? e.value : null; }; return { art: w("ed_art"), n: w("ed_n"), art2: w("ed_art2"), n2: w("ed_n2") }; }
function eingabenSetzen(v, mitZweit) { const s = (id, x) => { const e = $(id); if (e && x != null) e.value = x; }; s("ed_art", v.art); s("ed_n", v.n); if (mitZweit) { s("ed_art2", v.art2); s("ed_n2", v.n2); } }
function zweitAnlegen() { const v = eingabenHolen(); const f = FAECHER[AKTIV]; f.zweit = { sap_artnr: null, bezeichnung: null, schild_text: null, preis: null, anzahl: 0 }; bearbeiten(AKTIV); eingabenSetzen(v, false); $("ed_art2").focus(); }
function zweitEntfernen() { const v = eingabenHolen(); const f = FAECHER[AKTIV]; f.zweit = null; bearbeiten(AKTIV); eingabenSetzen(v, false); }

// ---- Backprogramm je Artikel (Vorgabe Benedikt 22.09.: "Backempfehlung auch mit Backprogramm") ----
// Kopie aus markt-todo.html (ORDERSATZ_SECTIONS + ARTIKEL_PATTERN_RULES, Stand v2026.09.19-04). Aenderungen dort
// bitte hier nachziehen - bis die Kachel in der App die Regeln der App direkt nutzt.
// 7 EDEKA-Backprogramme laut Auflagenplan
const ORDERSATZ_SECTIONS = [
  {key: "broetchen",        title: "🟡 Brötchen (Gelb)",          cls: "bs-color-yellow"},
  {key: "croissants",       title: "🔵 Croissant (Blau)",         cls: "bs-color-blue"},
  {key: "brot",             title: "🟠 Brot (Orange)",            cls: "bs-color-orange"},
  {key: "baguette",         title: "🩷 Baguette (Rosa)",          cls: "bs-color-pink"},
  {key: "lauge_hellgruen",  title: "🟢 Lauge (Hellgrün)",         cls: "bs-color-green"},
  {key: "lauge_dunkelgruen",title: "💚 Lauge (Dunkelgrün)",       cls: "bs-color-darkgreen"},
  {key: "auftau",           title: "🧊 Auftauartikel (Weiß)",     cls: "bs-color-none"}
];
// Automatische Kategorisierung anhand des Artikelnamens (EDEKA-Auflagenplan)
// Patterns werden in dieser Reihenfolge geprueft, erstes Match gewinnt
const ARTIKEL_PATTERN_RULES = [
  {pattern: /BUTTER.?APFEL/i, key: "auftau"},
  {pattern: /PUDDING.?BREZ/i, key: "auftau"},
  {pattern: /BERLINER.?BREZ/i, key: "auftau"},
  {pattern: /BAGUETTE|BAGUET\b|BAGUE\.|CIABATTA|PEPERO|MINI.?KRUSTE/i, key: "baguette"},   // BAGUE\. ergaenzt 22.09. ("G&G WEIZENBAGUE.250G" fiel sonst auf Auftau) - in der App noch nicht
  {pattern: /PIZ\.?DONU|PIZZA.?DONU|FLAMMK.?DONU|FLAMMKUCHEN.?DONU/i, key: "croissants"},
  {pattern: /FLAMMKUCHEN/i, key: "croissants"},
  {pattern: /BERLINER|BERLIN\.|DONUT|FRUCHT.?STR|NUSS.?SCHNECK|ROSIN.?SCHNECK|SPRITZRING|QUARKBAELL|MUFFIN|VANILLE.?KIPFERL/i, key: "auftau"},
  {pattern: /LAU(GE|GEN)?\.?\s?CRO|LAU\.CRO/i, key: "croissants"},
  {pattern: /LAUGEN.?BROETCH|LAUGEN.?BROET|LAUGENZOPF|LAUGEN.?ZOPF/i, key: "lauge_dunkelgruen"},
  {pattern: /LAUGEN|LAUGE|BREZEL|BREZ\b/i, key: "lauge_hellgruen"},
  {pattern: /CROISSANT|CROI(\.|\b)/i, key: "croissants"},
  {pattern: /QUARKT|APFELTASCH|APFEL.?DREIE|VANILLE.?STANGE|KIRSCH.?KISSEN|FRANZ.?BROETCH|FRANZBROETCH|STICH\b/i, key: "croissants"},
  {pattern: /SCHOKOBR|SCHOK.?BROET|P\.\s?CHOC|NOUG|MOHNHOERN|BRIOC|MARZIPAN|BUTTER.?PLUNDER/i, key: "croissants"},
  {pattern: /KAESE.?SCH|SCH.?KAESE|SCHINK.?KAESE|KAESE.?MOZ|MOZZAR|KAESE.?FAECH|KAES.?CRO/i, key: "croissants"},
  {pattern: /PIZZA|GEFLUEGEL|WUERST|HAEHN|DOENER|KEBAB|BOEREK|FOODPLY|FRUSTE/i, key: "croissants"},
  {pattern: /SP[\.\-]?KAESE|SPINAT|SPI[\.\-]?FET|FET\.?\s?KAES|FRUEHSTUECK/i, key: "croissants"},
  {pattern: /\bFAECH\b|\bTASCHE\b/i, key: "croissants"},
  {pattern: /OFENBUERLI|OFEN.?BUERLI/i, key: "brot"},
  {pattern: /WELTMEISTERBROT|WELTMEISTER.?BROT/i, key: "brot"},
  {pattern: /KARTOFFELBROT|HAUSBROT|GOLDKRUSTE|WEIZEN.?KRUSTE|ROGGEN.?KRUSTE|DINKEL.?BROT|VITALBROT|ZWIEBELBROT|ROGGENZWILL|MEHRKORNBROT|CHIABROT|NETZBROT|PARTYKRAN|WEISSBROT|RUSTI.?BROT|BAUERN|LANDBROT|VOLLK|KUERBIS.?KERN.?BROT|WALNUSSBROT|WEIZ\.BROT|WEIZENBROT(?!ETCH)/i, key: "brot"},
  {pattern: /DINKEL.?VOL|DINKELVOL|VK[\.\-]?BROT|VOLLKORN.?BROT|VK.?KRUSTE/i, key: "brot"},
  {pattern: /BROT(?!ETCH|ETCHEN|CHEN|EN).{0,5}\d.*KG/i, key: "brot"},
  {pattern: /\.ROG\.?BR\.|\.ME\.?BROE|\.ME\.?BR\./i, key: "broetchen"},
  {pattern: /DINKELRUS|DINKEL.?RUS/i, key: "broetchen"},
  {pattern: /MEHRKORNKRUEST|MEHRKORN.?KRUEST|MEHRKORN.?KRUSTI/i, key: "broetchen"},
  {pattern: /BROETCHEN|BROETCH|BROET\.|BRÖTCHEN|SEMMEL|MUSCHEL|KAISER|DINKEL.?KRUSTI|KRUSTI(?!.*BROT)|WELTMEISTER(?!BROT)|SONN.?KERN|KUERBIS.?KERN(?!.?BROT)|WALNUSSBROET|HI\.PROT|SENNER|POTATO|STEINOFENBROE|FLADEN.?BR|TOSC|SIMITRING|SEELE|MINIBROET|BAGEL/i, key: "broetchen"}
];
function artikelToBackprogramm(name){
  if(!name) return null;
  const upper = String(name).toUpperCase();
  for(const rule of ARTIKEL_PATTERN_RULES){ if(rule.pattern.test(upper)) return rule.key; }
  return null; // unbekannt -> Auftau
}

// ---- Schritt 3: Empfehlung aus bestaetigten Faechern; alles Bestaetigte wird gelernt ----
$("auswerten").onclick = async () => {
  $("auswerten").disabled = true; $("status2").textContent = "Empfehlung wird berechnet …"; $("ergebnis").innerHTML = "";
  try {
    const zaehlung = [];
    for (const f of FAECHER) {
      zaehlung.push({ modul: f.modul, reihe: f.reihe, spalte: f.spalte, sap_artnr: f.fremd ? null : f.sap_artnr, bezeichnung: f.bezeichnung,
        schild_text: f.schild_text, preis: f.preis, anzahl: f.fremd ? 0 : f.anzahl, bestaetigt: ampelEinzel(f) === "gruen", fremd: !!f.fremd });
      if (f.fremd) continue;
      // zweiter Artikel im selben Fach: zaehlt im Bestand mit (teil 2), wird nicht als Belegung gelernt
      if (f.zweit && f.zweit.sap_artnr) zaehlung.push({ teil: 2, modul: f.modul, reihe: f.reihe, spalte: f.spalte, sap_artnr: f.zweit.sap_artnr, bezeichnung: f.zweit.bezeichnung,
        schild_text: f.zweit.schild_text, preis: f.zweit.preis, anzahl: f.zweit.anzahl, bestaetigt: ampelEinzel(f.zweit) === "gruen" });
    }
    const r = await fetch(`${SB_URL}/functions/v1/backempfehlung`, { method: "POST", headers: { ...FN_H, "Content-Type": "application/json" },
      body: JSON.stringify({ markt: $("markt").value, empfehlung_fuer: LESUNG.id, zaehlung, von: VON, horizont: $("horizont").value }) });
    const j = await r.json();
    if (!r.ok || j.fehler) throw new Error(j.fehler || ("Funktion " + r.status));
    zeigen(j);
    const ohne = FAECHER.filter(f => !f.sap_artnr).length;
    $("status2").textContent = `Belegung gelernt: ${j.gelernt} Fächer${j.lern_fehler ? " (Fehler: " + j.lern_fehler + ")" : ""}${ohne ? ` · ${ohne} Fach ohne Artikel nicht gezählt` : ""}`;
    $("ergebnis").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    $("status2").textContent = ""; $("ergebnis").innerHTML = `<div class="box fehler">${esc(e.message)}</div>`;
  }
  $("auswerten").disabled = false;
};

function zeigen(j) {
  const z = j.zeit || {}, hz = j.horizont || {};
  // 03.12.2026: Fenster je Backzeit (Funktion v33, horizont.art "backzeit")
  const bisText = hz.art === "backzeit" ? (hz.letzte_backzeit_vorbei ? `nach der letzten Backzeit – sofort backen, fertig ${hz.ab} Uhr, reicht bis ${hz.bis} Uhr` : `für das Backen um ${hz.backzeit} Uhr – fertig ${hz.ab} Uhr, muss bis ${hz.bis} Uhr reichen`)
    : hz.art === "4h" ? `bis ${hz.bis} Uhr (nächste 4 Stunden)` : `bis Ladenschluss ${hz.schluss ?? ""} Uhr`;
  let h = `<div class="box"><h2><span class="nr">3</span>Empfehlung <span class="klein">${esc(bisText)}</span></h2><span class="klein">${esc(z.wochentag)} ${z.stunde} Uhr · Restabsatz = Mittel der letzten ${j.wochen_basis} ${esc(z.wochentag)}e von jetzt ${hz.art === "backzeit" ? `bis ${hz.bis} Uhr; der Bestand im Fach deckt bis ${hz.ab} Uhr` : esc(bisText)}${hz.art === "schluss" && $("horizont").value === "4h" ? " — 4-Stunden-Auswahl nicht möglich, weniger als 6 Stunden bis Ladenschluss" : ""}</span>
  <div class="klein">Gruppiert nach Backprogramm (Zuordnung nach Artikelname wie in der Backempfehlung).</div>`;
  // 09.12.2026: Backliste zuerst (Benedikt 09.12. 20:51 nach der Auswertung: nachmittags wird zu wenig gebacken, abends viele Faecher leer).
  // Nur Artikel mit Nachbacken, groesste Menge oben; der Knopf hakt den Lauf ab (backshop_foto.abgehakt_am), damit messbar wird, ob gebacken wurde.
  const backen = (j.empfehlung || []).filter(e => e.nachbacken > 0).sort((a, b) => b.nachbacken - a.nachbacken);
  const abend = hz.art === "backzeit" && (hz.letzte_backzeit_vorbei || hz.bis === hz.schluss);
  if (backen.length) {
    h += `<div class="backliste"><b>${abend ? "Abendliste – reicht bis Ladenschluss" : "Jetzt backen"}: ${backen.length} Artikel, ${backen.reduce((a, e) => a + e.nachbacken, 0)} Stück</b>
    <table><tr><th>Artikel</th><th class="z">Backen</th><th class="z">Im Fach</th></tr>`;
    for (const e of backen) h += `<tr><td>${kurz(e.bezeichnung)}</td><td class="z nachbacken">${e.nachbacken}</td><td class="z">${e.ist}</td></tr>`;
    h += `</table><button id="gebacken" type="button">Gebacken – Liste erledigt</button> <span id="status3" class="klein"></span></div>`;
  } else h += `<div class="backliste"><b>Nichts nachzubacken.</b></div>`;
  // Nach Backprogramm gruppieren, Reihenfolge wie ORDERSATZ_SECTIONS; innerhalb: Nachbacken zuerst
  const gruppen = new Map();
  for (const e of j.empfehlung || []) { const k = artikelToBackprogramm(e.bezeichnung) || "auftau"; if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(e); }
  for (const sec of ORDERSATZ_SECTIONS) {
    const liste = gruppen.get(sec.key); if (!liste) continue;
    const nb = liste.reduce((a, e) => a + (e.nachbacken || 0), 0);
    h += `<div class="bs-color-header ${sec.cls}">${sec.title}${nb ? ` · ${nb} Stk. nachbacken` : ""}</div>
    <table><tr><th>Artikel</th><th class="z">Im Fach</th><th class="z">Rest erwartet</th><th class="z">Nachbacken</th><th></th></tr>`;
    for (const e of liste) {
      h += `<tr><td>${kurz(e.bezeichnung)}</td><td class="z">${e.ist}</td><td class="z">${e.rest_erwartet}</td><td class="z">${e.nachbacken || ""}</td><td class="${e.hinweis === "nachbacken" ? "nachbacken" : e.hinweis === "zu viel" ? "zuviel" : "reicht"}">${esc(e.hinweis)}</td></tr>`;
    }
    h += `</table>`;
  }
  if ((LESUNG?.belegung_abweichung || []).length) {
    h += `<div class="abst8"><b>Belegung weicht ab</b> <span class="klein">(gespeichert vs. gelesen – seit 08.10. gilt das Schild; mit dieser Auswertung ist die neue Belegung gelernt)</span><table>`;
    for (const a of LESUNG.belegung_abweichung) h += `<tr><td>Modul ${a.modul}, ${a.reihe}/${a.spalte}</td><td>gespeichert: ${kurz(a.gespeichert)}<br>gelesen: ${kurz(a.gelesen)}</td></tr>`;
    h += `</table></div>`;
  }
  h += `<details><summary>Rohdaten</summary><pre class="klein roh">${esc(JSON.stringify({ lesung: LESUNG, empfehlung: j }, null, 1))}</pre></details></div>`;
  $("ergebnis").innerHTML = h;
  // 09.12.2026: Lauf abhaken (Funktion backshop_foto_abhaken in der Datenbank)
  const kn = $("gebacken");
  if (kn) kn.onclick = async () => {
    kn.disabled = true; $("status3").textContent = "wird gespeichert …";
    try {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/backshop_foto_abhaken`, { method: "POST", headers: { ...H, "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: LESUNG.id, p_von: VON }) });
      const a = await r.json();
      if (!r.ok || !a.ok) throw new Error(a.message || a.grund || ("Fehler " + r.status));
      $("status3").textContent = "Erledigt gespeichert.";
    } catch (e) { kn.disabled = false; $("status3").textContent = "Nicht gespeichert: " + e.message; }
  };
}

// LEITSTAND: Klicks (vorher onclick="..." im HTML). Reihenfolge und Wirkung wie im Original.
document.addEventListener("click", ev => {
  const k = ev.target.closest("[data-akt]");
  if (!k) return;
  switch (k.dataset.akt) {
    case "markt": marktWaehlen(k); break;
    case "kamera": if (ev.target.closest("input")) return; kameraOeffnen(Number(k.dataset.modul)); break;   // Dateifeld selbst öffnet nicht die Kamera
    case "kameraSchliessen": kameraSchliessen(); break;
    case "kameraAufnehmen": kameraAufnehmen(); break;
    case "bearbeiten": bearbeiten(Number(k.dataset.i)); break;
    case "uebernehmen": uebernehmen(); break;
    case "leer": uebernehmen(0); break;
    case "fremdSetzen": fremdSetzen(); break;
    case "editorZu": editorZu(); break;
    case "zweitAnlegen": ev.preventDefault(); zweitAnlegen(); break;
    case "zweitEntfernen": ev.preventDefault(); zweitEntfernen(); break;
    case "fremdAufheben": ev.preventDefault(); fremdAufheben(); break;
  }
});
