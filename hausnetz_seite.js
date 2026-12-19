/* Leitstand – Personal, Bewerber und Liquidität bleiben im Hausnetz (Benedikt 19.12.2026:
   „was nur im Hausnetz erreichbar ist, bleibt nur im Hausnetz“).
   Die Seite zeigt das Hausnetz-Dashboard in derselben Seite (eingebettet). Die Daten kommen direkt vom Rechner im
   Hausnetz in den Browser; über den Leitstand und die Datenbank läuft davon nichts. Außerhalb des Hausnetzes
   ist die Adresse nicht erreichbar – dann steht hier nur ein Hinweis. */
import * as H from './hausnetz.js';

export const ZIELE = {
  per: { name: 'Personal', pfad: '/personal', kennzeichen: 'sieht_personal' },
  bew: { name: 'Bewerber', pfad: '/bewerber', kennzeichen: 'sieht_bewerber' },
  liq: { name: 'Liquidität', pfad: '/liqui', kennzeichen: 'sieht_liquiditaet' }
};
export const adresse = (seite) => (ZIELE[seite] ? H.BASIS + ZIELE[seite].pfad : '');

export async function zeige(u, seite, zeig, aktuell) {
  const h = u.h, ziel = ZIELE[seite];
  if (!ziel) return;
  const url = adresse(seite);
  /* Immer einbetten: Ein Rahmen braucht keine Freigabe des Hausnetz-Rechners für fremde Adressen (anders als der Statusabruf).
     Ob die Seite geladen hat, lässt sich von hier nicht feststellen – deshalb stehen Hinweis und Knopf immer darunter. */
  zeig(u.kopf(ziel.name, 'Alle Märkte · aus dem Hausnetz', u.zurueck()),
    h('section', { class: 'karte hn-karte' },
      h('div', { class: 'hn-leiste' },
        h('span', { class: 'leise' }, 'Nur im Hausnetz erreichbar. Bleibt die Fläche leer:'),
        h('a', { class: 'knopf knopf-gelb', href: url, target: '_blank', rel: 'noopener noreferrer' }, ziel.name + ' in eigenem Fenster öffnen ›')),
      h('iframe', { class: 'hn-rahmen', src: url, title: ziel.name + ' aus dem Hausnetz', referrerpolicy: 'no-referrer' })));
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
