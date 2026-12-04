import { tx, esc } from '../i18n.js';
import { load } from '../data.js';
import { store } from '../store.js';

export default async function mount(el) {
  const mocks = (await load('mocks')).exams;
  const hist = store.get('exams', []).filter((h) => String(h.key).startsWith('etest'));
  const draw = () => {
    el.innerHTML = `
      <h1>📝 ${esc(tx('Test', 'Zkouška'))}</h1>
      <div class="grid g2">
        <a class="card tile" href="#/test/theory"><span class="ico">🧾</span><h3>${esc(tx('Theory exam', 'Teoretická zkouška'))}</h3>
          <p>${esc(tx(`${mocks.length} ready-made mock exams in the Czech exam mix and point values, plus random, tricky-only and “my mistakes” tests.`,
                     `${mocks.length} hotových modelových testů ve složení a bodování české zkoušky, navíc náhodný, záludný test a test „moje chyby“.`))}</p>
          <span class="muted">${esc(tx(`${hist.length} taken so far`, `dosud absolvováno: ${hist.length}`))}</span></a>
        <a class="card tile" href="#/test/practical"><span class="ico">🚘</span><h3>${esc(tx('Practical exam – decision scenarios', 'Praktická zkouška – rozhodovací scénáře'))}</h3>
          <p>${esc(tx('Who goes first? What do you do? Mirror checks and quick reactions in 3D – works with VR headsets too (demo).', 'Kdo jede první? Co uděláte? Kontrola zrcátek a rychlé reakce ve 3D – funguje i s VR brýlemi (ukázka).'))}</p></a>
      </div>`;
  };
  draw();
  return { onLang: draw };
}
