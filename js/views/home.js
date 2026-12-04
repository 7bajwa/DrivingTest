import { tx, esc } from '../i18n.js';
import { store } from '../store.js';
import { loadEtest } from '../etest.js';

export default async function mount(el) {
  const { qs } = await loadEtest();
  const srs = store.get('esrs', {});
  const seen = Object.keys(srs).length;
  const hist = store.get('exams', []).filter((h) => String(h.key).startsWith('etest'));
  const last = hist[hist.length - 1];
  const best = hist.reduce((m, h) => Math.max(m, h.pct), 0);
  el.innerHTML = `
    <section class="hero">
      <h1>🚗 DrivingTest</h1>
      <p>${esc(tx('Pass the Czech driving licence exam: learn the rules and signs, drill the full question bank, sit mock exams and practise real driving decisions in 3D.',
                   'Zvládněte českou zkoušku z autoškoly: naučte se pravidla a značky, projděte celou databázi otázek, vyzkoušejte si modelové testy a rozhodování za volantem ve 3D.'))}</p>
      <div class="row" style="margin-top:14px">
        <a class="btn pri" href="#/learn" style="background:#fff;color:#11457e;border-color:#fff">${esc(tx('Start learning', 'Začít se učit'))}</a>
        <a class="btn" href="#/test/theory" style="background:transparent;color:#fff;border-color:#ffffff88">${esc(tx('Take a mock exam', 'Modelový test'))}</a>
      </div>
    </section>
    <div class="grid g2">
      <a class="card tile" href="#/learn"><span class="ico">📚</span><h3>${esc(tx('Learn', 'Učení'))}</h3>
        <p>${esc(tx('Rules in slides · all road signs · Anki-style question trainer · interactive 3D explainers', 'Pravidla ve slajdech · všechny značky · trenažér otázek jako Anki · interaktivní 3D výklad'))}</p></a>
      <a class="card tile" href="#/test"><span class="ico">📝</span><h3>${esc(tx('Test', 'Zkouška'))}</h3>
        <p>${esc(tx('50-question mock theory exams (with tricky ones) · practical decision scenarios in 3D and VR', 'Modelové testy po 50 otázkách (i záludné) · praktické scénáře ve 3D a VR'))}</p></a>
    </div>
    <div class="card" style="margin-top:14px">
      <h3>${esc(tx('Your progress (saved on this device)', 'Váš pokrok (uloženo v tomto zařízení)'))}</h3>
      <div class="stat">
        <div><b>${seen}/${qs.length}</b><span>${esc(tx('questions studied', 'prostudovaných otázek'))}</span></div>
        <div><b>${hist.length}</b><span>${esc(tx('mock exams taken', 'absolvovaných testů'))}</span></div>
        <div><b>${hist.length ? best + '%' : '–'}</b><span>${esc(tx('best score', 'nejlepší výsledek'))}</span></div>
        <div><b>${last ? (last.passed ? '✅' : '❌') : '–'}</b><span>${esc(tx('last result', 'poslední výsledek'))}</span></div>
      </div>
      <div class="bar" style="margin-top:12px"><i style="width:${(seen / qs.length * 100).toFixed(1)}%"></i></div>
    </div>`;
}
