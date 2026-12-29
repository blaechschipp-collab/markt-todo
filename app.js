/* Leitstand – Oberfläche. Statische Seite ohne Build-Schritt.
   Aufbau: Sitzung/Anmeldung · Gerüst (Leiste, Ebenenleiste) · Dashboard · Seiten (ls_seite) · Aktuelles (aktuelles.js) · Verwaltung.
   Es wird nie HTML aus Daten zusammengesetzt (kein innerHTML) – alle Texte gehen über textContent. */
import * as L from './logik.js';
import * as A from './aktuelles.js';
import * as W from './werbung.js';
import * as AUF from './aufgaben.js';
import * as E from './erledigt.js';
import * as PF from './pflege.js';
import * as HN from './hausnetz_seite.js';
import * as U from './uploads.js';
import * as ZL from './zahlen.js';
import { SUPABASE_URL, SUPABASE_KEY, SUPABASE_ANON_JWT, FUNKTION_BENUTZER, FUNKTION_EINLADUNG, BAECKEREI_SEITE } from './config.js';

const SUPABASE_MODUL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const SCHLUESSEL = 'ls-sitzung';          /* Speicherschlüssel der Sitzung */
const MERK = 'ls_merken', NAME = 'ls_name', PW_OFFEN = 'ls_pw_offen', MERKFRAGE = 'ls_merkfrage';
const CACHE_MS = 5 * 60 * 1000;
const LOGO_ALT = 'EDEKA Paul – Regional. Frisch. Freundlich.';

const wurzel = document.getElementById('app');
let sb = null;
const z = { ich: null, rechte: [], struktur: {}, einstiege: [], ort: { markt: null, bereich: null }, seite: 'dash', zeit: '',
  dash: new Map(), lauf: 0, selbst: false, menue: false, adm: null, teile: null };

/* ---------- kleine Helfer ---------- */
function h(tag, eig, ...kinder) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(eig || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'stil') { for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b); }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of kinder.flat(Infinity)) { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return el;
}
const setze = (el, ...kinder) => { el.replaceChildren(...kinder.flat(Infinity).filter((c) => c != null && c !== false)); return el; };
const knopf = (text, klick, klasse, eig) => h('button', { type: 'button', class: 'knopf ' + (klasse || ''), onclick: klick, ...(eig || {}) }, text);
const ladeAnzeige = (text) => h('div', { class: 'laden', role: 'status' }, h('span', { class: 'kreisel', 'aria-hidden': 'true' }), text || 'Wird geladen …');
const ton = (t) => (t === 'r' || t === 'g' || t === 'y') ? 'ton-' + t : 'ton-m';
const lager = (dauerhaft) => { try { return dauerhaft ? window.localStorage : window.sessionStorage; } catch (e) { return null; } };
const lies = (dauerhaft, k) => { try { const s = lager(dauerhaft); return s ? s.getItem(k) : null; } catch (e) { return null; } };
const schreib = (dauerhaft, k, v) => { try { const s = lager(dauerhaft); if (s) { if (v == null) s.removeItem(k); else s.setItem(k, v); } } catch (e) { /* Speicher gesperrt */ } };

function hinweis(text) {
  const kasten = document.getElementById('hinweise'), el = h('div', { class: 'hinweis' }, text);
  kasten.append(el); setTimeout(() => el.remove(), 5000);
}

/* ---------- "Merken": Sitzung nur dauerhaft, wenn es der Benutzer darf und will ---------- */
const dauerhaft = () => lies(true, MERK) === '1';
const sitzungsLager = {
  getItem: (k) => lies(dauerhaft(), k),
  setItem: (k, v) => { const d = dauerhaft(); schreib(d, k, v); schreib(!d, k, null); },
  removeItem: (k) => { schreib(true, k, null); schreib(false, k, null); }
};
function umziehen(nachDauerhaft) {
  for (const k of [SCHLUESSEL, SCHLUESSEL + '-code-verifier', SCHLUESSEL + '-user']) {
    const v = lies(!nachDauerhaft, k);
    if (v != null) { schreib(nachDauerhaft, k, v); schreib(!nachDauerhaft, k, null); }
  }
}
function merkenAn(benutzername) { schreib(true, MERK, '1'); schreib(true, NAME, benutzername || ''); umziehen(true); }
function merkenAus() { umziehen(false); schreib(true, MERK, null); schreib(true, NAME, null); }

/* ---------- Datenbank ---------- */
async function ruf(name, args) {
  let antwort;
  try { antwort = await sb.rpc(name, args || {}); } catch (e) { throw Object.assign(new Error(L.fehlerText(e)), { art: L.fehlerArt(e) || 'netz' }); }
  if (antwort.error) {
    const f = { ...antwort.error, status: antwort.status }, art = L.fehlerArt(f);
    if (art === 'sitzung') sitzungWeg();
    throw Object.assign(new Error(L.fehlerText(f)), { art });
  }
  return antwort.data;
}
async function funktion(inhalt, name, kopfzeilen) {
  let antwort;
  try { antwort = await sb.functions.invoke(name || FUNKTION_BENUTZER, { body: inhalt, ...(kopfzeilen ? { headers: kopfzeilen } : {}) }); } catch (e) { throw Object.assign(new Error(L.fehlerText(e)), { art: 'netz' }); }
  if (antwort.error) {
    const ctx = antwort.error.context; let status = 0, text = '';
    if (ctx && typeof ctx.status === 'number') {
      status = ctx.status;
      try { const j = await ctx.clone().json(); text = String(j.fehler || j.meldung || j.error || j.message || ''); } catch (e) { /* keine JSON-Antwort */ }
    }
    const art = L.fehlerArt({ status, message: status ? '' : antwort.error.message });
    if (status === 401) sitzungWeg();
    throw Object.assign(new Error(status === 404 ? 'Noch nicht angebunden – die Benutzerfunktion folgt.' : (status >= 400 && status < 500 && status !== 401 && text) ? text : L.fehlerText({ status, message: antwort.error.message })), { art, status });
  }
  const d = antwort.data;
  if (d && typeof d === 'object' && d.fehler) throw Object.assign(new Error(String(d.fehler)), { art: 'fehler' });
  return d;
}
function sitzungWeg() {
  if (!z.ich) return;
  setTimeout(() => abmelden('Die Sitzung ist abgelaufen – bitte neu anmelden.'), 0);
}

/* ---------- Start ---------- */
async function start() {
  if (L.istBackshop(location.hash, location.search)) { location.replace(BAECKEREI_SEITE); return; }   /* alte Lesezeichen der Bäckerei-Tablets */
  const ziel = L.hashLesen(location.hash);
  zeigeTor(ladeAnzeige('Leitstand wird geladen …'));
  try {
    const modul = await import(SUPABASE_MODUL);
    sb = modul.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: sitzungsLager, storageKey: SCHLUESSEL, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  } catch (e) {
    zeigeTor(h('p', { class: 'meldung meldung-fehler', role: 'alert' }, 'Keine Verbindung zum Server – bitte Netz prüfen und die Seite neu laden.'), knopf('Neu laden', () => location.reload(), 'knopf-gelb'));
    return;
  }
  sb.auth.onAuthStateChange((ereignis) => {
    if (ereignis === 'SIGNED_OUT' && z.ich && !z.selbst) setTimeout(() => zurAnmeldung('Die Sitzung ist abgelaufen – bitte neu anmelden.'), 0);
  });
  window.addEventListener('hashchange', beiHash);
  if (ziel.art === 'code' || ziel.art === 'einladung' || ziel.art === 'neu') { await linkEinloesen(ziel); return; }
  let sitzung = null;
  try { sitzung = (await sb.auth.getSession()).data.session; } catch (e) { sitzung = null; }
  if (!sitzung) { zurAnmeldung(''); return; }
  if (lies(false, PW_OFFEN)) { passwortSeite(lies(false, PW_OFFEN)); return; }
  await rein();
}

/* ---------- Startseite ohne Anmeldung ---------- */
function zeigeTor(...inhalt) {
  z.ich = null; z.teile = null; document.title = 'Leitstand – EDEKA Paul';
  setze(wurzel, h('main', { class: 'tor' },
    h('div', { class: 'tor-karte' }, h('img', { class: 'tor-logo', src: 'logo_weiss.png', alt: LOGO_ALT }), inhalt),
    h('div', { class: 'tor-trenner', 'aria-hidden': 'true' }, 'oder'),
    h('div', { class: 'tor-karte tor-baeckerei' },
      h('a', { class: 'knopf knopf-gross knopf-gelb', href: BAECKEREI_SEITE }, 'Bäckerei – Backempfehlung'),
      h('p', { class: 'leise' }, 'Ohne Anmeldung'))));
}

function zurAnmeldung(meldung, art) {
  const gemerkt = dauerhaft(), name = gemerkt ? (lies(true, NAME) || '') : '';
  const fehler = h('p', { class: 'meldung ' + (art === 'gut' ? 'meldung-gut' : 'meldung-fehler'), role: 'alert', hidden: !meldung }, meldung || '');
  const fName = h('input', { id: 'f-name', name: 'username', type: 'text', required: true, autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false',
    autocomplete: gemerkt ? 'username' : 'off', value: name });
  const fPw = h('input', { id: 'f-pw', name: 'password', type: 'password', required: true, autocomplete: gemerkt ? 'current-password' : 'off' });
  const fBleiben = h('input', { id: 'f-bleiben', type: 'checkbox', checked: gemerkt });
  const senden = h('button', { type: 'submit', class: 'knopf knopf-gelb knopf-gross' }, 'Anmelden');
  const formular = h('form', { novalidate: true, class: 'tor-form', autocomplete: gemerkt ? 'on' : 'off', onsubmit: async (e) => {
    e.preventDefault(); fehler.hidden = true;
    const benutzername = L.benutzernameRein(fName.value), pw = fPw.value;
    if (!benutzername || !pw) { fehler.className = 'meldung meldung-fehler'; fehler.textContent = 'Bitte Benutzername und Passwort eingeben.'; fehler.hidden = false; return; }
    senden.disabled = true; senden.textContent = 'Anmeldung läuft …';
    let f = null;
    if (!L.benutzernameGueltig(benutzername)) f = { message: 'invalid' };
    else {
      if (!(gemerkt && fBleiben.checked)) merkenAus();       /* Sitzung zunächst nur für dieses Browserfenster */
      try { const a = await sb.auth.signInWithPassword({ email: L.anmeldeAdresse(benutzername), password: pw }); f = a.error; } catch (x) { f = x; }
    }
    if (f) {
      senden.disabled = false; senden.textContent = 'Anmelden'; fPw.value = '';
      fehler.className = 'meldung meldung-fehler'; fehler.textContent = L.anmeldeFehlerText(f); fehler.hidden = false; fPw.focus(); return;
    }
    schreib(false, PW_OFFEN, null);
    await rein();
  } },
    h('div', { class: 'feld' }, h('label', { for: 'f-name' }, 'Benutzername'), fName),
    h('div', { class: 'feld' }, h('label', { for: 'f-pw' }, 'Passwort'), fPw),
    gemerkt ? h('label', { class: 'haken' }, fBleiben, 'Auf diesem Gerät angemeldet bleiben') : null,
    fehler, senden,
    h('button', { type: 'button', class: 'knopf-text', onclick: () => vergessenSeite(L.benutzernameRein(fName.value)) }, 'Passwort vergessen'));
  zeigeTor(h('h1', {}, 'Leitstand'), formular);
  (name ? fPw : fName).focus();
}

function vergessenSeite(vorgabe) {
  const meldung = h('p', { class: 'meldung meldung-gut', role: 'status', hidden: true });
  const fName = h('input', { id: 'v-name', type: 'text', required: true, autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', value: vorgabe || '' });
  const senden = h('button', { type: 'submit', class: 'knopf knopf-gelb knopf-gross' }, 'Neuen Link anfordern');
  const formular = h('form', { novalidate: true, class: 'tor-form', onsubmit: async (e) => {
    e.preventDefault();
    const benutzername = L.benutzernameRein(fName.value);
    if (!benutzername) { fName.focus(); return; }
    senden.disabled = true; meldung.hidden = true;
    let text = 'Die Verwaltung erhält Ihre Anfrage und schickt Ihnen einen neuen Link.', klasse = 'meldung meldung-gut';
    try { if (L.benutzernameGueltig(benutzername)) await ruf('ls_passwort_anfrage', { p_benutzername: benutzername }); }
    catch (x) {
      /* Nur Netz und "noch nicht gebaut" melden – beides verrät nichts über den Benutzer. Alles andere: immer dieselbe Meldung. */
      if (x.art === 'netz') { text = x.message; klasse = 'meldung meldung-fehler'; }
      else if (x.art === 'fehlt') { text = 'Noch nicht angebunden – bitte die Verwaltung direkt ansprechen.'; klasse = 'meldung meldung-fehler'; }
    }
    meldung.className = klasse; meldung.textContent = text; meldung.hidden = false; senden.disabled = false;
  } },
    h('div', { class: 'feld' }, h('label', { for: 'v-name' }, 'Benutzername'), fName), meldung, senden,
    h('button', { type: 'button', class: 'knopf-text', onclick: () => zurAnmeldung('') }, 'Zurück zur Anmeldung'));
  zeigeTor(h('h1', {}, 'Passwort vergessen'), h('p', { class: 'leise' }, 'Benutzername eingeben. Die Verwaltung schickt Ihnen dann einen Link, mit dem Sie selbst ein neues Passwort vergeben.'), formular);
  fName.focus();
}

/* ---------- Einladung und Zurücksetzen ---------- */
async function linkEinloesen(ziel) {
  zeigeTor(ladeAnzeige('Link wird geprüft …'));
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* Adresse bleibt stehen */ }
  merkenAus();                                             /* neue Sitzung zunächst nur für dieses Browserfenster */
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* es gab keine Sitzung */ }
  let f = null, token = ziel.token, typ = ziel.art === 'neu' ? 'recovery' : 'invite';
  if (ziel.art === 'code') {
    /* Einladungscode (sieben Tage): erst der Server tauscht ihn gegen den kurzen Schlüssel, der hier sofort eingelöst wird */
    try {
      const d = await funktion({ aktion: 'einloesen', code: ziel.token }, FUNKTION_EINLADUNG, { Authorization: 'Bearer ' + SUPABASE_ANON_JWT });
      if (!d || !d.link_hash) throw Object.assign(new Error(), { status: 500 });
      token = d.link_hash; typ = d.art === 'neu' ? 'recovery' : 'invite';
    } catch (x) { codeFehler(ziel, x); return; }
  }
  try { const a = await sb.auth.verifyOtp({ token_hash: token, type: typ }); f = a.error; if (!f && !a.data.session) f = { message: 'keine Sitzung' }; } catch (x) { f = x; }
  if (f && ziel.art === 'code') { codeFehler(ziel, { status: 500 }); return; }
  if (f) {
    const netz = L.fehlerArt(f) === 'netz';
    zeigeTor(h('h1', {}, 'Link nicht gültig'),
      h('p', { class: 'meldung meldung-fehler', role: 'alert' }, netz ? L.fehlerText(f) : 'Link abgelaufen – bitte bei der Verwaltung einen neuen anfordern.'),
      h('p', { class: 'leise' }, 'Jeder Link gilt nur einmal und nur für kurze Zeit.'),
      knopf('Zur Anmeldung', () => zurAnmeldung('')));
    return;
  }
  schreib(false, PW_OFFEN, ziel.art);
  passwortSeite(ziel.art);
}

/* Einladungscode nicht angenommen (Antwort 400) oder Störung (Netz, Server): bei einer Störung bleibt der Code gültig und wird erneut versucht */
function codeFehler(ziel, x) {
  const abgelehnt = x && x.status === 400;
  zeigeTor(h('h1', {}, abgelehnt ? 'Link nicht gültig' : 'Das hat nicht geklappt'),
    h('p', { class: 'meldung meldung-fehler', role: 'alert' }, abgelehnt ? 'Der Link ist nicht gültig oder abgelaufen. Bitte bei der Verwaltung einen neuen anfordern.'
      : 'Der Link konnte gerade nicht geprüft werden. Bitte Netz prüfen und erneut versuchen.'),
    abgelehnt ? h('p', { class: 'leise' }, 'Haben Sie Ihr Passwort schon vergeben? Dann melden Sie sich einfach an.') : knopf('Erneut versuchen', () => linkEinloesen(ziel), 'knopf-gelb'),
    knopf('Zur Anmeldung', () => zurAnmeldung('')));
}

async function passwortSeite(art) {
  zeigeTor(ladeAnzeige());
  let ich = null;
  try { ich = await ruf('ls_ich'); } catch (e) { ich = null; }
  let benutzername = ich && ich.benutzername;
  if (!benutzername) { try { const s = (await sb.auth.getSession()).data.session; benutzername = s ? String(s.user.email || '').split('@')[0] : ''; } catch (e) { benutzername = ''; } }
  const darfMerken = !!(ich && ich.merken_erlaubt);
  const fehler = h('p', { class: 'meldung meldung-fehler', role: 'alert', hidden: true });
  const fName = h('input', { id: 'p-name', type: 'text', readonly: true, autocomplete: darfMerken ? 'username' : 'off', value: benutzername || '' });
  const f1 = h('input', { id: 'p-1', type: 'password', required: true, autocomplete: darfMerken ? 'new-password' : 'off', 'aria-describedby': 'p-regeln' });
  const f2 = h('input', { id: 'p-2', type: 'password', required: true, autocomplete: darfMerken ? 'new-password' : 'off', 'aria-describedby': 'p-gleich' });
  const regeln = h('ul', { class: 'richtlinie', id: 'p-regeln', 'aria-live': 'polite' });
  const gleich = h('p', { class: 'leise', id: 'p-gleich', 'aria-live': 'polite' });
  const senden = h('button', { type: 'submit', class: 'knopf knopf-gelb knopf-gross', disabled: true }, 'Passwort speichern');
  const pruefe = () => {
    const p = L.passwortPruefen(f1.value), passt = f1.value.length > 0 && f1.value === f2.value;
    setze(regeln, p.punkte.map((x) => h('li', { class: x.ok ? 'ok' : '' }, h('span', { class: 'zeichen', 'aria-hidden': 'true' }, x.ok ? '✓' : '○'), x.text, h('span', { class: 'nur-vorlesen' }, x.ok ? ' – erfüllt' : ' – fehlt noch'))));
    gleich.textContent = !f2.value ? '' : passt ? '✓ Beide Eingaben stimmen überein.' : 'Die beiden Eingaben stimmen noch nicht überein.';
    gleich.className = passt ? 'ton-g' : 'leise';
    senden.disabled = !(p.ok && passt);
    return p.ok && passt;
  };
  f1.addEventListener('input', pruefe); f2.addEventListener('input', pruefe);
  const formular = h('form', { novalidate: true, class: 'tor-form', autocomplete: darfMerken ? 'on' : 'off', onsubmit: async (e) => {
    e.preventDefault(); if (!pruefe()) return;
    senden.disabled = true; senden.textContent = 'Wird gespeichert …'; fehler.hidden = true;
    try { await funktion({ aktion: 'passwort', passwort: f1.value }); }
    catch (x) { fehler.textContent = x.message; fehler.hidden = false; senden.disabled = false; senden.textContent = 'Passwort speichern'; return; }
    f1.value = ''; f2.value = ''; schreib(false, PW_OFFEN, null);
    hinweis('Passwort gespeichert.');
    await rein();
  } },
    h('div', { class: 'feld' }, h('label', { for: 'p-name' }, 'Benutzername'), fName),
    h('div', { class: 'feld' }, h('label', { for: 'p-1' }, 'Neues Passwort'), f1), regeln,
    h('div', { class: 'feld' }, h('label', { for: 'p-2' }, 'Passwort wiederholen'), f2), gleich, fehler, senden,
    h('button', { type: 'button', class: 'knopf-text', onclick: () => abmelden('') }, 'Abbrechen'));
  zeigeTor(h('h1', {}, 'Passwort vergeben'),
    h('p', { class: 'leise' }, art === 'neu' ? 'Bitte ein neues Passwort vergeben.' : 'Willkommen. Bitte vergeben Sie Ihr eigenes Passwort.'), formular);
  pruefe(); f1.focus();
}

/* ---------- Nach der Anmeldung ---------- */
async function rein() {
  zeigeTor(ladeAnzeige('Zugang wird geprüft …'));
  let ich;
  try { ich = await ruf('ls_ich'); }
  catch (e) {
    if (e.art === 'sitzung') { await abmelden('Die Sitzung ist abgelaufen – bitte neu anmelden.'); return; }
    zeigeTor(h('p', { class: 'meldung meldung-fehler', role: 'alert' }, e.message), h('div', { class: 'reihe' }, knopf('Erneut versuchen', rein, 'knopf-gelb'), knopf('Abmelden', () => abmelden(''))));
    return;
  }
  if (!ich || !ich.id) { await abmelden('Für diesen Zugang ist nichts freigeschaltet. Bitte an die Verwaltung wenden.'); return; }
  if (ich.merken_erlaubt) { if (dauerhaft()) schreib(true, NAME, ich.benutzername || ''); } else merkenAus();
  z.ich = ich; z.rechte = L.rechteRein(ich.rechte); z.struktur = L.strukturRein(ich.struktur);
  z.einstiege = L.einstiege(z.rechte, z.struktur); z.dash.clear(); z.adm = null; z.selbst = false; z.menue = false;
  if (!z.einstiege.length) {
    const wer = ich.name || ich.benutzername;
    zeigeTor(h('h1', {}, 'Noch nichts freigeschaltet'), h('p', {}, 'Angemeldet: ' + wer), h('p', { class: 'leise' }, 'Für diesen Zugang ist noch kein Markt und kein Bereich freigeschaltet. Bitte an die Verwaltung wenden.'), knopf('Abmelden', () => abmelden('')));
    return;
  }
  baueGeruest();
  beiHash();
}

/* ---------- Automatische Abmeldung nach 10 Minuten ohne Eingabe ---------- */
const RUHE_MS = 10 * 60 * 1000, RUHE = 'ls_ruhe';
let ruheBis = 0, ruheTakt = null, ruheGeschrieben = 0;
function ruheNeu() {
  if (!z.ich) return;
  ruheBis = Date.now() + RUHE_MS;
  if (ruheBis - ruheGeschrieben > 5000) { ruheGeschrieben = ruheBis; try { localStorage.setItem(RUHE, String(ruheBis)); } catch (e) { /* ohne Speicher */ } }
}
function ruheZeigen() {
  if (!z.ich) { ruheStopp(); return; }
  try { const fremd = Number(localStorage.getItem(RUHE)) || 0; if (fremd > ruheBis) ruheBis = fremd; } catch (e) { /* ohne Speicher */ }
  const rest = Math.max(0, Math.ceil((ruheBis - Date.now()) / 1000));
  if (rest <= 0) { ruheStopp(); abmelden('Automatisch abgemeldet nach 10 Minuten ohne Eingabe.'); return; }
  const el = document.getElementById('ruhe-uhr');
  if (el) { el.textContent = 'Automatische Abmeldung in ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0'); el.classList.toggle('ruhe-knapp', rest <= 60); }
}
function ruheStart() {
  if (ruheTakt) return;
  ruheGeschrieben = 0; ruheNeu();
  for (const art of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(art, ruheNeu, { passive: true, capture: true });
  ruheTakt = setInterval(ruheZeigen, 1000); ruheZeigen();
}
function ruheStopp() {
  if (ruheTakt) clearInterval(ruheTakt);
  ruheTakt = null;
  for (const art of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.removeEventListener(art, ruheNeu, { capture: true });
}

async function abmelden(meldung) {
  ruheStopp();
  z.selbst = true; z.ich = null; z.dash.clear(); z.adm = null;
  schreib(false, PW_OFFEN, null); schreib(false, MERKFRAGE, null);
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* Sitzung war schon weg */ }
  sitzungsLager.removeItem(SCHLUESSEL);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* Adresse bleibt */ }
  zurAnmeldung(meldung || '', meldung ? '' : 'gut');
  if (!meldung) hinweis('Abgemeldet.');
}

/* ---------- Ort und Seite ---------- */
function ortBekannt(ort) {
  if (!ort.markt) return !ort.bereich || L.istUeber(ort.bereich);      /* "Alle Märkte · Hausmeister" */
  const inStruktur = Object.prototype.hasOwnProperty.call(z.struktur, ort.markt), inRechten = z.rechte.some((r) => r.markt === ort.markt);
  if (!inStruktur && !inRechten) return false;
  return !ort.bereich || L.istUeber(ort.bereich) || (z.struktur[ort.markt] || []).includes(ort.bereich) || z.rechte.some((r) => r.bereich === ort.bereich);
}
function beiHash() {
  const ziel = L.hashLesen(location.hash);
  if (ziel.art !== 'ort') { location.reload(); return; }
  if (!z.ich || !z.teile) return;
  let ort = { markt: ziel.markt, bereich: ziel.markt || L.istUeber(ziel.bereich) ? ziel.bereich : null };
  if (!ziel.da || !ortBekannt(ort) || !L.darfSicht(z.rechte, ort.markt, ort.bereich)) ort = z.einstiege[0];
  z.ort = { markt: ort.markt || null, bereich: ort.bereich || null };
  z.seite = L.seiteGueltig(ziel.seite, z.ort, z.struktur, z.ich.benutzer_admin ? 'verwaltung' : 'ohne', z.ich) ? ziel.seite : L.startSeite(z.ort);
  zeichne();
}
function geh(ort, seite) {
  const zielOrt = ort || z.ort;
  if (!L.darfSicht(z.rechte, zielOrt.markt, zielOrt.bereich)) return;
  const s = L.seiteGueltig(seite || z.seite, zielOrt, z.struktur, z.ich.benutzer_admin ? 'verwaltung' : 'ohne', z.ich) ? (seite || z.seite) : L.startSeite(zielOrt);
  const neu = L.hashBauen(zielOrt, s);
  z.menue = false;
  if (location.hash === neu) beiHash(); else location.hash = neu;
}

/* ---------- Gerüst: Leiste links, Ebenenleiste oben ---------- */
function baueGeruest() {
  const leiste = h('nav', { class: 'leiste', id: 'leiste', 'aria-label': 'Seiten' });
  const schleier = h('button', { type: 'button', class: 'schleier', 'aria-label': 'Menü schließen', onclick: () => { z.menue = false; zeichneLeiste(); } });
  const menueKnopf = h('button', { type: 'button', class: 'knopf', 'aria-controls': 'leiste', 'aria-expanded': 'false', onclick: () => { z.menue = !z.menue; zeichneLeiste(); if (z.menue) { const erster = leiste.querySelector('button'); if (erster) erster.focus(); } } }, '☰ Menü');
  const mobilOrt = h('div', { class: 'mobilkopf-ort' });
  const band = h('div', {});
  const ebenen = h('nav', { class: 'ebenen', 'aria-label': 'Ebene' });
  const inhalt = h('main', { class: 'inhalt', id: 'inhalt' });
  z.teile = { leiste, schleier, menueKnopf, mobilOrt, band, ebenen, inhalt };
  setze(wurzel, h('div', { class: 'geruest' },
    h('header', { class: 'mobilkopf' }, menueKnopf, h('img', { src: 'logo_weiss.png', alt: LOGO_ALT }), mobilOrt),
    schleier, leiste,
    h('div', { class: 'haupt' }, band, ebenen, inhalt)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && z.menue) { z.menue = false; zeichneLeiste(); menueKnopf.focus(); } });
}

function zeichne() {
  try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
  zeichneLeiste(); zeichneBand(); zeichneEbenen(); zeichneInhalt();
}

function zeichneLeiste() {
  const t = z.teile, liste = L.seitenListe(z.ort, z.struktur, z.ich.benutzer_admin ? 'verwaltung' : 'ohne', z.ich), d = z.dash.get(dashKey(z.ort)), zaehler = (d && d.daten && d.daten.zaehler) || {};
  t.leiste.classList.toggle('offen', z.menue); t.schleier.classList.toggle('offen', z.menue);
  t.menueKnopf.setAttribute('aria-expanded', String(z.menue));
  t.mobilOrt.textContent = L.ortText(z.ort);
  const punkte = [];
  for (const n of liste) {
    if (n.kopf) punkte.push(h('div', { class: 'leiste-kopf' }, n.kopf));
    const zahl = Number(zaehler[n.id]) || 0;
    punkte.push(h('button', { type: 'button', class: 'leiste-punkt', 'aria-current': z.seite === n.id ? 'page' : null, onclick: () => geh(z.ort, n.id) },
      h('span', {}, n.name),
      zahl ? h('span', { class: 'zaehler' + (n.id === 'neg' ? ' zaehler-rot' : '') }, zahl.toLocaleString('de-DE'), h('span', { class: 'nur-vorlesen' }, ' offen')) : null));
  }
  setze(t.leiste,
    h('div', { class: 'leiste-logo' }, h('img', { src: 'logo_weiss.png', alt: LOGO_ALT })),
    h('div', { class: 'leiste-wer' }, 'Angemeldet: ' + (z.ich.name || z.ich.benutzername)),
    punkte,
    h('div', { class: 'leiste-fuss' },
      h('div', { id: 'ruhe-uhr', class: 'ruhe-uhr', 'aria-live': 'off' }),
      knopf('Abmelden', () => abmelden(''))));
  ruheStart(); ruheZeigen();
}

/* Frage "angemeldet bleiben" – nur wenn es die Verwaltung für diesen Benutzer erlaubt hat */
function zeichneBand() {
  const t = z.teile;
  if (!z.ich.merken_erlaubt || dauerhaft() || lies(false, MERKFRAGE) === 'nein') { setze(t.band); t.band.className = ''; return; }
  t.band.className = 'band';
  setze(t.band, h('p', {}, 'Auf diesem Gerät angemeldet bleiben? Nur auf dem eigenen Gerät einschalten.'),
    knopf('Ja, angemeldet bleiben', () => { merkenAn(z.ich.benutzername); zeichneBand(); hinweis('Dieses Gerät merkt sich die Anmeldung.'); }, 'knopf-gelb'),
    knopf('Nein', () => { schreib(false, MERKFRAGE, 'nein'); zeichneBand(); }));
}

function zeichneEbenen() {
  const t = z.teile, kr = L.kruemel(z.rechte, z.ort), kinder = L.kinderVon(z.rechte, z.struktur, z.ort), zeile1 = [];
  kr.forEach((k, i) => {
    if (i) zeile1.push(h('span', { class: 'pfeil', 'aria-hidden': 'true' }, '›'));
    zeile1.push(h('button', { type: 'button', class: 'kruemel', 'aria-current': k.aktiv ? 'page' : null, 'aria-disabled': k.erlaubt ? null : 'true',
      onclick: () => { if (k.erlaubt && !k.aktiv) geh({ markt: k.markt, bereich: k.bereich }); } }, k.erlaubt ? k.name : k.name + ' – kein Zugriff'));
  });
  if (kinder.length) {
    zeile1.push(h('span', { class: 'ebenen-wort' }, 'weiter zu'));
    for (const k of kinder) zeile1.push(h('button', { type: 'button', class: 'weiter', onclick: () => geh({ markt: k.markt, bereich: k.bereich }) }, k.name + ' ›'));
  }
  const dorfladen = L.ebeneVon(z.ort) === 'markt' && !(z.struktur[z.ort.markt] || []).length;
  zeile1.push(h('span', { class: 'ebenen-hinweis' }, dorfladen ? 'Dorfladen: keine Bereiche' : ''));
  const zeilen = [h('div', { class: 'ebenen-zeile' }, zeile1)];
  if (z.einstiege.length > 1) {
    zeilen.push(h('div', { class: 'ebenen-zeile' }, h('span', { class: 'ebenen-wort' }, 'Ihre Bereiche'),
      z.einstiege.map((e) => h('button', { type: 'button', class: 'weiter', 'aria-pressed': String(L.ortGleich(e, z.ort)), onclick: () => geh(e) }, L.ortText(e)))));
  }
  setze(t.ebenen, zeilen);
}

function kopf(titel, unter, ...rechts) {
  const h1 = h('h1', { tabindex: '-1' }, titel);
  document.title = titel + ' – Leitstand';
  return h('header', { class: 'kopf' }, h('div', { class: 'kopf-text' }, h1, h('div', { class: 'leise' }, unter || '')), rechts);
}
const unterZeile = (d) => [d.unter, d.stand && !String(d.unter || '').includes(String(d.stand)) ? 'Stand ' + d.stand : ''].filter(Boolean).join(' · ');
const zurueck = () => L.startSeite(z.ort) === 'dash' ? knopf('‹ Dashboard', () => geh(z.ort, 'dash')) : null;      /* der Hausmeister hat kein Dashboard */
const neuLaden = () => knopf('Aktualisieren', () => { z.dash.clear(); zeichne(); });

function fehlerKarte(e, titel) {
  const fehlt = e.art === 'fehlt';
  return h('section', { class: 'karte' }, h('h2', {}, fehlt ? 'Noch nicht angebunden' : (titel || 'Das hat nicht geklappt')),
    h('p', { class: fehlt ? 'leise' : 'meldung meldung-fehler', role: fehlt ? null : 'alert' }, fehlt ? 'Diese Daten werden gerade angebunden und erscheinen hier, sobald sie bereitstehen.' : e.message),
    fehlt ? null : h('div', {}, knopf('Erneut versuchen', zeichneInhalt)));
}

async function zeichneInhalt() {
  const lauf = ++z.lauf, t = z.teile, ort = { ...z.ort }, seite = z.seite;
  const name = (L.seitenListe(ort, z.struktur, z.ich.benutzer_admin ? 'verwaltung' : 'ohne', z.ich).find((n) => n.id === seite) || {}).name || 'Leitstand';
  const aktuell = () => lauf === z.lauf && !!z.ich;
  const zeig = (...k) => { if (aktuell()) setze(t.inhalt, k); return aktuell(); };
  /* Nach einem Seitenwechsel steht der Fokus im Leeren (die Leiste wurde neu gezeichnet) – dann auf die Überschrift setzen */
  const fokus = () => { const h1 = t.inhalt.querySelector('h1'), a = document.activeElement; if (h1 && (!a || a === document.body || !a.isConnected)) h1.focus({ preventScroll: true }); };
  zeig(kopf(seite === 'dash' ? L.ortText(ort) : name, L.ortText(ort)), ladeAnzeige());
  /* Zähler der Leiste kommen aus dem Dashboard – auch wenn eine andere Seite offen ist */
  const dashLaden = holeDash(ort).then((d) => { if (aktuell()) zeichneLeiste(); return d; });
  try {
    if (seite === 'dash') {
      const [d, kal] = await Promise.all([dashLaden, holeKalender(ort).catch((e) => ({ fehler: e }))]);
      zeig(zeigeDash(d, ort, kal));
    } else if (seite === 'bew' || seite === 'liq' || seite === 'per') {
      /* Personal, Bewerber, Liquidität bleiben im Hausnetz (Benedikt 19.12.2026): eingebettet aus dem Hausnetz, nichts aus der Datenbank */
      dashLaden.catch(() => null);
      await HN.zeige(aktHelfer(), seite, zeig, aktuell);
    } else if (L.HAUSNETZ.includes(seite)) {
      dashLaden.catch(() => null);
      zeig(kopf(name, 'Alle Märkte', zurueck()), h('section', { class: 'karte' }, h('h2', {}, 'Nur im Hausnetz – wird später angebunden'),
        h('p', { class: 'leise' }, name + ' enthält vertrauliche Daten und bleibt im Hausnetz. Im Leitstand erscheint dazu vorerst nichts.')));
    } else if (seite === 'kal') {
      dashLaden.catch(() => null);
      const liste = await holeKalender(ort);
      zeig(zeigeKalender(liste, ort));
    } else if (seite === 'wer') {
      /* Werbung liegt in werbung.js – Wochencheck mit Abhaken, Werbebilder der Dorfläden */
      dashLaden.catch(() => null);
      await W.zeige({ ...aktHelfer(), basis: SUPABASE_URL, nachAenderung: (o) => { z.dash.delete(dashKey(o)); holeDash(o).then(() => { if (aktuell()) zeichneLeiste(); }).catch(() => null); } }, ort, zeig, aktuell);
    } else if (seite === 'auf') {
      /* Aufgaben liegen in aufgaben.js – antippen bestätigt, mit Rücknahme, Übergabe und Kontrolle */
      dashLaden.catch(() => null);
      await AUF.zeigeAufgaben({ h, knopf, kopf, ruf, hinweis, ladeAnzeige, zeig: (...k) => zeig(...k), aktuell, ort, ortText: L.ortText(ort), zurueck,
        pflegeMaerkte: L.maerkteVon(z.struktur).filter((m) => L.darfSicht(z.rechte, m, null) && (!ort.markt || m === ort.markt)),
        geaendert: () => { z.dash.delete(dashKey(ort)); holeDash(ort).then(() => { if (aktuell()) zeichneLeiste(); }).catch(() => null); } });
    } else if (E.SEITEN.includes(seite)) {
      /* Negativer Bestand, Dispo, Bevorratung, Was auffällt liegen in erledigt.js – antippen bestätigt, mit Rücknahme.
         Solange die Funktionen dazu in der Datenbank fehlen, bleibt die bisherige Tafel aus ls_seite stehen. */
      dashLaden.catch(() => null);
      try {
        await E.zeige({ ...aktHelfer(), basis: SUPABASE_URL, nachAenderung: (o) => { z.dash.delete(dashKey(o)); holeDash(o).then(() => { if (aktuell()) zeichneLeiste(); }).catch(() => null); } }, seite, ort, zeig, aktuell);
      } catch (e) {
        if (e.art !== 'fehlt') throw e;
        const d = await ruf('ls_seite', { p_seite: seite, p_markt: ort.markt, p_bereich: ort.bereich });
        zeig(zeigeSeite(d || {}, name, ort));
      }
    } else if (seite === 'benutzer') {
      dashLaden.catch(() => null);
      await zeigeBenutzer(zeig, aktuell);
    } else if (U.SEITEN.includes(seite)) {
      /* Uploads (Verwaltung) und Einstellungen (Bevorratung, Frische, Dispo-Cooldown, Farbzuordnung) liegen in uploads.js */
      dashLaden.catch(() => null);
      await U.zeige({ ...aktHelfer(), basis: SUPABASE_URL }, seite, ort, zeig, aktuell);
    } else if (seite === 'prot') {
      /* Protokoll der Rücknahmen und Löschungen liegt in pflege.js – nur Rolle Verwaltung */
      dashLaden.catch(() => null);
      await PF.zeigeProtokoll({ h, knopf, kopf, ruf, ladeAnzeige, zeig: (...k) => zeig(...k), aktuell, zurueck });
    } else if (ZL.SEITEN.includes(seite)) {
      /* Zahlenseiten mit Zeitraumwahl, Top/Flop-Filtern, Verlaufskurven und Wochenmuster liegen in zahlen.js (Rückfall auf ls_seite dort) */
      dashLaden.catch(() => null);
      await ZL.zeige({ ...aktHelfer(), zeigeSeite, fehlerKarte, name }, seite, ort, zeig, aktuell);
    } else {
      dashLaden.catch(() => null);
      const d = await ruf('ls_seite', { p_seite: seite, p_markt: ort.markt, p_bereich: ort.bereich });
      zeig(zeigeSeite(d || {}, name, ort));
    }
  } catch (e) {
    if (e.art === 'sitzung') return;
    zeig(kopf(seite === 'dash' ? L.ortText(ort) : name, L.ortText(ort), seite === 'dash' ? null : zurueck()), fehlerKarte(e));
  }
  if (aktuell()) fokus();
}

/* ---------- Dashboard ---------- */
const dashKey = (ort) => JSON.stringify([ort.markt || null, ort.bereich || null]);
function holeDash(ort) {
  if (L.istUeber(ort.bereich)) return Promise.resolve({});      /* Hausmeister: kein Dashboard, keine Zähler */
  const k = dashKey(ort), da = z.dash.get(k);
  if (da && Date.now() - da.zeit < CACHE_MS) return da.versprechen;
  const eintrag = { zeit: Date.now(), daten: null, versprechen: null };
  eintrag.versprechen = ruf('ls_dashboard', { p_markt: ort.markt, p_bereich: ort.bereich }).then((d) => { eintrag.daten = d || {}; return eintrag.daten; });
  eintrag.versprechen.catch(() => { if (z.dash.get(k) === eintrag) z.dash.delete(k); });
  z.dash.set(k, eintrag);
  return eintrag.versprechen;
}
/* Aktuelles (bisher Kalender) liegt in aktuelles.js – hier nur die Übergabe der Helfer */
const aktHelfer = () => ({ h, knopf, kopf, zurueck, geh, ruf, hinweis, ladeAnzeige, L, sb: () => sb, ich: () => z.ich });
const holeKalender = (ort) => A.hole(aktHelfer(), ort);

function zeigeDash(d, ort, kal) {
  const ebene = L.ebeneVon(ort), zeiten = Array.isArray(d.zeitraeume) ? d.zeitraeume : [];
  const p = zeiten.find((x) => x.id === z.zeit) || zeiten.find((x) => x.id === 'woche') || zeiten[0] || null;
  const teile = [];
  const umschalter = zeiten.length > 1 ? h('div', { class: 'umschalter', role: 'group', 'aria-label': 'Zeitraum' },
    zeiten.map((x) => h('button', { type: 'button', 'aria-pressed': String(p === x), onclick: () => { z.zeit = x.id; setze(z.teile.inhalt, zeigeDash(d, ort, kal)); } }, x.name || x.id))) : null;
  teile.push(kopf(d.titel || L.ortText(ort), unterZeile(d) || L.ortText(ort), umschalter, neuLaden()));

  /* große Zahl mit Tagesbalken */
  const ohne = d.ohne_umsatz === true;   /* Schalter „sieht Umsatz“ aus: die Datenbank liefert nur Prozentwerte */
  const gross = h('section', { class: 'karte gross', 'aria-label': 'Umsatz' });
  if (p) {
    const tage = L.balken(p.tage);
    gross.append(
      h('div', { class: 'umsatz-zeile' },
        h('div', {}, h('div', { class: 'umsatz-titel' }, (ohne ? 'Umsatz gegen Vorjahr · ' : 'Umsatz · ') + (p.titel || p.name || '')), h('div', { class: 'umsatz-zahl' + (ohne ? ' ' + ton(p.ton) : '') }, p.umsatz || '–')),
        h('div', { class: 'umsatz-neben' }, h('div', { class: 'umsatz-abw ' + ton(p.ton) }, p.abw || ''), h('div', { class: 'leise' }, p.vj || ''))),
      p.satz ? h('p', { class: 'satz' }, p.satz) : '');
    if (tage.length) {
      gross.append(h('div', { class: 'tage-rollen' }, h('div', { class: 'tage', stil: { 'grid-template-columns': 'repeat(' + tage.length + ', minmax(62px, 1fr))' } },
        tage.map((x) => h('div', { class: 'tag' },
          h('div', { class: 'tag-feld', 'aria-hidden': 'true' },
            h('div', { class: 'tag-balken', stil: { height: x.h + '%' } }),
            h('div', { class: 'tag-wert', stil: { bottom: 'calc(' + Math.max(x.h, x.v || 0) + '% + 8px)' } }, ohne ? '' : L.euroKurz(x.wert)),
            x.v == null ? null : h('div', { class: 'tag-strich', stil: { bottom: x.v + '%' } })),
          h('div', { class: 'tag-name' }, x.tag || '', h('span', { class: 'nur-vorlesen' }, ohne ? '' : ': ' + L.euro(x.wert) + (x.vorjahr == null ? '' : ', Vorjahr ' + L.euro(x.vorjahr)))),
          h('div', { class: 'tag-abw ' + ton(x.abw.ton) }, x.abw.text))))),
        h('div', { class: 'leise' }, (ohne ? 'Balken: Verlauf der Tage, höchster Tag ganz oben · ' : '') + 'Weißer Strich: gleicher Wochentag im Vorjahr'));
    }
  } else {
    gross.append(h('h2', {}, 'Umsatz'), h('p', { class: 'leise' }, d.unter === 'noch nicht angebunden' ? 'Noch nicht angebunden – die Kennzahlen folgen.' : 'Für diese Auswahl liegen noch keine Zahlen vor.'));
  }

  /* gelber Kasten */
  const zutun = Array.isArray(d.zutun) ? d.zutun : [];
  const gelb = h('section', { class: 'karte schmal gelb-kasten' }, h('h2', {}, ebene === 'alle' ? 'Braucht eine Entscheidung' : 'Heute zu erledigen'));
  /* Benedikt 19.12.2026: Aktuelles im Dashboard nur hier – Themen, die in den nächsten 7 Tagen kommen oder schon laufen, farblich abgesetzt.
     Alles Weitere steht auf der Seite „Aktuelles“ (Punkt unter dem Dashboard). */
  const bisTag = A.heuteIso(new Date(Date.now() + 7 * 86400000));
  const bald = (Array.isArray(kal) ? A.teilen(kal, A.heuteIso()).offen : []).filter((e) => String(e.von || '') <= bisTag);
  if (!zutun.length && !bald.length) gelb.append(h('p', { class: 'gelb-leer' }, 'Im Moment ist nichts offen.'));
  for (const a of zutun) {
    const erreichbar = a.seite && L.seiteGueltig(a.seite, ort, z.struktur, z.ich.benutzer_admin ? 'verwaltung' : 'ohne', z.ich);
    gelb.append(h(erreichbar ? 'button' : 'div', { type: erreichbar ? 'button' : null, class: 'zutun', onclick: erreichbar ? () => geh(ort, a.seite) : null },
      h('span', { class: 'zutun-zahl' }, a.zahl == null ? '' : String(a.zahl)),
      h('span', { class: 'zutun-text' }, h('span', { class: 'zutun-titel' }, a.titel || ''), a.text || ''),
      erreichbar ? h('span', { class: 'zutun-pfeil', 'aria-hidden': 'true' }, '›') : null));
  }
  if (bald.length) {
    gelb.append(h('div', { class: 'zutun-akt-kopf' }, 'Aktuelles – in den nächsten 7 Tagen'));
    for (const e of bald.slice(0, 6)) gelb.append(h('button', { type: 'button', class: 'zutun zutun-akt', onclick: () => geh(ort, 'kal') },
      h('span', { class: 'zutun-akt-tag' }, L.datumKurz(e.von).slice(0, 6)),
      h('span', { class: 'zutun-text' }, h('span', { class: 'zutun-titel' }, e.titel || ''), [e.art, ebene === 'alle' ? e.markt : ''].filter(Boolean).join(' · ')),
      h('span', { class: 'zutun-pfeil', 'aria-hidden': 'true' }, '›')));
    if (bald.length > 6) gelb.append(h('button', { type: 'button', class: 'zutun zutun-akt', onclick: () => geh(ort, 'kal') }, h('span', { class: 'zutun-text' }, 'und ' + (bald.length - 6) + ' weitere ›')));
  }
  teile.push(h('div', { class: 'zeile' }, gross, gelb));

  /* Kennzahl-Karten */
  const kz = (p && Array.isArray(p.kz)) ? p.kz : [];
  if (kz.length) teile.push(h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' }, kz.map((k) => h('div', { class: 'kz' },
    h('div', {}, h('div', { class: 'kz-name' }, k.name || ''), h('div', { class: 'kz-wert' }, k.wert || '–')),
    h('div', { class: 'kz-neben' }, h('strong', { class: 'kz-abw ' + ton(k.ton) }, k.abw || ''), k.vj || '')))));

  /* Vertrauliches (nur „Alle Märkte“ und nur mit Kennzeichen): je ein Feld mit Anzahlen, ohne Namen – füllt sich nach dem Laden */
  if (ebene === 'alle') { const hnFeld = HN.feld(aktHelfer(), ort, z.ich); if (hnFeld) teile.push(hnFeld); }

  /* Kinder zum Hineinspringen und Aktuelles */
  teile.push(h('div', { class: 'zeile' }, zeigeKinder(d, ort)));
  /* Personal: Feld nur auf „Alle Märkte“ und nur mit Kennzeichen – Quoten und Anzahlen, keine Namen (personal.js) */
  return teile;
}

function zeigeKinder(d, ort) {
  const ebene = L.ebeneVon(ort), kinder = Array.isArray(d.kinder) ? d.kinder : [];
  const titel = ebene === 'alle' ? 'Märkte' : ebene === 'markt' ? 'Bereiche' : 'Abteilungen';
  const karte = h('section', { class: 'karte mittel' });
  const zielVon = (k) => {
    if (!k.markt) return null;
    const ziel = { markt: k.markt, bereich: k.bereich || null };
    return !L.ortGleich(ziel, ort) && ortBekannt(ziel) && L.darfSicht(z.rechte, ziel.markt, ziel.bereich) ? ziel : null;
  };
  const max = Math.max(1, ...kinder.map((k) => Number(k.umsatz) || 0));
  const wert = (k) => (d.ohne_umsatz === true ? (k.umsatz == null ? '–' : Number(k.umsatz).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' % Anteil') : L.euro(k.umsatz));
  const flaechen = ebene === 'markt' && kinder.some((k) => k.bereich);
  karte.append(h('div', { class: 'karte-kopf' }, h('h2', {}, titel),
    h('div', { class: 'leise' }, flaechen ? (d.ohne_umsatz === true ? 'Fläche = Anteil am Umsatz · Farbe = gegen Vorjahr' : 'Fläche = Umsatz · Farbe = gegen Vorjahr') : kinder.some(zielVon) ? 'Antippen öffnet die Ebene darunter' : '')));
  if (!kinder.length) { karte.append(h('p', { class: 'leise' }, 'Keine Einträge in dieser Auswahl.')); return karte; }
  const abwText = (k) => k.abw || (k.vorjahr == null ? 'kein Vj' : L.abweichung(k.umsatz, k.vorjahr).text);
  if (flaechen) {
    karte.append(h('div', { class: 'flaechen' }, kinder.map((k) => {
      const ziel = zielVon(k), anteil = (Number(k.umsatz) || 0) / max;
      return h(ziel ? 'button' : 'div', { type: ziel ? 'button' : null, class: 'flaeche' + (['r', 'g', 'y'].includes(k.ton) ? ' flaeche-' + k.ton : ''),
        stil: { flex: Math.max(1, Math.round(anteil * 6)) + ' 1 ' + (anteil > 0.5 ? '240px' : '150px') }, onclick: ziel ? () => geh(ziel, 'dash') : null },
        h('span', { class: 'flaeche-name' }, k.name || ''),
        h('span', { class: 'flaeche-zahlen' }, h('span', { class: 'flaeche-abw' }, abwText(k)), h('span', {}, wert(k))));
    })));
    return karte;
  }
  karte.append(h('div', { class: 'kinder' }, kinder.map((k) => {
    const ziel = zielVon(k);
    return h(ziel ? 'button' : 'div', { type: ziel ? 'button' : null, class: 'kind', onclick: ziel ? () => geh(ziel, 'dash') : null },
      h('span', {}, h('span', { class: 'kind-name' }, (k.name || '') + (ziel ? ' ›' : '')),
        h('span', { class: 'kind-bahn', 'aria-hidden': 'true' }, h('span', { class: 'kind-fuell', stil: { width: ((Number(k.umsatz) || 0) / max * 100) + '%' } }))),
      h('span', { class: 'kind-umsatz' }, wert(k)),
      h('span', { class: 'kind-abw ' + ton(k.ton) }, abwText(k)));
  })));
  return karte;
}

/* ---------- Aktuelles (Themen rund um die Ware, kein To-do) – Darstellung in aktuelles.js ---------- */
const zeigeKalenderFeld = (kal, ort) => A.zeigeFeld(aktHelfer(), kal, ort);
const zeigeKalender = (liste, ort) => A.zeigeSeite(aktHelfer(), liste, ort);

/* ---------- Alle übrigen Seiten: eine gemeinsame Darstellung ---------- */
function zeigeSeite(d, name, ort) {
  const kz = Array.isArray(d.kz) ? d.kz : [], tafeln = Array.isArray(d.tafeln) ? d.tafeln : [];
  const teile = [kopf(d.titel || name, unterZeile(d) || L.ortText(ort), zurueck())];
  if (kz.length) teile.push(h('section', { class: 'kz-raster', 'aria-label': 'Kennzahlen' }, kz.map((k) => h('div', { class: 'kz' },
    h('div', {}, h('div', { class: 'kz-name' }, k.name || ''), h('div', { class: 'kz-wert' }, k.wert || '–'), h('div', { class: 'kz-abw ' + ton(k.ton) }, k.abw || ''))))));
  if (d.merk) teile.push(h('div', { class: 'merk' }, d.merk));
  if (!kz.length && !tafeln.length) teile.push(h('section', { class: 'karte' }, h('h2', {}, 'Noch nicht angebunden'), h('p', { class: 'leise' }, 'Diese Seite wird gerade angebunden und erscheint hier, sobald die Daten bereitstehen.')));
  for (const t of tafeln) teile.push(zeigeTafel(t));
  return teile;
}
function zeigeTafel(t) {
  const kopfZeile = Array.isArray(t.kopf) ? t.kopf : [], zeilen = Array.isArray(t.zeilen) ? t.zeilen : [];
  const aus = (i) => L.ausrichtung((t.ausrichtung || [])[i]);
  const karte = h('section', { class: 'karte' }, h('div', {}, h('h2', {}, t.titel || ''), t.hinweis ? h('div', { class: 'leise' }, t.hinweis) : null));
  if (!zeilen.length) { karte.append(h('p', { class: 'leise' }, 'Keine Einträge in dieser Auswahl.')); return karte; }
  const GRENZE = 200, rumpf = h('tbody', {});
  const zeile = (r) => h('tr', {}, (Array.isArray(r) ? r : [r]).map((c, i) => { const x = L.zelle(c); return h('td', { class: [aus(i) === 'r' ? 'r' : '', x.ton ? 'z-' + x.ton : ''].join(' ').trim() || null }, x.text); }));
  zeilen.slice(0, GRENZE).forEach((r) => rumpf.append(zeile(r)));
  karte.append(h('div', { class: 'tafel-rollen', tabindex: '0', role: 'region', 'aria-label': (t.titel || 'Tafel') + ' – waagrecht rollbar' },
    h('table', { class: 'tafel', stil: { 'min-width': Math.max(320, 150 + kopfZeile.length * 110) + 'px' } },
      h('thead', {}, h('tr', {}, kopfZeile.map((k, i) => h('th', { scope: 'col', class: aus(i) === 'r' ? 'r' : null }, k)))), rumpf)));
  if (zeilen.length > GRENZE) {
    const mehr = knopf('Alle ' + zeilen.length.toLocaleString('de-DE') + ' Zeilen zeigen', () => { zeilen.slice(GRENZE).forEach((r) => rumpf.append(zeile(r))); mehr.remove(); }, 'tafel-mehr');
    karte.append(mehr);
  }
  return karte;
}

/* ---------- Verwaltung: Benutzer und Rechte ---------- */
const ROLLEN = [['verwaltung', 'Verwaltung'], ['marktleitung', 'Marktleitung'], ['abteilung', 'Abteilung']];
const rolleText = (r) => (ROLLEN.find((x) => x[0] === r) || [r, r || '–'])[1];
const alsListe = (d, ...namen) => { if (Array.isArray(d)) return d; for (const n of namen) if (d && Array.isArray(d[n])) return d[n]; return []; };

async function zeigeBenutzer(zeig, aktuell) {
  if (!z.ich.benutzer_admin) { zeig(kopf('Benutzer', 'Verwaltung', zurueck()), h('section', { class: 'karte' }, h('p', { class: 'meldung meldung-fehler' }, 'Kein Zugriff auf diese Ansicht.'))); return; }
  if (!z.adm) z.adm = { offen: null, link: null };
  const [benutzer, anfragen, einladungen] = await Promise.all([ruf('ls_admin_benutzer'), ruf('ls_admin_anfragen').catch((e) => ({ fehler: e })), ruf('ls_admin_einladungen').catch((e) => ({ fehler: e }))]);
  if (!aktuell()) return;
  const liste = alsListe(benutzer, 'benutzer', 'liste');
  const neuZeichnen = () => zeichneInhalt();
  const teile = [kopf('Benutzer', 'Verwaltung · Zugänge, Rechte und Einladungen', knopf('Benutzer anlegen', () => { z.adm.offen = 'neu'; z.adm.link = null; neuZeichnen(); }, 'knopf-gelb'), zurueck())];

  if (z.adm.link) teile.push(linkKarte(z.adm.link, neuZeichnen));

  /* offene Passwort-Anfragen */
  const offen = anfragen && anfragen.fehler ? [] : alsListe(anfragen, 'anfragen', 'liste');
  if (anfragen && anfragen.fehler && anfragen.fehler.art !== 'fehlt') teile.push(h('p', { class: 'meldung meldung-fehler' }, 'Passwort-Anfragen: ' + anfragen.fehler.message));
  if (einladungen && einladungen.fehler) teile.push(h('p', { class: 'meldung meldung-fehler' }, 'Stand der Einladungen: ' + einladungen.fehler.message));
  if (offen.length) {
    teile.push(h('section', { class: 'karte gelb-kasten' }, h('h2', {}, offen.length === 1 ? '1 Passwort-Anfrage offen' : offen.length + ' Passwort-Anfragen offen'),
      offen.map((a) => {
        const id = a.benutzer_id || (liste.find((b) => b.benutzername === a.benutzername) || {}).id || null;
        const wann = a.angefragt_am || a.erstellt_am || a.angelegt_am || a.am || a.zeit || '';
        return h('div', { class: 'zutun' },
          h('span', { class: 'zutun-text' }, h('span', { class: 'zutun-titel' }, a.name || a.benutzername || 'Unbekannter Benutzername'),
            [a.benutzername && a.name ? a.benutzername : '', wann ? 'angefragt am ' + L.datumKurz(wann) : ''].filter(Boolean).join(' · ')),
          id ? knopf('Passwort-Link erzeugen', (e) => linkErzeugen(e.currentTarget, id, 'neu', a.name || a.benutzername, neuZeichnen)) : h('span', {}, 'kein Benutzer dazu'));
      })));
  }

  if (z.adm.offen === 'neu') teile.push(h('section', { class: 'karte' }, benutzerFormular(null, neuZeichnen)));

  const karte = h('section', { class: 'karte' }, h('div', { class: 'karte-kopf' }, h('h2', {}, 'Benutzer'), h('div', { class: 'leise' }, liste.length + (liste.length === 1 ? ' Zugang' : ' Zugänge'))));
  if (!liste.length) karte.append(h('p', { class: 'leise' }, 'Noch keine Benutzer angelegt.'));
  for (const b of liste) {
    const rechte = L.rechteRein(b.rechte), einl = b.passwort_gesetzt_am ? L.einladungStand(null) : L.einladungStand(alsListe(einladungen).find((x) => x.benutzer_id === b.id));
    karte.append(h('div', { class: 'benutzer' },
      h('div', { class: 'benutzer-kopf' }, h('span', { class: 'benutzer-name' }, b.name || b.benutzername), h('span', { class: 'leise' }, b.benutzername || ''),
        h('span', { class: 'marke' }, rolleText(b.rolle)),
        b.aktiv === false ? h('span', { class: 'marke marke-rot' }, 'gesperrt') : null,
        b.passwort_gesetzt_am ? h('span', { class: 'marke marke-gruen' }, 'Passwort gesetzt ' + L.datumKurz(b.passwort_gesetzt_am)) : h('span', { class: 'marke marke-gelb' }, 'noch kein Passwort'),
        einl.text ? h('span', { class: 'marke ' + (einl.art === 'gilt' ? 'marke-gruen' : 'marke-rot') }, einl.text) : null,
        h('span', { class: 'marke' }, b.sieht_umsatz ? 'sieht Umsatz' : 'nur Prozentwerte'),
        b.merken_erlaubt ? h('span', { class: 'marke' }, 'darf merken') : null),
      h('div', {}, L.rechteText(rechte)),
      z.adm.offen === b.id ? benutzerFormular(b, neuZeichnen) : h('div', { class: 'reihe' },
        knopf('Bearbeiten', () => { z.adm.offen = b.id; neuZeichnen(); }),
        b.passwort_gesetzt_am ? null : knopf(einl.art === 'keine' ? 'Einladungslink erzeugen' : 'Neuen Einladungslink erzeugen', (e) => einladungErzeugen(e.currentTarget, b, einl, neuZeichnen)),
        knopf('Passwort-Link erzeugen', (e) => linkErzeugen(e.currentTarget, b.id, 'neu', b.name || b.benutzername, neuZeichnen)))));
  }
  teile.push(karte);
  zeig(teile);
}

/* Einladungslink mit Code: gilt sieben Tage und endet mit dem gesetzten Passwort. Der Server prüft, ob hier die Benutzerverwaltung angemeldet ist. */
async function einladungHolen(id, wer) {
  const d = await funktion({ aktion: 'erzeugen', id }, FUNKTION_EINLADUNG);
  if (!d || !d.code) throw new Error('Der Server hat keinen Link geliefert.');
  z.adm.link = { art: 'code', wer, bis: d.gueltig_bis, url: L.linkBauen(location.origin, 'code', d.code) };
}
async function einladungErzeugen(taste, b, stand, danach) {
  const wer = b.name || b.benutzername;
  if (stand.art === 'gilt' && !window.confirm('Für ' + wer + ' gibt es schon einen gültigen Einladungslink. Ein neuer Link macht ihn ungültig. Neuen Link erzeugen?')) return;
  taste.disabled = true;
  try { await einladungHolen(b.id, wer); danach(); try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } }
  catch (e) { taste.disabled = false; hinweis(e.message); }
}

async function linkErzeugen(taste, id, art, wer, danach) {
  taste.disabled = true;
  try {
    const d = await funktion({ aktion: 'link', id, art });
    if (!d || !d.link_hash) throw new Error('Der Server hat keinen Link geliefert.');
    z.adm.link = { art, wer, url: L.linkBauen(location.origin, art, d.link_hash) };
    danach(); try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
  } catch (e) { taste.disabled = false; hinweis(e.message); }
}

function linkKarte(link, danach) {
  const feld = h('input', { type: 'text', readonly: true, value: link.url, 'aria-label': 'Link', onfocus: (e) => e.currentTarget.select() });
  return h('section', { class: 'karte' },
    h('h2', {}, (link.art === 'neu' ? 'Passwort-Link für ' : 'Einladungslink für ') + (link.wer || '')),
    h('div', { class: 'linkfeld' }, feld,
      knopf('Kopieren', async () => {
        try { await navigator.clipboard.writeText(link.url); hinweis('Link kopiert.'); }
        catch (e) { feld.focus(); feld.select(); hinweis('Bitte den markierten Link von Hand kopieren.'); }
      }, 'knopf-gelb'),
      knopf('Schließen', () => { z.adm.link = null; danach(); })),
    h('p', { class: 'meldung meldung-gelb' }, link.art === 'code'
      ? 'Der Link gilt bis ' + L.zeitpunktText(link.bis) + ' und endet, sobald das Passwort gesetzt ist. Bitte nur an diese Person weitergeben. Nach dem Schließen ist er hier nicht mehr abrufbar. Ein neuer Link macht diesen ungültig.'
      : 'Der Link gilt nur einmal und nur für kurze Zeit. Bitte nur an diese Person weitergeben. Nach dem Schließen ist er hier nicht mehr abrufbar – dann einfach einen neuen erzeugen.'));
}

function benutzerFormular(b, danach) {
  const neu = !b;
  const e = { benutzername: b ? b.benutzername : '', name: b ? (b.name || '') : '', rolle: b ? b.rolle : 'abteilung', kontakt_email: b ? (b.kontakt_email || '') : '',
    aktiv: b ? b.aktiv !== false : true, merken: b ? !!b.merken_erlaubt : false, rechte: b ? L.rechteRein(b.rechte) : [] };
  const nr = neu ? 'neu' : String(b.id).slice(0, 8);
  const fehler = h('p', { class: 'meldung meldung-fehler', role: 'alert', hidden: true });
  const fBenutzer = h('input', { id: 'b-user-' + nr, type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: e.benutzername, readonly: !neu });
  const fName = h('input', { id: 'b-name-' + nr, type: 'text', autocomplete: 'off', value: e.name });
  const fRolle = h('select', { id: 'b-rolle-' + nr }, ROLLEN.map((r) => h('option', { value: r[0], selected: r[0] === e.rolle }, r[1])));
  const fMail = h('input', { id: 'b-mail-' + nr, type: 'email', autocomplete: 'off', value: e.kontakt_email });
  const fAktiv = h('input', { type: 'checkbox', checked: e.aktiv });
  const fMerken = h('input', { type: 'checkbox', checked: e.merken });
  const fUmsatz = h('input', { type: 'checkbox', checked: b ? !!b.sieht_umsatz : false });
  const rasterOrt = h('div', { class: 'raster-rollen' }), sieht = h('div', { class: 'sieht', 'aria-live': 'polite' });
  let selbstGetippt = !neu;
  fBenutzer.addEventListener('input', () => { selbstGetippt = true; });
  fName.addEventListener('input', () => { if (neu && !selbstGetippt) fBenutzer.value = L.benutzernameVorschlag(fName.value); });
  fRolle.addEventListener('change', () => { if (fRolle.value === 'verwaltung' && !e.rechte.length) { e.rechte = [{ markt: null, bereich: null }]; raster(); } });

  const maerkte = L.maerkteVon(z.struktur), bereiche = [...L.bereicheAlle(z.struktur), ...L.UEBER];      /* Hausmeister gibt es in jedem Markt */
  function zelleRaster(markt, bereich, name) {
    if (markt && bereich && !L.istUeber(bereich) && !(z.struktur[markt] || []).includes(bereich)) return h('td', { class: markt ? null : 'spalte-alle' }, h('span', { class: 'leise', title: 'Diesen Bereich gibt es in diesem Markt nicht' }, '–'));
    const zustand = L.rechtZustand(e.rechte, markt, bereich);
    return h('td', { class: markt ? null : 'spalte-alle' }, h('label', {}, h('input', { type: 'checkbox', checked: zustand !== 'aus', disabled: zustand === 'mit',
      'aria-label': name + (zustand === 'mit' ? ' – schon enthalten' : ''), onchange: () => { e.rechte = L.rechtUmschalten(e.rechte, markt, bereich); raster(); } })));
  }
  function raster() {
    setze(rasterOrt, h('table', { class: 'raster' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'nur-vorlesen' }, 'Bereich')), h('th', { scope: 'col', class: 'spalte-alle' }, 'Alle Märkte'), maerkte.map((m) => h('th', { scope: 'col' }, m)))),
      h('tbody', {},
        h('tr', { class: 'raster-haupt' }, h('th', { scope: 'row' }, 'Alle Bereiche (ganzer Markt)'), zelleRaster(null, null, 'Alle Märkte mit allen Bereichen'), maerkte.map((m) => zelleRaster(m, null, 'Ganzer Markt ' + m))),
        bereiche.map((br) => h('tr', {}, h('th', { scope: 'row' }, br), zelleRaster(null, br, br + ' in allen Märkten'), maerkte.map((m) => zelleRaster(m, br, br + ' in ' + m)))))));
    sieht.textContent = (fName.value.trim() || 'Diese Person') + ' ' + L.rechteText(e.rechte);
  }
  raster(); fName.addEventListener('input', () => { sieht.textContent = (fName.value.trim() || 'Diese Person') + ' ' + L.rechteText(e.rechte); });

  const speichern = h('button', { type: 'submit', class: 'knopf knopf-gelb' }, neu ? 'Anlegen und Einladungslink erzeugen' : 'Speichern');
  return h('form', { class: 'formular', novalidate: true, autocomplete: 'off', onsubmit: async (ev) => {
    ev.preventDefault(); fehler.hidden = true;
    const zeig = (t) => { fehler.textContent = t; fehler.hidden = false; };
    const benutzername = L.benutzernameRein(fBenutzer.value), name = fName.value.trim(), mail = fMail.value.trim(), rechte = L.rechteKuerzen(e.rechte);
    if (!name) { zeig('Bitte einen Namen eintragen.'); fName.focus(); return; }
    if (neu && !L.benutzernameGueltig(benutzername)) { zeig('Benutzername: 2 bis 40 Zeichen, nur Kleinbuchstaben, Zahlen, Punkt, Bindestrich und Unterstrich.'); fBenutzer.focus(); return; }
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { zeig('Die Kontakt-E-Mail sieht nicht richtig aus.'); fMail.focus(); return; }
    if (!neu && b.id === z.ich.id && (!fAktiv.checked || fRolle.value !== 'verwaltung')) { zeig('Das eigene Konto kann hier nicht gesperrt oder herabgestuft werden.'); return; }
    speichern.disabled = true;
    try {
      if (neu) {
        const d = await funktion({ aktion: 'anlegen', benutzername, name, rolle: fRolle.value, kontakt_email: mail || null, merken: fMerken.checked, rechte });
        if (fUmsatz.checked && d && d.id) await ruf('ls_admin_umsatz_setzen', { p_id: d.id, p_sieht: true });
        z.adm.link = null; let ohneLink = '';
        try { await einladungHolen(d.id, name); } catch (x) { ohneLink = ' Der Einladungslink fehlt noch, bitte in der Liste erzeugen.'; }
        hinweis('Benutzer angelegt.' + ohneLink);
      } else {
        await ruf('ls_admin_benutzer_speichern', { p_id: b.id, p_name: name, p_rolle: fRolle.value, p_aktiv: fAktiv.checked, p_merken: fMerken.checked, p_kontakt_email: mail || null, p_rechte: rechte });
        await ruf('ls_admin_umsatz_setzen', { p_id: b.id, p_sieht: fUmsatz.checked });
        hinweis('Gespeichert.');
      }
      z.adm.offen = null; danach(); try { window.scrollTo(0, 0); } catch (x) { /* ohne Fenster */ }
    } catch (x) { speichern.disabled = false; zeig(x.message); }
  } },
    h('h3', {}, neu ? 'Benutzer anlegen' : 'Bearbeiten: ' + (b.name || b.benutzername)),
    h('div', { class: 'felder' },
      h('div', { class: 'feld' }, h('label', { for: fName.id }, 'Name'), fName),
      h('div', { class: 'feld' }, h('label', { for: fBenutzer.id }, neu ? 'Benutzername (für die Anmeldung)' : 'Benutzername (nicht änderbar)'), fBenutzer),
      h('div', { class: 'feld' }, h('label', { for: fRolle.id }, 'Rolle'), fRolle),
      h('div', { class: 'feld' }, h('label', { for: fMail.id }, 'Kontakt-E-Mail (freiwillig)'), fMail)),
    h('div', { class: 'reihe' },
      h('label', { class: 'haken' }, fUmsatz, 'Sieht Umsätze in Euro (sonst nur Prozentwerte, Spanne und Tendenz)'),
      h('label', { class: 'haken' }, fMerken, 'Darf sich auf dem eigenen Gerät merken lassen'),
      neu ? null : h('label', { class: 'haken' }, fAktiv, 'Zugang aktiv')),
    h('div', {}, h('h3', {}, 'Was darf diese Person sehen?'),
      h('ul', { class: 'erklaerung' },
        h('li', {}, 'Oben links: alle Märkte mit allen Bereichen (Verwaltung).'),
        h('li', {}, 'Erste Zeile: ein ganzer Markt (Marktleitung, bei den Dorfläden auch Rolle Abteilung).'),
        h('li', {}, 'Erste Spalte: ein Bereich in allen Märkten.'),
        h('li', {}, 'Übrige Felder: ein Bereich in einem Markt.'),
        h('li', {}, 'Hausmeister: Rolle Abteilung und Haken bei „Hausmeister“ in der Spalte „Alle Märkte“ – sieht nur Aufgaben und Was auffällt.'))),
    rasterOrt, sieht,
    h('p', { class: 'leise' }, 'Die Rolle Verwaltung darf zusätzlich Benutzer pflegen. Was jemand sieht, bestimmen allein die Haken.'),
    fehler,
    h('div', { class: 'reihe' }, speichern, knopf('Abbrechen', () => { z.adm.offen = null; danach(); })));
}

start();
