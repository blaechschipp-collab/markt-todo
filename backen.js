/* Leitstand – Backen mit der Backshop-Kamera (22.12.2026). Nimmt den letzten Lauf der Kamera (backshop_foto, von = Kamera), fragt nur nach,
   was unsicher ist, und rechnet mit der Edge Function backempfehlung-kamera (v35, Angabe "bis"; meinMarkt behaelt backempfehlung v34, Benedikt 23.12.2026). Knopf "Jetzt neu zählen": db/78_backshop_kamera.sql.
   Keine Inline-Skripte und keine Inline-Styles (Content-Security-Policy des Leitstands). */
import * as cfg from "./config.js";
// Backprogramme: Kopie wie in baeckerei_bild.js. Änderungen dort bitte hier nachziehen.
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

const SB_URL = cfg.SUPABASE_URL;
const SB_KEY = cfg.SUPABASE_ANON_JWT || cfg.SUPABASE_KEY;                  // offene Seite wie baeckerei_bild.js: die Funktion nimmt nur die JWT-Form an
const VON = "Leitstand Kamera";
const H = { "Authorization": "Bearer " + SB_KEY, "apikey": SB_KEY };
const SCHLUSS = { "Billigheim-Ingenheim": 21, "Steinfeld": 20 };       // wie LADENSCHLUSS in backempfehlung
const FRISCH = 45, ALT = 240;                                          // Minuten: so alt darf der Kamerastand ohne bzw. mit Nachfrage sein
const REGAL = { 1: "links", 2: "Mitte", 3: "rechts" };
const m = document.getElementById("m");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kurz = s => esc(String(s ?? "").replace(/^G&G /, ""));
const ort = f => `Regal ${f.modul} (${REGAL[f.modul]}), Reihe ${f.reihe} von oben, Fach ${f.spalte}`;
const st = {};                                                         // markt, bis, lauf, faecher, artikel
let LAUF_NR = 0;                                                       // macht laufende Abfragen einer verlassenen Ansicht ungueltig

// ---- Netz ------------------------------------------------------------------
async function ruf(pfad, inhalt) {
  let r;
  try {
    r = await fetch(SB_URL + pfad, inhalt === undefined ? { headers: H } : { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify(inhalt) });
  } catch (_) { throw new Error("Keine Verbindung. Bitte WLAN prüfen und noch einmal versuchen."); }
  const j = await r.json().catch(() => null);
  if (!r.ok || (j && j.fehler && pfad.startsWith("/functions"))) throw new Error(j?.fehler && typeof j.fehler === "string" ? j.fehler : j?.message || "Fehler " + r.status);
  return j;
}
const rpc = (name, p) => ruf("/rest/v1/rpc/" + name, p);
const bildUrls = new Map();
async function bildLaden(img, pfad) {
  if (!pfad) { img.hidden = true; return; }
  try {
    if (!bildUrls.has(pfad)) {
      const r = await fetch(`${SB_URL}/storage/v1/object/authenticated/backshop/${pfad.split("/").map(encodeURIComponent).join("/")}`, { headers: H });
      if (!r.ok) throw 0;
      bildUrls.set(pfad, URL.createObjectURL(await r.blob()));
    }
    img.src = bildUrls.get(pfad);
  } catch (_) { img.hidden = true; }
}

// ---- Zeit und Kamerastand ------------------------------------------------------
const jetzt = () => new Date();
const uhr = d => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const kennungZeit = k => { const t = /(\d{4})-(\d\d)-(\d\d)_(\d\d)(\d\d)/.exec(k || ""); return t ? new Date(+t[1], t[2] - 1, +t[3], +t[4], +t[5]) : null; };
const uebersicht = l => (l.bilder || []).filter(b => b.pfad && b.reihe == null);
async function standHolen() {
  const mk = encodeURIComponent(st.markt), tag = new Date(jetzt()); tag.setHours(0, 0, 0, 0);
  const [l] = await ruf(`/rest/v1/backshop_foto?markt=eq.${mk}&von=eq.Kamera&aufgenommen_am=gte.${tag.toISOString()}&order=id.desc&limit=1&select=id,aufgenommen_am,abgehakt_am,bilder,zaehlung,empfehlung`);
  if (!l) return null;
  const zeit = kennungZeit(uebersicht(l)[0]?.pfad) || new Date(l.aufgenommen_am);
  // Schritt 1b haengt die Fach-Ausschnitte an; bleibt er aus, gilt nach zwei Minuten die Zaehlung aus Schritt 1
  const fertig = l.bilder.some(b => b.fach) || jetzt() - new Date(l.aufgenommen_am) > 120000;
  const spaeter = await ruf(`/rest/v1/backshop_foto?markt=eq.${mk}&abgehakt_am=gte.${zeit.toISOString()}&order=abgehakt_am.desc&limit=1&select=abgehakt_am`);
  return { ...l, zeit, fertig, alter: (jetzt() - zeit) / 60000, gebacken: spaeter[0] ? new Date(spaeter[0].abgehakt_am) : null };
}

// ---- 1 Markt, 2 Backen bis -------------------------------------------------------
function zeigen(h, titel) { LAUF_NR++; m.innerHTML = h; document.getElementById("titel").textContent = titel || (st.markt || "Leitstand · Bäckerei"); document.getElementById("neu").hidden = !st.markt; m.querySelectorAll("[data-w]").forEach(i => { i.style.width = i.dataset.w + "%"; }); scrollTo(0, 0); return LAUF_NR; }
const an = (id, fn) => { document.getElementById(id).onclick = fn; };
function fehlerZeigen(e, nochmal) {
  zeigen(`<div class="kb-meldung schlecht">${esc(e.message)}</div><button class="kb-k haupt" id="w">Noch einmal versuchen</button><p><a href="${fotoSeite()}">Selbst fotografieren</a></p>`);
  an("w", nochmal);
}
const fotoSeite = () => "baeckerei_bild.html?markt=" + encodeURIComponent(st.markt || "");
function marktFragen() {
  st.markt = st.bis = null;
  zeigen(`<h1>In welchem Markt bist du?</h1><div class="kb-wahl">${Object.keys(SCHLUSS).map(k => `<button class="kb-k" data-k="${k}">${k}</button>`).join("")}</div>`);
  m.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { st.markt = b.dataset.k; bisFragen(); });
}
// Ware ist eine Stunde nach dem Backen im Regal: unter zwei Stunden lohnt es nicht, bis Ladenschluss reicht gut eine
const bisWahl = () => [12, 16, SCHLUSS[st.markt]].filter(b => b * 60 - jetzt().getHours() * 60 - jetzt().getMinutes() >= (b === SCHLUSS[st.markt] ? 75 : 120) && b > jetzt().getHours() + 1);
function bisFragen() {
  const w = bisWahl();
  if (!w.length) { zeigen(`<div class="kb-meldung">Heute wird nichts mehr rechtzeitig fertig. Um ${SCHLUSS[st.markt]} Uhr ist Ladenschluss.</div>`); return; }
  zeigen(`<h1>Bis wann soll die Ware reichen?</h1><div class="kb-wahl">${w.map(b => `<button class="kb-k" data-b="${b}">bis ${b} Uhr${b === SCHLUSS[st.markt] ? "<small>Ladenschluss</small>" : ""}</button>`).join("")}</div>`);
  m.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { st.bis = +b.dataset.b; standPruefen(); });
}

// ---- 3 Kamerastand -------------------------------------------------------------
async function standPruefen() {
  const nr = zeigen(`<h1>Einen Moment …</h1><p class="kb-leise">Der letzte Stand der Kamera wird geladen.</p>`);
  try {
    const l = await standHolen(); if (nr !== LAUF_NR) return;
    if (l && !l.fertig) return warten("Die Kamera zählt gerade das Regal.", l.zeit);
    if (l && !l.gebacken && l.alter <= FRISCH) return uebernehmen(l);
    const text = !l ? "Heute gibt es noch keinen Stand der Kamera." : l.gebacken ? `Seit dem letzten Bild (${uhr(l.zeit)} Uhr) wurde schon gebacken.` : `Das letzte gezählte Bild ist von ${uhr(l.zeit)} Uhr.`;
    zeigen(`<h1>Regal neu zählen?</h1><div class="kb-meldung">${text}</div>
      <button class="kb-k haupt" id="z">Jetzt neu zählen<small>dauert etwa 3 Minuten, bitte nicht vor dem Regal stehen</small></button>
      ${l && !l.gebacken && l.alter <= ALT ? `<div class="kb-ab"><button class="kb-k" id="alt">Mit dem Stand von ${uhr(l.zeit)} Uhr weiter</button></div>` : ""}
      <p class="kb-ab"><a href="${fotoSeite()}">Selbst fotografieren</a></p>`);
    an("z", anfordern); if (document.getElementById("alt")) an("alt", () => uebernehmen(l));
  } catch (e) { if (nr === LAUF_NR) fehlerZeigen(e, standPruefen); }
}
async function anfordern() {
  document.getElementById("z").disabled = true;
  try {
    const a = await rpc("backshop_kamera_anfordern", { p_markt: st.markt });
    if (!a?.ok) throw new Error((a?.grund || "Die Kamera antwortet nicht") + ".");
    warten("Die Kamera nimmt das Regal auf. Bitte nicht davor stehen.", new Date(new Date(a.angefordert_am) - 60000), true);
  } catch (e) { fehlerZeigen(e, standPruefen); }
}
function warten(text, ab, wunsch) {
  const start = Date.now(), nr = zeigen(`<h1>Regal wird gezählt</h1><div class="kb-balken"><i id="b" data-w="2"></i></div><p id="t">${esc(text)}</p><p class="kb-leise">Das dauert etwa 3 Minuten. Du kannst solange weiterarbeiten.</p>`);
  const takt = async () => {
    if (nr !== LAUF_NR) return;
    const s = (Date.now() - start) / 1000;
    document.getElementById("b").style.width = Math.min(96, 100 * (1 - Math.exp(-s / 90))) + "%";
    try {
      const l = await standHolen(); if (nr !== LAUF_NR) return;
      if (l && l.fertig && l.zeit >= ab) return uebernehmen(l);
      if (wunsch) {
        const k = await rpc("backshop_kamera_stand", { p_markt: st.markt }); if (nr !== LAUF_NR) return;
        if (k?.fehler) return fehlerZeigen(new Error(k.meldung + "."), standPruefen);
        if (k?.meldung && k.meldung !== "fertig") document.getElementById("t").textContent = k.meldung + ".";
      }
    } catch (_) { /* naechste Runde */ }
    if (nr !== LAUF_NR) return;
    if (s > 480) return fehlerZeigen(new Error("Die Kamera hat nach 8 Minuten kein Ergebnis geliefert."), standPruefen);
    setTimeout(takt, 4000);
  };
  setTimeout(takt, 1500);
}

// ---- 4 Fragen ------------------------------------------------------------------
// Benedikt 22.12.2026 18:19: "bei ungenauen oder ungewisser regalplatzbelegung immer als abfrage. mit fortschritt".
// Gefragt wird, sobald irgendetwas an der Belegung nicht eindeutig ist. Ueberspringen gibt es nicht, nur "Später".
// Schildvergleich (18:23 "ja, bitte Schildvergleich"): Haengt seit der letzten Bestaetigung dasselbe Schild (f.schild "gleich"), gilt der bestaetigte
// Artikel ohne Frage. Bei neuem Schild (f.schild "neu") wird immer gefragt, auch wenn die KI sich sicher ist. Ohne Angabe der Kamera gelten die Lesungen.
function gruende(f) {
  if (f.hand) return [];
  const g = [];
  if (f.schild === "neu") g.push("Dieses Schild ist neu oder wurde noch nie bestätigt.");
  if (f.fremd) { if (g.length) g.push("Bisher war das Fach nicht für unsere Ware."); return g; }
  if (f.schild === "gleich" && f.sap_artnr) {
    if (f.zweit) g.push("Hier liegen zwei Artikel. Bitte beide Zahlen prüfen.");
    if (f.sicherheit === "niedrig") g.push("Die Anzahl ist unsicher.");
    return g;
  }
  if (!f.sap_artnr) g.push("Kein Artikel erkannt.");
  if (f.belegung_alt) g.push(`Bisher lag hier ${String(f.belegung_alt).replace(/^G&G /, "")}.`);
  if (f.aus_belegung) g.push("Das Schild war nicht lesbar. Der Artikel ist von der letzten Bestätigung.");
  if (f.sap_artnr && [f.sap_a, f.sap_b, f.sap_c].some(x => x && x !== f.sap_artnr)) g.push("Das Schild wurde unterschiedlich gelesen.");
  if (!g.length && !["bestaetigt", "sicher"].includes(f.lesung)) g.push("Der Artikel ist nicht sicher erkannt.");
  if (f.sicherheit === "niedrig") g.push("Die Anzahl ist unsicher.");
  return g;
}
const klar = f => (f.fremd || !!f.sap_artnr) && !gruende(f).length;
const allesKlar = f => klar(f) && (f.fremd || !f.zweit || f.zweit.hand || klar(f.zweit));
// Artikel, die fuer dieses Fach in Frage kommen: Lesungen, bisherige Belegung und Vorschlaege aus dem Hinweis der Funktion
function kandidaten(f) {
  const nach = n => st.artikel.find(a => a.bezeichnung === n)?.sap_artnr;
  const vor = /in Frage kommen: ([^-]+)/.exec(f.hinweis || "");
  const nr = [f.sap_artnr, f.sap_a, f.sap_b, f.sap_c, nach(f.belegung_alt), ...(vor ? vor[1].split(",").map(x => nach(x.trim())) : [])];
  return [...new Set(nr.filter(Boolean).map(String))].map(n => st.artikel.find(a => a.sap_artnr === n)).filter(Boolean).slice(0, 4);
}
async function uebernehmen(l) {
  const nr = zeigen(`<h1>Einen Moment …</h1>`);
  try {
    const mk = encodeURIComponent(st.markt);
    const [artikel, belegung] = await Promise.all([ruf(`/rest/v1/backshop_artikel?markt=eq.${mk}&select=sap_artnr,bezeichnung,gtin&order=bezeichnung`), ruf(`/rest/v1/backshop_fach?markt=eq.${mk}&select=modul,reihe,spalte,sap_artnr,bezeichnung,schild_text,preis,quelle,bestaetigt,stand`)]);
    // letzter bestaetigter Lauf: kennt den zweiten Artikel je Fach, backshop_fach merkt sich nur den ersten
    const [davor] = await ruf(`/rest/v1/backshop_foto?markt=eq.${mk}&id=lt.${l.id}&empfehlung=not.is.null&order=id.desc&limit=1&select=aufgenommen_am,zaehlung`);
    if (nr !== LAUF_NR) return;
    st.artikel = artikel; st.lauf = l; st.regal = {};
    const liste = [];
    for (const f of l.zaehlung || []) {                                 // nach Schritt 2 steht der zweite Artikel als eigene Zeile (teil 2) da
      if (f.teil === 2) { const h = liste.find(x => x.modul === f.modul && x.reihe === f.reihe && x.spalte === f.spalte); if (h) h.zweit = { ...f }; }
      else liste.push({ ...f, zweit: f.zweit ? { ...f.zweit } : null, hand: false });
    }
    const da = new Set(uebersicht(l).map(b => b.modul));
    for (const b of uebersicht(l)) if (b.stand) st.regal[b.modul] = kennungZeit(b.stand);          // verdeckt, aelteres Bild
    for (const x of [1, 2, 3]) if (!da.has(x)) {                                                    // gar kein Bild: Belegung zeigen, Stueckzahl erfragen
      st.regal[x] = null;
      for (let r = 1; r <= 4; r++) for (let s = 1; s <= 3; s++) {
        const b = belegung.find(b => b.modul === x && b.reihe === r && b.spalte === s) || {};
        const i = liste.findIndex(f => f.modul === x && f.reihe === r && f.spalte === s); if (i >= 0) continue;
        liste.push({ modul: x, reihe: r, spalte: s, sap_artnr: b.sap_artnr ?? null, bezeichnung: b.bezeichnung ?? null, schild_text: b.schild_text ?? null, preis: b.preis == null ? null : Number(b.preis), anzahl: 0,
          fremd: b.quelle === "fremdware", lesung: b.bestaetigt ? "bestaetigt" : b.sap_artnr ? "unsicher" : "unbekannt", zweit: null, hand: false });
      }
    }
    if (!l.empfehlung) schildAbgleich(liste, l, belegung, davor);
    st.faecher = liste.sort((a, b) => a.modul - b.modul || a.reihe - b.reihe || a.spalte - b.spalte);
    if (l.empfehlung) st.regal = {};                                   // schon einmal beantwortet
    // Reihenfolge wie man davor steht: Regal fuer Regal, erst das verdeckte Teil im Ganzen, dann die einzelnen Faecher
    st.fragen = [1, 2, 3].flatMap(x => [...(x in st.regal ? [{ regal: x }] : []), ...st.faecher.filter(f => f.modul === x && !allesKlar(f)).map(f => ({ fach: f }))]);
    st.frage = 0; frageZeigen();
  } catch (e) { if (nr === LAUF_NR) fehlerZeigen(e, standPruefen); }
}
function schildAbgleich(liste, l, belegung, davor) {
  for (const b of uebersicht(l)) for (const [k, seit] of Object.entries(b.schild_seit || {})) {
    const [r, s] = k.split("/").map(Number), hier = x => x.modul === b.modul && x.reihe === r && x.spalte === s;
    const f = liste.find(hier), alt = belegung.find(hier), ab = kennungZeit(seit); if (!f || !ab) continue;
    f.schild = alt?.bestaetigt && new Date(alt.stand) >= ab ? "gleich" : "neu";
    if (f.schild === "neu") continue;
    if (alt.quelle === "fremdware") { Object.assign(f, { fremd: true, sap_artnr: null, bezeichnung: "Fremdware", anzahl: 0, zweit: null }); continue; }
    if (!alt.sap_artnr) { f.schild = "neu"; continue; }
    Object.assign(f, { sap_artnr: String(alt.sap_artnr), bezeichnung: alt.bezeichnung, belegung_alt: null, aus_belegung: false, lesung: "bestaetigt" });
    // zweiter Artikel: gilt der letzte bestaetigte Lauf auch fuer dieses Schild, zaehlt was dort stand, nicht was die KI heute liest
    if (davor && new Date(davor.aufgenommen_am) >= ab) {
      const z = (davor.zaehlung || []).find(x => hier(x) && x.teil === 2 && x.sap_artnr);
      f.zweit = z ? { sap_artnr: String(z.sap_artnr), bezeichnung: z.bezeichnung, schild_text: z.schild_text ?? null, preis: z.preis ?? null, anzahl: f.zweit?.anzahl ?? 0, lesung: "bestaetigt" } : null;
    }
  }
}
const naechste = () => { st.frage++; frageZeigen(); };
function fortschritt() {
  const n = st.fragen.length, i = st.frage;
  return `<div class="kb-stand"><b>Frage ${i + 1} von ${n}</b><span>${n - i - 1 ? `danach noch ${n - i - 1}` : "letzte Frage"}</span></div><div class="kb-balken gross"><i data-w="${100 * i / n}"></i></div>`;
}
function frageZeigen() {
  const q = st.fragen[st.frage];
  if (!q) return pruefen();
  if (q.regal) regalFrage(q.regal); else fachFrage(q.fach, naechste, { frage: true });
}
function regalFrage(x) {
  const z = st.regal[x], liste = st.faecher.filter(f => f.modul === x);
  zeigen(`${fortschritt()}<h1>Regal ${x} (${REGAL[x]}): Was liegt noch drin?</h1>
    <div class="kb-meldung">${z ? `Das Regal war verdeckt. Die Zahlen sind von ${uhr(z)} Uhr.` : "Das Regal war verdeckt, es gibt keine Zahlen."} Bitte kurz hinsehen und anpassen.</div>
    <div class="kb-gitter">${liste.map((f, i) => `<div class="kb-fach ${f.fremd ? "weg" : ""}">${f.fremd ? "Fremdware / nicht genutzt" : `<b id="n${i}">${f.anzahl}</b>${kurz(f.bezeichnung || f.schild_text || "Artikel unbekannt")}<div class="kb-pm"><button class="kb-k" data-i="${i}" data-d="-1" aria-label="weniger">−</button><button class="kb-k" data-i="${i}" data-d="1" aria-label="mehr">+</button></div>`}</div>`).join("")}</div>
    <button class="kb-k haupt" id="w">Stimmt, weiter</button>`);
  m.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const f = liste[b.dataset.i]; f.anzahl = Math.max(0, f.anzahl + +b.dataset.d); document.getElementById("n" + b.dataset.i).textContent = f.anzahl; });
  an("w", () => { for (const f of liste) if (klar(f)) f.hand = true; naechste(); });
}
const norm = s => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");
function suchen(t) {
  const n = norm(t), z = String(t).replace(/\D/g, ""); if (n.length < 2) return [];
  const w = String(t).split(/\s+/).map(norm).filter(Boolean);
  return st.artikel.filter(a => w.every(x => norm(a.bezeichnung).includes(x)) || (z.length >= 3 && (a.sap_artnr.startsWith(z) || String(a.gtin || "").endsWith(z)))).slice(0, 8);
}
// Ein Fach klaeren. o.frage = Teil der Abfrage (Fortschritt, "Später"), sonst aus der Uebersicht ("Zurück"). o.suche = Artikel per Suche waehlen (0 oder 1 = zweiter Artikel)
function fachFrage(f, weiter, o = {}) {
  const pfad = (st.lauf.bilder.find(b => b.fach && b.modul === f.modul && b.reihe === f.reihe && b.spalte === f.spalte) || st.lauf.bilder.find(b => !b.fach && b.modul === f.modul && b.reihe === f.reihe && b.spalte === f.spalte) || {}).pfad;
  const teile = f.zweit ? [f, f.zweit] : [f], kand = f.zweit ? [] : kandidaten(f);
  const ziel = o.suche ?? teile.findIndex(t => !t.sap_artnr), suche = o.suche != null || f.fremd || (ziel >= 0 && !kand.length);
  const warum = [...new Set(teile.flatMap(gruende))], name = t => kurz(t.bezeichnung);
  const titel = suche || kand.length > 1 || !f.sap_artnr ? "Was liegt in diesem Fach?" : warum.length ? `Ist das ${teile.map(name).join(" und ")}?` : "Wie viele liegen drin?";
  const zaehler = (t, i) => `<div class="kb-zahl"><button class="kb-k" data-t="${i}" data-d="-1" aria-label="weniger">−</button><output id="n${i}">${t.anzahl}</output><button class="kb-k" data-t="${i}" data-d="1" aria-label="mehr">+</button></div>`;
  zeigen(`${o.frage ? fortschritt() : ""}<h1>${titel}</h1>
    <p class="kb-leise">${ort(f)}${f.schild_text ? ` · Schild: ${esc(f.schild_text)}` : ""}${f.preis != null ? ` · ${Number(f.preis).toFixed(2).replace(".", ",")} €` : ""}</p>
    ${warum.length ? `<div class="kb-meldung">${warum.map(esc).join(" ")}</div>` : ""}
    <div class="kb-karte"><img class="kb-bild" id="bild" alt="Fach">
    ${suche ? `<input type="text" id="such" placeholder="Name oder Nummer eingeben" autocomplete="off" aria-label="Artikel suchen"><div class="kb-treffer" id="treffer"></div>`
      : (kand.length > 1 || !f.sap_artnr ? `<div class="kb-treffer">${kand.map((a, i) => `<button class="kb-k kb-kand" data-c="${i}" aria-pressed="${a.sap_artnr === f.sap_artnr}">${kurz(a.bezeichnung)}</button>`).join("")}</div>` : "")
        + teile.map((t, i) => (teile.length > 1 || !warum.length ? `<p><b>${name(t)}</b></p>` : "") + zaehler(t, i)).join("")}</div>
    ${suche ? "" : `<button class="kb-k haupt" id="ja"${teile.some(t => !t.sap_artnr) ? " disabled" : ""}>Stimmt</button>`}
    <div class="kb-zwei">${suche ? "" : `<button class="kb-k" id="leer"${teile.some(t => !t.sap_artnr) ? " disabled" : ""}>Fach ist leer</button>` + teile.map((t, i) => `<button class="kb-k" data-a="${i}">Anderer Artikel${teile.length > 1 ? ` statt ${name(t)}` : ""}</button>`).join("")}
    <button class="kb-k" id="fremd">Fremdware oder nicht genutzt</button>
    ${o.suche != null || !o.frage ? `<button class="kb-k" id="weg">Zurück</button>` : `${st.frage ? `<button class="kb-k" id="vor">Vorige Frage</button>` : ""}${st.frage < st.fragen.length - 1 ? `<button class="kb-k" id="spaeter">Später fragen</button>` : ""}`}</div>`);
  const $ = id => document.getElementById(id), neu = x => fachFrage(f, weiter, { frage: o.frage, ...x });
  bildLaden($("bild"), pfad);
  const fertig = () => { for (const t of teile) t.hand = true; weiter(); };
  const setzen = (t, a) => { Object.assign(t, { sap_artnr: a.sap_artnr, bezeichnung: a.bezeichnung }); f.fremd = false; if (f.lesung === "fremd") f.lesung = "unsicher"; };
  an("fremd", () => { Object.assign(f, { fremd: true, sap_artnr: null, bezeichnung: "Fremdware", anzahl: 0, zweit: null, hand: true }); weiter(); });
  if ($("weg")) an("weg", () => o.suche != null ? neu({}) : weiter());
  if ($("vor")) an("vor", () => { st.frage--; frageZeigen(); });
  if ($("spaeter")) an("spaeter", () => { st.fragen.push(st.fragen.splice(st.frage, 1)[0]); frageZeigen(); });
  if (suche) {
    const s = $("such"), t = $("treffer");
    s.oninput = () => {
      const l = suchen(s.value);
      t.innerHTML = l.map((a, i) => `<button class="kb-k" data-n="${i}">${kurz(a.bezeichnung)}</button>`).join("") || (norm(s.value).length > 1 ? "<p>Kein Artikel gefunden.</p>" : "");
      t.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { const x = teile[Math.max(0, ziel)]; setzen(x, l[b.dataset.n]); x.hand = true; neu({}); });
    };
    return;
  }
  m.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
    setzen(f, kand[b.dataset.c]); m.querySelectorAll("[data-c]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("ja").disabled = $("leer").disabled = false;
  });
  m.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const t = teile[b.dataset.t]; t.anzahl = Math.max(0, t.anzahl + +b.dataset.d); $("n" + b.dataset.t).textContent = t.anzahl; });
  m.querySelectorAll("[data-a]").forEach(b => b.onclick = () => neu({ suche: +b.dataset.a }));
  an("ja", fertig);
  an("leer", () => { for (const t of teile) t.anzahl = 0; fertig(); });
}

// ---- 5 Uebersicht: ein Blick, dann backen ---------------------------------------------
function pruefen() {
  zeigen(`<h1>Stimmen die Zahlen?</h1><p class="kb-leise">Bild von ${uhr(st.lauf.zeit)} Uhr. Falsche Zahl: Fach antippen.</p>
    <button class="kb-k haupt" data-back>Backliste anzeigen</button>
    ${[1, 2, 3].map(x => `<h2>Regal ${x} (${REGAL[x]})</h2><div class="kb-gitter">${st.faecher.map((f, i) => f.modul !== x ? "" :
      `<button class="kb-fach ${f.fremd ? "weg" : klar(f) ? "" : "offen"}" data-f="${i}">${f.fremd ? "Fremdware / nicht genutzt" : `<b>${f.zweit ? f.anzahl + " + " + f.zweit.anzahl : f.anzahl}</b>${kurz(f.bezeichnung || f.schild_text || "Artikel unbekannt")}${f.zweit ? " / " + kurz(f.zweit.bezeichnung || "?") : ""}`}</button>`).join("")}</div>`).join("")}
    <button class="kb-k haupt" data-back>Backliste anzeigen</button>`);
  m.querySelectorAll("[data-f]").forEach(b => b.onclick = () => fachFrage(st.faecher[b.dataset.f], pruefen));
  m.querySelectorAll("[data-back]").forEach(b => b.onclick = rechnen);
}

// ---- 6 Backliste -------------------------------------------------------------------
async function rechnen() {
  const nr = zeigen(`<h1>Backliste wird berechnet …</h1>`);
  const zaehlung = [];
  for (const f of st.faecher) {
    const o = { modul: f.modul, reihe: f.reihe, spalte: f.spalte };
    zaehlung.push({ ...o, sap_artnr: f.fremd ? null : f.sap_artnr, bezeichnung: f.bezeichnung, schild_text: f.schild_text, preis: f.preis, anzahl: f.fremd ? 0 : f.anzahl, bestaetigt: klar(f), fremd: !!f.fremd });
    if (!f.fremd && f.zweit?.sap_artnr) zaehlung.push({ ...o, teil: 2, sap_artnr: f.zweit.sap_artnr, bezeichnung: f.zweit.bezeichnung, schild_text: f.zweit.schild_text, preis: f.zweit.preis, anzahl: f.zweit.anzahl, bestaetigt: klar(f.zweit) });
  }
  try {
    const e = await ruf("/functions/v1/backempfehlung-kamera", { markt: st.markt, empfehlung_fuer: st.lauf.id, zaehlung, von: VON, bis: st.bis });
    if (nr === LAUF_NR) listeZeigen(e);
  } catch (e) { if (nr === LAUF_NR) fehlerZeigen(e, /nichts mehr fertig/.test(e.message) ? bisFragen : rechnen); }
}
function programm(name) { const n = String(name || "").toUpperCase(); return (ARTIKEL_PATTERN_RULES.find(r => r.pattern.test(n)) || { key: "auftau" }).key; }
function listeZeigen(e) {
  const backen = e.empfehlung.filter(x => x.nachbacken > 0), hz = e.horizont, stueck = backen.reduce((a, x) => a + x.nachbacken, 0);
  const wann = hz.backzeit > (e.zeit?.stunde ?? 0) ? `Backen um ${hz.backzeit} Uhr` : "Jetzt backen";
  zeigen(`<h1>${backen.length ? `${wann}: ${stueck} Stück` : "Nichts zu backen"}</h1>
    <p class="kb-leise">${backen.length ? "" : "Die Ware im Regal reicht. "}Gerechnet bis ${hz.bis} Uhr. ${bisWahl().filter(b => b !== st.bis).map(b => `<a href="#" data-b="${b}">bis ${b} Uhr rechnen</a>`).join(" · ")}</p>
    ${ORDERSATZ_SECTIONS.map(s => { const l = backen.filter(x => programm(x.bezeichnung) === s.key).sort((a, b) => b.nachbacken - a.nachbacken); return !l.length ? "" :
      `<div class="bk-gruppe ${s.cls}"><span>${esc(s.title.replace(/^\S+\s/, ""))}</span><span class="anz">${l.reduce((a, x) => a + x.nachbacken, 0)} Stück</span></div>` +
      l.map(x => `<label class="kb-posten"><strong>${x.nachbacken}</strong><span>${kurz(x.bezeichnung)}<small>noch ${x.ist} im Regal</small></span><input type="checkbox"></label>`).join(""); }).join("")}
    ${backen.length ? `<div class="kb-ab"><button class="kb-k haupt" id="g">Alles gebacken</button></div>` : ""}<p id="s" role="status"></p>
    <div class="kb-ab"><button class="kb-k" id="z">Zahlen im Regal ändern</button></div>
    <details class="kb-ab"><summary>Alle Artikel</summary>${e.empfehlung.map(x => `<p class="kb-leise">${kurz(x.bezeichnung)}: ${x.ist} im Regal, ${String(x.rest_erwartet).replace(".", ",")} erwartet, ${x.nachbacken ? x.nachbacken + " backen" : esc(x.hinweis)}</p>`).join("")}</details>`);
  m.querySelectorAll("[data-b]").forEach(b => b.onclick = ev => { ev.preventDefault(); st.bis = +b.dataset.b; rechnen(); });
  m.querySelectorAll(".kb-posten input").forEach(c => c.onchange = () => c.closest(".kb-posten").classList.toggle("fertig", c.checked));
  an("z", pruefen);
  if (backen.length) an("g", async () => {
    const g = document.getElementById("g"), s = document.getElementById("s"); g.disabled = true; s.textContent = "Wird gespeichert …";
    try {
      const a = await rpc("backshop_foto_abhaken", { p_id: st.lauf.id, p_von: VON });
      if (!a?.ok) throw new Error(a?.grund || "Nicht gespeichert");
      s.innerHTML = `<span class="kb-meldung gut">Gespeichert. Die nächste Liste braucht ein neues Bild.</span>`; document.getElementById("z").disabled = true;
    } catch (x) { g.disabled = false; s.textContent = "Nicht gespeichert: " + x.message; }
  });
}

document.getElementById("neu").onclick = () => fest ? bisFragen() : marktFragen();
const q = new URLSearchParams(location.search), fest = q.get("markt") in SCHLUSS ? q.get("markt") : null;
if (fest) { st.markt = fest; bisFragen(); } else marktFragen();
