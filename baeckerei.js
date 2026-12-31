// Leitstand – Bäckerei: Backempfehlung ohne Anmeldung (Zugriff als anon wie in der heutigen App meinMarkt).
// Der Rechenweg ist aus markt-todo.html übernommen (renderBackshop, weightFor, robustWeightedMean, berlinNow,
// isoWeekOf, nextWorkingWeekdayName, Farbzuordnung). Die mit "ÜBERNOMMEN" markierten Blöcke sind wörtliche Kopien.
// Die Datei lässt sich auch in node laden (Prüfung des Rechenwegs): Browser-Teile starten nur mit document.

import { MAERKTE, marktAusAdresse, adresse, klasse, zeichen, schild } from "./bk_markt.js";

function formatDate(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`}
function formatDateDE(s){if(!s)return"";const [y,m,d]=String(s).slice(0,10).split("-");return `${d}.${m}.${y}`}

/* ===== ÜBERNOMMEN aus markt-todo.html (Feiertage, nächster Werktag) ===== */
// Gesetzliche Feiertage Rheinland-Pfalz (für die nächsten Jahre)
const RLP_HOLIDAYS = new Set([
  // 2026
  "2026-01-01","2026-04-03","2026-04-06","2026-05-01","2026-05-14",
  "2026-05-25","2026-06-04","2026-10-03","2026-11-01","2026-12-25","2026-12-26",
  // 2027
  "2027-01-01","2027-03-26","2027-03-29","2027-05-01","2027-05-06",
  "2027-05-17","2027-05-27","2027-10-03","2027-11-01","2027-12-25","2027-12-26",
  // 2028
  "2028-01-01","2028-04-14","2028-04-17","2028-05-01","2028-05-25",
  "2028-06-05","2028-06-15","2028-10-03","2028-11-01","2028-12-25","2028-12-26"
]);
function isHolidayRLP(dateISO){ return RLP_HOLIDAYS.has(dateISO); }
function isWorkingDay(dateISO){
  const d = new Date(dateISO + "T00:00:00");
  if(d.getDay() === 0) return false; // Sonntag
  if(isHolidayRLP(dateISO)) return false;
  return true;
}
function nextWorkingDayISO(dateISO){
  const d = new Date(dateISO + "T00:00:00");
  do { d.setDate(d.getDate() + 1); } while(!isWorkingDay(formatDate(d)));
  return formatDate(d);
}

/* ===== ÜBERNOMMEN (Konstanten, berlinNow, isoWeekOf, backshopHourFromBucket) ===== */
const BACKSHOP_HALFLIFE_WEEKS = 10;      // Halbwertszeit fuer exponentielle Gewichtung
const BACKSHOP_WINDOW_WEEKS = 10;        // Nur die letzten X Wochen einbeziehen (harter Cut-off)
const BACKSHOP_TREND_BOOST_WEEKS = 2;    // Anzahl neuester Wochen, die einen Boost bekommen (Trend-Signal)
const BACKSHOP_TREND_BOOST_FACTOR = 1.10;// Faktor fuer den Trend-Boost der neuesten Wochen (+10%)
const BACKSHOP_HORIZON_HOURS = 5;        // "Naechste X Stunden" inkl. aktueller Stunde
const BACKSHOP_MARKETS = ["Billigheim-Ingenheim", "Steinfeld"];
const BACKSHOP_BAKE_OPTIONS = [3, 5, 7, 10, 15, 20, 25, 30];
const WEEKDAYS_DE = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
const WEEKDAYS_DE_ORDERED = ["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
function nextWeekday(d){
  const i = WEEKDAYS_DE_ORDERED.indexOf(d);
  let n = (i + 1) % 7;
  // Sonntag überspringen, weil im Backshop kein Geschäft läuft
  if(WEEKDAYS_DE_ORDERED[n] === "Sonntag") n = (n + 1) % 7;
  return WEEKDAYS_DE_ORDERED[n];
}
function nextWorkingWeekdayName(currentWeekdayDisplayed){
  // Wenn angezeigter Tag = heutiger Tag, dann nimm echtes Datum (skipt Sonn-/Feiertage präzise)
  const today = berlinNow();
  if(today.weekday === currentWeekdayDisplayed){
    const nextISO = nextWorkingDayISO(today.dateISO);
    const d = new Date(nextISO + "T00:00:00");
    const dow = d.getDay();
    return WEEKDAYS_DE_ORDERED[(dow === 0) ? 6 : dow - 1];
  }
  return nextWeekday(currentWeekdayDisplayed);
}
let backshopState = { rows: [] };

function berlinNow(){
  // Aktuelle Berlin-Zeit als Object {weekday, hour, minute, date}
  const parts = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
    weekday: "long", hour12: false
  }).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});
  return {
    weekday: parts.weekday,
    hour: parseInt(parts.hour, 10),
    minute: parseInt(parts.minute, 10),
    dateISO: `${parts.year}-${parts.month}-${parts.day}`,
    year: parseInt(parts.year, 10)
  };
}
function isoWeekOf(dateISO){
  // ISO Kalenderwoche fuer YYYY-MM-DD
  const d = new Date(dateISO + "T00:00:00Z");
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return {
    year: d.getUTCFullYear(),
    week: Math.ceil((((d - yearStart) / 86400000) + 1) / 7)
  };
}
function backshopHourFromBucket(str){
  // "06:00 - 06:59" -> 6
  const m = String(str || "").match(/^(\d{1,2}):/);
  return m ? parseInt(m[1], 10) : null;
}

/* ===== ÜBERNOMMEN (fetchAllPaged) ===== */
async function fetchAllPaged(buildQuery, opt){
  // Supabase liefert standardmaessig nur 1000 Zeilen pro Anfrage. Wir holen alles in Seiten.
  //
  // WICHTIG (17.08.2026): Die uebergebene Abfrage MUSS eine feste Sortierung
  // haben, also .order(...) auf eine eindeutige Spaltenfolge. Ohne ORDER BY
  // garantiert Postgres zwischen zwei Anfragen keine gleiche Reihenfolge -
  // range() holt dann Zeilen doppelt, waehrend andere fehlen. Die Gesamtzahl
  // stimmt trotzdem, der Fehler faellt also nicht auf.
  // Gemessen an "kennzahlen" fuer Billigheim: ohne Sortierung kamen 24 von 86
  // Zeilen eines Bereichs an und 21 statt 27 Abteilungen - bei identischen
  // 4.606 Zeilen insgesamt.
  //
  // PARALLEL STATT NACHEINANDER (04.09.2026). Gemessen in der Verwaltungs-
  // ansicht: 103 Seitenabrufe hintereinander, 33 Sekunden bis zur ersten
  // Kachel - jeder Abruf wartete auf den vorigen. Jetzt: die erste Seite
  // allein (sie sagt, ob ueberhaupt mehr kommt), danach je Runde acht Seiten
  // gleichzeitig, bis eine Seite nicht mehr voll ist. Die Reihenfolge der
  // Zeilen bleibt dieselbe, weil jede Seite ihren festen Bereich hat und die
  // Abfrage sortiert ist (siehe oben).
  // WIEDERHOLUNG BEI STATEMENT-TIMEOUT (30.09.2026). Die anon-Rolle darf 3 s
  // je Abfrage. Ein Timeout ist meist Last oder kalter Cache, nicht Fassung
  // (Rauchtest 27.09. und 29.09.: zweiter Anlauf sauber). Deshalb je Seite bis
  // zu opt.wiederholen weitere Versuche nach kurzer Pause. Und opt.parallel
  // begrenzt die gleichzeitigen Seiten fuer teure Abfragen - eine
  // Datenbankfunktion rechnet bei JEDER Seite ihr ganzes Ergebnis neu; acht
  // parallele Seiten liefen sich am 30.09.2026 gegenseitig in den Timeout
  // (Reiter Bevorratung, schnitt_fuer_werbeartikel, 2/2 reproduziert).
  const PAGE = 1000, PARALLEL = Math.max(1, (opt && opt.parallel) || 8), MAX = 200000;
  const WIEDERHOLEN = (opt && opt.wiederholen != null) ? opt.wiederholen : 1;
  const hole = async (offset)=>{
    for(let versuch = 0; ; versuch++){
      const {data, error} = await buildQuery().range(offset, offset + PAGE - 1);
      if(!error) return data || [];
      const timeout = /statement timeout/i.test(String(error.message || error));
      if(!timeout || versuch >= WIEDERHOLEN) throw error;
      await new Promise(r => setTimeout(r, 1500 * (versuch + 1)));
    }
  };
  let all = await hole(0);
  if(all.length < PAGE) return all;
  let offset = PAGE;
  while(offset <= MAX){
    const seiten = await Promise.all(
      Array.from({length: PARALLEL}, (_, i)=>hole(offset + i * PAGE)));
    let fertig = false;
    for(const s of seiten){
      all = all.concat(s);
      if(s.length < PAGE){ fertig = true; break; }
    }
    if(fertig) break;
    offset += PARALLEL * PAGE;
  }
  return all;
}

/* ===== ÜBERNOMMEN (nurAktuellenOrdersatz) ===== */
function nurAktuellenOrdersatz(zeilen){
  const alle = zeilen || [];
  const tage = alle.map(z => String(z.uploaded_at || "").slice(0, 10)).filter(Boolean);
  if(!tage.length) return alle;          // ohne Zeitstempel: alles behalten
  const juengster = tage.sort()[tage.length - 1];
  const aktuell = alle.filter(z => String(z.uploaded_at || "").slice(0, 10) === juengster);
  return aktuell.length ? aktuell : alle; // Sicherheitsnetz: nie alles wegfiltern
}

/* ===== ÜBERNOMMEN (Backprogramme, Farben) ===== */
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
  // === EXPLIZITE AUFTAU-AUSNAHMEN (zuerst, sonst werden sie als Croissant/Lauge erkannt) ===
  {pattern: /BUTTER.?APFEL/i, key: "auftau"},        // Butter-Apfeltasche -> Auftau (laut PDF)
  {pattern: /PUDDING.?BREZ/i, key: "auftau"},        // Puddingbrezel -> Auftau
  {pattern: /BERLINER.?BREZ/i, key: "auftau"},       // Berliner Brezel -> Auftau

  // === BAGUETTE === (vor BROT, weil "Peperoni Baguette" sonst zu BROT würde)
  {pattern: /BAGUETTE|BAGUET\b|CIABATTA|PEPERO|MINI.?KRUSTE/i, key: "baguette"},

  // === PIZZA-DONUT / FLAMMKUCHEN-DONUT === (vor AUFTAU, sonst wird DONUT als Auftau erkannt)
  {pattern: /PIZ\.?DONU|PIZZA.?DONU|FLAMMK.?DONU|FLAMMKUCHEN.?DONU/i, key: "croissants"},
  // Auch generisch: Flammkuchen ohne Donut (herzhafter Snack)
  {pattern: /FLAMMKUCHEN/i, key: "croissants"},

  // === AUFTAU === (Berliner, Donuts, sw. Schnecken etc.)
  {pattern: /BERLINER|BERLIN\.|DONUT|FRUCHT.?STR|NUSS.?SCHNECK|ROSIN.?SCHNECK|SPRITZRING|QUARKBAELL|MUFFIN|VANILLE.?KIPFERL/i, key: "auftau"},

  // === LAUGE === Laugencroissant ist Ausnahme -> Croissant
  {pattern: /LAU(GE|GEN)?\.?\s?CRO|LAU\.CRO/i, key: "croissants"},
  // Laugenbrötchen / Laugenzopf -> dunkelgrün
  {pattern: /LAUGEN.?BROETCH|LAUGEN.?BROET|LAUGENZOPF|LAUGEN.?ZOPF/i, key: "lauge_dunkelgruen"},
  // Alles andere mit LAUGE/BREZEL -> hellgrün
  {pattern: /LAUGEN|LAUGE|BREZEL|BREZ\b/i, key: "lauge_hellgruen"},

  // === CROISSANT (blau) ===
  {pattern: /CROISSANT|CROI(\.|\b)/i, key: "croissants"},
  // Süße Teilchen (Croissant-Familie laut EDEKA-PDF)
  {pattern: /QUARKT|APFELTASCH|APFEL.?DREIECK|VANILLE.?STANGE|KIRSCH.?KISSEN|FRANZ.?BROETCH|FRANZBROETCH|STICH\b/i, key: "croissants"},
  // Schoko-Croissants / Pain au Chocolat
  {pattern: /SCHOKOBR|SCHOK.?BROET|P\.\s?CHOC|NOUG|MOHNHOERN|BRIOC|MARZIPAN|BUTTER.?PLUNDER/i, key: "croissants"},
  // Herzhafte Snacks (laut EDEKA-PDF auch in Croissant-Spalte)
  {pattern: /KAESE.?SCH|SCH.?KAESE|SCHINK.?KAESE|KAESE.?MOZ|MOZZAR|KAESE.?FAECH|KAES.?CRO/i, key: "croissants"},
  {pattern: /PIZZA|GEFLUEGEL|WUERST|HAEHN|DOENER|KEBAB|BOEREK|FOODPLY|FRUSTE/i, key: "croissants"},
  {pattern: /SP[\.\-]?KAESE|SPINAT|SPI[\.\-]?FET|FET\.?\s?KAES|FRUEHSTUECK/i, key: "croissants"},
  {pattern: /\bFAECH\b|\bTASCHE\b/i, key: "croissants"},

  // === BROT (orange) === (alle groesseren Brotlaibe)
  {pattern: /OFENBUERLI|OFEN.?BUERLI/i, key: "brot"},
  {pattern: /WELTMEISTERBROT|WELTMEISTER.?BROT/i, key: "brot"},
  {pattern: /KARTOFFELBROT|HAUSBROT|GOLDKRUSTE|WEIZEN.?KRUSTE|ROGGEN.?KRUSTE|DINKEL.?BROT|VITALBROT|ZWIEBELBROT|ROGGENZWILL|MEHRKORNBROT|CHIABROT|NETZBROT|PARTYKRAN|WEISSBROT|RUSTI.?BROT|BAUERN|LANDBROT|VOLLK|KUERBIS.?KERN.?BROT|WALNUSSBROT|WEIZ\.BROT|WEIZENBROT(?!ETCH)/i, key: "brot"},
  // Brot-Variante: NAME mit "...BROT" am Ende + kg-Angabe
  {pattern: /DINKEL.?VOL|DINKELVOL|VK[\.\-]?BROT|VOLLKORN.?BROT|VK.?KRUSTE/i, key: "brot"},
  {pattern: /BROT(?!ETCH|ETCHEN|CHEN|EN).{0,5}\d.*KG/i, key: "brot"},  // BROT...12X750G etc.

  // === BRÖTCHEN === (Standard-Familie)
  // Spezielle Kurzformen aus HERZSTUECKE B.O.: ROG.BR. / ME.BROE.
  {pattern: /\.ROG\.?BR\.|\.ME\.?BROE|\.ME\.?BR\./i, key: "broetchen"},
  // Bio-Dinkel-Rusti-Brötchen
  {pattern: /DINKELRUS|DINKEL.?RUS/i, key: "broetchen"},
  // Mehrkorn-Krusti (Brötchen-Variante)
  {pattern: /MEHRKORNKRUEST|MEHRKORN.?KRUEST|MEHRKORN.?KRUSTI/i, key: "broetchen"},
  {pattern: /BROETCHEN|BROETCH|BROET\.|BRÖTCHEN|SEMMEL|MUSCHEL|KAISER|DINKEL.?KRUSTI|KRUSTI(?!.*BROT)|WELTMEISTER(?!BROT)|SONN.?KERN|KUERBIS.?KERN(?!.?BROT)|WALNUSSBROET|HI\.PROT|SENNER|POTATO|STEINOFENBROE|FLADEN.?BR|TOSC|SIMITRING|SEELE|MINIBROET|BAGEL/i, key: "broetchen"}
];

function artikelToBackprogramm(name){
  if(!name) return null;
  const upper = String(name).toUpperCase();
  for(const rule of ARTIKEL_PATTERN_RULES){
    if(rule.pattern.test(upper)) return rule.key;
  }
  return null; // unbekannt -> default Auftau
}
// Legacy-Mapping: alte color-Werte werden in die 7 EDEKA-Backprogramme uebersetzt
const LEGACY_COLOR_MAP = {
  // Ursprung 1: einzelne Farbnamen (yellow/blue/etc.)
  yellow:    {title: "🟡 Brötchen (Gelb)",       cls: "bs-color-yellow",    order: 1},
  blue:      {title: "🔵 Croissant (Blau)",      cls: "bs-color-blue",      order: 2},
  orange:    {title: "🟠 Brot (Orange)",         cls: "bs-color-orange",    order: 3},
  pink:      {title: "🩷 Baguette (Rosa)",       cls: "bs-color-pink",      order: 4},
  green:     {title: "🟢 Lauge (Hellgrün)",      cls: "bs-color-green",     order: 5},
  darkgreen: {title: "💚 Lauge (Dunkelgrün)",    cls: "bs-color-darkgreen", order: 6},
  // Ursprung 2: alte Sektion+Mode-Kombinationen
  broetchen_bake:        {title: "🟡 Brötchen (Gelb)",       cls: "bs-color-yellow",    order: 1},
  bio_bake:              {title: "🟡 Brötchen (Gelb)",       cls: "bs-color-yellow",    order: 1},
  croissants_bake:       {title: "🔵 Croissant (Blau)",      cls: "bs-color-blue",      order: 2},
  suesse_teilchen_bake:  {title: "🔵 Croissant (Blau)",      cls: "bs-color-blue",      order: 2},
  herzhafte_snacks_bake: {title: "🔵 Croissant (Blau)",      cls: "bs-color-blue",      order: 2},
  veredelung_bake:       {title: "🔵 Croissant (Blau)",      cls: "bs-color-blue",      order: 2},
  brote_bake:            {title: "🟠 Brot (Orange)",         cls: "bs-color-orange",    order: 3},
  baguette_bake:         {title: "🩷 Baguette (Rosa)",       cls: "bs-color-pink",      order: 4},
  laugen_bake:           {title: "🟢 Lauge (Hellgrün)",      cls: "bs-color-green",     order: 5},
  // alle _auftau-Varianten landen unter Auftau
  broetchen_auftau:      {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  bio_auftau:            {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  croissants_auftau:     {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  suesse_teilchen_auftau:{title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  herzhafte_snacks_auftau:{title:"🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  veredelung_auftau:     {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  brote_auftau:          {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  baguette_auftau:       {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  laugen_auftau:         {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7},
  tiefkuehl_bake:        {title: "🧊 Auftauartikel (Weiß)",  cls: "bs-color-none",      order: 7}
};
function backshopColorLabel(color){
  if(!color) return {title: "🧊 Auftauartikel", cls: "bs-color-none"};
  // 1. Neue Sektion-Keys (z.B. "broetchen_bake")
  if(typeof ORDERSATZ_SECTIONS !== "undefined"){
    const sec = ORDERSATZ_SECTIONS.find(s => s.key === color);
    if(sec) return {title: sec.title, cls: sec.cls};
  }
  // 2. Legacy-Farbnamen (alte DB-Werte)
  if(LEGACY_COLOR_MAP[color]) return {title: LEGACY_COLOR_MAP[color].title, cls: LEGACY_COLOR_MAP[color].cls};
  // 3. Unbekannt → Auftau
  return {title: "🧊 Auftauartikel", cls: "bs-color-none"};
}
function backshopColorOrder(color){
  if(!color) return 99;
  if(typeof ORDERSATZ_SECTIONS !== "undefined"){
    const idx = ORDERSATZ_SECTIONS.findIndex(s => s.key === color);
    if(idx >= 0) return idx + 1;
  }
  if(LEGACY_COLOR_MAP[color]) return LEGACY_COLOR_MAP[color].order;
  return 99;
}

/* ===== ÜBERNOMMEN (parsePcsFromOrdersatzName, markt-todo.html Zeile 3567) ===== */
function parsePcsFromOrdersatzName(name){
  const upper = String(name || "").toUpperCase();
  // Toleranz fuer Leerzeichen / Sonderzeichen zwischen Zahlen und X
  // Multipack: 12X4X56G / 12 X 4 X 56 G  -> 12*4 = 48 Stueck (letzter Wert ist Gramm pro Stueck)
  let m = upper.match(/(\d+)\s*[X*×]\s*(\d+)\s*[X*×]\s*(\d+)\s*G/);
  if(m) return parseInt(m[1], 10) * parseInt(m[2], 10);
  // Standard: 88X85G / 88 X 85 G  -> 88 Stueck
  m = upper.match(/(\d+)\s*[X*×]\s*(\d+)\s*G/);
  if(m) return parseInt(m[1], 10);
  // ST-Variante: B.SHOP VOLLK.BATZ.16ST 12,88KG / 16 ST -> 16 Stueck
  m = upper.match(/(\d+)\s*ST(?:\W|$)/);
  if(m) return parseInt(m[1], 10);
  // Fallback: NxMG ohne G aber mit Komma im Gewicht: 80X1,1KG -> 80
  m = upper.match(/(\d+)\s*[X*×]\s*\d+[,.]?\d*\s*KG/);
  if(m) return parseInt(m[1], 10);
  return null;
}

/* ===== Rechenweg der Bestellempfehlung: aus renderBestellung (markt-todo.html Zeile 3748) herausgelöst.
   Rechenschritte wörtlich übernommen (weightFor, Lieferung übermorgen, Verkaufstage ohne Sonn- und Feiertage,
   forecastForDays, einmal aufrunden), nur Eingaben als Parameter statt aus der Seite. ===== */
export function berechneBestellung({ordersatz, rows, market, horizonDays, filterMode, search, today}){
  horizonDays = parseInt(horizonDays, 10) || 7;
  const searchRaw = (search || "").toLowerCase().trim();
  // Markt-Verkäufe nach VK-ArtNo gruppieren
  const salesByArt = {};
  (rows || []).forEach(r => {
    if(r.market !== market) return;
    const key = r.article_no;
    if(!salesByArt[key]) salesByArt[key] = [];
    salesByArt[key].push({weekday: r.weekday, hour: r.hour, year: r.year, week: r.iso_week, menge: Number(r.menge) || 0});
  });
  // Aktuelle Referenz-KW für Gewichtung
  today = today || berlinNow();
  const iso = isoWeekOf(today.dateISO);
  function weightFor(year, week){
    const offset = iso.week + (iso.year - year) * 53 - week;
    if(offset < 0 || offset >= BACKSHOP_WINDOW_WEEKS) return 0;
    let w = Math.pow(0.5, offset / BACKSHOP_HALFLIFE_WEEKS);
    // Aktuelle + Vorwoche kriegen einen Boost, damit sich Trends deutlich abzeichnen
    if(offset < BACKSHOP_TREND_BOOST_WEEKS) w *= BACKSHOP_TREND_BOOST_FACTOR;
    return w;
  }
  // Bestellzyklus: Bestellung heute → Lieferung übermorgen → horizonDays Verkaufstage decken
  // Sonntage und Feiertage werden nicht mitgezählt (kein Verkauf)
  let delivery = new Date(today.dateISO + "T00:00:00");
  delivery.setDate(delivery.getDate() + 2);
  // Falls Lieferdatum auf Sonntag/Feiertag fällt: auf nächsten Werktag verschieben
  while(!isWorkingDay(formatDate(delivery))) delivery.setDate(delivery.getDate() + 1);
  const days = [];
  let cursor = new Date(delivery);
  while(days.length < horizonDays){
    if(isWorkingDay(formatDate(cursor))){
      const dow = cursor.getDay();
      const idx = dow === 0 ? 6 : dow - 1;
      days.push({date: formatDate(cursor), weekday: WEEKDAYS_DE_ORDERED[idx]});
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  const deliveryDateISO = formatDate(delivery);
  const lastDayISO = days[days.length - 1].date;
  // Tage von heute (exklusiv) bis Lieferung (exklusiv) — der Verkauf in dieser Zeit
  // muss noch aus dem aktuellen TK-Bestand bedient werden ("Reserve bis Lieferung")
  const untilDeliveryDays = [];
  let cur2 = new Date(today.dateISO + "T00:00:00");
  while(formatDate(cur2) < deliveryDateISO){
    const d = formatDate(cur2);
    if(isWorkingDay(d)){
      const dow = cur2.getDay();
      const idx = dow === 0 ? 6 : dow - 1;
      untilDeliveryDays.push({date: d, weekday: WEEKDAYS_DE_ORDERED[idx]});
    }
    cur2.setDate(cur2.getDate() + 1);
  }
  // Hilfsfunktion: gewichtete Verkaufsprognose fuer eine Tagesmenge
  function forecastForDays(childArtnos, dayList){
    let fc = 0;
    childArtnos.forEach(art => {
      const pts = salesByArt[art] || [];
      dayList.forEach(day => {
        const dayPts = pts.filter(p => p.weekday === day.weekday);
        if(!dayPts.length) return;
        const byHour = {};
        dayPts.forEach(p => {
          if(!byHour[p.hour]) byHour[p.hour] = {sum: 0, w: 0};
          const wt = weightFor(p.year, p.week);
          byHour[p.hour].sum += p.menge * wt;
          byHour[p.hour].w += wt;
        });
        Object.values(byHour).forEach(h => { if(h.w > 0) fc += h.sum / h.w; });
      });
    });
    return fc;
  }
  // Pro Ordersatz-Artikel: Prognose der Verkäufe in horizonDays + "bis Lieferung"
  const enriched = (ordersatz || []).map(o => {
    const childArtnos = o.vk_artnos || [];
    const forecast = forecastForDays(childArtnos, days);            // nach Lieferung
    const forecastUntilDelivery = forecastForDays(childArtnos, untilDeliveryDays); // bis Lieferung
    // Stueck-pro-Karton
    let pcs = (o.pcs_per_carton && o.pcs_per_carton > 0) ? o.pcs_per_carton : null;
    if(!pcs){
      const parsed = parsePcsFromOrdersatzName(o.name);
      if(parsed && parsed > 0) pcs = parsed;
    }
    // "Auffüllen auf" = Gesamtbedarf in Stück (bis Ende Verkaufsperiode), EINMAL aufgerundet.
    const totalForecast = forecast + forecastUntilDelivery;
    const refillTarget = pcs ? Math.ceil(totalForecast / pcs) : 0;
    // Reine Bestell- bzw. Reserve-Kartons separat (fuer evtl. spaetere Details)
    const cartons = pcs ? Math.ceil(forecast / pcs) : 0;                       // Bestellteil
    const cartonsUntilDelivery = Math.max(0, refillTarget - cartons);          // Reserve-Anteil
    return {...o, forecast, forecastUntilDelivery, cartons, cartonsUntilDelivery, refillTarget, pcs_per_carton_effective: pcs};
  });
  // Filter + Sortierung
  let visible = enriched;
  // "needed" = Artikel mit Bedarf (Auffuell-Ziel > 0 oder Verkaufsprognose > 0)
  if(filterMode === "needed") visible = visible.filter(x => x.refillTarget > 0 || (x.forecast + x.forecastUntilDelivery) > 0);
  if(searchRaw){
    visible = visible.filter(x => {
      const hay = `${x.name||""} ${x.artno||""} ${x.ean||""}`.toLowerCase();
      return hay.includes(searchRaw);
    });
  }
  visible.sort((a, b) => b.refillTarget - a.refillTarget || b.forecast - a.forecast || a.name.localeCompare(b.name, "de"));
  // Gesamt-Summen
  const sumRefill = visible.reduce((s, x) => s + (x.refillTarget || 0), 0);
  const sumEK = visible.reduce((s, x) => s + ((x.refillTarget || 0) * (Number(x.ek_price) || 0)), 0);
  const noPcsCount = visible.filter(x => !x.pcs_per_carton_effective).length;
  return {enriched, visible, days, untilDeliveryDays, deliveryDateISO, lastDayISO, horizonDays, searchRaw, sumRefill, sumEK, noPcsCount};
}

/* ===== Rechenweg: aus renderBackshop herausgelöst (ohne Oberfläche), Rechenschritte unverändert ===== */
// ordersatz: schmale Fassung für die Farben der Backempfehlung · voll: alle Spalten für die Bestellung
let bestellState = { ordersatz: [], voll: [], rowsMarket: null };
let backshopMode = "today";

export function berechneBackempfehlung({rows, weekday, timeStr, mode, search, today}){
  const allRows = rows || [];
  const [hh, mm] = (timeStr || "00:00").split(":").map(n => parseInt(n, 10));
  const currentHour = Number.isFinite(hh) ? hh : 0;
  const currentMinute = Number.isFinite(mm) ? mm : 0;
  // Anteil der aktuellen Stunde, der NOCH ausstehender Verkauf ist (1.0 = ganze Stunde, 0.5 = halbe noch übrig)
  const currentHourRemainingFraction = (60 - currentMinute) / 60;
  // Aktuelle KW fuer Gewichtung
  today = today || berlinNow();
  const iso = isoWeekOf(today.dateISO);
  const currentRefWeek = iso.week + (iso.year - today.year) * 53; // simpler Offset, reicht fuer Gewichtung
  const kopf = {currentHour, currentMinute, iso, today};
  const dayRows = allRows.filter(r => r.weekday === weekday);
  if(!dayRows.length) return {...kopf, leer: true};
  // Gruppieren pro Artikel
  const byArticle = {};
  dayRows.forEach(r => {
    const key = r.article_no;
    if(!byArticle[key]) byArticle[key] = {article_no: r.article_no, article_name: r.article_name || "", ean: r.ean || "", byHour: {}};
    if(!byArticle[key].byHour[r.hour]) byArticle[key].byHour[r.hour] = [];
    byArticle[key].byHour[r.hour].push({week: r.iso_week, year: r.year, menge: Number(r.menge) || 0});
  });
  // Stunden-Bereich bestimmen (min/max ueber alle Daten)
  let minHour = 23, maxHour = 0;
  dayRows.forEach(r => {
    if(r.hour < minHour) minHour = r.hour;
    if(r.hour > maxHour) maxHour = r.hour;
  });
  if(minHour > maxHour){ minHour = 5; maxHour = 21; }
  // Fenster: letzte BACKSHOP_WINDOW_WEEKS Wochen. Boost für die jüngsten Wochen.
  function weightFor(year, week){
    const offset = (currentRefWeek) - (week + (year - today.year) * 53);
    if(offset < 0 || offset >= BACKSHOP_WINDOW_WEEKS) return 0;
    let w = Math.pow(0.5, offset / BACKSHOP_HALFLIFE_WEEKS);
    if(offset < BACKSHOP_TREND_BOOST_WEEKS) w *= BACKSHOP_TREND_BOOST_FACTOR;
    return w;
  }
  // Robuster Mittelwert: <4 Punkte alle · 4–9 Punkte höchsten Wert weglassen · ab 10 Punkten oberste 20 % weglassen
  function robustWeightedMean(pts){
    if(!pts.length) return 0;
    if(pts.length < 4){
      let ws = 0, wsum = 0;
      pts.forEach(p => { const w = weightFor(p.year, p.week); ws += w * p.menge; wsum += w; });
      return wsum > 0 ? ws / wsum : 0;
    }
    const trimCount = pts.length >= 10 ? Math.floor(pts.length * 0.2) : 1;
    const sortedByMenge = [...pts].sort((a, b) => a.menge - b.menge);
    const trimmed = sortedByMenge.slice(0, sortedByMenge.length - trimCount);
    let ws = 0, wsum = 0;
    trimmed.forEach(p => { const w = weightFor(p.year, p.week); ws += w * p.menge; wsum += w; });
    return wsum > 0 ? ws / wsum : 0;
  }
  const articles = Object.values(byArticle).map(a => {
    const forecast = {};
    for(let h = minHour; h <= maxHour; h++){
      forecast[h] = robustWeightedMean(a.byHour[h] || []);
    }
    return {...a, forecast};
  });
  // Morgen früh: erste BACKSHOP_HORIZON_HOURS Stunden ab erster Stunde des nächsten Werktags
  const tomorrowWeekday = (mode === "tomorrow") ? weekday : nextWorkingWeekdayName(weekday);
  const tomorrowRows = allRows.filter(r => r.weekday === tomorrowWeekday);
  const tomByArticle = {};
  tomorrowRows.forEach(r => {
    const key = r.article_no;
    if(!tomByArticle[key]) tomByArticle[key] = {};
    if(!tomByArticle[key][r.hour]) tomByArticle[key][r.hour] = [];
    tomByArticle[key][r.hour].push({week: r.iso_week, year: r.year, menge: Number(r.menge) || 0});
  });
  let tomMinHour = 23, tomMaxHour = 0;
  tomorrowRows.forEach(r => {
    if(r.hour < tomMinHour) tomMinHour = r.hour;
    if(r.hour > tomMaxHour) tomMaxHour = r.hour;
  });
  if(tomMinHour > tomMaxHour){ tomMinHour = minHour; tomMaxHour = maxHour; }
  const tomMorningFrom = tomMinHour;
  const tomMorningTo = Math.min(tomMinHour + BACKSHOP_HORIZON_HOURS - 1, tomMaxHour);
  // Pro Artikel Summen berechnen
  articles.forEach(a => {
    let todayLeft = 0, next3 = 0;
    for(let h = currentHour; h <= maxHour; h++){
      let v = a.forecast[h] || 0;
      // Aktuelle Stunde: nur den Anteil rechnen, der noch ausstehender Verkauf ist
      if(h === currentHour) v = v * currentHourRemainingFraction;
      todayLeft += v;
      if(h < currentHour + BACKSHOP_HORIZON_HOURS) next3 += v;
    }
    a.todayLeft = todayLeft;
    a.next3 = next3;
    let tomMorning = 0;
    const tomHours = tomByArticle[a.article_no] || {};
    for(let h = tomMorningFrom; h <= tomMorningTo; h++){
      tomMorning += robustWeightedMean(tomHours[h] || []);
    }
    a.tomMorning = tomMorning;
  });
  // Sortieren: groesste Menge in den naechsten 5 Stunden zuerst, dann Bezeichnung
  articles.sort((a,b) => b.next3 - a.next3 || b.todayLeft - a.todayLeft || a.article_name.localeCompare(b.article_name, "de"));
  // Filter: Artikel mit nennenswerter Menge heute oder morgen früh + optional Suche
  const searchRaw = (search || "").toLowerCase().trim();
  const visibleArticles = articles.filter(a => {
    if(a.todayLeft < 0.05 && a.tomMorning < 0.05) return false;
    if(!searchRaw) return true;
    const hay = `${a.article_name || ""} ${a.article_no || ""} ${a.ean || ""}`.toLowerCase();
    return hay.includes(searchRaw);
  });
  const totalToday = visibleArticles.reduce((s, a) => s + a.todayLeft, 0);
  const totalNext3 = visibleArticles.reduce((s, a) => s + a.next3, 0);
  const totalTomMorning = visibleArticles.reduce((s, a) => s + a.tomMorning, 0);
  return {...kopf, leer: false, minHour, maxHour, tomorrowWeekday, tomMorningFrom, tomMorningTo, searchRaw,
          articles, visibleArticles, totalToday, totalNext3, totalTomMorning};
}

// Backprogramm je Artikel (wie in renderBackshop): 1) Farb-Zuordnung aus der Datenbank 2) Muster im Artikelnamen 3) Auftau
export function farbenZuordnen(visibleArticles, skzMap){
  skzMap = skzMap || {};
  visibleArticles.forEach(a => {
    const info = skzMap[a.article_no];
    if((!a.article_name || !String(a.article_name).trim()) && info && info.parent){
      a.article_name = info.parent;
    }
    let color = info && info.color ? info.color : null;
    if(!color && a.article_name) color = artikelToBackprogramm(a.article_name);
    a._color = color || "auftau";
  });
  return visibleArticles;
}

export { berlinNow, isoWeekOf, backshopHourFromBucket, nextWorkingWeekdayName, nextWorkingDayISO, nurAktuellenOrdersatz,
         artikelToBackprogramm, backshopColorLabel, backshopColorOrder, BACKSHOP_MARKETS, BACKSHOP_BAKE_OPTIONS,
         parsePcsFromOrdersatzName, nextWeekday, isWorkingDay };

/* ===================================================================================
   Ab hier nur Browser: Laden als anon, Erfassen, Anzeige
   =================================================================================== */
let db = null;
let auflegen = null;         // auflegen.js, erst mit der Seite geladen
let folgtJetzt = true;      // Bezugszeit läuft mit der Uhr mit, bis Wochentag oder Zeit von Hand geändert werden
let ansicht = "karten";
let reiter = "markt";        // "markt" = Marktwahl · "start" = Auswahl · "bestell" = Bestellung · "auflegen" = Auflegeplan · "back" = Backempfehlung (nur Rückfall über #notfall)
let ladeNr = 0;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const zahl = v => v < 1 ? v.toFixed(1).replace(".", ",") : String(Math.round(v));
const ohneZeichen = t => String(t || "").replace(/^[^A-Za-zÄÖÜäöü]+/, "");
const markt = () => backshopState.market;

function meldung(text, art){
  const el = $("bkMeldung");
  el.textContent = text || "";
  el.className = "bk-meldung" + (text ? " an" : "") + (art ? " " + art : "");
  if(text && art !== "fehler") setTimeout(() => { if(el.textContent === text){ el.textContent = ""; el.className = "bk-meldung"; } }, 4000);
}
function jetztSetzen(){
  const now = berlinNow();
  $("bkWochentag").value = now.weekday;
  $("bkZeit").value = `${String(now.hour).padStart(2,"0")}:${String(now.minute).padStart(2,"0")}`;
}
function resetBackshopToNow(){ folgtJetzt = true; jetztSetzen(); renderBackshop(); }
function jumpToTomorrowMorning(){
  // Nächster Werktag in RLP (ohne Sonn- und Feiertage), Zeit 08:00 – wie in der heutigen App
  folgtJetzt = false;
  const today = berlinNow();
  const nextDate = new Date(nextWorkingDayISO(today.dateISO) + "T00:00:00");
  const dow = nextDate.getDay();
  $("bkWochentag").value = WEEKDAYS_DE_ORDERED[(dow === 0) ? 6 : dow - 1];
  $("bkZeit").value = "08:00";
  renderBackshop();
}
function modusSetzen(name){
  backshopMode = name === "morgen" ? "tomorrow" : "today";
  $("bkTabHeute").classList.toggle("aktiv", name !== "morgen");
  $("bkTabMorgen").classList.toggle("aktiv", name === "morgen");
  if(name === "morgen") jumpToTomorrowMorning(); else resetBackshopToNow();
}
function marktSetzen(m){
  if(!BACKSHOP_MARKETS.includes(m)) return;
  backshopState.market = m;
  try{ localStorage.setItem("ls_backshopMarket", m); }catch(e){}
  document.querySelectorAll("[data-markt]").forEach(b => b.classList.toggle("aktiv", b.dataset.markt === m));
  backshopVerfahrenAnwenden();
  const fertig = loadBackshop();
  if(reiter === "bestell") fertig.then(loadBestellung, loadBestellung);
}

/* ===== Ansicht (Benedikt 30.12.2026 15:40: "Markt -> Auswahl Backen, Bestellung oder Auflegen") =====
   baeckerei.html = Marktwahl · ?markt=… = Auswahl mit drei Knöpfen · ?markt=…#bestellung · ?markt=…#auflegen · #notfall = bisherige Backempfehlung.
   Ohne gültigen Markt kommt immer zuerst die Marktwahl, ein gemerkter Markt wird nicht genommen.
   #notfall ist der Rückfall, falls die Kamera ausfällt, wird nirgends verlinkt und behält seinen eigenen Markt-Umschalter. */
const ANKER = {bestellung: "bestell", auflegen: "auflegen", notfall: "back"};
const anker = () => location.hash.replace(/^#/, "").toLowerCase();
function ansichtAusAdresse(){
  const a = ANKER[anker()] || "start";
  return a !== "back" && !marktAusAdresse() ? "markt" : a;
}
function ansichtZeigen(name){
  reiter = name;
  const notfall = ansichtAusAdresse() === "back", m = notfall ? null : marktAusAdresse();
  const b = reiter === "bestell", s = !b && reiter !== "back";     // s: weder Bestellung noch Rückfall
  $("bkWarten").hidden = true;
  $("bkMarktwahl").hidden = reiter !== "markt"; $("bkStart").hidden = reiter !== "start"; $("bkAuflegen").hidden = reiter !== "auflegen";
  schild($("bkMarkt"), m);
  document.querySelector(".bk-bereich").textContent = {bestell: "Bestellung", auflegen: "Auflegen"}[notfall ? "" : reiter] || "Bäckerei";
  document.title = "Leitstand – " + (m ? m + " – " : "") + document.querySelector(".bk-bereich").textContent;
  const z = $("bkZurueck"), innen = !notfall && (b || reiter === "auflegen");
  z.textContent = innen ? "Zur Auswahl" : "Zur Anmeldung"; z.href = innen ? adresse(m) : "index.html";
  if(reiter === "markt") $("bkMarktListe").innerHTML = MAERKTE.map(x => `<a class="bk-wahl ${klasse(x)}" href="${adresse(x, ANKER[anker()] ? anker() : "")}">${zeichen(x)}<span>${esc(x)}</span></a>`).join("");
  if(reiter === "start") $("bkStart").innerHTML = [["Backen", "backen.html?markt=" + encodeURIComponent(m), "um 11 und um 15 Uhr"], ["Bestellung", adresse(m, "bestellung"), "Ware für das Tiefkühlhaus"], ["Auflegen", adresse(m, "auflegen"), "Bleche für morgens"]]
    .map(([t, h, k]) => `<a class="bk-wahl" href="${h}"><span>${t}</span><small>${k}</small></a>`).join("");
  $("bkReiter").hidden = !notfall; $("bkSteuer").hidden = s; $("bkMaerkte").parentNode.hidden = !notfall;
  $("bkReiterBack").hidden = !notfall;
  $("bkReiterBack").classList.toggle("aktiv", !b);
  $("bkReiterBestell").classList.toggle("aktiv", b);
  $("bkZeitraum").hidden = b;
  $("bkSteuerBack").hidden = b; $("bkSeiteBack").hidden = b || s;
  $("bkSteuerBestell").hidden = !b; $("bkSeiteBestell").hidden = !b;
}
/* Nach jedem Wechsel der Adresse (Knopf, Zurück-Taste, Neuladen): Ansicht und Markt genau nach der Adresse */
let gezeigt = "", startFehler = "";
async function adresseAnwenden(){
  const a = ansichtAusAdresse(), m = marktAusAdresse(), stand = a + "|" + (m || "") + "|" + !!db;
  if(stand === gezeigt) return;
  const neu = gezeigt.split("|").slice(0, 2).join("|") !== a + "|" + (m || "");
  gezeigt = stand;
  if(a !== "auflegen" && auflegen) auflegen.auflegenVerlassen();
  ansichtZeigen(a);
  if(neu) window.scrollTo(0, 0);
  if(!db){
    if(a === "bestell" || a === "auflegen") $(a === "bestell" ? "bkBestellInhalt" : "bkAuflegen").innerHTML = startFehler || `<div class="bk-karte bk-hinweis">Lade ...</div>`;
    return;
  }
  if(a === "back"){
    let gemerkt = m;
    try{ gemerkt = gemerkt || localStorage.getItem("ls_backshopMarket"); }catch(e){}
    marktSetzen(BACKSHOP_MARKETS.includes(gemerkt) ? gemerkt : BACKSHOP_MARKETS[0]);
    return;
  }
  ladeNr++;                                                          // ein Laden des Rückfalls darf hier nichts mehr zeichnen
  if(!m) return;
  backshopState.market = m;
  backshopVerfahrenAnwenden();                                       // Bildrahmen des Rückfalls entladen
  try{ localStorage.setItem("ls_backshopMarket", m); }catch(e){}     // nur für den Rückfall #notfall
  if(a === "bestell"){
    // Nie Zahlen des anderen Marktes oder von gestern stehen lassen
    const heute = berlinNow().dateISO;
    if(bestellState.tag !== heute) bestellState.voll = [];
    if(bestellState.tag !== heute || backshopState.rowsMarket !== m){ backshopState.rows = []; backshopState.rowsMarket = null; }
    bestellState.tag = heute;
    $("bkBestellInhalt").innerHTML = `<div class="bk-karte bk-hinweis">Lade ...</div>`;
    loadBestellung();
  } else if(a === "auflegen") auflegen.auflegenZeigen({ort: $("bkAuflegen"), markt: m, laden: auflegeZeilen});
}
// Verkäufe der letzten Wochen: vor 12 Uhr alle Tage, ab 12 Uhr nur die zwei wählbaren Wochentage (31.12.2026: unter einem Blech am Tag nur Stück), über den Jahreswechsel (Kalenderwoche 52, 53, 1) mit zwei Bereichen
const auflegeZeilen = (m, fenster, tage) => fetchAllPaged(() => db.from("backshop_sales").select("market,article_no,article_name,year,iso_week,weekday,hour,menge")
  .eq("market", m).or(`hour.lt.12,weekday.in.(${tage.join(",")})`).or(fenster.map(f => `and(year.eq.${f.jahr},iso_week.gte.${f.von},iso_week.lte.${f.bis})`).join(","))
  .order("year").order("iso_week").order("weekday").order("hour").order("article_no").order("id"), {wiederholen: 2});
function reiterSetzen(name){
  ansichtZeigen(name);
  if(reiter === "bestell") loadBestellung();
  else if(reiter === "back"){ backshopVerfahrenAnwenden(); renderBackshop(); }
}

/* ===== Verfahren (wie backshopVerfahrenAnwenden, markt-todo.html Zeile 4227) =====
   "Wie bisher" oder "Bild (BETA)" – Auswahl nur in Billigheim-Ingenheim, Steinfeld läuft immer wie bisher.
   "Bild" blendet die Empfehlung aus Verkaufsdaten aus und zeigt baeckerei_bild.html im Rahmen
   (Markt fest, ?einbettung=1). Die Wahl bleibt im Browser (localStorage ls_backshopVerfahren). */
function backshopVerfahrenAnwenden(){
  const m = markt();
  const wahl = $("bkVerfahrenWahl"), sel = $("bkVerfahren");
  const box = $("bkBild"), fr = $("bkBildRahmen");
  if(!wahl || !sel || !box || !fr) return;
  const beta = (m === "Billigheim-Ingenheim");
  wahl.hidden = !beta;
  let gemerkt = null;
  try{ gemerkt = localStorage.getItem("ls_backshopVerfahren"); }catch(e){}
  sel.value = beta ? (gemerkt === "bild" ? "bild" : "bisher") : "bisher";
  const bild = beta && sel.value === "bild" && reiter === "back";   // sonst lädt die Foto-Seite unsichtbar mit
  $("bkSumme").hidden = bild;
  $("bkInhalt").hidden = bild;
  box.hidden = !bild;
  if(bild){
    const url = "baeckerei_bild.html?markt=" + encodeURIComponent(m);
    $("bkBildLink").href = url;
    if(fr.dataset.markt !== m){ fr.src = url + "&einbettung=1"; fr.dataset.markt = m; }
    if(!fr.dataset.hoehe){
      fr.dataset.hoehe = "1";
      // gleiche Herkunft: Höhe an den Inhalt anpassen, solange der Rahmen sichtbar ist
      setInterval(() => { try { if(box.hidden) return; const h = fr.contentDocument && fr.contentDocument.body ? fr.contentDocument.body.scrollHeight : 0; if(h > 300) fr.style.height = (h + 40) + "px"; } catch(e){} }, 1000);
    }
  } else if(fr.dataset.markt){
    fr.removeAttribute("src"); delete fr.dataset.markt;   // Kamera/Bilder nicht im Hintergrund halten
  }
}

/* ===== Bestellung: Laden (wie loadBestellung, markt-todo.html Zeile 3702) ===== */
let bestellLadeNr = 0;
async function loadBestellung(){
  const content = $("bkBestellInhalt"), status = $("bkBestellStatus");
  const market = markt(), nr = ++bestellLadeNr;
  // Ordersatz nur laden, wenn noch nicht im Zwischenspeicher – mit ALLEN Spalten (EK-Preis, EAN, Stück je Karton)
  if(!bestellState.voll || !bestellState.voll.length){
    content.innerHTML = `<div class="bk-karte bk-hinweis">Lade Ordersatz ...</div>`;
    try{
      // select("*") ist robust gegen Schema-Veraenderungen
      const data = await fetchAllPaged(()=>db.from("ordersatz_items").select("*").order("artno"));
      if(nr !== bestellLadeNr) return;
      bestellState.voll = nurAktuellenOrdersatz(data);
    }catch(e){
      if(nr !== bestellLadeNr) return;
      content.innerHTML = `<div class="bk-karte bk-hinweis fehler">Fehler beim Laden des Ordersatzes: ${esc(e.message || e)}<br><button class="bk-knopf" data-akt="bestell-neu">Erneut versuchen</button></div>`;
      return;
    }
  }
  if(!bestellState.voll.length){
    content.innerHTML = `<div class="bk-karte bk-hinweis">Noch kein Ordersatz hochgeladen.<br><span class="bk-klein">Der aktuelle Ordersatz (PDF) wird in der Verwaltung hochgeladen, danach erscheinen hier Bestellempfehlungen.</span></div>`;
    return;
  }
  // Verkaufshistorie sicherstellen (dieselben Zeilen wie die Backempfehlung des Marktes)
  if(!backshopState.rows || !backshopState.rows.length || backshopState.rowsMarket !== market){
    status.textContent = "Lade Verkaufshistorie ...";
    try{
      const rows = await fetchAllPaged(salesAbfrage(market), {wiederholen: 2});
      if(nr !== bestellLadeNr || market !== markt()) return;
      backshopState.rows = rows || []; backshopState.rowsMarket = market;
    }catch(e){
      if(nr !== bestellLadeNr || market !== markt()) return;
      content.innerHTML = `<div class="bk-karte bk-hinweis fehler">Fehler: ${esc(e.message || e)}<br><button class="bk-knopf" data-akt="bestell-neu">Erneut versuchen</button></div>`;
      return;
    }
  }
  status.textContent = "";
  renderBestellung();
}

/* ===== Bestellung: Anzeige (wie renderBestellung, Rechenweg in berechneBestellung) ===== */
function renderBestellung(){
  const content = $("bkBestellInhalt");
  const market = markt();
  if(bestellState.voll.length && backshopState.rowsMarket !== market) return;     // Verkäufe dieses Marktes laden noch
  if(!bestellState.voll.length){
    content.innerHTML = `<div class="bk-karte bk-hinweis">Noch kein Ordersatz hochgeladen.</div>`;
    return;
  }
  const rows = backshopState.rows || [];
  const b = berechneBestellung({ordersatz: bestellState.voll, rows, market,
    horizonDays: $("bkBestellReichweite").value, filterMode: $("bkBestellFilter").value, search: $("bkBestellSuche").value});
  const {enriched, visible, searchRaw, horizonDays, deliveryDateISO, lastDayISO, sumRefill, sumEK, noPcsCount} = b;
  if(!visible.length){
    // Detaillierte Diagnose, warum nichts angezeigt wird
    const numOrdersatz = enriched.length;
    const withForecast = enriched.filter(x => x.forecast > 0).length;
    const withPcs = enriched.filter(x => x.pcs_per_carton_effective).length;
    const withChildren = enriched.filter(x => (x.vk_artnos || []).length > 0).length;
    const salesRowsForMarket = rows.filter(r => r.market === market).length;
    const uniqueSalesArtnos = new Set(rows.filter(r => r.market === market).map(r => r.article_no)).size;
    // VK-Artnos im Ordersatz vs. Sales (Schnittmenge)
    const allChildArtnos = new Set();
    enriched.forEach(o => (o.vk_artnos || []).forEach(a => allChildArtnos.add(a)));
    const salesArtnoSet = new Set(rows.filter(r => r.market === market).map(r => r.article_no));
    const matchingArtnos = [...allChildArtnos].filter(a => salesArtnoSet.has(a)).length;
    const rot = bed => bed ? ' class="bk-rot"' : '';
    let diag = `<div class="bk-karte bk-diag">`;
    if(searchRaw){
      diag += `Keine Treffer für „${esc(searchRaw)}".`;
    } else {
      diag += `<h3>Keine Bestellempfehlung verfügbar</h3>`;
      diag += `<div class="bk-klein">Diagnose für <strong>${esc(market)}</strong>:</div>`;
      diag += `<ul>`;
      diag += `<li>Ordersatz-Artikel insgesamt: <strong>${numOrdersatz}</strong></li>`;
      diag += `<li>Davon mit Verkaufsartikeln verknüpft: <strong${rot(withChildren < numOrdersatz)}>${withChildren}</strong></li>`;
      diag += `<li>Davon mit „Stück pro Karton" (pcs_per_carton): <strong${rot(withPcs < numOrdersatz)}>${withPcs}</strong></li>`;
      diag += `<li>Davon mit Verkaufsprognose &gt; 0: <strong${rot(withForecast === 0)}>${withForecast}</strong></li>`;
      diag += `<li>Backshop-Verkaufsdatensätze für ${esc(market)}: <strong${rot(salesRowsForMarket === 0)}>${salesRowsForMarket}</strong></li>`;
      diag += `<li>Verschiedene VK-Artikelnummern in den Verkäufen (${esc(market)}): <strong>${uniqueSalesArtnos}</strong></li>`;
      diag += `<li>Schnittmenge: VK-Artikelnummern im Ordersatz, die auch in den Verkäufen vorkommen: <strong${rot(matchingArtnos === 0)}>${matchingArtnos}</strong></li>`;
      diag += `</ul>`;
      diag += `<div class="ursache">`;
      if(matchingArtnos === 0 && allChildArtnos.size > 0 && salesRowsForMarket > 0){
        diag += `<strong>Wahrscheinliche Ursache:</strong> Die VK-Artikelnummern aus dem Ordersatz passen nicht zu denen in den Backshop-Verkäufen. Beispiel Ordersatz: <code>${esc([...allChildArtnos].slice(0, 5).join(", "))}</code> · Beispiel Verkäufe: <code>${esc([...salesArtnoSet].slice(0, 5).join(", "))}</code>`;
      } else if(salesRowsForMarket === 0){
        diag += `<strong>Wahrscheinliche Ursache:</strong> Keine Verkaufshistorie für diesen Markt. Die Backshop-Verkäufe (Excel) werden in der Verwaltung hochgeladen.`;
      } else if(withPcs < numOrdersatz / 2){
        diag += `<strong>Wahrscheinliche Ursache:</strong> Bei vielen Artikeln fehlt die Angabe „Stück pro Karton" – der Kartonbedarf kann nicht berechnet werden. Filter oben auf „Alle Ordersatz-Artikel" umstellen, um trotzdem alle zu sehen.`;
      } else {
        diag += `Versuch: Filter „Anzeigen" oben auf <strong>„Alle Ordersatz-Artikel"</strong> umstellen.`;
      }
      diag += `</div>`;
    }
    diag += `</div>`;
    content.innerHTML = diag;
    return;
  }
  let html = `<div class="bk-karte bk-bestkopf"><h3>Bestellempfehlung für ${esc(market)}</h3>
    <div class="bk-klein">Lieferung am <strong>${formatDateDE(deliveryDateISO)}</strong>, deckt <strong>${horizonDays} Verkaufstage</strong> bis <strong>${formatDateDE(lastDayISO)}</strong> ab. „Auffüllen auf" = was im TK-Haus liegen sollte (Reserve bis Lieferung + Bedarf der Verkaufsperiode).</div>
    <div class="bk-klein gesamt">Gesamt: <strong>${sumRefill} Kartons</strong> im TK · EK ca. <strong>${sumEK.toLocaleString("de-DE",{maximumFractionDigits:2})} €</strong> · ${visible.length} Artikel${noPcsCount > 0 ? ` · <span class="bk-rot">${noPcsCount} ohne Karton-Größe</span>` : ""}</div></div>`;
  if(noPcsCount > 0){
    html += `<div class="bk-karte bk-warn">Bei ${noPcsCount} Artikel(n) konnte die Karton-Größe weder aus der Datenbank noch aus dem Namen ermittelt werden. Diese werden als Stück-Schätzung angezeigt.</div>`;
  }
  const barcodesToRender = [];
  html += `<div class="bk-raster">`;
  visible.forEach(o => {
    const barcodeId = `bcord_${o.id || o.artno}`;
    const pcsEff = o.pcs_per_carton_effective;
    const refillTarget = o.refillTarget || 0;
    const totalPcs = refillTarget * (pcsEff || 0);
    const noPcs = !pcsEff;
    // "Auffüllen auf": Bestellung + Reserve bis Lieferung — das soll insgesamt im TK liegen
    const recommendVal = noPcs ? `~${Math.round(o.forecast + o.forecastUntilDelivery)}` : `${refillTarget}`;
    const recommendSub = noPcs
      ? `Stück <span class="bk-rot">Karton-Größe unbekannt</span>`
      : `${refillTarget === 1 ? "Karton" : "Kartons"} im TK · ${totalPcs} St.`;
    // EAN bevorzugen, sonst Bestellnummer als Code128 fuer den Strichcode
    const eanRaw = (o.ean && o.ean !== "undefined") ? String(o.ean).trim() : "";
    const hasValidEan = /^\d{8,14}$/.test(eanRaw);
    const artnoStr = String(o.artno || "").trim();
    const barcodeValue = hasValidEan ? eanRaw : artnoStr;
    const barcodeKind = hasValidEan ? "ean" : "artno";
    if(barcodeValue){ barcodesToRender.push({id: barcodeId, ean: barcodeValue, kind: barcodeKind}); }
    html += `<div class="bk-best">
      <div class="kopf">
        <div>
          <div class="name">${esc(o.name)}</div>
          <div class="bk-klein">Best.-Nr. ${esc(o.artno)}${hasValidEan ? " · EAN " + esc(eanRaw) : ""}${o.skz ? " · SKZ " + esc(o.skz) : ""}</div>
        </div>
        <div class="auf">
          <div class="lbl">Auffüllen auf</div>
          <div class="val">${recommendVal}</div>
          <div class="sub">${recommendSub}</div>
        </div>
      </div>
      <div class="zellen">
        <div><div class="lbl">Karton</div><div class="val">${pcsEff || "?"} St.</div></div>
        <div><div class="lbl">Erwart. Verkauf</div><div class="val">${Math.round(o.forecast + o.forecastUntilDelivery)}</div></div>
        <div><div class="lbl">EK / Karton</div><div class="val">${(Number(o.ek_price) || 0).toLocaleString("de-DE",{maximumFractionDigits:2})} €</div></div>
      </div>
      ${barcodeValue ? `<div class="strich"><canvas id="${esc(barcodeId)}"></canvas>${!hasValidEan ? '<div class="ohne">Best.-Nr. (kein EAN-Strichcode hinterlegt)</div>' : ''}</div>` : ""}
    </div>`;
  });
  html += `</div>`;
  content.innerHTML = html;
  // Strichcodes zeichnen (auf <canvas> statt <svg>: die SVG-Ausgabe von JsBarcode setzt style-Attribute, die die
  // Content-Security-Policy des Leitstands sperrt; Format und Werte wie im Original)
  barcodesToRender.forEach(({id, ean}) => {
    const el = document.getElementById(id);
    if(!el || typeof JsBarcode === "undefined") return;
    try{
      const valid = /^\d{13}$/.test(ean) || /^\d{8}$/.test(ean);
      const format = valid ? (ean.length === 13 ? "EAN13" : "EAN8") : "CODE128";
      JsBarcode(el, ean, {format, height: 50, displayValue: true, fontSize: 12, margin: 0});
    }catch(e){
      try{ JsBarcode(el, ean, {format: "CODE128", height: 50, displayValue: true, fontSize: 12, margin: 0}); }catch(e2){}
    }
  });
}

const salesAbfrage = market => () => db.from("backshop_sales")
  .select("market,article_no,article_name,ean,year,iso_week,weekday,hour,menge")
  .eq("market", market)
  .order("year").order("iso_week").order("weekday").order("hour").order("article_no");

async function loadBackshop(){
  const market = markt(), nr = ++ladeNr;
  const content = $("bkInhalt");
  const cacheKey = `ls_backshop_cache_${market}`;
  const CACHE_MAX_AGE_MS = 30 * 60 * 1000; // 30 Minuten gilt der Zwischenspeicher
  backshopState.fach = null; backshopState.foto = null;
  let ausCache = false;
  try{
    const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
    if(cached && cached.data && (Date.now() - cached.ts) < CACHE_MAX_AGE_MS){
      backshopState.rows = cached.data; backshopState.rowsMarket = market; ausCache = true;
    }
  }catch(e){}
  if(!ausCache){
    backshopState.rows = []; backshopState.rowsMarket = market;
    $("bkSumme").innerHTML = "";
    content.innerHTML = `<div class="bk-karte bk-hinweis">Lade Verkaufsdaten für ${esc(market)} ...</div>`;
  }
  const nachladen = async () => {
    const rows = await fetchAllPaged(salesAbfrage(market), {wiederholen: 2});
    if(nr !== ladeNr) return false;
    backshopState.rows = rows || []; backshopState.rowsMarket = market;
    try{ localStorage.setItem(cacheKey, JSON.stringify({ts: Date.now(), data: rows})); }catch(e){}
    return true;
  };
  if(!ausCache){
    try{ if(!(await nachladen())) return; }
    catch(e){ content.innerHTML = `<div class="bk-karte bk-hinweis fehler">Die Verkaufsdaten konnten nicht geladen werden: ${esc(e.message || e)}<br><button class="bk-knopf" data-akt="neu">Erneut versuchen</button></div>`; return; }
  }
  await Promise.all([fetchBackshopBakedToday(), fetchBackshopOrdersatzMap(), fetchFachUndFoto()]);
  if(nr !== ladeNr) return;
  renderBackshop();
  if(ausCache){
    try{ if(await nachladen()){ await fetchBackshopBakedToday(); renderBackshop(); } }catch(e){ /* still bei Fehler */ }
  }
}
async function fetchBackshopBakedToday(){
  try{
    const today = berlinNow();
    const {data, error} = await db.from("backshop_baked").select("*").eq("market", markt()).eq("date", today.dateISO);
    if(error) throw error;
    backshopState.bakedToday = data || [];
    backshopState.bakedDate = today.dateISO;
  }catch(e){ backshopState.bakedToday = backshopState.bakedToday || []; }
}
async function fetchBackshopOrdersatzMap(){
  // VK-Artikelnr → {color, skz, parent}: 1) app_settings("ordersatz_color_map") 2) ordersatz_items.vk_artnos
  try{
    if(!bestellState.ordersatz || !bestellState.ordersatz.length){
      let data = null;
      try{
        data = await fetchAllPaged(()=>db.from("ordersatz_items").select("artno,name,vk_artnos,skz,color,uploaded_at").order("artno"));
      }catch(e){
        data = await fetchAllPaged(()=>db.from("ordersatz_items").select("artno,name,vk_artnos,skz,uploaded_at").order("artno"));
      }
      bestellState.ordersatz = nurAktuellenOrdersatz(data);
    }
    const map = {};
    (bestellState.ordersatz || []).forEach(o => {
      const skz = (o.skz || "").toString().trim() || "—";
      const color = (o.color || "").toString().trim() || null;
      (o.vk_artnos || []).forEach(va => { map[va] = {skz, color, parent: o.name || ""}; });
      if(o.artno && !map[o.artno]) map[o.artno] = {skz, color, parent: o.name || ""};
    });
    if(!backshopState.colorByArtno){
      backshopState.colorByArtno = {};
      try{
        const cr = await db.from("app_settings").select("value").eq("key", "ordersatz_color_map").maybeSingle();
        if(cr.data && cr.data.value){
          try{ backshopState.colorByArtno = JSON.parse(cr.data.value) || {}; }
          catch(e){ backshopState.colorByArtno = {}; }
        }
      }catch(e){ /* Rückfall auf ordersatz_items */ }
    }
    Object.entries(backshopState.colorByArtno || {}).forEach(([artno, color]) => {
      if(map[artno]) map[artno].color = color;
      else map[artno] = {skz: "—", color, parent: ""};
    });
    backshopState.skzByVkArt = map;
  }catch(e){
    console.error("fetchBackshopOrdersatzMap:", e);
    backshopState.skzByVkArt = {};
  }
}
// Fächer des Backshop-Regals (backshop_fach) und letztes Regalfoto (backshop_foto) – nur Anzeige
async function fetchFachUndFoto(){
  const m = markt();
  try{
    const {data} = await db.from("backshop_fach").select("modul,reihe,spalte,sap_artnr").eq("markt", m).order("modul").order("reihe").order("spalte");
    const fach = {};
    (data || []).forEach(f => { if(f.sap_artnr) (fach[f.sap_artnr] = fach[f.sap_artnr] || []).push(`M${f.modul} · R${f.reihe} · F${f.spalte}`); });
    if(m === markt()) backshopState.fach = fach;
  }catch(e){ backshopState.fach = {}; }
  try{
    const {data} = await db.from("backshop_foto").select("id,aufgenommen_am,bilder,empfehlung").eq("markt", m).is("fehler", null).order("aufgenommen_am", {ascending: false}).limit(1);
    if(m === markt()) backshopState.foto = (data && data[0]) || null;
  }catch(e){ backshopState.foto = null; }
}
function berlinDatumZeit(ts){
  const p = new Intl.DateTimeFormat("de-DE", {timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false})
    .formatToParts(new Date(ts)).reduce((a,x)=>(a[x.type]=x.value,a),{});
  return {dateISO: `${p.year}-${p.month}-${p.day}`, zeit: `${p.hour}:${p.minute}`, text: `${p.day}.${p.month}. ${p.hour}:${p.minute}`};
}
async function fotosZeigen(){
  const f = backshopState.foto, ziel = $("bkFotoBilder");
  if(!f || !ziel || ziel.dataset.id === String(f.id)) return;
  ziel.dataset.id = String(f.id);
  const bilder = (Array.isArray(f.bilder) ? f.bilder : []).filter(b => b && b.pfad && b.reihe == null);
  if(!bilder.length){ ziel.innerHTML = `<div class="bk-klein">Zu dieser Aufnahme sind keine Bilder abgelegt.</div>`; return; }
  ziel.innerHTML = `<div class="bk-klein">Lade Bilder ...</div>`;
  try{
    const {data, error} = await db.storage.from("backshop").createSignedUrls(bilder.map(b => b.pfad), 900);
    if(error) throw error;
    ziel.innerHTML = (data || []).map((d, i) => d.signedUrl
      ? `<figure><img src="${esc(d.signedUrl)}" alt="Regalfoto Modul ${esc(bilder[i].modul)}" loading="lazy"><figcaption>Modul ${esc(bilder[i].modul)}</figcaption></figure>` : "").join("")
      || `<div class="bk-klein">Die Bilder sind nicht abrufbar.</div>`;
  }catch(e){ ziel.innerHTML = `<div class="bk-klein">Die Bilder sind nicht abrufbar (${esc(e.message || e)}).</div>`; }
}

async function recordBackshopBake(articleNo, qty, btnEl){
  if(btnEl && btnEl.classList) btnEl.classList.add("bestaetigt", "gedrueckt");
  const today = berlinNow();
  const r = await db.from("backshop_baked").insert({market: markt(), date: today.dateISO, article_no: articleNo, qty});
  if(r.error){ meldung("Speichern fehlgeschlagen: " + r.error.message, "fehler"); renderBackshop(); return; }
  await fetchBackshopBakedToday();
  await new Promise(res => setTimeout(res, 500));
  renderBackshop();
  meldung(`+${qty} gebacken vermerkt`);
}
async function undoLastBackshopBake(articleNo){
  const today = berlinNow();
  const {data} = await db.from("backshop_baked").select("*")
    .eq("market", markt()).eq("date", today.dateISO).eq("article_no", articleNo)
    .order("recorded_at", {ascending: false}).limit(1);
  if(!data || !data.length) return;
  const r = await db.from("backshop_baked").delete().eq("id", data[0].id);
  if(r.error){ meldung("Rückgängig fehlgeschlagen: " + r.error.message, "fehler"); return; }
  await fetchBackshopBakedToday();
  renderBackshop();
  meldung(`Letzte Eingabe (+${data[0].qty}) zurückgenommen`);
}
async function resetBackshopBakeArticle(articleNo, articleName){
  const today = berlinNow();
  if(!confirm(`Alle heutigen Nachback-Eingaben für „${articleName}" zurücksetzen?\n\nDie Einträge werden komplett gelöscht.`)) return;
  const r = await db.from("backshop_baked").delete().eq("market", markt()).eq("date", today.dateISO).eq("article_no", articleNo);
  if(r.error){ meldung("Zurücksetzen fehlgeschlagen: " + r.error.message, "fehler"); return; }
  await fetchBackshopBakedToday();
  renderBackshop();
}
async function resetBackshopBakeAll(){
  const today = berlinNow();
  if(!confirm(`Wirklich ALLE heutigen Nachback-Eingaben für ${markt()} (${formatDateDE(today.dateISO)}) zurücksetzen?\n\nDie Einträge aller Artikel werden komplett gelöscht.`)) return;
  const r = await db.from("backshop_baked").delete().eq("market", markt()).eq("date", today.dateISO);
  if(r.error){ meldung("Zurücksetzen fehlgeschlagen: " + r.error.message, "fehler"); return; }
  await fetchBackshopBakedToday();
  renderBackshop();
}

function renderBackshop(){
  const market = markt();
  const weekday = $("bkWochentag").value;
  const timeStr = $("bkZeit").value || "00:00";
  const morgen = backshopMode === "tomorrow";
  const e = berechneBackempfehlung({rows: backshopState.rows, weekday, timeStr, mode: backshopMode, search: $("bkSuche").value});
  const {currentHour, iso} = e;
  $("bkTitel").textContent = morgen ? "Für morgen auflegen" : "Backempfehlung heute";
  $("bkUnter").textContent = morgen
    ? "Diese Mengen sollten vor Ladenöffnung morgens schon aufgelegt sein."
    : "Empfehlungen für die nächsten Stunden auf Basis der bisherigen Verkaufsdaten.";
  $("bkKopfzeile").textContent = `${market} · ${weekday}, ${String(currentHour).padStart(2,"0")}:${timeStr.split(":")[1]||"00"} · Bezugs-KW ${iso.week}/${iso.year} · letzte ${BACKSHOP_WINDOW_WEEKS} Wochen (Halbwertszeit ${BACKSHOP_HALFLIFE_WEEKS} · +${Math.round((BACKSHOP_TREND_BOOST_FACTOR-1)*100)} % für die letzten ${BACKSHOP_TREND_BOOST_WEEKS} Wochen · Spitzen ausgeklammert · aktuelle Stunde anteilig)`;
  const summary = $("bkSumme"), content = $("bkInhalt");
  if(e.leer){
    summary.innerHTML = "";
    content.innerHTML = `<div class="bk-karte bk-hinweis">Für ${esc(market)} / ${esc(weekday)} liegen noch keine Verkaufsdaten vor.</div>`;
    return;
  }
  const {maxHour, minHour, visibleArticles, searchRaw} = e;
  const baked = backshopState.bakedToday || [];
  const totalBakedToday = baked.reduce((s, b) => s + (Number(b.qty) || 0), 0);
  summary.innerHTML = (morgen
    ? `<div class="bk-gross morgen"><div class="lbl">Für morgen auflegen</div><div class="val">~${Math.round(e.totalTomMorning)}</div>
        <div class="sub">${esc(e.tomorrowWeekday)} ${String(e.tomMorningFrom).padStart(2,"0")}:00 bis ${String(e.tomMorningTo).padStart(2,"0")}:59 · vor Ladenöffnung bereitstellen</div></div>`
    : `<div class="bk-gross"><div class="lbl">Nächste ${BACKSHOP_HORIZON_HOURS} Stunden</div><div class="val">~${Math.round(e.totalNext3)}</div><div class="sub">Stück · ${visibleArticles.length} Artikel</div></div>
       <div class="bk-gross"><div class="lbl">Heute noch insgesamt</div><div class="val">~${Math.round(e.totalToday)}</div><div class="sub">${String(currentHour).padStart(2,"0")}:00 bis ${String(maxHour).padStart(2,"0")}:59</div></div>`)
    + `<div class="bk-gross gebacken"><div class="lbl">Heute nachgebacken</div><div class="val">${totalBakedToday}</div><div class="sub">Stück · alle Artikel zusammen</div>
        ${totalBakedToday > 0 ? `<button class="bk-link rot" data-akt="alles-zurueck">Alle Eingaben von heute zurücksetzen</button>` : ""}</div>`;

  // Letztes Regalfoto (nur Anzeige): Zählung je Artikel nur, wenn das Foto von heute ist
  const foto = backshopState.foto, fz = foto ? berlinDatumZeit(foto.aufgenommen_am) : null;
  const fotoHeute = !!(fz && fz.dateISO === e.today.dateISO);
  const istByArt = {};
  if(fotoHeute && Array.isArray(foto.empfehlung)) foto.empfehlung.forEach(x => { if(x && x.sap_artnr != null && x.ist != null) istByArt[x.sap_artnr] = x.ist; });
  const offen = $("bkFoto") && $("bkFoto").open;
  let html = foto ? `<details class="bk-karte bk-foto" id="bkFoto"${offen ? " open" : ""}><summary>Letztes Regalfoto: ${esc(fz.text)} Uhr${fotoHeute ? "" : " (nicht von heute)"}</summary><div class="bk-fotos" id="bkFotoBilder"></div></details>` : "";

  const highlightTop10 = currentHour >= 16;
  if(visibleArticles.length === 0){
    content.innerHTML = html + `<div class="bk-karte bk-hinweis">${searchRaw ? `Keine Treffer für „${esc(searchRaw)}".` : "Keine Artikel mit erwartetem Restverkauf."}</div>`;
    if(offen) fotosZeigen();
    return;
  }
  farbenZuordnen(visibleArticles, backshopState.skzByVkArt);
  if(highlightTop10) html += `<div class="bk-top10hinweis">Top 10 ab 16 Uhr markiert – Schwerpunkt für die letzten Stunden und das Frühstück morgen.</div>`;

  if(ansicht === "tabelle"){
    const fromHour = Math.max(currentHour, minHour);
    let t = `<div class="bk-karte bk-tabwrap"><table class="bk-tab"><thead><tr><th>Artikel</th>${morgen ? `<th>Morgen früh</th>` : `<th>Nächste ${BACKSHOP_HORIZON_HOURS} h</th><th>Heute noch</th>`}`;
    for(let h = fromHour; h <= maxHour; h++) t += `<th>${String(h).padStart(2,"0")}</th>`;
    t += `</tr></thead><tbody>`;
    visibleArticles.forEach((a, idx) => {
      t += `<tr class="${highlightTop10 && idx < 10 ? "top10" : ""}"><td class="art"><span class="punkt bp-${esc(a._color)}"></span>${esc(a.article_name || a.article_no)}<br><span class="bk-klein">Art. ${esc(a.article_no)}${a.ean ? " · EAN " + esc(a.ean) : ""}</span></td>`;
      t += morgen ? `<td class="stark">${zahl(a.tomMorning)}</td>` : `<td class="stark naechste">${zahl(a.next3)}</td><td class="stark">${zahl(a.todayLeft)}</td>`;
      for(let h = fromHour; h <= maxHour; h++){
        const v = a.forecast[h] || 0;
        const cls = h === currentHour ? "jetzt" : (h < currentHour + BACKSHOP_HORIZON_HOURS ? "naechste" : "");
        t += `<td class="${cls}">${v < 0.1 ? "" : zahl(v)}</td>`;
      }
      t += `</tr>`;
    });
    content.innerHTML = html + t + `</tbody></table></div>`;
    if(offen) fotosZeigen();
    return;
  }

  // Karten: gebackene Mengen je Artikel; bakedQtyCount[artno][qty] = wie oft genau dieser Wert getippt wurde
  const bakedByArt = {}, bakedQtyCount = {};
  baked.forEach(b => {
    const q = Number(b.qty) || 0;
    bakedByArt[b.article_no] = (bakedByArt[b.article_no] || 0) + q;
    if(!bakedQtyCount[b.article_no]) bakedQtyCount[b.article_no] = {};
    bakedQtyCount[b.article_no][q] = (bakedQtyCount[b.article_no][q] || 0) + 1;
  });
  const top10Set = new Set();
  if(highlightTop10) visibleArticles.slice(0, 10).forEach(a => top10Set.add(a.article_no));
  const sortMode = $("bkSortierung").value || "amount";
  let renderedGroups;
  if(sortMode === "backprogramm"){
    const grouped = {};
    visibleArticles.forEach(a => { const k = a._color || "auftau"; (grouped[k] = grouped[k] || []).push(a); });
    renderedGroups = Object.keys(grouped).sort((a,b) => backshopColorOrder(a) - backshopColorOrder(b)).map(color => ({color, items: grouped[color]}));
  } else {
    renderedGroups = [{color: null, items: visibleArticles}];
  }
  const fachMap = backshopState.fach || {};
  renderedGroups.forEach(group => {
    if(group.color !== null){
      const lbl = backshopColorLabel(group.color);
      html += `<div class="bk-gruppe bp-${esc(group.color)} ${esc(lbl.cls)}"><span>${esc(ohneZeichen(lbl.title))}</span><span class="anz">${group.items.length} Artikel</span></div>`;
    }
    html += `<div class="bk-raster">`;
    group.items.forEach(a => {
      const gebacken = bakedByArt[a.article_no] || 0;
      const bp = a._color || "auftau";
      const faecher = fachMap[a.article_no];
      html += `<article class="bk-art bp-${esc(bp)} ${top10Set.has(a.article_no) ? "top10" : ""}" data-art="${esc(a.article_no)}" data-name="${esc(a.article_name || a.article_no)}">
        <div class="kopf"><span class="marke bp-${esc(bp)}">${esc(ohneZeichen(backshopColorLabel(bp).title))}</span>${faecher ? `<span class="fach">Fach ${esc(faecher.join(" / "))}</span>` : ""}${istByArt[a.article_no] != null ? `<span class="fach">Foto ${esc(fz.zeit)}: ${esc(istByArt[a.article_no])} im Regal</span>` : ""}</div>
        <div class="name">${esc(a.article_name || a.article_no)}</div>
        <div class="bk-klein">Art. ${esc(a.article_no)}${a.ean ? " · EAN " + esc(a.ean) : ""}</div>
        <div class="summen">${morgen
          ? `<div><div class="lbl">Morgen früh</div><div class="val">${zahl(a.tomMorning)}</div></div>`
          : `<div><div class="lbl">Nächste ${BACKSHOP_HORIZON_HOURS} h</div><div class="val">${zahl(a.next3)}</div></div><div><div class="lbl">Heute noch</div><div class="val zweit">${zahl(a.todayLeft)}</div></div>`}</div>
        <div class="stunden">`;
      for(let h = currentHour; h <= maxHour; h++){
        const v = a.forecast[h] || 0;
        const cls = h === currentHour ? "jetzt" : (h < currentHour + BACKSHOP_HORIZON_HOURS ? "naechste" : "");
        html += `<div class="std ${cls}"><div>${String(h).padStart(2,"0")}</div><strong>${v < 0.1 ? "–" : zahl(v)}</strong></div>`;
      }
      html += `</div>
        <div class="backen">
          <div class="titel"><span>Gebacken vermerken</span><span class="zaehler">Heute: ${gebacken} St.</span></div>
          <div class="knoepfe">${BACKSHOP_BAKE_OPTIONS.map(q => {
            const cnt = (bakedQtyCount[a.article_no] || {})[q] || 0;
            return `<button class="bk-back${cnt > 0 ? " bestaetigt" : ""}" data-akt="backen" data-menge="${q}">+${q}${cnt > 0 ? `<span class="mal">×${cnt}</span>` : ""}</button>`;
          }).join("")}</div>
          ${gebacken > 0 ? `<div class="zurueck"><button class="bk-link" data-akt="rueckgaengig">Letzte Eingabe rückgängig</button><button class="bk-link rot" data-akt="artikel-zurueck">Alles für diesen Artikel zurücksetzen</button></div>` : ""}
        </div>
      </article>`;
    });
    html += `</div>`;
  });
  content.innerHTML = html;
  if(offen) fotosZeigen();
}

async function start(){
  adresseAnwenden();
  window.addEventListener("popstate", adresseAnwenden);
  window.addEventListener("hashchange", adresseAnwenden);
  // Knöpfe innerhalb der Seite ohne Neuladen, jede Stufe bekommt ihren Eintrag für die Zurück-Taste
  document.addEventListener("click", ev => {
    const a = ev.target.closest('a[href^="baeckerei.html"]');
    if(!a || a.target || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    const u = new URL(a.href);
    ev.preventDefault();
    history.pushState(null, "", location.pathname + u.search + u.hash);
    adresseAnwenden();
  });
  const [{createClient}, cfg, al] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"),
    import("./config.js"),
    import("./auflegen.js")
  ]);
  auflegen = al;
  // Ohne Anmeldung: keine Sitzung speichern, Zugriff als anon
  db = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false}});
  $("bkMaerkte").innerHTML = BACKSHOP_MARKETS.map(m => `<button class="bk-seg" data-markt="${esc(m)}">${esc(m)}</button>`).join("");
  $("bkWochentag").innerHTML = WEEKDAYS_DE_ORDERED.map(d => `<option>${d}</option>`).join("");
  jetztSetzen();
  document.addEventListener("click", ev => {
    const k = ev.target.closest("[data-markt],[data-akt]");
    if(!k) return;
    if(k.dataset.markt){ marktSetzen(k.dataset.markt); return; }
    const karte = k.closest("[data-art]"), art = karte && karte.dataset.art;
    switch(k.dataset.akt){
      case "backen": recordBackshopBake(art, Number(k.dataset.menge), k); break;
      case "rueckgaengig": undoLastBackshopBake(art); break;
      case "artikel-zurueck": resetBackshopBakeArticle(art, karte.dataset.name); break;
      case "alles-zurueck": resetBackshopBakeAll(); break;
      case "heute": modusSetzen("heute"); break;
      case "morgen": modusSetzen("morgen"); break;
      case "jetzt": resetBackshopToNow(); break;
      case "neu": loadBackshop(); break;
      case "reiter-back": reiterSetzen("back"); break;
      case "reiter-bestell": reiterSetzen("bestell"); break;
      case "bestell-neu": loadBestellung(); break;
      case "karten": case "tabelle":
        ansicht = k.dataset.akt;
        $("bkAnsKarten").classList.toggle("aktiv", ansicht === "karten");
        $("bkAnsTabelle").classList.toggle("aktiv", ansicht === "tabelle");
        renderBackshop(); break;
    }
  });
  $("bkWochentag").addEventListener("change", () => { folgtJetzt = false; renderBackshop(); });
  $("bkZeit").addEventListener("change", () => { folgtJetzt = false; renderBackshop(); });
  $("bkSortierung").addEventListener("change", renderBackshop);
  $("bkSuche").addEventListener("input", renderBackshop);
  $("bkVerfahren").addEventListener("change", ev => { try{ localStorage.setItem("ls_backshopVerfahren", ev.target.value); }catch(e){} backshopVerfahrenAnwenden(); });
  $("bkBestellReichweite").addEventListener("change", renderBestellung);
  $("bkBestellFilter").addEventListener("change", renderBestellung);
  $("bkBestellSuche").addEventListener("input", renderBestellung);
  document.addEventListener("toggle", ev => { if(ev.target.id === "bkFoto" && ev.target.open) fotosZeigen(); }, true);
  // Tablet läuft den ganzen Tag: Uhrzeit minütlich nachführen, solange nichts von Hand eingestellt ist
  setInterval(async () => {
    if(!folgtJetzt || backshopMode !== "today" || document.hidden || ansichtAusAdresse() !== "back") return;
    if(document.activeElement && document.activeElement.id === "bkSuche") return;
    jetztSetzen();
    if(backshopState.bakedDate !== berlinNow().dateISO || new Date().getMinutes() % 5 === 0) await fetchBackshopBakedToday();
    renderBackshop();
  }, 60000);
  adresseAnwenden();
}
if(typeof document !== "undefined"){
  // Nur auf der Bäckerei-Seite starten: baeckerei_upload.js bindet diese Datei auch auf anderen Seiten ein (nur Rechenfunktionen)
  const los = () => document.getElementById("bkMaerkte") && start().catch(e => {
    startFehler = `<div class="bk-karte bk-hinweis fehler" role="alert">Die Seite konnte nicht gestartet werden. Bitte prüfen Sie das WLAN und laden Sie die Seite neu.<br><span class="bk-klein">${esc(e.message || e)}</span></div>`;
    for(const id of ["bkInhalt", "bkBestellInhalt", "bkAuflegen"]){ const c = document.getElementById(id); if(c) c.innerHTML = startFehler; }
  });
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", los); else los();
}
