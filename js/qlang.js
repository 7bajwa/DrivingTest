// Question text in the current UI language. Czech originals come from data/questions.cs.json (keyed by question number).
import { getLang, esc } from './i18n.js';
import { loadOpt } from './data.js';

let cs = null;
export async function ensureLang() {
  if (getLang() === 'cs' && cs === null) cs = (await loadOpt('questions.cs')) || {};
}
export function qv(q) {
  // e-test questions carry the official Czech text themselves (q.cz); their q.n numbers are a separate series
  const c = getLang() !== 'cs' ? null : q.cz || (cs ? cs[q.n] : null);
  return c ? { q: c.q, o: c.o, cs: true } : { q: q.q, o: q.o, cs: false };
}
export const hasCs = () => cs && Object.keys(cs).length > 0;

/** deterministic-ish shuffle of option indexes; returns array of original indexes */
export function perm(n, rnd = Math.random) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const imgTag = (q) => {
  const src = q.src || (q.img ? `img/q/${q.img}` : '');
  if (q.v) return `<video class="qimg qvid" controls playsinline muted preload="none" poster="${src}" src="${q.v}"></video><a class="vlink muted" href="${q.vp}" target="_blank" rel="noopener">▶ etesty.md.gov.cz</a>`;
  return src ? `<img class="qimg" loading="lazy" src="${src}" alt="">` : '';
};
// `learn` adds the keyword highlights and, in English, the Czech original underneath (e-test only)
const czLine = (q, s) => `<span class="czsub" lang="cs">${q.mark(s)}</span>`;
const bi = (q, v, main, czText, learn) => (!learn || !q.cz ? esc(main) : v.cs ? q.mark(main) : esc(main) + (czText ? czLine(q, czText) : ''));
export const qText = (q, v, learn) => `<div class="qtext">${bi(q, v, v.q, q.cz?.q, learn)}</div>`;
export const optText = (q, v, i, learn) => `<span class="otext">${q.oi ? `<img class="optimg" loading="lazy" src="${q.oi[i]}" alt="">` : ''}${bi(q, v, v.o[i], q.cz?.o[i], learn)}</span>`;
/** puts the question's Czech keywords beside it; `folded` keeps them closed (during a mock exam) */
export const withKw = (q, html, folded) => (!q.cz || !q.kws.length ? html : `<div class="qkw"><div class="qmain">${html}</div>
  <aside class="kw"><details ${folded ? '' : 'open'}><summary>🔑 ${getLang() === 'cs' ? 'Klíčová slova' : 'Czech keywords'} (${q.kws.length})</summary>
  <dl>${q.kws.map((w) => `<dt lang="cs">${esc(w.cs)}</dt><dd lang="en">${esc(w.en)}</dd>`).join('')}</dl></details></aside></div>`);
/** like innerHTML =, but a video that is on screen both before and after keeps its position */
export function setHtml(el, html) {
  const old = el.querySelector('video'), playing = old && !old.paused;
  el.innerHTML = html;
  const nu = el.querySelector('video');
  if (old && nu && old.getAttribute('src') === nu.getAttribute('src')) { nu.replaceWith(old); if (playing) old.play().catch(() => {}); }
}
export { esc };

/** shown in Czech mode while questions.cs.json is missing: the exam questions are English-only for now */
export const csBanner = () => {
  if (getLang() !== 'cs') return '';
  return hasCs()
    ? '<p class="muted" style="font-size:.85rem;margin:6px 0">ℹ️ České znění otázek je zpětný překlad z angličtiny – může se lišit od oficiálního znění u zkoušky.</p>'
    : '<div class="tip" style="margin:10px 0">ℹ️ Rozhraní, pravidla, značky a scénáře jsou česky. Testové otázky jsou zatím jen anglicky.</div>';
};
