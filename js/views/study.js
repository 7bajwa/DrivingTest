import { tx, L, esc, getLang } from '../i18n.js';
import { load, TOPICS } from '../data.js';
import { store } from '../store.js';
import { ensureLang, qv, perm, imgTag, csBanner, qText, optText, withKw, setHtml } from '../qlang.js';
import { loadEtest, CH, sliceRange, pdfLink } from '../etest.js';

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

export default async function mount(el, [mode], { path }) {
  const E = path.startsWith('/learn/etest');     // same trainer, official e-test bank, separate progress
  const bank = E ? await loadEtest() : null;
  const qs = E ? bank.qs : await load('questions');
  const key = (k) => (E ? `e${k}` : k);
  const names = E ? CH : TOPICS;
  const home = E ? '#/learn/etest' : '#/learn';
  const homeName = () => (E ? 'E-test' : tx('Learn', 'Učení'));
  const meta = (q) => (E ? `<span>#${q.n} · ${q.id}</span><a href="${q.pdf}" target="_blank" rel="noopener">PDF ${esc(tx('p.', 's.'))} ${q.pg}</a><span class="badge">${q.p} b.</span>` : `<span>#${q.n}</span>`);
  await ensureLang();
  const srs = store.get(key('srs'), {});
  const stars = new Set(store.get(key('stars'), []));
  let topic = store.get(key('studyTopic'), 'all');
  const saveSrs = () => store.set(key('srs'), srs);
  const saveStars = () => store.set(key('stars'), [...stars]);

  const pool = () => qs.filter((q) => {
    if (topic === 'all') return true;
    if (topic === 'starred') return stars.has(q.n);
    if (topic === 'tricky') return q.k >= 2;
    if (topic === 'mistakes') return srs[q.n]?.lapses > 0;
    if (topic === 'images') return !!(q.img || q.src || q.oi);
    if (topic === 'video') return !!q.v;
    return q.t === topic;
  });

  const filterBar = (extra = '') => `
    <div class="row" style="margin:12px 0"><select id="topic" aria-label="topic">
      ${[['all', tx('All topics', 'Všechna témata')], E ? ['video', tx('🎬 With video', '🎬 S videem')] : ['tricky', tx('⚡ Tricky questions', '⚡ Záludné otázky')], ['mistakes', tx('❌ My mistakes', '❌ Moje chyby')], ['starred', tx('⭐ Starred', '⭐ S hvězdičkou')], ['images', tx('🖼️ With picture', '🖼️ S obrázkem')],
         ...Object.keys(names).map((t) => [t, `${names[t][0]} ${topicName(t)}`])].map(([v, l]) => `<option value="${v}" ${v === topic ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>${extra}</div>`;

  // ------------------------------------------------------------ study (Anki-like)
  let queue = [], cur = null, order = null, chosen = null, sessionStats = { right: 0, wrong: 0 };

  function buildQueue() {
    const now = Date.now();
    const p = pool();
    const due = p.filter((q) => srs[q.n] && srs[q.n].due <= now).sort((a, b) => srs[a.n].due - srs[b.n].due);
    const fresh = p.filter((q) => !srs[q.n]);
    // new cards in random order (the e-test keeps PDF order), 20 per session
    for (let i = E ? 0 : fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
    queue = [...due, ...fresh.slice(0, 20)];
    return { due: due.length, fresh: Math.min(20, fresh.length), later: p.filter((q) => srs[q.n] && srs[q.n].due > now).length };
  }

  function study() {
    const info = buildQueue();
    sessionStats = { right: 0, wrong: 0 };
    el.innerHTML = `<div class="crumbs"><a href="${home}">${esc(homeName())}</a> › ${esc(tx('Question trainer', 'Trenažér otázek'))}</div>
      <h1>🧠 ${esc(tx('Question trainer', 'Trenažér otázek'))}</h1>${csBanner()}
      <p class="muted">${esc(tx('Pick an answer, then press Next. Right answers come back after 1 day, then later; wrong ones come back in about an hour – the same rhythm as the Anki deck.', 'Vyberte odpověď a stiskněte Další. Správné se vrátí za 1 den, pak za delší dobu; špatné zhruba za hodinu – stejný rytmus jako v Anki balíčku.'))}</p>
      ${filterBar()}
      <div class="card"><div class="stat">
        <div><b>${info.due}</b><span>${esc(tx('due now', 'k opakování'))}</span></div><div><b>${info.fresh}</b><span>${esc(tx('new today', 'nových'))}</span></div><div><b>${info.later}</b><span>${esc(tx('scheduled later', 'naplánováno'))}</span></div></div>
        <div class="row" style="margin-top:14px"><button class="btn pri" id="go" ${queue.length ? '' : 'disabled'}>${esc(tx('Start', 'Začít'))}</button>
        <button class="btn" id="reset">${esc(tx('Reset progress', 'Smazat pokrok'))}</button></div></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set(key('studyTopic'), topic); study(); };
    el.querySelector('#go').onclick = next;
    el.querySelector('#reset').onclick = () => { if (confirm(tx('Delete all study progress on this device?', 'Smazat veškerý pokrok v tomto zařízení?'))) { Object.keys(srs).forEach((k) => delete srs[k]); saveSrs(); study(); } };
  }

  function next() {
    cur = queue.shift();
    if (!cur) {
      el.innerHTML = `<div class="card result"><div class="big">🎉</div><h2>${esc(tx('Session finished', 'Hotovo'))}</h2>
        <p>${esc(tx(`Right: ${sessionStats.right} · Wrong: ${sessionStats.wrong}`, `Správně: ${sessionStats.right} · Špatně: ${sessionStats.wrong}`))}</p>
        <button class="btn pri" id="again">${esc(tx('Another round', 'Další kolo'))}</button> <a class="btn" href="${home}">${esc(tx('Back', 'Zpět'))}</a></div>`;
      el.querySelector('#again').onclick = study; return;
    }
    order = perm(cur.o.length); chosen = null; paint();
  }

  function paint() {
    const v = qv(cur);
    const done = chosen !== null;
    setHtml(el, `<div class="crumbs"><a href="${home}" id="stop">${esc(tx('End session', 'Ukončit'))}</a> · ${esc(tx(`${queue.length} left`, `zbývá ${queue.length}`))}</div>
      <div class="card qcard">
        <div class="meta"><span class="badge">${esc(topicName(cur.t))}</span>${cur.k >= 2 ? `<span class="badge amber">⚡ ${esc(tx('tricky', 'záludná'))}</span>` : ''}${meta(cur)}<span class="sp"></span>
          <button class="starbtn ${stars.has(cur.n) ? 'on' : ''}" id="star" aria-label="star">★</button></div>
        ${withKw(cur, `${imgTag(cur)}${qText(cur, v, true)}
        <div class="opts">${order.map((oi, i) => `<button class="opt ${done ? (oi === cur.a ? 'ok' : (i === chosen ? 'bad' : '')) : ''}" data-i="${i}" ${done ? 'disabled' : ''}><span class="l">${'ABCD'[i]}</span>${optText(cur, v, oi, true)}</button>`).join('')}</div>
        ${done ? `<div class="row"><span class="sp"></span>
          <button class="btn" data-g="again">${esc(tx('Again', 'Znovu'))}</button><button class="btn pri" data-g="good" id="nx">${esc(tx('Next ▶', 'Další ▶'))}</button><button class="btn" data-g="easy">${esc(tx('Easy', 'Snadné'))}</button></div>` : ''}`)}
      </div>`);
    el.querySelector('#stop').onclick = (e) => { e.preventDefault(); study(); };
    el.querySelector('#star').onclick = () => { stars.has(cur.n) ? stars.delete(cur.n) : stars.add(cur.n); saveStars(); paint(); };
    el.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
      chosen = Number(b.dataset.i);
      const ok = order[chosen] === cur.a;
      sessionStats[ok ? 'right' : 'wrong']++;
      paint();
    });
    el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => {
      const ok = order[chosen] === cur.a;
      let g = b.dataset.g;
      if (g === 'good' && !ok) g = 'again';          // Next = auto-grade like the Anki card
      if (g === 'easy' && !ok) g = 'again';
      srs[cur.n] = grade(srs[cur.n], g); saveSrs(); next();
    });
    if (done) el.querySelector('#nx')?.focus();
  }

  // ------------------------------------------------------------ browse (scrolling feed)
  function browse() {
    const range = E ? store.get('erange', 'all') : 'all';
    const kw = E ? store.get('ekw', null) : null;
    const showAll = E && store.get('eshow', false);
    const items = pool().filter((q) => (range === 'all' || sliceRange(bank, q.pg)[0] === Number(range)) && (kw === null || q.kws.some((w) => w.i === kw)));
    const starts = E ? [...new Set(qs.map((q) => sliceRange(bank, q.pg)[0]))] : [];
    const eBar = !E ? '' : `<select id="range" aria-label="PDF pages"><option value="all">${esc(tx('All PDF pages', 'Všechny strany PDF'))}</option>${starts.map((s) => `<option value="${s}" ${Number(range) === s ? 'selected' : ''}>${esc(tx('PDF pages', 'Strany PDF'))} ${s}–${Math.min(s + bank.slice - 1, bank.pages)}</option>`).join('')}</select>
      <button class="chip" id="ans" aria-pressed="${showAll}">${esc(tx('Show all answers', 'Zobrazit všechny odpovědi'))}</button>
      ${range === 'all' ? '' : `<a class="btn sm" target="_blank" rel="noopener" href="${pdfLink(bank, Number(range)).split('#')[0]}">📄 ${esc(tx('Open these PDF pages', 'Otevřít tyto strany PDF'))}</a>`}
      ${kw === null ? '' : `<button class="chip" id="nokw" aria-pressed="true">🔑 ${esc(bank.words[kw]?.cs)} ✕</button>`}`;
    let shown = 0, search = '';
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    el.innerHTML = `<div class="crumbs"><a href="${home}">${esc(homeName())}</a> › ${esc(tx('Browse questions', 'Procházet otázky'))}</div>
      <h1>📜 ${esc(tx('Browse all questions', 'Procházet všechny otázky'))}</h1>${csBanner()}
      ${filterBar(`${eBar}<input type="search" id="s" placeholder="${esc(E ? tx('Search text, RP id or #number…', 'Hledat text, RP kód nebo #číslo…') : tx('Search…', 'Hledat…'))}"><span class="muted" id="cnt"></span>`)}
      <div class="feed" id="feed"></div><div id="sentinel" style="height:40px"></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set(key('studyTopic'), topic); redraw(); };
    el.querySelector('#range')?.addEventListener('change', (e) => { store.set('erange', e.target.value); redraw(); });
    el.querySelector('#ans')?.addEventListener('click', () => { store.set('eshow', !showAll); redraw(); });
    el.querySelector('#nokw')?.addEventListener('click', () => { store.set('ekw', null); redraw(); });
    const feed = el.querySelector('#feed');
    let list = items;
    const more = () => {
      const part = list.slice(shown, shown + 25); shown += part.length;
      part.forEach((q) => {
        const v = qv(q); const c = document.createElement('div'); c.className = 'card qcard';
        c.innerHTML = `<div class="meta"><span class="badge">${esc(topicName(q.t))}</span>${q.k >= 2 ? `<span class="badge amber">⚡</span>` : ''}${meta(q)}<span class="sp"></span>
          <button class="starbtn ${stars.has(q.n) ? 'on' : ''}" aria-label="star">★</button></div>
          ${withKw(q, `${imgTag(q)}${qText(q, v, true)}
          <div class="opts">${v.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${'ABCD'[i]}</span>${optText(q, v, i, true)}</button>`).join('')}</div>
          <div class="row"><button class="btn sm" data-show>${esc(tx('Show answer', 'Ukázat odpověď'))}</button></div>`)}`;
        const reveal = (pick) => c.querySelectorAll('.opt').forEach((b) => { b.disabled = true; const i = Number(b.dataset.i); if (i === q.a) b.classList.add('ok'); else if (i === pick) b.classList.add('bad'); });
        c.querySelectorAll('.opt').forEach((b) => b.onclick = () => reveal(Number(b.dataset.i)));
        c.querySelector('[data-show]').onclick = () => reveal(-1);
        c.querySelector('.starbtn').onclick = (e) => { stars.has(q.n) ? stars.delete(q.n) : stars.add(q.n); saveStars(); e.target.classList.toggle('on'); };
        if (showAll) reveal(-1);
        feed.appendChild(c);
      });
      el.querySelector('#cnt').textContent = `${Math.min(shown, list.length)} / ${list.length}`;
    };
    el.querySelector('#s').oninput = (e) => { search = norm(e.target.value); list = items.filter((q) => !search || norm(E ? `${q.id} #${q.n} ${q.q} ${q.o.join(' ')} ${q.cz.q} ${q.cz.o.join(' ')}` : `${qv(q).q} ${qv(q).o.join(' ')}`).includes(search)); feed.innerHTML = ''; shown = 0; more(); };
    more();
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && shown < list.length) more(); }, { rootMargin: '600px' });
    io.observe(el.querySelector('#sentinel'));
    return () => io.disconnect();
  }

  let stopBrowse = null;
  const redraw = () => { stopBrowse?.(); stopBrowse = browse(); };
  const render = async () => { stopBrowse?.(); stopBrowse = null; await ensureLang(); if (mode === 'browse') stopBrowse = browse(); else if (cur && queue.length + 1 > 0 && el.querySelector('.qcard')) paint(); else study(); };
  await render();
  return { cleanup: () => stopBrowse?.(), onLang: render };
}
