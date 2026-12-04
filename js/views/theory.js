import { tx, esc } from '../i18n.js';
import { load } from '../data.js';
import { store } from '../store.js';

export default async function mount(el) {
  const mocks = await load('mocks');
  const f = mocks.format;
  const hist = store.get('exams', []);
  const lastFor = (key) => [...hist].reverse().find((h) => h.key === key);
  const mistakes = Object.values(store.get('esrs', {})).filter((r) => r.lapses > 0).length;
  let len = store.get('examLen', 50) === 25 ? 25 : 50;
  const draw = () => {
    el.innerHTML = `<div class="crumbs"><a href="#/test">${esc(tx('Test', 'Zkouška'))}</a> › ${esc(tx('Theory exam', 'Teoretická zkouška'))}</div>
      <h1>🧾 ${esc(tx('Theory exam – mock tests', 'Teoretická zkouška – modelové testy'))}</h1>
      <div class="card"><h3>${esc(tx('Exam format used here', 'Použitý formát zkoušky'))}</h3>
        <div class="chips" style="margin:6px 0 10px">${[[50, tx('50 questions · 60 min', '50 otázek · 60 min')], [25, tx('25 questions · 30 min (real exam)', '25 otázek · 30 min (jako u zkoušky)')]].map(([n, l]) => `<button class="chip" data-len="${n}" aria-pressed="${len === n}">${esc(l)}</button>`).join('')}</div>
        <p class="muted" style="margin:0;font-size:.9rem">${esc(tx(f.note_en, f.note_cs))}</p></div>
      <h2 style="margin-top:20px">${esc(tx('Practice tests', 'Procvičovací testy'))}</h2>
      <div class="grid g3">
        ${[['etest-random', '🎲', tx('Random exam', 'Náhodný test'), tx('New mix every time, official topic balance', 'Pokaždé nová směs, oficiální poměr témat')],
           ['etest-tricky', '⚡', tx('Tricky only', 'Jen záludné'), tx('Situations, numbers, similar answers', 'Situace, čísla, podobné odpovědi')],
           ['etest-mistakes', '❌', tx('My mistakes', 'Moje chyby'), tx(`${mistakes} questions you got wrong come first`, `Nejdřív otázky s chybou (${mistakes})`)]]
          .map(([k, i, h, p]) => `<a class="card tile" href="#/test/theory/${k}"><span class="ico">${i}</span><h3>${esc(h)}</h3><p>${esc(p)}</p>${lastFor(k) ? `<span class="badge ${lastFor(k).passed ? 'green' : 'red'}">${lastFor(k).pts}/${lastFor(k).max}</span>` : ''}</a>`).join('')}
      </div>
      <h2 style="margin-top:20px">${esc(tx('Ready-made mock exams', 'Připravené modelové testy'))}</h2>
      <div class="mocks">${mocks.exams.map((m, i) => { const l = lastFor(`etest-${i + 1}`); return `<a class="card tile" href="#/test/theory/etest-${i + 1}"><h3>📝 ${esc(tx('Mock', 'Test'))} ${i + 1}</h3>
        ${l ? `<span class="badge ${l.passed ? 'green' : 'red'}">${l.pts}/${l.max}</span>` : `<span class="badge">${esc(tx('not taken', 'nezkoušeno'))}</span>`}</a>`; }).join('')}</div>`;
    el.querySelectorAll('[data-len]').forEach((b) => b.onclick = () => { len = Number(b.dataset.len); store.set('examLen', len); draw(); });
  };
  draw();
  return { onLang: draw };
}
