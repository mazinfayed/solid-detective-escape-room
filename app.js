import * as THREE from './libs/three.module.js';

/* ---------- أدوات صغيرة ---------- */
const $ = (id) => document.getElementById(id);
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const num = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);
const params = new URLSearchParams(location.search);
const TEST = params.has('test'); // للاختبار الآلي فقط

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- المجسمات الستة بمسميات كتاب المدرسة ---------- */
const SOLIDS = {
  cone:     { name: 'المخروط',            color: 0xe94b7d, thing: 'قمع الآيس كريم' },
  prism:    { name: 'متوازي المستطيلات',  color: 0x8e5cf0, thing: 'علبة المناديل والصندوق الطويل' },
  cube:     { name: 'المكعب',             color: 0x3d8bff, thing: 'علبة الهدية المربعة' },
  sphere:   { name: 'الكرة', fem: true,   color: 0xff8a3d, thing: 'كرة القدم والكرة الأرضية' },
  cylinder: { name: 'الأسطوانة', fem: true, color: 0x2fbf71, thing: 'علبة الحفظ والعلبة المعدنية' },
  pyramid:  { name: 'الهرم',              color: 0xf2a33a, thing: 'أهرامات الجيزة' },
};
const ORDER = ['cone', 'prism', 'cube', 'sphere', 'cylinder', 'pyramid'];
const hz = (k) => (SOLIDS[k].fem ? 'هذه' : 'هذا');
const resembles = (k) => (SOLIDS[k].fem ? 'تشبه ' : 'يشبه ') + SOLIDS[k].thing;

/* ---------- المشهد ---------- */
const canvas = $('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, preserveDrawingBuffer: TEST });
} catch (e) {
  window.__showErr && window.__showErr('جهازك لا يشغّل الرسوم ثلاثية الأبعاد. جرّب متصفحاً آخر أو جهازاً آخر.');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x2b2170, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7fb8, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(2.5, 5, 6);
scene.add(sun);

const stageG = new THREE.Group();   // كل ما يخص الباب الحالي
scene.add(stageG);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.5, metalness: 0.05 }, o));

/* الجدار: ورق جدران بنقوش معينات */
const wallTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#4b3bb0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5d4cc8'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(64, 14); g.lineTo(104, 64); g.lineTo(64, 114); g.lineTo(24, 64); g.closePath(); g.stroke();
  g.fillStyle = '#6a59d6';
  for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
});
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
wallTex.repeat.set(26, 26);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 }));
wall.position.z = -1.45;
scene.add(wall);

/* ---------- الأشياء التي على الرفوف ---------- */
const edgeMat = new THREE.LineBasicMaterial({ color: 0x16324f });
function addEdges(mesh) { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat)); return mesh; }
function cylM(r, h, color, y, o) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), mat(color, o)); m.position.y = y; return m; }
function boxM(w, h, d, color, y, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o)); m.position.y = y; return m; }

const footballTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.fillStyle = '#20232a';
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
    const x = i * 44 + (j % 2) * 22, y = 20 + j * 44;
    g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.2832 + 0.3; g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } g.fill();
  }
});
const globeTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#2f7de0'; g.fillRect(0, 0, w, h); g.fillStyle = '#46b86a';
  for (const [x, y, rx, ry] of [[50, 50, 30, 22], [120, 70, 22, 30], [190, 40, 34, 18], [215, 90, 18, 14], [90, 100, 16, 10]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
});
function paperTex(kind) {
  return canvasTex(256, 256, (g, w, h) => {
    if (kind === 'board') {
      g.fillStyle = '#245f43'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeRect(62, 62, 132, 132);
    } else {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#16324f'; g.lineWidth = 8; g.fillStyle = kind === 'circle' ? '#7fb8ff' : '#7fe0a0';
      g.beginPath();
      if (kind === 'circle') g.arc(128, 128, 82, 0, 7);
      else { g.moveTo(128, 40); g.lineTo(218, 210); g.lineTo(38, 210); g.closePath(); }
      g.fill(); g.stroke();
    }
  });
}
function makeThing(kind) {
  const g = new THREE.Group(); let h = 1;
  switch (kind) {
    case 'can': g.add(cylM(0.4, 0.7, 0x3bb273, 0.35), cylM(0.42, 0.05, 0xd8dde3, 0.025, { metalness: 0.7 }), cylM(0.42, 0.05, 0xd8dde3, 0.675, { metalness: 0.7 })); h = 0.7; break;
    case 'metal': g.add(cylM(0.3, 0.95, 0xc9d1d9, 0.475, { metalness: 0.85, roughness: 0.25 }), cylM(0.31, 0.3, 0xe63946, 0.5), cylM(0.3, 0.04, 0x9aa5b1, 0.93, { metalness: 0.8 })); h = 0.95; break;
    case 'drum': g.add(cylM(0.5, 0.5, 0xd62828, 0.25), cylM(0.505, 0.03, 0xf6f6f6, 0.515), cylM(0.52, 0.05, 0xf2c14e, 0.025), cylM(0.52, 0.05, 0xf2c14e, 0.475)); h = 0.55; break;
    case 'gift': g.add(boxM(0.8, 0.8, 0.8, 0x3d8bff, 0.4), boxM(0.84, 0.82, 0.14, 0xffd23f, 0.4), boxM(0.14, 0.82, 0.84, 0xffd23f, 0.4)); h = 0.8; break;
    case 'tissue': g.add(boxM(1.15, 0.5, 0.65, 0x8e5cf0, 0.25), boxM(0.6, 0.02, 0.18, 0xffffff, 0.51)); h = 0.52; break;
    case 'icecream': {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 32).rotateX(Math.PI), mat(0xd9a066)); cone.position.y = 0.5;
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 16), mat(0xff9fc4)); scoop.position.y = 0.92;
      g.add(cone, scoop, cylM(0.09, 0.14, 0x9aa5b1, 0.07)); h = 1.2; break;
    }
    case 'pyramid': { const m = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.85, 4).rotateY(Math.PI / 4), mat(0xe6b85c)); m.position.y = 0.425; g.add(addEdges(m)); h = 0.85; break; }
    case 'football': { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), mat(0xffffff, { map: footballTex })); m.position.y = 0.42; g.add(m); h = 0.84; break; }
    case 'hat': { const m = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.95, 32), mat(0xe94b7d)); m.position.y = 0.475; const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mat(0xffd23f)); b.position.y = 0.97; g.add(m, b); h = 1.05; break; }
    case 'traffic': { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 32), mat(0xff7a1a)); m.position.y = 0.04 + 0.425; g.add(m, boxM(0.8, 0.08, 0.8, 0x333a44, 0.04)); h = 0.9; break; }
    case 'tennis': { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), mat(0xd7e84b)); m.position.y = 0.3; g.add(m); h = 0.6; break; }
    case 'globe': { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), mat(0xffffff, { map: globeTex })); m.position.y = 0.42; g.add(m); h = 0.84; break; }
    default: { // ورقة أو سبورة عليها شكل مرسوم، تستند إلى الجدار
      const tex = paperTex(kind);
      const side = mat(kind === 'board' ? 0x8a5a2b : 0xf4f4f4);
      const front = new THREE.MeshBasicMaterial({ map: tex });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.04), [side, side, side, side, front, side]);
      m.position.y = 0.5; m.rotation.x = -0.1; g.add(m); h = 1;
    }
  }
  g.userData.h = h;
  return g;
}

/* مجسمات كبيرة بصورتها الهندسية القياسية للأبواب الثاني والثالث والرابع */
function makeSolid(key) {
  let geo;
  if (key === 'cube') geo = new THREE.BoxGeometry(1.25, 1.25, 1.25);
  else if (key === 'prism') geo = new THREE.BoxGeometry(1.8, 0.95, 1.15);
  else if (key === 'pyramid') geo = new THREE.ConeGeometry(0.95, 1.5, 4).rotateY(Math.PI / 4);
  else if (key === 'cylinder') geo = new THREE.CylinderGeometry(0.62, 0.62, 1.4, 48);
  else if (key === 'cone') geo = new THREE.ConeGeometry(0.78, 1.5, 48);
  else geo = new THREE.SphereGeometry(0.78, 48, 32);
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, mat(SOLIDS[key].color, { roughness: 0.45 }));
  mesh.position.y = -geo.boundingBox.min.y;
  if (['cube', 'prism', 'pyramid'].includes(key)) addEdges(mesh);
  const g = new THREE.Group(); g.add(mesh);
  g.userData.h = geo.boundingBox.max.y - geo.boundingBox.min.y;
  return g;
}

/* ---------- الباب ---------- */
let door = null;
function makeDoor(n, cx, cy) {
  const g = new THREE.Group();
  g.position.set(cx, cy, -1.25);
  const wood = mat(0x4a2e14, { roughness: 0.8 });
  const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wood); m.position.set(x, y, 0); g.add(m); };
  bar(1.5, 0.14, 0, 1.0); bar(0.14, 2.0, -0.68, 0); bar(0.14, 2.0, 0.68, 0);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.9), new THREE.MeshBasicMaterial({ color: 0xfff1a8 }));
  light.position.set(0, 0, -0.06); light.visible = false; g.add(light);
  const pivot = new THREE.Group(); pivot.position.set(-0.55, 0, 0.02); g.add(pivot);
  const numTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#8a5a2b'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6b4220'; c.lineWidth = 6; c.strokeRect(24, 24, 208, 208);
    c.fillStyle = '#ffd23f'; c.font = 'bold 150px "Segoe UI", Tahoma, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(num(n), 128, 140);
  });
  const sideM = mat(0x6b4220);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.86, 0.07), [sideM, sideM, sideM, sideM, new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.7 }), sideM]);
  panel.position.x = 0.55; pivot.add(panel);
  const lock = new THREE.Group(); lock.position.set(0.92, -0.2, 0.06); pivot.add(lock);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), mat(0xd9a520, { metalness: 0.6, roughness: 0.35 })); lock.add(body);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20, Math.PI), mat(0xbfc7d0, { metalness: 0.8, roughness: 0.3 }));
  shackle.position.y = 0.1; lock.add(shackle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mat(0xd9a520, { metalness: 0.6 })); knob.position.set(0.9, 0.2, 0.08); pivot.add(knob);
  door = { g, pivot, lock, body, shackle, light, n };
  return g;
}
function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    (function step() {
      const k = Math.min(1, (performance.now() - t0) / ms);
      fn(k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(step); else res();
    })();
  });
}
async function openDoor() {
  sfx.win();
  await tween(500, (k) => { door.shackle.position.y = 0.1 + 0.07 * k; door.shackle.rotation.z = 0.5 * k; door.body.material.color.setHex(k > 0.5 ? 0x2fbf71 : 0xd9a520); });
  door.light.visible = true;
  await tween(900, (k) => { door.pivot.rotation.y = -1.45 * k; });
}

/* ---------- الكاميرا تتسع للمشهد كله ---------- */
let fitState = { box: null, top: 0.12, bottom: 0.3, pitch: 0.12 };
function fitCamera() {
  const { box, top, bottom } = fitState;
  if (!box) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const region = Math.max(0.3, 1 - top - bottom);
  const dist = Math.max(size.y / (2 * t * region), size.x / (2 * t * camera.aspect));
  const delta = (top - bottom) / 2;
  const ty = c.y + delta * 2 * t * dist;
  camera.position.set(c.x, ty + Math.tan(fitState.pitch) * dist, box.max.z + dist);
  camera.lookAt(c.x, ty, 0);
  camera.updateProjectionMatrix();
  wall.position.y = c.y;
}
window.addEventListener('resize', fitCamera);

/* ---------- الصوت ---------- */
let actx = null;
function beep(freqs, dur = 0.12) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    for (const f of freqs) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
      t += dur * 0.8;
    }
  } catch (e) { /* لا شيء */ }
}
const sfx = { good: () => beep([660, 880]), bad: () => beep([220, 180], 0.15), win: () => beep([523, 659, 784, 1046]), tick: () => beep([740], 0.07) };

/* ---------- الواجهة ---------- */
const state = { stage: -1, mistakes: 0, hints: 0, wrongInRound: 0 };
let S = null; // حالة الباب الحالي
const msg = $('msg'), btn = $('btn'), card = $('card'), choicesEl = $('choices');
let btnAction = null;

function say(text, kind) {
  msg.textContent = text;
  card.classList.remove('good', 'bad');
  if (kind) card.classList.add(kind);
}
function setBtn(label, fn) {
  if (!label) { btn.classList.add('hidden'); btnAction = null; return; }
  btn.textContent = label; btn.classList.remove('hidden'); btnAction = fn;
}
btn.addEventListener('click', () => { if (btnAction) btnAction(); });
function setChoices(options, onPick, cls) {
  choicesEl.innerHTML = '';
  if (!options) { choicesEl.classList.add('hidden'); return; }
  choicesEl.className = cls || '';
  for (const o of options) {
    const b = document.createElement('button');
    b.textContent = o.label; b.dataset.key = o.key;
    b.addEventListener('click', () => { if (!b.disabled) onPick(o.key, b); });
    choicesEl.appendChild(b);
  }
}
function lockChoices() { choicesEl.querySelectorAll('button').forEach((b) => { b.disabled = true; }); }
function pop(text, x, y, bad) {
  const d = document.createElement('div');
  d.className = 'pop' + (bad ? ' bad' : '');
  d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px';
  $('pops').appendChild(d);
  setTimeout(() => d.remove(), 1000);
}
function wrong() { state.mistakes++; state.wrongInRound++; sfx.bad(); }
function drawPips(openN) {
  const p = $('pips'); p.innerHTML = '';
  const opened = openN === undefined ? state.stage : openN;
  for (let i = 0; i < 5; i++) {
    const s = document.createElement('span');
    s.className = 'pip' + (i < opened ? ' open' : i === state.stage ? ' now' : '');
    s.textContent = i < opened ? '✓' : num(i + 1);
    p.appendChild(s);
  }
}
function clearStage() {
  for (const m of [...stageG.children]) stageG.remove(m);
  $('labels').innerHTML = '';
  S = null; door = null;
}
function addLabel(text, anchor) {
  const el = document.createElement('div');
  el.className = 'label'; el.textContent = text;
  $('labels').appendChild(el);
  return { el, anchor };
}

/* ---------- بناء الغرفة: رفوف أو منصة واحدة، والباب فوقها ---------- */
const CELL_W = 1.45, CELL_H = 1.75, OBJ_Z = -0.7;
function addShelf(cx, y, width) {
  const p = boxM(width, 0.12, 0.95, 0xb9824a, y - 0.06); p.position.x = cx; p.position.z = -0.75;
  stageG.add(p);
}
function finishRoom(doorN, doorBottom, lowest, topFrac, bottomFrac, pitch = 0.12) {
  const wide = window.innerWidth / window.innerHeight >= 1.1;
  let dg;
  if (wide) {
    const cb = new THREE.Box3().setFromObject(stageG);
    dg = makeDoor(doorN, Math.max(Math.abs(cb.min.x), Math.abs(cb.max.x)) + 1.3, (cb.min.y + cb.max.y) / 2 + 0.25);
    topFrac = 0.1; bottomFrac *= 0.62;
  } else dg = makeDoor(doorN, 0, doorBottom + 1.0);
  stageG.add(dg);
  const box = new THREE.Box3().setFromObject(stageG);
  box.min.y = Math.min(box.min.y, lowest);
  box.expandByVector(new THREE.Vector3(0.25, 0.1, 0));
  fitState = { box, top: topFrac, bottom: bottomFrac, pitch };
  fitCamera();
}
// رفوف بعدد n من الأشياء: يعيد المواضع
function buildShelves(things, labelsOn, opt = {}) {
  const n = things.length;
  const wide = window.innerWidth / window.innerHeight >= 1.1;
  const cols = n === 8 && wide ? 4 : 3, rows = Math.ceil(n / cols);
  const totalW = cols * CELL_W + 0.3;
  const placed = [];
  if (opt.shelf !== false) for (let r = 0; r < rows; r++) addShelf(0, (rows - 1 - r) * CELL_H, totalW);
  things.forEach((t, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    const x = (c - (inRow - 1) / 2) * CELL_W, y = (rows - 1 - r) * CELL_H;
    const g = t.obj; g.position.set(x, y, OBJ_Z);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.2, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.y = 0.6; g.add(proxy);
    const it = Object.assign({ g, x, y, caught: false, hintUntil: 0, shake: 0 }, t);
    proxy.userData.item = it;
    stageG.add(g);
    if (labelsOn) it.label = addLabel(t.name, new THREE.Vector3(x, y - 0.12, OBJ_Z + 0.5));
    placed.push(it);
  });
  return { items: placed, rows, cols };
}
function setGlow(g, on) {
  g.traverse((o) => {
    if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.setHex(on ? 0xffb300 : 0x000000); o.material.emissiveIntensity = on ? 0.55 : 1; }
  });
}

/* ---------- الباب الأول: أجد مجسمات في الغرفة ---------- */
function stage1() {
  const things = shuffle([
    { id: 'can', name: 'علبة الحفظ', solid: true, obj: makeThing('can') },
    { id: 'gift', name: 'علبة الهدية', solid: true, obj: makeThing('gift') },
    { id: 'football', name: 'كرة القدم', solid: true, obj: makeThing('football') },
    { id: 'circle', name: 'دائرة مرسومة على ورقة', solid: false, obj: makeThing('circle') },
    { id: 'board', name: 'مربع مرسوم على السبورة', solid: false, obj: makeThing('board') },
    { id: 'triangle', name: 'مثلث مرسوم على ورقة', solid: false, obj: makeThing('triangle') },
  ]);
  const { items, rows } = buildShelves(things, true);
  finishRoom(1, (rows - 1) * CELL_H + 1.35, -0.75, 0.12, 0.22);
  S = { kind: 'find', items, need: 3, found: 0 };
  $('counter').textContent = 'وجدت: ' + num(0) + ' من ' + num(3);
  say('المجسم شيء حقيقي له طول وعرض وارتفاع. المس ثلاثة أشياء على الرفوف هي مجسمات.');
  setBtn(null); setChoices(null);
}
function onFindTap(it, x, y) {
  if (it.caught) return;
  if (it.solid) {
    it.caught = true; S.found++;
    setGlow(it.g, true); it.label.el.classList.add('found');
    sfx.good(); pop(it.name + '!', x, y);
    $('counter').textContent = 'وجدت: ' + num(S.found) + ' من ' + num(S.need);
    if (S.found === S.need) { say('أحسنت! الأشياء الثلاثة مجسمات، فكل منها حقيقي وله طول وعرض وارتفاع.', 'good'); stageDone(); }
    else say('أحسنت! ' + it.name + ' مجسم، فهو شيء حقيقي له طول وعرض وارتفاع. ابحث عن مجسم آخر.', 'good');
  } else {
    wrong(); it.shake = 1;
    pop('ليس مجسماً', x, y, true);
    let t = 'هذا شكل مرسوم على سطح مسطح، وليس مجسماً. المجسم له طول وعرض وارتفاع.';
    if (state.wrongInRound >= 2) {
      const r = S.items.find((q) => q.solid && !q.caught);
      if (r) { r.hintUntil = performance.now() + 3500; state.hints++; t += ' تلميح: انظر إلى الشيء الذي يومض.'; }
    }
    say(t, 'bad');
  }
}

/* ---------- الباب الثاني: أي شيء يشبه المجسم؟ ---------- */
const THING_AS = { can: 'cylinder', gift: 'cube', icecream: 'cone', tissue: 'prism', drum: 'cylinder', globe: 'sphere', pyramid: 'pyramid', football: 'sphere' };
const THING_NAME = { can: ['علبة الحفظ', 1], gift: ['علبة الهدية', 1], icecream: ['قمع الآيس كريم', 0], tissue: ['علبة المناديل', 1], drum: ['الطبل', 0], globe: ['الكرة الأرضية', 1], pyramid: ['أهرامات الجيزة', 1], football: ['كرة القدم', 1] };
const LIKE = [
  { solid: 'cylinder', opts: ['can', 'gift', 'icecream'] },
  { solid: 'prism', opts: ['drum', 'tissue', 'globe'] },
  { solid: 'cone', opts: ['pyramid', 'football', 'icecream'] },
];
function stage2() {
  const plank = boxM(4.6, 0.12, 1.2, 0xb9824a, CELL_H + 0.15 - 0.06); plank.position.z = -0.75; stageG.add(plank);
  S = { kind: 'like', rounds: shuffle(LIKE), idx: 0, items: [], solidG: null, spinG: null, autoSpin: true, drag: 'xy' };
  addLikeRound();
  finishRoom(2, CELL_H + 0.15 + 1.5 + 0.3, -0.75, 0.12, 0.24);
  say2();
}
function addLikeRound() {
  const r = S.rounds[S.idx];
  for (const it of S.items) { stageG.remove(it.g); if (it.label) it.label.el.remove(); }
  if (S.solidG) stageG.remove(S.solidG);
  const things = shuffle(r.opts).map((id) => ({ id, name: THING_NAME[id][0], f: !!THING_NAME[id][1], right: THING_AS[id] === r.solid, as: THING_AS[id], obj: makeThing(id) }));
  const { items } = buildShelves(things, true, { shelf: S.idx === 0 });
  S.items = items;
  const g = makeSolid(r.solid); g.scale.setScalar(0.85); g.position.set(0, CELL_H + 0.15, -0.7); g.rotation.set(0.1, 0.6, 0);
  stageG.add(g); S.solidG = g; S.spinG = g; S.autoSpin = true;
  state.wrongInRound = 0;
}
function say2() {
  $('counter').textContent = 'سؤال ' + num(S.idx + 1) + ' من ' + num(S.rounds.length);
  say('هذا مجسم. المس الشيء الذي يشبهه من الأشياء الثلاثة على الرف. اسحب المجسم لتراه من كل الجهات.');
  setBtn(null); setChoices(null);
}
function onLikeTap(it, x, y) {
  if (it.caught || S.roundDone) return;
  const r = S.rounds[S.idx], target = SOLIDS[r.solid];
  if (it.right) {
    it.caught = true; S.roundDone = true;
    setGlow(it.g, true); it.label.el.classList.add('found');
    sfx.good(); pop(it.name + '!', x, y);
    const last = S.idx === S.rounds.length - 1;
    say('أحسنت! ' + it.name + ' ' + (it.f ? 'تشبه ' : 'يشبه ') + target.name + '.', 'good');
    if (last) stageDone(); else setBtn('السؤال التالي', () => { S.idx++; S.roundDone = false; addLikeRound(); say2(); });
  } else {
    wrong(); it.shake = 1;
    pop('ليس هذا', x, y, true);
    let t = it.name + ' ' + (it.f ? 'تشبه ' : 'يشبه ') + SOLIDS[it.as].name + '، وليس ' + target.name + '. جرّب شيئاً آخر.';
    if (state.wrongInRound >= 2) {
      const q = S.items.find((o) => o.right);
      if (q) { q.hintUntil = performance.now() + 3500; state.hints++; t += ' تلميح: انظر إلى الشيء الذي يومض.'; }
    }
    say(t, 'bad');
  }
}

/* ---------- الباب الثالث: أسمّي المجسم من صورته ---------- */
const DISTRACT = { cube: ['prism', 'pyramid'], prism: ['cube', 'cylinder'], pyramid: ['cone', 'cube'], cylinder: ['cone', 'prism'], cone: ['pyramid', 'cylinder'], sphere: ['cylinder', 'cone'] };
function stage3() {
  const plank = boxM(3.4, 0.12, 1.7, 0xb9824a, -0.06); plank.position.z = -0.5; stageG.add(plank);
  finishRoom(3, 2.25, -0.5, 0.12, 0.34, 0.3);
  S = { kind: 'name', order: shuffle(ORDER), idx: 0, drag: 'xy', spinG: null, autoSpin: true };
  startNameRound();
}
function startNameRound() {
  const key = S.order[S.idx];
  if (S.solidG) stageG.remove(S.solidG);
  const g = makeSolid(key); g.rotation.set(0.35, 0.6, 0);
  stageG.add(g); S.solidG = g; S.spinG = g; S.autoSpin = true;
  state.wrongInRound = 0;
  $('counter').textContent = 'مجسم ' + num(S.idx + 1) + ' من ' + num(S.order.length);
  say('ما اسم هذا المجسم؟ اسحبه بإصبعك لتراه من كل الجهات.');
  setBtn(null);
  setChoices(shuffle([key, ...DISTRACT[key]]).map((k) => ({ label: SOLIDS[k].name, key: k })), onNamePick);
}
function onNamePick(k, b) {
  const key = S.order[S.idx];
  if (k === key) {
    b.classList.add('right'); lockChoices(); sfx.good();
    say('أحسنت! ' + hz(key) + ' ' + SOLIDS[key].name + '. ' + resembles(key) + '.', 'good');
    if (S.idx === S.order.length - 1) stageDone(); else setBtn('المجسم التالي', () => { S.idx++; startNameRound(); });
  } else {
    wrong(); b.classList.add('wrong'); b.disabled = true;
    let t = 'ليس هذا اسمه. حاول مرة أخرى.';
    if (state.wrongInRound >= 2) { t += ' تلميح: المجسم ' + resembles(key) + '.'; state.hints++; }
    say(t, 'bad');
  }
}

/* ---------- الباب الرابع: من أنا؟ ---------- */
const RIDDLES = [
  { key: 'cone', clue: 'مجسم يشبه قمع الآيس كريم.', more: 'له قاعدة دائرية واحدة، ويضيق حتى ينتهي بنقطة.' },
  { key: 'sphere', clue: 'مجسم يشبه كرة القدم والكرة الأرضية.', more: 'هو مستدير من كل الجهات.' },
  { key: 'pyramid', clue: 'مجسم يشبه أهرامات الجيزة.', more: 'قاعدته مربعة، وجوانبه مثلثة، وقمته مدببة.' },
  { key: 'prism', clue: 'مجسم يشبه علبة المناديل والصندوق الطويل.', more: 'هو صندوق طويل، وليس مربعاً من كل الجهات.' },
  { key: 'cube', clue: 'مجسم يشبه علبة الهدية المربعة.', more: 'كل جوانبه مربعة ومتساوية.' },
];
const qTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
  g.fillStyle = '#16324f'; g.font = 'bold 190px "Segoe UI", Tahoma, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('؟', 128, 138);
});
function stage4() {
  const plank = boxM(3.4, 0.12, 1.7, 0xb9824a, -0.06); plank.position.z = -0.5; stageG.add(plank);
  finishRoom(4, 2.25, -0.5, 0.12, 0.42, 0.3);
  S = { kind: 'riddle', order: shuffle(RIDDLES), idx: 0, drag: 'xy', spinG: null };
  startRiddle();
}
function startRiddle() {
  const r = S.order[S.idx];
  if (S.solidG) stageG.remove(S.solidG);
  const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true }));
  q.scale.set(1.5, 1.5, 1); q.position.set(0, 0.95, -0.2);
  const g = new THREE.Group(); g.add(q); stageG.add(g); S.solidG = g; S.q = q; S.spinG = null; S.revealed = false;
  state.wrongInRound = 0;
  $('counter').textContent = 'لغز ' + num(S.idx + 1) + ' من ' + num(S.order.length);
  say('من أنا؟ ' + r.clue + ' اختر اسم المجسم.');
  setBtn(null);
  setChoices(ORDER.map((k) => ({ label: SOLIDS[k].name, key: k })), onRiddlePick);
}
function onRiddlePick(k, b) {
  const r = S.order[S.idx];
  if (k === r.key) {
    b.classList.add('right'); lockChoices(); sfx.good();
    stageG.remove(S.solidG);
    const g = makeSolid(r.key); g.rotation.set(0.35, 0.6, 0); g.scale.setScalar(0.01);
    stageG.add(g); S.solidG = g; S.spinG = g; S.autoSpin = true;
    tween(500, (t) => g.scale.setScalar(0.01 + 0.99 * t));
    say('أحسنت! المجسم هو ' + SOLIDS[r.key].name + '. ' + resembles(r.key) + '.', 'good');
    if (S.idx === S.order.length - 1) stageDone(); else setBtn('اللغز التالي', () => { S.idx++; startRiddle(); });
  } else {
    wrong(); b.classList.add('wrong'); b.disabled = true;
    let t = 'ليس هذا. حاول مرة أخرى.';
    if (state.wrongInRound >= 1) { t = 'ليس هذا. دليل آخر: ' + r.more; state.hints++; }
    say(t, 'bad');
  }
}

/* ---------- الباب الخامس: أشياء تشبه المجسم، ثلاث جولات ---------- */
const POOL = [
  { id: 'can', name: 'علبة الحفظ', f: true, as: 'cylinder' },
  { id: 'metal', name: 'العلبة المعدنية', f: true, as: 'cylinder' },
  { id: 'drum', name: 'الطبل', f: false, as: 'cylinder' },
  { id: 'icecream', name: 'قمع الآيس كريم', f: false, as: 'cone' },
  { id: 'hat', name: 'قبعة الحفلة', f: true, as: 'cone' },
  { id: 'traffic', name: 'قمع المرور', f: false, as: 'cone' },
  { id: 'football', name: 'كرة القدم', f: true, as: 'sphere' },
  { id: 'globe', name: 'الكرة الأرضية', f: true, as: 'sphere' },
  { id: 'tennis', name: 'كرة التنس', f: true, as: 'sphere' },
  { id: 'gift', name: 'علبة الهدية', f: true, as: 'cube' },
  { id: 'tissue', name: 'علبة المناديل', f: true, as: 'prism' },
  { id: 'pyramid', name: 'أهرامات الجيزة', f: true, as: 'pyramid' },
];
const FIND_HINT = {
  cylinder: 'ابحث عن شيء له قاعدتان دائريتان.',
  cone: 'ابحث عن شيء له قاعدة دائرية واحدة ويضيق حتى ينتهي بنقطة.',
  sphere: 'ابحث عن شيء مستدير من كل الجهات.',
};
const TIP_ROUNDS = ['cylinder', 'cone', 'sphere'];
const indef = (k) => SOLIDS[k].name.replace(/^ال/, '');
function stage5() {
  S = { kind: 'cyl', rounds: TIP_ROUNDS, idx: 0, need: 3, found: 0, items: [] };
  addShapeRound(true);
  const rows = Math.ceil(8 / (window.innerWidth / window.innerHeight >= 1.1 ? 4 : 3));
  finishRoom(5, (rows - 1) * CELL_H + 1.35, -0.75, 0.12, 0.22);
  sayShape();
}
function addShapeRound(first) {
  const target = S.rounds[S.idx];
  for (const it of S.items) { stageG.remove(it.g); if (it.label) it.label.el.remove(); }
  const targets = POOL.filter((q) => q.as === target);
  const others = POOL.filter((q) => q.as !== target);
  const fixed = others.filter((q) => ['cube', 'prism', 'pyramid'].includes(q.as));
  const rest = shuffle(others.filter((q) => !fixed.includes(q))).slice(0, 2);
  const things = shuffle([...targets, ...fixed, ...rest]).map((q) => Object.assign({ right: q.as === target, obj: makeThing(q.id) }, q));
  const { items } = buildShelves(things, true, { shelf: first });
  S.items = items; S.found = 0; S.roundDone = false; state.wrongInRound = 0;
}
function sayShape() {
  const target = SOLIDS[S.rounds[S.idx]];
  $('counter').textContent = 'جولة ' + num(S.idx + 1) + ' · وجدت: ' + num(S.found) + ' من ' + num(S.need);
  say((S.idx === 0 ? 'على الرفوف ثمانية أشياء. ' : 'والآن مجسم آخر: ' + target.name + '. ') + 'المس ثلاثة أشياء على شكل ' + indef(S.rounds[S.idx]) + '.');
  setBtn(null); setChoices(null);
}
function onCylTap(it, x, y) {
  if (it.caught || S.roundDone) return;
  const target = SOLIDS[S.rounds[S.idx]];
  if (it.right) {
    it.caught = true; S.found++;
    setGlow(it.g, true); it.label.el.classList.add('found');
    sfx.good(); pop(it.name + '!', x, y);
    $('counter').textContent = 'جولة ' + num(S.idx + 1) + ' · وجدت: ' + num(S.found) + ' من ' + num(S.need);
    if (S.found < S.need) { say('أحسنت! ' + it.name + ' على شكل ' + indef(S.rounds[S.idx]) + '. ابحث عن شيء آخر.', 'good'); return; }
    S.roundDone = true;
    const last = S.idx === S.rounds.length - 1;
    say('أحسنت! ذكرتَ ثلاثة أشياء على شكل ' + indef(S.rounds[S.idx]) + '.' + (last ? ' وتستطيع أن تجد غيرها في بيتك وفي صفك.' : ''), 'good');
    if (last) stageDone();
    else setBtn('الجولة التالية: ' + SOLIDS[S.rounds[S.idx + 1]].name, () => { S.idx++; addShapeRound(false); sayShape(); });
  } else {
    wrong(); it.shake = 1;
    pop('ليس ' + target.name, x, y, true);
    let t = it.name + ' ' + (it.f ? 'تشبه ' : 'يشبه ') + SOLIDS[it.as].name + '، وليس ' + target.name + '. ' + FIND_HINT[S.rounds[S.idx]];
    if (state.wrongInRound >= 2) {
      const r = S.items.find((q) => q.right && !q.caught);
      if (r) { r.hintUntil = performance.now() + 3500; state.hints++; t += ' تلميح: انظر إلى الشيء الذي يومض.'; }
    }
    say(t, 'bad');
  }
}

/* ---------- الانتقال بين الأبواب ---------- */
const STAGES = [stage1, stage2, stage3, stage4, stage5];
const NEXT_LABEL = ['انتقل إلى الباب الثاني', 'انتقل إلى الباب الثالث', 'انتقل إلى الباب الرابع', 'انتقل إلى الباب الخامس', 'اخرج من الغرفة'];
function startStage(i) {
  state.stage = i; state.wrongInRound = 0;
  clearStage(); drawPips();
  STAGES[i]();
}
async function stageDone() {
  S.locked = true;
  const i = state.stage;
  setBtn(null);
  await openDoor();
  drawPips(i + 1);
  setBtn(NEXT_LABEL[i], () => (i === 4 ? startDone() : startStage(i + 1)));
  S.locked = false; S.finished = true;
}

/* ---------- النهاية ---------- */
function startDone() {
  state.stage = 5;
  const w = state.mistakes;
  const nStars = w <= 3 ? 3 : w <= 8 ? 2 : 1;
  $('stars').textContent = '★'.repeat(nStars) + '☆'.repeat(3 - nStars);
  $('doneText').textContent = 'فتحتَ الأبواب الخمسة وخرجتَ من الغرفة. هذه المجسمات الستة وأسماؤها:';
  $('doneRows').innerHTML = '';
  for (const k of ORDER) {
    const tr = document.createElement('tr');
    for (const v of [SOLIDS[k].name, SOLIDS[k].thing]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
    $('doneRows').appendChild(tr);
  }
  $('done').classList.remove('hidden');
  $('card').classList.add('hidden');
  $('hud').classList.add('hidden');
  try { window.parent.postMessage({ type: 'game-path3-done', stars: nStars, mistakes: w, hints: state.hints }, '*'); } catch (e) { /* لا شيء */ }
}
$('again').addEventListener('click', () => {
  $('done').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('card').classList.remove('hidden');
  state.mistakes = 0; state.hints = 0;
  startStage(0);
});

/* ---------- الملصقات تتبع الأشياء ---------- */
const tmp = new THREE.Vector3();
function updateLabels() {
  if (!S || !S.items) return;
  const r = canvas.getBoundingClientRect();
  for (const it of S.items) {
    if (!it.label) continue;
    tmp.copy(it.label.anchor).project(camera);
    it.label.el.style.left = (r.left + (tmp.x + 1) / 2 * r.width) + 'px';
    it.label.el.style.top = (r.top + (1 - tmp.y) / 2 * r.height) + 'px';
  }
}

/* ---------- اللمس: نقرة للاختيار، سحب للتدوير ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { lx: e.clientX, ly: e.clientY, moved: 0 };
  if (S) S.autoSpin = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
  drag.lx = e.clientX; drag.ly = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (S && S.spinG && S.drag && drag.moved > 8) {
    if (S.drag === 'y') S.spinG.rotation.y += dx * 0.012;
    else S.spinG.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * 0.012, dx * 0.012, 0, 'XYZ')));
  }
});
canvas.addEventListener('pointerup', (e) => {
  const d = drag; drag = null;
  if (!d || d.moved > 10) return;
  handleTap(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', () => { drag = null; });

function handleTap(x, y) {
  if (!S || S.locked || S.finished || !S.items) return;
  const rc = canvas.getBoundingClientRect();
  ndc.set(((x - rc.left) / rc.width) * 2 - 1, -((y - rc.top) / rc.height) * 2 + 1);
  camera.updateMatrixWorld();
  ray.setFromCamera(ndc, camera);
  const proxies = [];
  for (const it of S.items) it.g.traverse((o) => { if (o.userData.item) proxies.push(o); });
  const hit = ray.intersectObjects(proxies, false)[0];
  if (!hit) return;
  const it = hit.object.userData.item;
  if (S.kind === 'find') onFindTap(it, x, y);
  else if (S.kind === 'cyl') onCylTap(it, x, y);
  else if (S.kind === 'like') onLikeTap(it, x, y);
}

/* ---------- حلقة الرسم ---------- */
let lastT = performance.now();
function frame() {
  const now = performance.now(), dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  if (S) {
    if (S.items) for (const it of S.items) {
      let s = 1;
      if (it.hintUntil && now < it.hintUntil) s = 1 + 0.1 * Math.sin(now / 90);
      else if (it.hintUntil) it.hintUntil = 0;
      it.g.scale.setScalar(s);
      it.g.position.x = it.x + (it.shake > 0 ? Math.sin(now / 18) * 0.08 * it.shake : 0);
      if (it.shake > 0) it.shake = Math.max(0, it.shake - dt * 3);
    }
    if (S.spinG && S.autoSpin) S.spinG.rotation.y += dt * 0.6;
  }
  updateLabels();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* ---------- الانطلاق ---------- */
$('startBtn').addEventListener('click', () => {
  $('start').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('card').classList.remove('hidden');
  try { beep([440], 0.05); } catch (e) { /* لا شيء */ }
  startStage(0);
});
window.addEventListener('error', () => {
  try { say('حدثت مشكلة صغيرة. حدّث الصفحة بالضغط على Ctrl وF5 معاً.', 'bad'); } catch (e) { /* لا شيء */ }
});

camera.position.set(0, 0, 10);
renderer.setSize(window.innerWidth, window.innerHeight, false);
requestAnimationFrame(frame);
window.__gameReady = true;

// واجهة للاختبار الآلي فقط (?test)
if (TEST) {
  window.__t = {
    state, SOLIDS, camera,
    get S() { return S; },
    items() {
      const rc = canvas.getBoundingClientRect();
      return (S && S.items ? S.items : []).map((it) => {
        const v = new THREE.Vector3(it.x, it.y + 0.5, OBJ_Z).project(camera);
        return { id: it.id, name: it.name, ok: it.right !== undefined ? it.right : it.solid !== undefined ? it.solid : it.as === 'cylinder', x: rc.left + (v.x + 1) / 2 * rc.width, y: rc.top + (1 - v.y) / 2 * rc.height };
      });
    },
    correct() {
      if (!S) return null;
      if (S.kind === 'name') return S.order[S.idx];
      if (S.kind === 'riddle') return S.order[S.idx].key;
      return null;
    },
  };
}
