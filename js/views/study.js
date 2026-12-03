import { tx, L, esc, getLang } from '../i18n.js';
import { load, TOPICS } from '../data.js';
import { store } from '../store.js';
import { ensureLang, qv, perm, imgTag, csBanner } from '../qlang.js';

const DAY = 86400000;
const topicName = (t) => (TOPICS[t] ? TOPICS[t][getLang() === 'cs' ? 2 : 1] : t);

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
  const qs = await load('questions');
  await ensureLang();
  const srs = store.get('srs', {});
  const stars = new Set(store.get('stars', []));
  let topic = store.get('studyTopic', 'all');
  const saveSrs = () => store.set('srs', srs);

  const pool = () => qs.filter((q) => {
    if (topic === 'all') return true;
    if (topic === 'starred') return stars.has(q.n);
    if (topic === 'tricky') return q.k >= 2;
    if (topic === 'mistakes') return srs[q.n]?.lapses > 0;
    if (topic === 'images') return !!q.img;
    return q.t === topic;
  });

  const filterBar = (extra = '') => `
    <div class="row" style="margin:12px 0"><select id="topic" aria-label="topic">
      ${[['all', tx('All topics', 'Všechna témata')], ['tricky', tx('⚡ Tricky questions', '⚡ Záludné otázky')], ['mistakes', tx('❌ My mistakes', '❌ Moje chyby')], ['starred', tx('⭐ Starred', '⭐ S hvězdičkou')], ['images', tx('🖼️ With picture', '🖼️ S obrázkem')],
         ...Object.keys(TOPICS).map((t) => [t, `${TOPICS[t][0]} ${topicName(t)}`])].map(([v, l]) => `<option value="${v}" ${v === topic ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>${extra}</div>`;

  // ------------------------------------------------------------ study (Anki-like)
  let queue = [], cur = null, order = null, chosen = null, sessionStats = { right: 0, wrong: 0 };

  function buildQueue() {
    const now = Date.now();
    const p = pool();
    const due = p.filter((q) => srs[q.n] && srs[q.n].due <= now).sort((a, b) => srs[a.n].due - srs[b.n].due);
    const fresh = p.filter((q) => !srs[q.n]);
    // new cards in random order, 20 per session
    for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
    queue = [...due, ...fresh.slice(0, 20)];
    return { due: due.length, fresh: Math.min(20, fresh.length), later: p.filter((q) => srs[q.n] && srs[q.n].due > now).length };
  }

  function study() {
    const info = buildQueue();
    sessionStats = { right: 0, wrong: 0 };
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Question trainer', 'Trenažér otázek'))}</div>
      <h1>🧠 ${esc(tx('Question trainer', 'Trenažér otázek'))}</h1>${csBanner()}
      <p class="muted">${esc(tx('Pick an answer, then press Next. Right answers come back after 1 day, then later; wrong ones come back in about an hour – the same rhythm as the Anki deck.', 'Vyberte odpověď a stiskněte Další. Správné se vrátí za 1 den, pak za delší dobu; špatné zhruba za hodinu – stejný rytmus jako v Anki balíčku.'))}</p>
      ${filterBar()}
      <div class="card"><div class="stat">
        <div><b>${info.due}</b><span>${esc(tx('due now', 'k opakování'))}</span></div><div><b>${info.fresh}</b><span>${esc(tx('new today', 'nových'))}</span></div><div><b>${info.later}</b><span>${esc(tx('scheduled later', 'naplánováno'))}</span></div></div>
        <div class="row" style="margin-top:14px"><button class="btn pri" id="go" ${queue.length ? '' : 'disabled'}>${esc(tx('Start', 'Začít'))}</button>
        <button class="btn" id="reset">${esc(tx('Reset progress', 'Smazat pokrok'))}</button></div></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set('studyTopic', topic); study(); };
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
    const v = qv(cur);
    const done = chosen !== null;
    el.innerHTML = `<div class="crumbs"><a href="#/learn/study" id="stop">${esc(tx('End session', 'Ukončit'))}</a> · ${esc(tx(`${queue.length} left`, `zbývá ${queue.length}`))}</div>
      <div class="card qcard">
        <div class="meta"><span class="badge">${esc(topicName(cur.t))}</span>${cur.k >= 2 ? `<span class="badge amber">⚡ ${esc(tx('tricky', 'záludná'))}</span>` : ''}<span>#${cur.n}</span><span class="sp"></span>
          <button class="starbtn ${stars.has(cur.n) ? 'on' : ''}" id="star" aria-label="star">★</button></div>
        ${imgTag(cur)}<div class="qtext">${esc(v.q)}</div>
        <div class="opts">${order.map((oi, i) => `<button class="opt ${done ? (oi === cur.a ? 'ok' : (i === chosen ? 'bad' : '')) : ''}" data-i="${i}" ${done ? 'disabled' : ''}><span class="l">${'ABCD'[i]}</span><span>${esc(v.o[oi])}</span></button>`).join('')}</div>
        ${done ? `<div class="row"><span class="sp"></span>
          <button class="btn" data-g="again">${esc(tx('Again', 'Znovu'))}</button><button class="btn pri" data-g="good" id="nx">${esc(tx('Next ▶', 'Další ▶'))}</button><button class="btn" data-g="easy">${esc(tx('Easy', 'Snadné'))}</button></div>` : ''}
      </div>`;
    el.querySelector('#stop').onclick = (e) => { e.preventDefault(); study(); };
    el.querySelector('#star').onclick = () => { stars.has(cur.n) ? stars.delete(cur.n) : stars.add(cur.n); store.set('stars', [...stars]); paint(); };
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
    const items = pool();
    let shown = 0, search = '';
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Browse questions', 'Procházet otázky'))}</div>
      <h1>📜 ${esc(tx('Browse all questions', 'Procházet všechny otázky'))}</h1>${csBanner()}
      ${filterBar(`<input type="search" id="s" placeholder="${esc(tx('Search…', 'Hledat…'))}"><span class="muted" id="cnt"></span>`)}
      <div class="feed" id="feed"></div><div id="sentinel" style="height:40px"></div>`;
    el.querySelector('#topic').onchange = (e) => { topic = e.target.value; store.set('studyTopic', topic); browse(); };
    const feed = el.querySelector('#feed');
    let list = items;
    const more = () => {
      const part = list.slice(shown, shown + 25); shown += part.length;
      part.forEach((q) => {
        const v = qv(q); const c = document.createElement('div'); c.className = 'card qcard';
        c.innerHTML = `<div class="meta"><span class="badge">${esc(topicName(q.t))}</span>${q.k >= 2 ? `<span class="badge amber">⚡</span>` : ''}<span>#${q.n}</span><span class="sp"></span>
          <button class="starbtn ${stars.has(q.n) ? 'on' : ''}" aria-label="star">★</button></div>
          ${imgTag(q)}<div class="qtext">${esc(v.q)}</div>
          <div class="opts">${v.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
          <div class="row"><button class="btn sm" data-show>${esc(tx('Show answer', 'Ukázat odpověď'))}</button></div>`;
        const reveal = (pick) => c.querySelectorAll('.opt').forEach((b) => { b.disabled = true; const i = Number(b.dataset.i); if (i === q.a) b.classList.add('ok'); else if (i === pick) b.classList.add('bad'); });
        c.querySelectorAll('.opt').forEach((b) => b.onclick = () => reveal(Number(b.dataset.i)));
        c.querySelector('[data-show]').onclick = () => reveal(-1);
        c.querySelector('.starbtn').onclick = (e) => { stars.has(q.n) ? stars.delete(q.n) : stars.add(q.n); store.set('stars', [...stars]); e.target.classList.toggle('on'); };
        feed.appendChild(c);
      });
      el.querySelector('#cnt').textContent = `${Math.min(shown, list.length)} / ${list.length}`;
    };
    el.querySelector('#s').oninput = (e) => { search = norm(e.target.value); list = items.filter((q) => !search || norm(qv(q).q + ' ' + qv(q).o.join(' ')).includes(search)); feed.innerHTML = ''; shown = 0; more(); };
    more();
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && shown < list.length) more(); }, { rootMargin: '600px' });
    io.observe(el.querySelector('#sentinel'));
    return () => io.disconnect();
  }

  let stopBrowse = null;
  const render = async () => { stopBrowse?.(); stopBrowse = null; await ensureLang(); if (mode === 'browse') stopBrowse = browse(); else if (cur && queue.length + 1 > 0 && el.querySelector('.qcard')) paint(); else study(); };
  await render();
  return { cleanup: () => stopBrowse?.(), onLang: render };
}
