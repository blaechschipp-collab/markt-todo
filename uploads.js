/* Leitstand – Uploads und Einstellungen wie im Admin-Bereich von meinMarkt.
   Seite „Uploads“ (nur Rolle Verwaltung, Ebene Alle Märkte): Alles hochladen (Dateien erkennen und einsortieren), die Einzelfelder
     je Bericht, Bäckerei (Frequenz-Excel, Ordersatz-PDF), Zurücksetzen. Die Importer selbst sind die von meinMarkt, wörtlich
     übernommen (uploads_alt.js, baeckerei_upload.js). Sie bekommen hier ein nachgestelltes Dokument (Dateifelder, Meldungsfelder)
     und einen Datenbank-Zugang, der statt direkt in die Tabellen über die Tore ls_upload_lesen / ls_upload_schreiben /
     ls_upload_aufruf geht (db/74_uploads.sql). Geschrieben wird damit in dieselben Tabellen im selben Format.
   Seite „Einstellungen“ (Recht auf den ganzen Markt): Bevorratung – Einstellungen (ändern nur Verwaltung), als Frische markieren,
     Dispo – im Cooldown, Farbzuordnung des Backshops (Ansicht, Verwaltung).
   Der stündliche Lauf auf dem Büro-PC lädt weiter über meinMarkt hoch – diese Seite ist der Handweg im Leitstand.
   Meldungen der Importer kommen als HTML-Text; sie werden hier in reinen Text gewandelt (kein innerHTML). */

export const SEITEN = ['upl', 'einst'];
export const BIBLIOTHEKEN = {
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js',
  pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js'
};
const liste = (x) => (Array.isArray(x) ? x : []);

/* ====================================================================================================
   Reine Logik (mit node prüfbar: test/uploads.test.mjs)
   ==================================================================================================== */

/* HTML-Meldung der Importer -> Textzeilen. Es wird nichts als HTML eingesetzt. */
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
export function alsText(html) {
  return String(html == null ? '' : html)
    .replace(/<\s*(br|\/?div|\/?p|\/li|\/?tr|\/?h[1-6]|\/table|\/?details|\/summary)\b[^>]*>/gi, '\n')
    .replace(/<\s*li\b[^>]*>/gi, '• ')
    .replace(/<\s*\/t[dh]\s*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, k) => {
      const n = k.toLowerCase();
      if (ZEICHEN[n] != null) return ZEICHEN[n];
      if (n.startsWith('#x')) return String.fromCodePoint(parseInt(n.slice(2), 16) || 32);
      if (n.startsWith('#')) return String.fromCodePoint(parseInt(n.slice(1), 10) || 32);
      return m;
    })
    .split('\n').map((z) => z.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n');
}
/* Ton einer Meldungszeile: Erkennungszeichen von meinMarkt (die geplante Aufgabe sucht dieselben Wörter) */
export function zeilenTon(zeile) {
  const t = String(zeile || '');
  if (/KONTROLLSUMME STIMMT NICHT|^✗|^Fehler\b|Fehler beim|NICHT gespeichert|nicht gespeichert|wurde nichts hochgeladen|Nicht zugeordnet/i.test(t)) return 'fehler';
  if (/WOCHENABSATZ NICHT GERECHNET|^⚠|deshalb übersprungen|absichtlich nicht/i.test(t)) return 'gelb';
  return '';
}
/* Farbe, die der Importer am Meldungsfeld gesetzt hat -> Ton */
export function farbTon(farbe) {
  const f = String(farbe || '').toLowerCase().replace(/\s+/g, '');
  if (f === '#c62828' || f === '#b91c1c' || f === 'red') return 'fehler';
  if (f === '#16a34a' || f === '#166534' || f === 'green') return 'gut';
  if (f === '#b45309') return 'gelb';
  return '';
}

/* Ersatz für DataTransfer – autoHochladen von meinMarkt legt damit die Dateien in das Feld des Zielimporters */
export class DatenTraeger {
  constructor() { const dateien = []; this.files = dateien; this.items = { add: (f) => { dateien.push(f); } }; }
}

/* Nachgestelltes Dokument: getElementById liefert je Kennung ein Feld mit files, value, innerHTML, style.
   melde(id, feld) wird bei jeder neuen Meldung gerufen (Fortschritt). */
export function papier(melde) {
  const felder = new Map();
  const neu = (id) => {
    let html = '';
    const feld = {
      id, files: [], value: '', style: {}, dataset: {}, options: [], checked: false,
      get innerHTML() { return html; },
      set innerHTML(v) { html = String(v == null ? '' : v); if (melde) melde(id, feld); },
      get innerText() { return alsText(html); },
      get textContent() { return alsText(html); },
      set textContent(v) { feld.innerHTML = String(v == null ? '' : v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
    };
    return feld;
  };
  return { felder, getElementById(id) { if (!felder.has(id)) felder.set(id, neu(id)); return felder.get(id); } };
}

/* Datenbank-Zugang mit der Bedienung von supabase-js (from/select/insert/upsert/delete/eq/…, rpc, storage),
   der über die ls_upload-Tore geht. sb = Supabase-Client der angemeldeten Verwaltung (rpc und storage werden benutzt).
   Antworten haben dieselbe Form wie bei supabase-js: {data, error, count, status}. Es wird nie geworfen. */
export function torZugang(sb) {
  const fehler = (e, status) => ({ data: null, count: null, status: status || 400, error: { message: String((e && e.message) || e), code: (e && e.code) || '', details: (e && e.details) || null, hint: (e && e.hint) || null } });
  const rufe = async (name, args) => {
    try {
      const r = await sb.rpc(name, args);
      if (r && r.error) return fehler(r.error, r.status);
      return { data: r ? r.data : null, error: null };
    } catch (e) { return fehler(e, 0); }
  };
  class Abfrage {
    constructor(tabelle) { this.tabelle = tabelle; this.art = null; this.filter = []; this.ordnung = []; this.grenze = null; this.ab = 0; this.zaehlen = false; this.kopf = false; this.einzeln = null; }
    select(spalten, opt) { if (this.art) return this; this.art = 'select'; this.spalten = spalten == null ? '*' : String(spalten); this.zaehlen = !!(opt && opt.count === 'exact'); this.kopf = !!(opt && opt.head); return this; }
    insert(zeilen) { this.art = 'insert'; this.zeilen = zeilen; return this; }
    upsert(zeilen, opt) { this.art = 'upsert'; this.zeilen = zeilen; this.konflikt = opt && opt.onConflict ? String(opt.onConflict) : null; return this; }
    delete(opt) { this.art = 'delete'; this.zaehlen = !!(opt && opt.count === 'exact'); return this; }
    update() { this.art = 'update'; return this; }
    f(o, s, w) { this.filter.push({ s: String(s), o, w }); return this; }
    eq(s, w) { return this.f('eq', s, w); } neq(s, w) { return this.f('neq', s, w); }
    gt(s, w) { return this.f('gt', s, w); } gte(s, w) { return this.f('gte', s, w); }
    lt(s, w) { return this.f('lt', s, w); } lte(s, w) { return this.f('lte', s, w); }
    like(s, w) { return this.f('like', s, w); }
    in(s, werte) { return this.f('in', s, Array.from(werte || [])); }
    is(s, w) { if (w !== null) { this.unbekannt = 'is ' + w; return this; } return this.f('is.null', s, null); }
    not(s, op, w) { if (op === 'is' && w === null) return this.f('not.is.null', s, null); this.unbekannt = 'not ' + op; return this; }
    order(s, opt) { this.ordnung.push({ s: String(s), auf: !(opt && opt.ascending === false) }); return this; }
    limit(n) { this.grenze = Number(n); return this; }
    range(von, bis) { this.ab = Number(von); this.grenze = Number(bis) - Number(von) + 1; return this; }
    single() { this.einzeln = 'genau'; return this; }
    maybeSingle() { this.einzeln = 'hoechstens'; return this; }
    async ausfuehren() {
      if (this.unbekannt) return fehler({ message: 'Filter „' + this.unbekannt + '“ wird vom Upload-Tor nicht unterstützt' });
      if (this.art === 'select') {
        const r = await rufe('ls_upload_lesen', { p_tabelle: this.tabelle, p_spalten: this.spalten, p_filter: this.filter, p_ordnung: this.ordnung,
          p_grenze: this.grenze, p_ab: this.ab, p_zaehlen: this.zaehlen, p_nur_zahl: this.kopf });
        if (r.error) return r;
        const d = r.data || {}; let daten = this.kopf ? null : liste(d.data);
        if (this.einzeln && daten) {
          if (daten.length > 1 || (this.einzeln === 'genau' && daten.length !== 1)) return fehler({ message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' }, 406);
          daten = daten[0] || null;
        }
        return { data: daten, error: null, count: this.zaehlen || this.kopf ? (d.count == null ? null : Number(d.count)) : null, status: 200 };
      }
      if (this.art === 'insert' || this.art === 'upsert') {
        if (this.art === 'upsert' && !this.konflikt) return fehler({ message: 'upsert ohne onConflict wird vom Upload-Tor nicht unterstützt' });
        const r = await rufe('ls_upload_schreiben', { p_tabelle: this.tabelle, p_aktion: this.art, p_zeilen: this.zeilen, p_filter: null, p_konflikt: this.konflikt || null });
        return r.error ? r : { data: null, error: null, count: null, status: 201 };
      }
      if (this.art === 'delete') {
        const r = await rufe('ls_upload_schreiben', { p_tabelle: this.tabelle, p_aktion: 'delete', p_zeilen: null, p_filter: this.filter, p_konflikt: null });
        return r.error ? r : { data: null, error: null, count: this.zaehlen ? Number((r.data || {}).count) : null, status: 204 };
      }
      return fehler({ message: 'Diese Aktion wird vom Upload-Tor nicht unterstützt' });
    }
    then(gut, schlecht) { return this.ausfuehren().then(gut, schlecht); }
  }
  return {
    from: (tabelle) => new Abfrage(String(tabelle)),
    rpc: (name, args) => rufe('ls_upload_aufruf', { p_name: String(name), p_args: args || {} }),
    get storage() { return sb.storage; }
  };
}

/* Die Einzelfelder des Admin-Bereichs von meinMarkt (markt-todo.html Z. 524–750): Feld- und Meldungskennung wie dort. */
export const BERICHTE = [
  { id: 'kennzahlen', titel: 'Kennzahlen und Abschriften (Excel)', feld: 'metricsExcelFile', msg: 'metricsUploadMsg', fn: 'uploadMetricsExcel', mehrere: true, typ: 'excel', rueckfall: true,
    text: 'EDEKA-BO-Kreuztabellen (Umsatzbericht und Abschriften) und flache Tabellen (Markt, Bereich, Kennzahl, Wert, Einheit, Datum). Überlappende Wochen werden durch die neuen Werte ersetzt, ältere bleiben stehen.', tabelle: 'metrics',
    reset: { fn: 'clearAllMetrics', text: 'Alle Kennzahlen löschen', was: 'alle Kennzahlen und Abschriften (Tabelle metrics)' } },
  { id: 'umsatzwoche', titel: 'Umsatzbericht je Woche', feld: 'umsatzWocheFile', msg: 'umsatzWocheMsg', fn: 'uploadUmsatzWoche', mehrere: true, typ: 'excel',
    text: 'Datei Umsatz_046336000001_….xlsm, kommt montags mit der abgelaufenen Woche. Wird nur gespeichert, wenn mindestens 20 Abteilungen enthalten sind.', tabelle: 'kennzahlen' },
  { id: 'negbestand', titel: 'Null- und Negativbestände (täglich)', feld: 'negBestandFile', msg: 'negBestandMsg', fn: 'uploadNegativbestand', mehrere: true, typ: 'excel',
    text: 'Datei Null_und_Negativbestände_….xlsm mit dem Stand des Vortags. Speist die Seite Negativer Bestand.', tabelle: 'negativbestand' },
  { id: 'artikeltag', titel: 'Artikelumsatz je Markt (täglich)', feld: 'artikelTagFile', msg: 'artikelTagMsg', fn: 'uploadArtikelumsatz', mehrere: true, typ: 'excel',
    text: 'EDEKA-BO-Bericht Umsatz / Artikelumsatz, eine Datei je Markt, immer der Vortag. Derselbe Tag wird je Markt ersetzt, ältere Tage bleiben stehen.', tabelle: 'artikel_kennzahlen' },
  { id: 'regaldaten', titel: 'Regaldaten – Artikel je Regal (täglich)', feld: 'regalFile', msg: 'regalMsg', fn: 'uploadRegaldaten', mehrere: false, typ: 'excel',
    text: 'Umsatzbericht mit dem Merkmal Regalnummer, eine Datei für alle vier Märkte. Je Markt in der Datei wird die bisherige Zuordnung gelöscht und neu geschrieben.', tabelle: 'artikel_regal' },
  { id: 'spannenanalyse', titel: 'Spannenanalyse (wöchentlich)', feld: 'spannenFile', msg: 'spannenMsg', fn: 'uploadSpannenanalyse', mehrere: false, typ: 'excel',
    text: 'Kreuztabelle für alle vier Märkte. Dieselbe Woche wird ersetzt, ältere Wochen bleiben stehen.', tabelle: 'spannenanalyse' },
  { id: 'bestandsverlauf', titel: 'Bestandsverlauf je Abteilung', feld: 'bestandFile', msg: 'bestandMsg', fn: 'uploadBestandsverlauf', mehrere: false, typ: 'excel',
    text: 'Je Abteilung und Tag Anfangsbestand, Zugang, Abgang, Endbestand. Gleiche Kombination aus Markt, Abteilung und Tag wird überschrieben.', tabelle: 'bestandsverlauf' },
  { id: 'wareneingang', titel: 'Wareneingangskontrollliste (täglich)', feld: 'weFile', msg: 'weMsg', fn: 'uploadWareneingang', mehrere: false, typ: 'excel',
    text: 'Je Markt, Abteilung und Lieferant. Derselbe Stand wird je Markt ersetzt, ältere Stände bleiben stehen.', tabelle: 'wareneingang' },
  { id: 'scanquote', titel: 'Scanquote je Kassierer (wöchentlich)', feld: 'scanquoteFile', msg: 'scanquoteMsg', fn: 'uploadScanquote', mehrere: false, typ: 'excel',
    text: 'Eine Datei für alle vier Märkte. Jede Woche kommt als eigener Satz dazu, alte Wochen bleiben stehen.', tabelle: 'scanquote' },
  { id: 'aktion', titel: 'Aktionsumsatz (wöchentlich, montags)', feld: 'aktionFile', msg: 'aktionMsg', fn: 'uploadAktionsumsatz', mehrere: true, typ: 'excel',
    text: 'EDEKA-BO-Bericht Aktionen, eine Datei je Woche. Nach dem Speichern wird der Wochenabsatz neu gerechnet.', tabelle: 'aktion_woche · article_sales_weekly' },
  { id: 'wochenumsatz', titel: 'Wochenumsatz je Markt (Kreuztabelle)', feld: 'wochenumsatzFile', msg: 'wochenumsatzMsg', fn: 'uploadWochenumsatz', mehrere: false, typ: 'excel',
    text: 'Zeilen Jahr und Woche, Spalten die vier Märkte. Quelle für den Vorjahresvergleich. Die laufende Woche wird verworfen.', tabelle: 'umsatz_woche' },
  { id: 'dispo', titel: 'Dispo – PDF-Listen', feld: 'dispoPdfFiles', msg: 'dispoUploadMsg', fn: 'uploadDispoPdfs', mehrere: true, typ: 'pdf',
    text: 'FEA-Listen, Aktionsartikel ohne Regalplatz, Distributionsanalyse nach SKZ, dazu Dashboard und WE-Prognosen als Unterlage. Die Marktnummer wird aus dem Dateinamen gelesen.', tabelle: 'dispo_items · dispo_documents',
    reset: { fn: 'clearAllDispo', text: 'Alle Dispo-Einträge löschen', was: 'alle Dispo-Listen, alle Erledigt-Haken und alle Dispo-Unterlagen (dispo_items, dispo_documents, Ablage dispo-docs)' } },
  { id: 'werbung', titel: 'Bevorratung – Aktions-PDF (wöchentlich)', feld: 'werbungPdfFile', msg: 'werbungPdfMsg', fn: 'uploadWerbungPdf', mehrere: false, typ: 'pdf',
    text: 'Die PDF „MeinGenuss / Finale Sofortauslieferung SAP“. Es wird nur die Kalenderwoche dieser Datei ersetzt.', tabelle: 'promo_articles',
    reset: { fn: 'clearWerbungPdf', text: 'Werbe-Ordersatz löschen', was: 'alle Aktionsartikel aller Wochen (Tabelle promo_articles)' } },
  { id: 'bevorratung', titel: 'Bevorratung – Umsatz-Excel', feld: 'werbungUmsatzFile', msg: 'werbungUmsatzMsg', fn: 'uploadWerbungUmsatz', mehrere: false, typ: 'excel',
    text: 'Umsatzbericht als Kreuztabelle (Markt × Menge / Menge Aktion). Gespeichert wird der Normalabsatz je Kalenderwoche.', tabelle: 'article_sales_weekly',
    reset: { fn: 'clearWerbungUmsatz', text: 'Alle erfassten Wochen löschen', was: 'alle erfassten Wochen des Normalabsatzes (article_sales_weekly, der Altbestand Jahr 0 bleibt)' } }
];
export const BAECKEREI = [
  { id: 'frequenz', titel: 'Backshop – Frequenz-Excel', feld: 'backshopExcelFile', msg: 'backshopUploadMsg', fn: 'uploadBackshopExcel', mehrere: true, typ: 'excel',
    text: 'Wöchentlicher Bericht „Frequenzbericht (historisch)“. Gleiche Kombination aus Markt, Artikel, Woche, Wochentag und Stunde wird überschrieben, neue Wochen kommen dazu.', tabelle: 'backshop_sales',
    reset: { fn: 'clearAllBackshop', text: 'Alle Backshop-Daten löschen', was: 'alle Verkaufsdaten des Backshops (Tabelle backshop_sales) – die Backempfehlung rechnet danach nicht mehr' } },
  { id: 'ordersatz', titel: 'Backshop – Ordersatz (PDF)', feld: 'ordersatzPdfFile', msg: 'ordersatzUploadMsg', fn: 'uploadOrdersatzPdf', mehrere: false, typ: 'pdf',
    text: 'Der „SB-bebilderte Ordersatz Lager“. Grundlage der Bestellempfehlung und der Farbzuordnung. Kommt nicht per Mail – bleibt Handarbeit.', tabelle: 'ordersatz_items · app_settings (Farbzuordnung)',
    reset: { fn: 'clearOrdersatz', text: 'Ordersatz löschen', was: 'den gesamten Backshop-Ordersatz (Tabelle ordersatz_items) – die Bestellempfehlung rechnet danach nicht mehr' } }
];
const ANNAHME = { excel: '.xlsx,.xls,.xlsm', pdf: '.pdf', alle: '.xlsx,.xls,.xlsm,.csv,.pdf' };
export const LOESCHWORT = 'LÖSCHEN';

/* Meldungen für die zwei Bäckerei-Importer (baeckerei_upload.js liefert Ergebnisobjekte statt Text) */
export function textFrequenz(r) {
  const z = [];
  if (r.ok) z.push(Number(r.gespeichert).toLocaleString('de-DE') + ' Datenpunkte gespeichert.');
  else z.push('Fehler: ' + (r.fehler || 'unbekannt'));
  for (const d of liste(r.dateien)) z.push(d.ok ? '• ' + d.name + ': ' + Number(d.zeilen).toLocaleString('de-DE') + ' Datenpunkte' + (d.jahr ? ' (Jahr ' + d.jahr + ')' : '') : '✗ ' + d.name + ': ' + (d.fehler || 'nicht lesbar'));
  return z.join('\n');
}
export function textOrdersatz(r) {
  if (!r.ok) return ['Fehler: ' + (r.fehler || 'unbekannt')].concat(liste(r.diagnoseZeilen).length ? ['Erste Zeilen des PDF zur Fehlersuche:'].concat(liste(r.diagnoseZeilen).slice(0, 15)) : []).join('\n');
  const z = [r.gespeichert + ' Bestellartikel gespeichert (' + r.mitVerkaufsartikeln + ' mit Verkaufsartikeln, ' + r.ohneVerkaufsartikel + ' ohne, ' + r.verkaufsCodes + ' Verkaufsnummern)' + (r.doppelte ? ' · ' + r.doppelte + ' doppelte übersprungen' : '') + '.'];
  if (r.farbFehler) z.push('⚠ Farbzuordnung nicht gespeichert: ' + r.farbFehler);
  else z.push('Farbzuordnung gespeichert: ' + r.farbenGespeichert + ' Artikelnummern.');
  const f = r.farben || {};
  if (Object.keys(f).length) z.push('Farbgruppen: ' + Object.keys(f).sort().map((k) => k + ' ' + f[k]).join(' · '));
  return z.join('\n');
}
const esc = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>');

/* Baut die Umgebung für einen Lauf: nachgestelltes Dokument, Tor-Zugang, die Importer von meinMarkt und die zwei Bäckerei-Importer.
   t = { alt (Modul uploads_alt.js), bu (Modul baeckerei_upload.js), sb, XLSX, pdfjsLib, melde, bestaetigt } */
export function werkbank(t) {
  const hinweise = [];
  const doc = papier(t.melde);
  const db = t.db || torZugang(t.sb);
  const fenster = {};
  const feldMsg = (id) => doc.getElementById(id);
  fenster.uploadBackshopExcel = async () => {
    const msg = feldMsg('backshopUploadMsg'); msg.style.color = '';
    const r = await t.bu.uploadBackshopExcel(db, feldMsg('backshopExcelFile').files, { XLSX: t.XLSX, fortschritt: (x) => { msg.innerHTML = esc(x); } });
    msg.style.color = r.ok ? '#16a34a' : '#c62828'; msg.innerHTML = esc(textFrequenz(r)); return r;
  };
  fenster.uploadOrdersatzPdf = async () => {
    const msg = feldMsg('ordersatzUploadMsg'); msg.style.color = '';
    const r = await t.bu.uploadOrdersatzPdf(db, feldMsg('ordersatzPdfFile').files[0], { pdfjsLib: t.pdfjsLib, fortschritt: (x) => { msg.innerHTML = esc(x); } });
    msg.style.color = r.ok ? (r.farbFehler ? '#b45309' : '#16a34a') : '#c62828'; msg.innerHTML = esc(textOrdersatz(r)); return r;
  };
  fenster.clearAllBackshop = async () => {
    const r = await t.bu.clearAllBackshop(db, { bestaetigt: t.bestaetigt === true }); const msg = feldMsg('backshopUploadMsg');
    msg.style.color = r.ok ? '#16a34a' : '#c62828'; msg.innerHTML = esc(r.ok ? 'Alle Backshop-Daten gelöscht.' : 'Fehler: ' + r.fehler); return r;
  };
  fenster.clearOrdersatz = async () => {
    const r = await t.bu.clearOrdersatz(db, { bestaetigt: t.bestaetigt === true }); const msg = feldMsg('ordersatzUploadMsg');
    msg.style.color = r.ok ? '#16a34a' : '#c62828'; msg.innerHTML = esc(r.ok ? 'Ordersatz gelöscht.' : 'Fehler: ' + r.fehler); return r;
  };
  const alt = t.alt.altUploads({ document: doc, window: fenster, db, XLSX: t.XLSX, pdfjsLib: t.pdfjsLib, DataTransfer: DatenTraeger,
    alert: (x) => { hinweise.push(String(x)); }, confirm: () => t.bestaetigt === true, setTimeout: (f, ms) => setTimeout(f, ms), JsBarcode: () => {} });
  return { doc, db, fenster, alt, hinweise, rufe: (fn) => fenster[fn]() };
}

/* ====================================================================================================
   Oberfläche
   ==================================================================================================== */

let geladen = null;
function skript(src) {
  return new Promise((gut, schlecht) => {
    const s = document.createElement('script'); s.src = src; s.onload = gut;
    s.onerror = () => schlecht(new Error('Die Bibliothek konnte nicht geladen werden. Bitte die Verbindung prüfen und erneut versuchen.'));
    document.head.appendChild(s);
  });
}
/* Lädt die Importer und die Bibliotheken in denselben Fassungen wie meinMarkt – erst beim ersten Hochladen */
async function werkzeug() {
  if (!geladen) {
    geladen = (async () => {
      const [alt, bu] = await Promise.all([import('./uploads_alt.js'), import('./baeckerei_upload.js')]);
      if (typeof globalThis.XLSX === 'undefined') await skript(BIBLIOTHEKEN.xlsx);
      if (typeof globalThis.pdfjsLib === 'undefined') await skript(BIBLIOTHEKEN.pdf);
      if (globalThis.pdfjsLib) globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = BIBLIOTHEKEN.pdfWorker;
      return { alt, bu, XLSX: globalThis.XLSX, pdfjsLib: globalThis.pdfjsLib };
    })().catch((e) => { geladen = null; throw e; });
  }
  return geladen;
}

function meldungZeigen(H, ort, text, ton) {
  const zeilen = String(text || '').split('\n').filter((z) => z.trim());
  ort.replaceChildren(...zeilen.map((z) => { const k = zeilenTon(z) || ton || ''; return H.h('p', { class: 'upl-zeile' + (k ? ' upl-' + k : '') }, z); }));
  ort.hidden = !zeilen.length;
}

/* Ein Lauf: Dateien in das Feld des Importers legen, Importer rufen, Meldung zeigen, Vorgang vermerken. */
async function lauf(H, b, fn, dateien, ziel, extra) {
  const { h } = H, sb = H.sb();
  meldungZeigen(H, ziel, 'Die Importer werden geladen …', '');
  let w;
  try { w = await werkzeug(); } catch (e) { meldungZeigen(H, ziel, 'Fehler: ' + e.message, 'fehler'); return null; }
  const bank = werkbank({ ...w, sb, bestaetigt: !!(extra && extra.bestaetigt),
    melde: (id, feld) => { if (id === b.msg) meldungZeigen(H, ziel, alsText(feld.innerHTML), farbTon(feld.style.color)); } });
  const feld = bank.doc.getElementById(b.feld || 'ohne');
  feld.files = Array.from(dateien || []);
  for (const [id, wert] of Object.entries((extra && extra.werte) || {})) bank.doc.getElementById(id).value = wert;
  let fehler = null;
  try { await bank.rufe(fn); } catch (e) { fehler = e; }
  const msg = bank.doc.getElementById(b.msg);
  let text = alsText(msg.innerHTML), ton = farbTon(msg.style.color);
  if (bank.hinweise.length) text = [bank.hinweise.join('\n'), text].filter(Boolean).join('\n');
  if (fehler) { text = [text, '✗ ' + (fehler.message || String(fehler))].filter(Boolean).join('\n'); ton = 'fehler'; }
  if (!text) text = 'Abgeschlossen – der Importer hat keine Meldung hinterlassen.';
  meldungZeigen(H, ziel, text, ton);
  const kontrollen = bank.alt.kontrollen();
  if (kontrollen.length) {
    ziel.append(h('p', { class: 'upl-zeile ' + (kontrollen.every((k) => k.ok) ? 'upl-gut' : 'upl-fehler') },
      'Kontrollsumme: ' + kontrollen.filter((k) => k.ok).length + ' von ' + kontrollen.length + ' Prüfungen stimmen (gelesene Zeilen gegen Zeilen in der Datenbank).'));
  }
  if (fn !== 'autoPruefen') {
    /* abwarten, damit die Übersicht danach den Vorgang schon zeigt; ein Fehler beim Vermerken ändert nichts am Ergebnis */
    await sb.rpc('ls_upload_vermerk', { p_was: b.titel || fn, p_dateien: Array.from(dateien || []).map((f) => ({ name: f.name, kb: Math.round((f.size || 0) / 1024) })),
      p_meldung: text, p_kontrollen: kontrollen.map((k) => ({ was: k.was || null, tabelle: k.tabelle, soll: k.soll, ist: k.ist, ok: k.ok, fehler: k.fehler || null })) }).then(() => null, () => null);
  }
  return { text, ton, kontrollen };
}

function dateiFeld(H, id, typ, mehrere) {
  return H.h('input', { id, type: 'file', accept: ANNAHME[typ] || ANNAHME.alle, multiple: mehrere ? true : null });
}
function kasten(H, b, nach) {
  const { h, knopf } = H, nr = 'upl-' + b.id;
  const eingabe = dateiFeld(H, nr, b.typ, b.mehrere), ziel = h('div', { class: 'upl-meldung', role: 'status', 'aria-live': 'polite', hidden: true });
  const werte = {};
  let zusatz = null;
  if (b.rueckfall) {
    const m = h('select', { id: nr + '-m' }, H.L.MARKT_FOLGE.map((x) => h('option', { value: x }, x)));
    const a = h('select', { id: nr + '-a' }, ['O&G', 'MoPro', 'Markt', 'Hausmeister'].map((x) => h('option', { value: x }, x)));
    const d = h('input', { id: nr + '-d', type: 'date' });
    werte.lesen = () => ({ metricsUploadMarket: m.value, metricsUploadArea: a.value, metricsUploadDate: d.value });
    zusatz = h('details', { class: 'upl-mehr' }, h('summary', {}, 'Nur für flache Tabellen ohne Markt, Bereich oder Datum'),
      h('div', { class: 'felder' }, h('label', { class: 'feld' }, h('span', {}, 'Markt'), m), h('label', { class: 'feld' }, h('span', {}, 'Bereich'), a), h('label', { class: 'feld' }, h('span', {}, 'Datum'), d)));
  }
  const taste = knopf(b.typ === 'pdf' ? 'PDF einlesen und speichern' : 'Excel einlesen und speichern', async () => {
    if (!eingabe.files || !eingabe.files.length) { meldungZeigen(H, ziel, 'Bitte zuerst eine Datei auswählen.', 'fehler'); return; }
    if (!b.mehrere && eingabe.files.length > 1) { meldungZeigen(H, ziel, 'Für diesen Bericht bitte nur eine Datei auswählen.', 'fehler'); return; }
    taste.disabled = true;
    try { await lauf(H, b, b.fn, eingabe.files, ziel, { werte: werte.lesen ? werte.lesen() : null }); if (nach) nach(); } finally { taste.disabled = false; }
  }, 'knopf-gelb');
  const k = h('section', { class: 'karte upl-kasten' }, h('h3', {}, b.titel), h('p', { class: 'leise' }, b.text), h('p', { class: 'leise upl-ziel' }, 'Ziel: ' + b.tabelle),
    h('label', { class: 'feld' }, h('span', {}, b.mehrere ? 'Dateien auswählen (mehrere möglich)' : 'Datei auswählen'), eingabe), zusatz, h('div', { class: 'reihe' }, taste), ziel);
  if (b.reset) k.append(ruecksetzer(H, b, ziel, nach));
  return k;
}
/* Zurücksetzen wie die roten Knöpfe von meinMarkt – hier mit getipptem Bestätigungswort; die Datenbank vermerkt die Löschung vorher. */
function ruecksetzer(H, b, ziel, nach) {
  const { h, knopf } = H, nr = 'upl-reset-' + b.id;
  const wort = h('input', { id: nr, type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
  const taste = knopf('Endgültig löschen', async () => {
    if (wort.value.trim().toUpperCase() !== LOESCHWORT) { meldungZeigen(H, ziel, 'Nichts gelöscht – bitte das Wort ' + LOESCHWORT + ' eintippen.', 'fehler'); return; }
    taste.disabled = true;
    try { await lauf(H, { ...b, titel: b.reset.text }, b.reset.fn, [], ziel, { bestaetigt: true }); wort.value = ''; if (nach) nach(); } finally { taste.disabled = false; }
  }, 'upl-rot');
  return h('details', { class: 'upl-mehr upl-reset' }, h('summary', {}, b.reset.text + ' (Zurücksetzen)'),
    h('p', { class: 'meldung meldung-fehler' }, 'Löscht ' + b.reset.was + '. Das lässt sich nicht rückgängig machen. Es wird nur vermerkt, wer wann wie viele Zeilen gelöscht hat – der Inhalt wird nicht gesichert.'),
    h('label', { class: 'feld' }, h('span', {}, 'Zum Bestätigen ' + LOESCHWORT + ' eintippen'), wort), h('div', { class: 'reihe' }, taste));
}

async function zeigeUploads(H, ort, zeig, aktuell) {
  const { h, knopf, kopf, zurueck, ruf } = H, ich = H.ich() || {};
  if (ich.rolle !== 'verwaltung' || ort.markt || ort.bereich) {
    zeig(kopf('Uploads', 'Verwaltung', zurueck()), h('section', { class: 'karte' }, h('p', { class: 'meldung meldung-fehler' }, 'Kein Zugriff auf diese Ansicht.'))); return;
  }
  const stand = await ruf('ls_upload_stand');
  if (!aktuell()) return;
  const standOrt = h('div', {});
  const standZeichnen = (d) => {
    const zeilen = liste(d && d.stand), vor = liste(d && d.vorgaenge);
    standOrt.replaceChildren(
      h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Datenstand – waagrecht rollbar' }, h('table', { class: 'tafel' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Bericht'), h('th', { scope: 'col' }, 'Daten bis'), h('th', { scope: 'col' }, 'Tabelle'))),
        h('tbody', {}, zeilen.map((x) => h('tr', {}, h('td', {}, x.was), h('td', {}, x.bis || '–'), h('td', { class: 'leise' }, x.tabelle)))))),
      h('h3', {}, 'Zuletzt im Leitstand hochgeladen'),
      vor.length ? h('ul', { class: 'upl-vorgaenge' }, vor.map((v) => h('li', {}, h('strong', {}, v.wann + ' · ' + (v.was || '')), ' · ' + (v.benutzer || '–') + (liste(v.dateien).length ? ' · ' + liste(v.dateien).map((f) => f.name).join(', ') : ''),
        v.meldung ? h('div', { class: 'leise' }, String(v.meldung).split('\n')[0]) : null)))
        : h('p', { class: 'leise' }, 'Noch kein Upload aus dem Leitstand.'));
  };
  standZeichnen(stand);
  const neuStand = () => { ruf('ls_upload_stand').then((d) => { if (aktuell()) standZeichnen(d); }).catch(() => null); };

  /* Alles hochladen: prüfen (nur Übersicht) und einsortieren */
  const autoB = { id: 'auto', titel: 'Alles hochladen', feld: 'autoFiles', msg: 'autoMsg' };
  const autoEingabe = dateiFeld(H, 'upl-auto', 'alle', true), autoZiel = h('div', { class: 'upl-meldung', role: 'status', 'aria-live': 'polite', hidden: true });
  const autoTasten = [];
  const autoLauf = (fn) => async () => {
    if (!autoEingabe.files || !autoEingabe.files.length) { meldungZeigen(H, autoZiel, 'Bitte zuerst Dateien auswählen.', 'fehler'); return; }
    autoTasten.forEach((t) => { t.disabled = true; });
    try { await lauf(H, autoB, fn, autoEingabe.files, autoZiel, null); if (fn === 'autoHochladen') neuStand(); } finally { autoTasten.forEach((t) => { t.disabled = false; }); }
  };
  autoTasten.push(knopf('1. Dateien prüfen', autoLauf('autoPruefen')), knopf('2. Einsortieren und hochladen', autoLauf('autoHochladen'), 'knopf-gelb'));

  zeig(kopf('Uploads', 'Verwaltung · Alle Märkte', zurueck()),
    h('section', { class: 'karte' }, h('h2', {}, 'Alles hochladen – Dateien werden erkannt und einsortiert'),
      h('p', {}, 'Hier können alle Dateien auf einmal hinein: Abschriften, Umsatz, Frequenz, Artikelumsatz, Dispo-PDF, Werbe-PDF, Backshop-Ordersatz. Jede Datei wird am Inhalt und am Namen erkannt und geht in den richtigen Bereich.'),
      h('p', { class: 'leise' }, 'Es wird nichts sofort gespeichert. Erst kommt eine Übersicht, was wohin geht – gespeichert wird erst mit dem zweiten Knopf.'),
      h('label', { class: 'feld' }, h('span', {}, 'Dateien auswählen (Excel, CSV, PDF)'), autoEingabe), h('div', { class: 'reihe' }, autoTasten), autoZiel),
    h('section', { class: 'karte' }, h('h2', {}, 'Datenstand'),
      h('p', { class: 'leise' }, 'Die Marktdaten lädt der stündliche Lauf auf dem Büro-PC weiter über meinMarkt hoch. Diese Seite ist der Handweg – beide schreiben in dieselben Tabellen.'), standOrt),
    h('section', { class: 'karte' }, h('h2', {}, 'Bäckerei'), h('p', { class: 'leise' }, 'Grundlage der Backempfehlung und der Bestellempfehlung auf der Bäckerei-Seite.'),
      h('div', { class: 'upl-raster' }, BAECKEREI.map((b) => kasten(H, b, neuStand)))),
    h('details', { class: 'karte upl-einzeln' }, h('summary', {}, h('h2', {}, 'Einzelne Berichte hochladen')),
      h('p', { class: 'leise' }, 'Dieselben Felder wie im Admin-Bereich von meinMarkt – für den Fall, dass eine Datei nicht erkannt wird.'),
      h('div', { class: 'upl-raster' }, BERICHTE.map((b) => kasten(H, b, neuStand)))));
}

/* ---------- Einstellungen ---------- */
const zahl = (n, st) => { const x = Number(n); return n == null || isNaN(x) ? '–' : x.toLocaleString('de-DE', { maximumFractionDigits: st == null ? 2 : st }); };
export const listenName = (l) => String(l || '–').replace(/^FEA_/, '').replace(/_/g, ' ');
export function frischeFilter(artikel, suche) {
  const s = String(suche || '').trim().toLowerCase();
  return liste(artikel).filter((a) => !a.abt_frische && (!s || (String(a.name || '') + ' ' + String(a.artnr || '') + ' ' + String(a.abteilung || '')).toLowerCase().includes(s)));
}

async function zeigeEinstellungen(H, ort, zeig, aktuell) {
  const { h, knopf, kopf, zurueck, ruf, hinweis, L } = H, ich = H.ich() || {}, verwaltung = ich.rolle === 'verwaltung';
  const markt = ort.markt || null, wo = L.ortText({ markt, bereich: null });
  if (ort.bereich || !L.darfSicht(ich.rechte, markt, null)) {
    zeig(kopf('Einstellungen', wo, zurueck()), h('section', { class: 'karte' }, h('p', { class: 'meldung meldung-fehler' }, 'Kein Zugriff auf diese Ansicht. Einstellungen gibt es nur mit dem Recht auf den ganzen Markt.'))); return;
  }
  const [fr, cd, farben] = await Promise.all([
    ruf('ls_frische', { p_markt: markt }),
    ruf('ls_dispo_cooldown', { p_markt: markt, p_liste: null, p_grenze: 300 }).catch((e) => ({ fehler: e })),
    verwaltung && !markt ? ruf('ls_farbzuordnung').catch((e) => ({ fehler: e })) : Promise.resolve(null)]);
  if (!aktuell()) return;
  const teile = [kopf('Einstellungen', wo, zurueck())];

  /* Bevorratung – Einstellungen */
  const e = (fr && fr.einstellungen) || {};
  const fS = h('input', { id: 'einst-schwelle', type: 'number', min: '0', step: '1', inputmode: 'decimal', value: String(e.schwelle == null ? 20 : e.schwelle), readonly: e.darf_aendern ? null : true });
  const fW = h('input', { id: 'einst-wochen', type: 'number', min: '1', max: '26', step: '1', inputmode: 'numeric', value: String(e.wochen == null ? 6 : e.wochen), readonly: e.darf_aendern ? null : true });
  const fF = h('input', { id: 'einst-frische', type: 'number', min: '1', max: '12', step: '1', inputmode: 'numeric', value: String(e.frische_wochen == null ? 1 : e.frische_wochen), readonly: e.darf_aendern ? null : true });
  const eMeld = h('p', { class: 'meldung', role: 'status', hidden: true });
  const eTaste = !e.darf_aendern ? null : knopf('Einstellungen speichern', async () => {
    const s = Number(fS.value), w = Number(fW.value), f = Number(fF.value);
    eMeld.hidden = false;
    if (fS.value === '' || fW.value === '' || fF.value === '' || !(s >= 0) || !(w >= 1) || !(f >= 1) || w > 26 || f > 12) { eMeld.className = 'meldung meldung-fehler'; eMeld.textContent = 'Bitte gültige Zahlen eingeben (Schwelle ab 0, Wochen 1 bis 26, Frische 1 bis 12).'; return; }
    eTaste.disabled = true;
    try {
      const neu = await ruf('ls_einstellungen_speichern', { p_schwelle: s, p_wochen: w, p_frische_wochen: f });
      eMeld.className = 'meldung meldung-gut'; eMeld.textContent = 'Gespeichert' + (neu && neu.geaendert ? ' (' + neu.geaendert + ' Uhr)' : '') + '. Die Bevorratung rechnet ab sofort mit diesen Werten – in meinMarkt beim nächsten Öffnen.';
    } catch (x) { eMeld.className = 'meldung meldung-fehler'; eMeld.textContent = x.message; } finally { eTaste.disabled = false; }
  }, 'knopf-gelb');
  teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Bevorratung – Einstellungen'),
    h('p', { class: 'leise' }, 'Diese Werte gelten für alle Märkte und für meinMarkt und Leitstand gleichermaßen.' + (e.darf_aendern ? '' : ' Ändern kann sie nur die Verwaltung.') + (e.geaendert ? ' Zuletzt geändert: ' + e.geaendert + ' Uhr.' : '')),
    h('div', { class: 'felder' }, h('label', { class: 'feld' }, h('span', {}, 'Schwelle (€ Ersparnis)'), fS), h('label', { class: 'feld' }, h('span', {}, 'Bevorratung Standard (Wochen)'), fW), h('label', { class: 'feld' }, h('span', {}, 'Bevorratung Frische (Wochen)'), fF)),
    h('p', { class: 'leise' }, 'Frische-Abteilungen werden nur für die Frische-Wochen bevorratet: SB-Wurst, Molkerei, Obst und Gemüse, Bedienung, Backwaren, Frischdienst.'),
    eTaste ? h('div', { class: 'reihe' }, eTaste) : null, eMeld));

  /* als Frische markieren */
  const frOrt = h('div', {}), suche = h('input', { id: 'einst-suche', type: 'search', placeholder: 'Artikel oder Nummer', autocomplete: 'off' });
  const setzen = async (artnr, an, taste) => {
    taste.disabled = true;
    try {
      await ruf('ls_frische_setzen', { p_markt: markt, p_artnr: artnr, p_frische: an });
      hinweis(an ? 'Als Frische markiert – gilt für alle Märkte.' : 'Markierung aufgehoben.');
      const neu = await ruf('ls_frische', { p_markt: markt });
      if (aktuell()) { fr.artikel = neu.artikel; fr.von_hand = neu.von_hand; frZeichnen(); }
    } catch (x) { hinweis(x.message); taste.disabled = false; }
  };
  const frZeichnen = () => {
    const treffer = frischeFilter(fr.artikel, suche.value), hand = liste(fr.von_hand), GRENZE = 60;
    frOrt.replaceChildren(
      h('h3', {}, 'Von Hand als Frische markiert (' + hand.length + ')'),
      hand.length ? h('ul', { class: 'upl-liste' }, hand.map((a) => { const t = knopf('Markierung aufheben', () => setzen(a.artnr, false, t)); return h('li', { class: 'upl-art' }, h('div', {}, h('strong', {}, a.name || 'Artikel ' + a.artnr), h('div', { class: 'leise' }, 'Art.-Nr. ' + a.artnr + (a.seit ? ' · seit ' + a.seit : ''))), t); }))
        : h('p', { class: 'leise' }, 'Kein Artikel ist von Hand markiert.'),
      h('h3', {}, 'Artikel der aktuellen Bevorratung' + (liste(fr.artikel)[0] ? ' (KW ' + fr.artikel[0].kw + ')' : '')),
      treffer.length ? h('ul', { class: 'upl-liste' }, treffer.slice(0, GRENZE).map((a) => {
        const t = knopf(a.von_hand ? 'Wieder Standard' : 'Als Frische markieren', () => setzen(a.artnr, !a.von_hand, t), a.von_hand ? '' : 'knopf-gelb');
        return h('li', { class: 'upl-art' }, h('div', {}, h('strong', {}, a.name || 'Artikel ' + a.artnr), h('div', { class: 'leise' }, 'Art.-Nr. ' + a.artnr + ' · ' + (a.abteilung || 'Abteilung unbekannt') + ' · bevorratet für ' + zahl(a.wochen, 0) + (Number(a.wochen) === 1 ? ' Woche' : ' Wochen') + (a.von_hand ? ' · von Hand Frische' : ''))), t);
      })) : h('p', { class: 'leise' }, liste(fr.artikel).length ? 'Kein Artikel passt zur Suche – Artikel aus Frische-Abteilungen stehen hier nicht, sie gelten ohnehin als Frische.' : 'In der aktuellen Bevorratung steht kein Artikel.'),
      treffer.length > GRENZE ? h('p', { class: 'leise' }, 'Es werden ' + GRENZE + ' von ' + treffer.length + ' Artikeln gezeigt – bitte die Suche eingrenzen.') : null);
  };
  suche.addEventListener('input', frZeichnen);
  frZeichnen();
  teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Als Frische markieren'),
    h('p', { class: 'leise' }, 'Ein markierter Artikel wird nur für die Frische-Wochen bevorratet statt für die Standard-Wochen. Die Markierung gilt wie in meinMarkt für alle Märkte.'),
    h('label', { class: 'feld' }, h('span', {}, 'Suchen'), suche), frOrt));

  /* Dispo – im Cooldown */
  if (cd && cd.fehler) teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Dispo – im Cooldown'), h('p', { class: 'meldung meldung-fehler' }, cd.fehler.message)));
  else {
    const zahlen = liste(cd && cd.zahlen), art = liste(cd && cd.artikel), mitMarkt = !markt;
    const sum = zahlen.reduce((s, x) => ({ offen: s.offen + Number(x.offen || 0), erledigt: s.erledigt + Number(x.erledigt || 0), cooldown: s.cooldown + Number(x.cooldown || 0) }), { offen: 0, erledigt: 0, cooldown: 0 });
    teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Dispo – im Cooldown'),
      h('p', { class: 'leise' }, 'Eine Position kommt in den Cooldown, wenn sie in einer der letzten ' + ((cd && cd.sperre) || 2) + ' Listen schon erledigt wurde und in der neuen Liste wieder steht. Sie zählt dann nicht als offen. Gesetzt wird das beim Hochladen der Dispo-Liste.'),
      h('p', {}, 'In den aktuellen Listen: ', h('strong', {}, zahl(sum.offen, 0) + ' offen'), ', ' + zahl(sum.erledigt, 0) + ' erledigt, ' + zahl(sum.cooldown, 0) + ' im Cooldown.'),
      zahlen.length ? h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Dispo-Listen – waagrecht rollbar' }, h('table', { class: 'tafel' },
        h('thead', {}, h('tr', {}, mitMarkt ? h('th', { scope: 'col' }, 'Markt') : null, h('th', { scope: 'col' }, 'Liste'), h('th', { scope: 'col' }, 'vom'), h('th', { scope: 'col', class: 'r' }, 'offen'), h('th', { scope: 'col', class: 'r' }, 'erledigt'), h('th', { scope: 'col', class: 'r' }, 'Cooldown'))),
        h('tbody', {}, zahlen.map((x) => h('tr', {}, mitMarkt ? h('td', {}, x.markt) : null, h('td', {}, listenName(x.liste)), h('td', {}, x.datum || '–'), h('td', { class: 'r' }, zahl(x.offen, 0)), h('td', { class: 'r' }, zahl(x.erledigt, 0)), h('td', { class: 'r' }, zahl(x.cooldown, 0))))))) : null,
      art.length ? h('ul', { class: 'upl-liste' }, art.map((a) => h('li', { class: 'upl-art' }, h('div', {}, h('strong', {}, a.name || 'Artikel ' + (a.artnr || '')),
        h('div', { class: 'leise' }, [mitMarkt ? a.markt : '', listenName(a.liste), a.artnr ? 'Art.-Nr. ' + a.artnr : '', a.warengruppe || '', a.anmerkung || ''].filter(Boolean).join(' · ')),
        h('div', { class: 'leise' }, a.erledigt_text ? 'zuletzt erledigt ' + a.erledigt_text + ' Uhr' + (a.erledigt_von ? ' · ' + a.erledigt_von : '') + (a.listen_her == null ? '' : Number(a.listen_her) === 0 ? ' · in dieser Liste' : ' · vor ' + a.listen_her + (Number(a.listen_her) === 1 ? ' Liste' : ' Listen')) : 'Erledigt-Vermerk nicht mehr vorhanden')))))
        : h('p', { class: 'leise' }, 'Keine Position im Cooldown.'),
      cd && Number(cd.gesamt) > art.length ? h('p', { class: 'leise' }, 'Es werden ' + art.length + ' von ' + zahl(cd.gesamt, 0) + ' Positionen gezeigt.') : null));
  }

  /* Farbzuordnung Backshop (Ansicht) */
  if (farben) {
    if (farben.fehler && farben.fehler.message) teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Backshop – Farbzuordnung'), h('p', { class: 'meldung meldung-fehler' }, farben.fehler.message)));
    else {
      let name = (f) => f;
      try { const bk = await import('./baeckerei.js'); if (typeof bk.backshopColorLabel === 'function') name = (f) => { const l = bk.backshopColorLabel(f); return (l && l.title ? String(l.title).replace(/^[^\wÄÖÜäöü]+/, '').trim() : '') || f; }; } catch (x) { /* ohne Namen der Farbgruppen */ }
      if (!aktuell()) return;
      teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Backshop – Farbzuordnung'),
        h('p', { class: 'leise' }, 'Welche Artikelnummer zu welchem Backprogramm (Farbe) gehört. Die Zuordnung wird beim Einlesen des Ordersatz-PDF neu geschrieben (Seite Uploads) und steuert die Sortierung der Backempfehlung.'),
        farben.fehler ? h('p', { class: 'meldung meldung-fehler' }, String(farben.fehler)) : null,
        h('p', {}, zahl(farben.anzahl, 0) + ' Artikelnummern' + (farben.geaendert ? ' · zuletzt geschrieben ' + farben.geaendert + ' Uhr' : '') + (farben.ordersatz_vom ? ' · Ordersatz vom ' + farben.ordersatz_vom : '')),
        h('ul', { class: 'upl-farben' }, liste(farben.gruppen).map((g) => h('li', {}, h('span', { class: 'marke' }, name(g.farbe)), ' ' + zahl(g.anzahl, 0)))),
        h('details', { class: 'upl-mehr' }, h('summary', {}, 'Alle Artikelnummern zeigen'),
          h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': 'Farbzuordnung – waagrecht rollbar' }, h('table', { class: 'tafel' },
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Backprogramm'), h('th', { scope: 'col' }, 'Art.-Nr.'), h('th', { scope: 'col' }, 'Artikel'))),
            h('tbody', {}, liste(farben.artikel).map((a) => h('tr', {}, h('td', {}, name(a.farbe)), h('td', {}, a.artnr), h('td', {}, (a.name || '–') + (a.bestellartikel ? '' : ' (Verkaufsnummer)'))))))))));
    }
  }
  zeig(teile);
}

export async function zeige(H, seite, ort, zeig, aktuell) {
  if (seite === 'upl') return zeigeUploads(H, ort, zeig, aktuell);
  return zeigeEinstellungen(H, ort, zeig, aktuell);
}
