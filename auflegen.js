/* Leitstand – Bäckerei: Anzeige des Auflegeplans (baeckerei.html?markt=…#auflegen). Rechenweg: auflegeplan.js. Nur lesend.
   Abgehakt wird nur im Browser dieses Tablets (localStorage ls_auflegen_<Markt>_<Datum>). */
import { berechnePlan, tagWahl, tagHinweis, wochentag, ladeFenster, WOCHEN } from "./auflegeplan.js";
import { berlinNow } from "./baeckerei.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kurzDatum = iso => `${iso.slice(8)}.${iso.slice(5, 7)}.`, datum = iso => kurzDatum(iso) + iso.slice(0, 4);
const plusEins = iso => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const VORSATZ = "ls_auflegen_", FRIST = 25000;
let ort = null, markt = null, holen = null, zeilen = null, geladen = "", tage = [], tag = "", heute = "", vorwahl = "", nr = 0, uhr = null;

/* ---- Haken: gehen nur auf diesem Tablet, ohne Speicher gelten sie bis zum Neuladen ---- */
let haken = new Set();
const schluessel = () => `${VORSATZ}${markt}_${tag}`;
function hakenLesen() {
  haken = new Set();
  try {
    haken = new Set(JSON.parse(localStorage.getItem(schluessel()) || "[]"));
    for (const k of Object.keys(localStorage)) if (k.startsWith(VORSATZ) && k.slice(-10) < heute) localStorage.removeItem(k);      // Vergangenes aufräumen
  } catch (_) { /* gesperrter Speicher */ }
}
function hakenMerken() { try { localStorage.setItem(schluessel(), JSON.stringify([...haken])); } catch (_) { /* gesperrter Speicher */ } }

/* ---- Einstieg ---- */
export function auflegenZeigen(o) {
  if (markt !== o.markt) { zeilen = null; ort = o.ort; ort.innerHTML = ""; }
  ({ ort, markt } = o); holen = o.laden;
  tageSetzen();
  clearInterval(uhr); uhr = setInterval(() => { if (ort.hidden || document.hidden) return; const j = berlinNow(); if (j.dateISO !== heute || tagWahl(j.dateISO, j.hour).vorwahl !== vorwahl) { tageSetzen(); laden(); } }, 30000);      // Tablet liegt über Nacht oder über 10 Uhr hinaus offen
  laden();
}
export function auflegenVerlassen() { clearInterval(uhr); nr++; }
/* Der angetippte Tag bleibt beim Neuladen und bei der Zurück-Taste (history.state), aber nur am selben Tag und auf derselben Seite der 10-Uhr-Grenze. Sonst gilt die Vorwahl. */
function tageSetzen() {
  const j = berlinNow(), w = tagWahl(j.dateISO, j.hour), s = history.state;
  heute = j.dateISO; vorwahl = w.vorwahl; tage = w.tage; tag = s && s.am === heute && s.vor === vorwahl && tage.includes(s.tag) ? s.tag : vorwahl;
}
function tagWaehlen(t) {
  tag = t; try { history.replaceState({ tag, am: heute, vor: vorwahl }, ""); } catch (_) { /* dann gilt nach dem Neuladen die Vorwahl */ }
  zeichnen();
}
async function laden() {
  const n = ++nr;
  if (zeilen && geladen === heute) return zeichnen();
  zeilen = null;
  ort.innerHTML = `<div class="bk-karte bk-hinweis">Der Auflegeplan wird geladen ...</div>`;
  try {
    const frist = new Promise((_, r) => setTimeout(() => r(new Error("Der Server antwortet nicht.")), FRIST));
    const z = await Promise.race([holen(markt, ladeFenster(heute), tage.map(wochentag)), frist]);
    if (n !== nr) return;
    zeilen = z || []; geladen = heute; zeichnen();
  } catch (e) {
    if (n !== nr) return;
    fehler("Der Auflegeplan konnte nicht geladen werden.", /fetch|network|load failed/i.test(String(e.message || e)) ? "Keine Verbindung. Bitte prüfen Sie das WLAN." : String(e.message || e));
  }
}
function fehler(titel, text) {
  ort.innerHTML = `<div class="bk-karte bk-hinweis fehler" role="alert"><b>${esc(titel)}</b><br>${esc(text)}<br><button class="bk-knopf" id="alNeu">Erneut versuchen</button></div>`;
  ort.querySelector("#alNeu").onclick = () => { zeilen = null; laden(); };
}

/* ---- Anzeige ---- */
const bleche = n => n === 1 ? "1 Blech" : n + " Bleche";
const anrede = t => t === heute ? "Heute" : t === plusEins(heute) ? "Morgen" : "Nächster Verkaufstag";
function zeichnen() {
  const wahl = `<div class="al-tage" role="group" aria-label="Tag">${tage.map(t => `<button class="al-tag" data-tag="${t}" aria-pressed="${t === tag}"><small>${anrede(t)}</small>${wochentag(t)}, ${kurzDatum(t)}</button>`).join("")}</div>`;
  const kopf = `<h1 class="al-titel">Auflegen für ${wochentag(tag)}, ${datum(tag)}</h1>`;
  const anTage = () => ort.querySelectorAll("[data-tag]").forEach(b => b.onclick = () => tagWaehlen(b.dataset.tag));
  let p;
  try { p = berechnePlan({ rows: zeilen, markt, zielISO: tag, heuteISO: heute }); } catch (e) { p = { ok: false, grund: String(e.message || e) + "." }; }
  if (!p.ok) {
    fehler("Für diesen Tag gibt es keinen Auflegeplan.", p.grund + " Bitte melden Sie das der Marktleitung.");
    ort.insertAdjacentHTML("afterbegin", wahl + kopf); return anTage();
  }
  hakenLesen();
  const zeile = (a, zusatz) => `<label class="al-art"><strong>${a.menge ?? a.bedarf}</strong><span>${esc(a.name)}${zusatz ? `<small>${zusatz}</small>` : ""}</span><input type="checkbox" data-nr="${esc(a.nr)}"></label>`;
  const block = (key, farbe, titel, klein, artikel) => `<section class="al-block bp-${farbe}" data-block="${key}"><label class="al-kopf"><span class="al-name">${titel}</span><span class="al-klein">${klein}</span><input type="checkbox" data-alle aria-label="${titel} fertig"></label><div class="al-liste">${artikel}</div></section>`;
  const hinweis = tagHinweis(tag);
  ort.innerHTML = wahl + kopf + (hinweis ? `<div class="al-hinweis">${esc(hinweis)}</div>` : "")
    + `<p class="al-summe"><b>${bleche(p.bleche)}</b> <span>reichen bis 12 Uhr</span> <span id="alStand" role="status"></span></p>`
    + p.programme.map(g => block(g.key, g.key, g.stueckweise ? `${g.name}, nur Stück` : `${bleche(g.bleche)} ${g.name}`, g.stueckweise ? `${g.stueck} Stück, kein volles Blech` : `${g.stueck} Stück`, g.artikel.map(a => zeile(a, a.plaetze > 1 ? `zählt doppelt, ${g.jeBlech / a.plaetze} passen auf ein Blech` : "")).join(""))).join("")
    + (p.partykranz ? block("partykranz", "brot", "Partykranz extra", "einzeln", zeile(p.partykranz)) : "")
    + (p.einzeln.length ? block("einzeln", "croissants", "Einzeln backen", "nur Stück", p.einzeln.map(a => zeile(a)).join("")) : "")
    + (p.auftau.length ? block("auftau", "auftau", "Nur auftauen", "einzelne Stück, kein Blech", p.auftau.map(a => zeile(a)).join("")) : "")
    + (p.pruefen.length ? `<section class="al-pruefen"><h2>Bitte selbst prüfen</h2><p>Diese Ware wird verkauft, ist hier aber noch nicht eingeordnet. Sie ist oben nicht mitgerechnet.</p><ul>${p.pruefen.map(a => `<li>${esc(a.name)}: sonst etwa ${a.bedarf} Stück</li>`).join("")}</ul></section>` : "")
    + `<p class="al-fuss">Durchschnitt der Verkäufe vor 12 Uhr an ${p.wochen.length === 1 ? "einem Tag" : p.wochen.length + " Tagen"} (${esc(p.tag)}), Kalenderwochen ${[...p.wochen].reverse().map(w => w.woche).join(", ")}${p.wochen.length < WOCHEN ? ". Üblich sind acht Wochen, es fehlen Daten" : ""}. Danach auf volle Bleche gebracht: 12 Stück je Blech, Baguettes 5, Laugenkranz 6. Verkaufen wir am ganzen Tag weniger als ein Blech, steht hier nur die Stückzahl.${p.ausgelassen.length ? ` Nicht mitgezählt: ${p.ausgelassen.map(a => kurzDatum(a.datum)).join(", ")} (Feiertag, Heiligabend oder Silvester).` : ""}</p>
      <p class="al-fuss"><b>Vor Feiertagen und bei Aktionen bitte anpassen.</b> Ab 11 Uhr gilt „Backen“: um 11 Uhr für bis 16 Uhr und um 15 Uhr für bis Ladenschluss.</p>`;
  anTage();
  const abgleichen = () => {
    ort.querySelectorAll("[data-nr]").forEach(i => { i.checked = haken.has(i.dataset.nr); i.closest(".al-art").classList.toggle("fertig", i.checked); });
    let offen = 0;
    ort.querySelectorAll("[data-block]").forEach(b => {
      const l = [...b.querySelectorAll("[data-nr]")], alle = l.every(i => i.checked); b.querySelector("[data-alle]").checked = alle; b.classList.toggle("fertig", alle);
      const g = p.programme.find(x => x.key === b.dataset.block); if (g && !alle) offen += g.bleche;
    });
    ort.querySelector("#alStand").textContent = !haken.size ? "" : offen ? `· noch ${bleche(offen)} offen` : "· alle Bleche fertig";
  };
  ort.querySelectorAll("[data-nr]").forEach(i => i.onchange = () => { if (i.checked) haken.add(i.dataset.nr); else haken.delete(i.dataset.nr); hakenMerken(); abgleichen(); });
  ort.querySelectorAll("[data-alle]").forEach(i => i.onchange = () => { i.closest("[data-block]").querySelectorAll("[data-nr]").forEach(x => { if (i.checked) haken.add(x.dataset.nr); else haken.delete(x.dataset.nr); }); hakenMerken(); abgleichen(); });
  abgleichen();
}
