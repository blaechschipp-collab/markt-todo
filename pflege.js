/* Leitstand – Aufgabenpflege (anlegen, ändern, sortieren, löschen) und Protokoll der Rücknahmen.
   Eigenes Modul; die Helfer (h, knopf, kopf, ruf, hinweis …) kommen als Parameter aus app.js bzw. aufgaben.js.
   Daten: ls_aufgaben_pflege · ls_aufgabe_anlegen · ls_aufgabe_aendern · ls_aufgabe_loeschen · ls_aufgaben_reihenfolge · ls_admin_ruecknahmen.
   Geschrieben wird in die Tabelle tasks im Format der heutigen App (meinMarkt) – beide zeigen denselben Stand.
   Pflege nur mit Recht auf den ganzen Markt (Marktleitung, Verwaltung) – die Datenbank prüft das bei jedem Aufruf.
   Es wird nie HTML aus Daten zusammengesetzt – alle Texte gehen über textContent. */

export const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const TAG_KURZ = { Montag: 'Mo', Dienstag: 'Di', Mittwoch: 'Mi', Donnerstag: 'Do', Freitag: 'Fr', Samstag: 'Sa', Sonntag: 'So' };
const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const PRIO_NEU = ['hoch', 'mittel', 'niedrig'], PRIO_ALLE = ['hoch', 'mittel', 'niedrig', 'info'];
export const THEMEN = { aufgabe: 'Aufgabe: Haken zurückgenommen', aufgabe_geloescht: 'Aufgabe gelöscht', aufgabe_geaendert: 'Aufgabe geändert',
  werbung: 'Werbung: Haken zurückgenommen', neg: 'Negativer Bestand: zurückgenommen', dispo: 'Dispo: zurückgenommen', bev: 'Bevorratung: zurückgenommen',
  backshop_fach: 'Backshop: Fach am Tablet geändert', backshop_verkauf: 'Backshop: Regalplatz geändert' };

const merk = { markt: '', bereich: '', suche: '', anzahl: 100, thema: '' };

/* ---------- reine Helfer (auch für test/pflege.test.mjs) ---------- */
const dat = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; };
export function monatKurz(ym) {             /* 2026-12 -> Dez 2026 */
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  return m ? MONATE[Number(m[2]) - 1] + ' ' + m[1] : String(ym || '');
}
/* Monate zur Auswahl: laufendes Jahr und Folgejahr (die heutige App bietet nur das laufende Jahr) */
export function monateListe(heuteIso) {
  const j = Number(String(heuteIso || '').slice(0, 4)) || new Date().getFullYear(), aus = [];
  for (const jahr of [j, j + 1]) for (let m = 1; m <= 12; m++) aus.push(jahr + '-' + String(m).padStart(2, '0'));
  return aus;
}
/* "Mo, Di, Sa" · "Jan 2026, Feb 2026" · "19.12.2026 – 24.12.2026" */
export function zeitText(g) {
  const z = Array.isArray(g && g.zeilen) ? g.zeilen : [];
  if (g.art === 'recurring') return z.map((x) => TAG_KURZ[x.tag] || x.tag || '?').join(', ') || '–';
  if (g.art === 'monthly') return z.map((x) => monatKurz(x.monat)).join(', ') || '–';
  return z.map((x) => dat(x.von) + (x.bis && x.bis !== x.von ? ' – ' + dat(x.bis) : '')).filter(Boolean).join(', ') || '–';
}
export const idsVon = (g) => (Array.isArray(g && g.zeilen) ? g.zeilen : []).map((x) => x.id);
/* Verschieben wie in der heutigen App: hoch, runter, ganz nach oben, ganz nach unten. Liefert eine neue Liste. */
export function verschiebe(liste, i, richtung) {
  const l = [...liste], ziel = richtung === 'first' ? 0 : richtung === 'last' ? l.length - 1 : richtung === 'up' ? i - 1 : richtung === 'down' ? i + 1 : i;
  if (i < 0 || i >= l.length || ziel < 0 || ziel >= l.length || ziel === i) return l;
  const [x] = l.splice(i, 1); l.splice(ziel, 0, x);
  return l;
}
export function filterGruppen(gruppen, bereich, suche) {
  const s = String(suche || '').trim().toLowerCase();
  return (Array.isArray(gruppen) ? gruppen : []).filter((g) => (!bereich || g.area === bereich)
    && (!s || [g.titel, g.area, g.bereich, g.art_text, g.prio].join(' ').toLowerCase().includes(s)));
}
/* Was hat sich gegenüber der Gruppe geändert? neu = { titel, area, prio, tage[], monate[], von, bis } */
export function aenderungen(g, neu) {
  const z = Array.isArray(g.zeilen) ? g.zeilen : [], feld = g.art === 'monthly' ? 'monat' : 'tag';
  const soll = g.art === 'monthly' ? (neu.monate || []) : g.art === 'recurring' ? (neu.tage || []) : null;
  const ist = z.map((x) => x[feld]);
  const dazu = soll ? soll.filter((x) => !ist.includes(x)) : [], weg = soll ? z.filter((x) => !soll.includes(x[feld])) : [];
  const kopf = neu.titel !== g.titel || neu.area !== g.area || neu.prio !== g.prio;
  const zeitraum = !soll && z.length === 1 && !!neu.von && (neu.von !== z[0].von || (neu.bis || neu.von) !== z[0].bis);
  return { kopf, zeitraum, dazu, weg, bleibt: soll ? z.filter((x) => soll.includes(x[feld])) : z, leer: !!soll && !soll.length };
}
/* Protokoll: eine Zeile in Worten. e = { thema, was, vorher } */
const zeitKurz = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(t || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] + ', ' + m[4] + ':' + m[5] + ' Uhr' : ''; };
export function vorherText(e) {
  const v = e && e.vorher, liste = Array.isArray(v) ? v : [];
  if (e.thema === 'aufgabe_geloescht' && v && !Array.isArray(v)) {
    const a = Array.isArray(v.aufgaben) ? v.aufgaben : [], b = Array.isArray(v.bestaetigungen) ? v.bestaetigungen : [], x = a[0] || {};
    const wann = a.map((t) => TAG_KURZ[t.day] || (t.month ? monatKurz(t.month) : '') || (t.start_date ? dat(t.start_date) + (t.end_date && t.end_date !== t.start_date ? ' – ' + dat(t.end_date) : '') : '')).filter(Boolean);
    const letzte = b.length ? b[b.length - 1] : null;
    return [[x.area, x.priority, x.task_type === 'recurring' ? 'wiederholend' : x.task_type === 'single' ? 'einmalig' : x.task_type === 'handover' ? 'Übergabe/Info' : x.task_type === 'monthly' ? 'monatlich' : x.task_type].filter(Boolean).join(' · '),
      wann.length ? 'galt: ' + wann.join(', ') : '',
      b.length ? b.length + (b.length === 1 ? ' Bestätigung' : ' Bestätigungen') + ' mit gelöscht' + (letzte ? ' (letzte von ' + (letzte.done_by || 'unbekannt') + ' für den ' + dat(letzte.done_date) + ')' : '') : 'keine Bestätigungen'].filter(Boolean);
  }
  if (e.thema === 'aufgabe_geaendert' && v && !Array.isArray(v)) {
    const x = (Array.isArray(v.aufgaben) ? v.aufgaben : [])[0] || {}, n = v.neu || {}, aus = [];
    if (n.titel != null && n.titel !== x.title) aus.push('Bezeichnung vorher: ' + (x.title || '–') + ' – jetzt: ' + n.titel);
    if (n.area != null && n.area !== x.area) aus.push('Bereich vorher: ' + (x.area || '–') + ' – jetzt: ' + n.area);
    if (n.prio != null && n.prio !== x.priority) aus.push('Wichtigkeit vorher: ' + (x.priority || '–') + ' – jetzt: ' + n.prio);
    if (n.von) aus.push('Zeitraum vorher: ' + dat(x.start_date) + (x.end_date && x.end_date !== x.start_date ? ' – ' + dat(x.end_date) : '') + ' – jetzt: ' + dat(n.von) + (n.bis && n.bis !== n.von ? ' – ' + dat(n.bis) : ''));
    return aus.length ? aus : ['geändert'];
  }
  if (e.thema === 'backshop_fach' && v && v.fach) return ['vorher: ' + (v.fach.fremd ? 'Fremdware' : (v.fach.artikel || []).map((a) => a.name).join(' · ') || '–')];
  if (e.thema === 'backshop_verkauf' && v && v.zuordnung) return ['vorher: ' + (v.zuordnung.antwort === 'platz' ? 'Regal ' + v.zuordnung.regal + ', Platz ' + v.zuordnung.platz : 'nicht im Backshop-Regal')];
  /* Haken zurückgenommen: wer hatte wann bestätigt */
  return liste.slice(0, 5).map((x) => {
    const wer = x.done_by || x.erledigt_von || x.von || x.abgehakt_von || '', am = zeitKurz(x.done_at || x.erledigt_am || x.ticked_at || x.abgehakt_am || x.am || '');
    const tag = x.done_date ? ' für den ' + dat(x.done_date) : '';
    return 'war bestätigt' + (wer ? ' von ' + wer : '') + (am ? ' am ' + am : '') + tag;
  }).concat(liste.length > 5 ? ['… und ' + (liste.length - 5) + ' weitere'] : []);
}
export function zeitBerlin(ts) {            /* Zeitstempel mit Zone -> 19.12.2026, 12:30 Uhr (deutsche Zeit) */
  const d = new Date(ts);
  if (!ts || isNaN(d)) return '';
  const t = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
  return t + ' Uhr';
}

/* ================= Aufgabenpflege ================= */
/* um: Helfer wie in aufgaben.js · wahl: { markt (fest oder null), maerkte [], zurueck() -> Element } */
export async function zeigePflege(um, wahl) {
  const { h, knopf, kopf, ruf, hinweis, ladeAnzeige, zeig, aktuell } = um;
  const maerkte = (wahl.maerkte || []).slice();
  let markt = wahl.markt || (maerkte.includes(merk.markt) ? merk.markt : maerkte[0]) || '';
  let d = null, offen = null, laeuft = false, fehlt = false, meldung = null;
  const neu = { area: '', titel: '', prio: 'hoch', art: 'recurring', tage: [], monate: [], von: '', bis: '' };

  const sag = (text, gut) => { meldung = text ? { text, gut: !!gut } : null; };
  const fehlerText = (e) => e.art === 'zugriff' ? 'Dafür haben Sie kein Recht – die Aufgabenpflege braucht das Recht auf den ganzen Markt.' : e.message;

  async function laden(still) {
    if (!still) zeichneLaden();
    try { d = await ruf('ls_aufgaben_pflege', { p_markt: markt }) || {}; fehlt = false; }
    catch (e) {
      if (e.art === 'sitzung') return;
      d = null; fehlt = e.art === 'fehlt'; sag(fehlt ? '' : fehlerText(e));
    }
    if (d) { if (!Array.isArray(d.gruppen)) d.gruppen = []; if (!Array.isArray(d.bereiche)) d.bereiche = []; }
    if (d && !d.bereiche.some((b) => b.area === neu.area)) neu.area = (d.bereiche.find((b) => b.area === 'Markt') || d.bereiche[0] || {}).area || '';
    if (d && merk.bereich && !d.gruppen.some((g) => g.area === merk.bereich)) merk.bereich = '';
    zeichne();
  }
  const kopfzeile = () => kopf('Aufgaben – Pflege', (markt || 'Markt wählen') + ' · anlegen, ändern, sortieren und löschen', wahl.zurueck());
  function zeichneLaden() { zeig(kopfzeile(), ladeAnzeige('Aufgaben werden geladen …')); }
  const nachSchreiben = async (text) => { sag(text, true); if (um.geaendert) um.geaendert(); if (aktuell()) await laden(true); };

  /* ----- Schreiben ----- */
  async function tun(arbeit) {
    if (laeuft) return;
    laeuft = true; sag(''); zeichne();
    try { await arbeit(); }
    catch (e) { if (e.art === 'sitzung') return; laeuft = false; sag(fehlerText(e)); if (aktuell()) await laden(true); return; }
    laeuft = false; zeichne();
  }
  const anlegen = () => tun(async () => {
    const hm = neu.area === 'Hausmeister', titel = neu.titel.trim();
    if (!titel) { sag('Bitte eine Bezeichnung eingeben.'); return; }
    if (hm && !neu.monate.length) { sag('Bitte mindestens einen Monat auswählen.'); return; }
    if (!hm && neu.art === 'recurring' && !neu.tage.length) { sag('Bitte mindestens einen Tag auswählen.'); return; }
    if (!hm && neu.art === 'single' && !neu.von) { sag('Bitte ein Startdatum auswählen.'); return; }
    const r = await ruf('ls_aufgabe_anlegen', { p_markt: markt, p_area: neu.area, p_titel: titel, p_prio: neu.prio, p_art: hm ? 'recurring' : neu.art,
      p_tage: !hm && neu.art === 'recurring' ? neu.tage : null, p_monate: hm ? neu.monate : null,
      p_von: !hm && neu.art === 'single' ? neu.von : null, p_bis: !hm && neu.art === 'single' ? (neu.bis || neu.von) : null }) || {};
    const n = Number(r.angelegt) || 0, da = Number(r.vorhanden) || 0;
    if (n) { neu.titel = ''; neu.tage = []; neu.monate = []; }
    await nachSchreiben(n ? 'Aufgabe gespeichert' + (da ? ' – ' + da + (hm ? ' Monat' : ' Tag') + (da === 1 ? '' : 'e') + ' gab es schon' : '') + '.' : 'Diese Aufgabe gibt es schon – nichts angelegt.');
  });
  const loeschen = (g) => {
    const ids = idsVon(g), haken = Number(g.haken) || 0;
    if (!window.confirm('Die Aufgabe „' + g.titel + '“ wirklich komplett löschen?\n\n' + (ids.length > 1 ? ids.length + ' Zeilen (' + zeitText(g) + ')' : zeitText(g))
      + (haken ? ' und ' + haken + (haken === 1 ? ' Bestätigung' : ' Bestätigungen') : '') + ' werden entfernt – auch in meinMarkt. Das Löschen wird protokolliert.')) return;
    tun(async () => { await ruf('ls_aufgabe_loeschen', { p_ids: ids }); offen = null; await nachSchreiben('Aufgabe „' + g.titel + '“ gelöscht.'); });
  };
  const speichern = (g, e) => {
    const neuStand = { titel: e.titel.trim(), area: e.area, prio: e.prio, tage: e.tage, monate: e.monate, von: e.von, bis: e.bis || e.von }, a = aenderungen(g, neuStand);
    if (!neuStand.titel) { sag('Bitte eine Bezeichnung eingeben.'); zeichne(); return; }
    if (a.leer) { sag(g.art === 'monthly' ? 'Bitte mindestens einen Monat stehen lassen – oder die Aufgabe löschen.' : 'Bitte mindestens einen Tag stehen lassen – oder die Aufgabe löschen.'); zeichne(); return; }
    if (!a.kopf && !a.zeitraum && !a.dazu.length && !a.weg.length) { offen = null; sag(''); zeichne(); return; }
    const hakenWeg = a.weg.reduce((s, x) => s + (Number(x.haken) || 0), 0);
    if (a.weg.length && !window.confirm((g.art === 'monthly' ? a.weg.map((x) => monatKurz(x.monat)).join(', ') : a.weg.map((x) => x.tag).join(', ')) + ' wird bei „' + g.titel + '“ entfernt'
      + (hakenWeg ? ' – samt ' + hakenWeg + (hakenWeg === 1 ? ' Bestätigung' : ' Bestätigungen') : '') + '. Das wird protokolliert. Fortfahren?')) return;
    tun(async () => {
      if (a.kopf || a.zeitraum) await ruf('ls_aufgabe_aendern', { p_ids: idsVon(g), p_titel: neuStand.titel, p_area: neuStand.area, p_prio: neuStand.prio, p_von: a.zeitraum ? neuStand.von : null, p_bis: a.zeitraum ? neuStand.bis : null });
      if (a.dazu.length) await ruf('ls_aufgabe_anlegen', { p_markt: markt, p_area: neuStand.area, p_titel: neuStand.titel, p_prio: neuStand.prio, p_art: 'recurring',
        p_tage: g.art === 'recurring' ? a.dazu : null, p_monate: g.art === 'monthly' ? a.dazu : null, p_von: null, p_bis: null, p_sortierung: g.sortierung == null ? null : g.sortierung });
      if (a.weg.length) await ruf('ls_aufgabe_loeschen', { p_ids: a.weg.map((x) => x.id) });
      offen = null; await nachSchreiben('Aufgabe „' + neuStand.titel + '“ gespeichert.');
    });
  };
  const schieben = (g, richtung) => {
    const liste = d.gruppen.filter((x) => x.area === g.area && !x.vorbei), i = liste.indexOf(g), neuFolge = verschiebe(liste, i, richtung);
    if (neuFolge.every((x, k) => x === liste[k])) return;
    tun(async () => {
      await ruf('ls_aufgaben_reihenfolge', { p_markt: markt, p_area: g.area, p_gruppen: neuFolge.map(idsVon) });
      await nachSchreiben('Reihenfolge im Bereich ' + g.area + ' gespeichert.');
    });
  };

  /* ----- Darstellung ----- */
  const feld = (name, el) => h('label', { class: 'feld' }, h('span', {}, name), el);
  const wahlfeld = (werte, wert, setzen, text) => h('select', { onchange: (ev) => { setzen(ev.target.value); zeichne(); } }, werte.map((w) => h('option', { value: w, selected: w === wert }, text ? text(w) : w)));
  const areaText = (a) => { const b = (d.bereiche.find((x) => x.area === a) || {}).bereich; return b && b !== a ? a + ' (' + b + ')' : a; };
  function kreuze(liste, gewaehlt, text, name) {        /* Tage oder Monate zum Ankreuzen; gewaehlt wird direkt verändert */
    return h('div', { class: 'pf-kreuze', role: 'group', 'aria-label': name }, liste.map((w) => h('label', { class: 'pf-kreuz' },
      h('input', { type: 'checkbox', checked: gewaehlt.includes(w), onchange: (ev) => { const i = gewaehlt.indexOf(w); if (ev.target.checked && i < 0) gewaehlt.push(w); if (!ev.target.checked && i >= 0) gewaehlt.splice(i, 1); } }), text(w))));
  }
  function monatsWahl(gewaehlt, zusaetzlich) {
    const alle = [...new Set([...(zusaetzlich || []), ...monateListe(d.heute)])].sort(), jahre = [...new Set(alle.map((m) => m.slice(0, 4)))];
    return jahre.map((j) => h('div', { class: 'pf-jahr' }, h('div', { class: 'reihe' }, h('strong', {}, j),
      knopf('Alle Monate ' + j, () => { for (const m of alle.filter((x) => x.startsWith(j))) if (!gewaehlt.includes(m)) gewaehlt.push(m); zeichne(); })),
      kreuze(alle.filter((m) => m.startsWith(j)), gewaehlt, (m) => MONATE[Number(m.slice(5)) - 1], 'Monate ' + j)));
  }
  function anlegenKarte() {
    const hm = neu.area === 'Hausmeister';
    const titel = h('input', { type: 'text', maxlength: '300', value: neu.titel, placeholder: 'Aufgabe eingeben', oninput: (ev) => { neu.titel = ev.target.value; } });
    return h('section', { class: 'karte pf-neu' }, h('h2', {}, 'Aufgabe anlegen'),
      h('div', { class: 'felder' },
        feld('Bereich', wahlfeld(d.bereiche.map((b) => b.area), neu.area, (w) => { neu.area = w; }, areaText)),
        feld('Wichtigkeit', wahlfeld(PRIO_NEU, neu.prio, (w) => { neu.prio = w; })),
        hm ? null : feld('Art', wahlfeld(['recurring', 'single'], neu.art, (w) => { neu.art = w; }, (w) => w === 'single' ? 'Einmalig / Zeitraum' : 'Wiederholend'))),
      feld('Bezeichnung', titel),
      hm ? h('div', { class: 'pf-block' }, h('div', { class: 'leise' }, 'Monate für den Hausmeister – ein Haken gilt für den ganzen Monat.'), monatsWahl(neu.monate))
        : neu.art === 'single' ? h('div', { class: 'felder' },
          feld('Von Datum', h('input', { type: 'date', value: neu.von, min: d.heute, onchange: (ev) => { neu.von = ev.target.value; } })),
          feld('Bis Datum (leer = ein Tag)', h('input', { type: 'date', value: neu.bis, min: d.heute, onchange: (ev) => { neu.bis = ev.target.value; } })))
          : h('div', { class: 'pf-block' }, h('div', { class: 'reihe' }, h('strong', {}, 'Tage'), knopf('Täglich Mo–Sa', () => { neu.tage = [...TAGE]; zeichne(); })),
            kreuze(TAGE, neu.tage, (t) => t, 'Tage')),
      d.dorfladen ? h('p', { class: 'leise' }, 'Dorfladen: Aufgaben gibt es hier für Markt und Hausmeister.') : null,
      h('div', { class: 'reihe' }, knopf('Aufgabe speichern', anlegen, 'knopf-gelb', { disabled: laeuft })));
  }
  function aendernFormular(g) {
    const e = offen.e, einmal = (g.art === 'single' || g.art === 'handover') && g.zeilen.length === 1;
    const bereiche = d.bereiche.map((b) => b.area).filter((a) => (a === 'Hausmeister') === (g.area === 'Hausmeister'));
    if (!bereiche.includes(g.area)) bereiche.unshift(g.area);
    return h('div', { class: 'pf-aendern' },
      feld('Bezeichnung', h('input', { type: 'text', maxlength: '300', value: e.titel, oninput: (ev) => { e.titel = ev.target.value; } })),
      h('div', { class: 'felder' },
        feld('Bereich', wahlfeld(bereiche, e.area, (w) => { e.area = w; }, areaText)),
        feld('Wichtigkeit', wahlfeld(PRIO_ALLE.includes(e.prio) ? PRIO_ALLE : [e.prio, ...PRIO_ALLE], e.prio, (w) => { e.prio = w; })),
        einmal ? feld('Von Datum', h('input', { type: 'date', value: e.von, onchange: (ev) => { e.von = ev.target.value; } })) : null,
        einmal ? feld('Bis Datum', h('input', { type: 'date', value: e.bis, onchange: (ev) => { e.bis = ev.target.value; } })) : null),
      g.art === 'recurring' ? h('div', { class: 'pf-block' }, h('div', { class: 'reihe' }, h('strong', {}, 'Tage'), knopf('Täglich Mo–Sa', () => { e.tage = [...TAGE]; zeichne(); })),
        kreuze([...new Set([...TAGE, ...g.zeilen.map((x) => x.tag).filter(Boolean)])], e.tage, (t) => t, 'Tage')) : null,
      g.art === 'monthly' ? h('div', { class: 'pf-block' }, monatsWahl(e.monate, g.zeilen.map((x) => x.monat).filter(Boolean))) : null,
      h('div', { class: 'reihe' }, knopf('Speichern', () => speichern(g, e), 'knopf-gelb', { disabled: laeuft }), knopf('Abbrechen', () => { offen = null; sag(''); zeichne(); })));
  }
  function gruppeZeile(g, liste) {
    const i = liste.indexOf(g), oben = i <= 0, unten = i < 0 || i >= liste.length - 1, auf = offen && offen.g === g, sortierbar = !g.vorbei && !merk.suche.trim();
    const pfeil = (zeichen, name, richtung, aus) => h('button', { type: 'button', class: 'knopf pf-pfeil', disabled: aus || laeuft || !sortierbar, 'aria-label': name + ': ' + g.titel, title: name, onclick: () => schieben(g, richtung) }, zeichen);
    const haken = Number(g.haken) || 0;
    return h('li', { class: 'pf-zeile' + (auf ? ' pf-offen' : '') },
      h('div', { class: 'pf-kopf' },
        g.vorbei ? null : h('div', { class: 'pf-pfeile' }, pfeil('⤒', 'Ganz nach oben', 'first', oben), pfeil('↑', 'Eine Position nach oben', 'up', oben), pfeil('↓', 'Eine Position nach unten', 'down', unten), pfeil('⤓', 'Ganz nach unten', 'last', unten)),
        h('div', { class: 'pf-text' }, h('span', { class: 'pf-titel' }, g.titel || '(ohne Bezeichnung)'),
          h('span', { class: 'pf-marken' }, g.prio ? h('span', { class: g.prio.toLowerCase() === 'hoch' ? 'marke marke-rot' : g.prio.toLowerCase() === 'mittel' ? 'marke marke-gelb' : 'marke' }, g.prio) : null,
            h('span', { class: 'auf-neben' }, g.art_text || ''), h('span', { class: 'auf-neben' }, zeitText(g)),
            haken ? h('span', { class: 'auf-neben' }, haken.toLocaleString('de-DE') + (haken === 1 ? ' Bestätigung' : ' Bestätigungen')) : null)),
        auf ? null : h('div', { class: 'reihe pf-taten' },
          knopf('Ändern', () => { offen = { g, e: { titel: g.titel, area: g.area, prio: g.prio, tage: g.zeilen.map((x) => x.tag).filter(Boolean), monate: g.zeilen.map((x) => x.monat).filter(Boolean), von: (g.zeilen[0] || {}).von || '', bis: (g.zeilen[0] || {}).bis || '' } }; sag(''); zeichne(); }, '', { disabled: laeuft, 'aria-label': 'Ändern: ' + g.titel }),
          knopf('Löschen', () => loeschen(g), 'pf-rot', { disabled: laeuft, 'aria-label': 'Löschen: ' + g.titel }))),
      auf ? aendernFormular(g) : null);
  }
  function listenKarten() {
    const sicht = filterGruppen(d.gruppen, merk.bereich, merk.suche), aktiv = sicht.filter((g) => !g.vorbei), alt = sicht.filter((g) => g.vorbei);
    const areas = [...new Set(d.gruppen.map((g) => g.area))].sort((a, b) => a.localeCompare(b, 'de'));
    const suche = h('input', { type: 'search', value: merk.suche, placeholder: 'Aufgabe suchen', 'aria-label': 'Aufgabe suchen', oninput: (ev) => { merk.suche = ev.target.value; }, onchange: () => zeichne(), onkeydown: (ev) => { if (ev.key === 'Enter') zeichne(); } });
    const teile = [h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Aufgaben in ' + markt), h('span', { class: 'leise' }, aktiv.length + (aktiv.length === 1 ? ' Aufgabe' : ' Aufgaben') + ' · Tage und Monate sind zusammengefasst')),
      h('div', { class: 'felder' }, feld('Bereich', wahlfeld(['', ...areas], merk.bereich, (w) => { merk.bereich = w; }, (w) => w ? areaText(w) : 'Alle Bereiche')), feld('Suche', suche)),
      h('p', { class: 'leise' }, 'Die Pfeile legen die Reihenfolge im Bereich fest – so erscheinen die Aufgaben auch in meinMarkt.' + (merk.suche.trim() ? ' Zum Sortieren bitte die Suche leeren.' : '')))];
    if (!aktiv.length) teile.push(h('section', { class: 'karte' }, h('p', { class: 'leise' }, d.gruppen.length ? 'Keine Aufgabe passt zu dieser Auswahl.' : 'Für diesen Markt sind noch keine Aufgaben angelegt.')));
    for (const a of [...new Set(aktiv.map((g) => g.area))]) {
      const ganz = d.gruppen.filter((g) => g.area === a && !g.vorbei), hier = aktiv.filter((g) => g.area === a);
      teile.push(h('section', { class: 'karte pf-bereich' }, h('div', { class: 'karte-kopf' }, h('h2', {}, areaText(a) || 'ohne Bereich'), h('span', { class: 'leise' }, hier.length + (hier.length === 1 ? ' Aufgabe' : ' Aufgaben'))),
        h('ul', { class: 'pf-liste' }, hier.map((g) => gruppeZeile(g, ganz)))));
    }
    if (alt.length) teile.push(h('details', { class: 'karte pf-alt' }, h('summary', {}, 'Abgelaufene Übergaben und einmalige Aufgaben (' + alt.length + ')'),
      h('p', { class: 'leise' }, 'Diese Einträge gelten an keinem Tag mehr. Sie können gelöscht werden.'),
      h('ul', { class: 'pf-liste' }, alt.map((g) => gruppeZeile(g, [])))));
    return teile;
  }
  function zeichne() {
    if (!aktuell()) return;
    const teile = [kopfzeile()];
    if (!wahl.markt && maerkte.length > 1) teile.push(h('section', { class: 'karte' }, feld('Markt', h('select', { onchange: (ev) => { markt = ev.target.value; merk.markt = markt; merk.bereich = ''; offen = null; sag(''); laden(); } },
      maerkte.map((m) => h('option', { value: m, selected: m === markt }, m))))));
    if (meldung) teile.push(h('p', { class: meldung.gut ? 'meldung meldung-gut' : 'meldung meldung-fehler', role: meldung.gut ? 'status' : 'alert' }, meldung.text));
    if (fehlt) teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Noch nicht freigeschaltet'),
      h('p', { class: 'leise' }, 'Die Aufgabenpflege erscheint hier, sobald die Erweiterung der Datenbank eingespielt ist. Bis dahin bleibt die Pflege in meinMarkt.')));
    else if (!d) teile.push(h('section', { class: 'karte' }, h('div', {}, knopf('Erneut versuchen', () => laden()))));
    else { teile.push(anlegenKarte()); teile.push(...listenKarten()); }
    const oben = window.scrollY;
    if (zeig(teile)) window.scrollTo(0, oben);
  }

  if (!markt) { zeig(kopfzeile(), h('section', { class: 'karte' }, h('p', { class: 'leise' }, 'Für die Aufgabenpflege ist das Recht auf einen ganzen Markt nötig.'))); return; }
  merk.markt = markt;
  await laden();
}

/* ================= Protokoll (nur Rolle Verwaltung) ================= */
export async function zeigeProtokoll(um) {
  const { h, knopf, kopf, ruf, ladeAnzeige, zeig, aktuell, zurueck } = um;
  let liste = null, fehler = null;
  const kopfzeile = () => kopf('Protokoll', 'Verwaltung · im Leitstand zurückgenommen, geändert oder gelöscht', knopf('Aktualisieren', () => laden()), zurueck ? zurueck() : null);
  async function laden() {
    zeig(kopfzeile(), ladeAnzeige('Protokoll wird geladen …'));
    try { const d = await ruf('ls_admin_ruecknahmen', { p_anzahl: merk.anzahl }); liste = Array.isArray(d) ? d : []; fehler = null; }
    catch (e) { if (e.art === 'sitzung') return; liste = null; fehler = e; }
    zeichne();
  }
  function zeichne() {
    if (!aktuell()) return;
    const teile = [kopfzeile()];
    if (fehler) {
      teile.push(h('section', { class: 'karte' }, h('h2', {}, fehler.art === 'fehlt' ? 'Noch nicht angebunden' : 'Das hat nicht geklappt'),
        h('p', { class: fehler.art === 'fehlt' ? 'leise' : 'meldung meldung-fehler', role: fehler.art === 'fehlt' ? null : 'alert' }, fehler.art === 'zugriff' ? 'Das Protokoll sieht nur die Verwaltung.' : fehler.art === 'fehlt' ? 'Das Protokoll erscheint hier, sobald es in der Datenbank bereitsteht.' : fehler.message),
        h('div', {}, knopf('Erneut versuchen', () => laden()))));
      zeig(teile); return;
    }
    const themen = [...new Set(liste.map((e) => e.thema).filter(Boolean))].sort(), sicht = liste.filter((e) => !merk.thema || e.thema === merk.thema);
    teile.push(h('section', { class: 'karte' },
      h('div', { class: 'felder' },
        h('label', { class: 'feld' }, h('span', {}, 'Art'), h('select', { onchange: (ev) => { merk.thema = ev.target.value; zeichne(); } },
          [h('option', { value: '', selected: !merk.thema }, 'Alle'), ...themen.map((t) => h('option', { value: t, selected: t === merk.thema }, THEMEN[t] || t))])),
        h('label', { class: 'feld' }, h('span', {}, 'Letzte Einträge'), h('select', { onchange: (ev) => { merk.anzahl = Number(ev.target.value) || 100; laden(); } },
          [100, 300, 500].map((n) => h('option', { value: String(n), selected: n === merk.anzahl }, String(n)))))),
      h('p', { class: 'leise' }, 'Erfasst wird, was im Leitstand zurückgenommen, geändert oder gelöscht wurde – mit dem Stand davor. Was in meinMarkt geschieht, steht hier nicht.')));
    if (!sicht.length) teile.push(h('section', { class: 'karte' }, h('p', { class: 'leise' }, liste.length ? 'Kein Eintrag dieser Art.' : 'Noch nichts zurückgenommen oder gelöscht.')));
    else teile.push(h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, sicht.length + (sicht.length === 1 ? ' Eintrag' : ' Einträge')), h('span', { class: 'leise' }, 'neueste zuerst')),
      h('ul', { class: 'pf-liste pr-liste' }, sicht.map((e) => h('li', { class: 'pr-zeile' },
        h('div', { class: 'pr-kopf' }, h('span', { class: e.thema === 'aufgabe_geloescht' ? 'marke marke-rot' : e.thema === 'aufgabe_geaendert' ? 'marke marke-gelb' : 'marke' }, THEMEN[e.thema] || e.thema || '–'),
          h('span', { class: 'pr-wann' }, zeitBerlin(e.zeit)), h('span', { class: 'pr-wer' }, e.benutzer || 'unbekannt')),
        h('div', { class: 'pr-was' }, e.was || '–'),
        h('div', { class: 'leise' }, [e.markt, e.bereich].filter(Boolean).join(' · ')),
        h('ul', { class: 'pr-vorher' }, vorherText(e).map((t) => h('li', {}, t))))))));
    zeig(teile);
  }
  await laden();
}
