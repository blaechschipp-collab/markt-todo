/* Leitstand – Personal, Bewerber und Liquidität bleiben im Hausnetz (Benedikt 19.12.2026:
   „was nur im Hausnetz erreichbar ist, bleibt nur im Hausnetz“).
   Die Seite zeigt das Hausnetz-Dashboard in derselben Seite (eingebettet). Die Daten kommen direkt vom Rechner im
   Hausnetz in den Browser; über den Leitstand und die Datenbank läuft davon nichts. Außerhalb des Hausnetzes
   ist die Adresse nicht erreichbar – dann steht hier nur ein Hinweis. */
import * as H from './hausnetz.js';

export const ZIELE = {
  per: { name: 'Personal', pfad: '/personal', ausweis: '/leitstand-personal', recht: 'personal', kennzeichen: 'sieht_personal' },
  bew: { name: 'Bewerber', pfad: '/bewerber', ausweis: '/leitstand-bewerber', recht: 'bewerber', kennzeichen: 'sieht_bewerber' },
  liq: { name: 'Liquidität', pfad: '/liqui', ausweis: '/leitstand-liqui', recht: 'liquiditaet', kennzeichen: 'sieht_liquiditaet' }
};
export const adresse = (seite) => (ZIELE[seite] ? H.BASIS + ZIELE[seite].pfad : '');

/* Benedikt 19.12.2026: „wer da drauf drückt soll einfach rechts daneben die Daten sehen. nichts extra anmelden“ –
   „der alte Weg muss aber erhalten bleiben“.
   Der Leitstand holt bei jedem Öffnen einen Ausweis (Zufallswert, 60 Sekunden, einmal gültig; nur mit dem Recht für die Seite).
   Der Hausnetz-Rechner prüft ihn und liefert die Seite in den Rahmen. Die Daten kommen weiter direkt aus dem Hausnetz in
   den Browser. Die alten Adressen mit eigener Anmeldung (/personal, /bewerber, /liqui) bleiben unverändert. */
export async function zeige(u, seite, zeig, aktuell) {
  const h = u.h, ziel = ZIELE[seite];
  if (!ziel) return;
  const kopf = () => u.kopf(ziel.name, 'Alle Märkte · aus dem Hausnetz', u.zurueck());
  /* Chrome fragt bei einer Seite aus dem Internet einmal je Browser, ob sie auf das lokale Netz zugreifen darf
     (geprüft 19.12.2026: Zustand „prompt“, eingebettete Fläche blieb leer). Der Abruf hier löst diese Frage aus;
     erst danach wird der Ausweis geholt (er gilt nur 60 Sekunden) und die Fläche gefüllt. */
  zeig(kopf(), h('section', { class: 'karte' }, h('p', { class: 'leise' }, ziel.name + ' wird aus dem Hausnetz geholt …'),
    h('p', { class: 'leise' }, 'Fragt der Browser nach dem Zugriff auf das lokale Netzwerk: bitte „Zulassen“. Das ist nur einmal nötig.')));
  let erreichbar = true;
  /* Bis zu drei Versuche: direkt nach dem Start des Browsers oder nach der Freigabe scheitert der erste Abruf gelegentlich.
     Der zweite Versuch nennt dem Browser das Ziel ausdrücklich als lokales Netz. Die Fehlertexte werden für die Anzeige gesammelt. */
  const befund = [];
  for (let versuch = 0; versuch < 3; versuch++) {
    const wie = { mode: 'no-cors', cache: 'no-store' };
    if (versuch === 1) wie.targetAddressSpace = 'local';
    try { await fetch(H.BASIS + '/verwaltung-status', wie); erreichbar = true; break; }
    catch (e) { erreichbar = false; befund.push((versuch + 1) + ': ' + String((e && e.name) || '') + ' ' + String((e && e.message) || e).slice(0, 120)); await new Promise((r) => setTimeout(r, 1500)); }
    if (aktuell && !aktuell()) return;
  }
  if (!erreichbar) {
    let frei = 'unbekannt';
    try { frei = (await navigator.permissions.query({ name: 'local-network-access' })).state; } catch (e) { frei = 'nicht abfragbar'; }
    befund.push('Freigabe lokales Netz: ' + frei, 'Browser: ' + ((navigator.userAgent.match(/(Chrome|Edg|Firefox)\/\d+/g) || []).join(' ') || 'unbekannt'), 'Zeit: ' + new Date().toLocaleTimeString('de-DE'));
  }
  if (!erreichbar) {
    zeig(kopf(), h('section', { class: 'karte' }, h('h2', {}, 'Hausnetz nicht erreichbar'),
      h('p', { class: 'leise' }, ziel.name + ' gibt es nur im Hausnetz. Bist du im Hausnetz, hat der Browser den Zugriff auf das lokale Netzwerk gesperrt: links neben der Adresse auf das Symbol klicken und „Zugriff auf lokales Netzwerk“ zulassen.'),
      h('p', { class: 'leise', stil: { 'font-size': '13px' } }, 'Für die Fehlersuche: ' + befund.join(' · ')),
      h('div', { class: 'reihe' }, u.knopf('Erneut versuchen', () => zeige(u, seite, zeig, aktuell), 'knopf-gelb'))));
    return;
  }
  let schein = '';
  try { schein = await u.ruf('ls_hausnetz_schein', { p_seite: ziel.recht }); }
  catch (e) {
    if (aktuell && !aktuell()) return;
    zeig(kopf(), h('section', { class: 'karte' }, h('h2', {}, ziel.name + ' lässt sich gerade nicht öffnen'),
      h('p', { class: 'leise' }, (e && e.message) || 'Der Ausweis für das Hausnetz konnte nicht geholt werden.')));
    return;
  }
  if (aktuell && !aktuell()) return;
  if (typeof schein !== 'string' || !/^[0-9a-f]{64}$/.test(schein)) schein = '';
  const url = H.BASIS + ziel.ausweis + '?t=' + schein;
  zeig(kopf(),
    h('section', { class: 'karte hn-karte' },
      h('iframe', { class: 'hn-rahmen', src: url, allow: 'local-network-access; local-network; loopback-network', title: ziel.name + ' aus dem Hausnetz', referrerpolicy: 'no-referrer' })));
}

/* Feld auf dem Dashboard „Alle Märkte“: nur Knöpfe zu den Seiten und ob das Hausnetz erreichbar ist – keine Zahlen, keine Namen */
export function feld(u, ort, ich) {
  const h = u.h, sichtbar = Object.keys(ZIELE).filter((k) => ich && ich[ZIELE[k].kennzeichen] === true);
  if (!sichtbar.length) return null;
  const lage = h('div', { class: 'leise' }, 'nur im Hausnetz');
  const karte = h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Personal und Geld'), lage),
    h('div', { class: 'reihe' }, sichtbar.map((k) => u.knopf(ZIELE[k].name + ' ›', () => u.geh(ort, k)))));
  return karte;
}
