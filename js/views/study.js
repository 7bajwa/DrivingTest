import { tx, esc, getLang } from '../i18n.js';
import { load, TOPICS } from '../data.js';
import { store } from '../store.js';
import { qv, perm, imgTag, qText, optText, optsBox, withKw, whyBox, openWhy, setHtml } from '../qlang.js';
import { loadEtest, CH } from '../etest.js';

const DAY = 86400000;
const NAMES = { ...TOPICS, ...CH };
const topicName = (t) => (NAMES[t] ? NAMES[t][getLang() === 'cs' ? 2 : 1] : t);

/** SM-2-lite: wrong → back in 1 h (like the Anki deck settings), right → 1 d, then ×ease */
export function grade(rec, g) {
  const now = Date.now();
  const r = rec || { ivl: 0, ease: 2.3, reps: 0, lapses: 0 };
  if (g === 'again') { r.lapses++; r.reps = 0; r.ivl = 0; r.due = now + 3600000; r.ease = Math.max(1.3, r.ease - 0.2); }
  else {
    r.reps++;
    r.ivl = r.reps === 1 ? 1 : Math.max(r.ivl + 1, Math.round(r.ivl * r.ease * (g === 'easy' ? 1.3 : 1)));
    if (g === 'easy') r.ease += 0.1;
    r.due = now + r.ivl * DAY;
  }
  return r;
}

export default async function mount(el, [mode]) {
  const [bank, mocks] = await Promise.all([loadEtest(), load('mocks')]);
  const qs = bank.qs;
  const tricky = new Set(mocks.tricky);
  const meta = (q) => `<span class="badge">${esc(topicName(q.t))}</span>${tricky.has(q.n) ? `<span class="badge amber">⚡ ${esc(tx('tricky', 'záludná'))}</span>` : ''}<span>#${q.n} · ${q.id}</span>`;
  const srs = store.get('esrs', {});
  const stars = new Set(store.get('estars', []));
  let topic = store.get('estudyTopic', 'all');
  const saveSrs = () => store.set('esrs', srs);
  const saveStars = () => store.set('estars', [...stars]);

  const pool = () => qs.filter((q) => {
    if (topic === 'all') return true;
    if (topic === 'starred') return stars.has(q.n);
    if (topic === 'tricky') return tricky.has(q.n);
    if (topic === 'mistakes') return srs[q.n]?.lapses > 0;
    if (topic === 'images') return !!(q.src || q.oi);
    if (topic === 'video') return !!q.v;
    if (mocks.topics[topic]) return mocks.topics[topic].includes(q.n); // rules chapter, from "Practise this topic"
    return q.t === topic;
  });

  const filterBar = (extra = '') => `
    <div class="row" style="margin:12px 0"><select id="topic" aria-label="topic">
      ${[['all', tx('All topics', 'Všechna témata')], ['video', tx('🎬 With video', '🎬 S videem')], ['images', tx('🖼️ With picture', '🖼️ S obrázkem')], ['tricky', tx('⚡ Tricky questions', '⚡ Záludné otázky')], ['mistakes', tx('❌ My mistakes', '❌ Moje chyby')], ['starred', tx('⭐ Starred', '⭐ S hvězdičkou')],
         ...[...Object.keys(CH), ...(mocks.topics[topic] ? [topic] : [])].map((t) => [t, `${NAMES[t][0]} ${topicName(t)}`])].map(([v, l]) => `<option value="${v}" ${v === topic ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>${extra}</div>`;

  // ------------------------------------------------------------ study (Anki-like)
  let queue = [], cur = null, order = null, chosen = null, sessionStats = { right: 0, wrong: 0 };

  function buildQueue() {
    const now = Date.now();
    const p = pool();
    const due = p.filter((q) => srs[q.n] && srs[q.n].due <= now).sort((a, b) => srs[a.n].due - srs[b.n].due);
    const fresh = p.filter((q) => !srs[q.n]); // new cards keep the official order, 20 per session
    queue = [...due, ...fresh.slice(0, 20)];
    return { due: due.length, fresh: Math.min(20, fresh.length), later: p.filter((q) => srs[q.n] && srs[q.n].due > now).length };
  }

  function study() {
    const info = buildQueue();
    cur = null;
    sessionStats = { right: 0, wrong: 0 };
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Question trainer', 'Trenažér otázek'))}</div>
      <h1>🧠 ${esc(tx('Question trainer', 'Trenažér otázek'))}</h1>
      <p class="muted">${esc(tx('Pick an answer, then press Next. Right answers come back after 1 day, then later; wrong ones come back in about an hour.', 'Vyberte odpověď a stiskněte Další. Správné se vrátí za 1 den, pak za delší dobu; špatné zhruba za hodinu.'))}</p>
      ${filterBar()}
      <div class="card"><div class="stat">
        <div><b>${info.due}</b><span>${esc(tx('due now', 'k opakování'))}</span></div><div><b>${info.fresh}</b><span>${esc(tx('new today', 'nových'))}</span></div><div><b>${info.later}</b><span>${esc(tx('scheduled later', 'naplánováno'))}</span></div></div>
        <div class="row" style="margin-top:14px"><button class="btn pri" id="go" ${queue.length ? '' : 'disabled'}>${esc(tx('Start', 'Začít'))}</button>
        <button class="btn" id="reset">${esc(tx('Reset progress', 'Smazat pokrok'))}</button></div></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set('estudyTopic', topic); study(); };
    el.querySelector('#go').onclick = next;
    el.querySelector('#reset').onclick = () => { if (confirm(tx('Delete all study progress on this device?', 'Smazat veškerý pokrok v tomto zařízení?'))) { Object.keys(srs).forEach((k) => delete srs[k]); saveSrs(); study(); } };
  }

  function next() {
    cur = queue.shift();
    if (!cur) {
      el.innerHTML = `<div class="card result"><div class="big">🎉</div><h2>${esc(tx('Session finished', 'Hotovo'))}</h2>
        <p>${esc(tx(`Right: ${sessionStats.right} · Wrong: ${sessionStats.wrong}`, `Správně: ${sessionStats.right} · Špatně: ${sessionStats.wrong}`))}</p>
        <button class="btn pri" id="again">${esc(tx('Another round', 'Další kolo'))}</button> <a class="btn" href="#/learn">${esc(tx('Back', 'Zpět'))}</a></div>`;
      el.querySelector('#again').onclick = study; return;
    }
    order = perm(cur.o.length); chosen = null; paint();
  }

  function paint() {
    const done = chosen !== null;
    setHtml(el, `<div class="crumbs"><a href="#/learn" id="stop">${esc(tx('End session', 'Ukončit'))}</a> · ${esc(tx(`${queue.length} left`, `zbývá ${queue.length}`))}</div>
      <div class="card qcard">
        <div class="meta">${meta(cur)}<button class="starbtn ${stars.has(cur.n) ? 'on' : ''}" id="star" aria-label="star">★</button></div>
        ${withKw(cur, `${imgTag(cur)}${qText(cur)}
        ${optsBox(cur, order.map((oi, i) => `<button class="opt ${done ? (oi === cur.a ? 'ok' : (i === chosen ? 'bad' : '')) : ''}" data-i="${i}" ${done ? 'disabled' : ''}><span class="l">${'ABC'[i]}</span>${optText(cur, oi)}</button>`).join(''))}
        ${done ? `${whyBox(cur)}<div class="row"><span class="sp"></span>
          <button class="btn" data-g="again">${esc(tx('Again', 'Znovu'))}</button><button class="btn pri" data-g="good" id="nx">${esc(tx('Next ▶', 'Další ▶'))}</button><button class="btn" data-g="easy">${esc(tx('Easy', 'Snadné'))}</button></div>` : ''}`)}
      </div>`);
    el.querySelector('#stop').onclick = (e) => { e.preventDefault(); study(); };
    el.querySelector('#star').onclick = () => { stars.has(cur.n) ? stars.delete(cur.n) : stars.add(cur.n); saveStars(); paint(); };
    el.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
      chosen = Number(b.dataset.i);
      const ok = order[chosen] === cur.a;
      sessionStats[ok ? 'right' : 'wrong']++;
      paint();
      if (!ok) openWhy(el.querySelector('[data-explain]'));
    });
    el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => {
      const ok = order[chosen] === cur.a;
      let g = b.dataset.g;
      if (g === 'good' && !ok) g = 'again';          // Next = auto-grade like the Anki card
      if (g === 'easy' && !ok) g = 'again';
      srs[cur.n] = grade(srs[cur.n], g); saveSrs(); next();
    });
    if (done) el.querySelector('#nx')?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ all questions (scrolling feed)
  function browse() {
    const kw = store.get('ekw', null);
    const showAll = store.get('eshow', false);
    const items = pool().filter((q) => kw === null || q.kws.some((w) => w.i === kw));
    const extra = `<button class="chip" id="ans" aria-pressed="${showAll}">${esc(tx('Show all answers', 'Zobrazit všechny odpovědi'))}</button>
      ${kw === null ? '' : `<button class="chip" id="nokw" aria-pressed="true">🔑 ${esc(bank.words[kw]?.cs)} ✕</button>`}
      <input type="search" id="s" placeholder="${esc(tx('Search text, code or #number…', 'Hledat text, kód nebo #číslo…'))}"><span class="muted" id="cnt"></span>`;
    let shown = 0, search = '';
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('All questions', 'Všechny otázky'))}</div>
      <h1>📜 ${esc(tx('All questions', 'Všechny otázky'))}</h1>
      ${filterBar(extra)}
      <div class="feed" id="feed"></div><div id="sentinel" style="height:40px"></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set('estudyTopic', topic); redraw(); };
    el.querySelector('#ans').onclick = () => { store.set('eshow', !showAll); redraw(); };
    el.querySelector('#nokw')?.addEventListener('click', () => { store.set('ekw', null); redraw(); });
    const feed = el.querySelector('#feed');
    let list = items;
    const more = () => {
      const part = list.slice(shown, shown + 25); shown += part.length;
      part.forEach((q) => {
        const c = document.createElement('div'); c.className = 'card qcard';
        c.innerHTML = `<div class="meta">${meta(q)}<button class="starbtn ${stars.has(q.n) ? 'on' : ''}" aria-label="star">★</button></div>
          ${withKw(q, `${imgTag(q)}${qText(q)}
          ${optsBox(q, qv(q).o.map((_, i) => `<button class="opt" data-i="${i}"><span class="l">${'ABC'[i]}</span>${optText(q, i)}</button>`).join(''))}
          <div class="row"><button class="btn sm" data-show>${esc(tx('Show answer', 'Ukázat odpověď'))}</button>${whyBox(q)}</div>`)}`;
        const reveal = (pick) => c.querySelectorAll('.opt').forEach((b) => { b.disabled = true; const i = Number(b.dataset.i); if (i === q.a) b.classList.add('ok'); else if (i === pick) b.classList.add('bad'); });
        c.querySelectorAll('.opt').forEach((b) => b.onclick = () => { const i = Number(b.dataset.i); reveal(i); if (i !== q.a) openWhy(c.querySelector('[data-explain]')); });
        c.querySelector('[data-show]').onclick = () => reveal(-1);
        c.querySelector('[data-explain]').addEventListener('click', () => { if (!c.querySelector('.opt[disabled]')) reveal(-1); }); // the explanation gives the answer away
        c.querySelector('.starbtn').onclick = (e) => { stars.has(q.n) ? stars.delete(q.n) : stars.add(q.n); saveStars(); e.target.classList.toggle('on'); };
        if (showAll) reveal(-1);
        feed.appendChild(c);
      });
      el.querySelector('#cnt').textContent = `${Math.min(shown, list.length)} / ${list.length}`;
    };
    el.querySelector('#s').oninput = (e) => { search = norm(e.target.value); list = items.filter((q) => !search || norm(`${q.id} #${q.n} ${q.q} ${q.o.join(' ')} ${q.cz.q} ${q.cz.o.join(' ')}`).includes(search)); feed.innerHTML = ''; shown = 0; more(); };
    more();
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && shown < list.length) more(); }, { rootMargin: '600px' });
    io.observe(el.querySelector('#sentinel'));
    return () => io.disconnect();
  }

  let stopBrowse = null;
  const redraw = () => { stopBrowse?.(); stopBrowse = browse(); };
  const render = () => { stopBrowse?.(); stopBrowse = null; if (mode === 'browse') stopBrowse = browse(); else if (cur && el.querySelector('.qcard')) paint(); else study(); };
  render();
  return { cleanup: () => stopBrowse?.(), onLang: render };
}
