/* Leitstand – Bestätigen wie in meinMarkt: Negativer Bestand, Dispo, Bevorratung, Was auffällt.
   Vorbild: mepKachelBestandNegativ, mepDispoKarte, mepKachelBevorratung, mepKachelBefunde (markt-todo.html).
   Daten:      ls_neg · ls_dispo · ls_bev · ls_befunde (jeweils p_markt, p_bereich)
   Bestätigen: ls_neg_erledigt · ls_dispo_erledigt · ls_bev_erledigt · ls_befund_melden
   Geschrieben wird in dieselben Tabellen wie in meinMarkt – beide Anwendungen zeigen denselben Stand.
   Die Helfer der Oberfläche kommen als Parameter aus app.js (h, knopf, kopf, zurueck, ruf, hinweis, ladeAnzeige). */

export const SEITEN = ['neg', 'dis', 'bev', 'auff'];
const liste = (x) => (Array.isArray(x) ? x : []);

/* ---------- reine Logik (mit node prüfbar, test/erledigt.test.mjs) ---------- */

export function zahl(n, stellen) {
  const x = Number(n);
  return n == null || isNaN(x) ? '–' : x.toLocaleString('de-DE', { maximumFractionDigits: stellen == null ? 0 : stellen });
}
export function euro(n) {
  const x = Number(n);
  return n == null || isNaN(x) ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}
/* „erledigt · Name · 18.12. 12:11“ – wer fehlt, wenn in meinMarkt ohne Namen bestätigt wurde */
export function werWann(x) {
  if (!x || !x.erledigt) return '';
  return [x.erledigt_von || '', x.erledigt_text ? x.erledigt_text + ' Uhr' : ''].filter(Boolean).join(' · ');
}
/* Negativer Bestand: Kennzahlen der Liste */
export function negSumme(artikel) {
  const a = liste(artikel), offen = a.filter((x) => !x.erledigt);
  return { alle: a.length, offen: offen.length, erledigt: a.length - offen.length,
    wert: offen.reduce((s, x) => s + Math.abs(Number(x.ek) || 0), 0),
    wiederholer: a.filter((x) => Number(x.mal) >= 3), ohneRegal: a.filter((x) => !x.regal).length };
}
/* Bevorratung: offene zuerst, innerhalb nach Ersparnis (so kommt es vom Server) */
export function bevSumme(artikel) {
  const a = liste(artikel), offen = a.filter((x) => !x.erledigt);
  return { alle: a.length, offen: offen.length, kartons: a.reduce((s, x) => s + (Number(x.kartons) || 0), 0),
    ersparnis: a.reduce((s, x) => s + (Number(x.ersparnis) || 0), 0) };
}
export const istAuslistung = (rolle) => rolle === 'Ursprung' || rolle === 'Ordersatz';
export const istEinlistung = (rolle) => rolle === 'Folge' || rolle === 'Ersatz';
export const listenName = (l) => String(l || '–').replace(/^FEA_/, '').replace(/_/g, ' ');
/* Nur Adressen der öffentlichen Ablage des eigenen Supabase-Projekts werden verlinkt */
export function unterlageUrl(basis, url) {
  const b = String(basis || '').replace(/\/+$/, ''), u = String(url || '');
  return b && u.startsWith(b + '/storage/v1/object/public/dispo-docs/') && !/[\s"'<>\\]/.test(u) ? u : '';
}
export const BEWERTUNG = { hilfreich: 'hilfreich', kannte_ich: 'bekannt', falsch: 'als falsch gemeldet', erledigt: 'erledigt' };
export const SCHWERE = { alarm: ['Alarm', 'rot'], warnung: ['Warnung', 'gelb'], hinweis: ['Hinweis', ''], gut: ['gut', 'gruen'] };

/* Strichcode Code 128 – wie meinMarkt (dort JsBarcode, Format CODE128). Nur Ziffern in gerader Zahl: Satz C, sonst Satz B.
   Ergebnis: Folge aus '1' (Strich) und '0' (Lücke) je Modul, oder '' wenn der Text nicht darstellbar ist. */
const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
export function code128(text) {
  const t = String(text == null ? '' : text).trim();
  if (!t || t.length > 40) return '';
  let werte;
  if (/^\d+$/.test(t) && t.length % 2 === 0) { werte = [105]; for (let i = 0; i < t.length; i += 2) werte.push(Number(t.slice(i, i + 2))); }
  else if (/^[\x20-\x7e]+$/.test(t)) { werte = [104]; for (const c of t) werte.push(c.charCodeAt(0) - 32); }
  else return '';
  werte.push(werte.reduce((s, w, i) => s + w * (i || 1), 0) % 103, 106);
  return werte.map((w) => { let s = ''; [...C128[w]].forEach((n, i) => { s += (i % 2 ? '0' : '1').repeat(Number(n)); }); return s; }).join('');
}

/* ---------- Darstellung ---------- */

/* Einstieg: füllt die Seite selbst. u = Helfer aus app.js, seite = neg|dis|bev|auff, ort = {markt, bereich}. */
export async function zeige(u, seite, ort, zeig, aktuell) {
  const { h, knopf, kopf, zurueck, ruf, hinweis, ladeAnzeige } = u;
  const alle = !ort.markt, wo = { p_markt: ort.markt || null, p_bereich: ort.bereich || null };
  const laeuft = new Set();
  const geaendert = () => { if (u.nachAenderung) u.nachAenderung(ort); };
  const neu = (lade) => knopf('Aktualisieren', async () => { try { await lade(); } catch (e) { if (e.art !== 'sitzung') hinweis(e.message); } });
  const kz = (name, wert, abw, ton) => h('div', { class: 'kz' }, h('div', {}, h('div', { class: 'kz-name' }, name), h('div', { class: 'kz-wert' }, wert), h('div', { class: 'kz-abw ton-' + (ton || 'm') }, abw || '')));
  const fehlerText = (e) => (e.art === 'zugriff' ? 'Dafür haben Sie kein Recht zum Bestätigen.' : 'Konnte nicht gespeichert werden: ' + e.message);

  /* Strichcode als SVG – ohne Stil-Attribute (Sicherheitsregel der Seite), Farben stehen in app.css */
  const strich = (text) => {
    const bits = code128(text);
    if (!bits) return text ? h('div', { class: 'erl-strich erl-strich-ohne' }, String(text)) : null;
    const NS = 'http://www.w3.org/2000/svg', ruhe = 10, svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (bits.length + 2 * ruhe) + ' 40'); svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Strichcode ' + text);
    let weg = '';
    for (let i = 0; i < bits.length;) { if (bits[i] === '0') { i++; continue; } let j = i; while (bits[j] === '1') j++; weg += 'M' + (i + ruhe) + ' 0h' + (j - i) + 'v40h-' + (j - i) + 'z'; i = j; }
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', weg); svg.append(p);
    return h('div', { class: 'erl-strich' }, svg, h('span', {}, String(text)));
  };

  /* Ein Tippen bestätigt, der Knopf „Zurücknehmen“ hebt es wieder auf. schluessel sperrt die Zeile, solange gespeichert wird. */
  const schalten = async (schluessel, rpc, args, nach, zeichne) => {
    if (laeuft.has(schluessel)) return;
    laeuft.add(schluessel); zeichne();
    try { nach(await ruf(rpc, args) || {}); geaendert(); }
    catch (e) { if (e.art !== 'sitzung') hinweis(fehlerText(e)); }
    laeuft.delete(schluessel);
    if (aktuell()) zeichne();
  };
  const tippen = (schluessel, text, klick) => h('button', { type: 'button', class: 'erl-tippen', disabled: laeuft.has(schluessel), onclick: klick },
    h('span', { class: 'erl-haken', 'aria-hidden': 'true' }), h('span', {}, laeuft.has(schluessel) ? 'Speichert …' : text));
  const fertig = (schluessel, x, klick) => h('div', { class: 'erl-fertig' },
    h('div', { class: 'erl-wer' }, h('span', { class: 'erl-haken erl-haken-an', 'aria-hidden': 'true' }, '✓'), h('span', {}, 'erledigt', werWann(x) ? h('small', {}, werWann(x)) : null)),
    h('button', { type: 'button', class: 'knopf erl-zurueck', disabled: laeuft.has(schluessel), onclick: klick }, 'Zurücknehmen'));

  /* ================= Negativer Bestand ================= */
  const neg = async () => {
    let d = {};
    const lade = async () => { d = await ruf('ls_neg', wo) || {}; if (aktuell()) zeichne(); };
    const setz = (x, erledigt) => schalten('n' + x.markt + '|' + x.artnr, 'ls_neg_erledigt', { ...wo, p_markt: x.markt, p_artnr: x.artnr, p_erledigt: erledigt },
      (r) => Object.assign(x, { erledigt: !!r.erledigt, erledigt_von: r.erledigt_von || null, erledigt_text: r.erledigt_text || null }), zeichne);
    const zeile = (x) => {
      const k = 'n' + x.markt + '|' + x.artnr;
      return h('li', { class: 'erl-zeile' + (x.erledigt ? ' erl-zeile-fertig' : '') },
        h('div', { class: 'erl-regal' }, h('small', {}, 'Regal'), h('b', {}, x.regal || '–'), x.zweit ? h('small', { class: 'erl-zweit' }, 'Zweitplatz.') : null),
        h('div', { class: 'erl-text' },
          h('div', { class: 'erl-titel' }, x.bezeichnung || '(ohne Bezeichnung)'),
          h('div', { class: 'erl-neben' }, [alle ? x.markt : '', 'Art.-Nr. ' + x.artnr, 'Wert EK ' + euro(x.ek)].filter(Boolean).join(' · '),
            Number(x.mal) >= 2 ? h('span', { class: 'marke ' + (Number(x.mal) >= 3 ? 'marke-gelb' : '') }, x.mal + '. Mal in 28 Tagen') : null)),
        h('div', { class: 'erl-menge' }, h('small', {}, 'Bestand'), h('b', {}, zahl(x.menge, 3))),
        x.erledigt
          ? fertig(k, x, () => { if (window.confirm('Erledigt wurde von ' + (x.erledigt_von || 'jemandem') + ' gesetzt. Zurücknehmen?')) setz(x, false); })
          : tippen(k, 'Erledigt', () => setz(x, true)));
    };
    const zeichne = () => {
      const a = liste(d.artikel), s = negSumme(a), alt = Number(d.alter_tage);
      const unter = [ort.markt ? (ort.bereich ? ort.markt + ' · ganzer Markt' : ort.markt) : 'Alle Märkte', d.stand_text ? 'Stand ' + d.stand_text + (alt > 2 ? ' (' + alt + ' Tage alt)' : '') : ''].filter(Boolean).join(' · ');
      zeig(kopf('Negativer Bestand', unter, neu(lade), zurueck()),
        h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' },
          kz('Offen', zahl(s.offen), 'von ' + zahl(s.alle), s.offen ? 'r' : 'g'), kz('Erledigt', zahl(s.erledigt), 'abgehakt', 'g'),
          kz('Wert offen', euro(s.wert), 'Einstandswert im Minus'), kz('Wiederholer', zahl(s.wiederholer.length), 'dreimal oder öfter in 28 Tagen', s.wiederholer.length ? 'y' : 'm')),
        !a.length
          ? h('section', { class: 'karte' }, h('p', { class: 'erl-leer' }, 'Kein Artikel im Minus.'), h('p', { class: 'leise' }, 'Im jüngsten Bericht' + (d.stand_text ? ' vom ' + d.stand_text : '') + ' steht für diese Auswahl nichts.'))
          : h('section', { class: 'karte erl-karte-rot' },
            h('div', {}, h('h2', {}, 'Sofort prüfen und korrigieren'),
              h('div', { class: 'leise' }, 'Ein Bestand unter null kann es im Regal nicht geben. Ursache ist fast immer ein nicht gebuchter Wareneingang, eine fehlende Umlagerung oder eine falsch kassierte Artikelnummer. Solange das steht, bestellt die Dispo falsch und die Inventurdifferenz wächst.')),
            h('ul', { class: 'erl-liste' }, a.map(zeile)),
            s.wiederholer.length ? h('div', { class: 'merk' }, (s.wiederholer.length === 1 ? '1 Artikel steht' : zahl(s.wiederholer.length) + ' Artikel stehen') + ' mindestens zum dritten Mal in vier Wochen im Minus. Hier hilft Korrigieren allein nicht weiter – dahinter steckt meist eine falsche Bestelleinheit, eine falsch kassierte Nummer oder eine fehlende Umlagerung: '
              + s.wiederholer.slice(0, 6).map((x) => (x.bezeichnung || x.artnr) + ' (' + x.mal + '×)').join(' · ') + (s.wiederholer.length > 6 ? ' und ' + (s.wiederholer.length - 6) + ' weitere' : '') + '.') : null,
            h('p', { class: 'leise' }, 'Nach Regalnummer aufsteigend sortiert – einmal durch den Markt, in einem Zug. Bitte nach dem Korrigieren auf „Erledigt“ tippen, dann sieht jeder andere sofort, dass dieser Artikel schon erledigt ist.'
              + (s.ohneRegal ? ' ' + (s.ohneRegal === 1 ? '1 Artikel steht' : zahl(s.ohneRegal) + ' Artikel stehen') + ' am Ende: dazu liegt im Regalbericht keine Nummer vor (Bedientheke oder ausgelistet).' : ''))));
    };
    await lade();
  };

  /* ================= Dispo ================= */
  const dis = async () => {
    let d = {}, filter = null, grenze = 200;
    const lade = async () => { d = await ruf('ls_dispo', { ...wo, p_liste: filter, p_grenze: grenze }) || {}; if (aktuell()) zeichne(); };
    const nachladen = async () => { try { await lade(); } catch (e) { if (e.art !== 'sitzung') hinweis(e.message); } };
    const setz = (x, erledigt) => schalten('d' + x.id, 'ls_dispo_erledigt', { ...wo, p_id: x.id, p_erledigt: erledigt }, (r) => {
      const z = d.zahl || {};
      if (r.erledigt && erledigt) {
        d.positionen = liste(d.positionen).filter((p) => p.id !== x.id);
        d.erledigt = [{ ...x, erledigt: true, erledigt_von: r.erledigt_von, erledigt_text: r.erledigt_text }, ...liste(d.erledigt)];
        z.offen = Math.max(0, (z.offen || 0) - 1); if (istAuslistung(x.rolle)) z.aus = Math.max(0, (z.aus || 0) - 1); if (istEinlistung(x.rolle)) z.ein = Math.max(0, (z.ein || 0) - 1);
        liste(d.listen).forEach((l) => { if (l.liste === x.listenart) l.n = Math.max(0, l.n - 1); });
      } else if (!r.erledigt && !erledigt) {
        d.erledigt = liste(d.erledigt).filter((p) => p.id !== x.id);
        nachladen();   /* die Position steht wieder in der offenen Liste – an ihrem Platz */
      }
    }, zeichne);
    const karte = (x) => {
      const aus = istAuslistung(x.rolle), ein = istEinlistung(x.rolle);
      return h('li', { class: 'erl-zeile erl-dispo' + (aus ? ' erl-aus' : ein ? ' erl-ein' : '') },
        h('div', { class: 'erl-text' },
          h('div', { class: 'erl-titel' }, x.bezeichnung || '(ohne Bezeichnung)', x.rolle ? h('span', { class: 'marke ' + (aus ? 'marke-rot' : 'marke-gruen') }, (aus ? 'Auslistung' : 'Einlistung') + ' · ' + x.rolle) : null),
          h('div', { class: 'erl-neben' }, ['Art.-Nr. ' + (x.artikelnr || '–'), x.abteilung, x.ean && x.ean !== x.artikelnr ? 'EAN ' + x.ean : '', listenName(x.listenart)].filter(Boolean).join(' · ')),
          x.regal || x.platz ? h('div', { class: 'erl-neben' }, h('b', {}, 'Regal Nr. ' + (x.regal || '–') + ' / Platz ' + (x.platz || '–'))) : null,
          x.anmerkung ? h('div', { class: 'erl-anm' }, x.anmerkung) : null),
        strich(x.ean || x.artikelnr),
        tippen('d' + x.id, 'Erledigt', () => setz(x, true)));
    };
    const zeichne = () => {
      if (d.nur_markt) return zeig(kopf('Dispo', 'Alle Märkte', zurueck()), h('section', { class: 'karte' }, h('p', { class: 'leise' }, 'Die Dispo gibt es je Markt. Bitte oben einen Markt wählen.')));
      const z = d.zahl || {}, pos = liste(d.positionen), listen = liste(d.listen), dok = liste(d.unterlagen).map((x) => ({ ...x, url: unterlageUrl(u.basis, x.url) })).filter((x) => x.url);
      const imFilter = filter ? ((listen.find((l) => l.liste === filter) || {}).n || 0) : (z.offen || 0);
      zeig(kopf('Dispo', [ort.markt, ort.bereich, 'Ein- und Auslistungen', d.stand_text ? 'jüngste Liste vom ' + d.stand_text : ''].filter(Boolean).join(' · '), neu(lade), zurueck()),
        h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' },
          kz('Offen', zahl(z.offen), 'davon ' + zahl(z.neu) + ' aus den letzten 7 Tagen', z.offen ? 'y' : 'g'),
          kz('Auslistung', zahl(z.aus), 'Ursprungs- und Ordersatzartikel'), kz('Einlistung', zahl(z.ein), 'Folge- und Ersatzartikel')),
        h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Unterlagen'), h('div', { class: 'leise' }, 'öffnet in einem neuen Fenster')),
          dok.length ? h('div', { class: 'erl-unterlagen' }, dok.map((x) => h('a', { class: 'knopf knopf-gelb', href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.name, h('small', {}, x.datum || ''))))
            : h('p', { class: 'leise' }, 'Für diesen Markt liegen keine Dispo-Unterlagen vor. Sie kommen mit dem nächsten Autodispo-Lauf.')),
        h('section', { class: 'karte' },
          h('div', {}, h('h2', {}, 'Offene Positionen'), h('div', { class: 'leise' }, 'Aus- und Einlistungen stehen oben. Jeder Artikel erscheint im Bereich seines eigenen Sortiments. Abhaken wirkt sofort und auch in meinMarkt.')),
          listen.length > 1 ? h('div', { class: 'erl-filter', role: 'group', 'aria-label': 'Liste wählen' },
            [{ liste: null, n: z.offen || 0 }, ...listen].map((l) => h('button', { type: 'button', class: 'weiter', 'aria-pressed': String(filter === l.liste), onclick: () => { if (filter !== l.liste) { filter = l.liste; grenze = 200; nachladen(); } } },
              l.liste ? listenName(l.liste) : 'Alle Listen', ' ', h('b', {}, zahl(l.n))))) : null,
          pos.length ? h('ul', { class: 'erl-liste' }, pos.map(karte)) : h('p', { class: 'erl-leer' }, 'Keine offene Position in dieser Auswahl.'),
          imFilter > pos.length ? h('div', { class: 'reihe' }, h('span', { class: 'leise' }, 'Angezeigt sind ' + zahl(pos.length) + ' von ' + zahl(imFilter) + '.'),
            knopf('Weitere 200 zeigen', () => { grenze += 200; nachladen(); })) : null),
        liste(d.erledigt).length ? h('section', { class: 'karte' },
          h('div', {}, h('h2', {}, 'Zuletzt erledigt'), h('div', { class: 'leise' }, 'Die letzten 30 Haken der vergangenen 30 Tage. Ein Fehlklick lässt sich hier zurücknehmen.')),
          h('ul', { class: 'erl-liste' }, liste(d.erledigt).map((x) => h('li', { class: 'erl-zeile erl-zeile-fertig' },
            h('div', { class: 'erl-text' }, h('div', { class: 'erl-titel' }, x.bezeichnung || '(ohne Bezeichnung)'),
              h('div', { class: 'erl-neben' }, ['Art.-Nr. ' + (x.artikelnr || '–'), x.rolle ? (istAuslistung(x.rolle) ? 'Auslistung' : 'Einlistung') : '', listenName(x.listenart)].filter(Boolean).join(' · '))),
            fertig('d' + x.id, { ...x, erledigt: true }, () => setz(x, false)))))) : null);
    };
    await lade();
  };

  /* ================= Bevorratung ================= */
  const bev = async () => {
    let d = {};
    const lade = async () => { d = await ruf('ls_bev', wo) || {}; if (aktuell()) zeichne(); };
    const setz = (x, erledigt) => schalten('b' + x.markt + '|' + x.artnr, 'ls_bev_erledigt', { ...wo, p_markt: x.markt, p_artnr: x.artnr, p_erledigt: erledigt },
      (r) => Object.assign(x, { erledigt: !!r.erledigt, erledigt_von: r.erledigt_von || null, erledigt_text: r.erledigt_text || null }), zeichne);
    const zeile = (x) => {
      const k = 'b' + x.markt + '|' + x.artnr;
      return h('li', { class: 'erl-zeile erl-bev' + (x.erledigt ? ' erl-zeile-fertig' : '') },
        h('div', { class: 'erl-text' },
          h('div', { class: 'erl-titel' }, x.name || '(ohne Bezeichnung)'),
          h('div', { class: 'erl-neben' }, x.abteilung ? h('span', { class: 'marke ' + (x.frische ? 'marke-gruen' : '') }, (x.frische ? 'Frische · ' : '') + x.abteilung) : null,
            [alle ? x.markt : '', 'Art.-Nr. ' + x.artnr, zahl(x.wochenverkauf, 1) + ' St./Woche', 'Bevorratung ' + zahl(x.wochen) + (Number(x.wochen) === 1 ? ' Woche' : ' Wochen')].filter(Boolean).join(' · ')),
          h('div', { class: 'erl-neben' }, 'Ersparnis ', h('b', { class: 'ton-g' }, euro(x.ersparnis)))),
        h('div', { class: 'erl-karton' }, h('b', {}, zahl(x.kartons)), h('small', {}, Number(x.kartons) === 1 ? 'Karton' : 'Kartons'), h('small', {}, zahl(x.stueck) + ' St.')),
        x.erledigt ? null : strich(x.artnr),
        x.erledigt ? fertig(k, x, () => setz(x, false)) : tippen(k, 'Erledigt', () => setz(x, true)));
    };
    const zeichne = () => {
      const a = liste(d.artikel), s = bevSumme(a), offen = a.filter((x) => !x.erledigt), fertige = a.filter((x) => x.erledigt);
      zeig(kopf('Bevorratung', [ort.markt || 'Alle Märkte', ort.bereich, d.kw ? 'Werbewoche KW ' + d.kw : 'kein Werbe-Ordersatz geladen'].filter(Boolean).join(' · '), neu(lade), zurueck()),
        h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' },
          kz('Offen', zahl(s.offen), 'von ' + zahl(s.alle), s.offen ? 'y' : 'g'), kz('Kartons', zahl(s.kartons), 'empfohlen'),
          kz('Ersparnis', euro(s.ersparnis), 'bei voller Bevorratung', 'g'), kz('Werbewoche', d.kw ? 'KW ' + d.kw : '–', '')),
        !a.length ? h('section', { class: 'karte' }, h('p', { class: 'leise' }, d.kw ? 'Für diese Auswahl ist nichts zu bevorraten.' : 'Kein Werbe-Ordersatz geladen. Die aktuelle Werbe-PDF wird in meinMarkt eingespielt.')) : null,
        a.length ? h('section', { class: 'karte' },
          h('div', {}, h('h2', {}, 'Noch zu bevorraten'), h('div', { class: 'leise' }, 'Werbeartikel, bei denen sich ein Vorgriff rechnet: Wochenabsatz mal Bevorratungswochen, Frische kürzer, ab der eingestellten Mindestersparnis. Größte Ersparnis oben.')),
          offen.length ? h('ul', { class: 'erl-liste' }, offen.map(zeile)) : h('p', { class: 'erl-leer' }, 'Alles bevorratet.')) : null,
        fertige.length ? h('section', { class: 'karte' }, h('div', {}, h('h2', {}, 'Erledigt'), h('div', { class: 'leise' }, 'Ein Fehlklick lässt sich hier zurücknehmen. Wer bestätigt hat, steht nur bei Haken aus dem Leitstand.')),
          h('ul', { class: 'erl-liste' }, fertige.map(zeile))) : null);
    };
    await lade();
  };

  /* ================= Was auffällt ================= */
  const auff = async () => {
    let d = {}; const offenFeld = new Set(), texte = new Map();
    const lade = async () => { d = await ruf('ls_befunde', wo) || {}; if (aktuell()) zeichne(); };
    const melde = (f, bewertung) => schalten('f' + f.schluessel, 'ls_befund_melden', { ...wo, p_schluessel: f.schluessel, p_bewertung: bewertung, p_kommentar: bewertung ? null : (texte.get(f.schluessel) || '') },
      (r) => { Object.assign(f, { bewertung: r.bewertung, kommentar: r.kommentar || null, bewertet_von: r.bewertet_von, bewertet_text: r.bewertet_text });
        if (!bewertung) { offenFeld.delete(f.schluessel); texte.delete(f.schluessel); } hinweis('Rückmeldung gespeichert. Danke.'); }, zeichne);
    const daumen = (f, w, zeichen, titel) => h('button', { type: 'button', class: 'erl-daumen', 'aria-pressed': String(f.bewertung === w), 'aria-label': titel, title: titel,
      disabled: laeuft.has('f' + f.schluessel), onclick: () => melde(f, w) }, zeichen);
    const karte = (f) => {
      const s = SCHWERE[f.schwere] || [f.schwere || 'Hinweis', ''], auf = offenFeld.has(f.schluessel);
      const feld = auf ? h('textarea', { rows: '3', maxlength: '2000', placeholder: 'Was stimmt nicht, oder was fehlt?', 'aria-label': 'Rückmeldung zu ' + f.titel,
        oninput: (e) => texte.set(f.schluessel, e.target.value) }) : null;
      if (feld) feld.value = texte.get(f.schluessel) || '';
      return h('li', { class: 'erl-befund erl-befund-' + (f.schwere || 'hinweis') },
        h('div', { class: 'erl-befund-kopf' },
          h('div', { class: 'erl-titel' }, h('span', { class: 'marke ' + (s[1] ? 'marke-' + s[1] : '') }, s[0]), ' ', alle && f.markt ? f.markt + ': ' : '', f.titel,
            f.bewertung ? h('span', { class: 'marke erl-bewertet' }, (BEWERTUNG[f.bewertung] || f.bewertung) + (f.bewertet_text ? ' · ' + f.bewertet_text : '')) : null),
          h('div', { class: 'erl-daumen-reihe' }, daumen(f, 'hilfreich', '👍', 'hilfreich'), daumen(f, 'falsch', '👎', 'falsch – wird künftig nicht mehr gezeigt'),
            h('button', { type: 'button', class: 'knopf', 'aria-expanded': String(auf), onclick: () => { if (auf) offenFeld.delete(f.schluessel); else offenFeld.add(f.schluessel); zeichne(); } }, 'Feedback geben'))),
        h('p', {}, f.text || ''),
        f.beleg ? h('p', { class: 'erl-beleg' }, f.beleg) : null,
        f.vorschlag ? h('div', { class: 'erl-vorschlag' }, h('b', {}, '➜ Das wäre zu tun'), f.vorschlag) : null,
        f.kommentar ? h('p', { class: 'leise' }, 'Letzte Rückmeldung: „' + f.kommentar + '“') : null,
        auf ? h('div', { class: 'erl-feedback' }, feld, h('div', { class: 'reihe' },
          knopf('Abbrechen', () => { offenFeld.delete(f.schluessel); zeichne(); }),
          knopf(laeuft.has('f' + f.schluessel) ? 'Speichert …' : 'Absenden', () => { if ((texte.get(f.schluessel) || '').trim()) melde(f, null); else hinweis('Bitte zuerst einen Text eingeben.'); }, 'knopf-gelb', { disabled: laeuft.has('f' + f.schluessel) }))) : null);
    };
    const zeichne = () => {
      const b = liste(d.befunde), n = (w) => b.filter((x) => x.schwere === w).length;
      /* Der Fokus im Textfeld bleibt beim Neuzeichnen nicht erhalten – darum nur zeichnen, wenn sich etwas geändert hat */
      zeig(kopf('Was auffällt', [ort.markt || 'Alle Märkte', ort.bereich, d.lauf_text ? 'Analyselauf vom ' + d.lauf_text : ''].filter(Boolean).join(' · '), neu(lade), zurueck()),
        h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' },
          kz('Alarm', zahl(n('alarm')), 'sofort ansehen', n('alarm') ? 'r' : 'g'), kz('Warnung', zahl(n('warnung')), '', n('warnung') ? 'y' : 'm'),
          kz('Hinweis', zahl(n('hinweis')), ''), kz('Befunde', zahl(b.length), 'aktiv')),
        h('section', { class: 'karte' },
          h('div', {}, h('h2', {}, 'Befunde'), h('div', { class: 'leise' }, 'Die Befunde entstehen in einem eigenen Analyselauf über alle Datenquellen. Ein bekanntes Problem bleibt sichtbar, bis es behoben ist. Nur „falsch“ unterdrückt einen Befund.')),
          b.length ? h('ul', { class: 'erl-liste erl-befunde' }, b.map(karte)) : h('p', { class: 'leise' }, 'Keine Befunde für diese Auswahl.')));
    };
    await lade();
  };

  zeig(kopf({ neg: 'Negativer Bestand', dis: 'Dispo', bev: 'Bevorratung', auff: 'Was auffällt' }[seite] || '', ort.markt || 'Alle Märkte', zurueck()), ladeAnzeige());
  await ({ neg, dis, bev, auff }[seite] || (async () => {}))();
}
