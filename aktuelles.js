/* Leitstand – Aktuelles (bisher Kalender): Themen rund um die Ware.
   Einträge werden nicht in der App gepflegt. Wer das Kennzeichen aktuelles_pflege hat, gibt hier eine Rückmeldung;
   die Rückmeldungen werden gesammelt und anschließend eingearbeitet.
   Das Modul kennt app.js nicht – alles Nötige kommt über "u" herein:
   u = { h, knopf, kopf, zurueck, geh, ruf, hinweis, ladeAnzeige, L, sb: () => Supabase-Client, ich: () => Benutzer }
   Es wird nie HTML aus Daten zusammengesetzt – alle Texte gehen über textContent. */

export const SPEICHER = 'ls-kalender';
export const BILD_ARTEN = ['image/jpeg', 'image/png', 'image/webp'];
export const BILD_MAX = 5 * 1024 * 1024;
export const TEXT_MAX = 2000;
export const UNTERZEILE = 'Themen rund um die Ware – Saison, Aktionen, Listungen, Umstellungen – rechtzeitig vorher';

/* ---------- reine Logik (wird in test/logik.test.mjs geprüft) ---------- */
export function heuteIso(jetzt) {
  const d = jetzt || new Date(), zwei = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
}
/* Teilt die Liste: laufend und kommend (Ende heute oder später) nach Beginn, vorbei mit dem jüngsten zuerst */
export function teilen(liste, heute) {
  const alle = (Array.isArray(liste) ? liste : []).filter((e) => e && typeof e === 'object');
  const ende = (e) => String(e.bis || e.von || ''), beginn = (e) => String(e.von || '');
  const nach = (f) => (a, b) => f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : (Number(a.id) || 0) - (Number(b.id) || 0);
  return { offen: alle.filter((e) => ende(e) >= heute).sort(nach(beginn)), vorbei: alle.filter((e) => ende(e) < heute).sort(nach(beginn)).reverse() };
}
/* Zeile über dem Titel: Art · Bereich · Markt (Markt nur in der Sicht "Alle Märkte") */
export function merkmale(e, ort) {
  const o = ort || {};
  return [e.art, e.bereich ? e.bereich : (o.bereich ? '' : 'Alle Bereiche'), !o.markt ? (e.markt || 'Alle Märkte') : '']
    .map((x) => String(x || '').trim()).filter(Boolean);
}
export function bildPruefen(datei) {
  if (!datei) return '';
  if (!BILD_ARTEN.includes(datei.type)) return 'Bitte ein Bild als JPG, PNG oder WebP wählen.';
  if (datei.size > BILD_MAX) return 'Das Bild ist zu groß (höchstens 5 MB).';
  return '';
}
export function bildPfad(benutzerId, datei, zeit, zufall) {
  const endung = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[datei.type] || 'jpg';
  const wer = String(benutzerId || 'x').replace(/[^a-zA-Z0-9-]/g, '');
  return 'meldung/' + wer + '/' + zeit + '-' + zufall + '.' + endung;
}
export function zeitText(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return m[3] + '.' + m[2] + '.' + m[1];
  const zwei = (n) => String(n).padStart(2, '0');
  return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes()) + ' Uhr';
}

/* ---------- Daten ---------- */
const istHttps = (u) => /^https:\/\//.test(String(u || ''));
/* Die Bilder liegen in einem privaten Speicher – für die Anzeige werden kurzlebige Adressen geholt (1 Stunde) */
async function bilderAufloesen(u, liste) {
  const offen = liste.filter((e) => e && e.bild_pfad && !istHttps(e.bild_url));
  if (!offen.length) return liste;
  try {
    const { data } = await u.sb().storage.from(SPEICHER).createSignedUrls(offen.map((e) => e.bild_pfad), 3600);
    for (const x of Array.isArray(data) ? data : []) {
      if (!x || x.error || !istHttps(x.signedUrl)) continue;
      for (const e of offen) if (e.bild_pfad === x.path) e.bild_url = x.signedUrl;
    }
  } catch (e) { /* ohne Bild weiter */ }
  return liste;
}
export async function hole(u, ort) {
  const o = ort || {};
  let d;
  try { d = await u.ruf('ls_aktuelles', { p_markt: o.markt || null, p_bereich: o.bereich || null }); }
  catch (e) {
    /* Solange die Datenbank noch den alten Stand hat: bisherige Abfrage ohne Art und Bereich */
    if (e.art !== 'fehlt') throw e;
    d = await u.ruf('ls_kalender', { p_markt: o.markt || null });
  }
  const liste = Array.isArray(d) ? d : (d && Array.isArray(d.eintraege) ? d.eintraege : []);
  return bilderAufloesen(u, liste);
}

/* ---------- Anzeige ---------- */
/* Bilder eines Eintrags: feste Bilder der App (Feld bilder, Pfad unter aktuelles/) und das Bild aus dem Speicher (bild_url) */
export function bilderVon(e) {
  const fest = (Array.isArray(e && e.bilder) ? e.bilder : []).filter((p) => typeof p === 'string' && /^aktuelles\/[a-z0-9_-]+\.(jpg|png|webp)$/.test(p));
  return [...fest, ...(e && istHttps(e.bild_url) ? [e.bild_url] : [])];
}
function bild(u, e) {
  const b = bilderVon(e);
  return b.length ? u.h('img', { src: b[0], alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : null;
}
/* Alle Bilder eines Eintrags direkt und ungekürzt nebeneinander */
function bilderReihe(u, e) {
  const b = bilderVon(e);
  if (!b.length) return null;
  return u.h('div', { class: 'akt-bilder akt-bilder-' + Math.min(b.length, 3) }, b.map((p, i) => u.h('a', { href: p, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Bild ' + (i + 1) + ' in voller Größe öffnen' },
    u.h('img', { src: p, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }))));
}
function marken(u, e, ort) {
  const m = merkmale(e, ort);
  return m.length ? u.h('div', { class: 'akt-marken' }, m.map((x, i) => u.h('span', { class: 'marke' + (i === 0 && e.art ? ' akt-art' : '') }, x))) : null;
}

/* Feld auf dem Dashboard: "Aktuelles – demnächst" */
export function zeigeFeld(u, kal, ort) {
  const h = u.h;
  const karte = h('section', { class: 'karte akt-feld' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Aktuelles – als Nächstes'), h('div', { class: 'leise' }, 'Rund um die Ware')));
  if (kal && kal.fehler) { karte.append(h('p', { class: 'leise' }, kal.fehler.art === 'fehlt' ? 'Noch nicht angebunden.' : kal.fehler.message)); return karte; }
  const liste = teilen(kal, heuteIso()).offen;
  if (!liste.length) karte.append(h('p', { class: 'leise' }, 'Zurzeit steht nichts an.'));
  if (liste.length) karte.append(h('div', { class: 'akt-feld-reihe' }, liste.slice(0, 4).map((e) => h('button', { type: 'button', class: 'akt-kachel', onclick: () => u.geh(ort, 'kal') }, bild(u, e),
    h('span', { class: 'akt-kachel-text' }, h('span', { class: 'kal-zeit' }, [u.L.zeitraumText(e.von, e.bis), e.art].filter(Boolean).join(' · ')), h('strong', {}, e.titel || ''))))));
  /* Benedikt 19.12.2026: zusätzlich immer das nächste Thema mit Bild zeigen (die nächsten Themen haben oft keins). */
  const mitBild = liste.find((e) => bilderVon(e).length);
  if (mitBild) karte.append(h('button', { type: 'button', class: 'akt-kachel akt-naechstbild', onclick: () => u.geh(ort, 'kal') },
    h('span', { class: 'akt-kachel-text' }, h('span', { class: 'kal-zeit' }, ['Nächstes Thema mit Bild', u.L.zeitraumText(mitBild.von, mitBild.bis)].join(' · ')), h('strong', {}, mitBild.titel || '')),
    h('span', { class: 'akt-bilder akt-bilder-' + Math.min(bilderVon(mitBild).length, 3) }, bilderVon(mitBild).map((p) => h('img', { src: p, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' })))));
  karte.append(h('div', {}, u.knopf(liste.length > 3 ? 'Alle ' + liste.length + ' Themen ›' : 'Aktuelles öffnen ›', () => u.geh(ort, 'kal'))));
  return karte;
}

function eintragKarte(u, e, ort) {
  const h = u.h;
  return h('article', { class: 'kal' + (bilderVon(e).length ? ' kal-mitbild' : '') }, bilderReihe(u, e),
    h('div', { class: 'kal-text' },
      h('div', { class: 'kal-zeit' }, u.L.zeitraumText(e.von, e.bis)),
      marken(u, e, ort),
      h('h3', {}, e.titel || ''), e.text ? h('p', {}, e.text) : null,
      e.regel ? h('p', { class: 'leise akt-regel' }, 'Wiederholung: ' + e.regel) : null));
}

/* Seite "Aktuelles". Rückmeldung und Liste der Meldungen nur mit Kennzeichen aktuelles_pflege. */
export function zeigeSeite(u, liste, ort) {
  const h = u.h, ich = u.ich() || {}, t = teilen(liste, heuteIso());
  const teile = [u.kopf('Aktuelles', u.L.ortText(ort) + ' · ' + UNTERZEILE, u.zurueck())];
  if (!t.offen.length) {
    teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Zurzeit steht nichts an'),
      h('p', { class: 'leise' }, 'Hier erscheinen die Themen rund um die Ware mit Bild, Zeitraum und Text, sobald sie eingepflegt sind.')));
  } else teile.push(h('div', { class: 'kal-raster' }, t.offen.map((e) => eintragKarte(u, e, ort))));
  if (t.vorbei.length) {
    teile.push(h('h2', { class: 'akt-zwischen' }, 'Vorbei'));
    teile.push(h('div', { class: 'kal-raster akt-vorbei' }, t.vorbei.map((e) => eintragKarte(u, e, ort))));
  }
  if (ich.aktuelles_pflege === true) teile.push(rueckmeldung(u, [...t.offen, ...t.vorbei], ort));
  return teile;
}

/* ---------- Rückmeldung (nur mit Kennzeichen) ---------- */
function rueckmeldung(u, eintraege, ort) {
  const h = u.h, o = ort || {};
  const fText = h('textarea', { id: 'akt-text', rows: '4', maxlength: String(TEXT_MAX), required: true });
  const fBezug = h('select', { id: 'akt-bezug' }, h('option', { value: '' }, 'Kein bestimmter Eintrag – neues Thema'),
    eintraege.map((e) => h('option', { value: String(e.id) }, [u.L.zeitraumText(e.von, e.bis), e.titel || ''].filter(Boolean).join(' · '))));
  const fBild = h('input', { id: 'akt-bild', type: 'file', accept: BILD_ARTEN.join(',') });
  const meldung = h('p', { class: 'meldung meldung-fehler', role: 'alert', hidden: true });
  const zaehler = h('span', { class: 'leise' }, '0 von ' + TEXT_MAX + ' Zeichen');
  const liste = h('div', { class: 'akt-meldungen' }, u.ladeAnzeige('Rückmeldungen werden geladen …'));
  const zeigFehler = (text) => { meldung.textContent = text; meldung.hidden = !text; };
  fText.addEventListener('input', () => { zaehler.textContent = fText.value.length + ' von ' + TEXT_MAX + ' Zeichen'; });

  let laeuft = false;
  const senden = u.knopf('Rückmeldung senden', null, 'knopf-gelb', { type: 'submit' });
  const formular = h('form', { class: 'akt-form', novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault();
    if (laeuft) return;
    const text = fText.value.trim(), datei = fBild.files && fBild.files[0] ? fBild.files[0] : null;
    if (!text) { zeigFehler('Bitte einen Text eingeben.'); fText.focus(); return; }
    if (text.length > TEXT_MAX) { zeigFehler('Der Text ist zu lang (höchstens ' + TEXT_MAX + ' Zeichen).'); fText.focus(); return; }
    const bildFehler = bildPruefen(datei);
    if (bildFehler) { zeigFehler(bildFehler); fBild.focus(); return; }
    zeigFehler(''); laeuft = true; senden.disabled = true; senden.textContent = 'Wird gesendet …';
    let pfad = null;
    try {
      if (datei) {
        pfad = bildPfad((u.ich() || {}).id, datei, Date.now(), Math.random().toString(36).slice(2, 8));
        const hoch = await u.sb().storage.from(SPEICHER).upload(pfad, datei, { contentType: datei.type, upsert: false });
        if (hoch.error) { pfad = null; throw new Error('Das Bild konnte nicht hochgeladen werden. Bitte erneut versuchen oder ohne Bild senden.'); }
      }
      await u.ruf('ls_aktuelles_melden', { p_text: text, p_eintrag_id: fBezug.value ? Number(fBezug.value) : null, p_markt: o.markt || null, p_bild_pfad: pfad });
      pfad = null;
      formular.reset(); zaehler.textContent = '0 von ' + TEXT_MAX + ' Zeichen';
      u.hinweis('Rückmeldung gespeichert.');
      ladeMeldungen(u, liste);
    } catch (e) {
      /* Bild ohne Meldung nicht liegen lassen */
      if (pfad) { try { await u.sb().storage.from(SPEICHER).remove([pfad]); } catch (x) { /* bleibt liegen */ } }
      if (e.art === 'sitzung') return;
      zeigFehler(e.art === 'fehlt' ? 'Die Rückmeldung ist noch nicht angebunden.' : e.message);
    } finally { laeuft = false; senden.disabled = false; senden.textContent = 'Rückmeldung senden'; }
  } },
    h('div', { class: 'feld' }, h('label', { for: 'akt-text' }, 'Ihre Rückmeldung' + (o.markt ? ' für ' + u.L.ortText({ markt: o.markt, bereich: null }) : '')), fText, zaehler),
    h('div', { class: 'felder' },
      h('div', { class: 'feld' }, h('label', { for: 'akt-bezug' }, 'Bezug (freiwillig)'), fBezug),
      h('div', { class: 'feld' }, h('label', { for: 'akt-bild' }, 'Bild (freiwillig, JPG, PNG oder WebP, höchstens 5 MB)'), fBild)),
    meldung, h('div', { class: 'reihe' }, senden));

  ladeMeldungen(u, liste);
  return h('section', { class: 'karte', 'aria-label': 'Rückmeldung' },
    h('div', {}, h('h2', {}, 'Rückmeldung'), h('p', { class: 'leise' }, 'Rückmeldungen werden gesammelt und anschließend eingearbeitet.')),
    formular,
    h('h3', { class: 'akt-zwischen' }, 'Bisherige Rückmeldungen'), liste);
}

async function ladeMeldungen(u, ziel) {
  const h = u.h;
  let d;
  try { d = await u.ruf('ls_aktuelles_meldungen', {}); }
  catch (e) {
    if (e.art === 'sitzung') return;
    ziel.replaceChildren(h('p', { class: 'leise' }, e.art === 'fehlt' ? 'Noch nicht angebunden.' : e.message));
    return;
  }
  const zeilen = Array.isArray(d) ? d : [];
  if (!zeilen.length) { ziel.replaceChildren(h('p', { class: 'leise' }, 'Noch keine Rückmeldungen.')); return; }
  await bilderAufloesen(u, zeilen);
  ziel.replaceChildren(...zeilen.map((m) => {
    const fertig = m.status === 'eingearbeitet' || !!m.verarbeitet_am;
    return h('div', { class: 'akt-meldung' },
      h('div', { class: 'akt-meldung-kopf' },
        h('span', { class: 'marke ' + (fertig ? 'akt-fertig' : 'akt-offen') }, fertig ? 'Eingearbeitet' : 'Offen'),
        h('span', { class: 'leise' }, [zeitText(m.angelegt_am), m.von, m.markt || 'Alle Märkte'].filter(Boolean).join(' · '))),
      m.eintrag_titel ? h('div', { class: 'leise' }, 'Zu: ' + m.eintrag_titel) : null,
      h('p', { class: 'akt-meldung-text' }, m.text || ''),
      istHttps(m.bild_url) ? h('a', { href: m.bild_url, target: '_blank', rel: 'noopener noreferrer' }, h('img', { src: m.bild_url, alt: 'Bild zur Rückmeldung', loading: 'lazy', referrerpolicy: 'no-referrer' })) : null,
      m.vermerk ? h('p', { class: 'akt-vermerk' }, 'Vermerk: ' + m.vermerk) : null);
  }));
}
