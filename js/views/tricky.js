import { tx, L, esc, getLang } from '../i18n.js';
import { store } from '../store.js';
import { TRICKY, GROUPS } from '../tricky.js';

export default async function mount(el) {
  let g = 'all';
  const draw = () => {
    const list = TRICKY.filter((x) => g === 'all' || x.g === g);
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Tricky questions', 'Záludné otázky'))}</div>
      <h1>⚡ ${esc(tx('Tricky questions & traps', 'Záludné otázky a pasti'))}</h1>
      <p class="muted">${esc(tx('Patterns that cost most people points, collected from ministry statistics, driving schools and test sites, and checked against the traffic act. Then drill the tricky question set.', 'Vzorce, které lidi nejčastěji stojí body – ze statistik ministerstva, autoškol a testovacích webů, ověřeno podle zákona o silničním provozu. Pak si procvičte sadu záludných otázek.'))}</p>
      <div class="row" style="margin:12px 0"><button class="btn pri" id="drill">${esc(tx('Drill tricky questions', 'Procvičit záludné otázky'))}</button><a class="btn" href="#/test/theory/etest-tricky">${esc(tx('Tricky-only test', 'Test jen ze záludných'))}</a></div>
      <div class="chips" style="margin-bottom:14px"><button class="chip" data-g="all" aria-pressed="${g === 'all'}">${esc(tx('All', 'Vše'))}</button>${Object.entries(GROUPS).map(([k, v]) => `<button class="chip" data-g="${k}" aria-pressed="${g === k}">${v.icon} ${esc(L(v))}</button>`).join('')}</div>
      <div class="grid g2">${list.map((x) => `<div class="card"><span class="badge amber">${GROUPS[x.g].icon} ${esc(L(GROUPS[x.g]))}</span><h3 style="margin-top:8px">${esc(L(x.t))}</h3><p style="margin:0">${esc(L(x.r))}</p></div>`).join('')}</div>`;
    el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { g = b.dataset.g; draw(); });
    el.querySelector('#drill').onclick = () => { store.set('estudyTopic', 'tricky'); location.hash = '#/learn/study'; };
  };
  draw();
  return { onLang: draw };
}
