// Optional WebXR layer for the practical scenarios: seat the viewer in the "you" car and show the question as a floating panel.
// Select with a controller trigger OR by looking at an answer for ~1.8 s (gaze dwell, works with any headset/hand tracking).
import * as THREE from 'three';
import { VRButton } from 'three/addons/VRButton.js';

export async function vrSupported() {
  try { return !!(navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr'))); } catch { return false; }
}

const W = 1024, H = 768, DWELL = 1.8;

function wrap(g, text, x, y, maxW, lh) {
  let line = '', yy = y;
  for (const word of String(text).split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, yy); line = word; yy += lh; } else line = test;
  }
  if (line) { g.fillText(line, x, yy); yy += lh; }
  return yy;
}

export function attachVR(stage, slot, getState) {
  const { renderer, scene, rig, camera } = stage;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const btn = VRButton.createButton(renderer);
  Object.assign(btn.style, { position: 'static', display: 'inline-block', width: 'auto', padding: '4px 14px', margin: '0', font: '700 13px system-ui', borderRadius: '999px', background: '#d7141a', color: '#fff', border: '0', opacity: '1' });
  slot.appendChild(btn);

  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  panel.visible = false;
  let rects = [], hover = -1, dwell = 0, inVR = false;

  function draw() {
    const s = getState();
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(10,18,36,0.9)'; g.beginPath(); g.roundRect(0, 0, W, H, 36); g.fill();
    g.fillStyle = '#ffd400'; g.font = '700 36px system-ui,sans-serif'; g.textBaseline = 'top';
    let y = wrap(g, s.title, 40, 28, W - 80, 44);
    g.fillStyle = '#fff'; g.font = '30px system-ui,sans-serif';
    y = wrap(g, s.text, 40, y + 10, W - 80, 38) + 14;
    rects = [];
    const bh = Math.min(120, (H - y - 30) / Math.max(1, s.options.length) - 12);
    s.options.forEach((o, i) => {
      const r = { x: 40, y, w: W - 80, h: bh };
      rects.push(r);
      const done = s.correct != null;
      g.fillStyle = done ? (i === s.correct ? '#15803d' : i === s.picked ? '#b91c1c' : '#1f2a44') : (i === hover ? '#2563eb' : '#1f2a44');
      g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 18); g.fill();
      if (i === hover && !done) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(r.x, r.y + r.h - 8, r.w * Math.min(1, dwell / DWELL), 8); }
      g.fillStyle = '#fff'; g.font = '28px system-ui,sans-serif'; g.textBaseline = 'middle';
      g.fillText(`${'ABC'[i]}   ${o}`.slice(0, 80), r.x + 20, r.y + r.h / 2, r.w - 40);
      g.textBaseline = 'top'; y += bh + 12;
    });
    tex.needsUpdate = true;
  }

  const ray = new THREE.Raycaster();
  function pickAt(origin, dir) {
    ray.set(origin, dir);
    const hit = ray.intersectObject(panel, false)[0];
    if (!hit || !hit.uv) return -1;
    const px = hit.uv.x * W, py = (1 - hit.uv.y) * H;
    return rects.findIndex((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  }

  // controllers
  const ctrls = [0, 1].map((i) => {
    const c = renderer.xr.getController(i);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({ color: 0xffd400 }));
    c.add(line); c.addEventListener('selectstart', () => {
      const o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld); o.setFromMatrixPosition(c.matrixWorld);
      const i2 = pickAt(o, d), s = getState(); if (i2 >= 0 && s.correct == null) s.onPick(i2);
    });
    rig.add(c); return c;
  });

  function seat() {
    const you = stage.actors.find((a) => a.spec.you); if (!you) return;
    const o = you.obj;
    const r = new THREE.Vector3(1, 0, 0).applyEuler(o.rotation), f = new THREE.Vector3(0, 0, -1).applyEuler(o.rotation);
    rig.position.copy(o.position).addScaledVector(r, -0.4).addScaledVector(f, -0.1); rig.position.y = 0.15;
    rig.rotation.set(0, o.rotation.y, 0);
    if (panel.parent !== o) { o.add(panel); panel.position.set(0, 1.9, -4.2); }
  }

  const hook = (dt) => {
    if (!inVR) return;
    seat();
    const s = getState();
    if (s.correct != null) { if (hover !== -1) { hover = -1; } draw(); return; }
    const o = new THREE.Vector3(), d = new THREE.Vector3(); camera.getWorldPosition(o); camera.getWorldDirection(d);
    const h = pickAt(o, d);
    if (h !== hover) { hover = h; dwell = 0; } else if (h >= 0) { dwell += dt; if (dwell >= DWELL) { dwell = 0; s.onPick(h); } }
    draw();
  };
  (stage.hooks ??= []).push(hook);

  renderer.xr.addEventListener('sessionstart', () => { inVR = true; stage.view = 'vr'; stage.controls.enabled = false; panel.visible = true; stage.play?.(); draw(); });
  renderer.xr.addEventListener('sessionend', () => { inVR = false; panel.visible = false; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); stage.setView('top'); });

  return {
    refresh: () => { if (inVR) draw(); },
    dispose: () => { stage.hooks = (stage.hooks || []).filter((x) => x !== hook); btn.remove(); },
  };
}
