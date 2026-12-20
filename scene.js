import * as THREE from 'three';

/* =========================================================================
   烟雨青莲园 · 祁怜雨 — 纯手工程序化 3D 微缩景观
   No external assets. Geometry, textures and rain are all generated locally.
   ========================================================================= */

const TAU = Math.PI * 2;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
if (new URLSearchParams(location.search).has('shot')) document.documentElement.classList.add('shot');

/* Deterministic random — the same scene every time you open it. */
let _seed = 0x4c49414e;
function rnd() {
  _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];

/* --------------------------- colour / time ------------------------------- */
/* Stops are deliberately desaturated: rainy celadon by day, ink blue by night. */
const STOPS = [
  { t: 0.0,  bgTop: [7, 17, 26],    bgMid: [15, 30, 38],    bgBottom: [23, 42, 48],
    sun: [229, 234, 220], key: [157, 186, 224], hemiSky: [69, 109, 134], hemiGround: [18, 31, 31],
    keyI: .98, hemiI: 1.3, glow: 1, exp: 1.13, stars: .8,
    wDeep: [4, 20, 28], wLight: [18, 52, 61], wSky: [74, 108, 119] },
  { t: 5.7,  bgTop: [128, 151, 153], bgMid: [166, 181, 172], bgBottom: [207, 202, 185],
    sun: [246, 230, 204], key: [255, 203, 161], hemiSky: [169, 192, 201], hemiGround: [70, 86, 77],
    keyI: 1.55, hemiI: 1.2, glow: .78, exp: 1.05, stars: .05,
    wDeep: [25, 48, 55], wLight: [70, 99, 99], wSky: [180, 193, 189] },
  { t: 7.2,  bgTop: [189, 209, 204], bgMid: [213, 224, 216], bgBottom: [238, 234, 221],
    sun: [248, 240, 216], key: [255, 242, 224], hemiSky: [190, 220, 224], hemiGround: [103, 116, 93],
    keyI: 2.45, hemiI: 1.55, glow: .03, exp: 1.01, stars: 0,
    wDeep: [34, 68, 67], wLight: [88, 132, 124], wSky: [209, 224, 215] },
  { t: 10.2, bgTop: [192, 214, 211], bgMid: [213, 227, 219], bgBottom: [238, 235, 222],
    sun: [247, 241, 222], key: [230, 238, 231], hemiSky: [192, 221, 226], hemiGround: [98, 114, 91],
    keyI: 2.15, hemiI: 1.6, glow: .02, exp: 1.02, stars: 0,
    wDeep: [32, 67, 68], wLight: [86, 129, 122], wSky: [208, 224, 217] },
  { t: 14.5, bgTop: [187, 208, 204], bgMid: [212, 221, 207], bgBottom: [237, 228, 207],
    sun: [246, 235, 208], key: [255, 231, 196], hemiSky: [192, 213, 212], hemiGround: [102, 114, 86],
    keyI: 2.25, hemiI: 1.45, glow: .08, exp: 1.02, stars: 0,
    wDeep: [34, 67, 65], wLight: [92, 133, 119], wSky: [211, 219, 205] },
  { t: 16.8, bgTop: [133, 166, 177], bgMid: [180, 195, 190], bgBottom: [221, 209, 188],
    sun: [249, 223, 187], key: [255, 193, 133], hemiSky: [155, 183, 201], hemiGround: [76, 91, 80],
    keyI: 2.2, hemiI: 1.25, glow: .64, exp: 1.05, stars: 0,
    wDeep: [26, 56, 64], wLight: [83, 121, 115], wSky: [196, 195, 171] },
  { t: 18.2, bgTop: [79, 105, 118], bgMid: [124, 141, 141], bgBottom: [174, 163, 145],
    sun: [244, 230, 205], key: [255, 177, 121], hemiSky: [122, 149, 167], hemiGround: [59, 72, 65],
    keyI: 1.65, hemiI: 1.28, glow: .97, exp: 1.1, stars: .16,
    wDeep: [17, 38, 48], wLight: [73, 102, 106], wSky: [165, 157, 140] },
  { t: 20.4, bgTop: [10, 23, 34], bgMid: [19, 39, 49], bgBottom: [26, 51, 60],
    sun: [234, 237, 222], key: [158, 186, 215], hemiSky: [67, 102, 125], hemiGround: [18, 31, 34],
    keyI: 1.08, hemiI: 1.25, glow: 1, exp: 1.14, stars: .82,
    wDeep: [4, 20, 28], wLight: [18, 52, 61], wSky: [74, 108, 119] },
  { t: 24.0, bgTop: [7, 17, 26], bgMid: [15, 30, 38], bgBottom: [23, 42, 48],
    sun: [229, 234, 220], key: [157, 186, 224], hemiSky: [69, 109, 134], hemiGround: [18, 31, 31],
    keyI: .98, hemiI: 1.3, glow: 1, exp: 1.13, stars: .8,
    wDeep: [4, 20, 28], wLight: [18, 52, 61], wSky: [74, 108, 119] },
];
const ARRAY_KEYS = ['bgTop', 'bgMid', 'bgBottom', 'sun', 'key', 'hemiSky', 'hemiGround', 'wDeep', 'wLight', 'wSky'];
const NUM_KEYS = ['keyI', 'hemiI', 'glow', 'exp', 'stars'];

function paletteAt(t) {
  t = ((t % 24) + 24) % 24;
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1].t) i++;
  const a = STOPS[i], b = STOPS[i + 1];
  const f = clamp((t - a.t) / (b.t - a.t), 0, 1);
  const out = { t };
  for (const k of ARRAY_KEYS) out[k] = a[k].map((v, j) => lerp(v, b[k][j], f));
  for (const k of NUM_KEYS) out[k] = lerp(a[k], b[k], f);
  out.t = t;
  return out;
}
const rgba = (arr, a = 1) => `rgba(${arr[0] | 0},${arr[1] | 0},${arr[2] | 0},${a})`;
const rgb = arr => rgba(arr, 1);
const arr3 = (arr, mul = 1) => [arr[0] * mul, arr[1] * mul, arr[2] * mul];
function setColor(target, arr, mul = 1) {
  target.setRGB(clamp(arr[0] / 255 * mul, 0, 1), clamp(arr[1] / 255 * mul, 0, 1), clamp(arr[2] / 255 * mul, 0, 1), THREE.SRGBColorSpace);
}

/* ------------------------------ renderer --------------------------------- */
const canvas = $('#sceneCanvas');
const sceneWrap = $('#sceneWrap');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  $('#loading').innerHTML = '<span>你的浏览器未启用 WebGL，请换用 Edge / Chrome 或开启硬件加速后再看。</span>';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xb8c6c1, 0.012);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

const world = new THREE.Group();
scene.add(world);

/* ------------------------------- lights ---------------------------------- */
const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1.25);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xffffff, 0.18);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xffddb0, 2.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(4096, 4096);
keyLight.shadow.camera.left = -12.6;
keyLight.shadow.camera.right = 12.6;
keyLight.shadow.camera.top = 12.6;
keyLight.shadow.camera.bottom = -12.6;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 52;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.035;
keyLight.shadow.radius = 3;
keyLight.shadow.camera.updateProjectionMatrix();
keyLight.target.position.set(0, 1.2, 0);
scene.add(keyLight.target);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xa8cbd2, 0.62);
rimLight.position.set(-8, 7, -6);
rimLight.target.position.set(0, 1, 0);
scene.add(rimLight.target);
scene.add(rimLight);

/* --------------------------- canvas textures ----------------------------- */
function makeTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (opts.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return tex;
}

function makeMossTexture() {
  return makeTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#93aa91'); g.addColorStop(.5, '#7f9a82'); g.addColorStop(1, '#6e8977');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const cols = ['#9cb093', '#6e8b76', '#b1b990', '#537364', '#829b78', '#657f6f', '#a6ac8d'];
    for (let i = 0; i < 2200; i++) {
      ctx.globalAlpha = .03 + rnd() * .085;
      ctx.fillStyle = pick(cols);
      const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 28;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * rr(.3, .85), rnd() * Math.PI, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 600; i++) {
      ctx.globalAlpha = .05 + rnd() * .12;
      ctx.strokeStyle = pick(['#d4d0af', '#4c7063', '#b8bd92']);
      ctx.lineWidth = .7 + rnd() * 1.2;
      const x = rnd() * w, y = rnd() * h, len = 4 + rnd() * 20, a = rnd() * TAU;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * len * .5 + rr(-3, 3), y + Math.sin(a) * len * .5 + rr(-3, 3), x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, { repeat: [.185, .185] });
}

function makeTileTexture() {
  return makeTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#334948'; ctx.fillRect(0, 0, w, h);
    const cols = 16, rows = 13, cw = w / cols, rh = h / rows;
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, 'rgba(8,22,24,.42)');
      g.addColorStop(.22, 'rgba(22,42,43,.13)');
      g.addColorStop(.48, 'rgba(146,168,154,.35)');
      g.addColorStop(.65, 'rgba(91,121,113,.12)');
      g.addColorStop(.88, 'rgba(17,35,37,.37)');
      g.addColorStop(1, 'rgba(7,20,22,.5)');
      ctx.fillStyle = g; ctx.fillRect(x + .5, 0, cw - 1, h);
      ctx.fillStyle = 'rgba(8,19,21,.4)'; ctx.fillRect(x, 0, 1.2, h);
      for (let r = 0; r < rows; r++) {
        const y = r * rh + (c % 2 ? 0 : rh * .25);
        ctx.strokeStyle = 'rgba(11,27,29,.37)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(x + cw * .5, y + 2, cw * .47, 0.1, Math.PI - 0.1); ctx.stroke();
        ctx.strokeStyle = 'rgba(155,175,157,.11)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x + cw * .5, y, cw * .44, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    }
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = rnd() > .5 ? 'rgba(190,200,172,.05)' : 'rgba(6,19,21,.06)';
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 7);
    }
  });
}

function makeRockTexture() {
  return makeTexture(768, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#98a197'); g.addColorStop(.36, '#b7b9a9'); g.addColorStop(.7, '#8e9b90'); g.addColorStop(1, '#a8ad9f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const tones = ['#7e8a80', '#c4c4b3', '#6c7a72', '#a5aa9a', '#d3d1bd', '#88988c', '#9a8e7e', '#5c6c66', '#b8b6a4'];
    for (let i = 0; i < 3200; i++) {
      const x = rnd() * w, y = rnd() * h, rx = rr(2, 36), ry = rr(1.2, 15);
      ctx.globalAlpha = rr(.025, .15); ctx.fillStyle = pick(tones);
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rr(-.65, .65), 0, TAU); ctx.fill();
    }
    // mineral strata and rain-carved grooves
    for (let i = 0; i < 42; i++) {
      let x = rr(-30, w - 20), y = rr(20, h - 20);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 9; k++) { x += rr(8, 38); y += rr(-4, 4) + Math.sin(k * .95 + i) * 2.2; ctx.lineTo(x, y); }
      ctx.globalAlpha = rr(.04, .12); ctx.strokeStyle = pick(['#354a43', '#e4dfcc', '#4d6058', '#ddd7c1']);
      ctx.lineWidth = rr(.5, 2.8); ctx.stroke();
    }
    // branching crevices
    for (let i = 0; i < 24; i++) {
      let x = rr(0, w), y = rr(0, h), ang = rr(-.7, .7) + (rnd() > .5 ? 0 : Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 9; k++) { ang += rr(-.7, .7); const l = rr(4, 25); x += Math.cos(ang) * l; y += Math.sin(ang) * l; ctx.lineTo(x, y); }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(34,52,48,.37)'; ctx.lineWidth = rr(.8, 3.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,230,210,.18)'; ctx.lineWidth = .7; ctx.stroke();
    }
    // flecks of lichen and wet mineral
    for (let i = 0; i < 720; i++) {
      ctx.globalAlpha = rr(.05, .22); ctx.fillStyle = pick(['#5d7359', '#71815f', '#c6c5ae', '#4f665d', '#dcd8c5', '#7b8e7f']);
      const x = rnd() * w, y = rnd() * h, r = rr(.6, 5);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, { repeat: [2, 2] });
}

function makeWoodTexture(base = '#5f4030', light = '#8c6248', dark = '#37261f') {
  return makeTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.globalAlpha = .06 + rnd() * .12;
      ctx.strokeStyle = pick([light, dark, light, '#a1734e']);
      ctx.lineWidth = .5 + rnd() * 1.6;
      const x = rnd() * w, off = rr(-8, 8);
      ctx.beginPath(); ctx.moveTo(x, -10);
      ctx.bezierCurveTo(x + off, h * .25, x - off, h * .6, x + rr(-8, 8), h + 10); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = .08; ctx.strokeStyle = dark; ctx.lineWidth = 1;
      const y = rnd() * h; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + rr(-5, 5)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, { repeat: [1, 1] });
}

function makeGlowTexture(core = '255,246,212', mid = '255,214,148') {
  return makeTexture(160, 160, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${core},1)`);
    g.addColorStop(.12, `rgba(${core},.78)`);
    g.addColorStop(.3, `rgba(${mid},.32)`);
    g.addColorStop(.62, `rgba(${mid},.08)`);
    g.addColorStop(1, `rgba(${mid},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function makeShadowTexture() {
  return makeTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(6,20,20,.65)'); g.addColorStop(.48, 'rgba(6,20,20,.38)'); g.addColorStop(.8, 'rgba(6,20,20,.09)'); g.addColorStop(1, 'rgba(6,20,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

const TEX = {
  moss: makeMossTexture(), tile: makeTileTexture(),
  wood: makeWoodTexture(),
  glow: makeGlowTexture(),
  shadow: makeShadowTexture(),
};
TEX.moss.wrapS = TEX.moss.wrapT = THREE.ClampToEdgeWrapping;
TEX.moss.repeat.set(.078, .086); TEX.moss.offset.set(.5, .5); TEX.moss.needsUpdate = true;

/* ------------------------------- materials ------------------------------- */
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .84, metalness: 0, ...extra });
const MAT = {
  woodDark: std('#392a23', { roughness: .88, map: TEX.wood }),
  wood: std('#5a3d2c', { roughness: .83, map: TEX.wood }),
  woodWarm: std('#805538', { roughness: .78, map: TEX.wood }),
  woodRed: std('#634133', { roughness: .8, map: TEX.wood }),
  plaster: std('#e3dfcf', { roughness: .95 }),
  plasterWarm: std('#d6cdb9', { roughness: .95 }),
  stone: std('#778078', { roughness: .96 }),
  stoneLight: std('#96998c', { roughness: .95 }),
  stoneDark: std('#4f5c58', { roughness: .96 }),
  rock: std('#6e7a74', { roughness: .94, flatShading: true }),
  rockDark: std('#4f5d58', { roughness: .95, flatShading: true }),
  roofTrim: std('#293b3c', { roughness: .76 }),
  roofTile: new THREE.MeshStandardMaterial({ map: TEX.tile, roughness: .8, metalness: .02, side: THREE.DoubleSide }),
  earth: std('#554f3f', { roughness: 1 }),
  earthDeep: std('#424b46', { roughness: 1 }),
  soilSide: std('#5d5d49', { roughness: .98 }),
  mossSide: std('#58694f', { roughness: .98 }),
  brass: new THREE.MeshStandardMaterial({ color: '#7d775b', roughness: .52, metalness: .38 }),
  blackMetal: std('#263232', { roughness: .5, metalness: .25 }),
};

// shared emissive material for paper windows & lanterns
const glowMat = new THREE.MeshStandardMaterial({ color: '#eadcbd', emissive: '#ffb360', emissiveIntensity: .35, roughness: .82 });
const lanternPaperMat = new THREE.MeshStandardMaterial({ color: '#f1e7cd', emissive: '#ffb05f', emissiveIntensity: .45, roughness: .85, side: THREE.DoubleSide });

/* ------------------------------- helpers --------------------------------- */
function box(parent, w, h, d, mat, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  parent.add(m);
  return m;
}
function cylinder(parent, rTop, rBot, h, mat, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 16, opts.hseg || 1, opts.open || false), mat);
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  parent.add(m);
  return m;
}
function setShadow(m, cast = true, receive = true) { m.castShadow = cast; m.receiveShadow = receive; return m; }

function makePivot(parent, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g;
}

function strut(parent, a, b, r, mat, radial = 6) {
  const dir = b.clone().sub(a); const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, len, radial), mat);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

function roundedRectShape(w, d, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function slabFromShape(shape, depth, yBase, materials, opts = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!opts.bevel, bevelSize: opts.bevel || 0, bevelThickness: opts.bevel || 0, bevelSegments: 2, steps: 1, curveSegments: opts.curveSegments || 16 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, materials);
  m.position.y = yBase; m.castShadow = opts.cast !== false; m.receiveShadow = true;
  return m;
}

function taperedTube(points, r0, r1, radial = 6, tubular = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubular, false);
  const pos = [], idx = [], uv = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular; curve.getPointAt(t, p);
    const r = lerp(r0, r1, Math.pow(t, .86));
    const n = frames.normals[i], b = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * TAU;
      const cx = Math.cos(a) * r, sy = Math.sin(a) * r;
      pos.push(p.x + n.x * cx + b.x * sy, p.y + n.y * cx + b.y * sy, p.z + n.z * cx + b.z * sy);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < tubular; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ============================== GROUND =================================== */
const GROUND_SHIFT_Z = .15;
let grassTopMat = null;
function buildGround() {
  // soft contact shadow under the floating slab
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(24, 21), new THREE.MeshBasicMaterial({ map: TEX.shadow, transparent: true, opacity: .62, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(.1, -1.27, GROUND_SHIFT_Z - .25); shadow.renderOrder = -1;
  world.add(shadow);

  const grassMat = new THREE.MeshStandardMaterial({ map: TEX.moss, roughness: 1, color: '#ffffff' });
  grassTopMat = grassMat;
  const top = slabFromShape(roundedRectShape(12.4, 11.2, .62), .13, -.13, [grassMat, MAT.mossSide], { curveSegments: 22 });
  top.position.z = GROUND_SHIFT_Z;
  world.add(top);
  const soil = slabFromShape(roundedRectShape(12.14, 10.94, .56), .66, -.79, [MAT.earth, MAT.soilSide], { curveSegments: 22 });
  soil.position.z = GROUND_SHIFT_Z;
  world.add(soil);
  const rock = slabFromShape(roundedRectShape(11.55, 10.32, .5), .48, -1.27, [MAT.earthDeep, MAT.earthDeep], { curveSegments: 22 });
  rock.position.z = GROUND_SHIFT_Z;
  world.add(rock);

  // dangling moss along the front verge
  for (let i = 0; i < 34; i++) {
    const x = rr(-5.7, 5.7); const z = GROUND_SHIFT_Z + 5.52 + rr(-.07, .13);
    const g = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.05, .14), 0), std(pick(['#667b5f', '#7e8e6e', '#506b59']), { roughness: 1 }));
    g.position.set(x, rr(-.28, -.05), z); g.scale.y = rr(.9, 2.2); g.castShadow = true; world.add(g);
  }
}
buildGround();
const floatingGroundParts = world.children.slice(0, 4); // shadow, grass cap, soil, rock

/* ============================== BACK WALL ================================= */
const MOON_GATE = { x: -2.94, y: 1.06, r: .76 };
function buildBackWall() {
  // The wall stops short of 观澜轩, in front of its east corner; the old west end ran through the little琴房.
  const wallW = 12.7, wallH = 2.03, x0 = -.65;
  const s = new THREE.Shape();
  s.moveTo(-wallW / 2, 0); s.lineTo(wallW / 2, 0); s.lineTo(wallW / 2, wallH); s.lineTo(-wallW / 2, wallH); s.closePath();
  const hole = new THREE.Path();
  hole.absarc(MOON_GATE.x - x0, MOON_GATE.y, MOON_GATE.r, 0, TAU, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .17, bevelEnabled: false, curveSegments: 40 });
  const wall = new THREE.Mesh(geo, MAT.plaster); wall.position.set(x0, .02, -4.19); wall.castShadow = true; wall.receiveShadow = true; world.add(wall);
  // stone ring framing the moon gate
  const ring = new THREE.Mesh(new THREE.TorusGeometry(MOON_GATE.r + .015, .055, 8, 56), MAT.stone);
  ring.position.set(x0 + MOON_GATE.x - x0, MOON_GATE.y + .02, -4.0); ring.castShadow = true; world.add(ring);
  // base and coping
  box(world, wallW + .26, .19, .34, MAT.stoneDark, x0, .095, -4.05);
  box(world, wallW + .2, .115, .45, MAT.roofTrim, x0, 2.105, -4.1);
  const n = 58, tileGeo = new THREE.CylinderGeometry(.095, .095, .36, 7, 1, false, 0, Math.PI);
  const tileMat = std('#3c5150', { roughness: .83, side: THREE.DoubleSide });
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    d.position.set(x0 - wallW / 2 + .12 + i * (wallW - .24) / (n - 1), 2.155, -4.0);
    d.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    d.updateMatrix(); tiles.setMatrixAt(i, d.matrix);
  }
  tiles.castShadow = true; tiles.receiveShadow = true; world.add(tiles);
  // a discreet rectangular lattice window on the right
  const lw = makeLatticeWindow(.66, .86, 3, 3);
  lw.position.set(2.72, 1.32, -4.005); world.add(lw);
  // moss on the lower wall
  for (let i = 0; i < 20; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.035, .1), 0), std(pick(['#5b735c', '#6c8066', '#4e6655']), { roughness: 1 }));
    m.position.set(rr(x0 - wallW / 2 + .25, x0 + wallW / 2 - .25), rr(.05, .36), -3.985); m.scale.y = rr(.4, 1.25); m.castShadow = true; world.add(m);
  }
  // stone end piers give the shortened wall a proper finish at both ends
  for (const ex of [x0 - wallW / 2, x0 + wallW / 2]) {
    box(world, .32, 2.14, .42, MAT.stoneLight, ex, 1.11, -4.095);
    box(world, .43, .19, .5, MAT.stoneDark, ex, .095, -4.09);
    box(world, .4, .1, .48, MAT.stoneLight, ex, 2.21, -4.09);
    box(world, .46, .15, .51, MAT.roofTrim, ex, 2.32, -4.09);
    box(world, .34, .065, .38, MAT.stoneLight, ex, 2.43, -4.09);
  }
}
function makeLatticeWindow(w, h, cols = 4, rows = 4) {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat);
  paper.position.z = 0; g.add(paper);
  const frame = .055, depth = .055, mat = MAT.woodDark;
  box(g, w + .15, frame, depth, mat, 0, h / 2 + frame / 2, .01);
  box(g, w + .15, frame, depth, mat, 0, -h / 2 - frame / 2, .01);
  box(g, frame, h + .14, depth, mat, -w / 2 - frame / 2, 0, .01);
  box(g, frame, h + .14, depth, mat, w / 2 + frame / 2, 0, .01);
  for (let i = 1; i < cols; i++) box(g, .024, h, .035, mat, -w / 2 + w * i / cols, 0, .025, { cast: false });
  for (let j = 1; j < rows; j++) box(g, w, .024, .035, mat, 0, -h / 2 + h * j / rows, .025, { cast: false });
  return g;
}
buildBackWall();

/* ================================ POND =================================== */
const WATER_Y = .055;
// 大池塘才是这座园子的主角：水面约为旧版的 2.5 倍，向左右与前方展开
const POND = { x: .35, z: 1.42, rx: 5.25, rz: 3.08 };
function pondScale(th) { return 1 + .085 * Math.sin(3 * th + .8) + .045 * Math.sin(5 * th - .5) + .025 * Math.cos(7 * th + 1.2); }
function pondPoint(th, f = 1) { const k = pondScale(th) * f; return [POND.x + POND.rx * k * Math.cos(th), POND.z + POND.rz * k * Math.sin(th)]; }
function pondShape(scale = 1) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 96; i++) {
    const th = i / 96 * TAU; const [x, z] = pondPoint(th, scale);
    if (i === 0) s.moveTo(x, -z); else s.lineTo(x, -z);
  }
  s.closePath();
  return s;
}
const waterUniforms = {
  uTime: { value: 0 }, uRain: { value: 1 }, uGlow: { value: .5 },
  uDeep: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uSky: { value: new THREE.Color() },
  uWarm: { value: new THREE.Color('#e5ac74') },
};
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: waterUniforms,
  vertexShader: `varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `
    precision highp float;
    uniform float uTime; uniform float uRain; uniform float uGlow;
    uniform vec3 uDeep; uniform vec3 uLight; uniform vec3 uSky; uniform vec3 uWarm;
    varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
    void main(){
      vec2 p = vW.xz; float t = uTime;
      float n1 = noise(p * 1.3 + vec2(t*.035, t*.02));
      float n2 = noise(p * 3.6 + vec2(-t*.10, t*.06));
      vec3 col = mix(uDeep, uLight, .35 + .36*n1 + .16*n2);
      // cool, soft sky sheen on the water
      float sheen = smoothstep(.52,.95, noise(p*.9 + vec2(t*.024, -t*.013)));
      col = mix(col, uSky, sheen * .19);
      // long, slow water streaks
      float streak = sin(p.y*8.0 + p.x*1.5 + n1*5.0 + t*.21);
      col += uLight * smoothstep(.82,1.0,streak) * .08;
      col += uLight * smoothstep(.9,1.0,noise(p*17.0 + vec2(t*.13,-t*.09))) * .075;
      // gentle rain rings at a few fixed points on the pond
      for (int i=0; i<7; i++) {
        float fi=float(i);
        vec2 c = vec2(-3.0 + 6.3*hash(vec2(fi,1.37)), -2.0 + 4.4*hash(vec2(fi,7.91)));
        float ph = fract(t*.155 + hash(vec2(fi,3.11)) + fi*.13);
        float d = length((p-c) * vec2(1.0,1.25));
        float r = ph * 1.12;
        float ring = smoothstep(.045,.008,abs(d-r)) * (1.0-ph) * smoothstep(0.0,.05,ph) * uRain;
        col += vec3(.75,.87,.82) * ring * .115;
      }
      // a wash of lantern warmth near the pavilion side at night
      float warmth = exp(-length(p - vec2(-1.9,0.8)) * .65) * (0.4 + .6*uGlow);
      col = mix(col, col + uWarm * .22, warmth * .32);
      gl_FragColor = vec4(col, .91);
    }`,
});
function buildPond() {
  const bed = new THREE.Mesh(new THREE.ShapeGeometry(pondShape(1.005)), std('#102d35', { roughness: .98 }));
  bed.geometry.rotateX(-Math.PI / 2); bed.position.y = .012; bed.receiveShadow = true; world.add(bed);
  const water = new THREE.Mesh(new THREE.ShapeGeometry(pondShape(1.0), 96), waterMat);
  water.geometry.rotateX(-Math.PI / 2); water.position.y = WATER_Y; water.renderOrder = 3; world.add(water);
}
buildPond();

/* ============================== ROCK BANK ================================= */
const rockInstances = [];
function addRock(x, y, z, sx, sy, sz, ry = rnd() * TAU, mat = rnd() > .4 ? MAT.rock : MAT.rockDark) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rr(-.2, .2), ry, rr(-.2, .2));
  m.castShadow = true; m.receiveShadow = true; world.add(m); return m;
}
function buildBank() {
  const count = 124;
  for (let i = 0; i < count; i++) {
    const th = i / count * TAU + rr(-.025, .025);
    const [x, z] = pondPoint(th, 1.025);
    // skip the stretch hidden behind the study
    if (x > .3 && z < -1.55) continue;
    const big = rnd() > .62;
    const sx = big ? rr(.24, .45) : rr(.12, .26), sy = big ? rr(.14, .3) : rr(.08, .16), sz = sx * rr(.72, 1.35);
    addRock(x + rr(-.07, .07), sy * .48 + rr(-.02, .03), z + rr(-.07, .07), sx, sy, sz, rnd() * TAU, rnd() > .52 ? MAT.rock : MAT.rockDark);
  }
  // a handful of bigger decorative stones
  [[-3.55, .0, 1.8, .52, .32, .4], [3.45, .0, 2.05, .46, .26, .34], [3.82, .0, -.35, .42, .3, .36], [-3.72, .0, -1.9, .5, .34, .42]].forEach(p => {
    addRock(p[0], p[2] > 0 ? p[1] + p[4] * .55 : p[1] + .08, p[2], p[3], p[4], p[5], rnd() * TAU);
  });
}
buildBank();

/* ================================ KOI ==================================== */
const fishes = [];
function makeKoi(color, accent, scale) {
  const g = new THREE.Group();
  const bodyMat = std(color, { roughness: .5 });
  const finMat = std(accent || color, { roughness: .58, side: THREE.DoubleSide, transparent: true, opacity: .85 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), bodyMat);
  body.scale.set(.31, .105, .125); body.castShadow = true; g.add(body);
  if (accent && accent !== color) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), std(accent, { roughness: .55 }));
    patch.scale.set(.17, .095, .127); patch.position.set(-.03, .018, 0); g.add(patch);
  }
  const tail = new THREE.Group(); tail.position.x = -.27;
  const fan = new THREE.Shape(); fan.moveTo(0, 0); fan.quadraticCurveTo(-.11, .16, -.3, .18); fan.quadraticCurveTo(-.2, .02, -.17, 0); fan.quadraticCurveTo(-.2, -.02, -.3, -.18); fan.quadraticCurveTo(-.11, -.16, 0, 0);
  const tailMesh = new THREE.Mesh(new THREE.ShapeGeometry(fan, 10), finMat); tailMesh.rotation.x = -Math.PI / 2; tailMesh.position.y = .01; tail.add(tailMesh); g.add(tail);
  const dorsalGeo = new THREE.BufferGeometry(); dorsalGeo.setAttribute('position', new THREE.Float32BufferAttribute([.12,.06,0,.1,.06,.005,.00,.18,0, -.06,.06,0], 3)); dorsalGeo.setIndex([0,2,1,0,3,2]); dorsalGeo.computeVertexNormals();
  const dorsal = new THREE.Mesh(dorsalGeo, finMat); g.add(dorsal);
  g.scale.setScalar(scale);
  g.userData = { tail, body, phase: rnd() * TAU };
  return g;
}
function buildKoi() {
  const defs = [
    { cx: 2.4, cz: 1.7, rx: 2.25, rz: 1.18, sp: .15, size: 1.55, col: '#e3743f', acc: '#f2d7b4' },
    { cx: 3.2, cz: .92, rx: 1.55, rz: 1.02, sp: .12, size: 1.24, col: '#f1ddc4', acc: '#e77842' },
    { cx: .95, cz: 2.9, rx: 2.2, rz: .86, sp: .115, size: 1.36, col: '#e98952', acc: '#f8e1c2' },
    { cx: -1.65, cz: 3.0, rx: 1.58, rz: .64, sp: .145, size: 1.2, col: '#f3e9d9', acc: '#d9703d' },
    { cx: 4.0, cz: 3.02, rx: .72, rz: .55, sp: .15, size: 1.1, col: '#d88a49', acc: '#f5d8aa' },
    { cx: 1.7, cz: -.62, rx: 1.88, rz: .54, sp: .105, size: 1.3, col: '#f5ead7', acc: '#e49958' },
    { cx: 4.0, cz: 2.08, rx: 1.15, rz: .68, sp: .18, size: 1.05, col: '#e16844', acc: '#f1d5b1' },
    { cx: -3.25, cz: 2.8, rx: .92, rz: .62, sp: .16, size: 1.14, col: '#edc06f', acc: '#f6e0c1' },
  ];
  defs.forEach((d, i) => {
    const m = makeKoi(d.col, d.acc, d.size); m.userData.path = d; m.userData.phase = i * 1.37 + rr(0, .5);
    m.position.y = -.005; world.add(m); fishes.push(m);
  });
}
buildKoi();

/* =============================== LOTUS =================================== */
const STEPPING = [[-.72, .12], [-.32, .68], [.08, 1.1], [.51, 1.48], [.92, 1.84], [1.32, 2.17], [1.71, 2.45], [2.12, 2.77], [2.55, 3.04], [3.0, 3.29], [3.47, 3.5], [3.96, 3.63], [4.42, 3.68]];
function insidePond(x, z, f = .93) {
  const dx = (x - POND.x) / POND.rx, dz = (z - POND.z) / POND.rz;
  const th = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) < pondScale(th) * f;
}
function nearPavilion(x, z, r = 1.82) { return Math.hypot(x + 1.88, z + .54) < r; }
function nearSteps(x, z, r = .34) { return STEPPING.some(p => Math.hypot(p[0] - x, p[1] - z) < r); }

function makePadTexture() {
  return makeTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(124, 118, 5, 128, 128, 126);
    g.addColorStop(0, '#e6f0da'); g.addColorStop(.7, '#b5d1ad'); g.addColorStop(.9, '#88ac8e'); g.addColorStop(1, '#6e9580');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU;
      ctx.strokeStyle = i % 2 ? 'rgba(62,104,84,.24)' : 'rgba(235,245,218,.34)';
      ctx.lineWidth = i % 2 ? 1.3 : .9;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.quadraticCurveTo(Math.cos(a + .08) * 52, Math.sin(a + .08) * 52, Math.cos(a) * 121, Math.sin(a) * 121); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(35,73,60,.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 117, 0, TAU); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 250; i++) {
      ctx.fillStyle = rnd() > .5 ? 'rgba(240,249,225,.12)' : 'rgba(36,82,64,.1)';
      const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  });
}
const padTexture = makePadTexture();
let lotusPadMesh = null;
let lotusPadItems = [];
function buildLotusPads() {
  const geo = new THREE.CircleGeometry(1, 24, .36, TAU - .52);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map: padTexture, roughness: .82, side: THREE.DoubleSide, color: '#ffffff' });
  const items = [];
  const anchor = [
    [2.96, 1.32, .42], [2.48, 1.86, .31], [3.12, .72, .27], [3.64, 1.28, .23],
    [1.82, .05, .35], [1.19, 1.24, .29], [2.02, 2.02, .24], [2.38, 2.34, .21],
    [.83, .48, .24], [-.12, 1.88, .35], [-.55, 2.31, .21], [.43, 2.62, .25],
    [3.49, 2.27, .19], [2.56, -.07, .23], [3.05, 2.61, .19], [.05, .69, .23],
    [2.05, .51, .21], [3.3, .2, .18], [1.56, 2.55, .19], [-.62, 1.36, .2],
  ];
  const finish = (it) => ({ ...it, zs: rr(.86, 1.05), tx: rr(-.035, .035), tz: rr(-.035, .035), yy: WATER_Y + .013 + rr(0, .008) });
  // the old hand-placed clusters spread out with the new, much larger pond
  for (const a of anchor) {
    const ax = POND.x + (a[0] - .55) * 1.7, az = POND.z + (a[1] - .42) * 1.38;
    if (!insidePond(ax, az, .95) || nearPavilion(ax, az, 1.9) || nearSteps(ax, az, .56)) continue;
    items.push(finish({ x: ax, z: az, s: a[2] * 1.18, rot: rnd() * TAU, tint: rnd() }));
  }
  let tries = 0;
  while (items.length < 86 && tries++ < 4000) {
    const x = POND.x + (rnd() * 2 - 1) * POND.rx * .94, z = POND.z + (rnd() * 2 - 1) * POND.rz * .94;
    if (!insidePond(x, z, .88) || nearPavilion(x, z, 1.95) || nearSteps(x, z, .56)) continue;
    const s = rr(.105, .25);
    if (items.some(p => Math.hypot(p.x - x, p.z - z) < (p.s + s) * .87)) continue;
    if (rnd() > .8) continue;
    items.push(finish({ x, z, s, rot: rnd() * TAU, tint: rnd() }));
  }
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const d = new THREE.Object3D(); const col = new THREE.Color();
  const tints = ['#f2f8e8', '#d6e7c9', '#c8ddbc', '#e7edd0', '#b9d4b0', '#dce8c2'];
  items.forEach((p, i) => {
    d.position.set(p.x, p.yy, p.z);
    d.rotation.set(p.tx, p.rot, p.tz);
    d.scale.set(p.s, 1, p.s * p.zs);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
    mesh.setColorAt(i, col.set(tints[Math.floor(p.tint * tints.length)]));
  });
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  world.add(mesh);
  lotusPadMesh = mesh; lotusPadItems = items;
}
buildLotusPads();

function petalGeometry() {
  const rows = 8, cols = 4, pos = [], uv = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const u = r / rows;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(u, .82)), .82) * .5 + .04 * (1 - u);
    for (let c = 0; c <= cols; c++) {
      const v = c / cols * 2 - 1;
      const z = .13 * (1 - v * v) * Math.sin(Math.PI * u) - .10 * u * u;
      pos.push(v * w, u, z); uv.push(c / cols, u);
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const PETAL_GEO = petalGeometry();
const lotusMatWhite = new THREE.MeshStandardMaterial({ color: '#fbf1e4', roughness: .75, side: THREE.DoubleSide, emissive: '#6b4a45', emissiveIntensity: .08 });
const lotusMatBlush = new THREE.MeshStandardMaterial({ color: '#f2d4d5', roughness: .75, side: THREE.DoubleSide, emissive: '#6b4044', emissiveIntensity: .1 });
const lotusMatRose = new THREE.MeshStandardMaterial({ color: '#e8b9c2', roughness: .75, side: THREE.DoubleSide, emissive: '#5a333d', emissiveIntensity: .08 });
const lotusMatInner = new THREE.MeshStandardMaterial({ color: '#fff7e9', roughness: .72, side: THREE.DoubleSide, emissive: '#65473e', emissiveIntensity: .08 });
const lotusMatStem = std('#4c765b', { roughness: .85 });
const lotusMatSeed = new THREE.MeshStandardMaterial({ color: '#e4c36d', roughness: .7, emissive: '#4e3614', emissiveIntensity: .08 });
const lotusFlowers = [];
const lotusBuds = [];
let lotusFloatMesh = null;
function createLotus(x, z, size = 1, mat = lotusMatBlush, stemH = .43) {
  const g = new THREE.Group(); g.position.set(x, WATER_Y + .01, z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.018 * size, .026 * size, stemH, 6), lotusMatStem); stem.position.y = stemH / 2; stem.castShadow = true; g.add(stem);
  const head = new THREE.Group(); head.position.y = stemH; g.add(head);
  const outer = new THREE.Group(); head.add(outer);
  for (let i = 0; i < 8; i++) {
    const piv = new THREE.Group(); piv.rotation.y = i / 8 * TAU + .18; outer.add(piv);
    const p = new THREE.Mesh(PETAL_GEO, mat); p.rotation.x = 1.02 + (i % 2 ? .03 : -.02); p.position.z = .035 * size; p.scale.set(.6 * size, .63 * size, .6 * size); p.castShadow = true; piv.add(p);
  }
  const mid = new THREE.Group(); mid.rotation.y = .34; head.add(mid);
  for (let i = 0; i < 6; i++) {
    const piv = new THREE.Group(); piv.rotation.y = i / 6 * TAU; mid.add(piv);
    const p = new THREE.Mesh(PETAL_GEO, lotusMatInner); p.rotation.x = .68 + (i % 2 ? .035 : -.02); p.position.z = .02 * size; p.scale.set(.43 * size, .56 * size, .48 * size); p.castShadow = true; piv.add(p);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.075 * size, .095 * size, .105 * size, 10), lotusMatSeed); core.position.y = .085 * size; head.add(core);
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(new THREE.SphereGeometry(.018 * size, 5, 4), lotusMatSeed); st.position.set(Math.cos(i / 6 * TAU) * .045 * size, .15 * size, Math.sin(i / 6 * TAU) * .045 * size); head.add(st);
  }
  g.rotation.y = rnd() * TAU;
  world.add(g); lotusFlowers.push({ group: g, head, phase: rnd() * TAU }); return g;
}
function createBud(x, z, size = 1, h = .52) {
  const g = new THREE.Group(); g.position.set(x, WATER_Y, z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.016 * size, .025 * size, h, 6), lotusMatStem); stem.position.y = h / 2; g.add(stem);
  const pts = [new THREE.Vector2(.004, 0), new THREE.Vector2(.07, .09), new THREE.Vector2(.11, .25), new THREE.Vector2(.085, .43), new THREE.Vector2(.025, .55), new THREE.Vector2(0, .56)];
  const bud = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => p.clone().multiplyScalar(size)), 9), lotusMatRose); bud.position.y = h; bud.scale.z = .86; bud.castShadow = true; g.add(bud);
  world.add(g);
  lotusBuds.push(g);
}
function buildLotusFlowers() {
  createLotus(3.53, 2.79, 1.22, lotusMatBlush, .55);
  createLotus(2.63, 3.41, 1.02, lotusMatWhite, .46);
  createLotus(1.61, 3.11, .89, lotusMatBlush, .42);
  createLotus(4.21, 2.10, .98, lotusMatRose, .50);
  createLotus(1.02, 2.01, .91, lotusMatWhite, .41);
  createLotus(3.18, 1.35, .80, lotusMatBlush, .37);
  createLotus(-.90, 2.87, .94, lotusMatWhite, .45);
  createLotus(4.5, 3.25, .86, lotusMatBlush, .45);
  createLotus(2.0, 3.8, .88, lotusMatWhite, .43);
  createLotus(-2.5, 2.7, .82, lotusMatBlush, .4);
  createLotus(-3.4, 3.1, .79, lotusMatWhite, .4);
  createLotus(4.5, 1.4, .76, lotusMatRose, .38);
  createBud(4.13, 3.17, 1.0, .6);
  createBud(2.03, 4.0, .9, .52);
  createBud(3.36, 1.97, .88, .52);
  createBud(-2.9, 3.5, .86, .5);
  createBud(4.85, 2.5, .8, .48);
  // loose petals floating like little pink brush strokes
  const petalGeo = new THREE.CircleGeometry(1, 10); petalGeo.scale(1, .52, 1); petalGeo.rotateX(-Math.PI / 2);
  const pmat = new THREE.MeshStandardMaterial({ color: '#f0cfd1', roughness: .86, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(petalGeo, pmat, 82); const d = new THREE.Object3D();
  for (let i = 0; i < 82; i++) {
    let x, z, ok = false, tries = 0;
    while (!ok && tries++ < 100) { x = POND.x + rr(-1, 1) * POND.rx * .87; z = POND.z + rr(-1, 1) * POND.rz * .87; ok = insidePond(x, z, .86) && !nearPavilion(x, z, 1.85); }
    if (!ok) { x = 2.97; z = 1.3; }
    d.position.set(x, WATER_Y + .018, z); d.rotation.set(0, rnd() * TAU, rr(-.08, .08)); d.scale.setScalar(rr(.022, .045)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  }
  world.add(im);
  lotusFloatMesh = im;
}
buildLotusFlowers();

/* ======================== ARCHITECTURE HELPERS =========================== */
const haloMat = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffc27a, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const haloSoftMat = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd39a, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
let studyLight = null, pavilionLight = null;
const halos = [];
const roofSnowMat = new THREE.MeshStandardMaterial({ color: '#edf4f5', roughness: .96, transparent: true, opacity: .94, side: THREE.DoubleSide, depthWrite: false });
const roofSnowMeshes = [];

function addHalo(parent, x, y, z, scale = 1, soft = false) {
  const s = new THREE.Sprite(soft ? haloSoftMat : haloMat);
  s.position.set(x, y, z); s.scale.setScalar(scale); s.renderOrder = 4; parent.add(s); halos.push(s); return s;
}

function makeSweepRoof(width, depth, eaveY, ridgeY, opts = {}) {
  const group = new THREE.Group();
  const curve = opts.curve ?? .8, lift = opts.lift ?? .44;
  const halfW = width / 2, halfD = depth / 2;
  const point = (u, v) => {
    const x = (u - .5) * width, nx = Math.abs(x) / halfW, av = Math.abs(v);
    return new THREE.Vector3(
      x * (1 + .045 * Math.pow(nx, 6) * Math.pow(av, 2)),
      ridgeY - (ridgeY - eaveY) * Math.pow(av, curve) + lift * Math.pow(nx, 5) * Math.pow(av, 3),
      v * halfD
    );
  };
  const nu = 46, nv = 18, pos = [], uv = [], idx = [];
  for (let iu = 0; iu <= nu; iu++) {
    const u = iu / nu;
    for (let iv = 0; iv <= nv; iv++) {
      const v = -1 + 2 * iv / nv; const p = point(u, v);
      pos.push(p.x, p.y, p.z); uv.push(u, 1 - Math.abs(v));
    }
  }
  for (let iu = 0; iu < nu; iu++) for (let iv = 0; iv < nv; iv++) {
    const a = iu * (nv + 1) + iv, b = (iu + 1) * (nv + 1) + iv, c = b + 1, d = a + 1;
    idx.push(a, d, b, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, MAT.roofTile); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);

  const addTube = (points, radius, mat, closed = false, tubular = 32) => {
    const c = new THREE.CatmullRomCurve3(points, closed);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, tubular, radius, 5, closed), mat); m.castShadow = true; m.receiveShadow = true; group.add(m); return m;
  };
  const front = [], back = [], left = [], right = [];
  for (let i = 0; i <= 34; i++) { const u = i / 34; front.push(point(u, 1)); back.push(point(u, -1)); }
  for (let i = 0; i <= 18; i++) { const v = -1 + 2 * i / 18; left.push(point(0, v)); right.push(point(1, v)); }
  addTube(front, .047, MAT.roofTrim, false, 36); addTube(back, .047, MAT.roofTrim, false, 36);
  addTube(left, .04, MAT.roofTrim, false, 22); addTube(right, .04, MAT.roofTrim, false, 22);

  const ridgeLen = width * .79;
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, ridgeLen, 8), MAT.roofTrim);
  ridge.rotation.z = Math.PI / 2; ridge.position.set(0, ridgeY + .048, 0); ridge.castShadow = true; group.add(ridge);
  for (const s of [-1, 1]) {
    const baseX = s * ridgeLen / 2;
    const horn = [V3(baseX, ridgeY + .06, 0), V3(baseX + s * .09, ridgeY + .18, 0), V3(baseX + s * .075, ridgeY + .3, 0)];
    addTube(horn, .052, MAT.roofTrim, false, 10);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.064, 7, 5), MAT.roofTrim); cap.position.set(baseX + s * .075, ridgeY + .3, 0); group.add(cap);
  }
  return group;
}

function makeHexRoof(radius, eaveY, apexY, upturn = .42) {
  const group = new THREE.Group();
  const seg = 108, rings = 11, pos = [], uv = [], idx = [];
  const P = (th, v) => {
    const cf = Math.pow(Math.abs(Math.cos(3 * th)), 5);
    const r = v * radius * (1 + .05 * cf);
    const y = apexY - (apexY - eaveY) * Math.pow(v, .86) + upturn * cf * Math.pow(v, 3);
    return [Math.cos(th) * r, y, Math.sin(th) * r];
  };
  for (let ir = 0; ir <= rings; ir++) {
    const v = ir / rings;
    for (let is = 0; is <= seg; is++) {
      const th = is / seg * TAU; const p = P(th, v);
      pos.push(p[0], p[1], p[2]); uv.push(is / seg, v);
    }
  }
  for (let ir = 0; ir < rings; ir++) for (let is = 0; is < seg; is++) {
    const a = ir * (seg + 1) + is, b = a + seg + 1, c = b + 1, d = a + 1;
    idx.push(a, d, b, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, MAT.roofTile); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);

  const rim = [];
  for (let i = 0; i < 72; i++) { const th = i / 72 * TAU; const p = P(th, 1); rim.push(V3(p[0], p[1], p[2])); }
  const rimTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, .052, 5, true), MAT.roofTrim); rimTube.castShadow = true; group.add(rimTube);

  for (let k = 0; k < 6; k++) {
    const th = k * Math.PI / 3; const pts = [];
    for (let i = 0; i <= 8; i++) { const v = i / 8; const p = P(th, v); pts.push(V3(p[0], p[1] + .028, p[2])); }
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .034, 4, false), MAT.roofTrim); rib.castShadow = true; group.add(rib);
    // tiny upturned tip beyond the eave
    const tip = pts[pts.length - 1];
    const out = V3(Math.cos(th), 0, Math.sin(th));
    const tipPts = [tip.clone(), tip.clone().addScaledVector(out, .1).add(V3(0, .045, 0)), tip.clone().addScaledVector(out, .14).add(V3(0, .125, 0))];
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tipPts), 8, .032, 4, false), MAT.roofTrim); group.add(t);
  }
  // finial
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.1, .16, .12, 10), MAT.brass); base.position.y = apexY + .06; group.add(base);
  const gourd = new THREE.Mesh(new THREE.SphereGeometry(.095, 10, 8), MAT.brass); gourd.position.y = apexY + .19; gourd.scale.y = 1.15; gourd.castShadow = true; group.add(gourd);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.045, .18, 8), MAT.brass); tip.position.y = apexY + .32; group.add(tip);
  return group;
}

function makeHangingLantern(scale = 1, cord = .36) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.01 * scale, .01 * scale, cord, 5), MAT.woodDark); c.position.y = cord / 2; g.add(c);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.105 * scale, .125 * scale, .045 * scale, 12), MAT.woodDark); top.position.y = -.015; g.add(top);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.165 * scale, 14, 10), lanternPaperMat); body.scale.y = 1.2; body.position.y = -.065 * scale - .165 * scale * 1.2; body.castShadow = false; g.add(body);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(.09 * scale, .085 * scale, .035 * scale, 10), MAT.woodDark); bottom.position.y = body.position.y - .205 * scale; g.add(bottom);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(.013 * scale, .024 * scale, .22 * scale, 6), std('#825046', { roughness: .9 })); tassel.position.y = bottom.position.y - .11 * scale; g.add(tassel);
  // four slim vertical ribs
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(.168 * scale, .004 * scale, 4, 16, Math.PI), MAT.woodDark);
    rib.rotation.y = i * Math.PI / 4 + Math.PI / 4; rib.rotation.z = 0; rib.scale.y = 1.2; rib.position.y = body.position.y; g.add(rib);
  }
  const halo = addHalo(g, 0, body.position.y, 0, 1.18 * scale);
  g.userData = { body, halo }; return g;
}

/* ============================== 藏书阁 =================================== */
function makeBookshelfTexture() {
  return makeTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#2d241e'; ctx.fillRect(0, 0, w, h);
    const shelves = 4, sh = h / shelves;
    const palette = ['#855a49', '#a07a56', '#6f8072', '#536b74', '#b6a782', '#6e4d3e', '#92775a', '#414f55', '#7d6c56', '#ab6c52', '#9c8c78', '#557168'];
    for (let s = 0; s < shelves; s++) {
      const y0 = s * sh, base = y0 + sh - 14;
      // warm paper leaves & scroll boxes lying in some gaps
      let x = 22;
      while (x < w - 24) {
        if (rnd() < .075) { x += rr(26, 50); continue; }
        const bw = rr(13, 38), bh = rr(sh * .5, sh * .84), yy = base - bh;
        ctx.fillStyle = pick(palette); ctx.fillRect(x, yy, bw, bh);
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + bw - 2, yy, 2, bh);
        ctx.fillStyle = 'rgba(255,235,200,.11)'; ctx.fillRect(x + 1, yy, 2, bh);
        if (bw > 24 && rnd() < .65) {
          ctx.fillStyle = 'rgba(240,220,178,.38)'; ctx.fillRect(x + bw * .43, yy + bh * .12, Math.max(2, bw * .11), bh * .35);
          ctx.fillStyle = 'rgba(15,12,10,.33)'; ctx.fillRect(x + bw * .28, yy + bh * .58, bw * .45, Math.max(1, bh * .035));
        }
        x += bw + rr(1, 3.4);
      }
      ctx.fillStyle = '#392a21'; ctx.fillRect(0, base, w, 14);
      ctx.fillStyle = 'rgba(236,206,158,.16)'; ctx.fillRect(0, base, w, 2);
      ctx.fillStyle = 'rgba(5,4,3,.35)'; ctx.fillRect(0, base + 14, w, 5);
    }
    for (let i = 0; i < 5; i++) { const x = 22 + i * (w - 44) / 4; ctx.fillStyle = '#3a2a21'; ctx.fillRect(x - 4, 0, 8, h); ctx.fillStyle = 'rgba(235,204,153,.08)'; ctx.fillRect(x - 3, 0, 1.4, h); }
    ctx.fillStyle = 'rgba(3,5,5,.15)'; ctx.fillRect(0, 0, w, h);
  });
}
function makeScrollTexture() {
  return makeTexture(320, 800, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e5ddc5'); g.addColorStop(.5, '#eee6d3'); g.addColorStop(1, '#d7cbb4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(80,66,53,.55)'; ctx.lineWidth = 3; ctx.strokeRect(14, 20, w - 28, h - 40);
    ctx.strokeStyle = 'rgba(130,105,84,.23)'; ctx.lineWidth = 1; ctx.strokeRect(23, 29, w - 46, h - 58);
    ctx.fillStyle = '#28251f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 132px "STKaiti","KaiTi","STSong",serif';
    ctx.fillText('泣', w / 2, 245); ctx.fillText('怜', w / 2, 438);
    ctx.font = '20px "STKaiti","KaiTi",serif'; ctx.fillStyle = 'rgba(57,48,39,.72)';
    const small = '雨落青莲 字字成疾';
    for (let i = 0; i < small.length; i++) ctx.fillText(small[i], w - 47, 115 + i * 25);
    ctx.fillStyle = 'rgba(159,73,62,.84)'; ctx.fillRect(w - 82, 590, 36, 53);
    ctx.fillStyle = '#efe1ca'; ctx.font = '23px "STKaiti","KaiTi",serif'; ctx.fillText('祁', w - 64, 607); ctx.fillText('雨', w - 64, 629);
    for (let i = 0; i < 150; i++) { ctx.fillStyle = rnd() > .5 ? 'rgba(70,55,42,.06)' : 'rgba(255,247,226,.11)'; ctx.fillRect(rnd() * w, rnd() * h, rr(1, 7), rr(1, 4)); }
  });
}
function makeStudySignTexture(text = '藏 书 阁') {
  return makeTexture(512, 180, (ctx, w, h) => {
    ctx.fillStyle = '#2e231c'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(189,163,112,.54)'; ctx.lineWidth = 3; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#d5c597'; ctx.font = '106px "STKaiti","KaiTi","FZSTK",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

function makeInteriorFloorTexture() {
  return makeTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#493226'; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, tones = ['#5d4230', '#684a35', '#503829', '#61442f', '#573d2d'];
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = tones[r % tones.length]; ctx.fillRect(0, y, w, rh - 2);
      // staggered end joints on long, narrow floorboards
      const joints = [(r % 2) * w * .31, (r % 2) * w * .31 + w * .48, (r % 2) * w * .31 + w * .84];
      for (const jx of joints) {
        ctx.fillStyle = 'rgba(23,14,11,.55)'; ctx.fillRect(jx, y + 1, 2.2, rh - 3);
        ctx.fillStyle = 'rgba(242,206,150,.09)'; ctx.fillRect(jx + 3, y + 2, 1, rh - 5);
      }
      for (let k = 0; k < 15; k++) {
        const gy = y + 5 + rnd() * (rh - 11), gx = rnd() * w, gl = 35 + rnd() * 170;
        ctx.strokeStyle = rnd() > .44 ? 'rgba(32,19,14,.20)' : 'rgba(221,184,129,.11)';
        ctx.lineWidth = .6 + rnd() * 1.15;
        ctx.beginPath(); ctx.moveTo(gx, gy);
        ctx.bezierCurveTo(gx + gl * .33, gy + rr(-3, 3), gx + gl * .66, gy + rr(-4, 4), gx + gl, gy + rr(-3, 3)); ctx.stroke();
      }
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = 'rgba(25,15,12,.16)';
        ctx.beginPath(); ctx.ellipse(rnd() * w, y + rr(7, rh - 6), rr(2, 7), rr(.5, 1.5), rnd() * 3, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(16,10,8,.47)'; ctx.fillRect(0, y + rh - 2, w, 2);
      ctx.fillStyle = 'rgba(244,206,150,.075)'; ctx.fillRect(0, y + 1, w, 1);
    }
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = rnd() > .5 ? 'rgba(226,188,131,.045)' : 'rgba(14,9,7,.06)';
      ctx.fillRect(rnd() * w, rnd() * h, rr(1, 8), rr(1, 5));
    }
  });
}

function makeStudyBookcase() {
  const g = new THREE.Group(); g.name = 'study-books';
  const seedBefore = _seed;
  const cx = -.55, width = 1.94, bottom = .595, top = 2.33, zc = -.82, depth = .2;
  const wood = MAT.woodDark, trim = MAT.woodWarm;
  const backMat = std('#281e19', { roughness: .96 });
  const edge = std('#4e382b', { roughness: .79 });
  // recessed back board and deep side stiles
  box(g, width - .04, top - bottom - .07, .025, backMat, cx, (top + bottom) / 2, zc - depth / 2 + .025, { cast: false });
  for (const sx of [cx - width / 2 + .041, cx + width / 2 - .041]) box(g, .082, top - bottom, depth, wood, sx, (top + bottom) / 2, zc);
  box(g, width + .07, .085, .25, wood, cx, bottom + .042, zc);
  box(g, width + .035, .045, .215, wood, cx, top - .015, zc);
  box(g, width + .105, .062, .275, trim, cx, top + .038, zc);
  box(g, width + .135, .03, .29, wood, cx, top + .083, zc);
  // four rows of shelf boards, five bays, every board has real depth so it catches light
  const floorYs = [.675, 1.075, 1.47, 1.865];
  for (const fy of floorYs) box(g, width - .105, .04, .18, edge, cx, fy - .02, zc);
  box(g, width - .105, .052, .18, edge, cx, 2.277, zc);
  const innerL = cx - width / 2 + .085, innerR = cx + width / 2 - .085, bayW = (innerR - innerL) / 5;
  for (let k = 1; k < 5; k++) box(g, .047, top - bottom - .16, .178, wood, innerL + bayW * k, (top + bottom) / 2, zc);

  // books: actual little volumes with covers, not a painted-on shelf
  const palette = ['#694c3f', '#806049', '#536257', '#455a63', '#88785e', '#574238', '#6c5b49', '#3e4e52', '#5f5546', '#7f554a'];
  const items = [], labelItems = [];
  for (let row = 0; row < 4; row++) {
    for (let bay = 0; bay < 5; bay++) {
      const bl = innerL + bay * bayW + .018, br = innerL + (bay + 1) * bayW - .018;
      let x = bl;
      let guard = 0;
      while (x < br - .035 && guard++ < 14) {
        if (rnd() < .11) { x += rr(.022, .055); continue; }
        const bw = rr(.033, .069), bh = rr(.215, .322), bd = rr(.11, .155);
        const px = x + bw / 2, py = floorYs[row] + bh / 2 + .002, pz = zc + rr(-.008, .012);
        items.push({ px, py, pz, bw, bh, bd, color: pick(palette), tilt: rr(-.012, .012) });
        if (bw > .044 && rnd() < .62) {
          labelItems.push({ px, py: floorYs[row] + bh * .69, pz: pz + bd / 2 + .003, lw: Math.min(.03, bw * .42), lh: bh * .22, tilt: rr(-.012, .012) });
        }
        x += bw + rr(.002, .007);
      }
    }
  }
  const bookMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, metalness: 0 }), items.length);
  bookMesh.name = 'study-books-volumes'; bookMesh.castShadow = true; bookMesh.receiveShadow = true;
  const labelMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#d7c7a4', roughness: .86 }), labelItems.length);
  labelMesh.name = 'study-books-labels';
  const o = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((b, i) => {
    o.position.set(b.px, b.py, b.pz); o.rotation.set(0, 0, b.tilt); o.scale.set(b.bw, b.bh, b.bd); o.updateMatrix();
    bookMesh.setMatrixAt(i, o.matrix); bookMesh.setColorAt(i, c.set(b.color));
  });
  labelItems.forEach((b, i) => {
    o.position.set(b.px, b.py, b.pz); o.rotation.set(0, 0, b.tilt); o.scale.set(b.lw, b.lh, .006); o.updateMatrix();
    labelMesh.setMatrixAt(i, o.matrix);
  });
  if (bookMesh.instanceColor) bookMesh.instanceColor.needsUpdate = true;
  g.add(bookMesh, labelMesh);
  _seed = seedBefore;
  return g;
}

function buildStudy() {
  const g = new THREE.Group(); g.position.set(2.32, 0, -2.57); world.add(g);
  const W = 3.28, D = 1.98, floorY = .31, topY = 2.57;

  // stone plinth and interior floor
  box(g, 3.68, .2, 2.35, MAT.stone, 0, .1, 0);
  box(g, 3.38, .085, 2.06, MAT.woodDark, 0, .267, 0);
  // tongue-and-groove floorboards over the dark subfloor
  const floorTex = makeInteriorFloorTexture();
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(1.25, 1.05); floorTex.needsUpdate = true;
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: .73, metalness: .015 });
  const floorTop = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.86), floorMat);
  floorTop.rotation.x = -Math.PI / 2; floorTop.position.set(0, .3135, .025); floorTop.receiveShadow = true; g.add(floorTop);
  box(g, 3.1, .012, .035, MAT.woodWarm, 0, .322, .944, { cast: false });
  box(g, .035, .012, 1.88, MAT.woodWarm, -1.548, .322, .025, { cast: false });
  box(g, .035, .012, 1.88, MAT.woodWarm, 1.548, .322, .025, { cast: false });
  // front stone steps
  box(g, 1.46, .14, .43, MAT.stoneLight, .05, .18, 1.22);
  box(g, 1.7, .105, .48, MAT.stone, .05, .11, 1.6);
  box(g, 1.92, .075, .4, MAT.stoneDark, .05, .06, 1.96);

  // walls & columns
  const colXs = [-1.61, -.54, .54, 1.61];
  for (const x of colXs) for (const z of [-.97, .97]) {
    cylinder(g, .075, .082, topY - floorY, MAT.woodDark, x, (topY + floorY) / 2, z, { seg: 10 });
    cylinder(g, .105, .12, .075, MAT.stoneDark, x, floorY + .015, z, { seg: 10 });
  }
  box(g, W - .05, topY - floorY, .085, MAT.plaster, 0, (topY + floorY) / 2, -.972).receiveShadow = true;
  box(g, .085, topY - floorY, D - .12, MAT.plaster, -1.61, (topY + floorY) / 2, 0);
  box(g, .085, topY - floorY, D - .12, MAT.plaster, 1.61, (topY + floorY) / 2, 0);

  // right side lattice window (faces +X)
  const sideWin = makeLatticeWindow(.92, 1.14, 4, 4);
  sideWin.rotation.y = Math.PI / 2; sideWin.position.set(1.667, 1.58, -.04); g.add(sideWin);

  // front left bay: closed wooden lattice with warm paper
  const leftWin = makeLatticeWindow(.9, 1.46, 4, 5);
  leftWin.position.set(-1.076, 1.73, .999); g.add(leftWin);
  box(g, .9, .7, .06, MAT.wood, -1.076, .67, .994);
  box(g, .82, .06, .075, MAT.woodDark, -1.076, .36, 1.008);
  // dark trim around the open bays
  for (const x of [-.54, .54, 1.61]) box(g, .075, topY - floorY, .065, MAT.woodDark, x, (topY + floorY) / 2, 1.0);
  box(g, W - .01, .16, .15, MAT.woodDark, 0, 2.55, .995);
  box(g, W + .15, .1, .18, MAT.wood, 0, 2.65, .995);
  box(g, .15, .16, D + .04, MAT.woodDark, 1.61, 2.55, 0);
  box(g, .15, .16, D + .04, MAT.woodDark, -1.61, 2.55, 0);
  for (const x of colXs) box(g, .15, .13, .22, MAT.woodDark, x, 2.49, 1.035);

  // low wainscot panels, chair rail and ceiling beams: the walls now have joinery instead of being bare slabs
  const panelMat = std('#76523a', { roughness: .82, map: TEX.wood });
  for (const side of [-1, 1]) {
    box(g, .026, .48, 1.66, panelMat, side * 1.552, .551, 0, { cast: false });
    box(g, .036, .06, 1.78, MAT.woodDark, side * 1.546, .813, 0, { cast: false });
    for (const zz of [-.58, -.2, .2, .58]) box(g, .032, .4, .028, MAT.woodDark, side * 1.543, .553, zz, { cast: false });
  }
  box(g, 3.04, .48, .026, panelMat, 0, .551, -.917, { cast: false });
  box(g, 3.06, .056, .037, MAT.woodDark, 0, .812, -.903, { cast: false });
  for (const xx of [-1.23, -.55, .12, .78, 1.34]) box(g, .03, .39, .028, MAT.woodDark, xx, .546, -.897, { cast: false });
  for (const zz of [-.43, .34]) box(g, 3.2, .11, .14, MAT.woodDark, 0, 2.435, zz);
  for (const xx of [-.82, .78]) box(g, .09, .075, 1.84, MAT.woodDark, xx, 2.485, 0);

  // bookshelves inside: a deep, open cabinet of real book blocks (no painted-on shelf)
  g.add(makeStudyBookcase());

  // hanging scroll with “泣怜”
  const scrollTex = makeScrollTexture();
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1.04), new THREE.MeshBasicMaterial({ map: scrollTex }));
  scroll.position.set(1.02, 1.67, -.91); scroll.name = 'study-scroll'; g.add(scroll);
  cylinder(g, .025, .025, .5, MAT.woodDark, 1.02, 2.21, -.9, { rz: Math.PI / 2, seg: 8 });
  cylinder(g, .025, .025, .5, MAT.woodDark, 1.02, 1.12, -.9, { rz: Math.PI / 2, seg: 8 });

  // writing desk, open book, cup, inkstone
  const desk = new THREE.Group(); desk.position.set(-.05, 0, .32); desk.name = 'study-desk'; g.add(desk);
  box(desk, 1.14, .065, .52, MAT.woodDark, 0, .79, 0);
  for (const x of [-.46, .46]) for (const z of [-.16, .16]) box(desk, .055, .45, .055, MAT.woodDark, x, .55, z);
  box(desk, 1.0, .04, .4, MAT.wood, 0, .525, 0);
  // carved aprons and two drawers turn the table into a real writing desk
  box(desk, 1.01, .058, .032, MAT.wood, 0, .728, .221);
  box(desk, 1.01, .058, .032, MAT.wood, 0, .728, -.221);
  for (const dx of [-.22, .21]) {
    box(desk, .27, .054, .024, MAT.woodWarm, dx, .726, .244);
    cylinder(desk, .019, .024, .016, MAT.brass, dx, .726, .263, { rx: Math.PI / 2, seg: 12 });
    box(desk, .2, .012, .009, std('#31221b', { roughness: .8 }), dx, .751, .258);
  }
  box(desk, 1.165, .02, .535, MAT.woodWarm, 0, .765, 0);
  const paper = std('#e9dfc7', { roughness: .95 });
  box(desk, .34, .025, .43, paper, -.17, .84, .03, { rz: -.035, ry: .07 });
  box(desk, .34, .025, .43, paper, .17, .84, .03, { rz: .035, ry: -.07 });
  box(desk, .72, .028, .46, std('#3d3026', { roughness: .9 }), 0, .823, .03);
  cylinder(desk, .073, .08, .032, std('#303c3d', { roughness: .45 }), .36, .845, .13, { seg: 18 });
  cylinder(desk, .03, .018, .16, std('#7b9a8c', { roughness: .45, metalness: .04 }), -.42, .87, .14, { seg: 12 });
  cylinder(desk, .02, .014, .15, MAT.woodDark, -.35, .865, .12, { rx: 1.2, rz: .3, seg: 8 });
  box(desk, .35, .023, .025, std('#6a786b', { roughness: .55, metalness: .1 }), -.2, .86, .225, { ry: .075 });
  cylinder(desk, .028, .033, .072, std('#9b594a', { roughness: .68 }), .46, .86, -.095, { seg: 12 });
  box(desk, .066, .016, .066, std('#bb876e', { roughness: .86 }), .46, .899, -.095, { ry: .22 });
  box(desk, .038, .015, .105, std('#262627', { roughness: .42 }), .3, .854, .075, { ry: .28 });
  // small celadon vase with a bare branch at the far right of the sill
  cylinder(g, .08, .125, .22, std('#86a59a', { roughness: .35, metalness: .03 }), 1.36, .49, .72, { seg: 14 });
  strut(g, V3(1.36, .6, .72), V3(1.45, 1.15, .79), .009, MAT.woodDark, 5);
  strut(g, V3(1.41, .9, .76), V3(1.2, 1.05, .76), .008, MAT.woodDark, 5);
  strut(g, V3(1.42, 1.0, .77), V3(1.52, 1.18, .7), .006, MAT.woodDark, 5);
  for (const [bx, by, bz] of [[1.2, 1.07, .76], [1.51, 1.18, .7], [1.45, 1.13, .79]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.036, 6, 4), lotusMatBlush); b.scale.set(1.1, .85, 1.1); b.position.set(bx, by, bz); g.add(b);
  }

  // lamp inside + hanging lantern
  const iLantern = makeHangingLantern(.66, .28); iLantern.position.set(-.36, 2.46, .5); g.add(iLantern);
  studyLight = new THREE.PointLight(0xffb468, 2.2, 6.5, 2); studyLight.position.set(-.12, 1.62, .22); g.add(studyLight);
  addHalo(g, -.15, 1.42, .1, 2.35, true);

  // carved plaque
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.82, .29), new THREE.MeshBasicMaterial({ map: makeStudySignTexture() }));
  sign.name = 'study-sign';
  sign.position.set(.5, 2.355, 1.078); g.add(sign);
  box(g, .94, .035, .05, MAT.woodDark, .5, 2.51, 1.06);
  box(g, .94, .035, .05, MAT.woodDark, .5, 2.2, 1.06);

  // roof
  const roof = makeSweepRoof(4.56, 3.03, 2.71, 3.98, { curve: .77, lift: .5 }); g.add(roof);
  const roofSnow = new THREE.Mesh(roof.children[0].geometry, roofSnowMat);
  roofSnow.position.y = .04; roofSnow.scale.set(.955, .985, .95); roofSnow.visible = false; roofSnow.renderOrder = 2; g.add(roofSnow); roofSnowMeshes.push(roofSnow);

  // tiny structural seam lines under the eave
  box(g, W + .16, .085, .13, MAT.woodDark, 0, 2.64, 1.04);
  return g;
}
const studyGroup = buildStudy();
studyGroup.scale.set(1.28, 1.16, 1.28);
studyGroup.position.set(2.5, 0, -2.75);

/* ============================== 六角亭 ==================================== */
function buildPavilion() {
  const g = new THREE.Group(); g.position.set(-1.88, 0, -.54); world.add(g);
  const floorY = .46, colH = 2.06, topBeamY = 2.47;
  // two-step stone terrace
  cylinder(g, 1.94, 2.08, .16, MAT.stoneDark, 0, .08, 0, { seg: 12 });
  cylinder(g, 1.79, 1.94, .18, MAT.stone, 0, .25, 0, { seg: 12, ry: Math.PI / 12 });
  cylinder(g, 1.58, 1.64, .1, MAT.stoneLight, 0, .37, 0, { seg: 36 });
  cylinder(g, 1.53, 1.53, .075, MAT.woodDark, 0, .459, 0, { seg: 48 });
  // subtle inset wood floor ring
  const inlay = new THREE.Mesh(new THREE.RingGeometry(.55, .59, 32), MAT.brass); inlay.rotation.x = -Math.PI / 2; inlay.position.y = .499; g.add(inlay);
  // moss creeping at the terrace foot
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, r = rr(1.72, 1.97);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.045, .105), 0), std(pick(['#526b56', '#6a7c63', '#7c8b68']), { roughness: 1 }));
    m.position.set(Math.cos(a) * r, rr(.08, .27), Math.sin(a) * r); m.scale.y = rr(.5, 1.1); m.castShadow = true; g.add(m);
  }
  // six lacquered columns
  const cols = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + k * Math.PI / 3; const x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25;
    cols.push(V3(x, 0, z));
    cylinder(g, .065, .078, colH, MAT.woodRed, x, floorY + colH / 2, z, { seg: 12 });
    cylinder(g, .1, .115, .07, MAT.stoneLight, x, floorY + .035, z, { seg: 10 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(.074, .008, 5, 16), MAT.brass); band.rotation.x = Math.PI / 2; band.position.set(x, topBeamY - .33, z); g.add(band);
  }
  // upper beams
  for (let k = 0; k < 6; k++) {
    const a = cols[k], b = cols[(k + 1) % 6];
    strut(g, V3(a.x, topBeamY, a.z), V3(b.x, topBeamY, b.z), .067, MAT.woodDark, 8);
    strut(g, V3(a.x, topBeamY - .16, a.z), V3(b.x, topBeamY - .16, b.z), .033, MAT.woodDark, 6);
    // little hanging fret between columns, very restrained
    for (const t of [.3, .5, .7]) {
      const px = lerp(a.x, b.x, t), pz = lerp(a.z, b.z, t);
      strut(g, V3(px, topBeamY - .06, pz), V3(px, topBeamY - .16, pz), .018, MAT.woodDark, 5);
    }
  }
  // low railings on five sides, leaving the east face open to the water steps
  for (let k = 0; k < 5; k++) {
    const a = cols[k], b = cols[(k + 1) % 6];
    strut(g, V3(a.x, 1.0, a.z), V3(b.x, 1.0, b.z), .033, MAT.woodRed, 6);
    strut(g, V3(a.x, .64, a.z), V3(b.x, .64, b.z), .025, MAT.woodRed, 6);
    for (const t of [.23, .5, .77]) {
      const px = lerp(a.x, b.x, t), pz = lerp(a.z, b.z, t);
      strut(g, V3(px, .51, pz), V3(px, 1.0, pz), .02, MAT.woodRed, 5);
    }
  }
  // tiny round tea table and celadon tea things
  const table = new THREE.Group(); table.position.set(-.19, 0, -.13); g.add(table);
  cylinder(table, .36, .36, .055, MAT.woodDark, 0, .73, 0, { seg: 24 });
  cylinder(table, .08, .12, .38, MAT.woodDark, 0, .54, 0, { seg: 8 });
  cylinder(table, .23, .26, .04, MAT.woodDark, 0, .505, 0, { seg: 16 });
  const celadon = std('#86a69b', { roughness: .26, metalness: .02 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(.088, 12, 8), celadon); pot.scale.y = .8; pot.position.set(.07, .82, -.04); pot.castShadow = true; table.add(pot);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.041, 8, 5), celadon); lid.position.set(.07, .89, -.04); table.add(lid);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(.016, .024, .13, 6), celadon); spout.position.set(.16, .84, -.02); spout.rotation.z = -1.03; table.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 5, 12, Math.PI * 1.15), celadon); handle.position.set(-.015, .83, -.04); handle.rotation.z = .5; table.add(handle);
  cylinder(table, .036, .027, .036, celadon, -.09, .779, .09, { seg: 12 });
  cylinder(table, .03, .024, .03, celadon, -.17, .776, .06, { seg: 12 });
  box(table, .23, .018, .15, std('#d5cbb3', { roughness: .92 }), -.12, .77, -.16, { ry: .4 });
  // small bronze censer with a halo of smoke
  cylinder(table, .045, .04, .055, MAT.brass, -.28, .77, -.03, { seg: 12 });
  const smoke = addHalo(table, -.28, .84, -.03, .5, true); smoke.material = haloSoftMat;

  // lantern, light, and roof
  const lantern = makeHangingLantern(1.05, .43); lantern.position.set(0, 2.44, 0); g.add(lantern);
  pavilionLight = new THREE.PointLight(0xffb168, 2, 6.4, 2); pavilionLight.position.set(0, 2.03, 0); g.add(pavilionLight);
  const roof = makeHexRoof(2.17, 2.65, 3.82, .47); roof.position.y = 0; g.add(roof);
  const roofSnow = new THREE.Mesh(roof.children[0].geometry, roofSnowMat);
  roofSnow.position.y = .035; roofSnow.scale.set(.95, .985, .95); roofSnow.visible = false; roofSnow.renderOrder = 2; g.add(roofSnow); roofSnowMeshes.push(roofSnow);
  return g;
}
const pavilionGroup = buildPavilion();

/* stone stepping path through the lotus pond */
function buildSteppingStones() {
  for (let i = 0; i < STEPPING.length; i++) {
    const [x, z] = STEPPING[i]; const r = lerp(.2, .31, rnd());
    const s = new THREE.Shape();
    const sides = 9;
    for (let j = 0; j < sides; j++) {
      const a = j / sides * TAU, rad = r * rr(.82, 1.12);
      const px = Math.cos(a) * rad, pz = Math.sin(a) * rad * rr(.7, .95);
      if (j === 0) s.moveTo(px, pz); else s.lineTo(px, pz);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: .085, bevelEnabled: true, bevelSize: .032, bevelThickness: .03, bevelSegments: 2, curveSegments: 4 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, std(i % 2 ? '#7d877d' : '#8e9588', { roughness: .95 }));
    m.position.set(x, WATER_Y + .026, z); m.rotation.y = rr(-.3, .3); m.castShadow = true; m.receiveShadow = true; world.add(m);
    if (i === 0 || i === 3) {
      const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), std('#59735a', { roughness: 1 })); moss.position.set(x + r * .4, WATER_Y + .085, z + r * .35); moss.scale.y = .25; world.add(moss);
    }
  }
}
// loose stepping stones are replaced by the stone moon bridge in buildGardenLife()

/* ============================== 假山 · 飞瀑 =============================== */
const waterfallUniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color('#d8ebe8') }, uGlow: { value: 0 } };
const waterfallMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: waterfallUniforms,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    precision highp float; varying vec2 vUv; uniform float uTime; uniform vec3 uColor; uniform float uGlow;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
    void main(){
      float a = noise(vec2(vUv.x*15.0, vUv.y*6.0 - uTime*2.4));
      float b = noise(vec2(vUv.x*28.0 + 3.1, vUv.y*12.0 - uTime*3.8));
      float ribbon = smoothstep(.2,.82, a*.62 + b*.38);
      vec3 col = mix(uColor*.64, uColor*1.18, ribbon);
      col += vec3(.057,.075,.07) * smoothstep(.78,.95,b);
      float edge = smoothstep(0.0,.07,vUv.x) * (1.0-smoothstep(.93,1.0,vUv.x));
      float fade = smoothstep(0.0,.07,vUv.y) * (1.0-smoothstep(.93,1.0,vUv.y));
      float alpha = (.37 + .51*ribbon) * edge * fade;
      gl_FragColor=vec4(col, alpha);
    }`,
});
const _seedBeforeRock = _seed;
const rockTexture = makeRockTexture();
_seed = _seedBeforeRock; // keep the rest of the garden exactly as composed before the rock texture was added
const mountainMats = [
  new THREE.MeshStandardMaterial({ map: rockTexture, bumpMap: rockTexture, bumpScale: .19, color: '#f0f1e6', roughness: .82, metalness: .015, vertexColors: true }),
  new THREE.MeshStandardMaterial({ map: rockTexture, bumpMap: rockTexture, bumpScale: .19, color: '#d7e5db', roughness: .86, metalness: .01, vertexColors: true }),
  new THREE.MeshStandardMaterial({ map: rockTexture, bumpMap: rockTexture, bumpScale: .18, color: '#f4efd7', roughness: .85, vertexColors: true }),
  new THREE.MeshStandardMaterial({ map: rockTexture, bumpMap: rockTexture, bumpScale: .2, color: '#cee0d5', roughness: .9, vertexColors: true }),
  new THREE.MeshStandardMaterial({ map: rockTexture, bumpMap: rockTexture, bumpScale: .17, color: '#f8efd1', roughness: .87, vertexColors: true }),
];
function addMountainRock(x, z, rx, ry, rz, y0 = 0, mat = mountainMats[0], detail = 4) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  const shades = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const k = 1 + .14 * Math.sin(vx * 3.1 + vz * 4.3 + x) + .085 * Math.sin(vy * 5.7 + vx * 2.4 + z)
      + .034 * Math.sin(vx * 11.3 + vy * 7.7 + z) + .025 * Math.sin(vz * 16.7 + vy * 12.1 + x);
    pos.setXYZ(i, vx * k, vy * (1 + .07 * Math.sin(vx * 4.1 + z) + .025 * Math.sin(vz * 13.0 + x)), vz * k);
    const micro = Math.sin(vx * 23.1 + vz * 17.7 + x * 2.1) * Math.sin(vy * 19.1 + vx * 8.3 + z * 1.7);
    let lr = .82 + vy * .10 + micro * .085;
    let lg = .84 + vy * .09 + micro * .07;
    let lb = .80 + vy * .075 + micro * .06;
    const moss = Math.max(0, Math.sin(vx * 7.3 + vz * 6.1 + x) * .5 + vy * .28) * .34;
    lr = lr * (1 - moss) + .43 * moss; lg = lg * (1 - moss) + .58 * moss; lb = lb * (1 - moss) + .42 * moss;
    shades[i * 3] = clamp(lr, .32, 1.08); shades[i * 3 + 1] = clamp(lg, .34, 1.08); shades[i * 3 + 2] = clamp(lb, .3, 1.03);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y0 + ry, z); m.scale.set(rx, ry, rz); m.rotation.set(rr(-.15, .15), rnd() * TAU, rr(-.13, .13));
  m.castShadow = true; m.receiveShadow = true; world.add(m);
  return m;
}
const mountainRocks = [];
function buildRockery() {
  // feet and the long low shoulder
  const F = [
    [-5.02, 1.34, .85, .38, .74, -.14, 1], [-4.28, 1.10, .78, .54, .7, -.08, 0], [-4.47, 2.18, .72, .44, .72, -.13, 2],
    [-3.82, 1.83, .59, .4, .58, -.08, 1], [-5.2, 2.23, .48, .3, .55, -.08, 3], [-3.83, 1.28, .4, .33, .43, -.08, 0],
  ];
  F.forEach(a => mountainRocks.push(addMountainRock(a[0], a[1], a[2], a[3], a[4], a[5], mountainMats[a[6]])));
  // rising body
  const M = [
    [-4.86, 1.78, .5, .78, .46, .35, 2], [-4.2, 1.63, .64, .95, .56, .41, 0], [-4.43, 2.3, .44, .78, .4, .56, 3],
    [-3.78, 1.37, .34, .5, .35, .29, 4], [-5.17, 1.24, .35, .58, .33, .26, 1], [-4.94, 2.42, .27, .52, .3, .54, 2],
  ];
  M.forEach(a => mountainRocks.push(addMountainRock(a[0], a[1], a[2], a[3], a[4], a[5], mountainMats[a[6]])));
  // wind-carved peaks
  const P = [
    [-4.33, 1.68, .255, .88, .24, 1.16, 3], [-4.75, 1.98, .212, .6, .204, .98, 0],
    [-4.08, 2.13, .19, .5, .19, .94, 4], [-4.56, 1.25, .215, .56, .2, .80, 2],
    [-4.99, 1.56, .14, .42, .15, .72, 1],
  ];
  P.forEach(a => mountainRocks.push(addMountainRock(a[0], a[1], a[2], a[3], a[4], a[5], mountainMats[a[6]])));
  // hanging ledge that gives the waterfall its lip
  mountainRocks.push(addMountainRock(-3.62, 1.58, .34, .23, .3, 1.27, mountainMats[4]));
  // a few moss cushions tucked into the rocks
  for (const [x, y, z, s] of [[-4.98, .64, 1.8, .26], [-4.12, .72, 1.05, .22], [-4.14, 1.22, 2.23, .18], [-5.19, .54, 1.37, .17], [-3.77, .5, 1.9, .19], [-4.51, 1.55, 2.22, .14]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), std(pick(['#536f55', '#627d60', '#71886b']), { roughness: 1 }));
    m.position.set(x, y, z); m.scale.y = .42; m.rotation.y = rnd() * TAU; m.castShadow = true; world.add(m);
  }
  // small broken boulders around the foot
  for (let i = 0; i < 13; i++) {
    const a = rr(0, TAU), r = rr(.4, 1.15);
    addRock(-4.45 + Math.cos(a) * r * 1.15, rr(.06, .23), 1.65 + Math.sin(a) * r * .85, rr(.15, .32), rr(.1, .22), rr(.13, .3), rnd() * TAU);
  }

  // the falling water: a ribbon from the rock lip into the pond
  const top = V3(-3.74, 1.72, 1.52), bottom = V3(-2.78, WATER_Y - .01, 1.25);
  const W = .3, seg = 22, pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; const y = lerp(top.y, bottom.y, t);
    const x = lerp(top.x, bottom.x, Math.pow(t, 1.25)) + Math.sin(t * Math.PI) * .02;
    const z = lerp(top.z, bottom.z, t);
    const w = W * (.55 + .7 * t);
    pos.push(x, y, z - w / 2, x, y, z + w / 2); uv.push(0, t, 1, t);
  }
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx);
  const fall = new THREE.Mesh(wg, waterfallMat); fall.renderOrder = 4; world.add(fall);
  // white spray at the foot
  const sprayMat = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xe1efec, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(sprayMat); sp.position.set(bottom.x + rr(-.14, .14), .22 + i * .07, bottom.z + rr(-.1, .1)); sp.scale.setScalar(.85 + i * .35); world.add(sp);
  }
  // drip line where the fall meets the pool
  const foam = new THREE.Mesh(new THREE.RingGeometry(.2, .34, 26), new THREE.MeshBasicMaterial({ color: 0xcfe8e2, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(bottom.x, WATER_Y + .018, bottom.z); foam.renderOrder = 4; world.add(foam);
}
buildRockery();

/* ferns, moss-leaf sprays and small creepers tucked into the rock */
function buildRockeryPlants() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(.22, .2, .06, .58); shape.quadraticCurveTo(-.22, .28, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(shape, 6);
  const colors = ['#58795c', '#6a8a61', '#7f9c70', '#91a87a', '#486b51', '#a4b17d', '#758e64'];
  const items = [];
  for (const m of mountainRocks) {
    m.updateMatrixWorld(true);
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    const count = clamp(Math.round(m.scale.x * m.scale.y * 10), 2, 16);
    for (let j = 0; j < count; j++) {
      let tries = 0;
      while (tries++ < 12) {
        const idx = Math.floor(rnd() * pos.count);
        if (nor.getY(idx) < .12) continue;
        const p = V3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).applyMatrix4(m.matrixWorld);
        if (p.y < .22) continue;
        const leaves = 2 + Math.floor(rnd() * 4);
        for (let k = 0; k < leaves; k++) {
          const sc = rr(.11, .25);
          items.push({ x: p.x + rr(-.08, .08), y: p.y + rr(-.02, .1), z: p.z + rr(-.08, .08), rx: rr(-1.05, 1.05), ry: rnd() * TAU, rz: rr(-1.15, 1.15), s: sc, c: pick(colors) });
        }
        break;
      }
    }
  }
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .88, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(leafGeo, mat, items.length); const d = new THREE.Object3D(); const c = new THREE.Color();
  items.forEach((l, i) => { d.position.set(l.x, l.y, l.z); d.rotation.set(l.rx, l.ry, l.rz); d.scale.set(l.s * .85, l.s, l.s * .85); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(l.c)); });
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; world.add(im);
}
const _seedBeforePlants = _seed;
buildRockeryPlants();
_seed = _seedBeforePlants;

let snowMesh = null, snowOverlay = null;

/* ============================== 垂柳 ===================================== */
function makeLeafShapeGeometry(down = true) {
  const s = new THREE.Shape();
  if (down) {
    s.moveTo(0, 0); s.bezierCurveTo(.062, -.055, .09, -.17, 0, -.32); s.bezierCurveTo(-.09, -.17, -.062, -.055, 0, 0);
  } else {
    s.moveTo(0, 0); s.bezierCurveTo(.062, .055, .09, .17, 0, .32); s.bezierCurveTo(-.09, .17, -.062, .055, 0, 0);
  }
  return new THREE.ShapeGeometry(s, 5);
}
const WILLOW_LEAF_GEO = makeLeafShapeGeometry(true);
const willowLeaves = [];
function buildWillow() {
  const tree = new THREE.Group(); tree.position.set(4.32, 0, .94); world.add(tree);
  const bark = std('#40332a', { roughness: .96 });
  const tips = [], branchPts = [], allSegments = [];
  const addLimb = (points, r0, r1) => {
    const geo = taperedTube(points, r0, r1, 6, 9);
    const m = new THREE.Mesh(geo, bark); m.castShadow = true; m.receiveShadow = true; tree.add(m);
  };
  // trunk curves gently towards the pond
  const trunkPts = [V3(0, 0, 0), V3(-.08, .3, .05), V3(-.21, .76, .08), V3(-.34, 1.26, .05), V3(-.42, 1.72, -.01)];
  addLimb(trunkPts, .25, .135);
  // exposed roots
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + .5;
    const pts = [V3(-.42, .18, -.01), V3(-.42 + Math.cos(a) * .35, .06, Math.sin(a) * .28), V3(-.42 + Math.cos(a) * .7, .015, Math.sin(a) * .52)];
    addLimb(pts, .07, .022);
  }
  const top = trunkPts[trunkPts.length - 1];
  function grow(p, dir, len, rad, depth) {
    const pts = [p.clone()]; let cur = p.clone(), d = dir.clone().normalize();
    const segs = depth > 1 ? 3 : 2;
    for (let i = 1; i <= segs; i++) {
      d.add(V3(rr(-.16, .16), rr(-.01, .12), rr(-.16, .16))).normalize();
      cur = cur.clone().addScaledVector(d, len / segs); pts.push(cur.clone());
      branchPts.push(cur.clone());
    }
    addLimb(pts, rad, rad * .6);
    if (depth <= 0) { tips.push(cur.clone()); return; }
    const n = depth >= 2 ? 2 : 2;
    for (let c = 0; c < n; c++) {
      const nd = d.clone().add(V3(rr(-.95, .95), rr(.08, .38), rr(-.95, .95))).normalize();
      grow(cur, nd, len * rr(.62, .78), rad * .6, depth - 1);
    }
  }
  const starts = [
    [V3(-.76, .5, -.18), 2.25, .125], [V3(-.43, .72, -.6), 2.05, .115], [V3(-.18, .78, .42), 1.95, .115],
    [V3(.28, .8, -.38), 1.85, .11], [V3(.55, .67, .22), 1.9, .1], [V3(-.45, .84, .16), 1.75, .105],
  ];
  for (const s of starts) grow(top, s[0], s[1], s[2], 3);

  // hanging willow tresses: thin lines + hundreds of small leaf blades
  const linePos = [];
  const leafColors = ['#91aa7b', '#7f9b6e', '#a5b88c', '#6c8b65', '#b3bf93', '#88a57a', '#7a986f'];
  function addStrand(start, length) {
    let p = start.clone();
    const steps = 5;
    const l = Math.min(length, Math.max(.3, p.y - .06));
    const driftX = rr(-.055, .055), driftZ = rr(-.045, .045);
    for (let i = 0; i < steps; i++) {
      const q = p.clone();
      const t = (i + 1) / steps;
      q.x += driftX + Math.sin(t * 5 + p.x * 3) * .04;
      q.z += driftZ + Math.cos(t * 4 + p.z * 3) * .035;
      q.y -= l / steps;
      linePos.push(p.x, p.y, p.z, q.x, q.y, q.z);
      if (i > 0 || rnd() > .45) {
        for (let j = 0; j < 2; j++) {
          const s = rr(.6, 1.21);
          willowLeaves.push({ x: q.x + rr(-.05, .05), y: q.y + rr(-.02, .05), z: q.z + rr(-.05, .05), rx: rr(-.55, .55), ry: rnd() * TAU, rz: rr(-.85, .85), s, c: pick(leafColors) });
        }
      }
      p = q;
    }
  }
  for (const tip of tips) {
    const count = 7;
    for (let j = 0; j < count; j++) {
      const start = tip.clone().add(V3(rr(-.3, .3), rr(-.25, .06), rr(-.3, .3)));
      addStrand(start, rr(.85, 1.95));
    }
    // small tufts behind the tresses to keep the crown from looking sparse
    for (let j = 0; j < 4; j++) {
      willowLeaves.push({ x: tip.x + rr(-.34, .34), y: tip.y + rr(-.26, .12), z: tip.z + rr(-.34, .34), rx: rr(-.6, .6), ry: rnd() * TAU, rz: rr(-.8, .8), s: rr(.8, 1.3), c: pick(leafColors) });
    }
  }
  for (const bp of branchPts) {
    if (bp.y > 1.55 && rnd() > .58) addStrand(bp.clone().add(V3(rr(-.1, .1), rr(-.05, .08), rr(-.1, .1))), rr(.6, 1.5));
  }

  const lineMat = new THREE.LineBasicMaterial({ color: '#436451', transparent: true, opacity: .52, depthWrite: false });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3)), lineMat); tree.add(lines);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .87, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(WILLOW_LEAF_GEO, leafMat, willowLeaves.length);
  const d = new THREE.Object3D(); const col = new THREE.Color();
  willowLeaves.forEach((l, i) => {
    d.position.set(l.x, l.y, l.z); d.rotation.set(l.rx, l.ry, l.rz); d.scale.setScalar(l.s); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix); leaves.setColorAt(i, col.set(l.c));
  });
  leaves.castShadow = true; leaves.receiveShadow = true; leaves.frustumCulled = false; tree.add(leaves);
  tree.userData.wind = { leaves: leaves, base: leaves.instanceMatrix.array.slice(), lines: lines, baseLines: linePos.slice() };
  // warm accent roots: a few moss clumps under the trunk
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.07, .17), 0), std(pick(['#5c785b', '#71886a', '#557258']), { roughness: 1 }));
    m.position.set(rr(-.6, .45), .07, rr(-.48, .5)); m.scale.y = rr(.4, .8); tree.add(m);
  }
  return tree;
}
const willowTree = buildWillow();
willowTree.scale.setScalar(.95);
willowTree.position.set(6.58, 0, 1.12);

/* =============================== 竹 ====================================== */
function buildBamboo() {
  const group = new THREE.Group(); group.position.set(0, 0, 0); world.add(group);
  const leafColors = ['#527261', '#68886b', '#436657', '#7c9677', '#5f8168'];
  const leafGeo = new THREE.ShapeGeometry((() => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.08, .17, .01, .5); s.quadraticCurveTo(-.055, .22, 0, 0); return s;
  })(), 5);
  const leafItems = [];
  const stalkMat = std('#59735b', { roughness: .66, metalness: .02 });
  for (let i = 0; i < 19; i++) {
    const bx = rr(-4.62, -2.92), bz = rr(-4.62, -4.25), h = rr(2.9, 4.7), r = rr(.021, .045);
    let prev = V3(bx, 0, bz); let leanX = rr(-.045, .045), leanZ = rr(-.035, .04);
    const sections = 5; const pts = [prev.clone()];
    for (let s = 1; s <= sections; s++) {
      const cur = V3(bx + leanX * s + rr(-.025, .025), h * s / sections, bz + leanZ * s + rr(-.02, .02)); pts.push(cur);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * (1 - s * .085), r * (1 - (s - 1) * .085), h / sections, 6), stalkMat);
      m.position.copy(prev).add(cur).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), cur.clone().sub(prev).normalize()); m.castShadow = true; group.add(m);
      // bamboo node ring
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .95, .009, 4, 9), std('#92a17e', { roughness: .76 })); ring.position.copy(cur); ring.rotation.x = Math.PI / 2; group.add(ring);
      if (s >= 2) {
        const count = 3 + Math.floor(rnd() * 3);
        for (let j = 0; j < count; j++) {
          const ang = rnd() * TAU, ll = rr(.25, .48);
          for (let k = 0; k < 4; k++) {
            const l = { x: cur.x + Math.cos(ang) * rr(.04, .16) + rr(-.18, .18), y: cur.y + rr(-.08, .22), z: cur.z + Math.sin(ang) * rr(.04, .16) + rr(-.18, .18), rx: rr(-1.2, 1.2), ry: ang + rr(-.8, .8), rz: rr(-1.1, 1.1), s: ll / .5 * rr(.78, 1.35), c: pick(leafColors) };
            leafItems.push(l);
          }
        }
      }
      prev = cur;
    }
    // feathery top
    const tip = pts[pts.length - 1];
    for (let j = 0; j < 15; j++) leafItems.push({ x: tip.x + rr(-.22, .22), y: tip.y + rr(-.16, .22), z: tip.z + rr(-.22, .22), rx: rr(-1.1, 1.1), ry: rnd() * TAU, rz: rr(-1.2, 1.2), s: rr(.6, 1.25), c: pick(leafColors) });
  }
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .86, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(leafGeo, mat, leafItems.length); const d = new THREE.Object3D(); const col = new THREE.Color();
  leafItems.forEach((l, i) => { d.position.set(l.x, l.y, l.z); d.rotation.set(l.rx, l.ry, l.rz); d.scale.set(l.s, l.s, l.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(l.c)); });
  im.castShadow = true; im.frustumCulled = false; group.add(im);
  group.userData.leafMesh = im; group.userData.leafCount = leafItems.length;
  return group;
}
const bambooGarden = buildBamboo();

/* ====================== 大宅院：把院子真正做大 ========================== */
let outerGroundMat = null, outerGrassTex = null, outerSnowTex = null, outerGround = null, outerSnowApplied = false;
let rearHall = null, westWing = null, rearHallLight = null, westWingLight = null;
const ridgeMats = [];
// the great garden is a broad rounded land with rolling berms around its edge
const ISLAND = { cx: -.8, cz: -1.25, rx: 17.6, rz: 14.4 };
function islandWobble(th) { return 1 + .032 * Math.sin(th * 3 + .7) + .018 * Math.sin(th * 5 - 1.1) + .009 * Math.sin(th * 7 + .3); }
function islandLift(q, th) {
  const t = clamp((q - .81) / .19, 0, 1);
  return Math.sin(Math.PI * t) * (.78 + .25 * Math.sin(th * 3 + .5) + .13 * Math.sin(th * 5 - 1.2));
}
function landLiftAt(x, z) {
  const nx = (x - ISLAND.cx) / ISLAND.rx, nz = (z - ISLAND.cz) / ISLAND.rz;
  const th = Math.atan2(nz, nx);
  const q = Math.hypot(nx, nz) / islandWobble(th);
  return q < 1 ? islandLift(q, th) : 0;
}
function buildGrandEstate() {
  // remove the floating-bonsai base: keep the top garden lawn, bury the old plinth under a much larger land
  floatingGroundParts.forEach(p => { p.visible = false; }); // one continuous, level garden floor

  outerGrassTex = TEX.moss.clone();
  outerGrassTex.wrapS = outerGrassTex.wrapT = THREE.MirroredRepeatWrapping;
  outerGrassTex.repeat.set(1, 1); outerGrassTex.offset.set(0, 0); outerGrassTex.needsUpdate = true;
  outerSnowTex = makeSnowCoverTexture();
  outerSnowTex.wrapS = outerSnowTex.wrapT = THREE.RepeatWrapping;
  outerSnowTex.repeat.set(1, 1); outerSnowTex.needsUpdate = true;
  outerGroundMat = new THREE.MeshStandardMaterial({ map: outerGrassTex, color: '#ffffff', roughness: 1 });
  // one big rounded land with a softly irregular outline: no square plate / empty corners when the garden is turned
  const landShape = new THREE.Shape();
  for (let i = 0; i <= 160; i++) {
    const th = i / 160 * TAU, wobble = islandWobble(th);
    const x = ISLAND.cx + Math.cos(th) * ISLAND.rx * wobble, z = ISLAND.cz + Math.sin(th) * ISLAND.rz * wobble;
    if (i === 0) landShape.moveTo(x, -z); else landShape.lineTo(x, -z);
  }
  landShape.closePath();
  // polar terrain mesh: inner garden stays perfectly level, the outer ring rolls up into low grassy berms
  const RINGS = 30, SEG = 160, gpos = [], guv = [], gidx = [];
  for (let r = 0; r <= RINGS; r++) {
    const q = r / RINGS;
    for (let s = 0; s < SEG; s++) {
      const th = s / SEG * TAU, w = islandWobble(th);
      const x = ISLAND.cx + Math.cos(th) * ISLAND.rx * w * q, z = ISLAND.cz + Math.sin(th) * ISLAND.rz * w * q;
      gpos.push(x, islandLift(q, th), z); guv.push(x * .034, z * .034);
    }
  }
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++) {
    const a = r * SEG + s, b = r * SEG + (s + 1) % SEG, c = (r + 1) * SEG + s, d = (r + 1) * SEG + (s + 1) % SEG;
    gidx.push(a, b, c, b, d, c);
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(guv, 2)); gg.setIndex(gidx); gg.computeVertexNormals();
  outerGround = new THREE.Mesh(gg, outerGroundMat); outerGround.receiveShadow = true; world.add(outerGround);
  const landSideGeo = new THREE.ExtrudeGeometry(landShape, { depth: .34, bevelEnabled: false, curveSegments: 32 }); landSideGeo.rotateX(-Math.PI / 2);
  const landSide = new THREE.Mesh(landSideGeo, std('#566b58', { roughness: .98 })); landSide.position.y = -.342; landSide.receiveShadow = true; world.add(landSide);

  // 1 — the rear great hall: a bigger, farther sibling of the library, behind the moon-gate wall
  const cloneHall = (source, scale, x, z, ry = 0, name = '', plaque = '') => {
    const c = source.clone(true);
    const lights = []; c.traverse(o => { if (o.isLight) lights.push(o); });
    lights.forEach(l => l.parent && l.parent.remove(l));
    c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material === roofSnowMat) roofSnowMeshes.push(o); } });
    if (plaque) c.traverse(o => { if (o.name === 'study-sign') { o.material = new THREE.MeshBasicMaterial({ map: makeStudySignTexture(plaque) }); } });
    c.scale.setScalar(scale); c.position.set(x, 0, z); c.rotation.y = ry; c.name = name; world.add(c); return c;
  };
  rearHall = cloneHall(studyGroup, 1.42, -4.8, -10.4, .035, 'rear-hall', '听 雨 堂');
  rearHall.scale.set(2.05, 1.34, 1.78);
  westWing = cloneHall(studyGroup, 1.05, -9.6, -5.25, .62, 'west-wing', '观 澜 轩');
  westWing.scale.set(1.32, 1.01, 1.32);

  // no enclosing walls: open views to trees, mist and ridgelines instead
  // layered far ridges — ink-wash mountains, not a diorama wall
  const makeRidge = (zPos, baseH, amp, color, op, freq, seed) => {
    const shape = new THREE.Shape(); shape.moveTo(-42, 0);
    for (let i = 0; i <= 110; i++) {
      const x = -42 + i * (84 / 110);
      const h = baseH + amp * (.52 + .3 * Math.sin(i * freq + seed) + .2 * Math.sin(i * freq * 2.37 + seed * 3.1) + .12 * Math.sin(i * freq * 5.1 + seed));
      shape.lineTo(x, Math.max(.3, h));
    }
    shape.lineTo(42, 0); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 60);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, toneMapped: false, fog: true });
    const m = new THREE.Mesh(geo, mat); m.position.set(0, 0, zPos); m.renderOrder = -4; world.add(m); ridgeMats.push(mat);
  };
  makeRidge(-19, 3.2, 5.2, '#688986', .82, .17, .4);
  makeRidge(-25, 4.8, 7.5, '#86a19b', .66, .12, 2.3);
  makeRidge(-33, 6.4, 10.5, '#aac1ba', .5, .085, 5.1);

  // pine silhouettes growing at the outer walls
  const pineMat = std('#3d6256', { roughness: .95 });
  const pineMat2 = std('#4d7160', { roughness: .95 });
  const pineTrunkMat = std('#3c3d33', { roughness: .95 });
  const pines = [[-4.0, -13.45, 4.4], [-7.5, -13.25, 5.2], [1.3, -11.1, 4.6], [5.1, -10.7, 5.0], [-12.5, -9.6, 4.1], [8.4, -8.6, 4.8], [-11.6, -1.4, 3.7], [8.8, -2.3, 3.5],
    [12.8, 1.4, 4.6], [12.6, -5.4, 5.0], [10.6, -9.0, 4.5], [-13.4, 5.2, 4.4], [-13.0, 1.0, 4.2], [-5.5, -13.3, 4.2], [.6, -13.0, 4.5], [-13.6, -5.9, 4.0], [12.9, 4.8, 4.2]];
  for (const [x, z, h] of pines) {
    const t = new THREE.Group(); t.position.set(x, landLiftAt(x, z), z); world.add(t);
    cylinder(t, .075, .19, h * .72, pineTrunkMat, 0, h * .36, 0, { seg: 7 });
    // five uneven bough tiers instead of three regular cones
    for (let k = 0; k < 5; k++) {
      const r = h * (.25 - k * .037) * rr(.88, 1.15), ch = h * (.29 - k * .012);
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 9), k % 2 ? pineMat2 : pineMat);
      c.position.set(rr(-.14, .14) * h * .2, h * (.31 + k * .132) + rr(-.08, .08), rr(-.14, .14) * h * .2);
      c.scale.z = rr(.86, 1.1); c.rotation.y = rnd() * TAU; c.rotation.z = rr(-.045, .045); c.castShadow = true; t.add(c);
    }
  }
}
buildGrandEstate();

/* ====================== 有人住的园子：石坪、小路、曲桥、小船 ====================== */
function makeGardenPavingTexture() {
  const tex = makeTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7e897e'; ctx.fillRect(0, 0, w, h);
    const rows = 6, cols = 4;
    for (let r = 0; r < rows; r++) {
      const rh = h / rows, cw = w / cols, off = (r % 2) * cw * .46;
      for (let c = -1; c < cols + 1; c++) {
        const x = c * cw + off + rr(3, 7), y = r * rh + rr(3, 7);
        const pw = cw - rr(6, 11), ph = rh - rr(6, 11);
        ctx.fillStyle = pick(['#aeb2a2', '#a3aa9c', '#b7b9a7', '#9da697', '#b1b29f', '#a9ad9f', '#b9baa9']);
        ctx.beginPath(); ctx.roundRect(x, y, pw, ph, rr(5, 11)); ctx.fill();
        ctx.strokeStyle = 'rgba(58,73,64,.26)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(246,243,220,.12)'; ctx.fillRect(x + 4, y + 4, pw - 8, 3);
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = 'rgba(66,81,70,.12)'; ctx.lineWidth = 1;
          const sx = x + rr(5, pw - 5), sy = y + rr(5, ph - 5);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + rr(-12, 12), sy + rr(4, 16)); ctx.stroke();
        }
      }
    }
    for (let i = 0; i < 420; i++) {
      ctx.globalAlpha = rr(.04, .14); ctx.fillStyle = pick(['#4f6755', '#62785c', '#d2ceb6', '#9a9e89']);
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, rr(.7, 3.6), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 1); return tex;
}

let gardenBoat = null, gardenBoatBaseY = 0, gardenBoatBaseRot = 0;
function buildGardenLife() {
  const pavingTex = makeGardenPavingTexture();
  const pavingMat = new THREE.MeshStandardMaterial({ map: pavingTex, roughness: .92, color: '#e1e3d5' });
  const pavingMat2 = new THREE.MeshStandardMaterial({ map: pavingTex, roughness: .92, color: '#e1e3d5', side: THREE.DoubleSide });

  // 1 — paved courts in front of the halls: houses look inhabited, not dropped on a lawn
  const addTerrace = (x, z, w, d, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .06, d), pavingMat);
    m.position.set(x, .05, z); m.rotation.y = ry; m.receiveShadow = true; world.add(m);
    // a low stone lip that catches light
    const lipMat = std('#899489', { roughness: .93 });
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w + .08, .035, d + .08), lipMat); lip.position.set(x, .035, z); lip.rotation.y = ry; lip.receiveShadow = true; world.add(lip);
  };
  addTerrace(2.5, -2.42, 4.72, 2.92);
  addTerrace(-4.8, -9.08, 7.9, 3.85);
  addTerrace(-9.55, -5.06, 4.7, 3.05, .62);

  // 2 — winding stone-slab walks: entrance to shore, a ring round the pond, and paths to every hall
  const pathDefs = [
    { w: .84, pts: [[7.75, 7.15], [6.9, 6.3], [5.45, 5.15], [4.72, 4.12]] },
    { w: .76, pts: [[4.42, 3.68], [4.72, 4.12], [3.0, 4.92], [1.15, 5.35], [-1.3, 5.05], [-3.7, 4.65], [-5.55, 3.82], [-6.25, 2.3], [-6.35, .85]] },
    { w: .66, pts: [[4.72, 4.12], [5.6, 3.1], [5.82, 1.55], [5.65, .1], [5.05, -1.0], [4.0, -1.45], [3.15, -1.6]] },
    { w: .64, pts: [[3.15, -1.6], [1.85, -1.85], [.2, -2.35], [-1.4, -3.3], [-2.25, -3.85], [-2.95, -4.2], [-3.3, -5.05], [-4.1, -6.4], [-4.65, -7.8], [-4.8, -8.6]] },
    { w: .58, pts: [[-6.35, .85], [-6.3, -.5], [-6.7, -2.0], [-7.5, -3.2], [-8.85, -4.12]] },
  ];
  const slabGeo = new THREE.CylinderGeometry(.62, .64, .045, 7);
  const slabMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .92 });
  const slabColors = ['#b8b9a8', '#a9b0a1', '#c0bfac', '#9fa99c', '#b3b4a4', '#adb3a8', '#c4c2b0'];
  const slabItems = [];
  for (const p of pathDefs) {
    const curve = new THREE.CatmullRomCurve3(p.pts.map(q => V3(q[0], 0, q[1])), false, 'centripetal', .5);
    const length = curve.getLength(), n = Math.max(3, Math.round(length / .44));
    for (let i = 0; i <= n; i++) {
      const t = i / n, pt = curve.getPointAt(t), tan = curve.getTangentAt(t);
      slabItems.push({ x: pt.x + rr(-.045, .045), z: pt.z + rr(-.045, .045), rot: Math.atan2(tan.x, tan.z) + rr(-.16, .16),
        sx: p.w * rr(.52, .64), sz: rr(.29, .39), c: pick(slabColors) });
    }
  }
  const slabs = new THREE.InstancedMesh(slabGeo, slabMat, slabItems.length);
  slabs.receiveShadow = true; slabs.castShadow = false; slabs.frustumCulled = false;
  const sd = new THREE.Object3D(), sc = new THREE.Color();
  slabItems.forEach((s, i) => { sd.position.set(s.x, .04, s.z); sd.rotation.y = s.rot; sd.scale.set(s.sx, 1, s.sz); sd.updateMatrix(); slabs.setMatrixAt(i, sd.matrix); slabs.setColorAt(i, sc.set(s.c)); });
  world.add(slabs);

  // 3 — the moon bridge replaces loose stepping stones: a real walk you can read from afar
  const bridgePts = STEPPING.map(([x, z], i) => V3(x, WATER_Y + .085 + .035 * Math.sin(i / (STEPPING.length - 1) * Math.PI), z));
  const bridgeCurve = new THREE.CatmullRomCurve3(bridgePts, false, 'centripetal', .5);
  const BN = 120, BW = .96, bp = [], buv = [], bi = [];
  for (let i = 0; i <= BN; i++) {
    const t = i / BN, p = bridgeCurve.getPointAt(t), tan = bridgeCurve.getTangentAt(t);
    let nx = -tan.z, nz = tan.x; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    for (let s = 0; s < 2; s++) { const sign = s ? 1 : -1; bp.push(p.x + nx * BW * .5 * sign + rr(-.012, .012), p.y, p.z + nz * BW * .5 * sign + rr(-.012, .012)); buv.push(t * 17.0, s); }
    if (i < BN) { const a = i * 2; bi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const bridgeGeo = new THREE.BufferGeometry();
  bridgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bridgeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(buv, 2));
  bridgeGeo.setIndex(bi); bridgeGeo.computeVertexNormals();
  const bridgeMesh = new THREE.Mesh(bridgeGeo, pavingMat2); bridgeMesh.receiveShadow = true; bridgeMesh.castShadow = true; world.add(bridgeMesh);
  // under-deck stone edge so the bridge never looks like a sheet of paper
  const railMat = new THREE.MeshStandardMaterial({ color: '#a9b1a5', roughness: .88 });
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 9; i++) {
      const t = i / 9, p = bridgeCurve.getPointAt(t), tan = bridgeCurve.getTangentAt(t);
      let nx = -tan.z, nz = tan.x; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.036, .048, .45, 7), railMat);
      post.position.set(p.x + nx * BW * .42 * sign, p.y + .2, p.z + nz * BW * .42 * sign); post.castShadow = true; world.add(post);
    }
    const rpts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, p = bridgeCurve.getPointAt(t), tan = bridgeCurve.getTangentAt(t);
      let nx = -tan.z, nz = tan.x; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      rpts.push(V3(p.x + nx * BW * .42 * sign, p.y + .43, p.z + nz * BW * .42 * sign));
    }
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rpts, false, 'centripetal'), 86, .024, 6, false);
    const rail = new THREE.Mesh(railGeo, railMat); rail.castShadow = true; world.add(rail);
  }

  // 4 — a moored black-awning boat, the clearest sign that someone lives here
  const boat = new THREE.Group(); world.add(boat);
  const woodMat = std('#4f3427', { roughness: .82 }), woodLight = std('#816348', { roughness: .84 });
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 12), woodMat); hull.scale.set(.95, .17, .31); hull.position.y = .10; hull.castShadow = true; boat.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, .035, .38), woodLight); deck.position.y = .185; boat.add(deck);
  const awningMat = new THREE.MeshStandardMaterial({ color: '#3d4c49', roughness: .9, side: THREE.DoubleSide });
  const awning = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .95, 16, 1, true, 0, Math.PI), awningMat);
  awning.rotation.z = Math.PI / 2; awning.rotation.x = Math.PI; awning.position.set(-.08, .42, 0); boat.add(awning);
  for (const xx of [-.52, .36]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(.325, .018, 6, 20, Math.PI), std('#80745d', { roughness: .8 })); rib.rotation.y = Math.PI / 2; rib.position.set(xx, .42, 0); boat.add(rib); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.012, .022, 1.45, 6), woodLight); pole.rotation.z = .9; pole.position.set(.54, .3, .12); boat.add(pole);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), std('#d77c49', { roughness: .75, emissive: '#b8532d', emissiveIntensity: .45 })); lantern.scale.y = .8; lantern.position.set(-.52, .62, .16); boat.add(lantern);
  boat.position.set(2.28, WATER_Y + .025, 3.98); boat.rotation.y = -.55; gardenBoat = boat; gardenBoatBaseY = boat.position.y; gardenBoatBaseRot = boat.rotation.y;
  gardenBoatBaseY = boat.position.y;

  // 5 — reeds at the shallows: irregular, dense, seasonal green
  const reedGeo = new THREE.ConeGeometry(.026, 1, 4);
  const reedMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 });
  const reeds = [];
  for (let i = 0; i < 46; i++) {
    const th = rnd() * TAU; const f = rr(1.015, 1.12); const [x, z] = pondPoint(th, f);
    if (x > 4.1 && z > 3.0 && z < 4.5) continue; // keep the bridge foot clear
    const n = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) reeds.push({ x: x + rr(-.16, .16), z: z + rr(-.16, .16), h: rr(.35, .95), rot: rnd() * TAU, tilt: rr(-.26, .26), c: pick(['#5f7d5c', '#789369', '#85976d', '#4f7257', '#91a478']) });
  }
  const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reeds.length); reedMesh.frustumCulled = false;
  const rd = new THREE.Object3D(); const rc = new THREE.Color();
  reeds.forEach((r, i) => { rd.position.set(r.x, r.h * .5, r.z); rd.rotation.set(r.tilt, r.rot, r.tilt * .6); rd.scale.set(1, r.h, 1); rd.updateMatrix(); reedMesh.setMatrixAt(i, rd.matrix); reedMesh.setColorAt(i, rc.set(r.c)); });
  world.add(reedMesh);

  // 6 — small stone lanterns along the walks
  const stone = std('#92998d', { roughness: .94 });
  const lampGlow = new THREE.MeshStandardMaterial({ color: '#f1d29d', emissive: '#ffb75a', emissiveIntensity: .65, roughness: .55 });
  const lamps = [[5.28, 4.64, .65], [.42, 5.62, -.35], [-4.72, 4.72, .45], [-6.78, 1.7, -.5], [-3.15, -2.58, .3]];
  for (const [x, z, ry] of lamps) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    box(g, .34, .12, .34, stone, 0, .06, 0);
    cylinder(g, .055, .07, .48, stone, 0, .36, 0, { seg: 6 });
    box(g, .27, .22, .27, lampGlow, 0, .71, 0);
    box(g, .34, .045, .34, stone, 0, .82, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(.28, .18, 4), stone); roof.rotation.y = Math.PI / 4; roof.position.y = .94; g.add(roof);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), stone); knob.position.y = 1.06; g.add(knob);
  }
}
const _seedBeforeGardenLife = _seed;
buildGardenLife();
_seed = _seedBeforeGardenLife;

/* ====================== 一屋一景：旧字典、古琴、书案、棋盘 ====================== */
let dictHotspot = null;
function makeOldDictionaryTexture() {
  return makeTexture(512, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#3d4b3f'); g.addColorStop(.55, '#2c3a31'); g.addColorStop(1, '#1e2b25');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = rnd() > .5 ? 'rgba(235,220,175,.045)' : 'rgba(5,13,10,.08)';
      ctx.fillRect(rnd() * w, rnd() * h, rr(.6, 2.8), rr(.5, 2));
    }
    ctx.strokeStyle = 'rgba(211,183,118,.62)'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.lineWidth = 1.3; ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.strokeStyle = 'rgba(211,183,118,.45)'; ctx.lineWidth = 3;
    for (const [x, y] of [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]]) {
      ctx.beginPath(); ctx.moveTo(x, y + (y < h / 2 ? 28 : -28)); ctx.lineTo(x, y); ctx.lineTo(x + (x < w / 2 ? 28 : -28), y); ctx.stroke();
    }
    ctx.fillStyle = '#d8c08b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 128px "STKaiti","KaiTi","Songti SC",serif';
    ctx.fillText('字　典', w / 2, h / 2 - 22);
    ctx.fillStyle = 'rgba(217,194,143,.72)'; ctx.font = '23px "STKaiti","KaiTi",serif';
    ctx.fillText('旧 藏 · 手 边 常 用', w / 2, h / 2 + 94);
    ctx.fillStyle = 'rgba(156,76,61,.88)'; ctx.fillRect(w - 85, h - 134, 33, 42);
    ctx.fillStyle = '#e6d3ad'; ctx.font = '20px "STKaiti","KaiTi",serif'; ctx.fillText('怜', w - 68, h - 120); ctx.fillText('雨', w - 68, h - 100);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(210,192,151,.11)'; ctx.fillRect(rnd() * w, rnd() * h, rr(1, 7), rr(1, 3)); }
    const edge = ctx.createLinearGradient(0, 0, 24, 0); edge.addColorStop(0, 'rgba(7,15,11,.38)'); edge.addColorStop(1, 'rgba(7,15,11,0)'); ctx.fillStyle = edge; ctx.fillRect(0, 0, 24, h);
  });
}
function makeMemoryPhotoTexture() {
  return makeTexture(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d5bd90'); g.addColorStop(1, '#8e6f4d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const v = ctx.createRadialGradient(w / 2, h / 2, 25, w / 2, h / 2, w * .7); v.addColorStop(0, 'rgba(255,241,205,.28)'); v.addColorStop(1, 'rgba(41,24,12,.4)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(56,41,29,.74)';
    ctx.beginPath(); ctx.ellipse(w * .5, h * .93, w * .33, h * .27, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * .49, h * .52, w * .155, h * .17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(34,27,22,.82)'; ctx.beginPath(); ctx.ellipse(w * .49, h * .40, w * .19, h * .07, 0, Math.PI, TAU); ctx.fill();
    ctx.fillRect(w * .30, h * .38, w * .38, h * .03);
    ctx.fillStyle = 'rgba(246,222,179,.42)'; ctx.beginPath(); ctx.ellipse(w * .74, h * .66, w * .10, h * .16, .15, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(39,27,19,.82)'; ctx.beginPath(); ctx.ellipse(w * .76, h * .56, w * .065, h * .07, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(34,27,22,.7)'; ctx.beginPath(); ctx.ellipse(w * .76, h * .51, w * .075, h * .03, 0, Math.PI, TAU); ctx.fill();
    for (let i = 0; i < 160; i++) { ctx.fillStyle = rnd() > .5 ? 'rgba(255,236,193,.10)' : 'rgba(54,33,15,.12)'; ctx.fillRect(rnd() * w, rnd() * h, rr(.7, 3), rr(.7, 4)); }
    ctx.strokeStyle = 'rgba(52,33,18,.45)'; ctx.lineWidth = 5; ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}
function makeGoBoardTexture() {
  return makeTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b99e6e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(46,33,20,.72)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) { const p = 18 + i * (w - 36) / 8; ctx.beginPath(); ctx.moveTo(p, 18); ctx.lineTo(p, h - 18); ctx.stroke(); ctx.beginPath(); ctx.moveTo(18, p); ctx.lineTo(w - 18, p); ctx.stroke(); }
    for (const [a, b] of [[2, 2], [2, 6], [6, 2], [6, 6], [4, 4]]) { ctx.fillStyle = 'rgba(37,27,18,.8)'; ctx.beginPath(); ctx.arc(18 + a * (w - 36) / 8, 18 + b * (w - 36) / 8, 3, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 120; i++) { ctx.fillStyle = 'rgba(68,47,23,.09)'; ctx.fillRect(rnd() * w, rnd() * h, rr(2, 16), 1); }
  });
}
function makeInkWashTexture() {
  return makeTexture(384, 600, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#d5c7a2'); bg.addColorStop(.55, '#cbb98f'); bg.addColorStop(1, '#b7a37a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i++) { ctx.fillStyle = rnd() > .5 ? 'rgba(255,246,212,.07)' : 'rgba(75,55,31,.08)'; ctx.fillRect(rnd() * w, rnd() * h, rr(1, 8), rr(.6, 3)); }
    // layered ink-wash peaks
    const peaks = [[0, .72, 80], [.24, .49, 105], [.48, .62, 78], [.7, .43, 120], [.92, .65, 74]];
    for (let layer = 2; layer >= 0; layer--) {
      ctx.fillStyle = layer === 2 ? 'rgba(58,73,71,.22)' : layer === 1 ? 'rgba(48,65,64,.36)' : 'rgba(35,51,52,.66)';
      ctx.beginPath(); ctx.moveTo(0, h * (.72 + layer * .07));
      for (const [px, py0, ph] of peaks) {
        const bx = px * w, by = h * (py0 + layer * .06);
        ctx.quadraticCurveTo(bx - 30, by - ph * .3, bx, by - ph);
        ctx.quadraticCurveTo(bx + 32, by - ph * .36, bx + 54, h * (py0 + layer * .07 + .12));
      }
      ctx.lineTo(w, h * .84); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(223,205,160,.77)'; ctx.fillRect(0, h * .72, w, h * .12);
    ctx.strokeStyle = 'rgba(38,51,48,.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * .73, h * .73); ctx.quadraticCurveTo(w * .68, h * .59, w * .73, h * .47); ctx.quadraticCurveTo(w * .79, h * .6, w * .77, h * .73); ctx.stroke();
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(w * .73, h * (.51 + i * .025)); ctx.quadraticCurveTo(w * .64, h * (.54 + i * .025), w * (.53 - (i % 3) * .04), h * (.56 + i * .025)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(152,71,55,.84)'; ctx.fillRect(w - 64, h - 88, 28, 34); ctx.fillStyle = '#ead8b6'; ctx.font = '17px "STKaiti","KaiTi",serif'; ctx.textAlign = 'center'; ctx.fillText('观', w - 50, h - 72); ctx.fillText('澜', w - 50, h - 55);
    for (let i = 0; i < 80; i++) { ctx.fillStyle = 'rgba(255,242,207,.08)'; ctx.fillRect(rnd() * w, rnd() * h, rr(1, 12), rr(1, 2)); }
  });
}
function buildUniqueInteriors() {
  // 藏书阁：还让书案更像在用——案角添一摞线装书
  if (studyGroup) {
    const pile = new THREE.Group(); pile.position.set(-.47, .834, .43); pile.rotation.y = -.08; studyGroup.add(pile);
    const covers = ['#33443f', '#594b3c', '#263f3a'];
    for (let i = 0; i < 3; i++) {
      box(pile, .34 - i * .025, .042, .24 - i * .02, std(covers[i], { roughness: .84 }), i * .01, .021 + i * .043, i * .008, { ry: i * .05 - .04 });
      box(pile, .30 - i * .025, .022, .22 - i * .02, std('#d9cba9', { roughness: .95 }), i * .01, .021 + i * .043, i * .008 - .005, { ry: i * .05 - .04 });
    }
    // short celadon brush rest with two brushes
    box(studyGroup, .18, .035, .06, std('#8fa69a', { roughness: .4 }), .34, .838, .47);
    cylinder(studyGroup, .008, .012, .37, std('#523627', { roughness: .82 }), .32, .882, .48, { rz: 1.38, seg: 6 });
    cylinder(studyGroup, .006, .009, .3, std('#4d3528', { roughness: .82 }), .36, .875, .43, { rz: 1.5, seg: 6 });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.017, .075, 7), std('#322820', { roughness: .9 })); tip.position.set(.50, .866, .48); tip.rotation.z = -1.78; studyGroup.add(tip);
  }

  // 观澜轩：不摆书案，改成一间临水小琴房
  if (westWing) {
    for (const nm of ['study-books', 'study-shelf', 'study-scroll', 'study-desk']) westWing.traverse(o => { if (o.name === nm) o.visible = false; });
    const lac = new THREE.MeshStandardMaterial({ color: '#1d1815', roughness: .36, metalness: .04 });
    const wd = std('#34271f', { roughness: .82 });
    const ink = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.12), new THREE.MeshBasicMaterial({ map: makeInkWashTexture() })); ink.position.set(.03, 1.48, -.925); westWing.add(ink);
    for (const yy of [.925, 2.045]) cylinder(westWing, .025, .025, .76, wd, .03, yy, -.91, { rz: Math.PI / 2, seg: 7 });
    box(westWing, 1.64, .07, .46, wd, .03, .68, -.22);
    for (const x of [-.69, .71]) for (const z of [-.40, -.05]) box(westWing, .07, .36, .08, wd, x, .5, z);
    const qin = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10), lac); qin.scale.set(.74, .05, .152); qin.position.set(.03, .745, -.22); westWing.add(qin);
    box(westWing, .98, .036, .15, lac, .03, .746, -.22);
    const stringMat = std('#dbcda7', { roughness: .55, metalness: .12 });
    for (let i = -3; i <= 3; i++) box(westWing, .94, .006, .006, stringMat, .03, .802, -.22 + i * .018);
    for (let i = 0; i < 13; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .006, 7), stringMat); d.position.set(-.43 + i * .075, .806, -.22 + (i % 2 ? .052 : -.052)); westWing.add(d); }
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(.085, .07, .085, 12), std('#97815d', { roughness: .5, metalness: .2 })); burner.position.set(-.58, .755, -.43); westWing.add(burner);
    for (let i = 0; i < 2; i++) cylinder(westWing, .008, .008, .16, std('#665b4b', { roughness: .8 }), -.61 + i * .065, .84, -.44, { rz: rr(-.2, .2), seg: 5 });
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(.33, 16, 8), std('#6f5a49', { roughness: .85 })); cushion.scale.set(1, .16, .8); cushion.position.set(.15, .365, .4); westWing.add(cushion);
    // a little hanging bell by the window
    const bell = new THREE.Group(); bell.position.set(1.32, 2.27, .53); westWing.add(bell);
    cylinder(bell, .008, .008, .26, stringMat, 0, -.14, 0, { seg: 5 });
    cylinder(bell, .055, .075, .115, std('#9d895e', { roughness: .43, metalness: .25 }), 0, -.31, 0, { seg: 14 });
    const clap = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), stringMat); clap.position.y = -.4; bell.add(clap);
  }

  // 听雨堂：书案上的旧字典与木相框
  if (rearHall) {
    const dg = new THREE.Group(); dg.position.set(-.30, .844, .41); dg.rotation.y = .16; rearHall.add(dg);
    box(dg, .34, .045, .24, std('#d7c397', { roughness: .96 }), 0, .022, 0);
    box(dg, .373, .02, .27, std('#2e3d33', { roughness: .8 }), 0, .055, 0);
    const coverTop = new THREE.Mesh(new THREE.PlaneGeometry(.36, .257), new THREE.MeshBasicMaterial({ map: makeOldDictionaryTexture() }));
    coverTop.rotation.x = -Math.PI / 2; coverTop.position.y = .067; dg.add(coverTop);
    box(dg, .02, .007, .295, std('#9f5d4d', { roughness: .8 }), .07, .072, .012);
    const photo = new THREE.Group(); photo.position.set(.37, .844, .32); photo.rotation.y = -.22; photo.rotation.x = -.08; rearHall.add(photo);
    box(photo, .205, .255, .022, std('#4d3628', { roughness: .82 }), 0, .128, 0);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(.168, .213), new THREE.MeshBasicMaterial({ map: makeMemoryPhotoTexture() })); pic.position.set(0, .128, .012); photo.add(pic);
    box(photo, .24, .02, .06, std('#4d3628', { roughness: .82 }), 0, .01, .016);
    box(rearHall, .05, .01, .05, std('#b18a5a', { roughness: .55, metalness: .2 }), .37, .864, .5, { ry: .2 });
    const cup = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), std('#e2e1d2', { roughness: .33 })); cup.scale.y = .8; cup.position.set(.37, .898, .5); rearHall.add(cup);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(.62, .32, .5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    hit.position.set(-.2, .98, .41); hit.name = 'dict-hit'; rearHall.add(hit); dictHotspot = hit;
    // tiny rain bells under the eave
    const rbell = new THREE.Group(); rbell.position.set(1.02, 2.32, .66); rearHall.add(rbell);
    cylinder(rbell, .012, .012, .36, std('#c2aa78', { roughness: .6 }), 0, -.18, 0, { seg: 5 });
    for (let i = 0; i < 3; i++) cylinder(rbell, .015, .024, .26 + i * .05, std('#b9a070', { roughness: .45, metalness: .18 }), (i - 1) * .05, -.46 - i * .02, .015 * i, { seg: 7 });
  }

  // 六角亭：棋盘、棋罐与檐下风铃，和室内不再是一个味道
  if (pavilionGroup) {
    const gt = new THREE.Group(); gt.position.set(.62, 0, .28); pavilionGroup.add(gt);
    cylinder(gt, .23, .23, .05, MAT.woodDark, 0, .58, 0, { seg: 24 });
    cylinder(gt, .055, .075, .26, MAT.woodDark, 0, .44, 0, { seg: 8 });
    cylinder(gt, .17, .19, .035, MAT.woodDark, 0, .32, 0, { seg: 16 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(.3, .026, .3), [std('#8a7551', { roughness: .88 }), std('#8a7551', { roughness: .88 }), new THREE.MeshStandardMaterial({ map: makeGoBoardTexture(), roughness: .82 }), std('#8a7551', { roughness: .88 }), std('#8a7551', { roughness: .88 }), std('#8a7551', { roughness: .88 })]);
    board.position.y = .623; gt.add(board);
    const black = std('#252725', { roughness: .32 }); const white = std('#e6e0cd', { roughness: .32 });
    const stones = [[-2, -1, 0], [-1, -2, 1], [0, 0, 0], [2, -1, 1], [1, 2, 0], [-2, 1, 1], [2, 2, 0], [0, -2, 1], [-1, 1, 0], [1, -1, 1], [2, 0, 0]];
    for (const [a, b, w] of stones) { const s = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), w ? white : black); s.scale.y = .52; s.position.set(a * .032, .646, b * .032); gt.add(s); }
    cylinder(gt, .052, .062, .085, std('#8b7655', { roughness: .6 }), .23, .637, .13, { seg: 12 });
    cylinder(gt, .052, .062, .085, std('#8b7655', { roughness: .6 }), .23, .637, -.07, { seg: 12 });
    const chime = new THREE.Group(); chime.position.set(.88, 2.33, .46); pavilionGroup.add(chime);
    cylinder(chime, .012, .012, .32, std('#b89f6e', { roughness: .7 }), 0, -.16, 0, { seg: 5 });
    for (let i = 0; i < 4; i++) {
      cylinder(chime, .006, .006, .15 + i * .025, std('#baa477', { roughness: .55, metalness: .14 }), (i - 1.5) * .055, -.42 - i * .012, 0, { seg: 4 });
      cylinder(chime, .016, .026, .16 + i * .04, std('#b9a170', { roughness: .42, metalness: .2 }), (i - 1.5) * .055, -.53 - i * .03, 0, { seg: 7 });
    }
  }
  // the two cloned halls lose their copied point-light children; give each its own warm room light
  if (rearHall) {
    rearHall.updateMatrixWorld(true); rearHallLight = new THREE.PointLight(0xffb468, 2, 8, 2);
    rearHall.localToWorld(rearHallLight.position.set(-.12, 1.62, .22)); world.add(rearHallLight);
  }
  if (westWing) {
    westWing.updateMatrixWorld(true); westWingLight = new THREE.PointLight(0xffc07a, 2, 7, 2);
    westWing.localToWorld(westWingLight.position.set(-.12, 1.62, .22)); world.add(westWingLight);
  }
}
const _seedBeforeInteriors = _seed;
buildUniqueInteriors();
_seed = _seedBeforeInteriors;

/* ====================== 花木成林：海棠、乔木、灌木与花丛 ====================== */
const TREE_DEFS = [
  { x: 5.2, z: -2.15, h: 3.25, r: 1.48, blossom: true },
  { x: 8.7, z: 1.9, h: 3.7, r: 1.8, blossom: false },
  { x: 7.6, z: -5.25, h: 3.8, r: 1.85, blossom: false },
  { x: 9.1, z: 7.0, h: 3.4, r: 1.65, blossom: true },
  { x: -8.35, z: -1.95, h: 3.45, r: 1.65, blossom: false },
  { x: -10.8, z: -8.3, h: 3.55, r: 1.7, blossom: false },
  { x: .7, z: -6.65, h: 3.3, r: 1.55, blossom: true },
  { x: -11.2, z: -10.65, h: 3.4, r: 1.55, blossom: false },
  { x: -11.0, z: 2.9, h: 3.2, r: 1.55, blossom: true },
  { x: -4.45, z: 7.7, h: 3.3, r: 1.65, blossom: false },
  { x: 10.6, z: 4.55, h: 3.3, r: 1.65, blossom: false },
  { x: -1.2, z: 8.15, h: 2.85, r: 1.32, blossom: true },
  { x: 4.1, z: -6.25, h: 2.85, r: 1.32, blossom: false },
  { x: 11.2, z: -2.35, h: 3.2, r: 1.6, blossom: false },
  { x: -12.0, z: 5.5, h: 3.0, r: 1.5, blossom: true },
];
let gardenTreeLeaves = null, gardenTreeBlossoms = null, gardenTreeBases = null, gardenTreeCanopy = null, gardenTreeCanopyBases = null;
let gardenShrubMesh = null, gardenFlowerMesh = null;
const BLOSSOM_SHELL_COLORS = ['#f39ab5', '#ec86a8', '#fbd0dc', '#e8769d', '#f6b7cb', '#f29bb7', '#f9dfe6'];
function buildTreeGrove() {
  const bark = std('#4b3a30', { roughness: .96 });
  const treeLeafShape = new THREE.Shape();
  treeLeafShape.moveTo(0, 0); treeLeafShape.bezierCurveTo(.11, .055, .135, .18, .035, .32);
  treeLeafShape.bezierCurveTo(-.135, .18, -.11, .055, 0, 0);
  const TREE_LEAF_GEO = new THREE.ShapeGeometry(treeLeafShape, 7);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .88, side: THREE.DoubleSide });
  const blossomMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .82, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const leafItems = [], blossomItems = [], canopyItems = [];
  const addBranch = (parent, a, b, r1, r2) => {
    const d = b.clone().sub(a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 6), bark);
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m.castShadow = true; parent.add(m);
  };
  for (const T of TREE_DEFS) {
    const groundY = landLiftAt(T.x, T.z);
    const g = new THREE.Group(); g.position.set(T.x, groundY, T.z); world.add(g);
    const h = T.h, R = T.r;
    const upper = V3(rr(-.24, .24), h * .55, rr(-.18, .18));
    addBranch(g, V3(rr(-.1, .1), 0, rr(-.08, .08)), upper, .17, .085);
    const tips = [];
    const nb = 4 + Math.floor(rnd() * 2);
    for (let k = 0; k < nb; k++) {
      const a = k / nb * TAU + rr(-.38, .38), rr0 = R * rr(.66, .98);
      const tip = V3(Math.cos(a) * rr0, h * rr(.63, .82), Math.sin(a) * rr0);
      addBranch(g, upper, tip, .075, .025); tips.push(tip);
      const subTip = V3(tip.x + rr(-.35, .35) * R, tip.y + rr(-.1, .28), tip.z + rr(-.35, .35) * R);
      addBranch(g, tip, subTip, .036, .014); tips.push(subTip);
    }
    const count = Math.round(96 * R * R);
    for (let j = 0; j < count; j++) {
      const tip = tips[Math.floor(rnd() * tips.length)];
      const a = rnd() * TAU, rad = rr(.08, .52) * R;
      const item = {
        x: T.x + tip.x + Math.cos(a) * rad + rr(-.2, .2), y: groundY + Math.max(.7, tip.y + rr(-.42, .35) * R), z: T.z + tip.z + Math.sin(a) * rad + rr(-.2, .2),
        rx: rr(-1.25, 1.25), ry: rnd() * TAU, rz: rr(-1.25, 1.25), s: rr(.72, 1.25),
      };
      if (T.blossom && rnd() < .64) blossomItems.push(item); else leafItems.push(item);
    }
    // a fuller inner crown, so branches don't look like a bare wire rack
    for (let k = 0; k < 5; k++) {
      const tip = tips[Math.floor(rnd() * tips.length)]; const cs = R * rr(.25, .38);
      canopyItems.push({ x: T.x + tip.x * .66 + rr(-.1, .1), y: groundY + Math.max(.85, tip.y - R * .12 + rr(-.14, .1)), z: T.z + tip.z * .66 + rr(-.1, .1), sx: cs * rr(.68, .86), sy: cs * rr(.56, .72), sz: cs * rr(.68, .86), ry: rnd() * TAU });
    }
  }
  gardenTreeLeaves = new THREE.InstancedMesh(TREE_LEAF_GEO, leafMat, leafItems.length); gardenTreeLeaves.frustumCulled = false; gardenTreeLeaves.receiveShadow = true;
  gardenTreeBlossoms = new THREE.InstancedMesh(TREE_LEAF_GEO, blossomMat, blossomItems.length); gardenTreeBlossoms.frustumCulled = false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  leafItems.forEach((l, i) => { d.position.set(l.x, l.y, l.z); d.rotation.set(l.rx, l.ry, l.rz); d.scale.setScalar(l.s); d.updateMatrix(); gardenTreeLeaves.setMatrixAt(i, d.matrix); });
  blossomItems.forEach((l, i) => { d.position.set(l.x, l.y, l.z); d.rotation.set(l.rx, l.ry, l.rz); d.scale.setScalar(l.s); d.updateMatrix(); gardenTreeBlossoms.setMatrixAt(i, d.matrix); gardenTreeBlossoms.setColorAt(i, c.set(BLOSSOM_SHELL_COLORS[i % BLOSSOM_SHELL_COLORS.length])); });
  gardenTreeBases = Array.from(gardenTreeLeaves.instanceMatrix.array);
  gardenTreeLeaves.instanceMatrix.needsUpdate = true; gardenTreeBlossoms.instanceMatrix.needsUpdate = true; if (gardenTreeBlossoms.instanceColor) gardenTreeBlossoms.instanceColor.needsUpdate = true;
  world.add(gardenTreeLeaves, gardenTreeBlossoms);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95, flatShading: true });
  gardenTreeCanopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), canopyMat, canopyItems.length); gardenTreeCanopy.frustumCulled = false; gardenTreeCanopy.receiveShadow = true;
  canopyItems.forEach((it, i) => { d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry, 0); d.scale.set(it.sx, it.sy, it.sz); d.updateMatrix(); gardenTreeCanopy.setMatrixAt(i, d.matrix); });
  gardenTreeCanopyBases = Array.from(gardenTreeCanopy.instanceMatrix.array); gardenTreeCanopy.instanceMatrix.needsUpdate = true; world.add(gardenTreeCanopy);

  // low flowering beds, intentionally placed around the paved courts and walks
  const beds = [
    [4.95, -1.18], [.08, -1.1], [4.96, -4.02], [.07, -4.02], [-8.95, -7.2], [-.82, -7.22],
    [6.2, 4.72], [6.88, 4.86], [3.28, 6.05], [-2.1, 5.95], [-4.95, 5.45], [7.55, 2.75],
    [8.0, -.12], [6.42, -2.75], [-7.05, .25], [-8.2, 1.45], [-9.6, -2.2], [-6.0, 6.45],
    [1.6, 6.75], [-11.9, -3.0], [-7.1, -6.7], [1.7, -6.1], [9.9, -1.2], [5.9, 2.0],
  ];
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .82 });
  const shrubGeo = new THREE.IcosahedronGeometry(1, 1), flowerGeo = new THREE.IcosahedronGeometry(1, 0);
  const shrubItems = [], flowerItems = [];
  const greens = ['#50735d', '#60826a', '#6a8c73', '#436450', '#7a967d', '#587862'];
  const petals = ['#f3a2b6', '#f7c5d2', '#fff1da', '#f4d27a', '#d5a5e0', '#ed7c88', '#ffdf9a', '#ffffff'];
  for (const [bx, bz] of beds) {
    const nb = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < nb; k++) {
      const x = bx + rr(-.38, .38), z = bz + rr(-.38, .38), s = rr(.23, .45);
      shrubItems.push({ x, y: s * .65, z, sx: s, sy: s * .72, sz: s, ry: rnd() * TAU, c: pick(greens) });
      const nf = 2 + Math.floor(rnd() * 4);
      for (let j = 0; j < nf; j++) flowerItems.push({ x: x + rr(-s * .8, s * .8), y: s * (1.05 + rr(0, .35)), z: z + rr(-s * .8, s * .8), s: rr(.06, .115), c: pick(petals) });
    }
  }
  gardenShrubMesh = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubItems.length); gardenShrubMesh.frustumCulled = false; gardenShrubMesh.castShadow = true;
  gardenFlowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerItems.length); gardenFlowerMesh.frustumCulled = false;
  shrubItems.forEach((it, i) => { d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry, 0); d.scale.set(it.sx, it.sy, it.sz); d.updateMatrix(); gardenShrubMesh.setMatrixAt(i, d.matrix); gardenShrubMesh.setColorAt(i, c.set(it.c)); });
  flowerItems.forEach((it, i) => { d.position.set(it.x, it.y, it.z); d.rotation.set(rnd() * 2, rnd() * 2, rnd() * 2); d.scale.setScalar(it.s); d.updateMatrix(); gardenFlowerMesh.setMatrixAt(i, d.matrix); gardenFlowerMesh.setColorAt(i, c.set(it.c)); });
  gardenShrubMesh.instanceMatrix.needsUpdate = true; gardenFlowerMesh.instanceMatrix.needsUpdate = true;
  if (gardenShrubMesh.instanceColor) gardenShrubMesh.instanceColor.needsUpdate = true; if (gardenFlowerMesh.instanceColor) gardenFlowerMesh.instanceColor.needsUpdate = true;
  world.add(gardenShrubMesh, gardenFlowerMesh);
}
const _seedBeforeTreeGrove = _seed;
buildTreeGrove();
_seed = _seedBeforeTreeGrove;

/* =========================== RAIN / FIREFLIES ============================ */
const rain = { count: 1050, drops: [], pos: null, geo: null, mat: null };
function buildRain() {
  rain.pos = new Float32Array(rain.count * 6);
  for (let i = 0; i < rain.count; i++) {
    rain.drops.push({ x: rr(-7, 7), y: rr(-.2, 9.5), z: rr(-5.5, 5.5), len: rr(.22, .7), sp: rr(5.5, 10.8) });
  }
  rain.geo = new THREE.BufferGeometry();
  rain.geo.setAttribute('position', new THREE.BufferAttribute(rain.pos, 3).setUsage(THREE.DynamicDrawUsage));
  rain.mat = new THREE.LineBasicMaterial({ color: 0xdbe8e2, transparent: true, opacity: .22, depthWrite: false, toneMapped: false });
  const lines = new THREE.LineSegments(rain.geo, rain.mat); lines.frustumCulled = false; lines.renderOrder = 12; scene.add(lines);
  rain.mesh = lines;
}
buildRain();
function updateRain(dt, t) {
  if (!rain.mesh || !rain.mesh.visible) return;
  const a = rain.pos; const wind = -.42;
  for (let i = 0; i < rain.count; i++) {
    const d = rain.drops[i];
    d.y -= d.sp * dt; d.x += wind * dt;
    if (d.y < -.25) { d.y = rr(7.5, 10.2); d.x = rr(-6.8, 7.3); d.z = rr(-5.2, 5.3); }
    const k = i * 6;
    a[k] = d.x; a[k + 1] = d.y; a[k + 2] = d.z;
    a[k + 3] = d.x + wind * d.len * .1; a[k + 4] = d.y - d.len; a[k + 5] = d.z + .02 * d.len;
  }
  rain.geo.attributes.position.needsUpdate = true;
}

const fireflyCount = 30;
const fireflyPos = new Float32Array(fireflyCount * 3);
const fireflyBase = [];
for (let i = 0; i < fireflyCount; i++) {
  const a = rnd() * TAU, r = rr(.4, 3.0);
  fireflyBase.push({ x: -1.6 + Math.cos(a) * r, y: rr(.25, 1.7), z: .4 + Math.sin(a) * r * .72, ph: rnd() * TAU, sp: rr(.3, .9) });
  fireflyPos[i * 3] = fireflyBase[i].x; fireflyPos[i * 3 + 1] = fireflyBase[i].y; fireflyPos[i * 3 + 2] = fireflyBase[i].z;
}
const fireflyGeo = new THREE.BufferGeometry(); fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3).setUsage(THREE.DynamicDrawUsage));
const fireflyMat = new THREE.PointsMaterial({ map: TEX.glow, color: 0xffd084, size: .24, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
const fireflies = new THREE.Points(fireflyGeo, fireflyMat); fireflies.frustumCulled = false; fireflies.renderOrder = 5; scene.add(fireflies);
function updateFireflies(t) {
  if (fireflyMat.opacity <= .002) return;
  for (let i = 0; i < fireflyCount; i++) {
    const f = fireflyBase[i];
    fireflyPos[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * .34;
    fireflyPos[i * 3 + 1] = f.y + Math.sin(t * f.sp * .7 + f.ph * 1.7) * .22;
    fireflyPos[i * 3 + 2] = f.z + Math.cos(t * f.sp * .85 + f.ph) * .28;
  }
  fireflyGeo.attributes.position.needsUpdate = true;
}

/* soft bands of rain haze around the slab */
const mistTex = makeTexture(256, 128, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) {
    const x = rr(.12, .88) * w, y = rr(.32, .68) * h, r = rr(.18, .49) * w;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(236,242,232,.18)'); g.addColorStop(.55, 'rgba(236,242,232,.08)'); g.addColorStop(1, 'rgba(236,242,232,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
});
const mistMat = new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: .58, depthWrite: false, toneMapped: false });
const mistSprites = [];
// Large soft sprite sheets can show their rectangular falloff when the camera comes close,
// so the rain haze is handled by fog + palette instead. (Kept for a possible future planar fog pass.)

/* ============================ FOUR SEASONS =============================== */
function makeSnowCoverTexture() {
  return makeTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e5eeee'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * w, y = rnd() * h, r = rr(5, 34);
      ctx.fillStyle = rnd() > .35 ? `rgba(255,255,255,${rr(.04, .15)})` : `rgba(139,174,188,${rr(.03, .10)})`;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * rr(.35, .85), rnd() * Math.PI, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 170; i++) {
      ctx.strokeStyle = `rgba(147,181,192,${rr(.06, .19)})`; ctx.lineWidth = rr(.6, 1.6);
      const x = rnd() * w, y = rnd() * h, len = rr(8, 42);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * .5, y - 5, x + len, y + rr(-4, 5)); ctx.stroke();
    }
  }, { repeat: [.22, .22] });
}
const snowCoverMat = new THREE.MeshStandardMaterial({ map: makeSnowCoverTexture(), roughness: .97, transparent: true, opacity: 0, depthWrite: false });
snowCoverMat.map.wrapS = snowCoverMat.map.wrapT = THREE.ClampToEdgeWrapping;
snowCoverMat.map.repeat.set(.078, .086); snowCoverMat.map.offset.set(.5, .5); snowCoverMat.map.needsUpdate = true;
function buildSnowOverlay() {
  const shape = roundedRectShape(12.38, 11.18, .62);
  const hole = new THREE.Path();
  for (let i = 0; i <= 80; i++) {
    const th = i / 80 * TAU; const [x, z] = pondPoint(th, 1.018);
    const yy = -(z - GROUND_SHIFT_Z);
    if (i === 0) hole.moveTo(x, yy); else hole.lineTo(x, yy);
  }
  shape.holes.push(hole);
  const geo = new THREE.ShapeGeometry(shape, 56); geo.rotateX(-Math.PI / 2);
  snowOverlay = new THREE.Mesh(geo, snowCoverMat); snowOverlay.position.set(0, .023, GROUND_SHIFT_Z); snowOverlay.receiveShadow = true; snowOverlay.visible = false; snowOverlay.renderOrder = 1; world.add(snowOverlay);
}
buildSnowOverlay();

const snowExtras = new THREE.Group(); snowExtras.visible = false; world.add(snowExtras);
const snowCapMat = new THREE.MeshStandardMaterial({ color: '#eef5f5', roughness: .95 });
const snowCapGeo = new THREE.IcosahedronGeometry(1, 1);
for (const m of mountainRocks) {
  if (m.scale.y < .38) continue;
  const cap = new THREE.Mesh(snowCapGeo, snowCapMat);
  cap.position.set(m.position.x, m.position.y + m.scale.y * .78, m.position.z);
  cap.scale.set(m.scale.x * .82, Math.min(.13, m.scale.y * .2), m.scale.z * .78); cap.rotation.y = rr(0, TAU); cap.receiveShadow = true; snowExtras.add(cap);
}

// tiny soft flake texture used by snow & spring petals
const softFlakeTex = makeTexture(64, 64, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.28, 'rgba(255,255,255,.9)'); g.addColorStop(.65, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});

function makeFallingPoints(count, box) {
  const arr = new Float32Array(count * 3); const drops = [];
  for (let i = 0; i < count; i++) {
    drops.push({ x: rr(box.x[0], box.x[1]), y: rr(box.y[0], box.y[1]), z: rr(box.z[0], box.z[1]), sp: rr(.55, 1.35), sw: rr(.35, 1.1), ph: rr(0, TAU) });
    arr[i * 3] = drops[i].x; arr[i * 3 + 1] = drops[i].y; arr[i * 3 + 2] = drops[i].z;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3).setUsage(THREE.DynamicDrawUsage));
  return { drops, arr, geo };
}
const snowFall = makeFallingPoints(980, { x: [-12, 12.5], y: [.2, 10.3], z: [-11.5, 10.5] });
const snowFallMat = new THREE.PointsMaterial({ map: softFlakeTex, color: 0xf1f7ff, size: .105, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
snowMesh = new THREE.Points(snowFall.geo, snowFallMat); snowMesh.frustumCulled = false; snowMesh.visible = false; snowMesh.renderOrder = 11; scene.add(snowMesh);

const petalFall = makeFallingPoints(190, { x: [-6.5, 6.8], y: [.2, 8.2], z: [-5.2, 5.6] });
const petalFallMat = new THREE.PointsMaterial({ map: softFlakeTex, color: 0xf5cbd2, size: .075, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const petalFallMesh = new THREE.Points(petalFall.geo, petalFallMat); petalFallMesh.frustumCulled = false; petalFallMesh.visible = false; petalFallMesh.renderOrder = 10; scene.add(petalFallMesh);

// golden leaves for autumn (instanced, so they read as leaves rather than dots)
const autumnFall = { count: 84, mesh: null, items: [] };
function buildAutumnLeaves() {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .86, side: THREE.DoubleSide, transparent: true, opacity: 0 });
  const mesh = new THREE.InstancedMesh(WILLOW_LEAF_GEO, mat, autumnFall.count); mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = false;
  const colors = ['#dbb05e', '#c88945', '#b9733a', '#e4c476', '#a96745', '#caa25e', '#d7a35d'];
  const col = new THREE.Color();
  for (let i = 0; i < autumnFall.count; i++) {
    autumnFall.items.push({ x: rr(-10.5, 11.5), z: rr(-10.5, 10), y: rr(.1, 9.2), ph: rr(0, TAU), sp: rr(.38, .8), sway: rr(.3, 1.0), rs: rr(-.8, .8), sc: rr(.65, 1.1) });
    mesh.setColorAt(i, col.set(colors[i % colors.length]));
  }
  mesh.instanceColor.needsUpdate = true; autumnFall.mesh = mesh; scene.add(mesh);
}
buildAutumnLeaves();

// spring: real fluttering petals, not a second kind of rain
const springPetals = { count: 108, mesh: null, mat: null, items: [] };
function buildSpringPetals() {
  const s = new THREE.Shape();
  s.moveTo(0, -.11); s.bezierCurveTo(.09, -.1, .115, -.01, .07, .07);
  s.quadraticCurveTo(.03, .105, 0, .08); s.quadraticCurveTo(-.03, .105, -.07, .07);
  s.bezierCurveTo(-.115, -.01, -.09, -.1, 0, -.11);
  const geo = new THREE.ShapeGeometry(s, 9);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, side: THREE.DoubleSide, transparent: true, opacity: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, springPetals.count); mesh.frustumCulled = false; mesh.visible = false;
  const colors = ['#f6c6d1', '#f2afc1', '#fbe0e3', '#e997ad', '#ffd6df', '#f5cdd8', '#fff0ed', '#ec9fb4'];
  const col = new THREE.Color();
  const blossomTrees = TREE_DEFS.filter(t => t.blossom);
  for (let i = 0; i < springPetals.count; i++) {
    const T = blossomTrees[i % blossomTrees.length];
    const a = rnd() * TAU, rad = rr(.06, .72) * T.r;
    const top = T.h * .6 + rr(-.3, .22) * T.r;
    springPetals.items.push({ x: T.x + Math.cos(a) * rad, z: T.z + Math.sin(a) * rad, top: Math.max(1.2, top),
      ph: rr(0, 4), sp: rr(.82, 1.28), drift: rr(.03, .16), sway: rr(.55, 1.25), spin: rr(.4, 1.3), sc: rr(.55, 1.0), yaw: rr(-1.2, 1.2) });
    mesh.setColorAt(i, col.set(colors[i % colors.length]));
  }
  mesh.instanceColor.needsUpdate = true; springPetals.mesh = mesh; springPetals.mat = mat; scene.add(mesh);
}
buildSpringPetals();

const WILLOW_PALETTES = [
  ['#a8c58e', '#b6cd97', '#8eb37f', '#c4d5a3', '#83a779', '#d5d7aa', '#bdd49c'],
  ['#649375', '#568467', '#779f7a', '#4d7c61', '#8aa87e', '#809c6e', '#45735c'],
  ['#d8b671', '#ce9b53', '#bd8145', '#e4c37c', '#ab6844', '#c9a35f', '#9c8f60'],
  ['#82928b', '#70837e', '#9ba69e', '#6b7d79', '#a2ada5'],
].map(a => a.map(h => new THREE.Color(h)));
const BROADLEAF_PALETTES = [
  ['#8db77d', '#7aa970', '#a2c68d', '#6d9c6a', '#93b16d', '#b4ca88', '#5f956a', '#a6c793'],
  ['#4b8563', '#5f976d', '#3e7859', '#74a37a', '#568563', '#8eae79', '#6a966e'],
  ['#d29d50', '#cc7b46', '#b65d3c', '#dfba63', '#a85c43', '#d68b4d', '#e3c372', '#b67242'],
  ['#7e8a80', '#6d7a72', '#8e9688', '#5e706b', '#999d8f'],
].map(a => a.map(h => new THREE.Color(h)));
const CANOPY_PALETTES = [
  ['#4f7758', '#577f5e', '#456c52', '#5f8764', '#4a7256'],
  ['#2f5a46', '#386650', '#2d5643', '#406d55', '#34604b'],
  ['#8d5635', '#995d34', '#7c4a32', '#a66b39', '#855337'],
  ['#5e6e66', '#66766d', '#54645e', '#6d7b72'],
].map(a => a.map(h => new THREE.Color(h)));
const BAMBOO_PALETTES = [
  ['#6e9672', '#7fa17b', '#5a8268', '#8ca97e', '#688f73'],
  ['#47755e', '#527f64', '#3b6a56', '#658e6c', '#4c7c62'],
  ['#929b61', '#a4a168', '#b39f5e', '#7f8c5c', '#c0a365'],
  ['#4e6f64', '#5e7d6d', '#45665d', '#658474', '#547467'],
].map(a => a.map(h => new THREE.Color(h)));
const LOTUS_PALETTES = [
  ['#eaf2d7', '#d6e8c7', '#c4deb8', '#e5edcd', '#cfe3bd', '#dce8c8'],
  ['#ecf5de', '#cce5c4', '#bcdbb8', '#e1eecd', '#acd2ac', '#d6e9c5'],
  ['#dbcf9d', '#c8b37b', '#b9a16b', '#dac38a', '#b9ab84', '#cbb782'],
  ['#d8e3e3', '#bfcfd2', '#cad8d8', '#aebfc3', '#d6e1e0', '#c2d0d1'],
].map(a => a.map(h => new THREE.Color(h)));
const tmpColor = new THREE.Color();
function mixColorList(palettes, i, w, out) {
  out.r = 0; out.g = 0; out.b = 0;
  for (let s = 0; s < 4; s++) {
    if (w[s] <= 0.0001) continue;
    const c = palettes[s][i % palettes[s].length];
    out.r += c.r * w[s]; out.g += c.g * w[s]; out.b += c.b * w[s];
  }
  return out;
}
function mixRGBList(arrs, w) {
  const out = [0, 0, 0];
  for (let s = 0; s < 4; s++) for (let c = 0; c < 3; c++) out[c] += arrs[s][c] * w[s];
  return out;
}
const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const workMat = new THREE.Matrix4(); const workObj = new THREE.Object3D();
let lastVisualPhase = -999;
function applySeasonVisuals(st) {
  if (Math.abs(st.phase - lastVisualPhase) < .0002) return;
  lastVisualPhase = st.phase;
  const w = st.w;
  const winter = w[3];
  // willow leaves: recolour, and in winter let a good part of the canopy thin out
  const wind = willowTree.userData.wind; const wl = wind.leaves; const base = wind.base;
  for (let i = 0; i < willowLeaves.length; i++) {
    if (winter > .55 && i % 7 < 3) wl.setMatrixAt(i, zeroMat);
    else { workMat.fromArray(base, i * 16); wl.setMatrixAt(i, workMat); }
    wl.setColorAt(i, mixColorList(WILLOW_PALETTES, i, w, tmpColor));
  }
  wl.instanceMatrix.needsUpdate = true; if (wl.instanceColor) wl.instanceColor.needsUpdate = true;
  setColor(wind.lines.material.color, mixRGBList([[88, 112, 90], [66, 96, 77], [111, 100, 74], [85, 103, 103]], w));
  wind.lines.material.opacity = lerp(.5, .18, winter);
  // flowering grove: fresh green → deep green → amber/rouge → thin winter crown
  if (gardenTreeLeaves) {
    const tn = gardenTreeLeaves.count;
    for (let i = 0; i < tn; i++) {
      if (winter > .5 && i % 5 < 3) gardenTreeLeaves.setMatrixAt(i, zeroMat);
      else gardenTreeLeaves.setMatrixAt(i, workMat.fromArray(gardenTreeBases, i * 16));
      gardenTreeLeaves.setColorAt(i, mixColorList(BROADLEAF_PALETTES, i, w, tmpColor));
    }
    gardenTreeLeaves.instanceMatrix.needsUpdate = true; if (gardenTreeLeaves.instanceColor) gardenTreeLeaves.instanceColor.needsUpdate = true;
  }
  if (gardenTreeCanopy) {
    for (let i = 0; i < gardenTreeCanopy.count; i++) {
      if (winter > .52) gardenTreeCanopy.setMatrixAt(i, zeroMat);
      else gardenTreeCanopy.setMatrixAt(i, workMat.fromArray(gardenTreeCanopyBases, i * 16));
      gardenTreeCanopy.setColorAt(i, mixColorList(CANOPY_PALETTES, i, w, tmpColor));
    }
    gardenTreeCanopy.instanceMatrix.needsUpdate = true; if (gardenTreeCanopy.instanceColor) gardenTreeCanopy.instanceColor.needsUpdate = true;
  }
  // bamboo stays evergreen but follows the season
  const bl = bambooGarden.userData.leafMesh; const bc = bambooGarden.userData.leafCount;
  for (let i = 0; i < bc; i++) bl.setColorAt(i, mixColorList(BAMBOO_PALETTES, i, w, tmpColor));
  if (bl.instanceColor) bl.instanceColor.needsUpdate = true;
  // grass tint
  setColor(grassTopMat.color, mixRGBList([[255, 255, 255], [242, 252, 233], [255, 244, 216], [224, 237, 241]], w));
  if (outerGroundMat) {
    const snowOn = w[3] > .5;
    if (snowOn !== outerSnowApplied) { outerGroundMat.map = snowOn ? outerSnowTex : outerGrassTex; outerGroundMat.needsUpdate = true; outerSnowApplied = snowOn; }
    setColor(outerGroundMat.color, snowOn ? [243, 248, 249] : mixRGBList([[255, 255, 255], [242, 252, 233], [255, 244, 216], [224, 237, 241]], w));
  }
  // lotus pads: shrink in spring, full in summer, stiffen into autumn, vanish under snow
  const padF = w[0] * .7 + w[1] * 1 + w[2] * .64;
  if (lotusPadMesh) {
    for (let i = 0; i < lotusPadItems.length; i++) {
      const p = lotusPadItems[i];
      if (padF < .025) lotusPadMesh.setMatrixAt(i, zeroMat);
      else {
        workObj.position.set(p.x, p.yy, p.z); workObj.rotation.set(p.tx, p.rot, p.tz); workObj.scale.set(p.s * padF, 1, p.s * p.zs * padF); workObj.updateMatrix();
        lotusPadMesh.setMatrixAt(i, workObj.matrix);
      }
      lotusPadMesh.setColorAt(i, mixColorList(LOTUS_PALETTES, Math.floor(p.tint * 6), w, tmpColor));
    }
    lotusPadMesh.instanceMatrix.needsUpdate = true; if (lotusPadMesh.instanceColor) lotusPadMesh.instanceColor.needsUpdate = true;
  }
  lotusFlowers.forEach((f, i) => {
    const amount = w[1] * 1 + w[0] * (i < 2 ? .5 : 0) + w[2] * (i === 4 ? .32 : 0);
    f.group.visible = amount > .035; if (f.group.visible) f.group.scale.setScalar(amount);
  });
  lotusBuds.forEach((b, i) => {
    const amount = w[1] * .95 + w[0] * .8;
    b.visible = amount > .035; if (b.visible) b.scale.setScalar(amount);
  });
  if (lotusFloatMesh) lotusFloatMesh.visible = w[0] + w[1] > .03;
  // snow lying on roofs & rockery
  roofSnowMeshes.forEach(m => { m.visible = winter > .03; });
  snowExtras.visible = winter > .03;
  snowOverlay.visible = false; snowOverlay.material.opacity = 0; // the whole rounded land uses the snow map directly
  snowMesh.visible = winter > .01; snowFallMat.opacity = winter * .92;
  petalFallMesh.visible = false; petalFallMat.opacity = 0; // old round dots retired in favour of fluttering petals
  springPetals.mesh.visible = w[0] > .01; springPetals.mat.opacity = Math.min(1, w[0] * 1.3);
  if (gardenTreeBlossoms) { gardenTreeBlossoms.visible = w[0] > .01; gardenTreeBlossoms.material.opacity = Math.min(1, w[0] * 1.25); }
  if (gardenFlowerMesh) gardenFlowerMesh.visible = winter < .55;
  autumnFall.mesh.visible = w[2] > .01; autumnFall.mesh.material.opacity = w[2];
}
function updateSeasonWeather(dt, t) {
  const w = currentSeasonState.w;
  if (w[3] > .01) {
    const a = snowFall.arr; const box = 10.2;
    for (let i = 0; i < snowFall.drops.length; i++) {
      const d = snowFall.drops[i]; d.y -= d.sp * dt; d.x += Math.sin(t * .45 + d.ph) * .2 * dt - .07 * dt;
      if (d.y < .12) { d.y = box + rr(0, 1.2); d.x = rr(-12, 12.5); d.z = rr(-11.5, 10.5); }
      a[i * 3] = d.x + Math.sin(t * d.sw + d.ph) * .26; a[i * 3 + 1] = d.y; a[i * 3 + 2] = d.z;
    }
    snowFall.geo.attributes.position.needsUpdate = true;
  }
  if (w[0] + w[1] * .28 > .01) {
    const a = petalFall.arr;
    for (let i = 0; i < petalFall.drops.length; i++) {
      const d = petalFall.drops[i]; d.y -= d.sp * dt; d.x += Math.sin(t * .6 + d.ph) * .32 * dt + .11 * dt;
      if (d.y < .2) { d.y = rr(6, 8.6); d.x = rr(-6.5, 6.8); d.z = rr(-5.2, 5.6); }
      a[i * 3] = d.x + Math.sin(t * d.sw + d.ph) * .35; a[i * 3 + 1] = d.y; a[i * 3 + 2] = d.z + Math.cos(t * d.sw * .62 + d.ph) * .18;
    }
    petalFall.geo.attributes.position.needsUpdate = true;
  }
  if (autumnFall.mesh.visible) {
    const mesh = autumnFall.mesh;
    for (let i = 0; i < autumnFall.count; i++) {
      const l = autumnFall.items[i];
      const y = ((l.y - t * l.sp) % 9.2 + 9.2) % 9.2;
      workObj.position.set(l.x + Math.sin(t * l.sway + l.ph) * .8, y, l.z + Math.cos(t * l.sway * .7 + l.ph) * .28);
      workObj.rotation.set(Math.sin(t * l.sway + l.ph) * 1.1, t * l.rs, t * l.rs * 1.4 + l.ph);
      workObj.scale.setScalar(l.sc);
      workObj.updateMatrix(); mesh.setMatrixAt(i, workObj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  if (springPetals.mesh.visible) {
    const mesh = springPetals.mesh;
    for (let i = 0; i < springPetals.count; i++) {
      const l = springPetals.items[i];
      // every petal is shed from a flowering tree crown, then falls steadily to the ground before another is released
      const drop = l.top - .08;
      const cycle = (t * .42 * l.sp + l.ph) % Math.max(.5, drop);
      const y = l.top - cycle + Math.sin(t * l.sway + l.ph) * .035;
      const x = l.x + Math.sin(t * l.sway + l.ph) * .28 + l.drift * cycle;
      const z = l.z + Math.cos(t * l.sway * .72 + l.ph) * .22 + l.drift * .32 * cycle;
      workObj.position.set(x, y, z);
      workObj.rotation.set(Math.sin(t * l.sway + l.ph) * 1.05, t * l.spin + l.yaw, Math.cos(t * l.sway * .76 + l.ph) * .9);
      workObj.scale.setScalar(l.sc * (1 - .18 * cycle / Math.max(.5, drop)));
      workObj.updateMatrix(); mesh.setMatrixAt(i, workObj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ============================== UI + ORBIT =============================== */
function initStars() {
  const holder = $('#stars'); const n = 42;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const x = rr(2, 98), y = rr(4, 57);
    s.style.left = x.toFixed(1) + '%'; s.style.top = y.toFixed(1) + '%';
    s.style.setProperty('--s', rr(.22, .86).toFixed(2));
    s.style.setProperty('--dt', rr(2.4, 5.5).toFixed(2) + 's');
    s.style.animationDelay = (-rr(0, 5)).toFixed(2) + 's';
    if (rnd() > .76) s.style.width = s.style.height = '3px';
    holder.appendChild(s);
  }
}
initStars();

function defaultRadius() { return window.innerWidth <= 760 ? 34.5 : 30.2; }
const INITIAL_VIEW = { theta: .62, phi: 1.055, radius: defaultRadius() };
const view = {
  theta: INITIAL_VIEW.theta, phi: INITIAL_VIEW.phi, radius: INITIAL_VIEW.radius,
  targetTheta: INITIAL_VIEW.theta, targetPhi: INITIAL_VIEW.phi, targetRadius: INITIAL_VIEW.radius,
};
const focus = new THREE.Vector3(-.25, 2.6, -2.4);
const DEFAULT_FOCUS = focus.clone();
let orbitFocusTarget = DEFAULT_FOCUS.clone();
let viewMode = 'garden', viewMinRadius = 9, viewFov = 30;
function orbitBetween(targetPoint, cameraPoint) {
  const dx = cameraPoint.x - targetPoint.x, dy = cameraPoint.y - targetPoint.y, dz = cameraPoint.z - targetPoint.z;
  const radius = Math.hypot(dx, dy, dz);
  return { theta: Math.atan2(dx, dz), phi: Math.acos(clamp(dy / radius, -1, 1)), radius, focus: [targetPoint.x, targetPoint.y, targetPoint.z] };
}
function interiorPreset(group, targetLocal, cameraLocal) {
  group.updateMatrixWorld(true);
  const targetPoint = group.localToWorld(new THREE.Vector3(...targetLocal));
  const cameraPoint = group.localToWorld(new THREE.Vector3(...cameraLocal));
  return orbitBetween(targetPoint, cameraPoint);
}
// 四个可点的“入内”视角，绕过桌椅书架看屋子；园景是默认的环绕全景
const STAY_PRESETS = {
  garden: { theta: INITIAL_VIEW.theta, phi: INITIAL_VIEW.phi, radius: 0, focus: [DEFAULT_FOCUS.x, DEFAULT_FOCUS.y, DEFAULT_FOCUS.z], fov: 30 },
  pavilion: { theta: .50, phi: 1.40, radius: 2.02, focus: [-1.88, 1.04, -.54], fov: 47 },
  // view from each threshold, so the whole room, floor and furniture read in one frame
  study: { ...interiorPreset(studyGroup, [.02, 1.18, -.03], [.16, 1.64, 1.48]), fov: 62 },
  hall: { ...interiorPreset(rearHall, [.02, 1.2, -.06], [.16, 1.7, 1.55]), fov: 58 },
  wing: { ...interiorPreset(westWing, [0, 1.04, -.15], [.16, 1.62, 1.45]), fov: 58 },
};
function updateViewSwitch() {
  document.querySelectorAll('[data-view]').forEach(b => {
    const on = b.dataset.view === viewMode;
    b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function setViewMode(name) {
  const p = STAY_PRESETS[name]; if (!p) return;
  viewMode = name; viewMinRadius = name === 'garden' ? 9 : .85; viewFov = p.fov;
  document.body.classList.toggle('is-inside', name !== 'garden');
  document.body.classList.toggle('is-hall', name === 'hall');
  view.targetTheta = p.theta; view.targetPhi = p.phi;
  view.targetRadius = name === 'garden' ? defaultRadius() : p.radius;
  orbitFocusTarget.set(p.focus[0], p.focus[1], p.focus[2]);
  updateViewSwitch();
}

/* ------------------------------- seasons --------------------------------- */
const clonePal = (p) => { const o = {}; for (const k of ARRAY_KEYS) o[k] = [...p[k]]; for (const k of NUM_KEYS) o[k] = p[k]; return o; };
const blendPal = (a, b, f) => {
  const o = {};
  for (const k of ARRAY_KEYS) o[k] = a[k].map((v, i) => lerp(v, b[k][i], f));
  for (const k of NUM_KEYS) o[k] = lerp(a[k], b[k], f);
  return o;
};
const SEASON_META = [
  { label: '春 · 一帘花雨', short: '春信', hint: '春信藏在亭中石案', dark: false, accent: [168, 98, 89], foot: '花信' },
  { label: '夏 · 满塘风荷', short: '夏信', hint: '夏信藏在荷塘曲桥', dark: false, accent: [58, 106, 96], foot: '荷风' },
  { label: '秋 · 一庭落叶', short: '秋信', hint: '秋信藏在藏书阁书案', dark: false, accent: [158, 98, 55], foot: '秋灯' },
  { label: '冬 · 围炉听雪', short: '冬信', hint: '冬信藏在假山石缝', dark: true, accent: [219, 183, 140], foot: '冬雪' },
];
const autumnPal = (() => {
  const p = clonePal(paletteAt(16.8));
  p.bgTop = [108, 143, 151]; p.bgMid = [193, 183, 160]; p.bgBottom = [231, 210, 175];
  p.sun = [255, 219, 165]; p.key = [255, 174, 100]; p.hemiSky = [173, 185, 180]; p.hemiGround = [94, 83, 67];
  p.keyI = 2.35; p.hemiI = 1.25; p.glow = .82; p.exp = 1.045;
  p.wDeep = [30, 51, 52]; p.wLight = [102, 117, 98]; p.wSky = [214, 193, 155];
  return p;
})();
const winterPal = {
  bgTop: [20, 39, 57], bgMid: [58, 83, 103], bgBottom: [124, 143, 155],
  sun: [234, 237, 227], key: [169, 197, 231], hemiSky: [76, 112, 140], hemiGround: [27, 39, 45],
  keyI: 1.28, hemiI: 1.3, glow: .98, exp: 1.085, stars: .38,
  wDeep: [8, 25, 36], wLight: [42, 72, 88], wSky: [117, 138, 149],
};
const SEASON_BASE = [clonePal(paletteAt(16.8)), clonePal(paletteAt(10.2)), autumnPal, winterPal];
const SEASON_LIGHT_POS = [V3(-8.8, 7.1, 6.8), V3(4.2, 10.8, 6.4), V3(-8.5, 5.2, 6.2), V3(-4.8, 8.7, 5.5)];
function seasonWeightsAt(phase) {
  return [0, 1, 2, 3].map(i => clamp(1 - Math.abs(phase - i), 0, 1));
}
function seasonStateAt(phase) {
  const pp = clamp(phase, 0, 3);
  const i = Math.min(2, Math.floor(pp));
  const f = pp - i;
  const p = pp <= 0 ? clonePal(SEASON_BASE[0]) : pp >= 3 ? clonePal(SEASON_BASE[3]) : blendPal(SEASON_BASE[i], SEASON_BASE[i + 1], f);
  const near = Math.round(pp);
  return { p, near, meta: SEASON_META[clamp(near, 0, 3)], w: seasonWeightsAt(pp), phase: pp };
}

let seasonNow = 0, seasonTarget = 0;
let elapsed = 0;
const timeRange = $('#timeRange'), timeDisplay = $('#timeDisplay'), timeButtons = $$('.time-btn');
let currentSeasonState = seasonStateAt(0);

function setSeasonDisplay(phase) {
  const meta = SEASON_META[Math.round(clamp(phase, 0, 3))];
  if (timeDisplay.textContent !== meta.label) timeDisplay.textContent = meta.label;
  const hint = $('#letterHintText'); if (hint && hint.textContent !== meta.hint) hint.textContent = meta.hint;
  timeRange.value = String(clamp(phase, 0, 3));
  timeRange.style.setProperty('--pct', (clamp(phase, 0, 3) / 3 * 100).toFixed(2) + '%');
}
function activateSeasonButton(value) {
  timeButtons.forEach(b => { const on = Math.abs(parseFloat(b.dataset.season) - value) < .04; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
}
timeRange.addEventListener('input', () => {
  const t = parseFloat(timeRange.value);
  seasonNow = seasonTarget = t;
  activateSeasonButton(Math.round(t));
  setSeasonDisplay(t);
});
timeButtons.forEach(b => b.addEventListener('click', () => {
  seasonTarget = parseFloat(b.dataset.season);
  activateSeasonButton(seasonTarget);
}));
// Shareable deep links: ?season=0..3 (spring/summer/autumn/winter)
const _qSeason = parseFloat(new URLSearchParams(location.search).get('season'));
if (Number.isFinite(_qSeason)) {
  seasonNow = seasonTarget = clamp(Math.round(_qSeason), 0, 3);
  currentSeasonState = seasonStateAt(seasonNow);
  activateSeasonButton(seasonNow); setSeasonDisplay(seasonNow);
}

/* ------------------------------- palette --------------------------------- */
const css = document.documentElement.style;
let lastUiDark = null;
let nightTarget = new URLSearchParams(location.search).get('night') === '1' ? 1 : 0;
let nightNow = nightTarget;
function applyPalette(phase) {
  const st = seasonStateAt(phase); const w = st.w; const bp = st.p, night = nightNow;
  let p = bp;
  if (night > .0001) {
    const blend = (a, b) => a.map((v, i) => lerp(v, b[i], night));
    p = {};
    p.bgTop = blend(bp.bgTop, [7, 16, 29]); p.bgMid = blend(bp.bgMid, [18, 36, 52]); p.bgBottom = blend(bp.bgBottom, [37, 56, 71]);
    p.sun = blend(bp.sun, [218, 226, 238]); p.key = blend(bp.key, [124, 160, 218]); p.hemiSky = blend(bp.hemiSky, [58, 90, 122]); p.hemiGround = blend(bp.hemiGround, [17, 29, 37]);
    p.wDeep = blend(bp.wDeep, [5, 17, 28]); p.wLight = blend(bp.wLight, [20, 53, 68]); p.wSky = blend(bp.wSky, [86, 117, 134]);
    p.keyI = lerp(bp.keyI, .52, night); p.hemiI = lerp(bp.hemiI, 1.05, night); p.glow = lerp(bp.glow, 1, night); p.exp = lerp(bp.exp, 1.12, night); p.stars = lerp(bp.stars, .8, night);
  }
  const uiDark = st.meta.dark || night > .5;
  currentSeasonState = st;
  const ink = uiDark ? [240, 235, 222] : [29, 55, 54];
  const accent = st.meta.accent;
  css.setProperty('--bg-top', rgb(p.bgTop)); css.setProperty('--bg-mid', rgb(p.bgMid)); css.setProperty('--bg-bottom', rgb(p.bgBottom));
  css.setProperty('--ink', rgb(ink)); css.setProperty('--ink-soft', rgba(ink, .69)); css.setProperty('--muted', rgba(ink, .46)); css.setProperty('--hair', rgba(ink, .17));
  css.setProperty('--accent', rgb(accent)); css.setProperty('--accent-soft', rgba(accent, .13));
  css.setProperty('--glass', uiDark ? 'rgba(235,230,214,.065)' : 'rgba(250,248,238,.36)');
  css.setProperty('--sun-core', rgba(p.sun, lerp(.9, .84, p.stars)));
  css.setProperty('--sun-mid', rgba(p.sun, lerp(.55, .42, p.stars)));
  css.setProperty('--sun-glow', rgba(p.sun, lerp(.19, .13, p.stars)));
  css.setProperty('--stars-opacity', p.stars.toFixed(3));
  css.setProperty('--vignette', lerp(.14, .32, smoothstep(.3, 1, p.glow)).toFixed(3));
  lastUiDark = uiDark;

  // sky-light, key light and season-specific sun angles
  setColor(hemi.color, p.hemiSky); setColor(hemi.groundColor, p.hemiGround); hemi.intensity = p.hemiI;
  setColor(keyLight.color, p.key); keyLight.intensity = p.keyI;
  const kp = V3();
  for (let i = 0; i < 4; i++) kp.addScaledVector(SEASON_LIGHT_POS[i], w[i]);
  keyLight.position.copy(kp);
  setColor(rimLight.color, p.hemiSky); rimLight.intensity = lerp(.62, .38, smoothstep(.35, 1, p.glow));
  ambient.intensity = lerp(.17, .12, smoothstep(.35, 1, p.glow));
  renderer.toneMappingExposure = p.exp;
  setColor(scene.fog.color, p.bgMid); scene.fog.density = lerp(.0105, .016, smoothstep(.35, 1, p.glow));

  // water, lamps, windows, mist
  setColor(waterUniforms.uDeep.value, p.wDeep); setColor(waterUniforms.uLight.value, p.wLight); setColor(waterUniforms.uSky.value, p.wSky);
  waterUniforms.uGlow.value = p.glow;
  glowMat.emissiveIntensity = .14 + p.glow * 2.95;
  lanternPaperMat.emissiveIntensity = .12 + p.glow * 3.2;
  haloMat.opacity = .06 + p.glow * .58;
  haloSoftMat.opacity = .01 + p.glow * .23;
  studyLight.intensity = .5 + p.glow * 25;
  pavilionLight.intensity = .6 + p.glow * 16;
  if (rearHallLight) rearHallLight.intensity = .5 + p.glow * 11;
  if (westWingLight) westWingLight.intensity = .5 + p.glow * 11;
  // 四时各有天气：春飞花瓣、夏来荷风、秋卷落叶、冬落轻雪，不再每一季都下雨
  if (rain.mat) { rain.mat.opacity = 0; if (rain.mesh) rain.mesh.visible = false; }
  mistMat.opacity = w[0] * .42 + w[1] * .24 + w[2] * .43 + w[3] * .3;
  setColor(mistMat.color, uiDark ? [135, 157, 170] : [239, 242, 227]);
  setColor(fireflyMat.color, [255, 208, 132]);
  fireflyMat.opacity = smoothstep(.7, .95, p.glow) * (1 - w[3]) * .9;
  // fallback before the seasonal props are wired up
  if (typeof applySeasonVisuals === 'function') applySeasonVisuals(st);
  return p;
}
const nightBtn = $('#nightBtn');
function syncNightButton() {
  const on = nightTarget > .5;
  nightBtn.setAttribute('aria-pressed', String(on));
  const label = $('#nightLabel'); if (label) label.textContent = on ? '天明' : '入夜';
}
nightBtn.addEventListener('click', () => {
  nightTarget = nightTarget > .5 ? 0 : 1;
  syncNightButton();
});
syncNightButton();

/* ------------------------------- camera ---------------------------------- */
let lastW = 0, lastH = 0;
function resize() {
  const w = sceneWrap.clientWidth, h = sceneWrap.clientHeight;
  if (!w || !h) return;
  lastW = w; lastH = h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // On desktop the canvas is full-bleed; shift the lens so the garden sits to the right of the title.
  const shift = (window.innerWidth > 760 && !document.body.classList.contains('pure')) ? -w * .105 : 0;
  camera.setViewOffset(w, h, shift, 0, w, h);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(sceneWrap);
resize();

function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 8);
  view.theta += (view.targetTheta - view.theta) * k;
  view.phi += (view.targetPhi - view.phi) * k;
  view.radius += (view.targetRadius - view.radius) * k;
  focus.lerp(orbitFocusTarget, 1 - Math.exp(-dt * 4.8));
  // narrow viewports zoom the panoramic garden out, but interior cameras must keep their physically placed viewpoint
  const fit = viewMode === 'garden' ? clamp(1.06 / Math.max(camera.aspect, .3), 1, 1.7) : 1;
  const dist = view.radius * fit;
  const sp = Math.sin(view.phi);
  camera.position.set(focus.x + dist * sp * Math.sin(view.theta), focus.y + dist * Math.cos(view.phi), focus.z + dist * sp * Math.cos(view.theta));
  camera.lookAt(focus);
  const wantedFov = viewMode === 'garden' ? 30 : (STAY_PRESETS[viewMode]?.fov || 30) * (camera.aspect < .9 ? 1.26 : 1);
  if (Math.abs(camera.fov - wantedFov) > .02) {
    camera.fov += (wantedFov - camera.fov) * (1 - Math.exp(-dt * 4.2));
    camera.updateProjectionMatrix();
  }
}

const pointers = new Map();
let lastPinchDist = 0;
canvas.tabIndex = 0;
canvas.addEventListener('pointerdown', e => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  e.preventDefault(); canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.classList.add('is-dragging');
  if (pointers.size === 2) { const a = [...pointers.values()]; lastPinchDist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
});
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId); const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    view.targetTheta -= dx * .0055;
    view.targetPhi = clamp(view.targetPhi + dy * .0034, .66, 1.48);
  } else if (pointers.size === 2) {
    const a = [...pointers.values()]; const dist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    if (lastPinchDist > 0) view.targetRadius = clamp(view.targetRadius * lastPinchDist / Math.max(dist, 1), viewMinRadius, 36);
    lastPinchDist = dist;
  }
});
function releasePointer(e) {
  pointers.delete(e.pointerId); if (pointers.size < 2) lastPinchDist = 0;
  if (pointers.size === 0) canvas.classList.remove('is-dragging');
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('lostpointercapture', releasePointer);
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  view.targetRadius = clamp(view.targetRadius * Math.exp(e.deltaY * .00105), viewMinRadius, 36);
}, { passive: false });
canvas.addEventListener('dblclick', () => resetView());

function resetView() {
  setViewMode('garden');
}
$('#resetBtn').addEventListener('click', resetView);
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setViewMode(b.dataset.view)));

/* =========================== LETTERS & HOTSPOTS ========================== */
const LETTERS = window.QILIAN_LETTERS || [];
const _savedVisited = (() => { try { return JSON.parse(sessionStorage.getItem('qilian_visited') || '[]'); } catch (_) { return []; } })();
const _savedRead = (() => { try { return JSON.parse(sessionStorage.getItem('qilian_read') || '[]'); } catch (_) { return []; } })();
const visitedSeasons = new Set([0, ...(_savedVisited || []).filter(i => Number.isInteger(i) && i >= 0 && i < 4)]);
const readLetters = new Set((_savedRead || []).filter(i => Number.isInteger(i) && i >= 0 && i < 4));
visitedSeasons.add(Math.round(clamp(seasonNow, 0, 3)));
saveProgress();
function saveProgress() {
  try { sessionStorage.setItem('qilian_visited', JSON.stringify([...visitedSeasons])); sessionStorage.setItem('qilian_read', JSON.stringify([...readLetters])); } catch (_) { /* private context: progress just stays in memory */ }
}
let letterOpen = false, activeLetter = -1, pendingLetterTimer = null, savedOrbit = null, toastTimer = 0;
const letterOverlay = $('#letterOverlay'), shelfOverlay = $('#shelfOverlay');
const HOTSPOT_TO_SEASON = { pavilion: 0, pond: 1, study: 2, rockery: 3 };
const OBJECT_NAMES = ['亭中石案', '荷塘曲桥', '藏书阁书案', '假山石缝'];
const FOCUS_PRESETS = [
  { theta: .55, phi: 1.03, radius: 12.2, focus: [-1.9, 1.0, -.5] },
  { theta: .58, phi: .9, radius: 12.4, focus: [1.0, .25, 1.0] },
  { theta: .58, phi: 1.04, radius: 11.8, focus: [2.3, 1.3, -2.55] },
  { theta: .5, phi: 1.03, radius: 11.3, focus: [-4.15, 1.15, 1.48] },
];

function showToast(text, ms = 2600) {
  const t = $('#toast'); if (!t) return;
  t.textContent = text; t.classList.add('is-show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('is-show'), ms);
}
function updateShelfCount() { $('#shelfCount').textContent = `${readLetters.size}/${Math.max(LETTERS.length, 4)}`; }
function renderShelf() {
  const grid = $('#shelfGrid'); if (!grid) return;
  grid.replaceChildren();
  LETTERS.forEach((L, i) => {
    const unlocked = visitedSeasons.has(i), read = readLetters.has(i);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'shelf-letter' + (read ? ' is-read' : '');
    const season = document.createElement('span'); season.className = 'sl-season'; season.textContent = L.season;
    const name = document.createElement('span'); name.className = 'sl-name'; name.textContent = `${L.label} · ${L.mood}`;
    const state = document.createElement('span'); state.className = 'sl-state'; state.textContent = read ? '已读 · 再读一遍' : `藏在：${L.place}`;
    const mark = document.createElement('span'); mark.className = !read ? 'sl-dot' : 'sl-year'; if (read) mark.textContent = ['01', '02', '03', '04'][i] || String(i + 1).padStart(2, '0');
    btn.append(season, name, state, mark);
    btn.addEventListener('click', () => {
      closeShelf(); openLetter(i, { fromShelf: true });
    });
    grid.appendChild(btn);
  });
}
function openShelf() { renderShelf(); shelfOverlay.classList.add('is-open'); shelfOverlay.setAttribute('aria-hidden', 'false'); setTimeout(() => $('.shelf-card', shelfOverlay)?.focus({ preventScroll: true }), 40); }
function closeShelf() { shelfOverlay.classList.remove('is-open'); shelfOverlay.setAttribute('aria-hidden', 'true'); }
$('#shelfBtn').addEventListener('click', openShelf);
$$('[data-shelf-close]').forEach(el => el.addEventListener('click', closeShelf));

function jumpToSeason(i) {
  seasonNow = seasonTarget = i; visitedSeasons.add(i); saveProgress(); activateSeasonButton(i); setSeasonDisplay(i); updateShelfCount(); renderShelf();
}
function renderLetter(data) {
  const sheet = $('.letter-sheet', letterOverlay);
  sheet.dataset.season = String(Math.max(0, LETTERS.indexOf(data)));
  sheet.dataset.char = data.season || '';
  $('#letterSeason').textContent = data.label || `${data.season}信`;
  $('#letterPlace').textContent = data.place || '';
  $('#letterTitle').textContent = data.title || '一封尚未落笔的信';
  $('#letterMeta').textContent = data.meta || '青莲园';
  $('#letterSign').textContent = data.sign || '泣怜';
  const body = $('#letterBody'); body.replaceChildren();
  const paras = Array.isArray(data.paragraphs) ? data.paragraphs.filter(x => typeof x === 'string' && x.trim()) : [];
  if (paras.length) {
    paras.forEach(text => { const p = document.createElement('p'); p.textContent = text; body.appendChild(p); });
    $('#letterWait').style.display = 'none';
  } else {
    const empty = document.createElement('div'); empty.className = 'letter-empty';
    const b = document.createElement('b'); b.textContent = '此页留白，等园主落笔';
    const s = document.createElement('span'); s.textContent = '信纸已铺好，等你的字，慢慢落下来。';
    empty.append(b, s); body.appendChild(empty); $('#letterWait').style.display = 'none';
  }
  $('#letterWait').style.display = 'none';
}
function openLetter(i, opts = {}) {
  if (letterOpen || pendingLetterTimer) return;
  const data = LETTERS[i]; if (!data) return;
  letterOpen = true; activeLetter = i;
  if (opts.fromShelf) {
    jumpToSeason(i);
    pendingLetterTimer = setTimeout(() => {
      pendingLetterTimer = null; showLetter(i);
    }, 160);
  } else if (opts.zoom) {
    savedOrbit = { theta: view.targetTheta, phi: view.targetPhi, radius: view.targetRadius, focus: orbitFocusTarget.clone() };
    const f = FOCUS_PRESETS[i];
    view.targetTheta = f.theta; view.targetPhi = f.phi; view.targetRadius = f.radius; orbitFocusTarget.set(f.focus[0], f.focus[1], f.focus[2]);
    pendingLetterTimer = setTimeout(() => {
      pendingLetterTimer = null; showLetter(i);
    }, 520);
  } else showLetter(i);
}
function showLetter(i) {
  const data = LETTERS[i]; if (!data) return;
  visitedSeasons.add(i); readLetters.add(i); saveProgress(); updateShelfCount(); renderShelf();
  renderLetter(data);
  letterOverlay.classList.add('is-open'); letterOverlay.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('.letter-sheet', letterOverlay)?.focus({ preventScroll: true }), 60);
}
function closeLetter() {
  if (!letterOpen) return;
  letterOpen = false; activeLetter = -1;
  letterOverlay.classList.remove('is-open'); letterOverlay.setAttribute('aria-hidden', 'true');
  if (savedOrbit) {
    view.targetTheta = savedOrbit.theta; view.targetPhi = savedOrbit.phi; view.targetRadius = savedOrbit.radius; orbitFocusTarget.copy(savedOrbit.focus);
    savedOrbit = null;
  }
}
const dictOverlay = $('#dictOverlay');
let dictOpen = false;
function openDictionary() {
  if (!dictOverlay) return;
  dictOpen = true; dictOverlay.classList.add('is-open'); dictOverlay.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('.dict-card', dictOverlay)?.focus({ preventScroll: true }), 60);
}
function closeDictionary() {
  if (!dictOpen) return;
  dictOpen = false; dictOverlay.classList.remove('is-open'); dictOverlay.setAttribute('aria-hidden', 'true');
}
$$('[data-dict-close]').forEach(el => el.addEventListener('click', closeDictionary));
$('#dictHint')?.addEventListener('click', openDictionary);
$$('[data-letter-close]').forEach(el => el.addEventListener('click', closeLetter));
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (dictOverlay.classList.contains('is-open')) closeDictionary();
  else if (letterOverlay.classList.contains('is-open')) closeLetter();
  else if (shelfOverlay.classList.contains('is-open')) closeShelf();
});
$('#letterHint').addEventListener('click', () => {
  const i = currentSeasonState.near;
  openLetter(i, { zoom: true });
});

// invisible, raycast-only volumes over the four story places
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const hotspotMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const hotspotMeshes = [];
function addHotspot(id, geo, x, y, z) {
  const m = new THREE.Mesh(geo, hotspotMat); m.position.set(x, y, z); m.userData.hotspot = id; m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); hotspotMeshes.push(m);
}
addHotspot('pavilion', new THREE.SphereGeometry(1.52, 16, 12), -1.88, 1.28, -.54);
addHotspot('pond', new THREE.BoxGeometry(4.7, .65, 2.65), 1.34, .2, .72);
addHotspot('study', new THREE.SphereGeometry(1.64, 16, 12), 2.32, 1.52, -2.57);
addHotspot('rockery', new THREE.SphereGeometry(1.48, 16, 12), -4.32, 1.18, 1.65);

function hotspotAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(hotspotMeshes, false);
  return hits.length ? hits[0].object.userData.hotspot : null;
}
function dictHitAt(clientX, clientY) {
  if (!dictHotspot) return false;
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  return raycaster.intersectObject(dictHotspot, false).length > 0;
}
function flavourFor(id) {
  return {
    pavilion: '亭中茶未凉，檐下雨正轻。',
    pond: '鱼安静不聒噪，与他的生活调性相合。',
    study: '藏书阁里，有一支刻着「泣怜」的和田玉管毛笔。',
    rockery: '假山叠石，飞瀑入池，他把喧闹隔在墙外。',
  }[id] || '';
}
function onHotspot(id) {
  if (!id) return;
  const season = HOTSPOT_TO_SEASON[id];
  if (currentSeasonState.near === season) {
    openLetter(season, { zoom: true });
  } else {
    showToast(flavourFor(id));
  }
}
let clickStart = null;
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { clickStart = null; return; }
  clickStart = { x: e.clientX, y: e.clientY, cancelled: false };
});
canvas.addEventListener('pointermove', e => {
  if (clickStart && Math.hypot(e.clientX - clickStart.x, e.clientY - clickStart.y) > 6) clickStart.cancelled = true;
  if (e.pointerType === 'mouse' && pointers.size === 0) {
    const hit = viewMode === 'hall' ? dictHitAt(e.clientX, e.clientY) : hotspotAt(e.clientX, e.clientY);
    canvas.style.cursor = hit ? 'pointer' : '';
  }
});
canvas.addEventListener('pointerup', e => {
  if (clickStart && !clickStart.cancelled) {
    if (viewMode === 'hall' && !dictOpen && dictHitAt(e.clientX, e.clientY)) { openDictionary(); clickStart = null; return; }
    const id = hotspotAt(e.clientX, e.clientY); if (id) onHotspot(id);
  }
  clickStart = null;
});
canvas.addEventListener('pointercancel', () => { clickStart = null; });
canvas.addEventListener('pointerleave', () => { if (pointers.size === 0) canvas.style.cursor = ''; });

/* four always-visible paper markers: no guessing where a letter hides */
const PIN_ANCHORS = [
  new THREE.Vector3(-2.06, 1.15, -.55),
  new THREE.Vector3(1.08, .46, 1.44),
  new THREE.Vector3(2.42, 1.95, -1.38),
  new THREE.Vector3(-4.18, 2.72, 1.5),
];
const pinEls = [];
function buildLetterPins() {
  const holder = $('#letterPins'); if (!holder) return;
  LETTERS.forEach((L, i) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'place-pin'; btn.dataset.season = String(i);
    btn.setAttribute('aria-label', `拆开${L.label}，藏在${L.place}`);
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.6" width="18" height="12.8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="m3.6 6.8 8.4 6.4 8.4-6.4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>';
    const name = document.createElement('span'); name.className = 'pin-name'; name.textContent = `${L.season}信`;
    const place = document.createElement('span'); place.className = 'pin-place'; place.textContent = `· ${L.place}`;
    btn.append(name, place);
    btn.addEventListener('click', evt => {
      evt.stopPropagation();
      if (letterOpen || pendingLetterTimer) return;
      if (currentSeasonState.near === i) openLetter(i, { zoom: true });
      else openLetter(i, { fromShelf: true });
    });
    holder.appendChild(btn); pinEls.push(btn);
  });
}
buildLetterPins();
const _pinV = new THREE.Vector3();
function updateLetterPins() {
  if (!pinEls.length) return;
  const rect = sceneWrap.getBoundingClientRect();
  for (let i = 0; i < pinEls.length; i++) {
    _pinV.copy(PIN_ANCHORS[i]).project(camera);
    const x = rect.left + (_pinV.x * .5 + .5) * rect.width;
    const y = rect.top + (-_pinV.y * .5 + .5) * rect.height;
    const el = pinEls[i];
    el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
    el.style.visibility = (_pinV.z < 1 && x > rect.left - 40 && x < rect.right + 40 && y > rect.top - 20 && y < rect.bottom + 20) ? 'visible' : 'hidden';
    el.classList.toggle('is-current', currentSeasonState.near === i);
    el.classList.toggle('is-read', readLetters.has(i));
  }
}

updateShelfCount(); renderShelf();
const _qLetter = parseInt(new URLSearchParams(location.search).get('letter'), 10);
if (Number.isInteger(_qLetter) && LETTERS[_qLetter]) setTimeout(() => openLetter(_qLetter), 950);

/* ------------------------------- pure mode -------------------------------- */
function setPure(on) {
  document.body.classList.toggle('pure', on);
  $('#pureBtn').setAttribute('aria-pressed', String(on));
  if (on) { canvas.focus({ preventScroll: true }); }
  setTimeout(resize, 50);
}
$('#pureBtn').addEventListener('click', () => setPure(true));
$('#pureExit').addEventListener('click', () => setPure(false));
window.addEventListener('keydown', e => { if (e.key === 'Escape') setPure(false); });

/* --------------------------------- rain audio ----------------------------- */
let audioCtx = null, rainGain = null, audioOn = false;
function buildRainAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioCtx = new AC();
  const sr = audioCtx.sampleRate, secs = 2.2, len = Math.floor(sr * secs);
  const buf = audioCtx.createBuffer(1, len, sr); const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = last * .88 + white * .12; data[i] = last * .8 + white * .08; }
  const src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = .35;
  const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
  const body = audioCtx.createGain(); body.gain.value = .08;
  src.connect(lp).connect(hp).connect(body);
  // a finer mist hiss on top
  const len2 = Math.floor(sr * 1.3); const buf2 = audioCtx.createBuffer(1, len2, sr); const d2 = buf2.getChannelData(0);
  for (let i = 0; i < len2; i++) d2[i] = (Math.random() * 2 - 1) * .2;
  const src2 = audioCtx.createBufferSource(); src2.buffer = buf2; src2.loop = true;
  const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = .55;
  const hiss = audioCtx.createGain(); hiss.gain.value = .055;
  src2.connect(bp).connect(hiss);
  rainGain = audioCtx.createGain(); rainGain.gain.value = 0;
  body.connect(rainGain); hiss.connect(rainGain); rainGain.connect(audioCtx.destination);
  src.start(); src2.start();
  return true;
}
$('#soundBtn').addEventListener('click', async () => {
  try {
    if (!audioCtx) { if (!buildRainAudio()) return; }
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    audioOn = !audioOn;
    const now = audioCtx.currentTime;
    rainGain.gain.cancelScheduledValues(now); rainGain.gain.setValueAtTime(rainGain.gain.value, now); rainGain.gain.linearRampToValueAtTime(audioOn ? .75 : 0, now + .7);
    $('#soundBtn').setAttribute('aria-pressed', String(audioOn));
    $('#soundLabel').textContent = audioOn ? '止雨' : '听雨';
  } catch (err) { console.warn('rain audio unavailable', err); }
});

/* -------------------------------- loop ------------------------------------ */
const clock = new THREE.Clock();
let paletteData = null;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05); elapsed += dt;

  // seasons blend into one another like a long breath
  if (Math.abs(seasonTarget - seasonNow) > .0005) seasonNow += (seasonTarget - seasonNow) * (1 - Math.exp(-dt * 3.4));
  else seasonNow = seasonTarget;
  seasonNow = clamp(seasonNow, 0, 3);
  if (Math.abs(nightTarget - nightNow) > .0008) nightNow += (nightTarget - nightNow) * (1 - Math.exp(-dt * 2.3));
  else nightNow = nightTarget;
  paletteData = applyPalette(seasonNow);
  setSeasonDisplay(seasonNow);
  if (Math.abs(seasonNow - seasonTarget) < .02) {
    const reached = clamp(Math.round(seasonNow), 0, 3);
    if (!visitedSeasons.has(reached)) { visitedSeasons.add(reached); saveProgress(); updateShelfCount(); renderShelf(); }
  }

  updateCamera(dt);
  waterUniforms.uTime.value = elapsed;
  waterfallUniforms.uTime.value = elapsed;
  updateRain(dt, elapsed);
  if (typeof updateSeasonWeather === 'function') updateSeasonWeather(dt, elapsed);

  for (const f of fishes) {
    const d = f.userData.path; const a = f.userData.phase + elapsed * d.sp;
    f.position.x = d.cx + Math.cos(a) * d.rx;
    f.position.z = d.cz + Math.sin(a) * d.rz;
    f.position.y = -.014 + Math.sin(elapsed * 1.7 + f.userData.phase) * .008;
    const dx = -Math.sin(a) * d.rx, dz = Math.cos(a) * d.rz;
    f.rotation.y = Math.atan2(-dz, dx);
    f.userData.tail.rotation.y = Math.sin(elapsed * 4.7 + f.userData.phase * 3) * .36;
    f.rotation.z = Math.sin(elapsed * 2.2 + f.userData.phase) * .035;
  }
  for (const f of lotusFlowers) {
    f.head.rotation.z = Math.sin(elapsed * .75 + f.phase) * .026;
    f.head.rotation.x = Math.cos(elapsed * .63 + f.phase) * .022;
  }
  willowTree.rotation.z = Math.sin(elapsed * .42) * .006;
  willowTree.rotation.x = Math.cos(elapsed * .36) * .004;
  if (gardenBoat) {
    gardenBoat.position.y = gardenBoatBaseY + Math.sin(elapsed * .72) * .012;
    gardenBoat.rotation.z = Math.sin(elapsed * .61) * .018;
    gardenBoat.rotation.y = gardenBoatBaseRot + Math.sin(elapsed * .14) * .022;
  }
  updateFireflies(elapsed);
  if (typeof updateLetters === 'function') updateLetters(dt, elapsed);
  updateCamera(dt);
  updateLetterPins();
  renderer.render(scene, camera);
}

// first paint, then lift the curtain
updateCamera(.016);
renderer.render(scene, camera);
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    $('#loading').classList.add('is-gone');
    animate();
  });
});

// small inspection hook (handy for checking camera / season values in devtools)
window.__qilian = {
  view, focus, orbitFocusTarget, renderer, scene, world, camera, grassTopMat, snowOverlay, snowMesh, snowExtras, petalFallMesh, autumnFall, rain, gardenTreeCanopy, gardenTreeLeaves, gardenTreeBlossoms,
  get seasonNow() { return seasonNow; }, get seasonTarget() { return seasonTarget; }, get letterOpen() { return letterOpen; },
  reset() { seasonNow = seasonTarget = 0; activateSeasonButton(0); setSeasonDisplay(0); resetView(); },
};
