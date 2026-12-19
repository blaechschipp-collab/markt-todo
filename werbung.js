/* Leitstand – Werbung: Wochencheck der Vollsortimenter, Werbebilder der Dorfläden, Unterlagen der Woche.
   Vorbild ist meinMarkt (mepKachelWerbung, mepKachelWerbungDorfladen, mepZeigeWerbung, mepWerbungAbhaken).
   Daten: ls_werbung(p_markt, p_bereich, p_jahr, p_kw) · Bestätigen: ls_werbung_abhaken(p_punkt_id, p_markt, p_erledigt).
   Bestätigt wird in derselben Tabelle wie in meinMarkt – beide Anwendungen zeigen denselben Stand.
   Die Helfer der Oberfläche kommen als Parameter aus app.js (h, knopf, kopf, zurueck, geh, ruf, hinweis, ladeAnzeige, L). */

const ART_FOLGE = ['Frist', 'Aktion', 'Platzierung', 'Bestellung', 'Hinweis'];
const BEREICH_FOLGE = ['Gesamtmarkt', 'Obst, Gemüse und Pflanzen', 'Gekühlte Frische', 'Bedienungstheke', 'Bäckerei', 'Markt', 'Getränke'];
const liste = (x) => (Array.isArray(x) ? x : []);

/* ---------- reine Logik (mit node prüfbar, test/werbung.test.mjs) ---------- */

/* Adresse einer Datei im öffentlichen Ablagefach. Nur Pfade ohne Sprünge und ohne Sonderwege. */
export function dateiUrl(basis, ablage, pfad) {
  const p = String(pfad == null ? '' : pfad), a = String(ablage || 'werbung');
  if (!p || !/^[A-Za-z0-9_-]+$/.test(a)) return '';
  const teile = p.split('/');
  if (teile.some((t) => !t || t === '.' || t === '..' || /[\\?#%]/.test(t))) return '';
  return String(basis || '').replace(/\/+$/, '') + '/storage/v1/object/public/' + a + '/' + teile.map(encodeURIComponent).join('/');
}
/* Punkte nach Bereich ordnen: Gesamtmarkt zuerst, dann die Bereiche in der Reihenfolge von meinMarkt */
export function nachBereich(punkte) {
  const m = new Map();
  for (const p of liste(punkte)) { const b = p.bereich || 'ohne Bereich'; if (!m.has(b)) m.set(b, []); m.get(b).push(p); }
  const rang = (b) => { const i = BEREICH_FOLGE.indexOf(b); return i < 0 ? 99 : i; };
  return [...m.entries()].sort((x, y) => rang(x[0]) - rang(y[0]) || x[0].localeCompare(y[0], 'de'))
    .map(([bereich, p]) => ({ bereich, punkte: p, offen: p.filter((x) => !x.erledigt).length }));
}
/* Innerhalb eines Bereichs: offene zuerst, dann Frist vor Aktion vor Platzierung vor Bestellung vor Hinweis */
export function sortiert(punkte) {
  const rang = (a) => { const i = ART_FOLGE.indexOf(a); return i < 0 ? 9 : i; };
  return liste(punkte).slice().sort((a, b) => (a.erledigt ? 1 : 0) - (b.erledigt ? 1 : 0) || rang(a.art) - rang(b.art)
    || String(a.frist || '9999').localeCompare(String(b.frist || '9999')) || String(a.thema || '').localeCompare(String(b.thema || ''), 'de'));
}
/* Frist als Text mit Dringlichkeit: unter sieben Tagen rot */
export function fristText(p) {
  if (!p || !p.frist) return { text: '', eilig: false };
  const tage = p.tage == null ? null : Number(p.tage);
  let zusatz = '';
  if (tage != null && !isNaN(tage)) zusatz = tage > 1 ? ' (noch ' + tage + ' Tage)' : tage === 1 ? ' (noch 1 Tag)' : tage === 0 ? ' (heute)' : ' (abgelaufen)';
  return { text: 'bis ' + (p.frist_text || p.frist) + zusatz, eilig: !p.erledigt && tage != null && tage < 7 };
}
/* Wer hat wann bestätigt */
export function erledigtText(p) {
  if (!p || !p.erledigt) return '';
  const wann = p.erledigt_text ? ' am ' + p.erledigt_text.replace(' ', ' um ') + ' Uhr' : '';
  if (p.erledigt_ueber === 'meinMarkt') return 'Erledigt' + wann + ' in meinMarkt' + (p.erledigt_von ? ' (' + p.erledigt_von + ')' : '');
  return 'Erledigt' + wann + (p.erledigt_von ? ' von ' + p.erledigt_von : '');
}
/* Unterlagen ohne Bilder und Bilder getrennt */
export function teileDateien(dateien) {
  const d = liste(dateien);
  return { bilder: d.filter((x) => x.ist_bild), unterlagen: d.filter((x) => !x.ist_bild) };
}
export function wochenHinweis(d) {
  const n = liste(d && d.wochen).length, dorf = d && d.art === 'dorfladen';
  if (!n) return dorf ? 'Für diese Woche liegen noch keine Werbebilder vor. Sie kommen über den Flip-Kanal des Dorfladens.'
    : 'Für diese Woche liegt noch kein Wochencheck vor. Er erscheint im Flip-Kanal „AV Gesamt“ bis spätestens Mittwoch.';
  if (n === 1) return dorf ? 'Nur diese eine Woche liegt vor.' : 'Nur diese eine Woche liegt vor. Der Wochencheck kommt im Flip-Kanal „AV Gesamt“ bis spätestens Mittwoch.';
  return 'Angeboten werden Vorwoche, laufende und kommende Woche.';
}
export function groesseText(mb) {
  const n = Number(mb);
  return mb == null || isNaN(n) || !n ? '' : n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB';
}

/* ---------- Darstellung ---------- */

/* Einstieg: füllt die Seite selbst und hält Woche und Filter. u = Helfer aus app.js, ort = {markt, bereich}. */
export async function zeige(u, ort, zeig, aktuell) {
  const { h, knopf, kopf, zurueck, geh, ruf, hinweis, ladeAnzeige, L } = u;
  const st = { d: null, jahr: null, kw: null, nurOffen: false, laeuft: new Set() };
  const rahmen = h('div', { class: 'wer' });

  const laden = async () => {
    st.d = await ruf('ls_werbung', { p_markt: ort.markt, p_bereich: ort.bereich, p_jahr: st.jahr, p_kw: st.kw }) || {};
    st.jahr = st.d.jahr == null ? null : st.d.jahr; st.kw = st.d.kw == null ? null : st.d.kw;
  };
  const url = (f) => dateiUrl(u.basis, st.d.ablage, f.pfad);

  const wochenLeiste = () => {
    const w = liste(st.d.wochen);
    return h('div', { class: 'wer-wochen' },
      w.map((x) => {
        const an = x.jahr === st.jahr && x.kw === st.kw;
        return h('button', { type: 'button', class: 'weiter', 'aria-pressed': String(an), onclick: () => { if (!an) woche(x); } },
          'KW ' + x.kw, h('span', { class: 'wer-woche-name' }, ' · ' + x.name));
      }),
      h('span', { class: 'leise' + (w.length === 1 ? ' wer-achtung' : '') }, wochenHinweis(st.d)));
  };
  const woche = async (x) => {
    st.jahr = x.jahr; st.kw = x.kw;
    rahmen.setAttribute('aria-busy', 'true');
    try { await laden(); } catch (e) { if (e.art !== 'sitzung') hinweis(e.message); }
    rahmen.removeAttribute('aria-busy');
    if (aktuell()) zeichne();
  };

  const unterlagen = (dateien, titel) => {
    const d = liste(dateien).filter((f) => url(f));
    if (!d.length) return null;
    return h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, titel || 'Unterlagen der Woche'), h('div', { class: 'leise' }, 'öffnet in einem neuen Fenster')),
      h('div', { class: 'wer-unterlagen' }, d.map((f) => h('a', { class: 'wer-unterlage', href: url(f), target: '_blank', rel: 'noopener noreferrer' },
        h('strong', {}, f.art || 'Unterlage'), h('span', {}, [f.titel, groesseText(f.groesse_mb)].filter(Boolean).join(' · '))))));
  };

  /* Bild groß ansehen – am Handy im Laden der einzige Weg, die Preise zu lesen */
  const bildGross = (bilder, start) => {
    let i = start;
    const bild = h('img', { class: 'wer-gross-bild', alt: '' }), titel = h('div', { class: 'wer-gross-titel' }), neu = h('a', { class: 'knopf', target: '_blank', rel: 'noopener noreferrer' }, 'In neuem Fenster öffnen');
    const setz = () => { const f = bilder[i]; bild.src = url(f); bild.alt = f.titel || 'Werbeblatt'; titel.textContent = (f.titel || 'Werbeblatt') + (bilder.length > 1 ? ' · ' + (i + 1) + ' von ' + bilder.length : ''); neu.href = url(f); };
    const schritt = (n) => { i = (i + n + bilder.length) % bilder.length; setz(); };
    const fenster = h('dialog', { class: 'wer-gross', 'aria-label': 'Werbeblatt groß' },
      h('div', { class: 'wer-gross-kopf' }, titel,
        bilder.length > 1 ? knopf('‹ Zurück', () => schritt(-1)) : null, bilder.length > 1 ? knopf('Weiter ›', () => schritt(1)) : null,
        neu, knopf('Schließen', () => fenster.close(), 'knopf-gelb')),
      h('div', { class: 'wer-gross-flaeche' }, bild));
    fenster.addEventListener('close', () => fenster.remove());
    fenster.addEventListener('click', (e) => { if (e.target === fenster) fenster.close(); });
    fenster.addEventListener('keydown', (e) => { if (bilder.length > 1 && e.key === 'ArrowRight') schritt(1); if (bilder.length > 1 && e.key === 'ArrowLeft') schritt(-1); });
    setz(); document.body.append(fenster);
    if (typeof fenster.showModal === 'function') fenster.showModal(); else fenster.setAttribute('open', '');
  };
  const bildRaster = (bilder) => h('div', { class: 'wer-bilder' }, bilder.map((f, i) => h('button', { type: 'button', class: 'wer-bild', onclick: () => bildGross(bilder, i), 'aria-label': (f.titel || 'Werbeblatt') + ' groß ansehen' },
    h('img', { src: url(f), alt: f.titel || 'Werbeblatt', loading: 'lazy', referrerpolicy: 'no-referrer' }),
    h('span', {}, (f.titel || 'Werbeblatt') + ' ›'))));

  /* ---- ein Punkt des Wochenchecks ---- */
  const abhaken = async (p) => {
    if (st.laeuft.has(p.id)) return;
    st.laeuft.add(p.id); zeichne();
    try {
      const r = await ruf('ls_werbung_abhaken', { p_punkt_id: p.id, p_markt: st.d.markt, p_erledigt: !p.erledigt }) || {};
      Object.assign(p, { erledigt: !!r.erledigt, erledigt_am: r.erledigt_am || null, erledigt_text: r.erledigt_text || null, erledigt_von: r.erledigt_von || null, erledigt_ueber: r.erledigt_ueber || null });
      st.d.offen = liste(st.d.punkte).filter((x) => !x.erledigt).length;
      if (u.nachAenderung) u.nachAenderung(ort);
    } catch (e) {
      if (e.art !== 'sitzung') hinweis(e.art === 'zugriff' ? 'Für diesen Punkt haben Sie kein Recht zum Bestätigen.' : 'Konnte nicht gespeichert werden: ' + e.message);
    }
    st.laeuft.delete(p.id);
    if (aktuell()) zeichne(p.id);
  };
  const punkt = (p) => {
    const f = fristText(p), laeuft = st.laeuft.has(p.id), darf = !!st.d.darf_abhaken;
    return h('li', { class: 'wer-punkt' + (p.erledigt ? ' wer-erledigt' : '') },
      darf ? h('button', { type: 'button', class: 'wer-haken', 'aria-pressed': String(!!p.erledigt), disabled: laeuft, 'data-punkt': p.id, onclick: () => abhaken(p),
        'aria-label': (p.erledigt ? 'Erledigt – Bestätigung zurücknehmen: ' : 'Als erledigt bestätigen: ') + (p.thema || '') },
        h('span', { class: 'wer-kasten', 'aria-hidden': 'true' }, p.erledigt ? '✓' : ''), laeuft ? 'speichert …' : p.erledigt ? 'erledigt' : 'abhaken')
        : h('span', { class: 'wer-haken wer-haken-fest' }, p.erledigt ? 'erledigt' : 'offen'),
      h('div', { class: 'wer-text' },
        h('div', { class: 'wer-thema' }, p.thema || ''),
        h('div', { class: 'wer-zeile' }, h('span', { class: 'wer-art wer-art-' + (ART_FOLGE.includes(p.art) ? p.art.toLowerCase() : 'hinweis') }, p.art || 'Hinweis'),
          h('span', {}, p.bereich || ''), f.text ? h('span', { class: f.eilig ? 'wer-eilig' : null }, f.text) : null),
        p.hinweis ? h('p', { class: 'wer-hinweis' }, p.hinweis) : null,
        p.erledigt ? h('div', { class: 'wer-wer' }, erledigtText(p), darf ? ' · Antippen nimmt die Bestätigung zurück.' : '') : null));
  };

  const kz = (name, wert, abw, t) => h('div', { class: 'kz' }, h('div', {}, h('div', { class: 'kz-name' }, name), h('div', { class: 'kz-wert' }, wert), h('div', { class: 'kz-abw ton-' + (t || 'm') }, abw || '')));

  /* ---- Vollsortimenter: Markt oder Bereich ---- */
  const zeigeVoll = () => {
    const d = st.d, punkte = liste(d.punkte), offen = punkte.filter((x) => !x.erledigt), teile = [];
    if (!liste(d.wochen).length || d.kw == null) {
      teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Noch kein Wochencheck'), h('p', { class: 'leise' }, wochenHinweis(d))));
      return teile;
    }
    const fristen = offen.filter((x) => x.frist).sort((a, b) => String(a.frist).localeCompare(String(b.frist)));
    teile.push(wochenLeiste());
    teile.push(h('section', { class: 'kz-raster', 'aria-label': 'Stand des Wochenchecks' },
      kz('Offen', String(offen.length), 'von ' + punkte.length + ' Punkten', offen.length ? 'y' : 'g'),
      kz('Erledigt', String(punkte.length - offen.length), 'bestätigt', 'g'),
      kz('Nächste Frist', fristen.length ? fristen[0].frist_text.slice(0, 6) : '–', fristen.length ? fristen[0].thema : 'keine offene Frist', fristen.length && fristen[0].tage < 7 ? 'r' : 'm'),
      kz('Woche', 'KW ' + d.kw, d.woche_name || '', 'm')));
    if (fristen.length) teile.push(h('div', { class: 'wer-termine' }, h('strong', {}, 'Termingebunden: '),
      fristen.map((x, i) => [i ? ' · ' : '', x.thema + ' ', h('b', {}, 'bis ' + x.frist_text)])));
    const u1 = unterlagen(teileDateien(d.dateien).unterlagen); if (u1) teile.push(u1);
    if (!punkte.length) {
      teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Keine Punkte'), h('p', { class: 'leise' }, d.bereich ? 'Für diesen Bereich steht in dieser Woche nichts im Wochencheck.' : 'Für diese Woche sind keine Punkte eingepflegt.')));
      return teile;
    }
    teile.push(h('div', { class: 'wer-filter' },
      h('button', { type: 'button', class: 'weiter', 'aria-pressed': String(!st.nurOffen), onclick: () => { st.nurOffen = false; zeichne(); } }, 'Alle ' + punkte.length),
      h('button', { type: 'button', class: 'weiter', 'aria-pressed': String(st.nurOffen), onclick: () => { st.nurOffen = true; zeichne(); } }, 'Nur offene ' + offen.length),
      h('span', { class: 'leise' }, d.bereich ? 'Punkte des Bereichs und des Gesamtmarkts.' : 'Alle Bereiche des Markts.')));
    if (st.nurOffen && !offen.length) teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Alles abgearbeitet'), h('p', { class: 'leise' }, 'In dieser Woche ist kein Punkt mehr offen.')));
    for (const g of nachBereich(punkte)) {
      const zeigen = sortiert(g.punkte).filter((x) => !st.nurOffen || !x.erledigt);
      if (!zeigen.length) continue;
      teile.push(h('section', { class: 'karte' },
        h('div', { class: 'karte-kopf' }, h('h2', {}, g.bereich), h('div', { class: g.offen ? 'ton-y' : 'ton-g' }, g.offen ? g.offen + ' von ' + g.punkte.length + ' offen' : 'alle ' + g.punkte.length + ' erledigt')),
        h('ul', { class: 'wer-punkte' }, zeigen.map(punkt))));
    }
    teile.push(h('p', { class: 'leise' }, 'Quelle: Wochencheck KW ' + d.kw + ' aus dem Flip-Kanal „AV Gesamt“. Der Haken gilt nur für ' + d.markt + ' – jeder Markt hakt selbst ab. Bestätigungen aus meinMarkt und aus dem Leitstand zeigen denselben Stand.'));
    return teile;
  };

  /* ---- Dorfladen: Werbebilder aus dem Flip-Kanal, kein Wochencheck ---- */
  const zeigeDorf = () => {
    const d = st.d, t = teileDateien(d.dateien), bilder = t.bilder.filter((f) => url(f)), teile = [];
    if (!liste(d.wochen).length || d.kw == null) {
      teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Noch keine Werbebilder'), h('p', { class: 'leise' }, wochenHinweis(d))));
      return teile;
    }
    teile.push(wochenLeiste());
    teile.push(h('section', { class: 'karte' },
      h('div', { class: 'karte-kopf' }, h('h2', {}, 'Werbung KW ' + d.kw), h('div', { class: 'leise' }, bilder.length ? bilder.length + ' Blatt' : 'noch kein Blatt')),
      h('p', { class: 'leise' }, bilder.length ? 'Welche Artikel in der Werbung sind. Ein Klick öffnet das Blatt groß.'
        : 'Für diese Woche liegen noch keine Werbebilder vor. Sie kommen über den Flip-Kanal des Dorfladens.'),
      bilder.length ? bildRaster(bilder) : null));
    const u1 = unterlagen(t.unterlagen); if (u1) teile.push(u1);
    teile.push(h('p', { class: 'leise' }, 'Quelle: Flip-Kanal des Dorfladens. Der Wochencheck der Vollsortimenter kommt hier bewusst nicht – er passt nicht zum Dorfladen. Handzettel und Sofortauslieferung stehen trotzdem zum Öffnen bereit.'));
    return teile;
  };

  /* ---- Alle Märkte: je Markt eine Zeile, Dorfläden getrennt ---- */
  const zeigeAlle = () => {
    const d = st.d, maerkte = liste(d.maerkte), teile = [];
    if (!liste(d.wochen).length || d.kw == null) {
      teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Noch keine Werbung eingepflegt'), h('p', { class: 'leise' }, wochenHinweis(d))));
      return teile;
    }
    const voll = maerkte.filter((m) => m.art === 'vollsortiment');
    teile.push(wochenLeiste());
    teile.push(h('section', { class: 'kz-raster', 'aria-label': 'Stand der Werbung' },
      kz('Offen', String(d.offen || 0), 'von ' + (d.gesamt || 0) + ' Punkten in ' + voll.length + ' Märkten', d.offen ? 'y' : 'g'),
      voll.map((m) => kz(m.markt, m.offen + ' offen', m.gesamt ? 'von ' + m.gesamt : 'kein Wochencheck', m.offen ? 'y' : 'g')),
      kz('Woche', 'KW ' + d.kw, d.woche_name || '', 'm')));
    teile.push(h('div', { class: 'wer-maerkte' }, maerkte.map((m) => {
      const ziel = () => geh({ markt: m.markt, bereich: null }, 'wer');
      if (m.art === 'dorfladen') {
        return h('section', { class: 'karte wer-markt' },
          h('div', { class: 'karte-kopf' }, h('h2', {}, m.markt), h('div', { class: 'leise' }, '24/7-Dorfladen')),
          h('div', { class: 'wer-markt-zahl' }, (m.bilder || 0) + ' Blatt', h('span', { class: 'leise' }, ' Werbebilder KW ' + d.kw)),
          h('p', { class: 'leise' }, 'Kein Wochencheck – der Dorfladen bekommt die Werbebilder aus seinem Flip-Kanal' + (m.unterlagen ? ' und ' + m.unterlagen + ' Unterlagen der Woche.' : '.')),
          h('div', {}, knopf('Zu den Werbebildern ›', ziel)));
      }
      return h('section', { class: 'karte wer-markt' },
        h('div', { class: 'karte-kopf' }, h('h2', {}, m.markt), h('div', { class: 'leise' }, 'Vollsortiment')),
        h('div', { class: 'wer-markt-zahl ' + (m.offen ? 'ton-y' : 'ton-g') }, m.gesamt ? (m.offen ? m.offen + ' offen' : 'alles erledigt') : 'keine Punkte', h('span', { class: 'leise' }, m.gesamt ? ' von ' + m.gesamt + ' Punkten' : '')),
        h('ul', { class: 'wer-bereiche' }, liste(m.bereiche).map((b) => h('li', { class: b.offen ? 'wer-b-offen' : null }, b.bereich + ' ', h('b', {}, b.offen ? b.offen + ' offen' : '✓'), h('span', { class: 'nur-vorlesen' }, b.offen ? '' : ' erledigt')))),
        h('p', { class: 'leise' }, [m.ueberfaellig ? (m.ueberfaellig === 1 ? '1 offener Punkt' : m.ueberfaellig + ' offene Punkte') + ' mit abgelaufener Frist' : '', m.naechste_frist ? 'nächste offene Frist ' + m.naechste_frist : '', m.zuletzt ? 'zuletzt bestätigt ' + m.zuletzt.replace(' ', ' um ') + ' Uhr' : 'noch nichts bestätigt'].filter(Boolean).join(' · ')),
        h('div', {}, knopf('Zum Wochencheck und Abhaken ›', ziel)));
    })));
    const t = teileDateien(d.dateien);
    const u1 = unterlagen(t.unterlagen); if (u1) teile.push(u1);
    const bilder = t.bilder.filter((f) => url(f));
    if (bilder.length) teile.push(h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Werbebilder der Dorfläden'), h('div', { class: 'leise' }, bilder.length + ' Blatt · gilt für Freckenfeld und für Gossersweiler-Stein')), bildRaster(bilder)));
    teile.push(h('p', { class: 'leise' }, 'Abgehakt wird im einzelnen Markt. Dort sehen und bestätigen Sie alles wie die Marktleitung.'));
    return teile;
  };

  function zeichne(fokusPunkt) {
    const d = st.d, unter = [L.ortText(ort), d.kw != null ? 'KW ' + d.kw + (d.woche_name ? ' · ' + d.woche_name : '') : ''].filter(Boolean).join(' · ');
    const inhalt = d.art === 'alle' ? zeigeAlle() : d.art === 'dorfladen' ? zeigeDorf() : zeigeVoll();
    rahmen.replaceChildren(kopf('Werbung', unter, knopf('Aktualisieren', () => woche({ jahr: st.jahr, kw: st.kw })), zurueck()), ...inhalt.filter(Boolean));
    if (fokusPunkt) { const b = rahmen.querySelector('[data-punkt="' + fokusPunkt + '"]'); if (b) b.focus({ preventScroll: true }); }
  }

  zeig(kopf('Werbung', L.ortText(ort), zurueck()), ladeAnzeige('Werbung wird geladen …'));
  await laden();
  zeichne();
  zeig(rahmen);
}
