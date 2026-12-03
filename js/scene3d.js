// Small three.js "traffic kit": roads, vehicles, pedestrians, signs and a time-line player.
// World units are metres. x = east, z = south (so "north" is up on the top-down map), y = up.
// Traffic drives on the RIGHT (Czech Republic).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const LANE = 1.75, ROAD_W = 7, STOP = 7.5, STOP_R = 15, FAR = 70, RING = 9;
const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const ANG = { E: 0, N: 90, W: 180, S: -90 };
const right = (v) => [-v[1], v[0]];

/** point on an arm: lane 'in' (traffic towards the centre), 'out' (away from it), 'mid' (road axis); dist from centre */
export function armPt(arm, lane, dist) {
  const d = DIRS[arm];
  if (lane === 'mid') return [d[0] * dist, d[1] * dist];
  const o = lane === 'in' ? right([-d[0], -d[1]]) : right(d);
  return [d[0] * dist + o[0] * LANE, d[1] * dist + o[1] * LANE];
}
const bez = (a, c, b, n = 14) => Array.from({ length: n - 1 }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

export function routePath(road, from, to, startDist = 45) {
  if (road === 'round') {
    const A0 = armPt(from, 'in', startDist), A1 = armPt(from, 'in', STOP_R), B1 = armPt(to, 'out', STOP_R), B0 = armPt(to, 'out', FAR);
    let pin = ANG[from] + 10, pout = ANG[to] - 10;
    while (pout <= pin + 15) pout += 360;
    const pts = [A0, A1];
    for (let p = pin; p <= pout; p += 6) { const r = (p * Math.PI) / 180; pts.push([RING * Math.cos(r), -RING * Math.sin(r)]); }
    const r = (pout * Math.PI) / 180; pts.push([RING * Math.cos(r), -RING * Math.sin(r)]);
    pts.push(B1, B0);
    return pts;
  }
  const A0 = armPt(from, 'in', startDist), A1 = armPt(from, 'in', STOP), B1 = armPt(to, 'out', STOP), B0 = armPt(to, 'out', FAR);
  const opposite = DIRS[from][0] === -DIRS[to][0] && DIRS[from][1] === -DIRS[to][1];
  if (opposite || from === to) return [A0, A1, B1, B0];
  const vA = DIRS[from];
  const ctrl = vA[0] === 0 ? [A1[0], B1[1]] : [B1[0], A1[1]];
  return [A0, A1, ...bez(A1, ctrl, B1), B1, B0];
}

// ------------------------------------------------------------------ materials / textures
const mats = {};
const lam = (c) => (mats[c] ??= new THREE.MeshLambertMaterial({ color: c }));
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };

function labelSprite(text, bg = '#d7141a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(8, 16, 240, 96, 28); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 64px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 66);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(4, 2, 1); s.position.y = 4.2; s.renderOrder = 10;
  return s;
}

// ------------------------------------------------------------------ vehicles & people
const PRESETS = {
  car: { L: 4.3, W: 1.9, H: 0.75, cab: 0.65, cabL: 2.3 },
  van: { L: 5.2, W: 2.0, H: 1.5, cab: 0.7, cabL: 1.6 },
  bus: { L: 11, W: 2.5, H: 2.9, cab: 0, cabL: 0, color: 0xf4c20d },
  truck: { L: 8, W: 2.5, H: 2.6, cab: 0.4, cabL: 2, color: 0x3b82f6 },
  ambulance: { L: 5.6, W: 2.1, H: 2.1, cab: 0.5, cabL: 1.8, color: 0xffffff, bar: 0x1d4ed8 },
  police: { L: 4.5, W: 1.9, H: 0.8, cab: 0.65, cabL: 2.2, color: 0xf5f5f5, bar: 0x1d4ed8 },
  train: { L: 30, W: 3, H: 3.6, cab: 0, cabL: 0, color: 0x1d4ed8 },
  tram: { L: 14, W: 2.4, H: 3.2, cab: 0, cabL: 0, color: 0xd7141a },
  schoolbus: { L: 9, W: 2.5, H: 2.8, cab: 0, cabL: 0, color: 0xf59e0b },
};

function mkVehicle(kind, color) {
  const p = PRESETS[kind] || PRESETS.car;
  const g = new THREE.Group();
  const col = color ?? p.color ?? 0x888888;
  const bodyM = lam(col);
  const lowH = p.cab ? p.H : p.H;
  g.add(box(p.W, lowH, p.L, bodyM, 0, 0.35 + lowH / 2, 0));
  if (p.cab) g.add(box(p.W * 0.86, p.cab, p.cabL, lam(0x20303f), 0, 0.35 + lowH + p.cab / 2, p.L * 0.05));
  else { // bus / tram windows band
    g.add(box(p.W + 0.02, p.H * 0.32, p.L * 0.9, lam(0x20303f), 0, 0.35 + p.H * 0.62, 0));
  }
  const wh = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14); wh.rotateZ(Math.PI / 2);
  const nW = p.L > 9 ? 3 : 2;
  for (let i = 0; i < nW; i++) for (const sx of [-1, 1]) {
    const z = nW === 2 ? (i ? p.L * 0.33 : -p.L * 0.33) : (-p.L * 0.36 + i * p.L * 0.36);
    const w = new THREE.Mesh(wh, lam(0x111111)); w.position.set(sx * (p.W / 2 - 0.05), 0.38, z); g.add(w);
  }
  const hl = lam(0xfff6c8), tl = lam(0xb91c1c);
  for (const sx of [-1, 1]) {
    g.add(box(0.35, 0.18, 0.06, hl, sx * p.W * 0.33, 0.35 + Math.min(lowH, 0.7) * 0.55, -p.L / 2 - 0.01));
    g.add(box(0.35, 0.18, 0.06, tl, sx * p.W * 0.33, 0.35 + Math.min(lowH, 0.7) * 0.55, p.L / 2 + 0.01));
  }
  // indicators: front + rear on each side (blink handled in tick)
  const ind = { left: [], right: [] };
  for (const side of ['left', 'right']) {
    const sx = side === 'left' ? -1 : 1;
    for (const sz of [-1, 1]) {
      const m = new THREE.MeshBasicMaterial({ color: 0x4a3200 });
      const b = box(0.22, 0.16, 0.1, m, sx * (p.W / 2 - 0.15), 0.35 + Math.min(lowH, 0.7) * 0.4, sz * (p.L / 2 + 0.03));
      g.add(b); ind[side].push(m);
    }
  }
  g.userData.ind = ind;
  if (p.bar) { // emergency light bar
    const m1 = new THREE.MeshBasicMaterial({ color: p.bar }), m2 = new THREE.MeshBasicMaterial({ color: 0xff2020 });
    g.add(box(0.5, 0.18, 0.3, m1, -0.35, 0.35 + lowH + (p.cab || 0) + 0.1, p.L * 0.05));
    g.add(box(0.5, 0.18, 0.3, m2, 0.35, 0.35 + lowH + (p.cab || 0) + 0.1, p.L * 0.05));
    g.userData.flash = [m1, m2];
  }
  g.userData.len = p.L;
  return g;
}

function mkPed(color = 0xe11d48) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.0, 10), lam(color)); body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lam(0xf1c9a5)); head.position.y = 1.65;
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8), lam(0x24324a)); legs.position.y = 0.25;
  g.add(body, head, legs); g.userData.len = 0.5; g.userData.bob = true;
  return g;
}

function mkBike(color = 0x16a34a) {
  const g = new THREE.Group();
  const w = new THREE.TorusGeometry(0.34, 0.04, 6, 16);
  for (const z of [-0.55, 0.55]) { const m = new THREE.Mesh(w, lam(0x111111)); m.rotation.y = Math.PI / 2; m.position.set(0, 0.36, z); g.add(m); }
  g.add(box(0.06, 0.06, 1.1, lam(0x333333), 0, 0.62, 0));
  const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.8, 10), lam(color)); rider.position.set(0, 1.15, 0.05);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lam(0xf1c9a5)); head.position.set(0, 1.75, 0);
  g.add(rider, head); g.userData.len = 1.8;
  return g;
}

function mkActor(a) {
  const k = a.kind || 'car';
  if (k === 'ped') return mkPed(a.color);
  if (k === 'bike') return mkBike(a.color);
  return mkVehicle(k, a.color);
}

// ------------------------------------------------------------------ road geometry
function buildRoad(spec, signTex) {
  const world = new THREE.Group();
  const road = spec.road || 'cross';
  const arms = spec.arms || (road === 'T' ? ['S', 'E', 'W'] : road === 'straight' || road === 'crossing' ? ['N', 'S'] : ['N', 'E', 'S', 'W']);
  const asphalt = new THREE.MeshLambertMaterial({ color: 0x3b4252 }), white = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }), yellow = new THREE.MeshBasicMaterial({ color: 0xf4c20d });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam(0x6fae5a)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; world.add(ground);
  const flat = (w, d, m, x, z, rot = 0, y = 0.02) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.rotation.z = rot; o.position.set(x, y, z); world.add(o); return o; };

  const hubR = road === 'round' ? 12 : 0;
  if (road === 'round') {
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.5, 12.5, 48), asphalt); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; world.add(ring);
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.25, 40), lam(0x8bc16f)); isl.position.y = 0.12; world.add(isl);
    const kerb = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.12, 6, 48), lam(0xd9d9d9)); kerb.rotation.x = Math.PI / 2; kerb.position.y = 0.25; world.add(kerb);
  } else {
    flat(ROAD_W, ROAD_W, asphalt, 0, 0, 0, 0.01);
  }
  for (const arm of arms) {
    const d = DIRS[arm], horiz = d[0] !== 0;
    const len = FAR - hubR, mid = hubR + len / 2;
    const cx = d[0] * (road === 'round' ? mid : 3.5 + (FAR - 3.5) / 2), cz = d[1] * (road === 'round' ? mid : 3.5 + (FAR - 3.5) / 2);
    const L = road === 'round' ? len : FAR - 3.5;
    flat(horiz ? L : ROAD_W, horiz ? ROAD_W : L, asphalt, cx, cz, 0, 0.01);
    // dashed centre line + stop line
    for (let r = (road === 'round' ? 15 : 12); r < FAR; r += 4) {
      const p = armPt(arm, 'mid', r);
      flat(horiz ? 2 : 0.15, horiz ? 0.15 : 2, white, p[0], p[1], 0, 0.03);
    }
    const sl = armPt(arm, 'in', road === 'round' ? STOP_R - 0.5 : STOP - 0.5);
    flat(horiz ? 0.4 : 3.2, horiz ? 3.2 : 0.4, white, sl[0], sl[1], 0, 0.03);
    for (const e of [-1, 1]) { // edge lines
      const o = right(d); const m1 = armPt(arm, 'mid', (road === 'round' ? 12 : 3.5) + L / 2);
      flat(horiz ? L : 0.12, horiz ? 0.12 : L, white, m1[0] + o[0] * e * 3.3, m1[1] + o[1] * e * 3.3, 0, 0.03);
    }
  }
  // zebra crossings: spec.zebra = [{arm, dist}]
  for (const z of spec.zebra || []) {
    const d = DIRS[z.arm], horiz = d[0] !== 0, c = armPt(z.arm, 'mid', z.dist);
    for (let i = -3; i <= 3; i++) flat(horiz ? 3 : 0.5, horiz ? 0.5 : 3, white, c[0] + (horiz ? 0 : i * 1), c[1] + (horiz ? i * 1 : 0), 0, 0.035);
  }
  // tram rails along one axis: spec.tram = 'EW' | 'NS'
  if (spec.tram) {
    const ew = spec.tram === 'EW';
    for (const o of [-0.72, 0.72]) flat(ew ? 140 : 0.12, ew ? 0.12 : 140, new THREE.MeshBasicMaterial({ color: 0xbfc5cf }), ew ? 0 : o, ew ? o : 0, 0, 0.04);
    flat(ew ? 140 : 2.4, ew ? 2.4 : 140, new THREE.MeshLambertMaterial({ color: 0x5a5f69 }), 0, 0, 0, 0.025);
  }
  // railway level crossing: spec.rail = true -> track across N-S road at z = -dist
  if (spec.rail) {
    const rz = spec.rail === true ? 0 : spec.rail;
    for (const o of [-0.72, 0.72]) flat(120, 0.12, new THREE.MeshBasicMaterial({ color: 0xbfc5cf }), 0, rz + o, 0, 0.05);
    for (let x = -50; x <= 50; x += 0.9) flat(0.25, 2.6, new THREE.MeshLambertMaterial({ color: 0x6b4f32 }), x, rz, 0, 0.03);
    // barriers
    for (const sz of [-1, 1]) { const b = box(ROAD_W / 2, 0.15, 0.15, lam(0xdc2626), sz * 1.75, 1.0, rz + sz * 5); world.add(b); }
  }
  // houses for context
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const colors = [0xe8d9b5, 0xd9a58a, 0xc7d4e0, 0xe9c46a, 0xb7c9a8];
  for (let i = 0; i < 60; i++) {
    const a = rnd() * Math.PI * 2, r = 20 + rnd() * 45, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const w = 6 + rnd() * 5, dd = 6 + rnd() * 5, h = 5 + rnd() * 6;
    if (Math.abs(x) - w / 2 < 8 || Math.abs(z) - dd / 2 < 8) continue; // keep roads clear
    const hb = box(w, h, dd, lam(colors[i % colors.length]), x, h / 2, z); world.add(hb);
    world.add(box(w + 0.4, 0.6, dd + 0.4, lam(0xa8553a), x, h + 0.3, z));
  }
  // signs
  for (const [arm, codes] of Object.entries(spec.signs || {})) {
    [].concat(codes).forEach((code, i) => {
      const tex = signTex(code); if (!tex) return;
      const d = DIRS[arm], o = right([-d[0], -d[1]]);
      const dist = (road === 'round' ? STOP_R : STOP) + 3 + i * 0;
      const p = [d[0] * dist + o[0] * 4.6, d[1] * dist + o[1] * 4.6];
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), lam(0x9aa3af)); pole.position.set(p[0], 1.3, p[1]); world.add(pole);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      pl.position.set(p[0], 2.6 + i * 1.2, p[1]); pl.rotation.y = Math.atan2(d[0], d[1]); world.add(pl);
    });
  }
  return world;
}

// ------------------------------------------------------------------ the stage
export function createStage(container, { signs = [] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9cdf0); scene.fog = new THREE.Fog(0xa9cdf0, 90, 220);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7a5a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(30, 60, 20); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const rig = new THREE.Group(); rig.add(camera); scene.add(rig); // rig lets VR move the viewer
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 8; controls.maxDistance = 130;

  const loader = new THREE.TextureLoader();
  const texCache = {};
  const signIdx = Object.fromEntries(signs.map((s) => [s.c, s.img]));
  const signTex = (code) => {
    if (!signIdx[code]) return null;
    return (texCache[code] ??= Object.assign(loader.load(`img/signs/${signIdx[code]}`), { colorSpace: THREE.SRGBColorSpace }));
  };

  const st = { renderer, scene, camera, rig, controls, t: 0, duration: 10, playing: false, speed: 1, actors: [], view: 'top', spec: null, onTick: null, hooks: [], look: { yaw: 0, pitch: 0 } };
  let world = null;

  function resize() {
    const w = container.clientWidth, h = container.clientHeight || w * 0.6;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container); resize();

  function sample(a, d) { // point + heading at path distance d
    const cum = a.cum; d = Math.max(0, Math.min(a.len, d));
    let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const p0 = a.path[i - 1], p1 = a.path[i], seg = cum[i] - cum[i - 1] || 1, f = (d - cum[i - 1]) / seg;
    return { x: p0[0] + (p1[0] - p0[0]) * f, z: p0[1] + (p1[1] - p0[1]) * f, vx: (p1[0] - p0[0]) / seg, vz: (p1[1] - p0[1]) / seg };
  }

  st.setSpec = (spec) => {
    if (world) { scene.remove(world); world.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    st.spec = spec; st.t = 0; st.actors = [];
    world = buildRoad(spec, signTex); scene.add(world);
    let dur = 4;
    for (const a of spec.actors || []) {
      const road = spec.road || 'cross';
      let path;
      if (a.path) path = a.path;
      else if (a.lane === 'mid') path = [armPt(a.from, 'mid', a.startDist ?? 60), armPt(a.to, 'mid', FAR)];
      else path = routePath(road, a.from, a.to, a.startDist ?? 40);
      const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      const len = cum[cum.length - 1];
      const speed = a.speed ?? (a.kind === 'ped' ? 1.4 : a.kind === 'bike' ? 4.5 : 9);
      // profile of (time → distance) key-points
      const kp = [{ t: 0, d: 0 }]; let t = a.delay ?? 0, d = 0;
      if (t > 0) kp.push({ t, d });
      for (const s of a.stops || (a.stop ? [a.stop] : [])) {
        const ds = Math.min(len, s.d ?? ((a.startDist ?? 40) - s.dist)); // s.dist: distance from centre on own arm
        const ts = t + Math.max(0, (ds - d) / speed);
        t = ts; d = Math.max(d, ds); kp.push({ t, d });
        if (s.until > t) { t = s.until; kp.push({ t, d }); }
      }
      t += (len - d) / speed; kp.push({ t, d: len });
      const obj = mkActor(a); obj.visible = true; world.add(obj);
      if (a.you) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 40), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; obj.add(ring);
      }
      if (a.label) obj.add(labelSprite(a.label, a.you ? '#d7141a' : '#11457e'));
      st.actors.push({ id: a.id, spec: a, obj, path, cum, len, kp, signal: a.signal || null, signalFrom: a.signalFrom ?? 0, signalTo: a.signalTo ?? 999, flash: obj.userData.flash });
      dur = Math.max(dur, kp[kp.length - 1].t + 0.5);
    }
    st.duration = Math.min(spec.duration ?? dur, 40);
    st.actors.forEach(place);
    st.setView(spec.view || 'top');
  };

  function distAt(a, t) {
    const kp = a.kp; if (t <= 0) return 0; if (t >= kp[kp.length - 1].t) return a.len;
    let i = 1; while (kp[i].t < t) i++;
    const k0 = kp[i - 1], k1 = kp[i], f = (t - k0.t) / ((k1.t - k0.t) || 1);
    return k0.d + (k1.d - k0.d) * f;
  }
  function place(a, now = 0) {
    const d = a.fn ? a.fn(st.t) : distAt(a, st.t), s = sample(a, d);
    a.obj.position.set(s.x, 0, s.z);
    a.obj.rotation.y = Math.atan2(-s.vx, -s.vz);
    if (a.obj.userData.bob) a.obj.position.y = Math.abs(Math.sin(st.t * 7)) * 0.05 * (d > 0 && d < a.len ? 1 : 0);
    const sig = a.signal, on = sig && st.t >= a.signalFrom && st.t <= a.signalTo && Math.floor(now * 2.5) % 2 === 0;
    const ind = a.obj.userData.ind;
    if (ind) for (const side of ['left', 'right']) for (const m of ind[side]) m.color.setHex(on && (sig === side || sig === 'hazard') ? 0xffa500 : 0x4a3200);
    a.obj.scale.setScalar(a.pulse && now < a.pulse ? 1 + 0.3 * Math.abs(Math.sin(now * 10)) : 1);
    if (a.flash) { const f = Math.floor(now * 6) % 2 === 0; a.flash[0].color.setHex(f ? 0x3b82f6 : 0x0b1a44); a.flash[1].color.setHex(f ? 0x400000 : 0xff2020); }
    return s;
  }
  st.actor = (id) => st.actors.find((a) => a.id === id);
  st.posOf = (id) => { const a = st.actor(id); return a ? { x: a.obj.position.x, z: a.obj.position.z, ry: a.obj.rotation.y } : null; };

  st.setView = (v) => {
    st.view = v;
    const you = st.actors.find((a) => a.spec.you);
    if (v === 'driver' && you) {
      controls.enabled = false;
      st.look = { yaw: 0, pitch: -0.04 };
    } else {
      st.view = 'top'; controls.enabled = true;
      const c = st.spec?.cam || { pos: [0, 44, 40], target: [0, 0, 0] };
      camera.position.set(...c.pos); controls.target.set(...c.target); controls.update();
    }
    rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
  };
  function driverCam() { // seat of the "you" car, left side (driver sits left in a left-hand-drive car)
    const you = st.actors.find((a) => a.spec.you); if (!you) return;
    const o = you.obj; const f = new THREE.Vector3(0, 0, -1).applyEuler(o.rotation), r = new THREE.Vector3(1, 0, 0).applyEuler(o.rotation);
    const pos = o.position.clone().addScaledVector(r, -0.4).addScaledVector(f, -0.1); pos.y = 1.3;
    camera.position.copy(pos);
    camera.rotation.set(st.look.pitch, o.rotation.y + st.look.yaw, 0, 'YXZ');
  }

  // drag to look around in driver view
  let drag = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { if (st.view === 'driver') drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointermove', (e) => { if (drag) { st.look.yaw -= (e.clientX - drag[0]) * 0.005; st.look.pitch = Math.max(-1, Math.min(1, st.look.pitch - (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; } });

  st.play = () => { if (st.t >= st.duration) st.t = 0; st.playing = true; };
  st.pause = () => { st.playing = false; };
  st.seek = (t) => { st.t = Math.max(0, Math.min(st.duration, t)); };
  st.reset = () => { st.t = 0; st.playing = false; };

  let last = performance.now(), clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock = now / 1000;
    if (st.playing) { st.t += dt * st.speed; if (st.t >= st.duration) { st.t = st.duration; st.playing = false; st.onEnd?.(); } }
    st.onTick?.(dt, st.t);
    for (const h of st.hooks) h(dt, clock);
    for (const a of st.actors) place(a, clock);
    if (st.view === 'driver' && !renderer.xr.isPresenting) driverCam(); else if (st.view === 'top') controls.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  st.dispose = () => { renderer.setAnimationLoop(null); renderer.dispose(); renderer.domElement.remove(); controls.dispose(); };
  return st;
}
