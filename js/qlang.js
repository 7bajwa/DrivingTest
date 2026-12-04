// Question rendering in the header language(s): official Czech (q.cz), English translation (q.q / q.o), explanations.
import { getLang, isBoth, langOn, tx, esc } from './i18n.js';
import { loadOpt } from './data.js';

/** question text in the interface language */
export const qv = (q) => (getLang() === 'cs' ? q.cz : { q: q.q, o: q.o });
const alt = (q) => (getLang() === 'cs' ? { q: q.q, o: q.o, lang: 'en' } : { ...q.cz, lang: 'cs' });
const bi = (main, second, lang) => esc(main) + (isBoth() && second && second !== main ? `<span class="altsub" lang="${lang}">${esc(second)}</span>` : '');

/** deterministic-ish shuffle of option indexes; returns array of original indexes */
export function perm(n, rnd = Math.random) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const imgTag = (q) => {
  if (q.v) return `<video class="qimg qvid" controls playsinline muted preload="none" poster="${q.src || ''}" src="${q.v}"></video><a class="vlink muted" href="${q.vp}" target="_blank" rel="noopener">▶ etesty.md.gov.cz</a>`;
  return q.src ? `<img class="qimg" loading="lazy" src="${q.src}" alt="">` : '';
};
export const qText = (q) => { const a = alt(q); return `<div class="qtext">${bi(qv(q).q, a.q, a.lang)}</div>`; };
export const optText = (q, i) => { const a = alt(q); return `<span class="otext">${q.oi ? `<img class="optimg" loading="lazy" src="${q.oi[i]}" alt="">` : ''}<span>${bi(qv(q).o[i], a.o[i], a.lang)}</span></span>`; };
/** option list container; picture answers sit side by side */
export const optsBox = (q, html) => `<div class="opts${q.oi ? ' pics' : ''}">${html}</div>`;
/** puts the question's Czech keywords beside it, closed until asked for */
export const withKw = (q, html) => (!q.kws.length ? html : `<div class="qkw"><div class="qmain">${html}</div>
  <aside class="kw"><details data-n="${q.n}"><summary>🔑 ${esc(tx('Keywords', 'Slovíčka'))} (${q.kws.length})</summary>
  <dl>${q.kws.map((w) => `<dt lang="cs">${esc(w.cs)}</dt>${langOn('en') ? `<dd lang="en">${esc(w.en)}</dd>` : ''}`).join('')}</dl></details></aside></div>`);

export const whyBox = (q) => `<div class="why"><button class="btn sm" data-explain="${q.n}" aria-expanded="false">💡 ${esc(tx('Show explanation', 'Ukázat vysvětlení'))}</button><div class="explain" hidden></div></div>`;
export async function openWhy(btn) {
  btn.setAttribute('aria-expanded', 'true');
  const x = (await loadOpt('etest.explain'))?.[btn.dataset.explain]; // [en, cs]
  if (btn.getAttribute('aria-expanded') !== 'true') return;
  const box = btn.nextElementSibling, [main, second, lang] = getLang() === 'cs' ? [x?.[1], x?.[0], 'en'] : [x?.[0], x?.[1], 'cs'];
  box.innerHTML = x ? bi(main, second, lang) : esc(tx('The explanation could not be loaded.', 'Vysvětlení se nepodařilo načíst.'));
  box.hidden = false;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-explain]');
  if (!b) return;
  if (b.getAttribute('aria-expanded') !== 'true') return void openWhy(b);
  b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.hidden = true;
});

/** like innerHTML =, but for the same question a video keeps its position and open panels stay open */
export function setHtml(el, html) {
  const old = el.querySelector('video'), playing = old && !old.paused;
  const kw = el.querySelector('.kw details[open]')?.dataset.n;
  const why = el.querySelector('[data-explain][aria-expanded=true]')?.dataset.explain;
  el.innerHTML = html;
  const nu = el.querySelector('video');
  if (old && nu && old.getAttribute('src') === nu.getAttribute('src')) { nu.replaceWith(old); if (playing) old.play().catch(() => {}); }
  if (kw) { const d = el.querySelector(`.kw details[data-n="${kw}"]`); if (d) d.open = true; }
  if (why) { const b = el.querySelector(`[data-explain="${why}"]`); if (b) openWhy(b); }
}
export { esc };
