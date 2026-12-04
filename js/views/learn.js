import { tx, esc, getLang, isBoth } from '../i18n.js';
import { load } from '../data.js';
import { store } from '../store.js';
import { loadEtest, CH } from '../etest.js';

export default async function mount(el) {
  const [{ qs, words }, signs] = await Promise.all([loadEtest(), load('signs')]);
  const videos = qs.filter((q) => q.v).length;
  const draw = () => {
    const tile = (href, ico, h, p, topic) => `<a class="card tile" href="${href}"${topic ? ` data-topic="${topic}"` : ''}><span class="ico">${ico}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></a>`;
    const [main, second] = getLang() === 'cs' ? [2, 1] : [1, 2];
    el.innerHTML = `
      <h1>📚 ${esc(tx('Learn', 'Učení'))}</h1>
      <div class="grid g2">
        ${tile('#/learn/rules', '📖', tx('Rules & laws', 'Pravidla a zákony'), tx('16 chapters as slides: priority, speed, parking, lights, accidents, first aid, points …', '16 kapitol jako slajdy: přednost, rychlost, stání, světla, nehody, první pomoc, body …'))}
        ${tile('#/learn/signs', '🛑', tx('Road signs & markings', 'Dopravní značky a značení'), tx(`${signs.length} signs with Czech and English names, search and quiz`, `${signs.length} značek s českým a anglickým názvem, hledání a kvíz`))}
        ${tile('#/learn/study', '🧠', tx('Question trainer (Anki-style)', 'Trenažér otázek (jako Anki)'), tx('One by one with spaced repetition and explanations', 'Po jedné s opakováním v intervalech a vysvětlením'), 'all')}
        ${tile('#/learn/browse', '📜', tx('All questions', 'Všechny otázky'), tx(`${qs.length} exam questions with answers and explanations`, `${qs.length} zkušebních otázek s odpověďmi a vysvětlením`), 'all')}
        ${tile('#/learn/browse', '🎬', tx('Video situations', 'Videosituace'), tx(`${videos} questions with a video`, `${videos} otázek s videem`), 'video')}
        ${tile('#/learn/words', '🔑', tx('Czech keywords', 'Klíčová slova'), tx(`${words.length} recurring words with practice cards`, `${words.length} opakujících se slov s kartičkami`))}
        ${tile('#/learn/tricky', '⚡', tx('Tricky questions & traps', 'Záludné otázky a pasti'), tx('The recurring traps that cost most points – with the real rule behind each', 'Opakované pasti, které stojí nejvíc bodů – i se skutečným pravidlem'))}
        ${tile('#/learn/3d', '🧊', tx('3D rule explainers', '3D vysvětlení pravidel'), tx('Watch cars, trams and pedestrians show who goes first (basic set)', 'Auta, tramvaje a chodci ukážou, kdo jede první (základní sada)'))}
      </div>
      <h2 style="margin-top:22px">${esc(tx('Question chapters', 'Kapitoly otázek'))}</h2>
      <div class="chapters">${Object.entries(CH).map(([t, c]) => { const count = qs.filter((q) => q.t === t).length; return `<div class="card">
        <span class="ico">${c[0]}</span><h3>${esc(c[main])}${isBoth() ? `<span class="altsub">${esc(c[second])}</span>` : ''}</h3>
        <p class="muted">${count} ${esc(tx('questions', 'otázek'))}</p>
        <div class="row"><a class="btn sm pri" href="#/learn/study" data-topic="${t}">${esc(tx('Study', 'Studovat'))}</a><a class="btn sm" href="#/learn/browse" data-topic="${t}">${esc(tx('Questions', 'Otázky'))}</a></div></div>`; }).join('')}</div>`;
    // these links open the trainer or list with a clean set of filters
    el.querySelectorAll('[data-topic]').forEach((a) => a.addEventListener('click', () => { store.set('estudyTopic', a.dataset.topic); store.set('ekw', null); }));
  };
  draw();
  return { onLang: draw };
}
