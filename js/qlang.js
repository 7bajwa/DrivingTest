// Question text in the current UI language. Czech originals come from data/questions.cs.json (keyed by question number).
import { getLang, esc } from './i18n.js';
import { loadOpt } from './data.js';

let cs = null;
export async function ensureLang() {
  if (getLang() === 'cs' && cs === null) cs = (await loadOpt('questions.cs')) || {};
}
export function qv(q) {
  const c = getLang() === 'cs' && cs ? cs[q.n] : null;
  return c ? { q: c.q, o: c.o, cs: true } : { q: q.q, o: q.o, cs: false };
}
export const hasCs = () => cs && Object.keys(cs).length > 0;

/** deterministic-ish shuffle of option indexes; returns array of original indexes */
export function perm(n, rnd = Math.random) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const imgTag = (q) => (q.img ? `<img class="qimg" loading="lazy" src="img/q/${q.img}" alt="">` : '');
export { esc };

/** shown in Czech mode while questions.cs.json is missing: the exam questions are English-only for now */
export const csBanner = () => {
  if (getLang() !== 'cs') return '';
  return hasCs()
    ? '<p class="muted" style="font-size:.85rem;margin:6px 0">ℹ️ České znění otázek je zpětný překlad z angličtiny – může se lišit od oficiálního znění u zkoušky.</p>'
    : '<div class="tip" style="margin:10px 0">ℹ️ Rozhraní, pravidla, značky a scénáře jsou česky. Testové otázky jsou zatím jen anglicky.</div>';
};
