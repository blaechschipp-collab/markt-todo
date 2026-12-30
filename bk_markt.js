/* Leitstand – Bäckerei: Markt aus der Adresse und Markt-Schild im Kopf, gemeinsam für baeckerei.html und backen.html.
   Benedikt 30.12.2026 15:41: "Es muss dann immer deutlich angezeigt werden in welchem Markt man sich befindet."
   Der Markt steht nur in der Adresse (?markt=…). Gewechselt wird immer über die Marktwahl auf baeckerei.html, es gibt keinen zweiten Weg. */
export const MAERKTE = ["Billigheim-Ingenheim", "Steinfeld"];                 /* nur diese beiden haben einen SB-Backshop */
const kuerzel = m => m.split("-").map(t => t[0]).join("");                    /* BI und S: Unterschied nicht nur über die Farbe */
export const klasse = m => "markt-" + (MAERKTE.indexOf(m) + 1);
export function marktAusAdresse() { const m = new URLSearchParams(location.search).get("markt"); return MAERKTE.includes(m) ? m : null; }
export const adresse = (m, anker) => "baeckerei.html" + (m ? "?markt=" + encodeURIComponent(m) : "") + (anker ? "#" + anker : "");
export const zeichen = m => `<span class="bk-mz" aria-hidden="true">${kuerzel(m)}</span>`;
/* m = null blendet das Schild aus */
export function schild(el, m) {
  el.hidden = !m;
  el.className = "bk-markt " + (m ? klasse(m) : "");
  el.innerHTML = m ? `${zeichen(m)}<span class="bk-mn"><small>Sie sind im Markt</small><b>${m}</b></span><a class="bk-mw" href="${adresse()}">Markt wechseln</a>` : "";
}
