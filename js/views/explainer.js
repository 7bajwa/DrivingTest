import { tx, L, esc } from '../i18n.js';
import { load } from '../data.js';
import { LESSONS } from '../lessons.js';

export default async function mount(el, [id]) {
  if (!id) {
    el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › ${esc(tx('3D explainers', '3D vysvětlení'))}</div>
      <h1>🎬 ${esc(tx('3D rule explainers', '3D vysvětlení pravidel'))}</h1>
      <p class="muted">${esc(tx('Basic set. Play the animation, orbit the camera with your finger or mouse, or switch to the driver’s seat.', 'Základní sada. Spusťte animaci, otáčejte kamerou prstem či myší nebo se přepněte na místo řidiče.'))}</p>
      <div class="grid g2">${LESSONS.map((l) => `<a class="card tile" href="#/learn/3d/${l.id}"><span class="ico">${l.icon}</span><h3>${esc(L(l.title))}</h3><p>${esc(L(l.rule))}</p></a>`).join('')}</div>`;
    return;
  }
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) { location.hash = '#/learn/3d'; return; }
  const { createStage } = await import('../scene3d.js');
  const signs = await load('signs');
  const idx = LESSONS.indexOf(lesson);
  el.innerHTML = `<div class="crumbs"><a href="#/learn">${esc(tx('Learn', 'Učení'))}</a> › <a href="#/learn/3d">${esc(tx('3D explainers', '3D vysvětlení'))}</a> › <span id="ct"></span></div>
    <h1 id="ti"></h1><p id="ru" class="muted"></p>
    <div class="stage" id="stage"><div class="hud"><span class="pill" id="time">0.0 s</span><span class="pill" id="viewlbl"></span></div><div class="cap" id="cap"></div></div>
    <div class="ctrls">
      <button class="btn pri" id="play"></button><button class="btn" id="step"></button><button class="btn" id="restart"></button>
      <input type="range" id="seek" min="0" max="1000" value="0" aria-label="time">
      <select id="spd"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select>
      <button class="btn" id="view"></button>
    </div>
    <div class="row"><a class="btn" href="#/learn/rules/${lesson.chapter}/0" id="rl"></a><span class="sp"></span>
      ${idx > 0 ? `<a class="btn" href="#/learn/3d/${LESSONS[idx - 1].id}">‹</a>` : ''}${idx < LESSONS.length - 1 ? `<a class="btn pri" href="#/learn/3d/${LESSONS[idx + 1].id}" id="nl"></a>` : ''}</div>`;
  const $ = (s) => el.querySelector(s);
  const stage = createStage($('#stage'), { signs });
  stage.setSpec(lesson.spec);
  stage.speed = 1;
  stage.play();

  const label = () => {
    $('#ct').textContent = L(lesson.title); $('#ti').textContent = `${lesson.icon} ${L(lesson.title)}`; $('#ru').textContent = L(lesson.rule);
    $('#play').textContent = stage.playing ? tx('⏸ Pause', '⏸ Pauza') : tx('▶ Play', '▶ Přehrát');
    $('#step').textContent = tx('Next step ⏭', 'Další krok ⏭'); $('#restart').textContent = tx('↺ Restart', '↺ Znovu');
    $('#view').textContent = stage.view === 'driver' ? tx('🗺️ Map view', '🗺️ Pohled shora') : tx('🚗 Driver view', '🚗 Pohled řidiče');
    $('#viewlbl').textContent = stage.view === 'driver' ? tx('Driver view – drag to look', 'Pohled řidiče – tažením se rozhlížíte') : tx('Drag to rotate · pinch/scroll to zoom', 'Táhnutím otáčíte · štípnutím/kolečkem zoom');
    $('#rl').textContent = tx('📖 Read the rules', '📖 Přečíst pravidla'); const nl = $('#nl'); if (nl) nl.textContent = tx('Next lesson ›', 'Další lekce ›');
  };
  label();
  let lastStep = -1;
  stage.onTick = (dt, t) => {
    let s = 0; lesson.steps.forEach((x, i) => { if (t >= x.t - 1e-6) s = i; });
    if (s !== lastStep) { lastStep = s; $('#cap').textContent = L(lesson.steps[s]); }
    $('#time').textContent = `${t.toFixed(1)} s`;
    if (document.activeElement !== $('#seek')) $('#seek').value = String(Math.round((t / stage.duration) * 1000));
  };
  stage.onEnd = label;
  $('#play').onclick = () => { stage.playing ? stage.pause() : stage.play(); label(); };
  $('#restart').onclick = () => { stage.seek(0); stage.play(); lastStep = -1; label(); };
  $('#step').onclick = () => {
    const nxt = lesson.steps.find((x) => x.t > stage.t + 0.05);
    stage.seek(nxt ? nxt.t : 0); stage.pause(); if (!nxt) lastStep = -1; label();
  };
  $('#seek').oninput = (e) => { stage.pause(); stage.seek((e.target.value / 1000) * stage.duration); label(); };
  $('#spd').onchange = (e) => { stage.speed = Number(e.target.value); };
  $('#view').onclick = () => { stage.setView(stage.view === 'driver' ? 'top' : 'driver'); label(); };
  return { cleanup: () => stage.dispose(), onLang: () => { label(); lastStep = -1; } };
}
