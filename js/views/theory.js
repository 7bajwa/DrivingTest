import { tx, esc } from '../i18n.js';
import { load } from '../data.js';
import { store } from '../store.js';
import { ensureLang, csBanner } from '../qlang.js';

export default async function mount(el) {
  await ensureLang();
  const mocks = await load('mocks');
  const f = mocks.format;
  const hist = store.get('exams', []);
  const lastFor = (key) => [...hist].reverse().find((h) => String(h.key) === String(key));
  const srs = store.get('srs', {});
  const mistakes = Object.values(srs).filter((r) => r.lapses > 0).length;
  let len = store.get('examLen', 50) === 25 ? 25 : 50;
  const draw = () => {
    el.innerHTML = `<div class="crumbs"><a href="#/test">${esc(tx('Test', 'Zkouška'))}</a> › ${esc(tx('Theory exam', 'Teoretická zkouška'))}</div>
      <h1>🧾 ${esc(tx('Theory exam – mock tests', 'Teoretická zkouška – modelové testy'))}</h1>${csBanner()}
      <div class="card"><h3>${esc(tx('Exam format used here', 'Použitý formát zkoušky'))}</h3>
        <div class="chips" style="margin:6px 0 10px">${[[50, tx('50 questions · 60 min', '50 otázek · 60 min')], [25, tx('25 questions · 30 min (real exam)', '25 otázek · 30 min (jako u zkoušky)')]].map(([n, l]) => `<button class="chip" data-len="${n}" aria-pressed="${len === n}">${esc(l)}</button>`).join('')}</div>
        <p class="muted" style="margin:0;font-size:.9rem">${esc(tx(f.note_en, f.note_cs))}</p></div>
      <h2 style="margin-top:20px">${esc(tx('Special tests', 'Speciální testy'))}</h2>
      <div class="grid g3">
        ${[['random', '🎲', tx('Random exam', 'Náhodný test'), tx('New mix every time, official topic balance', 'Pokaždé nová směs, oficiální poměr témat')],
           ['tricky', '⚡', tx('Tricky only', 'Jen záludné'), tx('Priority diagrams, numbers, similar answers', 'Přednost, čísla, podobné odpovědi')],
           ['mistakes', '❌', tx('My mistakes', 'Moje chyby'), tx(`${mistakes} questions you got wrong before come first`, `Nejdřív otázky, které jste dříve chybovali (${mistakes})`)]]
          .map(([k, i, h, p]) => `<a class="card tile" href="#/test/theory/${k}"><span class="ico">${i}</span><h3>${esc(h)}</h3><p>${esc(p)}</p>${lastFor(k) ? `<span class="badge ${lastFor(k).passed ? 'green' : 'red'}">${lastFor(k).pts}/${lastFor(k).max}</span>` : ''}</a>`).join('')}
      </div>
      <h2 style="margin-top:20px">${esc(tx('Ready-made mock exams', 'Připravené modelové testy'))}</h2>
      <div class="grid g3">${mocks.exams.map((m, i) => { const l = lastFor(i); return `<a class="card tile" href="#/test/theory/${i}"><span class="ico">📝</span><h3>${esc(tx('Mock exam', 'Modelový test'))} ${i + 1}</h3>
        <p>${esc(tx(m.tricky ? `${m.tricky} tricky questions` : 'Standard mix', m.tricky ? `${m.tricky} záludných otázek` : 'Standardní směs'))}</p>
        ${l ? `<span class="badge ${l.passed ? 'green' : 'red'}">${l.pts}/${l.max} · ${l.passed ? tx('passed', 'splněno') : tx('failed', 'nesplněno')}</span>` : `<span class="badge">${esc(tx('not taken', 'nezkoušeno'))}</span>`}</a>`; }).join('')}</div>`;
  };
  draw();
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-len]'); if (b) { len = Number(b.dataset.len); store.set('examLen', len); draw(); } });
  return { onLang: draw };
}
