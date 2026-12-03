import { tx, esc, getLang } from '../i18n.js';
import { store } from '../store.js';
import { load, TOPICS } from '../data.js';
import { ensureLang, qv, perm, imgTag, qText, optText, withKw, setHtml } from '../qlang.js';
import { loadEtest, CH } from '../etest.js';
import { buildExam, getFormat } from '../examgen.js';
import { grade } from './study.js';

const pts = (q) => q.p || 1;
const examLen = () => (store.get('examLen', 50) === 25 ? 25 : 50);
const NAMES = { ...TOPICS, ...CH };
const topicName = (t) => (NAMES[t] ? NAMES[t][getLang() === 'cs' ? 2 : 1] : t);
const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default async function mount(el, [key]) {
  await ensureLang();
  const fmt = await getFormat();
  const mocks = await load('mocks');
  const LEN = examLen();
  const minutesFor = (n) => Math.round((n / fmt.paperSize) * 30);
  const saveKey = `exam:${key}:${LEN}`;
  const lastKey = `last:${key}`;              // last finished attempt; survives starting a new one or changing length
  let ex = store.get(saveKey, null);          // {nums, perms, ans, idx, end}
  const E = key.startsWith('etest');          // mocks drawn from the official e-test bank
  const qsAll = E ? (await loadEtest()).qs : await load('questions');
  const listHref = E ? '#/test/etest' : '#/test/theory';
  const srsKey = E ? 'esrs' : 'srs';
  let kwOpen = false;
  const byN = new Map(qsAll.map((q) => [q.n, q]));
  let timer = null;

  async function fresh() {
    const qs = await buildExam(/^\d+$/.test(key) ? Number(key) : key, LEN);
    ex = { nums: qs.map((q) => q.n), perms: qs.map((q) => perm(q.o.length)), ans: qs.map(() => null), idx: 0, end: Date.now() + minutesFor(qs.length) * 60000, done: false };
    store.set(saveKey, ex);
  }

  const introLine = () => { const max = (LEN / fmt.paperSize) * 50, pass = Math.ceil(max * fmt.passRatio); return tx(`${LEN} questions · ${minutesFor(LEN)} minutes · pass with ${pass} of ${max} points`, `${LEN} otázek · ${minutesFor(LEN)} minut · k úspěchu ${pass} z ${max} bodů`); };
  function intro() {
    ex = store.get(saveKey, null);
    const resume = ex && !ex.done && ex.end > Date.now();
    const last = store.get(lastKey, null);
    const title = /^\d+$/.test(key) ? `${tx('Mock exam', 'Modelový test')} ${Number(key) + 1}` : ({ random: tx('Random exam', 'Náhodný test'), tricky: tx('Tricky questions', 'Záludné otázky'), mistakes: tx('My mistakes', 'Moje chyby'), 'etest-random': tx('E-test random mock', 'E-test – náhodný test'), 'etest-mistakes': tx('E-test: my mistakes', 'E-test – moje chyby') }[key] || key);
    el.innerHTML = `<div class="crumbs"><a href="${listHref}">${esc(E ? 'E-test' : tx('Theory exam', 'Teoretická zkouška'))}</a> › ${esc(title)}</div>
      <div class="card result"><h1>${esc(title)}</h1>
        <p>${esc(introLine())}</p>
        <p class="muted">${esc(tx('You can jump between questions and change answers until you finish. The timer keeps running if you reload the page.', 'Mezi otázkami můžete přeskakovat a odpovědi měnit až do ukončení. Časovač běží dál, i když stránku obnovíte.'))}</p>
        <div class="row" style="justify-content:center">
          ${resume ? `<button class="btn pri" id="resume">${esc(tx('Resume unfinished exam', 'Pokračovat v rozpracovaném testu'))}</button>` : ''}
          <button class="btn ${resume ? '' : 'pri'}" id="start">${esc(tx(resume ? 'Start a new one' : 'Start exam', resume ? 'Začít nový' : 'Začít test'))}</button>
          ${last ? `<button class="btn" id="review">${esc(tx('Review last attempt', 'Prohlédnout poslední pokus'))}</button>` : ''}</div></div>`;
    el.querySelector('#start').onclick = async () => { await fresh(); run(); };
    el.querySelector('#resume')?.addEventListener('click', run);
    el.querySelector('#review')?.addEventListener('click', () => { ex = last; finish(); window.scrollTo(0, 0); });
  }

  function run() {
    clearInterval(timer);
    const total = ex.nums.length;
    const paint = () => {
      const i = ex.idx, q = byN.get(ex.nums[i]), v = qv(q), p = ex.perms[i];
      const left = Math.max(0, Math.round((ex.end - Date.now()) / 1000));
      setHtml(el, `
        <div class="examtop"><b>${i + 1}/${total}</b><span class="badge">${esc(topicName(q.t))}</span><span class="badge ${pts(q) === 4 ? 'red' : ''}">${pts(q)} ${esc(tx(pts(q) === 1 ? 'pt' : 'pts', pts(q) === 1 ? 'b.' : 'b.'))}</span><span class="sp"></span>
          <span class="timer ${left < 300 ? 'low' : ''}" id="tm">⏱ ${fmtTime(left)}</span><button class="btn sm pri" id="finish">${esc(tx('Finish', 'Ukončit'))}</button></div>
        <div class="card qcard">${withKw(q, `${imgTag(q)}${qText(q, v)}
          <div class="opts">${p.map((oi, k) => `<button class="opt ${ex.ans[i] === oi ? 'sel' : ''}" data-k="${k}"><span class="l">${'ABC'[k]}</span>${optText(q, v, oi)}</button>`).join('')}</div>`, !kwOpen)}</div>
        <div class="sticky-actions"><button class="btn" id="prev" ${i === 0 ? 'disabled' : ''}>‹ ${esc(tx('Previous', 'Předchozí'))}</button>
          <button class="btn pri" id="next" ${i === total - 1 ? 'disabled' : ''}>${esc(tx('Next', 'Další'))} ›</button></div>
        <div class="qnav" style="margin-top:14px">${ex.nums.map((_, j) => `<button class="${ex.ans[j] != null ? 'done' : ''} ${j === i ? 'cur' : ''}" data-j="${j}">${j + 1}</button>`).join('')}</div>`);
      el.querySelector('.kw details')?.addEventListener('toggle', (e) => { kwOpen = e.target.open; });
      el.querySelectorAll('.opt').forEach((b) => b.onclick = () => { ex.ans[i] = p[Number(b.dataset.k)]; store.set(saveKey, ex); paint(); });
      el.querySelector('#prev').onclick = () => { ex.idx--; store.set(saveKey, ex); paint(); window.scrollTo(0, 0); };
      el.querySelector('#next').onclick = () => { ex.idx++; store.set(saveKey, ex); paint(); window.scrollTo(0, 0); };
      el.querySelectorAll('[data-j]').forEach((b) => b.onclick = () => { ex.idx = Number(b.dataset.j); store.set(saveKey, ex); paint(); window.scrollTo(0, 0); });
      el.querySelector('#finish').onclick = () => {
        const open = ex.ans.filter((a) => a == null).length;
        if (!open || confirm(tx(`${open} questions are unanswered. Finish anyway?`, `Nezodpovězených otázek: ${open}. Opravdu ukončit?`))) finish();
      };
    };
    paint();
    timer = setInterval(() => {
      const left = Math.round((ex.end - Date.now()) / 1000);
      const tm = el.querySelector('#tm');
      if (tm) { tm.textContent = `⏱ ${fmtTime(Math.max(0, left))}`; tm.classList.toggle('low', left < 300); }
      if (left <= 0) { clearInterval(timer); finish(); }
    }, 1000);
  }

  function finish() {
    clearInterval(timer);
    const qs = ex.nums.map((n) => byN.get(n));
    let got = 0, max = 0; const wrong = [], byTopic = {};
    const srs = store.get(srsKey, {});
    qs.forEach((q, i) => {
      const ok = ex.ans[i] === q.a; max += pts(q); if (ok) got += pts(q);
      const t = (byTopic[q.t] ??= { ok: 0, n: 0 }); t.n++; if (ok) t.ok++;
      if (!ok) { wrong.push(i); if (!ex.done) srs[q.n] = grade(srs[q.n], 'again'); }
    });
    if (!ex.done) store.set(srsKey, srs);
    const passPts = Math.ceil(max * fmt.passRatio);
    const score = got, passed = score >= passPts;
    const situationsMissed = qs.filter((q, i) => q.d === 'situations' && ex.ans[i] !== q.a).length;
    if (!ex.done) {
      ex.done = true; store.set(saveKey, ex); store.set(lastKey, ex);
      const hist = store.get('exams', []);
      hist.push({ key, pts: score, max, pct: Math.round((score / max) * 100), passed, at: Date.now(), wrong: wrong.map((i) => qs[i].n) });
      store.set('exams', hist.slice(-60));
    }
    const view = () => {
      el.innerHTML = `<div class="card result"><div class="big ${passed ? 'pass' : 'fail'}">${score} / ${max}</div>
        <h2>${passed ? '✅ ' + esc(tx('Passed', 'Splněno')) : '❌ ' + esc(tx('Not passed', 'Nesplněno'))}</h2>
        <p class="muted">${esc(tx(`${qs.length - wrong.length} of ${qs.length} correct · ${passPts} points needed · ${max - score} points lost (max ${max - passPts} allowed)`, `${qs.length - wrong.length} z ${qs.length} správně · potřeba ${passPts} bodů · ztraceno ${max - score} b. (povoleno nejvýše ${max - passPts})`))}</p>
        ${situationsMissed >= 2 * (qs.length / fmt.paperSize) ?`<p class="fail"><b>${esc(tx('Traffic situations are worth 4 points each – missing too many of them fails the exam on its own.', 'Dopravní situace jsou za 4 body – příliš mnoho chyb v nich samo o sobě znamená neúspěch.'))}</b></p>` : ''}
        <div class="row" style="justify-content:center"><button class="btn pri" id="retry">${esc(tx('Retake', 'Opakovat'))}</button>
          <a class="btn" href="#/test/theory/${E ? 'etest-mistakes' : 'mistakes'}">${esc(tx('Practise my mistakes', 'Procvičit chyby'))}</a><a class="btn" href="${listHref}">${esc(tx('All tests', 'Všechny testy'))}</a></div></div>
        <h2 style="margin-top:20px">${esc(tx('By topic', 'Podle témat'))}</h2>
        <div class="grid g3">${Object.entries(byTopic).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([t, r]) => `<div class="card"><b>${esc((NAMES[t]?.[0] || '') + ' ' + topicName(t))}</b>
          <div class="bar" style="margin:8px 0"><i style="width:${(r.ok / r.n) * 100}%"></i></div><span class="muted">${r.ok}/${r.n}</span></div>`).join('')}</div>
        <h2 style="margin-top:20px">${esc(tx('Review', 'Přehled'))} (${wrong.length} ${esc(tx('wrong', 'špatně'))})</h2>
        <div class="feed">${(wrong.length ? wrong : []).map((i) => { const q = qs[i], v = qv(q), p = ex.perms[i];
          return `<div class="card qcard"><div class="meta"><span class="badge">${esc(topicName(q.t))}</span><span>#${q.n}${E ? ` · ${q.id}` : ''}</span></div>${withKw(q, `${imgTag(q)}${qText(q, v, true)}
            <div class="opts">${p.map((oi, k) => `<div class="opt ${oi === q.a ? 'ok' : oi === ex.ans[i] ? 'bad' : ''}"><span class="l">${'ABC'[k]}</span>${optText(q, v, oi, true)}</div>`).join('')}</div>
            ${ex.ans[i] == null ? `<span class="badge amber">${esc(tx('not answered', 'bez odpovědi'))}</span>` : ''}`)}</div>`; }).join('') || `<div class="empty">🎉 ${esc(tx('Perfect – no mistakes!', 'Výborně – žádné chyby!'))}</div>`}</div>`;
      el.querySelector('#retry').onclick = () => { intro(); window.scrollTo(0, 0); };
    };
    view();
  }

  const render = async () => { await ensureLang(); if (el.querySelector('.examtop')) return run(); if (el.querySelector('.big')) return finish(); intro(); };
  if (ex?.done && !store.get(lastKey, null)) store.set(lastKey, ex); // attempts finished before lastKey existed
  intro();
  return { cleanup: () => clearInterval(timer), onLang: render };
}
