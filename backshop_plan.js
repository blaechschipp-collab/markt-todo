/* Leitstand – Backshop: Verkaufsartikel ohne Regalplatz zuordnen und Fachbelegung ansehen (Karte auf der Seite Einstellungen).
   Benedikt 24.12.2026: Der Einkaufsartikel steht am Etikett und hat den Regalplatz, verkauft wird manchmal ein anderer Artikel. Gefragt wird einmal,
   hier bei Marktleitung und Verwaltung, nicht beim Backen. Daten: ls_backshop_zuordnung · ls_backshop_zuordnung_speichern (db/79_backshop_regalplan.sql).
   Es wird nie HTML aus Daten zusammengesetzt – alle Texte gehen über textContent. */
export const MAERKTE = ['Billigheim-Ingenheim', 'Steinfeld'];       /* nur hier gibt es eine Etikettenliste */
export const KLEIN = 5;                                              /* Euro in 14 Tagen: darunter eingeklappt */
const SEITE = { 1: 'links', 2: 'Mitte', 3: 'rechts' };
const euro = (n) => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const ohneMarke = (s) => String(s || '').replace(/^G&G /, '');

/* offen (groß zuerst) · klein (offen mit wenig Umsatz) · fertig */
export function einteilen(artikel) {
  const l = Array.isArray(artikel) ? artikel : [], offen = l.filter((a) => !a.antwort);
  return { offen: offen.filter((a) => a.vorschlag || a.gross || Number(a.umsatz) >= KLEIN), klein: offen.filter((a) => !a.vorschlag && !a.gross && !(Number(a.umsatz) >= KLEIN)), fertig: l.filter((a) => a.antwort) };
}
export function antwortText(a, plaetze) {
  if (a.antwort === 'platz') { const p = (plaetze || []).find((x) => x.regal === a.regal && x.platz === a.platz); return 'Regal ' + a.regal + ', Platz ' + a.platz + (p ? ' · ' + ohneMarke(p.name) : '') + (Number(a.stueck) > 1 ? ' · ' + a.stueck + ' Stück je Verkauf' : ''); }
  return 'Liegt nicht im Backshop-Regal' + (a.regal ? ' (Regal ' + a.regal + ', Platz ' + a.platz + ')' : '');
}
export const fachStand = (f) => !f.bestaetigt ? 'noch nicht bestätigt' : f.quelle === 'tablet' ? 'am Tablet bestätigt ' + f.stand : 'festgelegt ' + f.stand;

/* Karten für die Einstellungen. Fehlt die Funktion in der Datenbank noch, kommt eine leere Liste zurück. */
export async function karten(H, markt, aktuell) {
  const maerkte = markt ? MAERKTE.filter((m) => m === markt) : MAERKTE, aus = [];
  for (const m of maerkte) {
    let d;
    try { d = await H.ruf('ls_backshop_zuordnung', { p_markt: m }); }
    catch (e) { if (e.art === 'fehlt') return []; if (e.art === 'sitzung') throw e; aus.push(H.h('section', { class: 'karte' }, H.h('h2', {}, 'Backshop – ' + m), H.h('p', { class: 'meldung meldung-fehler' }, e.message))); continue; }
    if (d && d.regalplan) aus.push(karte(H, d, aktuell));
  }
  return aus;
}

function karte(H, d, aktuell) {
  const { h, knopf, ruf, hinweis } = H, ort = h('section', { class: 'karte' });
  const aendern = new Set();
  const auswahl = (a) => {
    const jetzt = a.antwort === 'platz' ? a.regal + '/' + a.platz : a.antwort === 'kein_platz' ? 'kein' : a.vorschlag ? a.vorschlag.regal + '/' + a.vorschlag.platz : '';
    const regale = [...new Set(d.plaetze.map((p) => p.regal))];
    return h('select', { 'aria-label': 'Regalplatz für ' + a.name }, h('option', { value: '', selected: !jetzt }, 'Bitte auswählen'),
      regale.map((r) => h('optgroup', { label: 'Regal ' + r }, d.plaetze.filter((p) => p.regal === r).map((p) => { const w = p.regal + '/' + p.platz; return h('option', { value: w, selected: w === jetzt }, 'Regal ' + p.regal + ', Platz ' + p.platz + ' · ' + ohneMarke(p.name)); }))),
      h('option', { value: 'kein', selected: jetzt === 'kein' }, 'Liegt nicht im Backshop-Regal'));
  };
  const zeile = (a) => {
    if (a.antwort && !aendern.has(a.artnr)) return h('li', { class: 'upl-art' }, h('div', {}, h('strong', {}, ohneMarke(a.name)), h('div', { class: 'leise' }, antwortText(a, d.plaetze) + (a.beantwortet ? ' · beantwortet am ' + a.beantwortet : ' · laut Umsatzbericht'))),
      knopf('Ändern', () => { aendern.add(a.artnr); zeichnen(); }));
    const wahl = auswahl(a), stueck = h('input', { type: 'number', min: '1', max: '24', step: '1', inputmode: 'numeric', value: String(a.stueck || 1), 'aria-label': 'Stück je Verkauf für ' + a.name });
    const meldung = h('p', { class: 'meldung meldung-fehler', role: 'alert', hidden: true });
    const taste = knopf(a.vorschlag && !a.antwort ? 'Stimmt, speichern' : 'Speichern', async () => {
      const w = wahl.value, n = Number(stueck.value);
      if (!w) { meldung.hidden = false; meldung.textContent = 'Bitte einen Regalplatz auswählen.'; return; }
      const [regal, platz] = w === 'kein' ? [null, null] : w.split('/').map(Number);
      taste.disabled = true; meldung.hidden = true;
      try {
        await ruf('ls_backshop_zuordnung_speichern', { p_markt: d.markt, p_artnr: a.artnr, p_antwort: w === 'kein' ? 'kein_platz' : 'platz', p_regal: regal, p_platz: platz, p_stueck: n });
        const neu = await ruf('ls_backshop_zuordnung', { p_markt: d.markt });
        hinweis('Gespeichert: ' + ohneMarke(a.name) + '.');
        aendern.delete(a.artnr); d.artikel = neu.artikel; if (aktuell()) zeichnen();
      } catch (e) { taste.disabled = false; meldung.hidden = false; meldung.textContent = e.message; }
    }, 'knopf-gelb');
    return h('li', { class: 'upl-art bp-frage' }, h('div', {}, h('strong', {}, ohneMarke(a.name)), h('div', { class: 'leise' }, 'Art.-Nr. ' + a.artnr + (a.umsatz === undefined ? '' : ' · Umsatz der letzten 14 Tage: ' + euro(a.umsatz))),
      a.vorschlag && !a.antwort ? h('div', {}, 'Vorschlag: Regal ' + a.vorschlag.regal + ', Platz ' + a.vorschlag.platz + '. ' + a.vorschlag.grund) : null, meldung),
      h('div', { class: 'bp-felder' }, h('label', { class: 'feld' }, h('span', {}, 'Regalplatz'), wahl), h('label', { class: 'feld bp-stueck' }, h('span', {}, 'Stück je Verkauf'), stueck), taste));
  };
  const klapp = (titel, inhalt, auf) => h('details', { class: 'upl-mehr', open: auf || null }, h('summary', {}, titel), inhalt);
  const offenGehalten = new Set();
  function zeichnen() {
    ort.querySelectorAll('details').forEach((x) => { const n = x.dataset.n; if (x.open) offenGehalten.add(n); else offenGehalten.delete(n); });
    const e = einteilen(d.artikel), bestaetigt = d.faecher.filter((f) => f.bestaetigt).length;
    const liste = (l) => h('ul', { class: 'upl-liste' }, l.map(zeile));
    const mit = (n, el) => { el.dataset.n = n; if (offenGehalten.has(n)) el.open = true; return el; };
    ort.replaceChildren(...[h('h2', {}, 'Backshop ' + d.markt + ' – Welcher Regalplatz gehört dazu?'),
      h('p', { class: 'leise' }, 'Diese Artikel werden an der Kasse verkauft, haben aber kein eigenes Etikett am Regal. Bitte wählen Sie einmal den Regalplatz aus, an dem die Ware liegt. Die Backempfehlung rechnet die Verkäufe dann beim richtigen Artikel mit. „Stück je Verkauf“ ist bei einer 2er-Packung 2.'),
      e.offen.length ? liste(e.offen) : h('p', { class: 'meldung meldung-gut' }, e.klein.length ? 'Alle wichtigen Artikel sind zugeordnet.' : 'Alle Artikel sind zugeordnet.'),
      e.klein.length ? mit('klein', klapp('Artikel mit weniger als ' + KLEIN + ' € Umsatz (' + e.klein.length + ')', liste(e.klein))) : null,
      e.fertig.length ? mit('fertig', klapp('Schon zugeordnet (' + e.fertig.length + ')', liste(e.fertig))) : null,
      mit('fach', klapp('Welcher Artikel liegt in welchem Fach? (' + bestaetigt + ' von ' + d.faecher.length + ' Fächern bestätigt)', h('div', {},
        bestaetigt < d.faecher.length ? h('p', { class: 'leise' }, 'Die übrigen Fächer sind ein Vorschlag aus den Etiketten. Bestätigt werden sie am Tablet auf der Seite „Backen mit Kamera“.') : null,
        h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Fachbelegung – waagrecht rollbar' }, h('table', { class: 'tafel' },
          h('thead', {}, h('tr', {}, ['Regalteil', 'Reihe', 'Fach', 'Artikel (Regal/Platz)', 'Stand'].map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', {}, d.faecher.map((f) => h('tr', {}, h('td', {}, SEITE[f.modul]), h('td', {}, String(f.reihe)), h('td', {}, String(f.spalte)),
            h('td', {}, f.fremd && !f.artikel.length ? 'Fremdware oder nicht genutzt' : (f.fremd ? 'Ware der Bäckerei: ' : '') + f.artikel.map((a) => ohneMarke(a.name) + (a.regal ? ' (' + a.regal + '/' + a.platz + ')' : '')).join(' · ')), h('td', {}, fachStand(f))))))))))].filter(Boolean));
  }
  zeichnen();
  return ort;
}
