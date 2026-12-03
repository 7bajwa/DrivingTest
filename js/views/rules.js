import { tx, L, esc } from '../i18n.js';
import { load, TOPICS } from '../data.js';
import { store } from '../store.js';

const slidesOf = (c) => {
  const s = [{ k: 'intro' }];
  c.sections.forEach((sec, i) => s.push({ k: 'sec', i }));
  if (c.keyNumbers?.length) s.push({ k: 'nums' });
  if (c.examTips?.length) s.push({ k: 'tips' });
  return s;
};

export default async function mount(el, [id, slideStr]) {
  const rules = await load('rules');
  let cleanup = () => {};
  let slide = Number(slideStr || 0);

  function list() {
    el.innerHTML = `
      <div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('Rules & laws', 'Pravidla a zákony'))}</div>
      <h1>📖 ${esc(tx('Rules & laws', 'Pravidla a zákony'))}</h1>
      <p class="muted">${esc(tx('Each chapter is a short slide deck. Swipe, use the arrow keys or the buttons.', 'Každá kapitola je krátká prezentace. Listujte tažením, šipkami nebo tlačítky.'))}</p>
      <div class="grid g2">${rules.map((c, i) => `
        <a class="card tile" href="#/learn/rules/${c.id}/0"><span class="ico">${c.icon}</span>
          <h3>${i + 1}. ${esc(L(c.title))}</h3><p>${esc(L(c.intro))}</p>
          <span class="badge">${slidesOf(c).length} ${esc(tx('slides', 'slajdů'))}</span></a>`).join('')}
      </div>`;
  }

  function deck() {
    const ci = rules.findIndex((c) => c.id === id);
    if (ci < 0) { location.hash = '#/learn/rules'; return; }
    const c = rules[ci];
    const sl = slidesOf(c);
    slide = Math.max(0, Math.min(sl.length - 1, slide));
    const s = sl[slide];
    let body = '';
    if (s.k === 'intro') {
      body = `<h2>${c.icon} ${esc(L(c.title))}</h2><p style="font-size:1.1rem">${esc(L(c.intro))}</p>
        <p class="muted">${esc(tx('In this chapter:', 'V této kapitole:'))}</p>
        <ul>${c.sections.map((x) => `<li>${esc(L(x.h))}</li>`).join('')}</ul>
        ${c.legalRefs?.length ? `<p class="muted" style="font-size:.85rem">⚖️ ${esc(c.legalRefs.join(' · '))}</p>` : ''}`;
    } else if (s.k === 'sec') {
      const x = c.sections[s.i];
      body = `<h2>${esc(L(x.h))}</h2><ul>${x.points.map((p) => `<li>${esc(L(p))}</li>`).join('')}</ul>`;
    } else if (s.k === 'nums') {
      body = `<h2>🔢 ${esc(tx('Numbers to remember', 'Čísla k zapamatování'))}</h2><div class="nums">${c.keyNumbers.map((n) => `<div class="num"><b>${esc(n.value)}</b><span>${esc(L(n.label))}</span></div>`).join('')}</div>`;
    } else {
      body = `<h2>⚠️ ${esc(tx('Exam traps & tips', 'Záludnosti u zkoušky'))}</h2>${c.examTips.map((p) => `<div class="tip">${esc(L(p))}</div>`).join('')}
        <div class="row" style="margin-top:14px"><button class="btn pri" data-practice>${esc(tx('Practise this topic', 'Procvičit toto téma'))}</button>
        ${ci + 1 < rules.length ? `<a class="btn" href="#/learn/rules/${rules[ci + 1].id}/0">${esc(tx('Next chapter', 'Další kapitola'))} ›</a>` : ''}</div>`;
    }
    el.innerHTML = `
      <div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › <a href="#/learn/rules">${esc(tx('Rules & laws', 'Pravidla a zákony'))}</a> › ${esc(L(c.title))}</div>
      <div class="card slide" id="slide">${body}</div>
      <div class="dots">${sl.map((_, i) => `<button class="${i === slide ? 'on' : ''}" data-go="${i}" aria-label="${i + 1}"></button>`).join('')}</div>
      <div class="sticky-actions">
        <button class="btn" data-nav="-1" ${slide === 0 ? 'disabled' : ''}>‹ ${esc(tx('Back', 'Zpět'))}</button>
        <span class="muted" style="align-self:center">${slide + 1} / ${sl.length}</span>
        <button class="btn pri" data-nav="1" ${slide === sl.length - 1 ? 'disabled' : ''}>${esc(tx('Next', 'Další'))} ›</button>
      </div>`;
    const go = (n) => { slide = n; history.replaceState(null, '', `#/learn/rules/${id}/${n}`); deck(); window.scrollTo(0, 0); };
    el.querySelectorAll('[data-nav]').forEach((b) => b.onclick = () => go(slide + Number(b.dataset.nav)));
    el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(Number(b.dataset.go)));
    el.querySelector('[data-practice]')?.addEventListener('click', () => { store.set('studyTopic', TOPICS[id] ? id : (id === 'priority' ? 'priority' : 'all')); location.hash = '#/learn/study'; });
    // keyboard + swipe
    const key = (e) => { if (e.key === 'ArrowRight' && slide < sl.length - 1) go(slide + 1); if (e.key === 'ArrowLeft' && slide > 0) go(slide - 1); };
    let x0 = null;
    const ts = (e) => { x0 = e.touches[0].clientX; };
    const te = (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60) go(slide + (dx < 0 ? 1 : -1)); x0 = null; };
    document.addEventListener('keydown', key); el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchend', te);
    cleanup = () => { document.removeEventListener('keydown', key); el.removeEventListener('touchstart', ts); el.removeEventListener('touchend', te); };
  }

  const render = () => { cleanup(); id ? deck() : list(); };
  render();
  return { cleanup: () => cleanup(), onLang: render };
}
