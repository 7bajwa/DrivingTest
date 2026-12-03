import { tx, L, esc } from '../i18n.js';
import { load } from '../data.js';
import { store } from '../store.js';
import { SCENARIOS } from '../scenarios.js';
import { GUIDE } from '../practical_guide.js';

const QUICK_SECONDS = 15;

export default async function mount(el, [id]) {
  const results = store.get('practical', {});
  if (!id) return list(el, results);
  if (id === 'guide') return guide(el);
  const sc = SCENARIOS.find((s) => s.id === id);
  if (!sc) { location.hash = '#/test/practical'; return; }
  return play(el, sc, results);
}

// ------------------------------------------------------------------ list
function list(el, results) {
  const pset = store.get('pset', null);
  const draw = () => {
    const done = pset && pset.done;
    el.innerHTML = `<div class="crumbs"><a href="#/test">${esc(tx('Test', 'Zkouška'))}</a> › ${esc(tx('Practical', 'Praktická'))}</div>
      <h1>🚘 ${esc(tx('Practical exam – decision scenarios', 'Praktická zkouška – rozhodovací scénáře'))}</h1>
      <p class="muted">${esc(tx('A demo of the decisions an examiner expects: who goes first, what to do, mirror checks and quick reactions. Every scenario runs in 3D – drag to look around, switch to the driver’s seat, or put on a VR headset.', 'Ukázka rozhodnutí, která zkoušející očekává: kdo jede první, co dělat, kontrola zrcátek a rychlá reakce. Každý scénář běží ve 3D – tažením se rozhlížíte, přepnete se na místo řidiče nebo si nasadíte VR brýle.'))}</p>
      ${done ? `<div class="card result"><div class="big ${done.score / done.total >= 0.8 ? 'pass' : 'fail'}">${done.score}/${done.total}</div><p>${esc(tx('Quick set finished', 'Rychlá sada dokončena'))}</p></div><br>` : ''}
      <div class="row" style="margin:12px 0"><a class="btn" href="#/test/practical/guide">📋 ${esc(tx('Exam guide & common mistakes', 'Průvodce zkouškou a časté chyby'))}</a><button class="btn pri" id="set">${esc(tx('▶ Quick set (6 random scenarios)', '▶ Rychlá sada (6 náhodných scénářů)'))}</button>
        <label class="chip" style="cursor:pointer"><input type="checkbox" id="quick" ${store.get('quick', false) ? 'checked' : ''}> ⏱ ${esc(tx(`Quick mode (${QUICK_SECONDS} s per decision)`, `Rychlý režim (${QUICK_SECONDS} s na rozhodnutí)`))}</label></div>
      <div class="grid g2">${SCENARIOS.map((s) => {
        const r = results[s.id];
        return `<a class="card tile" href="#/test/practical/${s.id}"><span class="ico">${s.icon}</span><h3>${esc(L(s.title))}</h3>
          <p>${esc(L(s.setup).slice(0, 120))}${L(s.setup).length > 120 ? '…' : ''}</p>
          <span><span class="badge">${esc({ decision: tx('Decision', 'Rozhodnutí'), mirror: tx('Mirror check', 'Kontrola zrcátek'), reaction: tx('Reaction', 'Reakce') }[s.type])}</span>
          ${r ? `<span class="badge ${r.ok ? 'green' : 'red'}">${r.ok ? '✓' : '✗'}</span>` : ''}</span></a>`;
      }).join('')}</div>`;
    el.querySelector('#quick').onchange = (e) => store.set('quick', e.target.checked);
    el.querySelector('#set').onclick = () => {
      const pool = SCENARIOS.filter((s) => s.type !== 'reaction').sort(() => Math.random() - 0.5).slice(0, 6);
      store.set('pset', { ids: pool.map((s) => s.id), i: 0, score: 0, total: 0 });
      location.hash = `#/test/practical/${pool[0].id}`;
    };
  };
  draw();
  return { onLang: draw };
}

// ------------------------------------------------------------------ one scenario
async function play(el, sc, results) {
  const { createStage } = await import('../scene3d.js');
  const signs = await load('signs');
  const quick = store.get('quick', false) && sc.type !== 'reaction';
  const pset = store.get('pset', null);
  const inSet = pset && !pset.done && pset.ids[pset.i] === sc.id;
  let answered = false, picked = null, looked = new Set(), timer = null, left = QUICK_SECONDS, reactionStop = null;

  el.innerHTML = `<div class="crumbs"><a href="#/test/practical">${esc(tx('Practical', 'Praktická'))}</a> › <span id="ct"></span>${inSet ? ` · <b>${pset.i + 1}/${pset.ids.length}</b>` : ''}</div>
    <h1 id="ti"></h1>
    <div class="stage" id="stage"><div class="hud"><span class="pill" id="timer" style="display:none"></span><span class="sp"></span><span class="pill" id="vrslot"></span></div><div class="cap" id="cap"></div></div>
    <div class="ctrls"><button class="btn" id="view"></button><button class="btn" id="replay" style="display:none"></button><span class="sp"></span><span id="vrnote" class="muted"></span></div>
    <div id="panel"></div>`;
  const $ = (s) => el.querySelector(s);
  const stage = createStage($('#stage'), { signs });
  let vr = null;

  function hudLabels() {
    $('#ct').textContent = L(sc.title); $('#ti').textContent = `${sc.icon} ${L(sc.title)}`;
    $('#view').textContent = stage.view === 'driver' ? tx('🗺️ Map view', '🗺️ Pohled shora') : tx('🚗 Driver view', '🚗 Pohled řidiče');
    $('#replay').textContent = tx('↺ Replay', '↺ Znovu přehrát');
    $('#cap').textContent = L(sc.setup);
  }
  $('#view').onclick = () => { stage.setView(stage.view === 'driver' ? 'top' : 'driver'); hudLabels(); };

  // ---------- VR (optional, needs a WebXR headset/browser)
  import('../vr.js').then(async (m) => {
    if (!(await m.vrSupported())) { $('#vrnote').textContent = tx('VR: open this page in a headset browser (WebXR) to enable the VR button.', 'VR: otevřete stránku v prohlížeči VR brýlí (WebXR) a objeví se tlačítko VR.'); return; }
    vr = m.attachVR(stage, $('#vrslot'), () => vrState());
  }).catch(() => {});
  const vrState = () => ({
    title: L(sc.title), text: answered ? L(sc.explain) : (sc.type === 'mirror' ? [L(sc.setup), ...Object.values(sc.looks).map(L)].join('  ') : `${L(sc.setup)}  ${L(sc.q || '')}`),
    options: sc.opts ? sc.opts.map(L) : [], picked, correct: answered ? sc.correct : null,
    onPick: (i) => choose(i),
  });

  if (sc.type === 'reaction') { hudLabels(); stage.setView('driver'); hudLabels(); reaction(); return { cleanup: () => { stage.dispose(); vr?.dispose?.(); }, onLang: () => { hudLabels(); } }; }

  stage.setSpec(sc.spec);
  hudLabels();
  stage.pause(); stage.seek(0);

  function startTimer() {
    if (!quick) return;
    $('#timer').style.display = ''; left = QUICK_SECONDS;
    const tick = () => { $('#timer').textContent = `⏱ ${left}`; if (left-- <= 0) { clearInterval(timer); if (!answered) choose(-1); } };
    tick(); timer = setInterval(tick, 1000);
  }

  function panel() {
    const lookBtns = sc.type === 'mirror' ? `<div class="card"><h3>${esc(tx('1 · Look around', '1 · Rozhlédněte se'))}</h3>
      <div class="chips">${[['rear', tx('🪞 Rear mirror', '🪞 Zpětné zrcátko')], ['left', tx('◀ Left mirror', '◀ Levé zrcátko')], ['right', tx('▶ Right mirror', '▶ Pravé zrcátko')], ['shoulder', tx('🔍 Shoulder check', '🔍 Přes rameno')]]
        .map(([k, l]) => `<button class="chip" data-look="${k}" aria-pressed="${looked.has(k)}" ${answered ? 'disabled' : ''}>${esc(l)}</button>`).join('')}</div>
      <div id="lookout" style="margin-top:10px">${[...looked].map((k) => `<div class="tip">${esc(L(sc.looks[k]))}</div>`).join('')}</div></div><br>` : '';
    const opts = `<div class="card qcard"><h3>${sc.type === 'mirror' ? esc(tx('2 · Decide', '2 · Rozhodněte se')) : esc(L(sc.q))}</h3>
      <div class="opts scen-opts">${sc.opts.map((o, i) => `<button class="opt ${answered ? (i === sc.correct ? 'ok' : i === picked ? 'bad' : '') : ''}" data-o="${i}" ${answered ? 'disabled' : ''}><span class="l">${'ABC'[i]}</span><span>${esc(L(o))}</span></button>`).join('')}</div></div>`;
    let after = '';
    if (answered) {
      const ok = picked === sc.correct;
      const checked = sc.type !== 'mirror' || (sc.needs || []).every((k) => looked.has(k));
      const pts = ok ? (checked ? 1 : 0.5) : 0;
      after = `<div class="explain ${ok && checked ? 'ok' : 'bad'}"><b>${picked === -1 ? esc(tx('Time is up! ', 'Čas vypršel! ')) : ok ? (checked ? '✅ ' : '⚠️ ') : '❌ '}</b>
        ${ok && !checked ? `<b>${esc(tx('Right decision, but you did not do all the checks – an examiner would note that.', 'Správné rozhodnutí, ale neprovedli jste všechny kontroly – zkoušející by to zapsal.'))}</b><br>` : ''}${esc(L(sc.explain))}</div>
        <div class="row" style="margin-top:12px"><span class="sp"></span>${inSet ? `<button class="btn pri" id="next">${esc(pset.i + 1 < pset.ids.length ? tx('Next scenario ›', 'Další scénář ›') : tx('Finish', 'Dokončit'))}</button>` : `<a class="btn pri" href="#/test/practical">${esc(tx('All scenarios', 'Všechny scénáře'))}</a>`}</div>`;
      sc._pts = pts;
    }
    $('#panel').innerHTML = lookBtns + opts + after;
    $('#panel').querySelectorAll('[data-look]').forEach((b) => b.onclick = () => {
      looked.add(b.dataset.look); const hid = sc.highlight?.[b.dataset.look];
      if (hid && stage.actor(hid)) stage.actor(hid).pulse = performance.now() / 1000 + 2.2;
      panel(); vr?.refresh?.();
    });
    $('#panel').querySelectorAll('[data-o]').forEach((b) => b.onclick = () => choose(Number(b.dataset.o)));
    $('#next')?.addEventListener('click', () => {
      const ps = store.get('pset'); ps.score += sc._pts; ps.total += 1; ps.i += 1;
      if (ps.i >= ps.ids.length) { ps.done = { score: ps.score, total: ps.total }; store.set('pset', ps); location.hash = '#/test/practical'; }
      else { store.set('pset', ps); location.hash = `#/test/practical/${ps.ids[ps.i]}`; }
    });
  }

  function choose(i) {
    if (answered) return;
    answered = true; picked = i; clearInterval(timer);
    results[sc.id] = { ok: i === sc.correct, at: Date.now() }; store.set('practical', results);
    stage.seek(0); stage.play(); $('#replay').style.display = '';
    $('#cap').textContent = L(sc.explain);
    panel(); vr?.refresh?.();
  }
  $('#replay').onclick = () => { stage.seek(0); stage.play(); };
  panel(); startTimer();
  return { cleanup: () => { clearInterval(timer); stage.dispose(); vr?.dispose?.(); }, onLang: () => { hudLabels(); panel(); } };

  // ------------------------------------------------------------------ reaction drill
  function reaction() {
    const G = 9.81, DECEL = 7.0, START = 130;
    stage.setSpec({
      road: 'straight', zebra: [], view: 'driver',
      actors: [
        { id: 'you', you: true, kind: 'car', color: 0xd7141a, path: [[1.75, START], [1.75, -150]], speed: 1 },
        { id: 'hz', kind: 'ped', color: 0xf59e0b, label: '', path: [[-3, 0], [7, 0]], speed: 1.8 },
      ],
    });
    stage.setView('driver');
    const you = stage.actor('you'), hz = stage.actor('hz');
    hz.obj.visible = false;
    let kmh = store.get('rxSpeed', 50);
    let st = null; // {phase, s, v, tOn, sh, sp, vp, tr}
    const reset = () => { st = { phase: 'ready', s: 0, v: 0 }; hz.obj.visible = false; hz.fn = () => 0; panelR(); };
    you.fn = () => (st ? st.s : 0);
    function begin() {
      st = { phase: 'drive', s: 0, v: kmh / 3.6, clock: 0, tOn: 2.2 + Math.random() * 2.2 };
      st.D = st.v * 1.15 + (st.v * st.v) / (2 * DECEL);
      panelR();
    }
    function press() {
      if (!st || st.phase !== 'drive' || st.sh == null) return;
      st.tr = st.clock - st.tOn; st.sp = st.s; st.vp = st.v; st.phase = 'brake'; st.bt = 0;
    }
    let lastT = performance.now();
    stage.onTick = () => {
      const nowT = performance.now(), dt = Math.min(0.25, (nowT - lastT) / 1000); lastT = nowT; // real time, so slow devices still measure reactions fairly
      if (!st || st.phase === 'ready' || st.phase === 'done') return;
      st.clock += dt;
      if (st.phase === 'drive' && st.sh == null && st.clock >= st.tOn) { // hazard appears
        st.sh = st.s + st.D; const z = START - st.sh;
        hz.path = [[-3, z], [7, z]]; hz.cum = [0, 10]; hz.len = 10; hz.fn = () => Math.min(10, Math.max(0, (st.clock - st.tOn) * 1.8));
        hz.obj.visible = true; $('#cap').textContent = '⚠️ ' + tx('BRAKE!', 'BRZDI!');
      }
      if (st.phase === 'drive') st.s += st.v * dt;
      else if (st.phase === 'brake') {
        const v0 = st.v; st.v = Math.max(0, v0 - DECEL * dt); st.s += ((v0 + st.v) / 2) * dt;
        if (st.v <= 0) finish(false);
      }
      if (st.sh != null && st.phase !== 'done' && st.s + 2.15 >= st.sh && st.v > 0) finish(true);
    };
    function finish(crash) {
      const sh = st.sh;
      st.phase = 'done'; st.crash = crash;
      if (crash) {
        const braked = st.phase === 'done' && st.sp != null;
        st.impact = braked ? Math.sqrt(Math.max(0, st.vp * st.vp - 2 * DECEL * Math.max(0, sh - 2.15 - st.sp))) * 3.6 : st.v * 3.6;
        st.s = sh - 2.15;
      }
      st.res = { tr: st.tr, reactDist: st.tr != null ? st.vp * st.tr : null, brakeDist: (st.vp ?? st.v) ** 2 / (2 * DECEL), margin: sh - 2.15 - st.s };
      results[sc.id] = { ok: !crash, at: Date.now() }; store.set('practical', results);
      panelR();
    }
    function panelR() {
      let body = '';
      if (!st || st.phase === 'ready') body = `<div class="card"><h3>${esc(tx('Choose your speed', 'Vyberte rychlost'))}</h3><div class="chips">${[30, 50, 70, 90].map((k) => `<button class="chip" data-kmh="${k}" aria-pressed="${k === kmh}">${k} km/h</button>`).join('')}</div>
        <p class="muted">${esc(tx('At this speed you travel', 'Touto rychlostí ujedete'))} <b>${(kmh / 3.6).toFixed(1)} m</b> ${esc(tx('every second.', 'za každou sekundu.'))}</p>
        <button class="btn pri" id="go">${esc(tx('Start driving', 'Rozjet se'))}</button></div>`;
      else if (st.phase === 'drive' || st.phase === 'brake') body = `<div class="card result"><button class="btn bad" id="brake" style="font-size:1.6rem;padding:22px 60px">🛑 ${esc(tx('BRAKE', 'BRZDI'))}</button>
        <p class="muted">${esc(tx('Space bar or tap works too. Wait for the hazard to appear.', 'Funguje i mezerník nebo klepnutí. Počkejte, až se nebezpečí objeví.'))}</p></div>`;
      else {
        const r = st.res;
        body = `<div class="card result"><div class="big ${st.crash ? 'fail' : 'pass'}">${st.crash ? '💥 ' + esc(tx('Collision', 'Srážka')) : '✅ ' + esc(tx('Stopped in time', 'Zastavili jste včas'))}</div>
          <div class="stat" style="justify-content:center;margin:12px 0">
            <div><b>${r.tr != null ? Math.round(r.tr * 1000) : '–'} ms</b><span>${esc(tx('reaction time', 'reakční doba'))}</span></div>
            <div><b>${r.reactDist != null ? r.reactDist.toFixed(1) : '–'} m</b><span>${esc(tx('reaction distance', 'dráha reakce'))}</span></div>
            <div><b>${r.brakeDist.toFixed(1)} m</b><span>${esc(tx('braking distance', 'brzdná dráha'))}</span></div>
            <div><b>${st.crash ? `${st.impact.toFixed(0)} km/h` : `${Math.max(0, r.margin).toFixed(1)} m`}</b><span>${esc(st.crash ? tx('impact speed', 'rychlost nárazu') : tx('spare distance', 'rezerva'))}</span></div></div>
          <p>${esc(L(sc.explain))}</p><div class="row" style="justify-content:center"><button class="btn pri" id="again">${esc(tx('Try again', 'Znovu'))}</button><a class="btn" href="#/test/practical">${esc(tx('All scenarios', 'Všechny scénáře'))}</a></div></div>`;
      }
      $('#panel').innerHTML = body;
      $('#panel').querySelectorAll('[data-kmh]').forEach((b) => b.onclick = () => { kmh = Number(b.dataset.kmh); store.set('rxSpeed', kmh); panelR(); });
      $('#go')?.addEventListener('click', begin);
      $('#brake')?.addEventListener('pointerdown', press);
      $('#again')?.addEventListener('click', reset);
    }
    const key = (e) => { if (e.code === 'Space') { e.preventDefault(); press(); } };
    document.addEventListener('keydown', key);
    $('#stage').addEventListener('pointerdown', () => press());
    const oldClean = stage.dispose; stage.dispose = () => { document.removeEventListener('keydown', key); oldClean(); };
    stage.play(); st = { phase: 'ready', s: 0, v: 0 }; hz.fn = () => 0; panelR();
  }
}

// ------------------------------------------------------------------ guide
function guide(el) {
  const draw = () => {
    el.innerHTML = `<div class="crumbs"><a href="#/test/practical">${esc(tx('Practical', 'Praktická'))}</a> › ${esc(tx('Exam guide', 'Průvodce'))}</div>
      <h1>📋 ${esc(tx('Practical exam guide', 'Průvodce praktickou zkouškou'))}</h1>
      <div class="card slide"><h2>${esc(tx('How the exam works', 'Jak zkouška probíhá'))}</h2><ul>${GUIDE.format.map((x) => `<li>${esc(L(x))}</li>`).join('')}</ul></div>
      <h2 style="margin-top:20px">⚠️ ${esc(tx('Most common reasons to fail', 'Nejčastější důvody neúspěchu'))}</h2>
      <p class="muted">${esc(tx('Ranked by how often driving schools, the ombudsman and real examiner notes mention them – not by statistics.', 'Řazeno podle toho, jak často je zmiňují autoškoly, ombudsman a skutečné zápisy zkoušejících – nejde o statistiku.'))}</p>
      <div class="grid g2">${GUIDE.mistakes.map((m, i) => `<div class="card"><b>${i + 1}. ${esc(L(m.t))}</b><p class="muted" style="margin:.4em 0 0">${esc(L(m.f))}</p></div>`).join('')}</div>
      <div class="grid g2" style="margin-top:20px">
        <div class="card"><h3>🔧 ${esc(tx('Vehicle check questions', 'Kontrola vozidla'))}</h3><ul>${GUIDE.carCheck.map((x) => `<li>${esc(L(x))}</li>`).join('')}</ul></div>
        <div class="card"><h3>🗓️ ${esc(tx('On the day', 'V den zkoušky'))}</h3><ul>${GUIDE.day.map((x) => `<li>${esc(L(x))}</li>`).join('')}</ul></div></div>
      <p class="muted" style="margin-top:16px;font-size:.85rem">${esc(tx('Sources: Act 247/2000 §§38–43, decree 167/2002 §19, Asociace autoškol material, Autoškolský ombudsman, Regional Court Brno 29 A 6/2020. Re-check amounts and rules before your exam.', 'Zdroje: zákon 247/2000 Sb. §§38–43, vyhláška 167/2002 Sb. §19, materiály Asociace autoškol, Autoškolský ombudsman, KS Brno 29 A 6/2020. Částky a pravidla před zkouškou ověřte.'))}</p>`;
  };
  draw();
  return { onLang: draw };
}
