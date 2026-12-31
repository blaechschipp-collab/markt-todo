/* Leitstand – Bäckerei: Auflegeplan (30.12.2026), Rechenweg ohne Browser. Prüfung: test/auflegeplan.test.mjs
   Benedikt 30.12.2026 15:39: "mache hier den Auflegeplan. Diesen machen wir digital." · 15:41: "Passe die Mengen an, sodass wir immer volle Bleche
   morgens auflegen. Wenn nur aufgetaut, dann auch einzelstück". Vorlage: 46_Backshop_Kamera/Aufsetzplan_Backshop.pdf vom 28.12.2026.
   Was morgens aufgelegt wird, reicht bis 12 Uhr. Danach gilt Backen um 11 und um 15 Uhr.
   1. Bedarf je Artikel: Durchschnitt der Verkäufe vor 12 Uhr am gleichen Wochentag, letzte 8 passende Wochen, kaufmännisch gerundet.
   2. Je Backprogramm volle Bleche: aufrunden, nur bei höchstens einem Viertel Blech Überstand abrunden, nie unter ein Blech.
      Ausnahme (Benedikt 31.12.2026 10:18: "wenn wir am Tag weniger als 1 Blech verkaufen, bitte immer nur Stück backen"): Verkauft ein Backprogramm am
      ganzen Wochentag im Durchschnitt weniger als ein Blech, wird nur der Bedarf in Stück aufgelegt.
   3. Auftauware und Partykranz stückweise. Was sich nicht zuordnen lässt, steht unter "Bitte selbst prüfen" und wird nicht mitgerechnet. */
import { isWorkingDay, nextWorkingDayISO, isoWeekOf, artikelToBackprogramm } from "./baeckerei.js";

export const WOCHEN = 8, SUCHWOCHEN = 16, MINDESTENS = 4, ALT_TAGE = 35, BIS_STUNDE = 12, HEUTE_BIS = 10;
export const PROGRAMME = [
  { key: "broetchen", name: "Brötchen", jeBlech: 12 },
  { key: "lauge_hellgruen", name: "Laugengebäck", jeBlech: 12 },
  { key: "lauge_dunkelgruen", name: "Laugenzopf", jeBlech: 12 },
  { key: "croissants", name: "Croissants und Snacks", jeBlech: 12 },
  { key: "baguette", name: "Baguettes", jeBlech: 5 }                          /* Benedikt 28.12.2026 13:29: "Baguettes 5, Laugenkranz 6" */
];
const PARTYKRANZ = "2464199005", PLAETZE = { "1196215003": 2 };              /* Laugenkranz: 6 je Blech, belegt also zwei Plätze */
/* Klartextnamen wie im Aufsetzplan vom 28.12.2026 */
export const NAMEN = {
  "2330982007": "Weizenbrötchen", "2396638003": "Doppelsemmel", "1616200000": "Crossi Potato hell", "2224990004": "Kaiserbrötchen", "1616225009": "Crossi Potato dunkel",
  "2396741008": "Weltmeisterbrötchen", "2396584007": "Kürbiskernbrötchen", "2396715009": "Sonnenblumenbrötchen", "3426561007": "Toskanabrötchen", "2707642008": "Dinkelbrötchen",
  "3971810001": "Laugenbrezel", "2396676005": "Laugenstange", "2833124003": "Laugenstange mit Käse", "4976768009": "Laugenecke", "1196215003": "Laugenkranz", "4651681007": "Laugenzopf",
  "6010761003": "Franzbrötchen", "7016884006": "Schokobrötchen", "2396594004": "Buttercroissant", "3517088002": "Nuss-Nougat-Croissant", "2835358000": "Laugencroissant",
  "6575758009": "Flammkuchen-Donut", "6219927006": "Apfeldreieck", "3517105006": "Käse-Schinken-Croissant", "6010269002": "Bienenstichplunder", "2835380007": "Spinat-Käse-Schiffchen",
  "5801307008": "Hähnchendöner", "7181971002": "Pizza Salami", "5805921000": "Vanillestange", "7259990005": "Flammkuchen-Snack",
  "3841144001": "Rustikales Baguette", "2699582007": "Weizenbaguette 400 g", "2396657004": "Weizenbaguette 250 g", "3893647006": "Zwiebelbaguette", "2464199005": "Partykranz",
  "4139344006": "Berliner", "6215275000": "Puddingbrezel", "5805928001": "Johannisbeer-Streuseltaler", "7270948001": "Winter-Donut", "2860326009": "Donut Vollschokolade", "6117827002": "Pinky Donut",
  "7374440003": "Dots Lotus", "4056192003": "Pizza Margherita", "6849826009": "Berliner, Packung mit 6", "6028452003": "Quarkbällchen", "7377367008": "Donut Franzstyle", "6343063003": "Brioche-Brötchen"
};
/* Eigene Ware am Regalplatz. Quelle: ls_backshop_regalplan (Etiketten 24.12.2026) ohne Ware der Bäckerei, in Billigheim-Ingenheim dazu die zwei Donuts, die
   am 30.12.2026 am Tablet im Fach bestätigt wurden (ls_backshop_fach). Die Tabellen sind ohne Anmeldung nicht lesbar, deshalb steht die Liste hier.
   Kommt ein Artikel neu ins Regal, erscheint er unter "Bitte selbst prüfen", bis er hier eingetragen ist. */
const BEIDE = ["2330982007", "2396638003", "1616200000", "2224990004", "1616225009", "2396741008", "2396584007", "2396715009", "3426561007", "2707642008", "3971810001", "2396676005", "2833124003",
  "4976768009", "1196215003", "4651681007", "6010761003", "7016884006", "2396594004", "3517088002", "2835358000", "6219927006", "3517105006", "5801307008", "7181971002", "5805921000", "7259990005",
  "3841144001", "2699582007", "2396657004", "3893647006", "2464199005", "4139344006", "6215275000", "2860326009", "6117827002"];
export const AM_REGAL = {
  "Billigheim-Ingenheim": [...BEIDE, "6575758009", "6010269002", "2835380007", "5805928001", "7270948001", "4056192003"],
  "Steinfeld": [...BEIDE, "7374440003", "7377367008"]
};
/* Der Name allein reicht artikelToBackprogramm hier nicht. Werte aus der Farbzuordnung des Ordersatzes (app_settings, ordersatz_color_map). */
const PROGRAMM_FEST = { "6219927006": "croissants", "6010269002": "croissants", "2396657004": "baguette", "5805928001": "auftau", "7377367008": "auftau" };
/* Bekannt und nicht Teil des Plans: Pizzazunge und Laugenzunge liegen nicht im Backshop-Regal (ls_backshop_verkauf), "SUM." ist eine Sammelnummer der Kasse */
const NICHT_IM_PLAN = new Set(["4442014001", "4442015004", "1487504003", "6849826009"]);        /* Berliner, Packung mit 6: taut der Markt selbst auf (Benedikt 31.12.2026 10:19) */
const EINZELN_BACKEN = new Set(["4056192003"]);                               /* Pizza Margherita: backen, nur nach Stück (Benedikt 31.12.2026 10:19) */

/* null = unbekannt, das ist hier NICHT Auftauware */
const ohneUmlaut = s => String(s || "").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
export const programmVon = (nr, name) => PROGRAMM_FEST[nr] || artikelToBackprogramm(name) || artikelToBackprogramm(ohneUmlaut(NAMEN[nr])) || null;      // zuletzt der Klartextname, falls die Kasse den Artikel umbenennt
export const nameVon = (nr, name) => NAMEN[nr] || String(name || nr).replace(/^G&G /, "");
const runden = x => Math.floor(x + 0.5 + 1e-9);

// ---- Kalender ------------------------------------------------------------------
const TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const plusTage = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const wochentag = iso => TAGE[(new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7];
const mmtt = iso => iso.slice(5);
/* Feiertag, Heiligabend und Silvester sind keine normalen Verkaufstage und zählen im Durchschnitt nicht mit */
export const normalerTag = iso => isWorkingDay(iso) && !["12-24", "12-31"].includes(mmtt(iso));
/* Zwei Tage zur Wahl: heute und der nächste Verkaufstag. vorwahl: vor 10 Uhr heute, danach der nächste */
export function tagWahl(heuteISO, stunde) {
  if (!isWorkingDay(heuteISO)) { const a = nextWorkingDayISO(heuteISO); return { tage: [a, nextWorkingDayISO(a)], vorwahl: a }; }
  const n = nextWorkingDayISO(heuteISO);
  return { tage: [heuteISO, n], vorwahl: stunde < HEUTE_BIS ? heuteISO : n };
}
export function tagHinweis(iso) {
  if (mmtt(iso) === "12-24" || mmtt(iso) === "12-31") return `${mmtt(iso) === "12-24" ? "Heiligabend" : "Silvester"}: Der Plan rechnet mit einem normalen ${wochentag(iso)}. Bitte passen Sie die Mengen an.`;
  const frei = d => wochentag(d) !== "Sonntag" && !isWorkingDay(d);
  if (frei(plusTage(iso, 1))) return `Am nächsten Tag ist Feiertag. Der Plan rechnet mit einem normalen ${wochentag(iso)}. Bitte passen Sie die Mengen an.`;
  if (frei(plusTage(iso, -1))) return `Am Tag davor war Feiertag. Der Plan rechnet mit einem normalen ${wochentag(iso)}. Bitte passen Sie die Mengen an.`;
  return "";
}
/* Welche Kalenderwochen geladen werden: [{jahr, von, bis}] */
export function ladeFenster(heuteISO) {
  const f = {};
  for (let i = 0; i <= SUCHWOCHEN; i++) { const w = isoWeekOf(plusTage(heuteISO, -7 * i)), x = f[w.year] = f[w.year] || { jahr: w.year, von: w.week, bis: w.week }; x.von = Math.min(x.von, w.week); x.bis = Math.max(x.bis, w.week); }
  return Object.values(f).sort((a, b) => a.jahr - b.jahr);
}

// ---- Volle Bleche ----------------------------------------------------------------
/* artikel: [{nr, bedarf ≥ 1, plaetze}]. Gibt {bleche, menge: {nr: Stück}} zurück, die Plätze gehen immer genau auf. */
export function aufBleche(artikel, jeBlech) {
  if (!artikel.length) return { bleche: 0, menge: {} };
  const p = a => a.plaetze || 1, summe = l => l.reduce((s, a) => s + p(a) * a.bedarf, 0), gesamt = summe(artikel);
  const voll = Math.floor(gesamt / jeBlech), rest = gesamt - voll * jeBlech;
  let bleche = Math.max(1, rest > 0 && rest * 4 > jeBlech ? voll + 1 : voll);
  if (artikel.reduce((s, a) => s + p(a), 0) > bleche * jeBlech) bleche++;                 // jeder Artikel mit Bedarf bleibt mindestens einmal drauf
  const plaetze = bleche * jeBlech, menge = Object.fromEntries(artikel.map(a => [a.nr, a.bedarf]));
  // anteilig: Der Artikel, der am weitesten von seinem Anteil an den vollen Blechen weg ist, kommt zuerst dran, bei Gleichstand der größere Bedarf
  let offen = plaetze - gesamt;
  while (offen !== 0) {
    const zu = offen > 0, moeglich = artikel.filter(a => p(a) <= Math.abs(offen) && (zu || menge[a.nr] > 1));
    if (!moeglich.length) break;
    const abstand = a => (a.bedarf * plaetze / gesamt - menge[a.nr]) * (zu ? 1 : -1);
    const a = moeglich.reduce((x, y) => { const d = abstand(y) - abstand(x); return d > 1e-9 || (Math.abs(d) <= 1e-9 && y.bedarf > x.bedarf) ? y : x; });
    menge[a.nr] += zu ? 1 : -1; offen -= (zu ? 1 : -1) * p(a);
  }
  // Rest ein Platz und nur noch Laugenkränze beweglich: einen Kranz weniger, dafür einen Einzelnen mehr (oder umgekehrt)
  if (offen !== 0) {
    const kranz = artikel.find(a => p(a) === 2 && (offen > 0 || menge[a.nr] > 1)), einzeln = artikel.find(a => p(a) === 1);
    if (kranz && einzeln) { if (offen > 0) { menge[einzeln.nr] += offen; } else { menge[kranz.nr]--; menge[einzeln.nr] += 2 + offen; } offen = 0; }
  }
  if (offen !== 0) throw new Error("Die Bleche gehen nicht auf");
  return { bleche, menge };
}

// ---- Plan ------------------------------------------------------------------------
const FEHLT = { leer: "Es sind keine Verkaufsdaten da.", alt: "Die Verkaufsdaten sind zu alt.", wenig: "Es sind zu wenige Verkaufsdaten da." };
/* rows: Zeilen aus backshop_sales (market, article_no, article_name, year, iso_week, weekday, hour, menge) */
export function berechnePlan({ rows, markt, zielISO, heuteISO }) {
  const tag = wochentag(zielISO), schluessel = (j, w) => j * 100 + Number(w);
  const ganzerTag = (rows || []).filter(r => r.market === markt), eigene = ganzerTag.filter(r => r.hour < BIS_STUNDE);
  if (!eigene.length) return { ok: false, grund: FEHLT.leer };
  const erste = {}, letzte = {}, namen = {}, wochenDa = new Set(), tagWochen = new Set(), summe = {};
  for (const r of eigene) {
    const k = schluessel(r.year, r.iso_week), nr = String(r.article_no);
    wochenDa.add(k); if (!(erste[nr] <= k)) erste[nr] = k; if (!(letzte[nr] >= k)) { letzte[nr] = k; namen[nr] = r.article_name; }
    if (r.weekday === tag) { tagWochen.add(k); (summe[nr] = summe[nr] || {})[k] = (summe[nr][k] || 0) + (Number(r.menge) || 0); }
  }
  // die letzten acht gleichen Wochentage mit Daten, ohne Feiertag, Heiligabend und Silvester
  const wochen = [], ausgelassen = [];
  for (let d = plusTage(zielISO, -7), i = 0; i <= SUCHWOCHEN && wochen.length < WOCHEN; d = plusTage(d, -7), i++) {
    if (d >= heuteISO) continue;                                                            // heute ist noch nicht vollständig
    const w = isoWeekOf(d), k = schluessel(w.year, w.week);
    if (!normalerTag(d)) { ausgelassen.push({ datum: d, woche: w.week }); continue; }
    if (tagWochen.has(k)) wochen.push({ datum: d, jahr: w.year, woche: w.week, k });
  }
  if (!wochen.length) return { ok: false, grund: FEHLT.leer };
  if (wochen[0].datum < plusTage(heuteISO, -ALT_TAGE)) return { ok: false, grund: FEHLT.alt + ` Die letzten sind vom ${wochen[0].datum.split("-").reverse().join(".")}.` };
  if (wochen.length < MINDESTENS) return { ok: false, grund: FEHLT.wenig + ` Für ${tag} gibt es nur ${wochen.length === 1 ? "einen Tag" : wochen.length + " Tage"}.` };
  const alleWochen = [...wochenDa].sort((a, b) => a - b);
  // Neue Artikel: nur die Wochen seit dem ersten Verkauf (so auch im Aufsetzplan vom 28.12.2026)
  const schnitt = nr => {
    const zaehlt = wochen.filter(w => erste[nr] === alleWochen[0] || w.k >= erste[nr]);
    return zaehlt.length ? Math.max(0, zaehlt.reduce((s, w) => s + ((summe[nr] || {})[w.k] || 0), 0) / zaehlt.length) : 0;
  };
  // Durchschnitt am ganzen Tag (alle Stunden), nur für die Frage "weniger als ein Blech?"
  const tagSumme = {};
  for (const r of ganzerTag) if (r.weekday === tag) { const nr = String(r.article_no), k = schluessel(r.year, r.iso_week); (tagSumme[nr] = tagSumme[nr] || {})[k] = (tagSumme[nr][k] || 0) + (Number(r.menge) || 0); }
  const amTag = nr => {
    const zaehlt = wochen.filter(w => erste[nr] === alleWochen[0] || w.k >= erste[nr]);
    return zaehlt.length ? Math.max(0, zaehlt.reduce((s, w) => s + ((tagSumme[nr] || {})[w.k] || 0), 0) / zaehlt.length) : 0;
  };
  const zeile = nr => { const x = schnitt(nr); return { nr, name: nameVon(nr, namen[nr]), schnitt: x, bedarf: runden(x) }; };
  const gruppen = {}, auftau = [], einzeln = [], pruefen = []; let partykranz = null;
  const amRegal = new Set(AM_REGAL[markt] || []);
  for (const nr of amRegal) {
    if (!namen[nr]) continue;
    const a = zeile(nr); if (!a.bedarf) continue;
    const key = programmVon(nr, namen[nr]);
    if (nr === PARTYKRANZ) partykranz = { ...a, menge: a.bedarf };
    else if (EINZELN_BACKEN.has(nr)) einzeln.push({ ...a, menge: a.bedarf });
    else if (key === "auftau") auftau.push({ ...a, menge: a.bedarf });
    else if (PROGRAMME.some(p => p.key === key)) (gruppen[key] = gruppen[key] || []).push({ ...a, plaetze: PLAETZE[nr] || 1 });
    else pruefen.push({ ...a, grund: "Backen oder auftauen ist nicht geklärt" });
  }
  // Nicht eingeordnete Ware nur nennen, wenn sie zuletzt wirklich lief: mindestens drei Stück in den letzten zwei Wochen, sonst ist es ein Einzelverkauf
  const zuletzt = new Set(alleWochen.slice(-2)), stueck = {};
  for (const r of eigene) if (zuletzt.has(schluessel(r.year, r.iso_week))) stueck[r.article_no] = (stueck[r.article_no] || 0) + (Number(r.menge) || 0);
  for (const nr of Object.keys(namen)) {
    if (amRegal.has(nr) || NICHT_IM_PLAN.has(nr) || !(stueck[nr] >= 3)) continue;
    const a = zeile(nr); if (a.bedarf) pruefen.push({ ...a, grund: "kein fester Regalplatz" });
  }
  const groesse = (a, b) => b.menge - a.menge || b.schnitt - a.schnitt || a.name.localeCompare(b.name, "de");
  const programme = PROGRAMME.filter(p => gruppen[p.key]).map(p => {
    const verkauf = gruppen[p.key].reduce((s, a) => s + a.plaetze * amTag(a.nr), 0), stueckweise = verkauf < p.jeBlech - 1e-9;
    const { bleche, menge } = stueckweise ? { bleche: 0, menge: Object.fromEntries(gruppen[p.key].map(a => [a.nr, a.bedarf])) } : aufBleche(gruppen[p.key], p.jeBlech), artikel = gruppen[p.key].map(a => ({ ...a, menge: menge[a.nr] })).sort(groesse);
    return { ...p, bleche, stueckweise, verkauf, artikel, bedarf: artikel.reduce((s, a) => s + a.bedarf, 0), stueck: artikel.reduce((s, a) => s + a.menge, 0), plaetzeBedarf: artikel.reduce((s, a) => s + a.bedarf * a.plaetze, 0) };
  });
  return { ok: true, markt, ziel: zielISO, tag, wochen, ausgelassen, programme, partykranz, einzeln: einzeln.sort(groesse), auftau: auftau.sort(groesse), pruefen: pruefen.sort((a, b) => b.bedarf - a.bedarf || a.name.localeCompare(b.name, "de")),
    bleche: programme.reduce((s, p) => s + p.bleche, 0) };
}
