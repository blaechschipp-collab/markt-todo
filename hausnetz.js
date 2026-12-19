/* Leitstand – Statusabruf im Hausnetz (gemeinsam für bewerber.js und liquiditaet.js).
   Derselbe Weg wie in meinMarkt (Kachel „Verwaltung“): Der Browser fragt n8n auf dem Rechner im Hausnetz direkt.
   Außerhalb des Hausnetzes ist die Adresse nicht erreichbar – dann gibt es keinen Status, und das wird gesagt.
   Die Antwort wird nirgends gespeichert und nicht an die Datenbank geschickt.
   Inhalt laut n8n-Knoten „Verwaltung Status“: Anzahlen zu Bewerbungen und die Liquiditätsampel je Konto
   (Kontobezeichnungen und gerundete Fehlbeträge, keine Kontonummern, keine Namen von Bewerbern). */

export const BASIS = 'https://192.168.176.120:5678/webhook';
export const ZIEL = { bewerber: BASIS + '/bewerber', liquiditaet: BASIS + '/liqui' };
const WARTEN_MS = 2500, MERKEN_MS = 2 * 60 * 1000;
let merk = null;

/* Antwort von n8n ist eine Liste mit einem Eintrag oder der Eintrag selbst */
export function auspacken(d) {
  const x = Array.isArray(d) ? d[0] : d;
  return x && typeof x === 'object' ? x : null;
}
export const zahl = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
export function datumDe(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
}
export function zeitDe(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(iso || ''));
  if (!m) return datumDe(iso);
  const d = new Date(iso), zwei = (n) => String(n).padStart(2, '0');
  if (Number.isNaN(d.getTime())) return m[3] + '.' + m[2] + '.' + m[1] + ' ' + m[4] + ':' + m[5];
  return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes());
}

/* Liefert { da: true, daten } oder { da: false }. Wirft nie. "holen" nur für Tests. */
export function status(holen) {
  if (merk && Date.now() - merk.zeit < MERKEN_MS) return merk.versprechen;
  const f = holen || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const eintrag = { zeit: Date.now(), versprechen: null };
  eintrag.versprechen = (async () => {
    if (!f) return { da: false };
    const abbruch = typeof AbortController === 'function' ? new AbortController() : null;
    const uhr = abbruch ? setTimeout(() => abbruch.abort(), WARTEN_MS) : null;
    try {
      const r = await f(BASIS + '/verwaltung-status', { signal: abbruch ? abbruch.signal : undefined, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
      if (!r || !r.ok) return { da: false };
      const d = auspacken(await r.json());
      return d ? { da: true, daten: d } : { da: false };
    } catch (e) { return { da: false }; }
    finally { if (uhr) clearTimeout(uhr); }
  })();
  merk = eintrag;
  return eintrag.versprechen;
}
export function vergessen() { merk = null; }
