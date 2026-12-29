/* Leitstand – Zahlenseiten wie in meinMarkt: Zeitraumwahl, Top/Flop mit Filtern, Verlaufskurven, Wochenmuster im Bestand.
   Vorbild (markt-todo.html): MEP_ZEITRAEUME Z. 9037 · mepKachelKennzahlen Z. 12036 · mepZeigeKennzahlen/mepLinie Z. 11834 ·
   mepBestandMuster/mepKachelBestand Z. 10443 · mepKachelTopFlop Z. 12602 · mepKachelScanquote Z. 11054.
   Daten:  ls_seite_z(p_seite, p_markt, p_bereich, p_zeitraum) – fehlt sie, bleibt ls_seite (ohne Zeitraumwahl)
           ls_zahlen_tf(…)  ·  ls_zahlen_verlauf(p_markt, p_bereich)
   Die Helfer der Oberfläche kommen aus app.js (h, knopf, kopf, zurueck, ruf, ladeAnzeige) samt zeigeSeite für die gemeinsame Tafel-Darstellung.
   Kurven und Balken sind schlichtes SVG ohne fremde Bibliothek. */
import { LIEFERTAGE } from './zahlen_liefertage.js';

export const SEITEN = ['kenn', 'span', 'scan', 'best', 'tf', 'ums'];
const MIT_ZEITRAUM = ['kenn', 'span', 'scan', 'best'];
export const ZEITRAEUME = [['woche', 'letzte Woche'], ['monat', 'letzter Monat'], ['quartal', 'letztes Quartal'], ['jahr', 'laufendes Jahr']];
export const TF_KENNZAHLEN = [['umsatz', 'Umsatz', true], ['menge', 'Menge', true], ['nettoertrag', 'Nettoertrag', true], ['abschrift', 'Abschrift', false]];
export const TF_SICHTBAR = 8, TF_GRENZE = 2000, TF_KLEIN = 250;
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const liste = (x) => (Array.isArray(x) ? x : []);

/* Auswahl bleibt beim Wechsel zwischen den Seiten stehen – wie in meinMarkt: ein Zeitraum für alle Kacheln (Standard laufendes Jahr),
   Top/Flop mit eigener Wahl (Standard: letzte Woche, Penner nach Abschrift). */
const zustand = { zeitraum: 'jahr', kurve: 13,
  tf: { zeitraum: 'woche', richtung: 'flop', kennzahl: 'abschrift', mass: 'anteil', abteilung: '', regal: '', alle: false } };

/* ---------- reine Logik (mit node prüfbar, test/zahlen.test.mjs) ---------- */
export function zahl(n, stellen) {
  const x = Number(n);
  return n == null || n === '' || isNaN(x) ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: stellen || 0, maximumFractionDigits: stellen || 0 });
}
export const euro = (n) => (n == null || isNaN(Number(n)) ? '–' : zahl(n, 0) + ' €');
export const prozent = (n, stellen) => (n == null || isNaN(Number(n)) ? '–' : zahl(n, stellen == null ? 1 : stellen) + ' %');
export const datum = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; };
export const sicher = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const zeitraumGueltig = (id) => ZEITRAEUME.some((z) => z[0] === id);

/* Wochenmuster des Bestands – Rechenweg von mepBestandMuster. zeilen: je Markt und Abteilung die Summen je Wochentag (Mo…So) aus ls_seite_z. */
export function wochenmuster(zeilen, von, bis, vorgaben) {
  const vg = vorgaben || LIEFERTAGE;
  const wochen = Math.max(1, (Date.parse(bis) - Date.parse(von)) / 86400000 / 7) || 1;
  const z7 = (a) => { const r = liste(a).map((v) => Number(v) || 0); while (r.length < 7) r.push(0); return r; };
  return liste(zeilen).map((a) => {
    let summe = z7(a.summe), anzahl = z7(a.anzahl), zug = z7(a.zug), zugN = z7(a.zugN), zugT = z7(a.zugT);
    /* Sonntag zählt, wenn er regelmäßig vorkommt (Dorfläden, Leergut, Sammelbuchungen). meinMarkt nimmt ihn schon bei einer einzigen Sonntagszeile –
       inzwischen haben auch die Vollsortimenter einzelne Sonntagsbuchungen (1 im Jahr), die sonst einen leeren siebten Tag und einen um 1/7 zu hohen Wochenabgang ergäben. */
    const tage = anzahl[6] > 3 && anzahl[6] >= 0.25 * Math.max(...anzahl.slice(0, 6)) ? 7 : 6;
    if (tage === 6) { summe = summe.slice(0, 6); anzahl = anzahl.slice(0, 6); zug = zug.slice(0, 6); zugN = zugN.slice(0, 6); zugT = zugT.slice(0, 6); }
    const mittel = summe.map((s, i) => (anzahl[i] ? s / anzahl[i] : null));
    const zugang = zug.map((s, i) => (zugN[i] ? s / zugN[i] : 0));
    const lauf = []; let k = 0; mittel.forEach((v) => { k += (v || 0); lauf.push(k); });
    const bestand = Number(a.bestandN) ? Number(a.bestand) / Number(a.bestandN) : null;
    const tagesabgang = Number(a.abgangN) ? Number(a.abgang) / Number(a.abgangN) : null;
    const v = vg[a.markt + '|' + a.abteilung] || null;
    const gemessen = Math.min(tage, Math.max(1, zugT.reduce((s, x) => s + x, 0) / wochen));
    const liefertage = v ? v[0] : gemessen, art = v ? (v[1] || 'lieferung') : 'gemessen';
    const sammel = art !== 'lieferung' && art !== 'gemessen';
    const traegt = Math.ceil(7 / liefertage), abTag = Math.min(tage - 1, Math.max(1, traegt));
    const rest = lauf.slice(abTag);
    const ueberhang = rest.length ? Math.max(0, rest.reduce((s, x) => s + Math.max(0, x), 0) / rest.length) : 0;
    const wochenabgang = (tagesabgang || 0) * tage;
    const potenzial = (sammel || !(wochenabgang > 0)) ? null : ueberhang * 100 / wochenabgang;
    const aufbau = mittel.indexOf(Math.max(...mittel.map((x) => (x == null ? -1e9 : x))));
    const abbau = mittel.indexOf(Math.min(...mittel.map((x) => (x == null ? 1e9 : x))));
    let reichweite = null, reichGrund = '';
    if (a.bestand_ende != null && a.reichweite_tage != null) {
      if (Number(a.bestand_ende) < 0) reichGrund = 'Bestand rechnerisch negativ';
      else { reichweite = Number(a.reichweite_tage); if (reichweite > 90) reichGrund = 'unplausibel hoch'; }
    }
    return { markt: a.markt, abteilung: a.abteilung, frische: !!a.frische, tage, mittel, lauf, zugang, anzahl, bestand, tagesabgang, liefertage, art, sammel,
      vorgabe: !!v, traegt, ueberhang, potenzial, aufbau, abbau, reichweite, reichGrund, bestandEnde: a.bestand_ende == null ? null : Number(a.bestand_ende),
      kritisch: aufbau <= 1 && abbau >= 4, spanne: Math.max(...lauf) - Math.min(...lauf) };
  }).filter((a) => a.anzahl.some((n) => n > 3) && a.art !== 'auslaufend')
    .sort((a, b) => (b.potenzial == null ? -1 : b.potenzial) - (a.potenzial == null ? -1 : a.potenzial));
}
export const reichweiteTon = (frische, tage) => (tage == null ? 'm' : frische ? (tage > 4 ? 'r' : tage > 2.5 ? 'y' : 'g') : (tage > 21 ? 'r' : tage > 14 ? 'y' : 'g'));
export const potenzialTon = (p) => (p == null ? 'm' : p > 40 ? 'r' : p > 20 ? 'y' : 'g');

/* Liniengrafik als SVG-Text. reihen: [{werte:[zahl|null], farbe, gestrichelt, name}], beschriftung je Punkt. Lücken (null) unterbrechen die Linie. */
export function linienSvg(reihen, beschriftung, titel, einheit) {
  const alle = reihen.flatMap((r) => r.werte).filter((v) => v != null && isFinite(v));
  if (alle.length < 2) return '';
  const n = Math.max(...reihen.map((r) => r.werte.length));
  let max = Math.max(...alle), min = Math.min(...alle);
  if (max === min) { max += 1; min -= 1; }
  const B = 860, H = 200, pl = 58, pr = 14, pt = 16, pb = 28;
  const px = (i) => pl + (n > 1 ? i * (B - pl - pr) / (n - 1) : 0), py = (v) => H - pb - ((v - min) / (max - min)) * (H - pt - pb);
  const kurz = (v) => (Math.abs(v) >= 10000 ? zahl(v / 1000, 0) + ' T' : zahl(v, Math.abs(v) < 100 ? 1 : 0)) + (einheit || '');
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + B + ' ' + H + '" class="zl-kurve" role="img" aria-label="' + sicher(titel) + '">';
  if (min < 0 && max > 0) s += '<line x1="' + pl + '" y1="' + py(0).toFixed(1) + '" x2="' + (B - pr) + '" y2="' + py(0).toFixed(1) + '" class="zl-null"/>';
  s += '<text x="' + (pl - 6) + '" y="' + (py(max) + 4).toFixed(1) + '" class="zl-achse" text-anchor="end">' + sicher(kurz(max)) + '</text>';
  s += '<text x="' + (pl - 6) + '" y="' + (py(min) + 4).toFixed(1) + '" class="zl-achse" text-anchor="end">' + sicher(kurz(min)) + '</text>';
  for (const r of reihen) {
    let d = '', offen = false;
    r.werte.forEach((v, i) => { if (v == null || !isFinite(v)) { offen = false; return; } d += (offen ? 'L' : 'M') + px(i).toFixed(1) + ',' + py(v).toFixed(1) + ' '; offen = true; });
    s += '<path d="' + d.trim() + '" fill="none" stroke="' + r.farbe + '" stroke-width="' + (r.gestrichelt ? 2 : 3) + '" stroke-linejoin="round"' + (r.gestrichelt ? ' stroke-dasharray="6 5"' : '') + '/>';
    if (!r.gestrichelt) r.werte.forEach((v, i) => { if (v == null || !isFinite(v)) return; const letzter = i === r.werte.length - 1;
      s += '<circle cx="' + px(i).toFixed(1) + '" cy="' + py(v).toFixed(1) + '" r="' + (letzter ? 5 : 3) + '" fill="' + (letzter ? '#ffdd00' : r.farbe) + '"><title>' + sicher((beschriftung[i] || '') + ': ' + kurz(v)) + '</title></circle>'; });
  }
  const schritt = Math.max(1, Math.ceil(n / 9));
  for (let i = 0; i < n; i++) if (i % schritt === 0 || i === n - 1) s += '<text x="' + px(i).toFixed(1) + '" y="' + (H - 8) + '" class="zl-achse" text-anchor="middle">' + sicher(beschriftung[i] || '') + '</text>';
  return s + '</svg>';
}
/* Veränderung zur Vorwoche in Prozent (erste Woche 0) – wie mepZeigeKennzahlen */
export const zurVorwoche = (werte) => werte.map((v, i) => (i && werte[i - 1] ? 100 * (v - werte[i - 1]) / werte[i - 1] : 0));

/* Balken des Wochenmusters: Tageswert (braun Aufbau, grün Abbau), blass dahinter, was noch im Regal steht */
export function musterSvg(a, maxSpanne, geld) {
  const euro_ = geld || euro;
  const n = a.tage, sp = 30, h = 44, B = n * sp, maxLauf = Math.max(1, ...a.lauf.map((v) => Math.abs(v))), ms = Math.max(1, maxSpanne || 1);
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + B + ' ' + (h + 16) + '" class="zl-muster" role="img" aria-label="Wochenverlauf ' + sicher(a.abteilung) + '">';
  a.mittel.forEach((v, i) => {
    const hoehe = Math.max(2, Math.round(Math.min(1, Math.abs(v || 0) / ms) * h)), lh = Math.max(1, Math.round(Math.min(1, Math.abs(a.lauf[i]) / maxLauf) * h));
    s += '<rect x="' + (i * sp + 3) + '" y="' + (h - lh) + '" width="' + (sp - 6) + '" height="' + lh + '" rx="2" fill="' + (a.lauf[i] > 0 ? '#5a4326' : '#1f4a3a') + '"><title>noch im Regal: ' + sicher(euro_(a.lauf[i])) + '</title></rect>';
    s += '<rect x="' + (i * sp + 10) + '" y="' + (h - hoehe) + '" width="' + (sp - 20) + '" height="' + hoehe + '" rx="2" fill="' + ((v || 0) >= 0 ? '#f0a050' : '#6ee7a0') + '"><title>' + WT[i] + ': ' + sicher(euro_(v)) + '</title></rect>';
    s += '<text x="' + (i * sp + sp / 2) + '" y="' + (h + 13) + '" class="zl-achse" text-anchor="middle">' + WT[i] + '</text>';
  });
  return s + '</svg>';
}
/* Top/Flop: was groß und was klein in der Zeile steht (MEP_TF_KENNZAHLEN) */
export function tfWert(x, kennzahl, mass, ohne) {
  if (ohne) {   /* ohne Umsatzrecht: nur Prozentwerte */
    if (kennzahl === 'umsatz' || kennzahl === 'menge') return { gross: prozent(x.ua, 2), klein: 'Anteil am Umsatz' };
    if (kennzahl === 'nettoertrag') return { gross: prozent(x.nsp), klein: 'Umsatzspanne ' + prozent(x.usp) };
    return x.hat_verlust ? { gross: prozent(x.anteil), klein: 'vom Umsatz' + (x.gemeldet ? '' : ' ~') } : { gross: '–', klein: 'kein Verlust' };
  }
  if (kennzahl === 'umsatz') return { gross: euro(x.u), klein: zahl(x.m) + ' St' };
  if (kennzahl === 'menge') return { gross: zahl(x.m) + ' St', klein: euro(x.u) };
  if (kennzahl === 'nettoertrag') return { gross: prozent(x.nsp), klein: 'Umsatzspanne ' + prozent(x.usp) + ' · ' + euro(x.u) };
  if (x.verlust == null) return { gross: '–', klein: 'kein Verlust' };
  const marke = x.gemeldet ? '' : ' ~';
  return mass === 'euro' ? { gross: euro(x.verlust), klein: prozent(x.anteil) + ' vom Umsatz' + marke } : { gross: prozent(x.anteil), klein: euro(x.verlust) + marke };
}
export function tfQuelle(d) {
  if (!d || !d.alle) return 'Zeitraum: ' + ((d && d.zeitraum_name) || '') + ' – keine Artikelzeilen für diese Auswahl.';
  const q = d.quelle === 'Quartalsbericht' ? 'aus dem Quartalsbericht' : 'aus ' + (d.tage || 0) + ' Tagesberichten summiert' + (d.zeitraum === 'woche' && (d.tage || 0) < 6 ? ' – unvollständig' : '');
  return 'Zeitraum: ' + d.zeitraum_name + ' (' + datum(d.von) + '–' + datum(d.bis) + '), ' + q + '.';
}
export const istZeitfehler = (e) => /timeout|zeitüberschreitung|57014/i.test(String((e && (e.message || e.code)) || ''));

/* ---------- Oberfläche ---------- */
/* SVG-Text (nur Zahlen und mit sicher() entschärfte Beschriftungen) streng als XML lesen – kein innerHTML */
const svgKnoten = (text) => {
  if (!text) return null;
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), wurzel = doc.documentElement;
  if (!wurzel || wurzel.nodeName !== 'svg' || doc.getElementsByTagName('parsererror').length) return null;
  const d = document.createElement('div'); d.className = 'zl-svg'; d.append(document.importNode(wurzel, true)); return d;
};
let strichcode = null;   /* Code 128 aus erledigt.js, falls vorhanden */
const ladeStrichcode = async () => { if (strichcode !== null) return; try { const m = await import('./erledigt.js'); strichcode = typeof m.code128 === 'function' ? m.code128 : false; } catch (e) { strichcode = false; } };
function strichSvg(text) {
  const b = strichcode ? strichcode(text) : '';
  if (!b) return null;
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (b.length + 20) + ' 40" class="zl-strich" role="img" aria-label="Strichcode ' + sicher(text) + '"><rect width="100%" height="40" fill="#fff"/>';
  for (let i = 0, a = -1; i <= b.length; i++) { if (b[i] === '1' && a < 0) a = i; if (b[i] !== '1' && a >= 0) { s += '<rect x="' + (a + 10) + '" y="3" width="' + (i - a) + '" height="34"/>'; a = -1; } }
  return svgKnoten(s + '</svg>');
}
const wahlLeiste = (H, name, eintraege, aktiv, klick) => H.h('div', { class: 'zl-wahl', role: 'group', 'aria-label': name },
  eintraege.map(([id, text, unter]) => H.h('button', { type: 'button', class: 'zl-wahl-knopf' + (id === aktiv ? ' an' : ''), 'aria-pressed': id === aktiv ? 'true' : 'false', onclick: () => { if (id !== aktiv) klick(id); } },
    text, unter ? H.h('span', { class: 'zl-wahl-unter' }, unter) : null)));
const vermerkKarte = (H, vermerke) => (liste(vermerke).length ? H.h('section', { class: 'karte zl-vermerk' }, H.h('h2', {}, 'Was hinter den Zahlen steht'),
  H.h('ul', {}, liste(vermerke).map((v) => H.h('li', {}, v)))) : null);

export async function zeige(H, seite, ort, zeig, aktuell) {
  const neu = () => zeige(H, seite, ort, zeig, aktuell);
  const name = H.name || '';
  if (seite === 'tf') return zeigeTf(H, ort, zeig, aktuell, neu);
  let d, mitZ = MIT_ZEITRAUM.includes(seite);
  if (mitZ) {
    try { d = await H.ruf('ls_seite_z', { p_seite: seite, p_markt: ort.markt, p_bereich: ort.bereich, p_zeitraum: zustand.zeitraum }); }
    catch (e) { if (e.art !== 'fehlt') throw e; mitZ = false; }
  }
  if (!d) d = await H.ruf('ls_seite', { p_seite: seite, p_markt: ort.markt, p_bereich: ort.bereich });
  d = d || {};
  const teile = H.zeigeSeite(d, name, ort).slice(), zr = liste(d.zeitraeume);
  if (mitZ && zr.length) {
    const g = zr.find((x) => x.id === d.zeitraum) || {};
    teile.splice(1, 0, H.h('section', { class: 'zl-zeit' }, H.h('div', { class: 'leise' }, 'Zeitraum'),
      wahlLeiste(H, 'Zeitraum', zr.map((x) => [x.id, x.name]), d.zeitraum, (id) => { zustand.zeitraum = id; zeig(H.kopf(d.titel || name, 'Zahlen werden geladen …', H.zurueck()), H.ladeAnzeige()); neu().catch((e) => zeig(H.kopf(name, '', H.zurueck()), H.fehlerKarte ? H.fehlerKarte(e) : null)); }),
      g.von ? H.h('div', { class: 'leise' }, datum(g.von) + ' bis ' + datum(g.bis) + (seite === 'kenn' && d.zeitraum === 'woche' ? ' · daneben zum Vergleich das laufende Jahr' : '')) : null));
  }
  if (seite === 'best' && Array.isArray(d.muster)) {
    const i = teile.findIndex((t) => t && t.classList && t.classList.contains('karte'));
    teile.splice(i < 0 ? teile.length : i, 0, musterKarte(H, d, ort));
  }
  let kurve = null;
  if (seite === 'kenn' || seite === 'ums') { kurve = H.h('section', { class: 'karte' }, H.h('h2', {}, 'Verläufe · Umsatz je Kalenderwoche'), H.ladeAnzeige('Verlauf wird geladen …')); teile.push(kurve); }
  teile.push(vermerkKarte(H, d.vermerke));
  if (!zeig(teile)) return;
  if (kurve) {
    try { const v = await H.ruf('ls_zahlen_verlauf', { p_markt: ort.markt, p_bereich: ort.bereich }); if (aktuell()) zeichneKurven(H, kurve, v || {}); }
    catch (e) { if (aktuell()) kurve.replaceChildren(H.h('h2', {}, 'Verläufe · Umsatz je Kalenderwoche'), H.h('p', { class: 'leise' }, e.art === 'fehlt' ? 'Die Verlaufskurven werden gerade angebunden.' : 'Der Verlauf konnte nicht geladen werden: ' + e.message)); }
  }
}

function zeichneKurven(H, karte, v) {
  const reihen = liste(v.reihen).filter((r) => liste(r.punkte).length), ohne = v.ohne_umsatz === true;
  const laengen = [[4, '4 Wochen'], [8, '8 Wochen'], [13, '13 Wochen'], [0, 'alle']];
  const zeichne = () => {
    const kinder = [H.h('div', {}, H.h('h2', {}, 'Verläufe · Umsatz je Kalenderwoche'), H.h('div', { class: 'leise' }, (v.quelle || '') + (ohne ? ' · in Prozent, höchste Woche = 100 %' : ''))),
      H.h('div', { class: 'zl-zeit' }, H.h('div', { class: 'leise' }, 'Länge der Kurve'), wahlLeiste(H, 'Länge der Kurve', laengen, zustand.kurve, (n) => { zustand.kurve = n; zeichne(); }))];
    if (!reihen.length) kinder.push(H.h('p', { class: 'leise' }, 'Für diese Auswahl liegen keine Wochenwerte vor.'));
    reihen.forEach((r, nr) => {
      const p = zustand.kurve > 0 ? r.punkte.slice(-zustand.kurve) : r.punkte, b = p.map((x) => 'KW ' + x.kw), u = p.map((x) => (x.umsatz == null ? null : Number(x.umsatz)));
      const vj = p.map((x) => (x.vorjahr == null ? null : Number(x.vorjahr))), hatVj = vj.some((x) => x != null);
      if (p.length < 3) { kinder.push(H.h('p', { class: 'leise' }, r.name + ': zu wenige Wochen für einen Verlauf (' + r.punkte.length + ' liegen vor).')); return; }
      kinder.push(H.h('h3', { class: 'zl-kurve-titel' }, r.name + ' · Umsatz', H.h('span', { class: 'leise' }, ' ' + p.length + ' von ' + r.punkte.length + ' Wochen' + (hatVj ? ' · gestrichelt: gleiche Kalenderwoche im Vorjahr' : ' · ohne Vorjahr'))),
        svgKnoten(linienSvg([{ werte: vj, farbe: '#a9c1da', gestrichelt: true }, { werte: u, farbe: '#2f8fe0' }], b, r.name + ' Umsatz je Kalenderwoche', ohne ? ' %' : ' €')));
      if (reihen.length === 1 || nr === 0) kinder.push(H.h('h3', { class: 'zl-kurve-titel' }, r.name + ' · Veränderung zur Vorwoche'),
        svgKnoten(linienSvg([{ werte: zurVorwoche(u.map((x) => x || 0)), farbe: '#2f8fe0' }], b, r.name + ' Umsatz gegenüber der Vorwoche in Prozent', ' %')));
    });
    karte.replaceChildren(...kinder.filter(Boolean));
  };
  zeichne();
}

function musterKarte(H, d, ort) {
  const ohne = d.ohne_umsatz === true, geld = ohne ? (n) => prozent(n) : euro;   /* ohne Umsatzrecht: Maßstab ist der eigene Wochenabgang */
  const l = wochenmuster(d.muster, d.muster_von, d.muster_bis), alle = !ort.markt, maxSp = Math.max(1, ...l.map((a) => Math.max(...a.mittel.map((v) => Math.abs(v || 0)))));
  const ueber = l.reduce((s, a) => s + (a.ueberhang || 0), 0), sonntag = l.some((a) => a.tage === 7);
  const karte = H.h('section', { class: 'karte' }, H.h('div', {}, H.h('h2', {}, 'Bestandsverlauf über die Woche'),
    H.h('div', { class: 'leise' }, 'Sortiert nach dem Bestandspotenzial: dem Anteil des Bestands, der länger liegt, als der Lieferrhythmus es verlangt – gemessen am Wochenabgang. '
      + 'Orange Aufbau, grün Abbau, blass dahinter, was noch im Regal steht.' + (ohne ? ' Werte in Prozent des Wochenabgangs der Abteilung.' : ' Zusammen ' + euro(ueber) + ' Überhang über alle Abteilungen.')
      + (sonntag ? ' Mit Sonntag, wo es sonntags Bewegungen gibt (24/7-Dorfläden).' : ''))));
  if (!l.length) { karte.append(H.h('p', { class: 'leise' }, 'Für diesen Zeitraum liegen zu wenige Tageszeilen für ein Wochenmuster vor (' + liste(d.muster).length + ' Abteilungen geliefert, je Wochentag sind mehr als drei Tage nötig). Bitte einen längeren Zeitraum wählen.')); return karte; }
  const reihen = H.h('div', { class: 'zl-muster-liste' });
  for (const a of l) {
    const lief = a.art === 'kundenruecknahme' ? 'Rücknahme vom Kunden, keine Lieferung' : a.art === 'sammelbuchung' ? 'täglich Ware, Buchung 1× je Woche'
      : a.vorgabe ? 'soll ' + a.traegt + ' Tage tragen' : 'geschätzt – nicht hinterlegt';
    reihen.append(H.h('div', { class: 'zl-muster-zeile' },
      H.h('div', { class: 'zl-muster-name' }, H.h('b', {}, (alle ? a.markt + ' · ' : '') + a.abteilung), a.frische ? H.h('span', { class: 'zl-marke' }, 'Frische') : null,
        a.kritisch ? H.h('div', { class: 'ton-r zl-klein' }, 'Aufbau am Wochenanfang, Abbau zum Wochenende') : null),
      svgKnoten(musterSvg(a, maxSp, geld)),
      H.h('div', { class: 'zl-muster-wert' }, H.h('div', { class: 'zl-klein leise' }, 'Bestandspotenzial'), H.h('b', { class: 'ton-' + potenzialTon(a.potenzial) }, a.potenzial == null ? '–' : prozent(a.potenzial)),
        H.h('div', { class: 'zl-klein leise' }, a.potenzial == null ? (a.sammel ? 'keine Aussage bei Sammelbuchung' : '') : (ohne ? 'des Wochenabgangs liegen zu lange' : euro(a.ueberhang) + ' liegen zu lange'))),
      H.h('div', { class: 'zl-muster-wert' }, H.h('div', { class: 'zl-klein leise' }, 'Lieferung'), H.h('b', {}, (a.vorgabe ? zahl(a.liefertage) : zahl(a.liefertage, 1)) + '× / Woche'), H.h('div', { class: 'zl-klein ' + (a.vorgabe ? 'leise' : 'ton-y') }, lief)),
      H.h('div', { class: 'zl-muster-wert' }, H.h('div', { class: 'zl-klein leise' }, 'stärkster Aufbau'), H.h('b', {}, WT[a.aufbau] + ' ' + geld(a.mittel[a.aufbau]))),
      H.h('div', { class: 'zl-muster-wert' }, H.h('div', { class: 'zl-klein leise' }, 'Reichweite'), H.h('b', { class: 'ton-' + reichweiteTon(a.frische, a.reichGrund ? null : a.reichweite) }, a.reichweite == null ? '–' : zahl(a.reichweite, 1) + ' Tage'),
        a.reichGrund ? H.h('div', { class: 'zl-klein leise' }, a.reichGrund) : null)));
  }
  karte.append(reihen, H.h('div', { class: 'leise' }, 'Der Lieferrhythmus ist je Markt und Abteilung hinterlegt (Vorgabe wie in meinMarkt); fehlt er, wird er aus den Zugängen geschätzt. '
    + 'Bei Sammelbuchung (Bäckerei, Zeitschriften) wird kein Bestandspotenzial ausgewiesen. Reichweite = fortgeschriebener Bestand geteilt durch den mittleren Tagesabgang.'));
  return karte;
}

async function zeigeTf(H, ort, zeig, aktuell, neu) {
  const t = zustand.tf, name = H.name || 'Top und Flop';
  let d;
  const hol = () => H.ruf('ls_zahlen_tf', { p_markt: ort.markt, p_bereich: ort.bereich, p_zeitraum: t.zeitraum, p_richtung: t.richtung, p_kennzahl: t.kennzahl, p_mass: t.mass,
    p_abteilung: t.abteilung || null, p_regal: t.regal || null, p_grenze: t.alle ? TF_GRENZE : TF_SICHTBAR });
  try { d = await hol(); }
  catch (e) {
    if (e.art === 'fehlt') { const alt = await H.ruf('ls_seite', { p_seite: 'tf', p_markt: ort.markt, p_bereich: ort.bereich }); zeig(H.zeigeSeite(alt || {}, name, ort)); return; }
    if (!istZeitfehler(e)) throw e;
    d = await hol();           /* kalt braucht das Jahr einige Sekunden – ein zweiter Versuch trifft den warmen Puffer (wie meinMarkt) */
  }
  d = d || {};
  if (d.nur_markt) { zeig(H.kopf(name, 'Alle Märkte', H.zurueck()), H.h('section', { class: 'karte' }, H.h('h2', {}, 'Bitte einen Markt wählen'), H.h('p', { class: 'leise' }, 'Top und Flop gibt es je Markt und je Bereich.'))); return; }
  await ladeStrichcode();
  const setz = (aend) => { Object.assign(t, aend); if (!('alle' in aend)) t.alle = false; zeig(H.kopf(name, 'Artikel werden geladen …', H.zurueck()), H.ladeAnzeige('Artikel werden geladen …')); neu().catch((e) => zeig(H.kopf(name, '', H.zurueck()), H.fehlerKarte ? H.fehlerKarte(e) : null)); };
  const ohne = d.ohne_umsatz === true;
  const top = d.richtung === 'top', kz = TF_KENNZAHLEN.find((k) => k[0] === d.kennzahl) || TF_KENNZAHLEN[3], hochGut = kz[2], art = liste(d.artikel), abschr = d.kennzahl === 'abschrift';
  const gem = Number(d.n_gemeldet) || 0, ger = Number(d.n_gerechnet) || 0;
  const auswahl = (text, werte, aktiv, leer, feld) => H.h('label', { class: 'zl-feld' }, H.h('span', { class: 'nur-vorlesen' }, text),
    H.h('select', { onchange: (e) => setz({ [feld]: e.target.value }) }, leer ? H.h('option', { value: '' }, leer) : null,
      werte.map(([w, n]) => H.h('option', { value: w, selected: w === aktiv ? true : null }, n))));
  const karte = H.h('section', { class: 'karte zl-tf ' + (top ? 'zl-top' : 'zl-flop') },
    H.h('div', {}, H.h('h2', {}, (top ? 'Renner' : 'Penner') + ' · ' + kz[1], H.h('span', { class: 'leise' }, ' ' + zahl(d.anzahl) + ' Artikel' + (art.length < Number(d.anzahl) ? ', ' + zahl(art.length) + ' sichtbar' : ''))),
      H.h('div', { class: 'leise' }, tfQuelle(d))),
    H.h('div', { class: 'zl-felder' }, auswahl('Zeitraum', ZEITRAEUME, d.zeitraum, '', 'zeitraum'),
      auswahl('Abteilung', liste(d.abteilungen).map((a) => [a, a]), d.abteilung || '', 'alle Abteilungen', 'abteilung'),
      liste(d.regale).length ? auswahl('Regal', liste(d.regale).map((r) => [r, r + (/^990000/.test(r) ? ' (Zweitplatzierung)' : '')]), d.regal || '', 'alle Regale', 'regal') : null),
    wahlLeiste(H, 'Richtung', [['top', '▲ Top · Renner', hochGut ? 'höchster Wert oben' : 'geringste Abschrift oben'], ['flop', '▼ Flop · Penner', hochGut ? 'niedrigster Wert oben' : 'höchste Abschrift oben']], d.richtung, (id) => setz({ richtung: id })),
    wahlLeiste(H, 'Kennzahl', TF_KENNZAHLEN.filter((k) => !ohne || k[0] !== 'menge').map((k) => [k[0], k[1], k[0] === 'abschrift' ? (abschr ? (ger === 0 && gem ? 'gemeldet' : gem === 0 ? 'gerechnet' : zahl(gem) + ' gemeldet · ' + zahl(ger) + ' gerechnet') : 'gemeldet oder gerechnet') : '']), d.kennzahl, (id) => setz({ kennzahl: id })),
    abschr ? H.h('div', { class: 'zl-mass' }, ohne ? null : wahlLeiste(H, 'Maß', [['anteil', 'Anteil am VK brutto'], ['euro', 'Betrag in Euro']], d.mass, (id) => setz({ mass: id })),
      H.h('div', { class: 'leise' }, gem > 0 && ger === 0 ? 'Gemeldete Abschriften je Artikel aus dem Quartalsbericht.'
        : gem > 0 ? zahl(gem) + ' gemeldet, ' + zahl(ger) + ' gerechnet (mit „~“): für die übrigen Artikel wird der Spannenverlust gerechnet (Umsatz- minus Nettoertragsspanne).'
          : 'Gerechnet, nicht gemeldet: die Tagesberichte liefern keine Abschriften je Artikel. Gezeigt wird der Spannenverlust (Umsatz- minus Nettoertragsspanne) – er enthält Abschriften, Inventur und Rechnungsprüfung zusammen.')) : null);
  const mehr = Number(d.anzahl) > TF_SICHTBAR ? () => H.knopf(t.alle ? '▲ Einklappen – nur ' + TF_SICHTBAR + ' zeigen' : '▼ Ausklappen – alles anzeigen (' + zahl(d.anzahl) + ' Artikel)', () => setz({ alle: !t.alle }), 'knopf-gelb zl-klapp') : () => null;
  if (t.alle) karte.append(mehr());
  const reihen = H.h('div', { class: 'zl-artikel' });
  if (!art.length) reihen.append(H.h('p', { class: 'leise' }, 'Für diese Auswahl liegen keine Artikel vor.'));
  for (const x of art) {
    const w = tfWert(x, d.kennzahl, d.mass, ohne), klein = !x.bestimmbar || (((abschr && d.mass === 'anteil') || d.kennzahl === 'nettoertrag') && (ohne ? x.klein : (Number(x.u) || 0) < TF_KLEIN));
    reihen.append(H.h('div', { class: 'zl-artikel-zeile' }, strichSvg(x.artnr),
      H.h('div', { class: 'zl-artikel-name' }, x.bez || '–', H.h('div', { class: 'zl-klein leise' }, (x.abt || '–') + ' · Art.-Nr. ' + x.artnr + (x.regal ? ' · Regal ' + x.regal : ''),
        x.zweit ? H.h('b', { class: 'zl-zweit' }, ' Zweitplatzierung') : null, x.dispo ? H.h('b', { class: 'ton-y' }, ' · offene Dispo') : null)),
      H.h('div', { class: 'zl-artikel-wert' }, H.h('b', { class: klein ? 'ton-m' : (top ? 'zl-blau' : 'ton-r') }, w.gross), H.h('div', { class: 'zl-klein leise' }, w.klein))));
  }
  karte.append(reihen, mehr());
  if (t.alle && Number(d.anzahl) > art.length) karte.append(H.h('p', { class: 'leise' }, 'Gezeigt werden die ersten ' + zahl(art.length) + ' von ' + zahl(d.anzahl) + ' Artikeln in dieser Sortierung. Mit Abteilung oder Regal lässt sich die Liste eingrenzen.'));
  if ((abschr && d.mass === 'anteil') || d.kennzahl === 'nettoertrag') karte.append(H.h('p', { class: 'leise' }, (ohne ? 'Artikel mit sehr wenig Umsatz' : 'Artikel unter ' + TF_KLEIN + ' € Umsatz') + ' stehen ohne Farbe – ein Prozentwert bei winzigem Umsatz sagt wenig. Ausgeblendet oder umsortiert wird nichts; Artikel ohne bestimmbaren Wert („–“) stehen am Ende.'));
  const teile = [H.kopf(name, (ort.bereich ? ort.markt + ' · ' + ort.bereich : ort.markt) + ' · ' + (d.zeitraum_name || ''), H.zurueck()), karte];
  if (abschr) {
    const ab = liste(d.abschriften), ek = d.abschriften_art === 'ek';
    if (ab.length) {
      const tonA = (a) => (a == null ? '' : a > 2 ? 'z-r' : a > 1 ? 'z-y' : '');
      const kopfZ = ohne ? ['Abteilung', 'Anteil am Umsatz', 'Vorjahr'] : ek ? ['Abteilung', 'Anteil am Umsatz', 'Abschriften EK', 'Vorjahr EK', 'Inventur EK'] : ['Abteilung', 'Anteil am Umsatz', 'Vorjahr', 'Abschriften VK br.', 'davon Vollabschr.', 'Umbewertung'];
      teile.push(H.h('section', { class: 'karte' }, H.h('div', {}, H.h('h2', {}, ek ? 'Abschriften je Abteilung · aus der Spannenanalyse (Einstandspreise)' : 'Gemeldete Abschriften je Abteilung'),
        H.h('div', { class: 'leise' }, ek ? 'Jüngste Woche der Spannenanalyse ' + datum(ab[0].von) + '–' + datum(ab[0].bis) + '; der Anteil bezieht sie auf den Wochenumsatz der Abteilung (brutto, ' + datum(ab[0].umsatz_von) + '–' + datum(ab[0].umsatz_bis) + ').'
          : (d.zeitraum_name || '') + ' ' + datum(ab[0].von) + '–' + datum(ab[0].bis) + ' · Summe der täglichen Umsatzberichte, ' + (ab[0].tage == null ? '–' : ab[0].tage) + ' von ' + (ab[0].soll == null ? '–' : ab[0].soll) + ' Tagen (Abschriften ohne Sonntage), VK brutto. Vollabschrift: Ware war unverkäuflich. Umbewertung: Ware ging noch weg, aber zu schlecht.')),
        H.h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Abschriften je Abteilung – waagrecht rollbar' }, H.h('table', { class: 'tafel', stil: { 'min-width': '560px' } },
          H.h('thead', {}, H.h('tr', {}, kopfZ.map((k, i) => H.h('th', { scope: 'col', class: i ? 'r' : null }, k)))),
          H.h('tbody', {}, ab.map((a) => H.h('tr', {}, H.h('td', {}, a.abteilung), H.h('td', { class: 'r ' + tonA(a.anteil) }, prozent(a.anteil)),
            ohne ? H.h('td', { class: 'r' }, prozent(a.anteil_vj)) : ek ? [H.h('td', { class: 'r' }, euro(a.abschr)), H.h('td', { class: 'r' }, euro(a.abschr_vj)), H.h('td', { class: 'r' }, euro(a.inventur))]
              : [H.h('td', { class: 'r' }, prozent(a.anteil_vj)), H.h('td', { class: 'r' }, euro(a.abschr)), H.h('td', { class: 'r' }, euro(a.voll)), H.h('td', { class: 'r' }, euro(a.umbew))])))))));
    } else teile.push(H.h('section', { class: 'karte' }, H.h('h2', {}, 'Abschriften je Abteilung'), H.h('p', { class: 'leise' }, 'Für diesen Zeitraum liegen keine Abschriften je Abteilung vor.')));
    const au = d.aufteilung, summe = au ? Number(au.abschr) + Number(au.inv) : 0;
    if (au && summe > 0) {
      const feld = (titel, v, vj, text) => { if (ohne) return H.h('div', { class: 'kz' }, H.h('div', {}, H.h('div', { class: 'kz-name' }, titel), H.h('div', { class: 'kz-wert' }, prozent(v)), H.h('div', { class: 'kz-abw ton-m' }, 'des Verlusts'), H.h('div', { class: 'zl-klein leise' }, text)));
        const schlecht = vj > 0 && v > vj * 1.5 && v > 100;
        return H.h('div', { class: 'kz' }, H.h('div', {}, H.h('div', { class: 'kz-name' }, titel), H.h('div', { class: 'kz-wert' + (schlecht ? ' ton-r' : '') }, euro(v)),
          H.h('div', { class: 'kz-abw ton-m' }, prozent(v * 100 / summe) + ' des Verlusts · Vorjahr ' + (vj > 0 ? euro(vj) : '–') + (schlecht ? ' · ✕' + zahl(v / vj, 1) : '')), H.h('div', { class: 'zl-klein leise' }, text))); };
      teile.push(H.h('section', { class: 'karte' }, H.h('div', {}, H.h('h2', {}, 'Woher der Verlust kommt' + (d.abteilung ? ' · ' + d.abteilung : '')),
        H.h('div', { class: 'leise' }, 'Spannenanalyse ' + datum(au.von) + '–' + datum(au.bis) + ', ' + au.zeilen + ' Abteilung(en), zu Einstandspreisen' + (ek ? '.' : ' – nicht mit den Abschriften darüber addieren, die stehen in VK brutto.'))),
        H.h('div', { class: 'kz-raster' }, feld('Abschriften', Number(au.abschr), Number(au.abschr_vj), 'Ware wurde entwertet, ist aber erfasst. Steuerbar über Bestellmenge und Reifegrad.'),
          feld('Inventur', Number(au.inv), Number(au.inv_vj), 'Ware ist nicht mehr da: Fehlbuchung, unbelegte Umlagerung, falsche Auszeichnung oder Diebstahl.'),
          ohne ? null : H.h('div', { class: 'kz' }, H.h('div', {}, H.h('div', { class: 'kz-name' }, 'zusammen'), H.h('div', { class: 'kz-wert' }, euro(summe)))))));
    }
  }
  teile.push(vermerkKarte(H, d.vermerke), H.h('p', { class: 'leise' }, liste(d.regale).length ? 'Regalnummern ab 990000 sind Zweitplatzierungen. Strichcode: Code 128 auf der Artikelnummer.' : 'Die Regalauswahl erscheint, sobald der Regalbericht für diesen Markt eingespielt ist.'));
  zeig(teile);
}
