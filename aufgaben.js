/* Leitstand – Aufgaben: ansehen, bestätigen, zurücknehmen, Übergabe, Kontrolle.
   Eigenes Modul; alle Abhängigkeiten (h, setze, knopf, kopf, ruf, hinweis …) kommen als Parameter aus app.js.
   Daten: ls_aufgaben · ls_aufgabe_bestaetigen · ls_aufgabe_zuruecknehmen · ls_aufgabe_uebergabe · ls_aufgaben_kontrolle.
   Geschrieben wird in dieselben Tabellen wie die heutige App (tasks, task_logs) – beide zeigen denselben Stand.
   Es wird nie HTML aus Daten zusammengesetzt – alle Texte gehen über textContent. */

import { zeigePflege } from './pflege.js';

const MARKT_FOLGE = ['Billigheim-Ingenheim', 'Steinfeld', 'Freckenfeld', 'Gossersweiler-Stein'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const TAGE = [['gestern', 'Gestern', -1], ['heute', 'Heute', 0], ['morgen', 'Morgen', 1]];
const FILTER = [['alle', 'Alle'], ['offen', 'Offen'], ['erledigt', 'Erledigt']];
const STATUS = [['alle', 'Alle'], ['offen', 'Offen'], ['erledigt', 'Erledigt'], ['verspaetet', 'Verspätet bestätigt']];

/* Auswahl bleibt beim Wechsel zwischen Märkten und Bereichen erhalten */
const merk = { tag: 'heute', filter: 'alle', ansicht: 'liste', von: '', bis: '', status: 'alle' };

/* ---------- reine Helfer (auch für test/aufgaben.test.mjs) ---------- */
export function datumText(iso) {            /* 2026-12-19 -> 19.12.2026 */
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
}
export function datumKurz(iso) {            /* 2026-12-19 -> 19.12. */
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? m[3] + '.' + m[2] + '.' : '';
}
export function zeitText(am) {              /* 2026-12-19T11:09:50 (Ortszeit) -> 19.12.2026, 11:09 Uhr */
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(am || ''));
  return m ? m[3] + '.' + m[2] + '.' + m[1] + ', ' + m[4] + ':' + m[5] + ' Uhr' : '';
}
export function monatText(iso) {            /* 2026-12-19 -> Dezember 2026 */
  const m = /^(\d{4})-(\d{2})/.exec(String(iso || ''));
  return m ? MONATE[Number(m[2]) - 1] + ' ' + m[1] : '';
}
export function tagPlus(iso, n) {           /* Kalendertag verschieben, ohne Zeitzonen-Fallen */
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n));
  return d.toISOString().slice(0, 10);
}
export function heuteBerlin(jetzt) {       /* Kalendertag in Deutschland, unabhängig von der Uhr-Zone des Geräts */
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(jetzt || new Date());
}
export function filtern(liste, filter) {
  const l = Array.isArray(liste) ? liste : [];
  if (filter === 'offen') return l.filter((a) => !a.erledigt);
  if (filter === 'erledigt') return l.filter((a) => a.erledigt);
  return l;
}
export function zaehlen(liste) {
  const l = Array.isArray(liste) ? liste : [];
  const eigene = l.filter((a) => !a.uebertrag);
  return { gesamt: eigene.length, offen: eigene.filter((a) => !a.erledigt).length, erledigt: l.filter((a) => a.erledigt).length, uebertrag: l.filter((a) => a.uebertrag).length };
}
/* Gruppen wie in der heutigen App: Übertrag zuerst, dann je Markt (nur in "Alle Märkte") und Bereich; Hausmeister zuletzt.
   Die Märkte bleiben immer getrennt – Freckenfeld und Gossersweiler-Stein werden nie zusammengefasst. */
export function gruppen(liste, mitMarkt) {
  const karte = new Map();
  for (const a of (Array.isArray(liste) ? liste : [])) {
    const art = a.uebertrag ? 0 : a.monat ? 2 : 1;
    const k = [art, mitMarkt ? a.markt || '' : '', a.bereich || ''].join('|');
    if (!karte.has(k)) karte.set(k, { art, markt: mitMarkt ? a.markt || '' : '', bereich: a.bereich || 'ohne Bereich', uebertrag: !!a.uebertrag, monat: !!a.monat, aufgaben: [] });
    karte.get(k).aufgaben.push(a);
  }
  const rang = (m) => { const i = MARKT_FOLGE.indexOf(m); return i < 0 ? 99 : i; };
  return [...karte.values()].sort((x, y) => (rang(x.markt) - rang(y.markt)) || (x.art - y.art) || x.bereich.localeCompare(y.bereich, 'de'));
}
export function prioKlasse(p) {
  const t = String(p || '').toLowerCase();
  return t === 'hoch' ? 'marke marke-rot' : t === 'mittel' ? 'marke marke-gelb' : t === 'info' ? 'marke auf-marke-info' : 'marke';
}

/* ---------- Seite ---------- */
/* um: { h, setze, knopf, kopf, ruf, hinweis, ladeAnzeige, zeig, aktuell, ort, ortText, zurueck, geaendert } */
export async function zeigeAufgaben(um) {
  const { h, knopf, kopf, ruf, hinweis, ladeAnzeige, zeig, aktuell, ort, ortText, zurueck } = um;
  const mitMarkt = !ort.markt;
  const hausmeister = ort.bereich === 'Hausmeister';           /* Monatsaufgaben: kein Tageswechsel, Info für den Monat statt Übergabe */
  const pflegeMaerkte = Array.isArray(um.pflegeMaerkte) ? um.pflegeMaerkte : [];      /* Märkte mit Recht auf den ganzen Markt */
  let d = null, offenLaufend = new Set(), meldeUhr = null;

  const melden = () => {       /* Zähler in der Leiste nachziehen – gebündelt, nicht bei jedem Tippen */
    if (!um.geaendert) return;
    clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { if (aktuell()) um.geaendert(); }, 2500);
  };
  const tagIso = () => { const t = TAGE.find((x) => x[0] === merk.tag) || TAGE[1]; return t[2] === 0 || hausmeister ? null : tagPlus(d && d.heute ? d.heute : heuteBerlin(), t[2]); };

  async function laden(still) {
    if (!still) zeig(kopf('Aufgaben', ortText, zurueck()), ladeAnzeige('Aufgaben werden geladen …'));
    const args = { p_markt: ort.markt, p_bereich: ort.bereich };
    const t = tagIso(); if (t) args.p_tag = t;
    d = await ruf('ls_aufgaben', args) || {};
    if (!Array.isArray(d.aufgaben)) d.aufgaben = [];
    zeichne();
  }
  const neu = (still) => laden(still).catch((e) => { if (e.art !== 'sitzung') fehler(e); });
  function fehler(e) {
    zeig(kopf('Aufgaben', ortText, zurueck()), h('section', { class: 'karte' }, h('h2', {}, e.art === 'fehlt' ? 'Noch nicht angebunden' : 'Das hat nicht geklappt'),
      h('p', { class: e.art === 'fehlt' ? 'leise' : 'meldung meldung-fehler', role: e.art === 'fehlt' ? null : 'alert' },
        e.art === 'fehlt' ? 'Die Aufgaben werden gerade angebunden und erscheinen hier, sobald sie bereitstehen.' : e.message),
      h('div', {}, knopf('Erneut versuchen', () => neu()))));
  }

  /* ----- bestätigen und zurücknehmen ----- */
  const schluessel = (a) => a.id + '|' + a.datum;
  async function bestaetigen(a) {
    if (offenLaufend.has(schluessel(a))) return;
    if (a.datum < d.heute && !window.confirm('Sind Sie sicher, dass Sie eine Aufgabe vom ' + datumText(a.datum) + ' bestätigen möchten?')) return;
    await schreiben(a, 'ls_aufgabe_bestaetigen', (r) => {
      Object.assign(a, { erledigt: true, von: r.von || d.ich || '', am: r.am || '', verspaetet: !!r.verspaetet });
      if (r.schon) hinweis('Diese Aufgabe war schon bestätigt' + (r.von ? ' von ' + r.von : '') + '.');
    });
  }
  async function zuruecknehmen(a) {
    if (offenLaufend.has(schluessel(a))) return;
    await schreiben(a, 'ls_aufgabe_zuruecknehmen', () => { Object.assign(a, { erledigt: false, von: null, am: null, verspaetet: false }); });
  }
  async function schreiben(a, name, danach) {
    const k = schluessel(a);
    offenLaufend.add(k); zeichne(k);
    try {
      const r = await ruf(name, { p_aufgabe: a.id, p_datum: a.datum }) || {};
      danach(r); melden();
    } catch (e) {
      if (e.art === 'sitzung') return;
      hinweis(e.art === 'zugriff' ? 'Für diese Aufgabe haben Sie kein Recht.' : 'Nicht gespeichert: ' + e.message + ' Die Liste wird neu geladen.');
      offenLaufend.delete(k); if (aktuell()) await neu(true); return;
    }
    offenLaufend.delete(k); zeichne(k);
  }

  /* ----- Darstellung ----- */
  function umschalter(liste, aktiv, wahl, name, zahl) {
    return h('div', { class: 'umschalter', role: 'group', 'aria-label': name }, liste.map(([id, text]) =>
      h('button', { type: 'button', 'aria-pressed': String(id === aktiv), onclick: () => wahl(id) }, text, zahl && zahl(id) != null ? h('span', { class: 'auf-zahl' }, String(zahl(id))) : null)));
  }
  function zeileVon(a) {
    const laeuft = offenLaufend.has(schluessel(a));
    const marken = [
      a.uebertrag ? h('span', { class: 'marke marke-rot' }, 'Übertrag vom ' + datumKurz(a.datum)) : null,
      a.prio ? h('span', { class: prioKlasse(a.prio) }, a.prio) : null,
      a.uebertrag && a.prio_alt && a.prio_alt !== a.prio ? h('span', { class: 'auf-neben' }, 'ursprünglich ' + a.prio_alt) : null,
      h('span', { class: 'auf-neben' }, a.art_text || ''),
      a.verspaetet ? h('span', { class: 'marke marke-gelb' }, 'verspätet bestätigt') : null];
    const text = h('span', { class: 'auf-text' }, h('span', { class: 'auf-titel' }, a.titel || ''), h('span', { class: 'auf-marken' }, marken),
      a.erledigt ? h('span', { class: 'auf-wer' }, 'Erledigt von ' + (a.von || 'unbekannt') + (a.am ? ' · ' + zeitText(a.am) : '')) : null);
    if (a.erledigt) {
      return h('li', { class: 'auf-zeile auf-erledigt', 'data-k': schluessel(a) },
        h('span', { class: 'auf-haken auf-haken-an', 'aria-hidden': 'true' }, '✓'), text,
        h('button', { type: 'button', class: 'knopf auf-zurueck', disabled: laeuft, onclick: () => zuruecknehmen(a), 'aria-label': 'Bestätigung zurücknehmen: ' + (a.titel || '') }, laeuft ? '…' : 'Zurücknehmen'));
    }
    return h('li', { class: 'auf-zeile', 'data-k': schluessel(a) },
      h('button', { type: 'button', class: 'auf-tippen', disabled: laeuft, onclick: () => bestaetigen(a), 'aria-label': 'Als erledigt bestätigen: ' + (a.titel || '') },
        h('span', { class: 'auf-haken', 'aria-hidden': 'true' }, laeuft ? '…' : ''), text));
  }
  function gruppeVon(g) {
    const alle = (d.aufgaben || []).filter((a) => !!a.uebertrag === g.uebertrag && !!a.monat === g.monat && (a.bereich || 'ohne Bereich') === g.bereich && (!mitMarkt || (a.markt || '') === g.markt));
    const offenAlle = alle.filter((a) => !a.erledigt).length;
    const titel = [g.markt, g.uebertrag ? 'Übertrag · ' + g.bereich : g.bereich].filter(Boolean).join(' · ');
    const unter = g.uebertrag ? 'Offen geblieben am ' + datumText(g.aufgaben[0].datum) + ' – die Dringlichkeit ist um eine Stufe erhöht.'
      : g.monat ? 'Monatsaufgaben ' + monatText(d.tag) : '';
    return h('section', { class: 'karte auf-gruppe' + (g.uebertrag ? ' auf-gruppe-ueber' : '') },
      h('div', { class: 'karte-kopf' }, h('h2', {}, titel), h('span', { class: offenAlle ? 'auf-stand ton-r' : 'auf-stand ton-g' }, offenAlle ? offenAlle + ' von ' + alle.length + ' offen' : 'alles erledigt')),
      unter ? h('p', { class: 'leise' }, unter) : null,
      h('ul', { class: 'auf-liste' }, g.aufgaben.map(zeileVon)));
  }
  function infoKarte() {          /* Hausmeister: Info für den laufenden Monat, bei "Alle Märkte" eine je Markt (wie in meinMarkt) */
    const feld = h('textarea', { id: 'auf-hm-info', rows: '3', maxlength: '500', placeholder: 'Info für den Hausmeister eingeben …' });
    const meldung = h('p', { class: 'leise', role: 'status' }, '');
    const taste = knopf('Info für diesen Monat speichern', async () => {
      const text = feld.value.trim();
      if (!text) { meldung.className = 'meldung meldung-fehler'; meldung.textContent = 'Bitte zuerst eine Info eingeben.'; feld.focus(); return; }
      taste.disabled = true;
      try {
        const r = await ruf('ls_aufgabe_hm_info', { p_markt: ort.markt, p_text: text }) || {};
        feld.value = ''; hinweis('Info für ' + monatText(r.von || d.heute) + ' gespeichert' + (Number(r.angelegt) > 1 ? ' – für ' + r.angelegt + ' Märkte.' : '.'));
        melden(); neu(true); return;
      } catch (e) {
        if (e.art === 'sitzung') return;
        meldung.className = 'meldung meldung-fehler'; meldung.textContent = e.art === 'zugriff' ? 'Dafür haben Sie kein Recht.' : e.art === 'fehlt' ? 'Die Info für den Hausmeister ist noch nicht freigeschaltet.' : e.message;
      }
      taste.disabled = false;
    }, 'knopf-gelb');
    return h('section', { class: 'karte' }, h('h2', {}, 'Info für den Hausmeister'),
      h('p', { class: 'leise' }, 'Die Info steht den ganzen Monat ' + monatText(d.heute) + (ort.markt ? ' in ' + ort.markt : ' in jedem Markt') + ' bei den Hausmeister-Aufgaben und kann dort bestätigt werden.'),
      h('label', { class: 'feld' }, h('span', {}, 'Info'), feld), h('div', { class: 'reihe' }, taste), meldung);
  }
  function uebergabeKarte() {
    if (hausmeister) return infoKarte();
    if (!ort.markt) return null;
    const feld = h('textarea', { id: 'auf-uebergabe', rows: '3', maxlength: '500', placeholder: 'Info für morgen eingeben …' });
    const meldung = h('p', { class: 'leise', role: 'status' }, '');
    const taste = knopf('Info für morgen speichern', async () => {
      const text = feld.value.trim();
      if (!text) { meldung.className = 'meldung meldung-fehler'; meldung.textContent = 'Bitte zuerst eine Info eingeben.'; feld.focus(); return; }
      taste.disabled = true;
      try {
        const r = await ruf('ls_aufgabe_uebergabe', { p_markt: ort.markt, p_bereich: ort.bereich, p_text: text }) || {};
        feld.value = ''; meldung.className = 'meldung meldung-gut';
        meldung.textContent = 'Gespeichert für ' + (r.wochentag ? r.wochentag + ', ' : '') + datumText(r.datum) + '. Die Info erscheint dort als Aufgabe.';
        if (merk.tag === 'morgen') neu(true);
      } catch (e) {
        if (e.art === 'sitzung') return;
        meldung.className = 'meldung meldung-fehler'; meldung.textContent = e.art === 'zugriff' ? 'Dafür haben Sie kein Recht.' : 'Die Info wurde nicht gespeichert. ' + e.message;
      }
      taste.disabled = false;
    }, 'knopf-gelb');
    return h('section', { class: 'karte' }, h('h2', {}, 'Übergabe an morgen'),
      h('p', { class: 'leise' }, 'Die Info erscheint am nächsten Arbeitstag als Aufgabe' + (ort.bereich ? ' im Bereich ' + ort.bereich : ' im Bereich Markt') + ' und kann dort bestätigt werden.'),
      h('label', { class: 'feld' }, h('span', {}, 'Info für morgen'), feld), h('div', { class: 'reihe' }, taste), meldung);
  }

  function zeichne(fokusSchluessel) {
    if (!aktuell() || !d) return;
    if (merk.ansicht === 'kontrolle' && d.kontrolle) { zeichneKontrolle(); return; }
    if (merk.ansicht === 'pflege' && pflegeMaerkte.length) {      /* Aufgabenpflege liegt in pflege.js – nur mit Recht auf den ganzen Markt */
      zeigePflege(um, { markt: ort.markt, maerkte: pflegeMaerkte, zurueck: () => knopf('‹ Aufgaben', () => { merk.ansicht = 'liste'; neu(); }) });
      return;
    }
    const z = zaehlen(d.aufgaben), sicht = filtern(d.aufgaben, merk.filter), gr = gruppen(sicht, mitMarkt);
    const anteil = z.gesamt ? Math.round(100 * (z.gesamt - z.offen) / z.gesamt) : 0;
    const zahl = (id) => id === 'offen' ? z.offen + z.uebertrag : id === 'erledigt' ? z.erledigt : d.aufgaben.length;
    const teile = [
      kopf('Aufgaben', ortText + ' · ' + (d.wochentag || '') + ', ' + datumText(d.tag), zurueck(),
        pflegeMaerkte.length ? knopf('Pflege', () => { merk.ansicht = 'pflege'; zeichne(); }) : null,
        d.kontrolle ? knopf('Kontrolle', () => { merk.ansicht = 'kontrolle'; zeichne(); }) : null, knopf('Aktualisieren', () => neu(true))),
      h('section', { class: 'karte auf-steuer' },
        h('div', { class: 'reihe' }, hausmeister ? null : umschalter(TAGE, merk.tag, (id) => { merk.tag = id; neu(true); }, 'Tag'),
          umschalter(FILTER, merk.filter, (id) => { merk.filter = id; zeichne(); }, 'Anzeige', zahl)),
        h('div', { class: 'auf-fortschritt' },
          h('div', { class: 'auf-gross' }, h('span', { class: 'auf-gross-zahl ' + (z.offen ? 'ton-r' : 'ton-g') }, String(z.offen)), h('span', {}, ' von ' + z.gesamt + ' offen' + (z.uebertrag ? ' · dazu ' + z.uebertrag + ' Übertrag' : ''))),
          h('div', { class: 'auf-bahn', role: 'img', 'aria-label': anteil + ' Prozent erledigt' }, h('span', { class: 'auf-fuell', stil: { width: anteil + '%' } }))),
        h('p', { class: 'leise' }, 'Antippen bestätigt die Aufgabe als erledigt' + (d.ich ? ' – eingetragen wird ' + d.ich : '') + '. Der Stand gilt auch in meinMarkt.'))];
    if (d.arbeitstag === false) teile.push(h('div', { class: 'merk' }, 'An Sonntagen und Feiertagen in Rheinland-Pfalz bleiben wiederkehrende Aufgaben leer.'));
    if (!d.aufgaben.length) teile.push(h('section', { class: 'karte' }, h('p', { class: 'leise' }, 'Für ' + datumText(d.tag) + ' steht in dieser Auswahl nichts an.')));
    else if (!sicht.length) teile.push(h('section', { class: 'karte' }, h('p', { class: 'auf-leer' }, merk.filter === 'erledigt' ? 'An diesem Tag ist noch keine Aufgabe bestätigt.' : 'Keine offenen Aufgaben – alles erledigt.')));
    gr.forEach((g) => teile.push(gruppeVon(g)));
    const ue = uebergabeKarte(); if (ue) teile.push(ue);
    const oben = window.scrollY;
    if (!zeig(teile)) return;
    window.scrollTo(0, oben);
    if (fokusSchluessel) {
      const li = [...document.querySelectorAll('.auf-zeile')].find((el) => el.getAttribute('data-k') === fokusSchluessel);
      const ziel = li && li.querySelector('button:not([disabled])');
      if (ziel) ziel.focus({ preventScroll: true });
    }
  }

  /* ----- Kontrolle / Historie (nur mit Recht auf den ganzen Markt) ----- */
  let kon = null, konFehler = '', konLaedt = false;
  async function kontrolleLaden() {
    konLaedt = true; konFehler = ''; zeichneKontrolle();
    try { kon = await ruf('ls_aufgaben_kontrolle', { p_markt: ort.markt, p_bereich: ort.bereich, p_von: merk.von, p_bis: merk.bis, p_status: merk.status }) || {}; }
    catch (e) { if (e.art === 'sitzung') return; kon = null; konFehler = e.art === 'zugriff' ? 'Kein Zugriff auf die Kontrolle.' : e.message; }
    konLaedt = false; zeichneKontrolle();
  }
  function zeichneKontrolle() {
    if (!aktuell()) return;
    if (!merk.bis || merk.bis > d.heute) merk.bis = d.heute;
    if (!merk.von || merk.von > merk.bis) merk.von = tagPlus(merk.bis, -6);
    const von = h('input', { type: 'date', value: merk.von, max: d.heute, onchange: (e) => { merk.von = e.target.value; } });
    const bis = h('input', { type: 'date', value: merk.bis, max: d.heute, onchange: (e) => { merk.bis = e.target.value; } });
    const status = h('select', { onchange: (e) => { merk.status = e.target.value; } }, STATUS.map(([id, t]) => h('option', { value: id, selected: id === merk.status }, t)));
    const teile = [
      kopf('Aufgaben – Kontrolle', ortText + ' · rückwirkend nach Zeitraum', knopf('‹ Aufgaben', () => { merk.ansicht = 'liste'; zeichne(); })),
      h('section', { class: 'karte' }, h('div', { class: 'felder' },
        h('label', { class: 'feld' }, h('span', {}, 'Von'), von), h('label', { class: 'feld' }, h('span', {}, 'Bis'), bis), h('label', { class: 'feld' }, h('span', {}, 'Status'), status)),
        h('div', { class: 'reihe' }, knopf('Anzeigen', kontrolleLaden, 'knopf-gelb', { disabled: konLaedt })),
        konFehler ? h('p', { class: 'meldung meldung-fehler', role: 'alert' }, konFehler) : null)];
    if (konLaedt) teile.push(ladeAnzeige('Kontrolle wird geladen …'));
    else if (kon) {
      const zl = Array.isArray(kon.zeilen) ? kon.zeilen : [];
      teile.push(h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' }, [['Aufgaben', kon.gesamt, 'ton-m'], ['Erledigt', kon.erledigt, 'ton-g'], ['Offen', kon.offen, kon.offen ? 'ton-r' : 'ton-g'], ['Verspätet bestätigt', kon.verspaetet, kon.verspaetet ? 'ton-y' : 'ton-m']]
        .map(([n, w, t]) => h('div', { class: 'kz' }, h('div', {}, h('div', { class: 'kz-name' }, n), h('div', { class: 'kz-wert ' + t }, Number(w || 0).toLocaleString('de-DE')))))));
      const karte = h('section', { class: 'karte' }, h('div', {}, h('h2', {}, datumText(kon.von) + ' bis ' + datumText(kon.bis)),
        h('div', { class: 'leise' }, Number(kon.treffer || 0).toLocaleString('de-DE') + ' Zeilen' + (Number(kon.treffer) > zl.length ? ' – angezeigt sind die ersten ' + zl.length : '') + '. Hausmeister-Aufgaben stehen je Monat einmal.')));
      if (!zl.length) karte.append(h('p', { class: 'leise' }, 'Keine Treffer für diese Auswahl.'));
      else {
        const spalten = ['Datum', ...(mitMarkt ? ['Markt'] : []), 'Bereich', 'Aufgabe', 'Status', 'Erledigt von', 'Zeit'];
        karte.append(h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Kontrolle – waagrecht rollbar' },
          h('table', { class: 'tafel auf-kontrolle', stil: { 'min-width': (mitMarkt ? 900 : 780) + 'px' } },
            h('thead', {}, h('tr', {}, spalten.map((s) => h('th', { scope: 'col' }, s)))),
            h('tbody', {}, zl.map((r) => h('tr', {},
              h('td', {}, r.monat ? monatText(r.datum) : datumText(r.datum)), mitMarkt ? h('td', {}, r.markt || '') : null, h('td', {}, r.bereich || ''),
              h('td', {}, r.titel || ''), h('td', { class: r.erledigt ? (r.verspaetet ? 'z-y' : 'z-g') : 'z-r' }, r.erledigt ? (r.verspaetet ? 'verspätet' : 'erledigt') : 'offen'),
              h('td', {}, r.von || ''), h('td', {}, zeitText(r.am))))))));
      }
      teile.push(karte);
    }
    zeig(teile);
  }

  await neu();
}
