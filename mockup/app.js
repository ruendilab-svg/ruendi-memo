/* ============================================================
   RUENDI · 인터랙티브 3D 패키지 목업 v0.2 — 실무 패키지 8종
   Three.js r160 + OrbitControls (CDN, importmap)
   단위: 1 unit = 1 mm
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const PAPER_T = 2;          // 지류 두께 (mm)
const FLOOR_Y = -0.5;

/* ---------------------------------------------------------- 재질 프리셋 */
const PRESETS = [
  { id: 'snow',   name: '스노우 화이트', css: '#faf8f3', ink: '#2b2a27', swatch: '#f7f5ef', group: 'paper', rough: 0.92, metal: 0.00, env: 0.35 },
  { id: 'black',  name: '매트 블랙',     css: '#2a2a28', ink: '#efece3', swatch: '#2a2a28', group: 'paper', rough: 0.93, metal: 0.00, env: 0.30 },
  { id: 'navy',   name: '다크 네이비',   css: '#202e49', ink: '#eae4d6', swatch: '#202e49', group: 'paper', rough: 0.93, metal: 0.00, env: 0.30 },
  { id: 'kraft',  name: '크라프트',      css: '#c9a97c', ink: '#3b2b18', swatch: '#c9a97c', group: 'paper', rough: 0.95, metal: 0.00, env: 0.25 },
  { id: 'beige',  name: '웜 베이지',     css: '#e8dbc4', ink: '#332a1d', swatch: '#e8dbc4', group: 'paper', rough: 0.94, metal: 0.00, env: 0.28 },
  { id: 'gloss',  name: '유광 화이트',   css: '#f4f5f3', ink: '#24262a', swatch: 'linear-gradient(135deg,#ffffff 0%,#eceeed 52%,#fdfdfd 100%)', group: 'gloss', rough: 0.16, metal: 0.04, env: 1.05 },
  { id: 'silver', name: '실버 은박',     css: '#b7bcc2', ink: '#26292d', swatch: 'linear-gradient(135deg,#f6f8fa 0%,#a7aeb5 42%,#eef1f4 62%,#98a0a7 100%)', group: 'gloss', rough: 0.24, metal: 0.92, env: 1.2 },
];

/* ---------------------------------------------------------- 타입 정의 */
const ISO = [0.95, 0.60, 1.0];        // 기본 등각 시점
const ISO_FRONT = [0.55, 0.52, 1.0];  // 앞면이 넓은 납작한 용기(튜브·파우치)용 시점

const TYPES = [
  {
    id: 'carton', name: '단상자', sub: 'B형 턱박스', preset: 'snow', iso: ISO,
    dims: [
      { k: 'W', label: '가로', def: 70, min: 30, max: 260 },
      { k: 'D', label: '세로', def: 70, min: 30, max: 260 },
      { k: 'H', label: '높이', def: 130, min: 40, max: 340 },
    ],
    lid: 'hinge', lidLabel: '뚜껑 열기', lidShowLabel: '뚜껑 표시', tray: false,
    faces: [{ k: 'front', label: '앞면' }, { k: 'top', label: '윗면' }],
    note: '화장품·건기식 기본 단상자 · 지류 2 mm 기준 · 전체 높이는 몸통 기준입니다.',
    uploadNote: '앞면은 몸통 전체, 윗면은 턱 뚜껑 상판에 인쇄됩니다.',
    cam: 1.0,
  },
  {
    id: 'savari', name: '싸바리 박스', sub: '상하짝 + 트레이', preset: 'snow', iso: ISO,
    dims: [
      { k: 'W', label: '가로', def: 220, min: 60, max: 420 },
      { k: 'D', label: '세로', def: 120, min: 40, max: 420 },
      { k: 'H', label: '높이', def: 85, min: 40, max: 320 },
      { k: 'LH', label: '뚜껑 높이', def: 35, min: 10, max: 160 },
    ],
    lid: 'rise', lidLabel: '뚜껑 열기', lidShowLabel: '뚜껑 표시', tray: true,
    faces: [{ k: 'front', label: '앞면' }, { k: 'top', label: '윗면' }],
    note: '지류 두께 2 mm 기준 · 전체 높이는 하짝 + 상짝 합산입니다.',
    uploadNote: '앞면은 상짝·하짝에 한 장의 인쇄물로 이어집니다.',
    cam: 1.0,
  },
  {
    id: 'bottle', name: '원형통 · 보틀', sub: '360° 라벨', preset: 'gloss', iso: ISO,
    dims: [
      { k: 'DIA', label: '지름', def: 75, min: 24, max: 200 },
      { k: 'H', label: '높이', def: 140, min: 50, max: 340 },
      { k: 'CAP', label: '캡 높이', def: 24, min: 8, max: 80 },
    ],
    lid: 'rise', lidLabel: '캡 열기', lidShowLabel: '캡 표시', tray: false,
    faces: [{ k: 'label', label: '둘레 라벨' }, { k: 'cap', label: '캡 윗면' }],
    note: '영양제 통·캔·화장품 보틀 · 라벨은 둘레 전체에 360° 감깁니다. 높이는 캡 포함 전체입니다.',
    uploadNote: '라벨 이미지는 둘레를 한 바퀴 감아 붙습니다(좌우 끝이 만납니다).',
    cam: 1.0,
  },
  {
    id: 'jar', name: '크림 자 (Jar)', sub: '넓은 단지', preset: 'gloss', iso: ISO,
    dims: [
      { k: 'DIA', label: '지름', def: 72, min: 24, max: 180 },
      { k: 'H', label: '높이', def: 58, min: 30, max: 200 },
      { k: 'CAP', label: '캡 높이', def: 18, min: 8, max: 70 },
    ],
    lid: 'rise', lidLabel: '캡 열기', lidShowLabel: '캡 표시', tray: false,
    faces: [{ k: 'label', label: '둘레 라벨' }, { k: 'cap', label: '캡 윗면' }],
    note: '화장품 크림 단지 · 높이는 캡 포함 전체입니다.',
    uploadNote: '둘레 라벨은 몸통을 한 바퀴, 캡 윗면은 원형 그대로 들어갑니다.',
    cam: 1.0,
  },
  {
    id: 'tube', name: '화장품 튜브', sub: '선크림·클렌저', preset: 'gloss', iso: ISO_FRONT,
    dims: [
      { k: 'W', label: '폭', def: 52, min: 24, max: 120 },
      { k: 'H', label: '높이', def: 155, min: 60, max: 320 },
      { k: 'CAP', label: '캡 높이', def: 20, min: 8, max: 60 },
    ],
    lid: 'none', lidLabel: '', lidShowLabel: '', tray: false,
    faces: [{ k: 'front', label: '앞면' }, { k: 'back', label: '뒷면' }],
    note: '아래 원형 캡이 바닥에 닿고 위로 갈수록 넓어지다 상단이 열접착 실링됩니다. 높이는 캡 포함 전체입니다.',
    uploadNote: '앞·뒷면 모두 휘어진 몸통 곡면을 따라 원통으로 감깁니다.',
    cam: 1.0,
  },
  {
    id: 'coffee', name: '원두 파우치', sub: '스탠드업 M방', preset: 'snow', iso: ISO_FRONT,
    dims: [
      { k: 'W', label: '폭', def: 130, min: 60, max: 300 },
      { k: 'H', label: '높이', def: 210, min: 90, max: 400 },
      { k: 'B', label: '바닥폭', def: 70, min: 20, max: 180 },
    ],
    lid: 'none', lidLabel: '', lidShowLabel: '', tray: false,
    faces: [{ k: 'front', label: '앞면' }, { k: 'back', label: '뒷면' }],
    note: '바닥이 서는 스탠드업 커피 파우치 · 상단 지퍼·실링 포함입니다.',
    uploadNote: '앞·뒷면 한 장씩, 상단 지퍼선 아래까지 인쇄됩니다.',
    cam: 1.0,
  },
  {
    id: 'vinyl', name: '3방 비닐 파우치', sub: '밀키트·팩', preset: 'gloss', iso: ISO_FRONT,
    dims: [
      { k: 'W', label: '폭', def: 160, min: 60, max: 340 },
      { k: 'H', label: '높이', def: 220, min: 80, max: 420 },
    ],
    lid: 'none', lidLabel: '', lidShowLabel: '', tray: false,
    faces: [{ k: 'front', label: '앞면' }, { k: 'back', label: '뒷면' }],
    note: '좌·우·상단 3방 열접착 실링 · 유광 비닐 / 은박 재질을 권장합니다.',
    uploadNote: '앞·뒷면 한 장씩, 테두리 실링 안쪽에 인쇄됩니다.',
    cam: 1.0,
  },
  {
    id: 'stick', name: '건기식 스틱', sub: '3방 스틱 포', preset: 'gloss', iso: ISO_FRONT,
    dims: [
      { k: 'W', label: '폭', def: 30, min: 16, max: 90 },
      { k: 'H', label: '높이', def: 125, min: 50, max: 220 },
    ],
    lid: 'none', lidLabel: '', lidShowLabel: '', tray: false,
    faces: [{ k: 'front', label: '앞면' }, { k: 'back', label: '뒷면' }],
    note: '세로로 길쭉한 3방 스틱 포 · 위·아래·측면 실링 포함입니다.',
    uploadNote: '앞·뒷면 한 장씩, 상하 실링 안쪽에 인쇄됩니다.',
    cam: 1.0,
  },
];

const FACE_KIND = { front: 'front', back: 'back', top: 'top', label: 'label', cap: 'cap' };

/* ---------------------------------------------------------- 상태 */
const state = {
  typeId: 'carton',
  dims: {},        // typeId -> { k: value }
  presets: {},     // typeId -> presetId
  uploads: {},     // typeId -> { face: { tex, aspect, name } }
  open: 0, openTarget: 0,
  showLid: true, showTray: true, showDims: false,
  lidMotion: 'none', lidBase: 0, lift: 120,
  view: 'iso',
};

TYPES.forEach(t => {
  state.dims[t.id] = {};
  t.dims.forEach(d => { state.dims[t.id][d.k] = d.def; });
  state.presets[t.id] = t.preset;
  state.uploads[t.id] = {};
});

const typeCfg = () => TYPES.find(t => t.id === state.typeId);
const dims = () => state.dims[state.typeId];
const uploads = () => state.uploads[state.typeId];
const preset = () => PRESETS.find(p => p.id === state.presets[state.typeId]) || PRESETS[0];

/* ---------------------------------------------------------- 유틸 */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* 키프레임 보간: keys = [[t, v], ...] (t 오름차순) */
function keyed(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const u = (t - t0) / Math.max(1e-6, t1 - t0);
      return v0 + (v1 - v0) * (u * u * (3 - 2 * u));
    }
  }
  return last[1];
}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

const measureCtx = document.createElement('canvas').getContext('2d');

function trackedWidth(ctx, text, font, spacing) {
  ctx.font = font;
  const chars = Array.from(text);
  const w = chars.reduce((a, c) => a + ctx.measureText(c).width, 0);
  return w + spacing * Math.max(0, chars.length - 1);
}

function fitSize(ctx, text, maxW, family, weight, spacingRatio, startSize) {
  let size = startSize;
  for (let i = 0; i < 30; i++) {
    const font = `${weight} ${size}px ${family}`;
    if (trackedWidth(ctx, text, font, size * spacingRatio) <= maxW) break;
    size *= 0.94;
  }
  return size;
}

function drawTracked(ctx, text, cx, cy, font, spacing, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const chars = Array.from(text);
  const widths = chars.map(c => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, cy);
    x += widths[i] + spacing;
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* 아주 옅은 종이 결 (한 번만 생성) */
let grainCanvas = null;
function getGrain() {
  if (grainCanvas) return grainCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = 220;
  const x = c.getContext('2d');
  const img = x.createImageData(220, 220);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.random() * 110;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 5 + Math.random() * 15;
  }
  x.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}

/* 접지 그림자용 부드러운 원형 그라데이션 */
function makeContactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 14, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.10)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return c;
}

/* ---------------------------------------------------------- 렌더러 / 씬 */
const viewerEl = $('viewer');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const canvas = renderer.domElement;
canvas.setAttribute('aria-label', 'RUENDI 3D 패키지 목업 뷰어');
viewerEl.appendChild(canvas);

const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 1, 30000);
camera.position.set(430, 330, 560);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = 0.85;
controls.zoomSpeed = 0.9;
controls.panSpeed = 0.7;
controls.minDistance = 60;
controls.maxDistance = 5000;
// 상하좌우 완전 360도 회전: 수평선(π/2) 제한을 풀어 밑면까지 볼 수 있게 한다.
// 정확히 π는 카메라 up 벡터와 정면이 겹쳐 시점이 튀므로 0.02rad만 남긴다.
controls.minPolarAngle = 0;
controls.maxPolarAngle = Math.PI - 0.02;
controls.target.set(0, 40, 0);

/* --- 조명 --- */
const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d0c2, 0.9);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfffdf8, 1.75);
key.position.set(300, 820, 380);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 4000;
key.shadow.camera.left = -620;
key.shadow.camera.right = 620;
key.shadow.camera.top = 700;
key.shadow.camera.bottom = -620;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 1.1;
key.shadow.radius = 2;
scene.add(key);

const fillLight = new THREE.DirectionalLight(0xf2ece0, 0.55);
fillLight.position.set(-460, 240, -340);
scene.add(fillLight);

const rim = new THREE.DirectionalLight(0xffffff, 0.35);
rim.position.set(120, 120, -520);
scene.add(rim);

/* 밑면 보조광: 360도 회전해 아래에서 볼 때 밑판이 검게 죽지 않도록 약하게 채운다 */
const bottomFill = new THREE.DirectionalLight(0xfff4e6, 0.62);
bottomFill.position.set(-120, -760, 300);
scene.add(bottomFill);

const bottomFill2 = new THREE.DirectionalLight(0xf6f8ff, 0.3);
bottomFill2.position.set(240, -420, -320);
scene.add(bottomFill2);

/* 바닥 그림자 */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(12000, 12000),
  new THREE.ShadowMaterial({ color: 0x2a241c, opacity: 0.12, side: THREE.FrontSide })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = FLOOR_Y;
ground.receiveShadow = true;
scene.add(ground);

/* 은은한 환경 반사 */
try {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
} catch (e) {
  console.warn('환경맵을 건너뜁니다:', e && e.message);
}

/* ---------------------------------------------------------- 모델 그룹 */
const root = new THREE.Group();
scene.add(root);

const bodyGroup = new THREE.Group();
const lidGroup = new THREE.Group();
const dimGroup = new THREE.Group();
dimGroup.visible = false;
root.add(bodyGroup, lidGroup, dimGroup);

let disposePool = [];
const track = (o) => { disposePool.push(o); return o; };

function clearChildren(g) {
  while (g.children.length) g.remove(g.children[0]);
}

/* ---------------------------------------------------------- 인쇄 그래픽 생성 */
const SERIF = 'Georgia, "Times New Roman", "Songti SC", serif';
const SANS = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

function makeDesign(kind, wMm, hMm) {
  const p = preset();
  const aspect = clamp(wMm / Math.max(1, hMm), 0.06, 14);
  let W, H;
  if (aspect >= 1) { W = 1024; H = clamp(Math.round(1024 / aspect), 96, 1024); }
  else { H = 1024; W = clamp(Math.round(1024 * aspect), 96, 1024); }

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = p.css;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 0.3;
  ctx.drawImage(getGrain(), 0, 0, W, H);
  ctx.globalAlpha = 1;

  if (kind === 'plain') return cv;
  const ink = p.ink;

  const wordmark = (cx, cy, maxW, color, sub, subColor) => {
    const bigStart = Math.min(H * 0.30, W * 0.16);
    const big = fitSize(ctx, 'RUENDI', maxW, SERIF, '600', 0.30, bigStart);
    drawTracked(ctx, 'RUENDI', cx, cy, `600 ${big}px ${SERIF}`, big * 0.30, color);
    if (sub) {
      const ruleY = cy + big * 0.62;
      const rw = Math.min(maxW * 0.34, big * 3.2);
      ctx.strokeStyle = hexA(color, 0.3);
      ctx.lineWidth = Math.max(1, big * 0.018);
      ctx.beginPath();
      ctx.moveTo(cx - rw / 2, ruleY);
      ctx.lineTo(cx + rw / 2, ruleY);
      ctx.stroke();
      const subSize = fitSize(ctx, sub, maxW * 0.8, SANS, '500', 0.46, Math.max(9, big * 0.3));
      drawTracked(ctx, sub, cx, ruleY + Math.max(12, big * 0.42), `500 ${subSize}px ${SANS}`, subSize * 0.46, subColor || hexA(ink, 0.72));
    }
  };

  /* 글자 대신 쓰는 얇은 정보선(뒷면 목업) */
  const textLines = (x, y, w, count, gap, seed) => {
    let r = seed;
    for (let i = 0; i < count; i++) {
      r = (r * 9301 + 49297) % 233280;
      const rr = r / 233280;
      const lw = w * (0.55 + rr * 0.45);
      const lh = Math.max(1.5, H * 0.006);
      ctx.fillStyle = hexA(ink, 0.16 + rr * 0.08);
      roundRect(ctx, x, y + i * gap, lw, lh, lh / 2);
      ctx.fill();
    }
  };

  const barcode = (x, y, w, h) => {
    ctx.fillStyle = hexA(ink, 0.55);
    let cx = x;
    let r = 7;
    while (cx < x + w) {
      r = (r * 9301 + 49297) % 233280;
      const bw = Math.max(1.2, (w / 46) * (0.4 + (r / 233280)));
      ctx.fillRect(cx, y, bw, h);
      cx += bw + Math.max(1.4, w / 70);
    }
  };

  if (kind === 'top') {
    const pad = Math.round(Math.min(W, H) * 0.058);
    ctx.strokeStyle = hexA(ink, 0.20);
    ctx.lineWidth = Math.max(1.4, Math.min(W, H) * 0.0035);
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    const tk = Math.round(Math.min(W, H) * 0.028);
    ctx.lineWidth = Math.max(1.4, Math.min(W, H) * 0.004);
    ctx.strokeStyle = hexA(ink, 0.35);
    const corners = [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]];
    corners.forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * tk, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * tk);
      ctx.stroke();
    });
    wordmark(W / 2, H * 0.46, W * 0.6, ink, null);
    return cv;
  }

  if (kind === 'cap') {
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) * 0.5;
    ctx.strokeStyle = hexA(ink, 0.22);
    ctx.lineWidth = Math.max(1.2, R * 0.012);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.78, 0, TAU);
    ctx.stroke();
    const big = fitSize(ctx, 'RUENDI', R * 0.9, SERIF, '600', 0.3, R * 0.24);
    drawTracked(ctx, 'RUENDI', cx, cy - R * 0.02, `600 ${big}px ${SERIF}`, big * 0.3, ink);
    const sub = fitSize(ctx, 'PACKAGE DESIGN STUDIO', R * 0.66, SANS, '500', 0.42, R * 0.085);
    drawTracked(ctx, 'PACKAGE DESIGN STUDIO', cx, cy + R * 0.2, `500 ${sub}px ${SANS}`, sub * 0.42, hexA(ink, 0.6));
    return cv;
  }

  if (kind === 'label') {
    /* 둘레를 한 바퀴 감는 라벨: 정면(u=0) 중앙에 워드마크, 뒷면(u=0.5)에 정보면 */
    wordmark(0, H * 0.46, W * 0.34, ink, 'PACKAGE DESIGN STUDIO');
    wordmark(W, H * 0.46, W * 0.34, ink, 'PACKAGE DESIGN STUDIO');
    const bx = W * 0.5;
    drawTracked(ctx, 'RUENDI', bx, H * 0.2, `600 ${Math.max(9, H * 0.075)}px ${SERIF}`, H * 0.026, ink);
    textLines(bx - W * 0.13, H * 0.34, W * 0.26, 7, H * 0.072, 11);
    barcode(bx - W * 0.1, H * 0.78, W * 0.2, H * 0.13);
    [W * 0.25, W * 0.75].forEach(x => {
      ctx.strokeStyle = hexA(ink, 0.14);
      ctx.lineWidth = Math.max(1, W * 0.0015);
      ctx.beginPath();
      ctx.moveTo(x, H * 0.12);
      ctx.lineTo(x, H * 0.88);
      ctx.stroke();
    });
    return cv;
  }

  if (kind === 'back') {
    const padX = W * 0.1;
    drawTracked(ctx, 'RUENDI', W / 2, H * 0.10, `600 ${Math.max(10, Math.min(W, H) * 0.055)}px ${SERIF}`, Math.min(W, H) * 0.016, ink);
    textLines(padX, H * 0.20, W - padX * 2, 9, H * 0.062, 5);
    barcode(W * 0.62, H * 0.78, W * 0.26, H * 0.12);
    textLines(W * 0.1, H * 0.80, W * 0.36, 3, H * 0.045, 21);
    return cv;
  }

  /* 기본 = 앞면 */
  wordmark(W / 2, H * 0.44, W * 0.72, ink, 'PACKAGE DESIGN STUDIO');
  return cv;
}

/* 디자인 텍스처 캐시 (슬라이더 드래그 중 재생성·VRAM 누적 방지) */
const designCache = new Map();
function designTexture(kind, wMm, hMm) {
  const qw = Math.max(2, Math.round(wMm / 3) * 3);
  const qh = Math.max(2, Math.round(hMm / 3) * 3);
  const key = `${kind}|${qw}x${qh}|${state.presets[state.typeId]}`;
  let tex = designCache.get(key);
  if (!tex) {
    const cv = makeDesign(kind, qw, qh);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    if (designCache.size > 48) {
      const oldest = designCache.keys().next().value;
      const old = designCache.get(oldest);
      designCache.delete(oldest);
      try { old.dispose(); } catch (e) { /* noop */ }
    }
    designCache.set(key, tex);
  }
  return tex;
}

/* 업로드 이미지를 면 비율에 맞춰 잘라 채우기(cover) */
function coverFit(tex, aspect) {
  tex.center.set(0.5, 0.5);
  const a = (tex.image.width || 1) / (tex.image.height || 1);
  if (a > aspect) {
    const r = aspect / a;
    tex.repeat.set(r, 1);
    tex.offset.set((1 - r) / 2, 0);
  } else {
    const r = a / aspect;
    tex.repeat.set(1, r);
    tex.offset.set(0, (1 - r) / 2);
  }
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/* 면 텍스처: 업로드가 있으면 그 이미지, 없으면 샘플 그래픽 */
function faceTex(face, wMm, hMm) {
  const up = uploads()[face];
  if (up) {
    const t = track(up.tex.clone());
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    coverFit(t, wMm / Math.max(1, hMm));
    return t;
  }
  return designTexture(FACE_KIND[face] || 'front', wMm, hMm);
}

/* ---------------------------------------------------------- 재질 */
let M = null;
function buildMaterials() {
  const p = preset();
  const base = new THREE.Color(p.css);
  const outer = track(new THREE.MeshStandardMaterial({
    color: base, roughness: p.rough, metalness: p.metal, envMapIntensity: p.env,
  }));
  const innerC = base.clone();
  if (p.id === 'black') innerC.multiplyScalar(1.85);
  else if (p.id === 'navy') innerC.multiplyScalar(1.55);
  else if (p.metal > 0.5) innerC.lerp(new THREE.Color(0xffffff), 0.42);
  else innerC.multiplyScalar(0.9);
  const inner = track(new THREE.MeshStandardMaterial({
    color: innerC, roughness: 0.98, metalness: 0, envMapIntensity: 0.2, side: THREE.DoubleSide,
  }));
  const foam = track(new THREE.MeshStandardMaterial({ color: 0xe2d9c7, roughness: 1, metalness: 0, envMapIntensity: 0.18 }));
  const flat = track(new THREE.MeshStandardMaterial({
    color: base, roughness: p.rough, metalness: p.metal, envMapIntensity: p.env, side: THREE.DoubleSide,
  }));
  const sealC = p.metal > 0.5 ? base.clone().lerp(new THREE.Color(0xffffff), 0.22) : base.clone().lerp(new THREE.Color(0xffffff), 0.16);
  const seal = track(new THREE.MeshStandardMaterial({
    color: sealC, roughness: clamp(p.rough * 0.8, 0.14, 0.9), metalness: p.metal * 0.6, envMapIntensity: p.env,
  }));
  const print = (tex) => track(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: clamp(p.rough * 0.85, 0.14, 0.95),
    metalness: p.metal * 0.22,
    envMapIntensity: p.env * 0.95,
  }));
  return { outer, inner, foam, seal, print, flat, p };
}

/* ---------------------------------------------------------- 지오메트리 헬퍼 */
function paramMesh(fn, uSeg, vSeg) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= vSeg; j++) {
    for (let i = 0; i <= uSeg; i++) {
      const p = fn(i / uSeg, j / vSeg);
      pos.push(p.x, p.y, p.z);
      uv.push(i / uSeg, j / vSeg);
    }
  }
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * (uSeg + 1) + i, b = a + 1, c = a + uSeg + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* 초타원 단면 위의 점 (th=0 → +z 정면) */
function superPoint(a, b, n, th) {
  const s = Math.sin(th), c = Math.cos(th);
  const e = 2 / Math.max(1.2, n);
  return {
    x: a * Math.sign(s) * Math.pow(Math.abs(s), e),
    z: b * Math.sign(c) * Math.pow(Math.abs(c), e),
  };
}

/* 초타원 단면에서 x에 대응하는 z (|x/a|^n + |z/b|^n = 1) */
function superZFromX(a, b, n, x) {
  const u = Math.min(1, Math.abs(x) / Math.max(1e-6, a));
  return b * Math.pow(Math.max(0, 1 - Math.pow(u, n)), 1 / n);
}

/* 곡면 인쇄 패널: x를 물리 폭에 비례해 매핑해 실물 인쇄 스케일과 맞춘다.
   side = +1 (앞면) / -1 (뒷면) */
function curvedPanel(y0, y1, halfFrac, side, tex, sectionFn, n, off = 0.3) {
  const g = track(paramMesh((u, v) => {
    const y = y0 + (y1 - y0) * v;
    const s = sectionFn(y);
    const xa = s.a * halfFrac;
    const x = side * (-xa + 2 * xa * u);
    const z = side * superZFromX(s.a, s.b, n, x);
    const k = 1 + off / Math.max(4, Math.max(s.a, s.b));
    return new THREE.Vector3(x * k, y, z * k);
  }, 28, 24));
  const m = new THREE.Mesh(g, M.print(tex));
  m.receiveShadow = true;
  return m;
}

/* 단면을 쌓아 만든 원통 셸 */
function ringLoft(seg, vSeg, secFn) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= vSeg; j++) {
    const t = j / vSeg;
    const s = secFn(t);
    const n = s.n || 2;
    for (let i = 0; i <= seg; i++) {
      const th = (i / seg) * TAU;
      const p = superPoint(s.a, s.b, n, th);
      pos.push(p.x, s.y, p.z);
      uv.push(i / seg, t);
    }
  }
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function discMesh(a, b, n, y, mat, seg = 48) {
  const pos = [0, y, 0], uv = [0.5, 0.5], idx = [];
  for (let i = 0; i <= seg; i++) {
    const p = superPoint(a, b, n, (i / seg) * TAU);
    pos.push(p.x, y, p.z);
    uv.push(0.5 + p.x / (2 * a || 1) * 0.5, 0.5 + p.z / (2 * b || 1) * 0.5);
  }
  for (let i = 0; i < seg; i++) idx.push(0, i + 1, i + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(track(g), mat);
  m.receiveShadow = true;
  return m;
}

function addBox(group, w, h, d, x, y, z, mat) {
  const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function printPlane(w, h, tex) {
  const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), M.print(tex));
  mesh.receiveShadow = true;
  return mesh;
}

function addContactShadow(w, d, y = 0.12) {
  const shTex = track(new THREE.CanvasTexture(makeContactShadow()));
  shTex.colorSpace = THREE.SRGBColorSpace;
  const mat = track(new THREE.MeshBasicMaterial({
    map: shTex, transparent: true, opacity: 0.5, depthWrite: false, color: 0x3a3026,
    side: THREE.FrontSide,
  }));
  const sh = new THREE.Mesh(track(new THREE.PlaneGeometry(w * 1.9, d * 1.9)), mat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = y;
  sh.renderOrder = -1;
  bodyGroup.add(sh);
}

/* ---------------------------------------------------------- 1. 단상자 (B형 턱박스) */
function buildCarton(d) {
  const W = d.W, D = d.D, H = d.H, t = PAPER_T;
  const tongueH = clamp(H * 0.13, 10, 22);

  // 몸통: 바닥 + 4벽 (윗면 열림)
  addBox(bodyGroup, W, t, D, 0, t / 2, 0, M.outer);
  addBox(bodyGroup, W, H - t, t, 0, (H + t) / 2, D / 2 - t / 2, M.outer);
  addBox(bodyGroup, W, H - t, t, 0, (H + t) / 2, -D / 2 + t / 2, M.outer);
  addBox(bodyGroup, t, H - t, Math.max(1, D - 2 * t), -W / 2 + t / 2, (H + t) / 2, 0, M.outer);
  addBox(bodyGroup, t, H - t, Math.max(1, D - 2 * t), W / 2 - t / 2, (H + t) / 2, 0, M.outer);

  // 앞면 인쇄 (몸통 전체)
  const front = printPlane(W, H, faceTex('front', W, H));
  front.position.set(0, H / 2, D / 2 + 0.35);
  bodyGroup.add(front);

  // 상단 턱 뚜껑: 뒤쪽 힌지 기준으로 회전
  const pivot = new THREE.Group();
  pivot.position.set(0, H, -D / 2);
  lidGroup.add(pivot);

  addBox(pivot, W, t, D, 0, t / 2, D / 2, M.outer);
  // 윗면 인쇄
  const top = printPlane(W - 0.2, D - 0.2, faceTex('top', W, D));
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, t + 0.35, D / 2);
  pivot.add(top);
  // 앞쪽 턱(잠금 날개)
  addBox(pivot, W - 4, tongueH, 1.6, 0, t - tongueH / 2, D + 1.2, M.outer);

  state.lidMotion = 'hinge';
  state.lidBase = 0;
  state.lift = clamp(D * 0.95, 60, 260);
  state.applyOpen = (o) => { pivot.rotation.x = -o * 1.85; };

  buildDimsBox(d, false);
  addContactShadow(W, D);
}

/* ---------------------------------------------------------- 2. 싸바리 박스 */
function buildSavari(d) {
  const W = d.W, D = d.D, t = PAPER_T;
  const MIN_BODY = 15;
  const lidH = clamp(d.LH, 14, d.H - MIN_BODY);
  const bodyH = d.H - lidH;
  state.lidBase = bodyH;
  state.lift = Math.max(90, bodyH * 1.25 + 60);

  const bodyFrontH = bodyH - t;
  const lidBandH = Math.max(8, lidH - t);

  // 앞면 전체(상짝+하짝)에 한 장의 인쇄물이 이어지도록 나눠 붙임
  const frontTex = faceTex('front', W, bodyFrontH + lidBandH);
  let bodyFrontTex, lidBandTex;
  if (uploads().front) {
    const base = frontTex;
    const totalH = Math.max(1, bodyFrontH + lidBandH);
    const lidShare = lidBandH / totalH;
    const mkPart = (vStart, vLen) => {
      const t2 = track(base.clone());
      t2.colorSpace = THREE.SRGBColorSpace;
      t2.anisotropy = maxAniso;
      t2.wrapS = t2.wrapT = THREE.ClampToEdgeWrapping;
      t2.repeat.set(base.repeat.x, base.repeat.y * vLen);
      t2.offset.set(base.offset.x, base.offset.y + base.repeat.y * vStart);
      t2.needsUpdate = true;
      return t2;
    };
    bodyFrontTex = mkPart(0, 1 - lidShare);
    lidBandTex = mkPart(1 - lidShare, lidShare);
  } else {
    bodyFrontTex = designTexture('front', W, bodyFrontH);
    lidBandTex = designTexture('plain', W, lidBandH);
  }

  /* ===== 하짝 (본체) ===== */
  const wallH = bodyH - t;
  const wallY = t + wallH / 2;

  addBox(bodyGroup, W, t, D, 0, t / 2, 0, M.outer);                                           // 바닥
  addBox(bodyGroup, W, wallH, t, 0, wallY, D / 2 - t / 2, M.outer);                            // 앞벽
  addBox(bodyGroup, W, wallH, t, 0, wallY, -D / 2 + t / 2, M.outer);                           // 뒷벽
  addBox(bodyGroup, t, wallH, Math.max(1, D - 2 * t), -W / 2 + t / 2, wallY, 0, M.outer);      // 좌벽
  addBox(bodyGroup, t, wallH, Math.max(1, D - 2 * t), W / 2 - t / 2, wallY, 0, M.outer);       // 우벽

  const frontBody = printPlane(W, bodyH, bodyFrontTex);
  frontBody.position.set(0, bodyH / 2, D / 2 + 0.35);
  bodyGroup.add(frontBody);

  /* ===== 내부 트레이(완충재) ===== */
  if (state.showTray) {
    const Wi = Math.max(4, W - 2 * t - 4);
    const Di = Math.max(4, D - 2 * t - 4);
    const trayBaseH = clamp(bodyH * 0.26, 8, 20);
    const trayWallH = clamp(bodyH * 0.30, 8, 24);
    addBox(bodyGroup, Wi, trayBaseH, Di, 0, t + trayBaseH / 2, 0, M.foam);
    const divH = trayWallH;
    const divY = t + trayBaseH + divH / 2;
    const gap = clamp(Di / 3, 20, 90);
    [-gap / 2, gap / 2].forEach(z => {
      addBox(bodyGroup, Math.max(2, Wi - 2), divH, 3.2, 0, divY, z, M.foam);
    });
    const ribT = 2.6;
    addBox(bodyGroup, ribT, divH * 0.8, Di, -Wi / 2 + ribT / 2, t + trayBaseH + divH * 0.4, 0, M.foam);
    addBox(bodyGroup, ribT, divH * 0.8, Di, Wi / 2 - ribT / 2, t + trayBaseH + divH * 0.4, 0, M.foam);
  }

  /* ===== 상짝 (뚜껑) ===== */
  const lidWallH = lidH - t;
  const lidWallY = lidWallH / 2;

  addBox(lidGroup, W, t, D, 0, lidH - t / 2, 0, M.outer);                                     // 상판
  addBox(lidGroup, W, lidWallH, t, 0, lidWallY, D / 2 - t / 2, M.outer);                      // 앞벽
  addBox(lidGroup, W, lidWallH, t, 0, lidWallY, -D / 2 + t / 2, M.outer);                     // 뒷벽
  addBox(lidGroup, t, lidWallH, Math.max(1, D - 2 * t), -W / 2 + t / 2, lidWallY, 0, M.outer);
  addBox(lidGroup, t, lidWallH, Math.max(1, D - 2 * t), W / 2 - t / 2, lidWallY, 0, M.outer);

  const topTex = faceTex('top', W, D);
  const lidTop = printPlane(W - 0.2, D - 0.2, topTex);
  lidTop.rotation.x = -Math.PI / 2;
  lidTop.position.set(0, lidH + 0.35, 0);
  lidGroup.add(lidTop);

  const lidBand = printPlane(W, lidWallH, lidBandTex);
  lidBand.position.set(0, lidWallY, D / 2 + 0.35);
  lidGroup.add(lidBand);

  state.lidMotion = 'rise';
  state.applyOpen = (o) => { lidGroup.position.y = bodyH + o * state.lift; };

  buildDimsBox(d, true);
  addContactShadow(W, D);
}

/* ---------------------------------------------------------- 3·4. 원형통 / 크림 자 */
function buildVessel(d, kind) {
  const R = d.DIA / 2;
  const capH = clamp(d.CAP, 8, d.H * 0.45);
  const bodyH = Math.max(10, d.H - capH);
  const isJar = kind === 'jar';
  const shoulderH = isJar ? 0 : Math.min(bodyH * 0.16, R * 0.55);
  const straightH = bodyH - shoulderH;
  const capR = R * (isJar ? 1.035 : 1.012);

  // 몸통 (어깨 포함)
  const secs = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * bodyH;
    let a = R;
    if (shoulderH > 0 && y > straightH) {
      const u = (y - straightH) / shoulderH;
      a = R * (1 - 0.20 * (u * u * (3 - 2 * u)));
    }
    secs.push({ y, a, b: a, n: 2 });
  }
  const bodyMesh = new THREE.Mesh(track(ringLoft(72, steps, (t) => {
    const i = Math.round(t * steps);
    return secs[i];
  })), M.outer);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // 바닥
  const bottom = discMesh(R, R, 2, 0.02, M.flat, 72);
  bodyGroup.add(bottom);

  // 목(어깨 윗면) - 캡을 열면 보이는 입구
  if (!isJar) {
    const neck = discMesh(R * 0.80, R * 0.80, 2, bodyH + 0.3, M.inner, 64);
    bodyGroup.add(neck);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(R * 0.80, Math.max(0.8, R * 0.035), 8, 64)), M.outer);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = bodyH;
    bodyGroup.add(ring);
  } else {
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(R * 0.99, Math.max(0.8, R * 0.03), 8, 72)), M.outer);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = bodyH - 0.3;
    bodyGroup.add(rim);
    const mouth = discMesh(R * 0.94, R * 0.94, 2, bodyH - 0.2, M.inner, 64);
    bodyGroup.add(mouth);
  }

  // 둘레 라벨 (360° UV) — 기본 시점(등각)에서 워드마크가 정면에 오도록 돌려 둔다
  const labelBottom = bodyH * (isJar ? 0.10 : 0.08);
  const labelTop = isJar ? bodyH * 0.94 : Math.min(bodyH * 0.9, straightH * 0.94);
  const labelH = Math.max(8, labelTop - labelBottom);
  const circ = Math.PI * d.DIA;
  const labelTex = faceTex('label', circ, labelH);
  const label = new THREE.Mesh(
    track(new THREE.CylinderGeometry(R + 0.4, R + 0.4, labelH, 96, 1, true)),
    M.print(labelTex)
  );
  label.position.y = labelBottom + labelH / 2;
  label.rotation.y = 0.76;
  label.receiveShadow = true;
  bodyGroup.add(label);

  // 캡
  const capGroup = new THREE.Group();
  lidGroup.add(capGroup);
  const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(capR, capR * 0.995, capH, 96, 1, false)), M.outer);
  cap.position.y = capH / 2;
  cap.castShadow = true;
  cap.receiveShadow = true;
  capGroup.add(cap);

  // 캡 측면 홈
  const groove = new THREE.Mesh(
    track(new THREE.TorusGeometry(capR * 1.002, Math.max(0.7, capH * 0.035), 6, 96)),
    M.inner
  );
  groove.rotation.x = Math.PI / 2;
  groove.position.y = capH * 0.16;
  capGroup.add(groove);

  // 캡 윗면 디자인
  const capTex = faceTex('cap', d.DIA, d.DIA);
  const capTop = new THREE.Mesh(track(new THREE.CircleGeometry(capR * 0.94, 72)), M.print(capTex));
  capTop.rotation.x = -Math.PI / 2;
  capTop.position.y = capH + 0.3;
  capGroup.add(capTop);

  lidGroup.position.y = bodyH;
  state.lidMotion = 'rise';
  state.lidBase = bodyH;
  state.lift = Math.max(70, capH * 2.4 + 30);
  state.applyOpen = (o) => { lidGroup.position.y = bodyH + o * state.lift; };

  buildDimsCyl(d, capH, bodyH);
  addContactShadow(d.DIA, d.DIA);
}

/* ---------------------------------------------------------- 5. 화장품 튜브 */
function buildTube(d) {
  const W = d.W, H = d.H;
  const capH = clamp(d.CAP, 8, H * 0.32);
  const capR = W * 0.30;
  const bodyH = Math.max(20, H - capH - 7);   // 실링부 제외 몸통
  const bodyBase = capH;                       // 몸통 시작 y

  // 아래 캡 지름에서 시작해 어깨가 짧게 퍼진 뒤, 상단은 납작하게 오므려 진다
  const profA = [[0, 0.305], [0.02, 0.40], [0.05, 0.47], [0.09, 0.50], [0.60, 0.50], [0.80, 0.495], [0.90, 0.48], [1, 0.46]];
  const profB = [[0, 0.30], [0.03, 0.27], [0.08, 0.255], [0.18, 0.27], [0.40, 0.29], [0.62, 0.295], [0.80, 0.26], [0.90, 0.165], [0.96, 0.075], [1, 0.035]];

  const at = (t) => ({ a: W * keyed(profA, t), b: W * keyed(profB, t) });

  const body = new THREE.Mesh(track(ringLoft(64, 28, (t) => {
    const s = at(t);
    return { y: bodyBase + t * bodyH, a: s.a, b: s.b, n: 2.8 };
  })), M.outer);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyGroup.add(body);

  // 상단 열접착 실링
  const sealH = 8;
  const sealW = W * 0.95;
  addBox(bodyGroup, sealW, sealH, 3.6, 0, H - sealH / 2 + 0.6, 0, M.seal);
  addBox(bodyGroup, sealW * 0.97, 1.4, 5.2, 0, H + 0.2, 0, M.seal);

  // 아래 캡
  const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(capR, capR * 0.97, capH, 64, 1, false)), M.outer);
  cap.position.y = capH / 2;
  cap.castShadow = true;
  cap.receiveShadow = true;
  lidGroup.add(cap);
  const capRing = new THREE.Mesh(track(new THREE.TorusGeometry(capR * 1.001, Math.max(0.7, capH * 0.05), 6, 64)), M.inner);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = capH * 0.2;
  lidGroup.add(capRing);

  // 앞·뒷면 인쇄 (곡면을 따라, 실물 인쇄 폭 비율 그대로)
  const y0 = capH + W * 0.14;
  const y1 = H - sealH - 1;
  const yMid = (y0 + y1) / 2;
  const secY = (y) => {
    const t = clamp((y - bodyBase) / bodyH, 0, 1);
    return at(t);
  };
  const arcW = 2 * secY(yMid).a * 0.92;
  const frontTex = faceTex('front', arcW, y1 - y0);
  const backTex = faceTex('back', arcW, y1 - y0);

  bodyGroup.add(curvedPanel(y0, y1, 0.92, 1, frontTex, secY, 2.8));
  bodyGroup.add(curvedPanel(y0, y1, 0.92, -1, backTex, secY, 2.8));
  bodyGroup.add(discMesh(at(1).a * 0.98, Math.max(0.9, at(1).b), 2.8, H - 0.15, M.flat, 48));

  state.lidMotion = 'none';
  state.lidBase = 0;
  state.lift = 60;
  state.applyOpen = () => {};

  buildDimsSoft(d, W * 0.295, 'tube');
  addContactShadow(W, W * 0.6);
}

/* ---------------------------------------------------------- 6·7·8. 소프트 파우치 */
function buildSoftPouch(d, kind) {
  const W = d.W, H = d.H;
  const isCoffee = kind === 'coffee';
  const depth = isCoffee ? d.B : (kind === 'vinyl' ? 26 : 9);
  const halfD = depth / 2;

  const profA = isCoffee
    ? [[0, 0.88], [0.05, 0.96], [0.15, 1.0], [0.45, 1.0], [0.72, 0.985], [0.86, 0.955], [0.94, 0.93], [1, 0.92]]
    : kind === 'vinyl'
      ? [[0, 0.92], [0.06, 0.97], [0.2, 1.0], [0.72, 1.0], [0.88, 0.98], [1, 0.955]]
      : [[0, 0.94], [0.05, 0.99], [0.25, 1.0], [0.80, 1.0], [0.95, 0.985], [1, 0.97]];
  const profB = isCoffee
    ? [[0, 0.94], [0.06, 1.06], [0.14, 1.12], [0.30, 1.13], [0.50, 1.06], [0.66, 0.85], [0.76, 0.55], [0.84, 0.28], [0.90, 0.12], [0.96, 0.07], [1, 0.05]]
    : kind === 'vinyl'
      ? [[0, 0.62], [0.08, 0.80], [0.20, 0.95], [0.40, 1.0], [0.60, 0.95], [0.78, 0.70], [0.90, 0.38], [1, 0.15]]
      : [[0, 0.30], [0.07, 0.72], [0.18, 0.95], [0.35, 1.0], [0.62, 1.0], [0.82, 0.86], [0.92, 0.55], [1, 0.26]];
  const n = isCoffee ? 3.6 : kind === 'vinyl' ? 3.2 : 2.8;

  const at = (t) => ({ a: (W / 2) * keyed(profA, t), b: halfD * keyed(profB, t) });

  // 몸통 셸
  const body = new THREE.Mesh(track(ringLoft(72, 30, (t) => {
    const s = at(t);
    return { y: t * H, a: s.a, b: s.b, n };
  })), M.outer);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyGroup.add(body);

  // 바닥
  const s0 = at(0);
  bodyGroup.add(discMesh(s0.a, s0.b, n, 0.05, M.flat, 64));

  // 앞·뒷면 인쇄 (곡면 패널)
  const sealH = isCoffee ? 20 : (kind === 'vinyl' ? 10 : 12);
  const y0 = 4;
  const y1 = H - (isCoffee ? sealH * 0.55 : sealH * 0.45);
  const secY = (y) => at(clamp(y / H, 0, 1));
  const yMid = (y0 + y1) / 2;
  const arcW = 2 * secY(yMid).a * 0.94;
  const fTex = faceTex('front', arcW, y1 - y0);
  const bTex = faceTex('back', arcW, y1 - y0);

  bodyGroup.add(curvedPanel(y0, y1, 0.94, 1, fTex, secY, n));
  bodyGroup.add(curvedPanel(y0, y1, 0.94, -1, bTex, secY, n));
  bodyGroup.add(discMesh(at(1).a * 0.985, Math.max(0.8, at(1).b), n, H - 0.15, M.flat, 48));

  // 상단 실링 (+ 지퍼)
  const topB = at(1).b;
  const sealW = Math.min(W * 0.99, at(1).a * 2 * 1.002);
  addBox(bodyGroup, sealW, sealH, Math.max(2.4, at(1).b * 2 + 0.8), 0, H - sealH / 2, 0, M.seal);
  if (isCoffee) {
    addBox(bodyGroup, sealW * 0.96, 3.4, Math.max(3.0, at(0.93).b * 2 + 2.2), 0, H - sealH - 6, 0, M.inner);
  }

  // 측면 실링
  if (!isCoffee) {
    const sideW = kind === 'vinyl' ? 8 : 4.5;
    const sh = H - sealH - (kind === 'stick' ? 8 : 4);
    addBox(bodyGroup, sideW, sh, 3.0, -(W / 2 - sideW / 2 + 0.3), sealH / 2 + sh / 2, 0, M.seal);
    addBox(bodyGroup, sideW, sh, 3.0, W / 2 - sideW / 2 + 0.3, sealH / 2 + sh / 2, 0, M.seal);
  }
  if (kind === 'stick') {
    addBox(bodyGroup, W * 0.975, 8, Math.max(2.4, at(0).b * 2 + 0.8), 0, 4.5, 0, M.seal);
  }

  state.lidMotion = 'none';
  state.lidBase = 0;
  state.lift = 60;
  state.applyOpen = () => {};

  buildDimsSoft(d, isCoffee ? d.B / 2 : halfD, kind, isCoffee ? d.B : depth);
  addContactShadow(W, Math.max(depth, 24));
}

/* ---------------------------------------------------------- 모델 빌드 라우터 */
function buildModel() {
  M = buildMaterials();
  const cfg = typeCfg();
  const d = dims();

  if (state.typeId === 'carton') buildCarton(d);
  else if (state.typeId === 'savari') buildSavari(d);
  else if (state.typeId === 'bottle') buildVessel(d, 'bottle');
  else if (state.typeId === 'jar') buildVessel(d, 'jar');
  else if (state.typeId === 'tube') buildTube(d);
  else if (state.typeId === 'coffee') buildSoftPouch(d, 'coffee');
  else if (state.typeId === 'vinyl') buildSoftPouch(d, 'vinyl');
  else if (state.typeId === 'stick') buildSoftPouch(d, 'stick');

  dimGroup.visible = state.showDims;
  lidGroup.visible = state.showLid;
  // 타입 전환 시 이전 용기의 뚜껑 위치가 남지 않도록 초기화한 뒤 현재 타입의 열림 상태를 적용
  lidGroup.position.y = 0;
  if (state.applyOpen) state.applyOpen(state.open);
}

/* ---------------------------------------------------------- 치수선 */
function dimTools(scaleRef) {
  const red = 0xd2352a;
  const dash = Math.max(3, Math.min(6, scaleRef * 0.035));
  const dashMat = track(new THREE.LineDashedMaterial({
    color: red, dashSize: dash, gapSize: dash * 0.7, transparent: true, opacity: 0.95,
  }));
  const guideMat = track(new THREE.LineBasicMaterial({ color: red, transparent: true, opacity: 0.28 }));
  const line = (a, b, dashed = true) => {
    const g = track(new THREE.BufferGeometry().setFromPoints([a, b]));
    const l = new THREE.Line(g, dashed ? dashMat : guideMat);
    if (dashed) l.computeLineDistances();
    dimGroup.add(l);
  };
  const labelSize = clamp(scaleRef * 0.06, 7.5, 15);
  const label = (text, x, y, z) => addDimLabel(text, x, y, z, labelSize);
  return { line, label };
}

function buildDimsBox(d, withLid) {
  const { W, D, H } = d;
  const lidH = withLid ? clamp(d.LH, 14, H - 15) : 0;
  const bodyH = H - lidH;
  const off = Math.max(16, Math.min(W, D) * 0.13);
  const { line, label } = dimTools(Math.max(W, H));

  // 가로 (W)
  const zW = D / 2 + off;
  line(V3(-W / 2, 0, zW), V3(W / 2, 0, zW));
  line(V3(-W / 2, 0, D / 2), V3(-W / 2, 0, zW + 3), false);
  line(V3(W / 2, 0, D / 2), V3(W / 2, 0, zW + 3), false);
  label(`가로 ${W} mm`, 0, 0, zW + off * 0.85);

  // 세로 (D)
  const xD = W / 2 + off;
  line(V3(xD, 0, -D / 2), V3(xD, 0, D / 2));
  line(V3(W / 2, 0, -D / 2), V3(xD + 3, 0, -D / 2), false);
  line(V3(W / 2, 0, D / 2), V3(xD + 3, 0, D / 2), false);
  label(`세로 ${D} mm`, xD + off * 0.95, 0, 0);

  // 높이 (H)
  const xH = -W / 2 - off;
  const zH = D / 2 + off;
  line(V3(xH, 0, zH), V3(xH, H, zH));
  line(V3(-W / 2, 0, D / 2 + off * 0.4), V3(xH - 3, 0, zH), false);
  line(V3(-W / 2, H, D / 2 + off * 0.4), V3(xH - 3, H, zH), false);
  label(`높이 ${H} mm`, xH - off * 0.85, H / 2, zH);

  // 뚜껑 높이
  if (withLid) {
    line(V3(xD, bodyH, zW), V3(xD, H, zW));
    line(V3(W / 2, bodyH, D / 2), V3(xD + 3, bodyH, zW), false);
    label(`뚜껑 ${lidH} mm`, xD + off * 1.45, (bodyH + H) / 2, zW);
  }
}

function buildDimsCyl(d, capH, bodyH) {
  const R = d.DIA / 2;
  const off = Math.max(14, R * 0.42);
  const { line, label } = dimTools(Math.max(d.DIA, d.H));

  // 지름
  const zD = R + off * 0.55;
  line(V3(-R, 0, zD), V3(R, 0, zD));
  line(V3(-R, 0, 0), V3(-R, 0, zD + 2), false);
  line(V3(R, 0, 0), V3(R, 0, zD + 2), false);
  label(`지름 ${d.DIA} mm`, 0, 0, zD + off * 0.55);

  // 높이
  const xH = -R - off * 0.5;
  line(V3(xH, 0, 0), V3(xH, d.H, 0));
  line(V3(-R * 0.7, 0, R * 0.7), V3(xH - 2, 0, 0), false);
  line(V3(-R * 0.7, d.H, R * 0.7), V3(xH - 2, d.H, 0), false);
  label(`높이 ${d.H} mm`, xH - off * 0.7, d.H / 2, 0);

  // 캡 높이
  const xC = R + off * 0.55;
  line(V3(xC, bodyH, 0), V3(xC, d.H, 0));
  line(V3(R * 0.6, bodyH, R * 0.6), V3(xC + 2, bodyH, 0), false);
  label(`캡 ${capH} mm`, xC + off * 0.85, (bodyH + d.H) / 2, 0);
}

function buildDimsSoft(d, halfD, kind, depthMm) {
  const W = d.W, H = d.H;
  const off = Math.max(12, Math.min(W, H) * 0.10);
  const { line, label } = dimTools(Math.max(W, H));

  // 폭
  const zW = halfD + off;
  line(V3(-W / 2, 0, zW), V3(W / 2, 0, zW));
  line(V3(-W / 2, 0, 0), V3(-W / 2, 0, zW + 2), false);
  line(V3(W / 2, 0, 0), V3(W / 2, 0, zW + 2), false);
  label(`폭 ${W} mm`, 0, 0, zW + off * 0.7);

  // 높이
  const xH = -W / 2 - off;
  line(V3(xH, 0, halfD * 0.5), V3(xH, H, halfD * 0.5));
  line(V3(-W / 2, 0, 0), V3(xH - 2, 0, halfD * 0.5), false);
  line(V3(-W / 2, H, 0), V3(xH - 2, H, halfD * 0.5), false);
  label(`높이 ${H} mm`, xH - off * 0.75, H / 2, halfD * 0.5);

  // 두께 / 바닥폭
  const xT = W / 2 + off;
  if (kind === 'coffee') {
    line(V3(xT, 0.5, -depthMm / 2), V3(xT, 0.5, depthMm / 2));
    line(V3(W / 2, 0, -depthMm / 2), V3(xT + 2, 0, -depthMm / 2), false);
    line(V3(W / 2, 0, depthMm / 2), V3(xT + 2, 0, depthMm / 2), false);
    label(`바닥폭 ${depthMm} mm`, xT + off * 1.15, 0.5, 0);
  } else {
    const hy = H * 0.55;
    const half = halfD;
    line(V3(xT, hy, -half), V3(xT, hy, half));
    line(V3(W / 2, hy, -half), V3(xT + 2, hy, -half), false);
    line(V3(W / 2, hy, half), V3(xT + 2, hy, half), false);
    label(`두께 ${Math.round(depthMm)} mm`, xT + off * 1.2, hy, 0);
  }
}

function addDimLabel(text, x, y, z, hMm = 15) {
  const font = '600 42px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
  measureCtx.font = font;
  const tw = Math.ceil(measureCtx.measureText(text).width);
  const padX = 20, padY = 13;
  const w = tw + padX * 2, h = 62 + padY;
  const dpr = 2;

  const cv = document.createElement('canvas');
  cv.width = w * dpr;
  cv.height = h * dpr;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  roundRect(ctx, 1, 1, w - 2, h - 2, 11);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 53, 42, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = font;
  ctx.fillStyle = '#c0261a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = track(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  const spr = new THREE.Sprite(track(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false,
  })));
  spr.scale.set(hMm * (cv.width / cv.height), hMm, 1);
  spr.position.set(x, y, z);
  spr.renderOrder = 30;
  dimGroup.add(spr);
  return spr;
}

/* ---------------------------------------------------------- 콘텐츠 범위 */
function typeBounds() {
  const d = dims();
  switch (state.typeId) {
    case 'carton':
    case 'savari': return { w: d.W, d: d.D, h: d.H };
    case 'bottle':
    case 'jar': return { w: d.DIA, d: d.DIA, h: d.H };
    case 'tube': return { w: d.W, d: d.W * 0.62, h: d.H };
    case 'coffee': return { w: d.W, d: d.B * 1.2, h: d.H };
    case 'vinyl': return { w: d.W, d: 34, h: d.H };
    case 'stick': return { w: d.W, d: 12, h: d.H };
    default: return { w: d.W || 100, d: 100, h: d.H || 100 };
  }
}

function contentCenterY() {
  const b = typeBounds();
  return b.h * 0.44 + state.open * state.lift * 0.42;
}

function contentRadius() {
  const b = typeBounds();
  return Math.sqrt(b.w * b.w + b.d * b.d + Math.pow(b.h + state.open * state.lift, 2)) / 2 + 30;
}

/* ---------------------------------------------------------- 재빌드 */
let queued = false;
function scheduleRebuild() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    rebuild();
  });
}

function rebuild() {
  clearChildren(bodyGroup);
  clearChildren(lidGroup);
  clearChildren(dimGroup);

  buildModel();

  dimGroup.visible = state.showDims;
  lidGroup.visible = state.showLid;

  disposePool.forEach(o => { try { o.dispose && o.dispose(); } catch (e) { /* noop */ } });
  disposePool = [];

  updateHud();
  lastCenterY = contentCenterY();
  lastRadius = contentRadius();
}

function updateHud() {
  const cfg = typeCfg();
  const d = dims();
  const name = $('hud-type');
  if (name) name.textContent = cfg.name;
  let size;
  if (state.typeId === 'bottle' || state.typeId === 'jar') size = `Ø${d.DIA} × ${d.H} mm`;
  else if (state.typeId === 'coffee') size = `${d.W} × ${d.H} × ${d.B} mm`;
  else if (d.D) size = `${d.W} × ${d.D} × ${d.H} mm`;
  else size = `${d.W} × ${d.H} mm`;
  $('hud-size').textContent = size;
}

/* ---------------------------------------------------------- 카메라 */
let camAnim = null;
let lastCenterY = contentCenterY();
let lastRadius = contentRadius();

function frameCamera(name, instant = false) {
  const b = typeBounds();
  const cfg = typeCfg();
  const lift = state.lift;
  const center = V3(0, b.h * 0.44 + state.openTarget * lift * 0.42, 0);
  const radius = Math.sqrt(b.w * b.w + b.d * b.d + Math.pow(b.h + Math.max(lift, b.h * 0.5), 2)) / 2 + 30;
  const fit = radius / Math.sin((camera.fov * Math.PI / 180) / 2);
  const aspect = Math.max(0.35, camera.aspect || 1);
  const dist = fit * Math.max(1, 1.05 / aspect) * 0.80 * (cfg.cam || 1);

  let dir;
  if (name === 'top') dir = V3(0, 1, 0.30);
  else if (name === 'front') dir = V3(0, 0.06, 1);
  else {
    const iso = cfg.iso || ISO;
    dir = V3(iso[0], iso[1], iso[2]);
  }

  let d2 = dist;
  if (name === 'top') d2 = dist * 0.95;

  const dest = center.clone().add(dir.normalize().multiplyScalar(d2));

  if (instant) {
    camera.position.copy(dest);
    controls.target.copy(center);
    controls.update();
    camAnim = null;
    return;
  }
  camAnim = { pos: dest, target: center };
}

function setView(name) {
  document.querySelectorAll('[data-view]').forEach(b => {
    b.classList.toggle('active', b.dataset.view === name);
  });
  state.view = name;

  if (name === 'reset') {
    state.openTarget = 0;
    state.open = 0;
    $('open').value = '0';
    $('open-out').textContent = '0%';
    state.showLid = true;
    $('t-lid').checked = true;
    lidGroup.visible = true;
    frameCamera('iso');
    return;
  }
  frameCamera(name);
}

/* ---------------------------------------------------------- UI: 타입 */
function renderTypeButtons() {
  const wrap = $('types');
  wrap.innerHTML = '';
  TYPES.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'type-btn' + (t.id === state.typeId ? ' active' : '');
    b.dataset.id = t.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(t.id === state.typeId));
    b.innerHTML = `<b>${t.name}</b><small>${t.sub}</small>`;
    b.addEventListener('click', () => applyType(t.id));
    wrap.appendChild(b);
  });
}

function applyType(id) {
  if (!TYPES.some(t => t.id === id)) return;
  state.typeId = id;
  const cfg = typeCfg();

  // 열림 상태 초기화
  state.open = 0;
  state.openTarget = 0;
  $('open').value = '0';
  $('open-out').textContent = '0%';

  // 표시 옵션
  state.showLid = true;
  $('t-lid').checked = true;
  if (cfg.tray) { state.showTray = true; $('t-tray').checked = true; }

  renderTypeButtons();
  renderFields();
  renderSwatches();
  renderUploads();
  renderControls();

  scheduleRebuild();
  updateHud();
  frameCamera('iso');
}

/* ---------------------------------------------------------- UI: 치수 */
function renderFields() {
  const cfg = typeCfg();
  const d = dims();
  const wrap = $('fields');
  wrap.innerHTML = '';

  cfg.dims.forEach(def => {
    const row = document.createElement('div');
    row.className = 'field';
    row.dataset.k = def.k;
    row.innerHTML =
      `<div class="field-head"><label>${def.label} <em>${def.k}</em></label>` +
      `<input type="number" inputmode="numeric" min="${def.min}" max="${def.max}" step="1" value="${d[def.k]}" aria-label="${def.label}"></div>` +
      `<input type="range" min="${def.min}" max="${def.max}" step="1" value="${d[def.k]}" aria-label="${def.label}">`;

    const num = row.querySelector('input[type="number"]');
    const range = row.querySelector('input[type="range"]');

    range.addEventListener('input', e => setDim(def, e.target.value));

    // 타이핑 중: 범위 안의 값일 때는 입력칸을 덮어쓰지 않고 바로 반영(keepField)
    num.addEventListener('input', e => {
      const raw = e.target.value;
      const v = Number(raw);
      if (String(raw).trim() !== '' && isFinite(v) && v >= def.min && v <= def.max) {
        setDim(def, v, true);
      }
    });
    num.addEventListener('change', e => { setDim(def, e.target.value); syncFields(); });
    num.addEventListener('blur', () => syncFields());

    wrap.appendChild(row);
  });

  $('dim-note').innerHTML = cfg.note;
  updateHud();
}

function syncFields() {
  const cfg = typeCfg();
  const d = dims();
  document.querySelectorAll('#fields .field').forEach(row => {
    const k = row.dataset.k;
    if (!(k in d)) return;
    const num = row.querySelector('input[type="number"]');
    const range = row.querySelector('input[type="range"]');
    range.value = String(d[k]);
    if (document.activeElement !== num) num.value = String(d[k]);
  });
  updateHud();
}

function setDim(def, raw, keepField) {
  const d = dims();
  let v = Math.round(Number(raw));
  if (!isFinite(v)) return;
  v = clamp(v, def.min, def.max);
  d[def.k] = v;

  // 싸바리: 하짝 최소 40mm 확보
  if (state.typeId === 'savari') {
    if (d.H - d.LH < 40) {
      if (def.k === 'LH') d.H = clamp(d.LH + 40, 40, 320);
      else d.LH = clamp(d.H - 40, 10, 160);
    }
  }

  if (keepField) {
    const cfg = typeCfg();
    document.querySelectorAll('#fields .field').forEach(row => {
      const k = row.dataset.k;
      const num = row.querySelector('input[type="number"]');
      const range = row.querySelector('input[type="range"]');
      if (k in d) range.value = String(d[k]);
      if (k !== def.k && k in d && document.activeElement !== num) num.value = String(d[k]);
    });
  } else {
    syncFields();
  }

  updateHud();
  scheduleRebuild();
}

/* ---------------------------------------------------------- UI: 재질 */
function renderSwatches() {
  const wrap = $('swatches');
  wrap.innerHTML = '';
  const current = state.presets[state.typeId];

  const groups = [
    { key: 'paper', title: '무광 지류' },
    { key: 'gloss', title: '유광 · 메탈' },
  ];

  groups.forEach(g => {
    const head = document.createElement('p');
    head.className = 'swatch-head';
    head.textContent = g.title;
    wrap.appendChild(head);

    const row = document.createElement('div');
    row.className = 'swatch-row';
    PRESETS.filter(p => p.group === g.key).forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (p.id === current ? ' active' : '');
      b.dataset.id = p.id;
      b.title = p.name;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(p.id === current));
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = p.swatch;
      const lab = document.createElement('span');
      lab.className = 'lbl';
      lab.innerHTML = p.name.split(' ').join('<br>');
      b.append(dot, lab);
      b.addEventListener('click', () => {
        state.presets[state.typeId] = p.id;
        renderSwatches();
        scheduleRebuild();
      });
      row.appendChild(b);
    });
    wrap.appendChild(row);
  });
}

/* ---------------------------------------------------------- UI: 표시 옵션 · 뚜껑 */
function renderControls() {
  const cfg = typeCfg();
  $('grp-open').hidden = cfg.lid === 'none';
  $('open-title').textContent = cfg.lidLabel || '열기';
  $('open').setAttribute('aria-label', cfg.lidLabel || '열기');

  $('sw-lid-row').hidden = cfg.lid === 'none';
  $('sw-lid-label').textContent = cfg.lidShowLabel || '뚜껑 표시';
  $('sw-tray-row').hidden = !cfg.tray;
}

/* ---------------------------------------------------------- UI: 업로드 */
function renderUploads() {
  const cfg = typeCfg();
  const wrap = $('uploads');
  wrap.innerHTML = '';

  cfg.faces.forEach(f => {
    const row = document.createElement('div');
    row.className = 'upload';
    row.innerHTML =
      `<div class="upload-label"><span>${f.label}</span><small>샘플 그래픽</small></div>` +
      `<div class="upload-actions">` +
      `<label class="btn btn-file">파일 선택<input type="file" accept="image/png,image/jpeg,image/webp"></label>` +
      `<button type="button" class="btn btn-ghost">초기화</button></div>`;

    const input = row.querySelector('input[type="file"]');
    const reset = row.querySelector('button');
    const small = row.querySelector('small');

    const sync = () => {
      const up = uploads()[f.k];
      small.textContent = up ? up.name : '샘플 그래픽';
      small.classList.toggle('on', !!up);
      small.title = up ? up.name : '';
    };

    input.addEventListener('change', () => {
      handleUpload(f.k, input.files && input.files[0], sync, f.label);
    });
    reset.addEventListener('click', () => {
      const up = uploads()[f.k];
      if (!up) return;
      if (up.tex) up.tex.dispose();
      delete uploads()[f.k];
      input.value = '';
      sync();
      scheduleRebuild();
      toast(`${f.label}을(를) 샘플 그래픽으로 되돌렸습니다.`);
    });

    sync();
    wrap.appendChild(row);
  });

  $('upload-note').textContent = cfg.uploadNote || 'PNG·JPG 업로드 시 해당 면 비율에 맞춰 바로 입혀집니다.';
}

function handleUpload(face, file, sync, label) {
  if (!file) return;
  if (!/^image\//.test(file.type)) {
    toast('이미지 파일(PNG·JPG)만 사용할 수 있습니다.');
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    const prev = uploads()[face];
    if (prev && prev.tex) prev.tex.dispose();
    uploads()[face] = { tex, aspect: img.width / img.height, name: file.name };
    URL.revokeObjectURL(url);
    sync();
    scheduleRebuild();
    toast(`${label}에 디자인을 적용했습니다.`);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('이미지를 읽지 못했습니다. 다른 파일로 시도해 주세요.');
  };
  img.src = url;
}

/* ---------------------------------------------------------- 토스트 */
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => { el.hidden = true; }, 260);
  }, 2100);
}

/* ---------------------------------------------------------- 이벤트 */
$('open').addEventListener('input', e => {
  const v = clamp(Number(e.target.value), 0, 100);
  state.openTarget = v / 100;
  $('open-out').textContent = v + '%';
});

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

$('t-lid').addEventListener('change', e => {
  state.showLid = e.target.checked;
  lidGroup.visible = state.showLid;
});
$('t-tray').addEventListener('change', e => {
  state.showTray = e.target.checked;
  scheduleRebuild();
});
$('t-dims').addEventListener('change', e => {
  state.showDims = e.target.checked;
  dimGroup.visible = state.showDims;
  const off = camera.position.clone().sub(controls.target);
  off.multiplyScalar(state.showDims ? 1.16 : 1 / 1.16);
  camera.position.copy(controls.target.clone().add(off));
  camAnim = null;
});

/* ---------------------------------------------------------- 루프 / 리사이즈 */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(0.25, clock.getDelta());
  const kOpen = 1 - Math.pow(0.0004, dt);

  state.open += (state.openTarget - state.open) * kOpen;
  if (Math.abs(state.openTarget - state.open) < 0.0004) state.open = state.openTarget;

  if (state.lidMotion === 'hinge') state.applyOpen(state.open);
  else if (state.lidMotion === 'rise' && state.typeId !== 'savari') {
    lidGroup.position.y = state.lidBase + state.open * state.lift;
  }

  const cy = contentCenterY();
  const rad = contentRadius();
  if (!camAnim) {
    const dy = cy - lastCenterY;
    const ratio = rad / lastRadius;
    if (Math.abs(dy) > 0.01 || Math.abs(ratio - 1) > 1e-5) {
      controls.target.y += dy;
      camera.position.y += dy;
      const off = camera.position.clone().sub(controls.target).multiplyScalar(ratio);
      camera.position.copy(controls.target.clone().add(off));
    }
  }
  lastCenterY = cy;
  lastRadius = rad;

  if (camAnim) {
    const kCam = 1 - Math.pow(0.0008, dt);
    camera.position.lerp(camAnim.pos, kCam);
    controls.target.lerp(camAnim.target, kCam);
    if (camera.position.distanceTo(camAnim.pos) < 0.8 && controls.target.distanceTo(camAnim.target) < 0.5) {
      camera.position.copy(camAnim.pos);
      controls.target.copy(camAnim.target);
      camAnim = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

controls.addEventListener('start', () => { camAnim = null; });

function resize() {
  const r = viewerEl.getBoundingClientRect();
  const w = Math.max(1, Math.floor(r.width));
  const h = Math.max(1, Math.floor(r.height));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

if (window.ResizeObserver) new ResizeObserver(resize).observe(viewerEl);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

/* ---------------------------------------------------------- 시작 */
renderTypeButtons();
renderFields();
renderSwatches();
renderUploads();
renderControls();

resize();
rebuild();
frameCamera('iso', true);
syncFields();
animate();

requestAnimationFrame(() => {
  $('boot-error').hidden = true;
  $('loading').classList.add('hide');
  window.__ready = true;
  setTimeout(() => $('hint').classList.add('fade'), 6500);
});

/* 테스트/디버그용 핸들 */
window.__ruendiMockup = {
  THREE,
  state,
  TYPES,
  PRESETS,
  applyType,
  setView,
  rebuild,
  setDim,
  get camera() { return camera; },
  get scene() { return scene; },
  get renderer() { return renderer; },
  get dimGroup() { return dimGroup; },
  info() {
    return {
      type: state.typeId,
      dims: { ...dims() },
      preset: state.presets[state.typeId],
      open: state.open,
      showLid: state.showLid,
      showDims: state.showDims,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  },
};
