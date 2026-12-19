/* Leitstand – reine Logik ohne Browser und ohne Datenbank (mit node prüfbar, siehe test/logik.test.mjs).
   Rechte laut Vertrag: markt NULL = alle Märkte, bereich NULL = alle Bereiche.
   Die Oberfläche ist nur Komfort – die Datenbank prüft jede Abfrage selbst (ls_darf). */

export const MARKT_FOLGE = ['Billigheim-Ingenheim', 'Steinfeld', 'Freckenfeld', 'Gossersweiler-Stein'];

/* ---------- Passwortrichtlinie: mindestens 7 Zeichen, ein Buchstabe, eine Zahl, ein Sonderzeichen ---------- */
export function passwortPruefen(pw) {
  const t = String(pw == null ? '' : pw);
  const punkte = [
    { id: 'laenge', text: 'mindestens 7 Zeichen', ok: [...t].length >= 7 },
    { id: 'buchstabe', text: 'mindestens ein Buchstabe', ok: /\p{L}/u.test(t) },
    { id: 'zahl', text: 'mindestens eine Zahl', ok: /\d/.test(t) },
    { id: 'sonder', text: 'mindestens ein Sonderzeichen', ok: /[^\p{L}\d\s]/u.test(t) }
  ];
  return { ok: punkte.every((p) => p.ok), punkte };
}

/* ---------- Benutzername ---------- */
export function benutzernameRein(t) {
  return String(t == null ? '' : t).trim().toLowerCase();
}
export function benutzernameGueltig(t) {
  return /^[a-z0-9][a-z0-9._-]{1,39}$/.test(benutzernameRein(t));
}
export function anmeldeAdresse(benutzername) {
  return benutzernameRein(benutzername) + '@leitstand.invalid';
}
/* Vorschlag aus dem Namen: "Michaela Paul" -> "michaela.paul" */
export function benutzernameVorschlag(name) {
  return String(name || '').trim().toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 40);
}

/* ---------- Struktur {markt:[bereiche]} ---------- */
export function strukturRein(struktur) {
  const aus = {};
  for (const [m, b] of Object.entries(struktur || {})) aus[m] = Array.isArray(b) ? b.filter((x) => x && x !== 'Gesamtmarkt') : [];
  return aus;
}
export function maerkteVon(struktur) {
  const alle = Object.keys(struktur || {});
  const rang = (m) => { const i = MARKT_FOLGE.indexOf(m); return i < 0 ? 99 : i; };
  return alle.sort((a, b) => rang(a) - rang(b) || a.localeCompare(b, 'de'));
}
export function bereicheAlle(struktur) {
  const s = new Set();
  for (const b of Object.values(struktur || {})) for (const x of b || []) s.add(x);
  return [...s].sort((a, b) => a.localeCompare(b, 'de'));
}

/* ---------- Rechte ---------- */
const leer = (x) => x == null || x === '';
export function rechteRein(rechte) {
  const gesehen = new Set(), aus = [];
  for (const r of Array.isArray(rechte) ? rechte : []) {
    const markt = leer(r && r.markt) ? null : String(r.markt), bereich = leer(r && r.bereich) ? null : String(r.bereich);
    const k = JSON.stringify([markt, bereich]);
    if (!gesehen.has(k)) { gesehen.add(k); aus.push({ markt, bereich }); }
  }
  return aus;
}
/* deckt Recht a das Recht b mit ab? */
export function decktAb(a, b) {
  return (a.markt === null || a.markt === b.markt) && (a.bereich === null || a.bereich === b.bereich);
}
/* Rechte ohne die, die von einem weiteren Recht schon abgedeckt sind */
export function rechteKuerzen(rechte) {
  const r = rechteRein(rechte);
  return r.filter((x, i) => !r.some((y, j) => j !== i && decktAb(y, x)));
}
/* Darf diese Sicht geöffnet werden? markt null = "Alle Märkte" (nur mit vollem Recht), bereich null = ganzer Markt */
export function darfSicht(rechte, markt, bereich) {
  const m = leer(markt) ? null : markt, b = leer(bereich) ? null : bereich;
  if (m === null && b !== null) return false;                       /* diese Sicht gibt es in der Oberfläche nicht */
  return rechteRein(rechte).some((r) => decktAb(r, { markt: m, bereich: b }));
}
export function ebeneVon(ort) {
  return ort && ort.bereich ? 'bereich' : ort && ort.markt ? 'markt' : 'alle';
}
export function ortText(ort) {
  return ort && ort.bereich ? ort.markt + ' · ' + ort.bereich : (ort && ort.markt) || 'Alle Märkte';
}
export function ortGleich(a, b) {
  return (a.markt || null) === (b.markt || null) && (a.bereich || null) === (b.bereich || null);
}

/* Einstiege: die höchsten erlaubten Sichten. Ein Recht "Bereich in allen Märkten" ergibt je Markt mit diesem Bereich einen Einstieg. */
export function einstiege(rechte, struktur) {
  const st = strukturRein(struktur), maerkte = maerkteVon(st), r = rechteKuerzen(rechte);
  if (r.some((x) => x.markt === null && x.bereich === null)) return [{ markt: null, bereich: null }];
  const aus = [], drin = (o) => aus.some((x) => ortGleich(x, o));
  for (const m of maerkte) {
    if (r.some((x) => x.markt === m && x.bereich === null)) { aus.push({ markt: m, bereich: null }); continue; }
    for (const b of st[m]) {
      if (r.some((x) => (x.markt === m || x.markt === null) && x.bereich === b) && !drin({ markt: m, bereich: b })) aus.push({ markt: m, bereich: b });
    }
  }
  /* Rechte auf Märkte, die (noch) nicht in der Struktur stehen: trotzdem anbieten, die Datenbank entscheidet */
  for (const x of r) {
    if (x.markt !== null && !maerkte.includes(x.markt) && !drin(x)) aus.push({ markt: x.markt, bereich: x.bereich });
  }
  return aus;
}
/* Ebenenleiste: Alle Märkte › Markt › Bereich, höhere Ebenen ohne Recht sind gesperrt */
export function kruemel(rechte, ort) {
  const aus = [{ name: 'Alle Märkte', markt: null, bereich: null }];
  if (ort.markt) aus.push({ name: ort.markt, markt: ort.markt, bereich: null });
  if (ort.markt && ort.bereich) aus.push({ name: ort.bereich, markt: ort.markt, bereich: ort.bereich });
  return aus.map((k, i) => ({ ...k, erlaubt: darfSicht(rechte, k.markt, k.bereich), aktiv: i === aus.length - 1 }));
}
/* "weiter zu": eine Ebene tiefer, nur Erlaubtes */
export function kinderVon(rechte, struktur, ort) {
  const st = strukturRein(struktur), e = ebeneVon(ort);
  if (e === 'alle') return maerkteVon(st).filter((m) => darfSicht(rechte, m, null)).map((m) => ({ name: m, markt: m, bereich: null }));
  if (e === 'markt') return (st[ort.markt] || []).filter((b) => darfSicht(rechte, ort.markt, b)).map((b) => ({ name: b, markt: ort.markt, bereich: b }));
  return [];
}
/* Klartext für die Verwaltung: "sieht: Bäckerei in allen Märkten" */
export function rechteText(rechte) {
  const r = rechteKuerzen(rechte);
  if (!r.length) return 'sieht: nichts – noch kein Recht vergeben';
  if (r.some((x) => x.markt === null && x.bereich === null)) return 'sieht: alle Märkte mit allen Bereichen';
  const teile = [];
  for (const x of r.filter((y) => y.bereich === null)) teile.push('ganzen Markt ' + x.markt);
  for (const x of r.filter((y) => y.markt === null)) teile.push(x.bereich + ' in allen Märkten');
  const jeBereich = new Map();
  for (const x of r.filter((y) => y.markt !== null && y.bereich !== null)) {
    if (!jeBereich.has(x.bereich)) jeBereich.set(x.bereich, []);
    jeBereich.get(x.bereich).push(x.markt);
  }
  for (const [b, m] of jeBereich) teile.push(b + ' nur in ' + m.join(' und '));
  return 'sieht: ' + teile.join(' · ');
}
/* Raster der Verwaltung: Recht ein- oder ausschalten */
export function rechtUmschalten(rechte, markt, bereich) {
  const r = rechteRein(rechte), ziel = { markt: leer(markt) ? null : markt, bereich: leer(bereich) ? null : bereich };
  const da = r.some((x) => ortGleich(x, ziel));
  return da ? r.filter((x) => !ortGleich(x, ziel)) : [...r, ziel];
}
/* Zustand einer Rasterzelle: 'an' (selbst gesetzt), 'mit' (durch ein weiteres Recht abgedeckt), 'aus' */
export function rechtZustand(rechte, markt, bereich) {
  const r = rechteRein(rechte), ziel = { markt: leer(markt) ? null : markt, bereich: leer(bereich) ? null : bereich };
  if (r.some((x) => ortGleich(x, ziel))) return 'an';
  return r.some((x) => decktAb(x, ziel)) ? 'mit' : 'aus';
}

/* ---------- Seiten je Ebene (Vertrag). [id, Name, Gruppenkopf] ---------- */
const NAV = {
  alle: [['dash', 'Dashboard', 'Überblick'], ['ums', 'Umsatz und Ergebnis'], ['auff', 'Was auffällt'],
    ['per', 'Personal', 'Personal und Geld'], ['bew', 'Bewerber'], ['liq', 'Liquidität'],
    ['auf', 'Aufgaben', 'Arbeit in den Märkten'], ['neg', 'Negativer Bestand'], ['off', 'Offen und Nutzung'],
    ['trend', 'Trendartikel', 'Ware'], ['best', 'Bestand'], ['bev', 'Bevorratung'], ['scan', 'Scanquote']],
  markt: [['dash', 'Dashboard', 'Überblick'], ['kenn', 'Kennzahlen'], ['span', 'Spannenanalyse'], ['auff', 'Was auffällt'],
    ['auf', 'Aufgaben', 'Heute tun'], ['neg', 'Negativer Bestand'], ['wer', 'Werbung'], ['bev', 'Bevorratung'], ['dis', 'Dispo'],
    ['tf', 'Top und Flop', 'Ware'], ['best', 'Bestand'], ['scan', 'Scanquote'], ['off', 'Was ist offen']],
  bereich: [['dash', 'Dashboard', 'Überblick'], ['kenn', 'Kennzahlen'], ['span', 'Spannenanalyse'], ['auff', 'Was auffällt'],
    ['auf', 'Aufgaben', 'Heute tun'], ['neg', 'Negativer Bestand'], ['wer', 'Werbung'], ['bev', 'Bevorratung'], ['dis', 'Dispo'],
    ['tf', 'Top und Flop', 'Ware'], ['best', 'Bestand']]
};
export const HAUSNETZ = ['per', 'bew', 'liq'];          /* nur im Hausnetz, hier nur ein Hinweis */
export const EIGENE = ['dash', 'kal', 'benutzer', ...HAUSNETZ];   /* Seiten mit eigener Darstellung, nicht aus ls_seite */

export function seitenListe(ort, struktur, rolle) {
  const e = ebeneVon(ort), st = strukturRein(struktur);
  /* Dorfläden haben keine Bereiche und keine Werbung */
  const dorfladen = e === 'markt' && Object.prototype.hasOwnProperty.call(st, ort.markt) && !st[ort.markt].length;
  const liste = NAV[e].filter((n) => !(dorfladen && n[0] === 'wer')).map((n) => ({ id: n[0], name: n[1], kopf: n[2] || '' }));
  liste.push({ id: 'kal', name: 'Kalender', kopf: 'Kalender' });
  if (rolle === 'verwaltung') liste.push({ id: 'benutzer', name: 'Benutzer', kopf: 'Verwaltung' });
  return liste;
}
export function seiteGueltig(id, ort, struktur, rolle) {
  return seitenListe(ort, struktur, rolle).some((n) => n.id === id);
}

/* ---------- Zellen-Kennzeichen: ! rot, + grün, ~ gelb, # hervorgehoben ---------- */
const ZEICHEN = { '!': 'r', '+': 'g', '~': 'y', '#': 'h' };
export function zelle(t) {
  const s = t == null ? '' : String(t), c = s[0];
  if (c && Object.prototype.hasOwnProperty.call(ZEICHEN, c)) {
    /* "+3,2 %" ist ein grüner Wert, das Plus gehört zur Zahl und bleibt stehen */
    const rest = s.slice(1);
    if (c === '+' && /^\s*\d/.test(rest)) return { text: s, ton: 'g' };
    return { text: rest, ton: ZEICHEN[c] };
  }
  return { text: s, ton: '' };
}
export function ausrichtung(a) {
  return a === 'r' || a === 'right' ? 'r' : 'l';
}

/* ---------- Zahlen und Datum ---------- */
export function euro(n) {
  if (n == null || isNaN(n)) return '–';
  return Math.round(Number(n)).toLocaleString('de-DE') + ' €';
}
export function euroKurz(n) {
  if (n == null || isNaN(n)) return '–';
  const x = Number(n);
  if (Math.abs(x) >= 1e6) return (x / 1e6).toFixed(2).replace('.', ',') + ' Mio.';
  if (Math.abs(x) >= 10000) return (x / 1000).toFixed(1).replace('.', ',') + ' T€';
  return Math.round(x).toLocaleString('de-DE') + ' €';
}
/* Abweichung zum Vorjahr in Prozent; Farbregel Umsatz: jedes Minus rot, bis +2 % neutral, darüber grün */
export function abweichung(wert, vorjahr) {
  if (wert == null || vorjahr == null || !Number(vorjahr)) return { text: '', ton: 'm', q: null };
  const q = (Number(wert) / Number(vorjahr) - 1) * 100;
  return { text: (q >= 0 ? '+' : '−') + Math.abs(q).toFixed(1).replace('.', ',') + ' %', ton: q < 0 ? 'r' : q <= 2 ? 'm' : 'g', q };
}
/* Balkenhöhen der Tage: Anteil am größten Wert (Umsatz oder Vorjahr) */
export function balken(tage) {
  const t = Array.isArray(tage) ? tage : [];
  const max = Math.max(1, ...t.map((x) => Math.max(Number(x.wert) || 0, Number(x.vorjahr) || 0)));
  return t.map((x) => ({
    tag: x.tag, wert: x.wert, vorjahr: x.vorjahr,
    h: Math.max(0, Math.min(100, (Number(x.wert) || 0) / max * 100)),
    v: x.vorjahr == null ? null : Math.max(0, Math.min(100, Number(x.vorjahr) / max * 100)),
    abw: abweichung(x.wert, x.vorjahr)
  }));
}
export function datumKurz(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
}
export function zeitraumText(von, bis) {
  const a = datumKurz(von), b = datumKurz(bis);
  if (a && b && a !== b) return a.slice(0, 6) + (a.slice(6) === b.slice(6) ? '' : a.slice(6)) + ' bis ' + b;
  return a || b || '';
}

/* ---------- Adresse: #einladung=<hash>, #neu=<hash> oder #s=<seite>&m=<markt>&b=<bereich> ---------- */
export function hashLesen(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  if (p.get('einladung')) return { art: 'einladung', token: p.get('einladung') };
  if (p.get('neu')) return { art: 'neu', token: p.get('neu') };
  return { art: 'ort', seite: p.get('s') || '', markt: p.get('m') || null, bereich: p.get('b') || null, da: p.has('s') || p.has('m') };
}
export function hashBauen(ort, seite) {
  const p = new URLSearchParams();
  p.set('s', seite || 'dash');
  if (ort && ort.markt) p.set('m', ort.markt);
  if (ort && ort.markt && ort.bereich) p.set('b', ort.bereich);
  return '#' + p.toString();
}
export function linkBauen(basis, art, linkHash) {
  return String(basis).replace(/\/+$/, '') + '/#' + (art === 'neu' ? 'neu' : 'einladung') + '=' + encodeURIComponent(linkHash);
}

/* ---------- Fehler der Datenbank einordnen ---------- */
export function fehlerArt(f) {
  if (!f) return '';
  const code = String(f.code || ''), status = Number(f.status || 0), text = String(f.message || f.msg || f || '').toLowerCase();
  if (code === '42501' || text.includes('kein zugriff')) return 'zugriff';
  if (code === 'PGRST202' || code === '42883' || status === 404 || text.includes('could not find the function')) return 'fehlt';
  if (code === 'PGRST301' || code === 'PGRST302' || code === 'PGRST303' || status === 401 || text.includes('jwt')) return 'sitzung';
  if (status === 429 || text.includes('rate limit')) return 'drossel';
  if (text.includes('failed to fetch') || text.includes('networkerror') || text.includes('load failed') || text.includes('failed to send')) return 'netz';
  return 'fehler';
}
export function fehlerText(f) {
  switch (fehlerArt(f)) {
    case 'zugriff': return 'Kein Zugriff auf diese Ansicht.';
    case 'fehlt': return 'Noch nicht angebunden – diese Daten folgen.';
    case 'sitzung': return 'Die Sitzung ist abgelaufen – bitte neu anmelden.';
    case 'drossel': return 'Zu viele Versuche – bitte einen Moment warten.';
    case 'netz': return 'Keine Verbindung zum Server – bitte Netz prüfen und erneut versuchen.';
    default: return 'Das hat nicht geklappt. Bitte erneut versuchen.';
  }
}
/* Anmeldefehler: nie verraten, ob es den Benutzer gibt */
export function anmeldeFehlerText(f) {
  const a = fehlerArt(f);
  if (a === 'netz') return fehlerText(f);
  if (a === 'drossel') return 'Zu viele Versuche – bitte einen Moment warten.';
  return 'Benutzername oder Passwort stimmt nicht.';
}
