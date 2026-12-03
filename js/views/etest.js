// E-test pages: learn overview, Czech keyword practice, and the mock-exam hub (#/test/etest).
import { tx, esc, getLang } from '../i18n.js';
import { store } from '../store.js';
import { load } from '../data.js';
import { loadEtest, CH } from '../etest.js';
import { grade } from './study.js';

const name = (t) => `${CH[t][0]} ${CH[t][getLang() === 'cs' ? 2 : 1]}`;

export default async function mount(el, [sub], { path }) {
  const bank = await loadEtest();
  const mocks = await load('mocks');
  const { qs, words, chapters } = bank;

  /** open the browser or trainer with a clean set of filters */
  const open = (mode, topic = 'all', kw = null) => {
    store.set('estudyTopic', topic); store.set('erange', 'all'); store.set('ekw', kw);
    location.hash = `#/learn/etest/${mode}`;
  };
  const note = () => `<p class="muted">${esc(tx('Source: “Věstník dopravy”, IS eTesty export of 8 October 2026. Czech is the official wording; the English text is a machine translation made for this app (“viewpoint vehicle” = the one you are looking out from).', 'Zdroj: „Věstník dopravy“, export IS eTesty z 8. 10. 2026. České znění je oficiální; anglický text je strojový překlad vytvořený pro tuto aplikaci.'))}</p>`;

  function overview() {
    const videos = qs.filter((q) => q.v).length;
    const tile = (mode, topic, ico, h, p) => `<button class="card tile" data-go="${mode}" data-topic="${topic}"><span class="ico">${ico}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></button>`;
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › E-test</div>
      <h1>🏛️ E-test</h1>${note()}
      <div class="grid g2">
        ${tile('browse', 'all', '📜', tx('All questions in order', 'Všechny otázky po pořadí'), tx(`${qs.length} questions, #1 to #${qs.length}, as in the PDF; filter by 10-page block to check them`, `${qs.length} otázek, #1 až #${qs.length}, jako v PDF; filtr po 10 stranách pro kontrolu`))}
        ${tile('study', 'all', '🧠', tx('Trainer (Anki-style)', 'Trenažér (jako Anki)'), tx('One by one with spaced repetition', 'Po jedné s opakováním v intervalech'))}
        ${tile('browse', 'video', '🎬', tx('Video situations', 'Videosituace'), tx(`${videos} questions with a video (streamed from etesty.md.gov.cz)`, `${videos} otázek s videem (přehrává se z etesty.md.gov.cz)`))}
        <a class="card tile" href="#/learn/etest/words"><span class="ico">🔑</span><h3>${esc(tx('Czech keywords', 'Klíčová slova'))}</h3><p>${esc(tx(`${words.length} words and phrases that keep coming back, with practice cards`, `${words.length} opakujících se slov a spojení s kartičkami`))}</p></a>
      </div>
      <h2 style="margin-top:20px">${esc(tx('Chapters', 'Kapitoly'))}</h2>
      <div class="grid g2">${chapters.map((c) => { const mine = qs.filter((q) => q.ch === c.n); return `<div class="card">
        <h3>${c.n}. ${esc(name(`e${c.n}`))}</h3><p class="muted" lang="cs" style="font-size:.85rem">${esc(c.cs)}</p>
        <p>${c.count} ${esc(tx('questions', 'otázek'))} · #${mine[0].n}–#${mine[mine.length - 1].n} · PDF ${esc(tx('pages', 'strany'))} ${c.from}–${c.to} · ${mine[0].p} b.</p>
        <div class="row"><button class="btn sm pri" data-go="study" data-topic="e${c.n}">${esc(tx('Study', 'Studovat'))}</button><button class="btn sm" data-go="browse" data-topic="e${c.n}">${esc(tx('Browse', 'Procházet'))}</button></div></div>`; }).join('')}</div>`;
    el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => open(b.dataset.go, b.dataset.topic));
  }

  function keywords() {
    const rows = words.map((w) => ({ w, hits: qs.filter((q) => q.kws.includes(w)) })).filter((r) => r.hits.length).sort((a, b) => b.hits.length - a.hits.length);
    const srs = store.get('ewsrs', {});
    const reverse = store.get('ewdir', false);
    const now = Date.now();
    const due = rows.filter((r) => srs[r.w.cs]?.due <= now), fresh = rows.filter((r) => !srs[r.w.cs]).slice(0, 20);
    el.innerHTML = `<div class="crumbs"><a href="#/learn/etest">E-test</a> › ${esc(tx('Keywords', 'Klíčová slova'))}</div>
      <h1>🔑 ${esc(tx('Czech keywords', 'Klíčová slova'))}</h1>
      <div class="row" style="margin:12px 0"><button class="btn pri" id="go" ${due.length + fresh.length ? '' : 'disabled'}>${esc(tx(`Practise (${due.length} due, ${fresh.length} new)`, `Procvičit (${due.length} k opakování, ${fresh.length} nových)`))}</button>
        <button class="chip" id="dir" aria-pressed="${reverse}">${esc(tx('English → Czech', 'Angličtina → čeština'))}</button>
        <input type="search" id="s" placeholder="${esc(tx('Search…', 'Hledat…'))}"></div>
      <div class="words">${rows.map((r) => `<div class="card word" data-t="${esc(`${r.w.cs} ${r.w.en}`.toLowerCase())}"><div><b lang="cs">${esc(r.w.cs)}</b><span class="muted" lang="en">${esc(r.w.en)}</span></div>
        <button class="btn sm" data-w="${r.w.i}" title="${esc(tx('Show questions', 'Zobrazit otázky'))}">${r.hits.length} ›</button></div>`).join('')}</div>`;
    el.querySelector('#dir').onclick = () => { store.set('ewdir', !reverse); keywords(); };
    el.querySelector('#s').oninput = (e) => { const s = e.target.value.toLowerCase(); el.querySelectorAll('.word').forEach((c) => { c.hidden = !c.dataset.t.includes(s); c.style.display = c.hidden ? 'none' : ''; }); };
    el.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => open('browse', 'all', Number(b.dataset.w)));
    el.querySelector('#go').onclick = () => {
      const queue = [...due, ...fresh];
      const next = (shown) => {
        const r = queue[0];
        if (!r) return keywords();
        const q = r.hits[0], example = [q.cz.q, ...q.cz.o].find((s) => r.w.rx.test(s));
        const english = [q.q, ...q.o][[q.cz.q, ...q.cz.o].indexOf(example)];
        el.innerHTML = `<div class="crumbs"><a href="#/learn/etest/words" id="stop">${esc(tx('End session', 'Ukončit'))}</a> · ${esc(tx(`${queue.length} left`, `zbývá ${queue.length}`))}</div>
          <div class="card flash"><div class="front" lang="${reverse ? 'en' : 'cs'}">${esc(reverse ? r.w.en : r.w.cs)}</div>
          ${shown ? `<h2 lang="${reverse ? 'cs' : 'en'}">${esc(reverse ? r.w.cs : r.w.en)}</h2><p lang="cs">${q.mark(example)}</p><p class="muted" lang="en">${esc(english)}</p>
            <div class="row" style="justify-content:center"><button class="btn" data-g="again">${esc(tx('Again', 'Znovu'))}</button><button class="btn pri" data-g="good">${esc(tx('Got it', 'Umím'))}</button></div>`
          : `<div style="margin-top:20px"><button class="btn pri" id="show">${esc(tx('Show meaning', 'Ukázat význam'))}</button></div>`}</div>`;
        el.querySelector('#stop').onclick = (e) => { e.preventDefault(); keywords(); };
        el.querySelector('#show')?.addEventListener('click', () => next(true));
        el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { srs[r.w.cs] = grade(srs[r.w.cs], b.dataset.g); store.set('ewsrs', srs); queue.shift(); next(false); });
      };
      next(false);
    };
  }

  function hub() {
    const f = mocks.format;
    const len = store.get('examLen', 50) === 25 ? 25 : 50;
    const hist = store.get('exams', []).filter((h) => String(h.key).startsWith('etest'));
    const last = (k) => [...hist].reverse().find((h) => h.key === k);
    const mistakes = Object.values(store.get('esrs', {})).filter((r) => r.lapses > 0).length;
    const pool = qs.filter((q) => q.d !== 'practice');
    el.innerHTML = `<div class="crumbs"><a href="#/test">${esc(tx('Test', 'Zkouška'))}</a> › E-test</div>
      <h1>🏛️ ${esc(tx('E-test mock exam', 'E-test – modelový test'))}</h1>${note()}
      <div class="card"><h3>${esc(tx('Exam format used here', 'Použitý formát zkoušky'))}</h3>
        <div class="chips" style="margin:6px 0 10px">${[[50, tx('50 questions · 60 min', '50 otázek · 60 min')], [25, tx('25 questions · 30 min (real exam)', '25 otázek · 30 min (jako u zkoušky)')]].map(([n, l]) => `<button class="chip" data-len="${n}" aria-pressed="${len === n}">${esc(l)}</button>`).join('')}</div>
        <p class="muted" style="margin:0;font-size:.9rem">${esc(tx(f.note_en, f.note_cs))}</p></div>
      <div class="grid g2" style="margin-top:14px">${[['etest-random', '🎲', tx('Random mock exam', 'Náhodný test'), tx(`A new draw every time from ${pool.length} questions`, `Pokaždé nový výběr z ${pool.length} otázek`)],
        ['etest-mistakes', '❌', tx('My e-test mistakes', 'Moje chyby z e-testu'), tx(`${mistakes} questions you got wrong come first`, `Nejdřív otázky s chybou (${mistakes})`)]]
        .map(([k, i, h, p]) => `<a class="card tile" href="#/test/theory/${k}"><span class="ico">${i}</span><h3>${esc(h)}</h3><p>${esc(p)}</p>${last(k) ? `<span class="badge ${last(k).passed ? 'green' : 'red'}">${last(k).pts}/${last(k).max}</span>` : ''}</a>`).join('')}</div>
      <h2 style="margin-top:20px">${esc(tx('Question pool by category', 'Otázky podle kategorií'))}</h2>
      <div class="grid g3">${chapters.filter((c) => c.d !== 'practice').map((c) => `<div class="card"><b>${esc(name(`e${c.n}`))}</b><p class="muted" style="margin:6px 0 0">${c.count} ${esc(tx('questions', 'otázek'))} · ${f.domains[c.d]} ${esc(tx('per paper', 'v písemce'))} × ${f.domainPoints[c.d]} b.</p></div>`).join('')}</div>`;
    el.querySelectorAll('[data-len]').forEach((b) => b.onclick = () => { store.set('examLen', Number(b.dataset.len)); hub(); });
  }

  const draw = path.startsWith('/test') ? hub : sub === 'words' ? keywords : overview;
  draw();
  return { onLang: draw };
}
