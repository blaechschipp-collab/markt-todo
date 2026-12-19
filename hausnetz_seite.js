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
  zeig(u.kopf(ziel.name, 'Alle Märkte · nur im Hausnetz', u.zurueck()), u.ladeAnzeige ? u.ladeAnzeige() : h('p', { class: 'leise' }, 'Wird geprüft …'));
  H.vergessen();
  const s = await H.status();
  if (aktuell && !aktuell()) return;
  const url = adresse(seite);
  if (!s.da) {
    zeig(u.kopf(ziel.name, 'Alle Märkte · nur im Hausnetz', u.zurueck()), h('section', { class: 'karte' },
      h('h2', {}, 'Nur im Hausnetz erreichbar'),
      h('p', {}, ziel.name + ' bleibt im Hausnetz. Von diesem Gerät aus ist der Rechner im Hausnetz gerade nicht erreichbar.'),
      h('p', { class: 'leise' }, 'Im Markt-WLAN oder im Büro erscheint ' + ziel.name + ' hier in derselben Seite.'),
      h('div', { class: 'reihe' }, u.knopf('Erneut prüfen', () => zeige(u, seite, zeig, aktuell), 'knopf-gelb'))));
    return;
  }
  zeig(u.kopf(ziel.name, 'Alle Märkte · aus dem Hausnetz', u.zurueck()),
    h('section', { class: 'karte hn-karte' },
      h('iframe', { class: 'hn-rahmen', src: url, title: ziel.name + ' aus dem Hausnetz', referrerpolicy: 'no-referrer' }),
      h('p', { class: 'leise' }, 'Bleibt die Fläche leer, lässt sich die Seite hier nicht einbetten: ',
        h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, ziel.name + ' in eigenem Fenster öffnen ›'))));
}

/* Feld auf dem Dashboard „Alle Märkte“: nur Knöpfe zu den Seiten und ob das Hausnetz erreichbar ist – keine Zahlen, keine Namen */
export function feld(u, ort, ich) {
  const h = u.h, sichtbar = Object.keys(ZIELE).filter((k) => ich && ich[ZIELE[k].kennzeichen] === true);
  if (!sichtbar.length) return null;
  const lage = h('div', { class: 'leise' }, 'Hausnetz wird geprüft …');
  const karte = h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Personal und Geld'), lage),
    h('div', { class: 'reihe' }, sichtbar.map((k) => u.knopf(ZIELE[k].name + ' ›', () => u.geh(ort, k)))));
  H.status().then((s) => { lage.textContent = s.da ? 'Hausnetz erreichbar' : 'nur im Hausnetz erreichbar'; });
  return karte;
}
