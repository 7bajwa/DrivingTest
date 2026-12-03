import { tx, esc } from '../i18n.js';
import { load } from '../data.js';

export default async function mount(el) {
  const [qs, signs] = await Promise.all([load('questions'), load('signs')]);
  const tile = (href, ico, h, p, badge = '') => `<a class="card tile" href="${href}"><span class="ico">${ico}</span><h3>${esc(h)} ${badge}</h3><p>${esc(p)}</p></a>`;
  el.innerHTML = `
    <h1>📚 ${esc(tx('Learn', 'Učení'))}</h1>
    <div class="grid g2">
      ${tile('#/learn/etest', '🏛️', 'E-test', tx('The official question gazette (8 Oct 2026): 1141 questions in PDF order, videos, Czech keywords, English translation', 'Oficiální věstník otázek (8. 10. 2026): 1141 otázek v pořadí PDF, videa, klíčová slova, anglický překlad'), `<span class="badge green">${esc(tx('new', 'nové'))}</span>`)}
      ${tile('#/learn/rules', '📖', tx('Rules & laws', 'Pravidla a zákony'), tx('16 chapters as slides: priority, speed, parking, lights, accidents, first aid, points …', '16 kapitol jako slajdy: přednost, rychlost, stání, světla, nehody, první pomoc, body …'))}
      ${tile('#/learn/signs', '🛑', tx('Road signs & markings', 'Dopravní značky a značení'), tx(`${signs.length} signs with Czech and English names, search and quiz`, `${signs.length} značek s českým a anglickým názvem, hledání a kvíz`))}
      ${tile('#/learn/study', '🧠', tx('Question trainer (Anki-style)', 'Trenažér otázek (jako Anki)'), tx(`${qs.length} exam questions with spaced repetition`, `${qs.length} zkušebních otázek s opakováním v intervalech`))}
      ${tile('#/learn/browse', '📜', tx('Browse all questions', 'Procházet všechny otázky'), tx('Scroll through every question with the answer, filter by topic', 'Listujte všemi otázkami s odpovědí, filtr podle tématu'))}
      ${tile('#/learn/tricky', '⚡', tx('Tricky questions & traps', 'Záludné otázky a pasti'), tx('The recurring traps that cost most points – with the real rule behind each', 'Opakované pasti, které stojí nejvíc bodů – i se skutečným pravidlem'))}
      ${tile('#/learn/3d', '🎬', tx('3D rule explainers', '3D vysvětlení pravidel'), tx('Watch cars, trams and pedestrians show who goes first (basic set)', 'Auta, tramvaje a chodci ukážou, kdo jede první (základní sada)'))}
    </div>`;
}
