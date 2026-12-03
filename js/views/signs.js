import { tx, getLang, esc } from '../i18n.js';
import { load } from '../data.js';

const CATS = [
  ['all', 'All', 'Vše'], ['warning', 'Warning', 'Výstražné'], ['priority', 'Priority', 'Přednostní'], ['prohibitory', 'Prohibitory', 'Zákazové'],
  ['mandatory', 'Mandatory', 'Příkazové'], ['info', 'Information', 'Informativní'], ['direction', 'Direction', 'Směrové'], ['addl', 'Additional', 'Dodatkové'],
  ['marking', 'Road markings', 'Vodorovné značení'], ['equipment', 'Equipment', 'Zařízení'],
];

export default async function mount(el) {
  const signs = await load('signs');
  let cat = 'all', q = '', mode = 'grid';
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function view() {
    const lang = getLang();
    const list = signs.filter((s) => (cat === 'all' || s.cat === cat) && (!q || norm(`${s.cs} ${s.en} ${s.c}`).includes(norm(q))));
    el.innerHTML = `
      <div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Road signs', 'Dopravní značky'))}</div>
      <div class="row"><h1 style="margin:0">🛑 ${esc(tx('Road signs & markings', 'Dopravní značky a značení'))}</h1><span class="sp"></span>
        <button class="btn pri" id="quiz">${esc(tx('Sign quiz', 'Kvíz značek'))}</button></div>
      <div class="row" style="margin:12px 0"><input type="search" id="q" placeholder="${esc(tx('Search name or code, e.g. “stop” or “B 20a”', 'Hledat název nebo kód, např. „stop“ nebo „B 20a“'))}" value="${esc(q)}">
        <span class="muted">${list.length}</span></div>
      <div class="chips" style="margin-bottom:14px">${CATS.map(([id, en, cs]) => `<button class="chip" data-cat="${id}" aria-pressed="${id === cat}">${esc(lang === 'cs' ? cs : en)}</button>`).join('')}</div>
      <div class="signs">${list.map((s) => `<div class="sign" data-i="${signs.indexOf(s)}" tabindex="0" role="button">
        <img loading="lazy" src="img/signs/${s.img}" alt="${esc(s.en)}"><small>${esc(s.c)}</small><b>${esc(lang === 'cs' ? s.cs : s.en)}</b></div>`).join('') || `<div class="empty">${esc(tx('Nothing found', 'Nic nenalezeno'))}</div>`}</div>
      <dialog id="dlg"><div class="in"></div></dialog>`;
    el.querySelector('#q').oninput = (e) => { q = e.target.value; const pos = e.target.selectionStart; view(); const n = el.querySelector('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    el.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { cat = b.dataset.cat; view(); });
    el.querySelector('#quiz').onclick = quiz;
    const dlg = el.querySelector('#dlg');
    const open = (i) => {
      const s = signs[i];
      dlg.querySelector('.in').innerHTML = `<img src="img/signs/${s.img}" alt=""><h2 style="margin-top:12px">${esc(s.cs)}</h2><p style="font-size:1.1rem">${esc(s.en)}</p>
        <p class="muted">${esc(tx('Code', 'Kód'))}: <b>${esc(s.c)}</b></p><form method="dialog"><button class="btn">${esc(tx('Close', 'Zavřít'))}</button></form>`;
      dlg.showModal();
    };
    el.querySelectorAll('.sign').forEach((d) => { d.onclick = () => open(d.dataset.i); d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(d.dataset.i); } }; });
  }

  function quiz() {
    const pool = signs.filter((s) => cat === 'all' || s.cat === cat);
    if (pool.length < 4) { cat = 'all'; return quiz(); }
    let n = 0, score = 0; const total = 10;
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const step = () => {
      if (n >= total) {
        el.innerHTML = `<div class="card result"><div class="big">${score}/${total}</div><p>${esc(tx('Sign quiz finished', 'Kvíz značek dokončen'))}</p>
          <button class="btn pri" id="again">${esc(tx('Again', 'Znovu'))}</button> <button class="btn" id="back">${esc(tx('Back to signs', 'Zpět na značky'))}</button></div>`;
        el.querySelector('#again').onclick = quiz; el.querySelector('#back').onclick = view; return;
      }
      const lang = getLang();
      const right = pick(pool);
      const opts = [right];
      while (opts.length < 4) { const o = pick(pool); if (!opts.some((x) => (lang === 'cs' ? x.cs : x.en) === (lang === 'cs' ? o.cs : o.en))) opts.push(o); }
      opts.sort(() => Math.random() - .5);
      el.innerHTML = `<div class="crumbs"><a href="#/learn/signs" id="exit">${esc(tx('Exit quiz', 'Ukončit kvíz'))}</a> · ${n + 1}/${total}</div>
        <div class="card qcard"><img class="qimg" style="max-height:220px" src="img/signs/${right.img}" alt=""><div class="qtext">${esc(tx('What does this sign mean?', 'Co znamená tato značka?'))}</div>
        <div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${'ABCD'[i]}</span><span>${esc(lang === 'cs' ? o.cs : o.en)}</span></button>`).join('')}</div></div>`;
      el.querySelector('#exit').onclick = (e) => { e.preventDefault(); view(); };
      el.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
        const ok = opts[b.dataset.i] === right; if (ok) score++;
        el.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (opts[x.dataset.i] === right) x.classList.add('ok'); });
        if (!ok) b.classList.add('bad');
        n++; setTimeout(step, ok ? 700 : 1800);
      });
    };
    step();
  }

  view();
  return { onLang: view };
}
