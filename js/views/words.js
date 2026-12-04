// Czech keyword practice (#/learn/words): the list, search, and flashcards.
import { tx, esc } from '../i18n.js';
import { store } from '../store.js';
import { loadEtest } from '../etest.js';
import { grade } from './study.js';

export default async function mount(el) {
  const { qs, words } = await loadEtest();

  function keywords() {
    const rows = words.map((w) => ({ w, hits: qs.filter((q) => q.kws.includes(w)) })).filter((r) => r.hits.length).sort((a, b) => b.hits.length - a.hits.length);
    const srs = store.get('ewsrs', {});
    const reverse = store.get('ewdir', false);
    const now = Date.now();
    const due = rows.filter((r) => srs[r.w.cs]?.due <= now), fresh = rows.filter((r) => !srs[r.w.cs]).slice(0, 20);
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Keywords', 'Klíčová slova'))}</div>
      <h1>🔑 ${esc(tx('Czech keywords', 'Klíčová slova'))}</h1>
      <div class="row" style="margin:12px 0"><button class="btn pri" id="go" ${due.length + fresh.length ? '' : 'disabled'}>${esc(tx(`Practise (${due.length} due, ${fresh.length} new)`, `Procvičit (${due.length} k opakování, ${fresh.length} nových)`))}</button>
        <button class="chip" id="dir" aria-pressed="${reverse}">${esc(tx('English → Czech', 'Angličtina → čeština'))}</button>
        <input type="search" id="s" placeholder="${esc(tx('Search…', 'Hledat…'))}"></div>
      <div class="words">${rows.map((r) => `<div class="card word" data-t="${esc(`${r.w.cs} ${r.w.en}`.toLowerCase())}"><div><b lang="cs">${esc(r.w.cs)}</b><span class="muted" lang="en">${esc(r.w.en)}</span></div>
        <button class="btn sm" data-w="${r.w.i}" title="${esc(tx('Show questions', 'Zobrazit otázky'))}">${r.hits.length} ›</button></div>`).join('')}</div>`;
    el.querySelector('#dir').onclick = () => { store.set('ewdir', !reverse); keywords(); };
    el.querySelector('#s').oninput = (e) => { const s = e.target.value.toLowerCase(); el.querySelectorAll('.word').forEach((c) => { c.hidden = !c.dataset.t.includes(s); c.style.display = c.hidden ? 'none' : ''; }); };
    el.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => {
      store.set('estudyTopic', 'all'); store.set('ekw', Number(b.dataset.w));
      location.hash = '#/learn/browse';
    });
    el.querySelector('#go').onclick = () => {
      const queue = [...due, ...fresh];
      const next = (shown) => {
        const r = queue[0];
        if (!r) return keywords();
        const q = r.hits[0], example = [q.cz.q, ...q.cz.o].find((s) => r.w.rx.test(s));
        const english = [q.q, ...q.o][[q.cz.q, ...q.cz.o].indexOf(example)];
        el.innerHTML = `<div class="crumbs"><a href="#/learn/words" id="stop">${esc(tx('End session', 'Ukončit'))}</a> · ${esc(tx(`${queue.length} left`, `zbývá ${queue.length}`))}</div>
          <div class="card flash"><div class="front" lang="${reverse ? 'en' : 'cs'}">${esc(reverse ? r.w.en : r.w.cs)}</div>
          ${shown ? `<h2 lang="${reverse ? 'cs' : 'en'}">${esc(reverse ? r.w.cs : r.w.en)}</h2><p lang="cs">${esc(example)}</p><p class="muted" lang="en">${esc(english)}</p>
            <div class="row" style="justify-content:center"><button class="btn" data-g="again">${esc(tx('Again', 'Znovu'))}</button><button class="btn pri" data-g="good">${esc(tx('Got it', 'Umím'))}</button></div>`
          : `<div style="margin-top:20px"><button class="btn pri" id="show">${esc(tx('Show meaning', 'Ukázat význam'))}</button></div>`}</div>`;
        el.querySelector('#stop').onclick = (e) => { e.preventDefault(); keywords(); };
        el.querySelector('#show')?.addEventListener('click', () => next(true));
        el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { srs[r.w.cs] = grade(srs[r.w.cs], b.dataset.g); store.set('ewsrs', srs); queue.shift(); next(false); });
      };
      next(false);
    };
  }

  keywords();
  return { onLang: keywords };
}
