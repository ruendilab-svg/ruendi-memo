/* ============================================================
   RUENDI · 인터랙티브 3D 패키지 목업 (테스트 버전)
   Three.js r160 + OrbitControls (CDN, importmap)
   단위: 1 unit = 1 mm
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------------------------------------------------- 상수 */
const PRESETS = [
  { id: 'snow',  name: '스노우 화이트', css: '#faf8f3', ink: '#2b2a27', swatch: '#f7f5ef' },
  { id: 'black', name: '매트 블랙',     css: '#2a2a28', ink: '#efece3', swatch: '#2a2a28' },
  { id: 'navy',  name: '다크 네이비',   css: '#202e49', ink: '#eae4d6', swatch: '#202e49' },
  { id: 'kraft', name: '크라프트',      css: '#c9a97c', ink: '#3b2b18', swatch: '#c9a97c' },
  { id: 'beige', name: '웜 베이지',     css: '#e8dbc4', ink: '#332a1d', swatch: '#e8dbc4' },
];

const DIM_RANGE = { W: [60, 400], D: [40, 400], H: [40, 300], LH: [10, 150] };
const PAPER_T = 2;          // 지류 두께 (mm)
const MIN_BODY = 15;        // 하짝 최소 높이
const FLOOR_Y = -0.5;

const state = {
  W: 220, D: 120, H: 85, LH: 35,
  t: PAPER_T,
  open: 0, openTarget: 0,
  showLid: true, showTray: true, showDims: false,
  presetId: 'snow',
  topUpload: null, frontUpload: null,   // { tex, aspect, name }
  lidBase: 50, lift: 150,
  view: 'iso',
};

/* ---------------------------------------------------------- 유틸 */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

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

/* 주어진 폭에 맞도록 글자 크기를 줄여가며 맞춤 */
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
    img.data[i + 3] = 6 + Math.random() * 16;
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
controls.minDistance = 110;
controls.maxDistance = 4200;
// 상하좌우 완전 360도 회전: 수평선(π/2) 제한을 풀어 박스 밑면까지 볼 수 있게 한다.
// 정확히 π는 카메라 up 벡터와 정면이 겹쳐 시점이 튀므로 0.02rad만 남긴다.
controls.minPolarAngle = 0;
controls.maxPolarAngle = Math.PI - 0.02;
controls.target.set(0, 40, 0);

/* --- 조명 --- */
const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d0c2, 1.05);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfffdf8, 2.15);
key.position.set(300, 820, 380);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 4000;
key.shadow.camera.left = -520;
key.shadow.camera.right = 520;
key.shadow.camera.top = 620;
key.shadow.camera.bottom = -520;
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

/* 바닥 그림자 */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(8000, 8000),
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
function makeDesign(preset, kind, wMm, hMm) {
  const W = 1024;
  const H = clamp(Math.round(W * (hMm / wMm)), 150, 1024);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = preset.css;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 0.35;
  ctx.drawImage(getGrain(), 0, 0, W, H);
  ctx.globalAlpha = 1;

  if (kind === 'plain') return cv;

  const ink = preset.ink;
  const serif = 'Georgia, "Times New Roman", "Songti SC", serif';
  const sans = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

  if (kind === 'top') {
    const pad = Math.round(Math.min(W, H) * 0.058);
    ctx.strokeStyle = hexA(ink, 0.20);
    ctx.lineWidth = Math.max(1.4, Math.min(W, H) * 0.0035);
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    // 네 모서리 짧은 틱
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
  }

  // 워드마크는 면 폭의 74% 안에 들어오도록 크기를 맞춤
  const bigStart = Math.min(H * 0.30, W * 0.16);
  const big = fitSize(ctx, 'RUENDI', W * 0.74, serif, '600', 0.30, bigStart);
  drawTracked(ctx, 'RUENDI', W / 2, H * 0.425, `600 ${big}px ${serif}`, big * 0.30, ink);

  const ruleY = H * 0.615;
  const rw = Math.min(W * 0.22, H * 1.1);
  ctx.strokeStyle = hexA(ink, 0.28);
  ctx.lineWidth = Math.max(1, H * 0.005);
  ctx.beginPath();
  ctx.moveTo(W / 2 - rw / 2, ruleY);
  ctx.lineTo(W / 2 + rw / 2, ruleY);
  ctx.stroke();

  const subStart = Math.max(11, Math.min(H * 0.06, 28));
  const sub = fitSize(ctx, 'PACKAGE DESIGN STUDIO', W * 0.60, sans, '500', 0.46, subStart);
  drawTracked(ctx, 'PACKAGE DESIGN STUDIO', W / 2, ruleY + Math.max(15, H * 0.10),
    `500 ${sub}px ${sans}`, sub * 0.46, hexA(ink, 0.72));

  return cv;
}

function designTexture(kind, preset, wMm, hMm) {
  const cv = makeDesign(preset, kind, Math.max(1, wMm), Math.max(1, hMm));
  const tex = track(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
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

/* ---------------------------------------------------------- 모델 빌드 */
function buildModel() {
  const { W, D, t } = state;
  const preset = PRESETS.find(p => p.id === state.presetId) || PRESETS[0];

  const lidH = clamp(state.LH, 14, state.H - MIN_BODY);
  const bodyH = state.H - lidH;
  state.lidBase = bodyH;
  state.lift = Math.max(90, bodyH * 1.25 + 60);

  const paper = new THREE.Color(preset.css);
  const inner = paper.clone().multiplyScalar(preset.id === 'black' ? 1.35 : 0.87);

  const matOuter = track(new THREE.MeshStandardMaterial({ color: paper, roughness: 0.92, metalness: 0, envMapIntensity: 0.35 }));
  const matInner = track(new THREE.MeshStandardMaterial({ color: inner, roughness: 0.98, metalness: 0, envMapIntensity: 0.25 }));
  const matFoam = track(new THREE.MeshStandardMaterial({ color: 0xe2d9c7, roughness: 1, metalness: 0, envMapIntensity: 0.18 }));

  /* 인쇄면 텍스처 */
  const bodyFrontH = bodyH - t;
  const lidBandH = Math.max(8, lidH - t);

  let topTex, bodyFrontTex, lidBandTex;
  if (state.topUpload) {
    topTex = track(coverFit(state.topUpload.tex.clone(), W / D));
    topTex.colorSpace = THREE.SRGBColorSpace;
    topTex.anisotropy = maxAniso;
  } else {
    topTex = designTexture('top', preset, W, D);
  }
  if (state.frontUpload) {
    // 앞면 전체(상짝+하짝)에 한 장의 인쇄물이 이어지도록 나눠 붙임
    const totalH = Math.max(1, bodyFrontH + lidBandH);
    const base = coverFit(state.frontUpload.tex.clone(), W / totalH);
    base.colorSpace = THREE.SRGBColorSpace;
    base.anisotropy = maxAniso;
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
    bodyFrontTex = designTexture('front', preset, W, bodyFrontH);
    lidBandTex = designTexture('plain', preset, W, lidBandH);   // 뚜껑 띠는 무지(같은 종이 톤)
  }

  const matTopPrint = track(new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.74, metalness: 0, envMapIntensity: 0.32 }));
  const matFrontPrint = track(new THREE.MeshStandardMaterial({ map: bodyFrontTex, roughness: 0.72, metalness: 0, envMapIntensity: 0.32 }));
  const matBandPrint = lidBandTex
    ? track(new THREE.MeshStandardMaterial({ map: lidBandTex, roughness: 0.74, metalness: 0, envMapIntensity: 0.32 }))
    : matOuter;

  const addBox = (group, w, h, d, x, y, z, mats) => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mats);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  /* ===== 하짝 (본체) =====
     바닥은 y 0~t, 벽은 y t~bodyH */
  const wallH = bodyH - t;
  const wallY = t + wallH / 2;

  // 바닥
  addBox(bodyGroup, W, t, D, 0, t / 2, 0, matOuter);
  // 앞벽 (인쇄: +z)
  addBox(bodyGroup, W, wallH, t, 0, wallY, D / 2 - t / 2,
    [matOuter, matOuter, matOuter, matInner, matFrontPrint, matInner]);
  // 뒷벽
  addBox(bodyGroup, W, wallH, t, 0, wallY, -D / 2 + t / 2, matOuter);
  // 좌벽
  addBox(bodyGroup, t, wallH, Math.max(1, D - 2 * t), -W / 2 + t / 2, wallY, 0, matOuter);
  // 우벽
  addBox(bodyGroup, t, wallH, Math.max(1, D - 2 * t), W / 2 - t / 2, wallY, 0, matOuter);

  /* ===== 내부 트레이(완충재) ===== */
  if (state.showTray) {
    const Wi = Math.max(4, W - 2 * t - 4);
    const Di = Math.max(4, D - 2 * t - 4);
    const trayBaseH = clamp(bodyH * 0.26, 8, 20);
    const trayWallH = clamp(bodyH * 0.30, 8, 24);
    const baseY = t + trayBaseH / 2;
    addBox(bodyGroup, Wi, trayBaseH, Di, 0, baseY, 0, matFoam);
    // 칸막이 2개 → 3칸
    const divH = trayWallH;
    const divY = t + trayBaseH + divH / 2;
    const gap = clamp(Di / 3, 20, 90);
    [-gap / 2, gap / 2].forEach(z => {
      addBox(bodyGroup, Math.max(2, Wi - 2), divH, 3.2, 0, divY, z, matFoam);
    });
    // 좌우 둘레 리브
    const ribT = 2.6;
    addBox(bodyGroup, ribT, divH * 0.8, Di, -Wi / 2 + ribT / 2, t + trayBaseH + divH * 0.4, 0, matFoam);
    addBox(bodyGroup, ribT, divH * 0.8, Di, Wi / 2 - ribT / 2, t + trayBaseH + divH * 0.4, 0, matFoam);
  }

  /* ===== 접지 그림자 (바닥에 부드러운 명암) ===== */
  {
    const shTex = track(new THREE.CanvasTexture(makeContactShadow()));
    shTex.colorSpace = THREE.SRGBColorSpace;
    const mat = track(new THREE.MeshBasicMaterial({
      map: shTex, transparent: true, opacity: 0.5, depthWrite: false, color: 0x3a3026,
      side: THREE.FrontSide // 밑에서 볼 때 이 평면이 박스 밑면을 가리지 않도록 단면 유지
    }));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 1.9), mat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.12;
    sh.renderOrder = -1;
    bodyGroup.add(sh);
  }

  /* ===== 상짝 (뚜껑) =====
     로컬 y 0~lidH, 상판은 y lidH-t~lidH */
  const lidWallH = lidH - t;
  const lidWallY = lidWallH / 2;

  // 상판 (윗면 인쇄: +y)
  addBox(lidGroup, W, t, D, 0, lidH - t / 2, 0,
    [matOuter, matOuter, matTopPrint, matInner, matOuter, matOuter]);
  // 앞벽 (앞면 인쇄: +z)
  addBox(lidGroup, W, lidWallH, t, 0, lidWallY, D / 2 - t / 2,
    [matOuter, matOuter, matOuter, matInner, matBandPrint, matInner]);
  // 뒷벽
  addBox(lidGroup, W, lidWallH, t, 0, lidWallY, -D / 2 + t / 2, matOuter);
  // 좌벽
  addBox(lidGroup, t, lidWallH, Math.max(1, D - 2 * t), -W / 2 + t / 2, lidWallY, 0, matOuter);
  // 우벽
  addBox(lidGroup, t, lidWallH, Math.max(1, D - 2 * t), W / 2 - t / 2, lidWallY, 0, matOuter);

  lidGroup.position.y = bodyH;

  buildDims(W, D, state.H, bodyH, lidH);
}

/* ---------------------------------------------------------- 치수선 */
function buildDims(W, D, H, bodyH, lidH) {
  const red = 0xd2352a;
  const dashMat = track(new THREE.LineDashedMaterial({
    color: red, dashSize: 5, gapSize: 3.6, transparent: true, opacity: 0.95
  }));
  const guideMat = track(new THREE.LineBasicMaterial({ color: red, transparent: true, opacity: 0.28 }));

  const off = Math.max(16, Math.min(W, D) * 0.13);

  const line = (a, b, dashed = true) => {
    const g = track(new THREE.BufferGeometry().setFromPoints([a, b]));
    const l = new THREE.Line(g, dashed ? dashMat : guideMat);
    if (dashed) l.computeLineDistances();
    dimGroup.add(l);
  };

  /* 가로 (W) — 앞면 바깥 */
  const zW = D / 2 + off;
  line(V3(-W / 2, 0, zW), V3(W / 2, 0, zW));
  line(V3(-W / 2, 0, D / 2), V3(-W / 2, 0, zW + 3), false);
  line(V3(W / 2, 0, D / 2), V3(W / 2, 0, zW + 3), false);
  addDimLabel(`가로 ${W} mm`, 0, 0, zW + off * 0.85);

  /* 세로 (D) — 오른쪽 */
  const xD = W / 2 + off;
  line(V3(xD, 0, -D / 2), V3(xD, 0, D / 2));
  line(V3(W / 2, 0, -D / 2), V3(xD + 3, 0, -D / 2), false);
  line(V3(W / 2, 0, D / 2), V3(xD + 3, 0, D / 2), false);
  addDimLabel(`세로 ${D} mm`, xD + off * 0.95, 0, 0);

  /* 높이 (H) — 왼쪽 앞 모서리 */
  const xH = -W / 2 - off;
  const zH = D / 2 + off;
  line(V3(xH, 0, zH), V3(xH, H, zH));
  line(V3(-W / 2, 0, D / 2 + off * 0.4), V3(xH - 3, 0, zH), false);
  line(V3(-W / 2, H, D / 2 + off * 0.4), V3(xH - 3, H, zH), false);
  addDimLabel(`높이 ${H} mm`, xH - off * 0.85, H / 2, zH);

  /* 뚜껑 높이 (LH) — 오른쪽 앞 모서리 */
  const zL = D / 2 + off;
  line(V3(xD, bodyH, zL), V3(xD, H, zL));
  line(V3(W / 2, bodyH, D / 2), V3(xD + 3, bodyH, zL), false);
  addDimLabel(`뚜껑 높이 ${lidH} mm`, xD + off * 1.45, (bodyH + H) / 2, zL);
}

function addDimLabel(text, x, y, z) {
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
    map: tex, transparent: true, depthTest: false, depthWrite: false
  })));
  const hMm = 17;
  spr.scale.set(hMm * (cv.width / cv.height), hMm, 1);
  spr.position.set(x, y, z);
  spr.renderOrder = 30;
  dimGroup.add(spr);
  return spr;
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
  $('hud-size').textContent = `${state.W} × ${state.D} × ${state.H} mm`;
}

/* ---------------------------------------------------------- 카메라 */
let camAnim = null;

function contentCenterY() {
  return state.H * 0.40 + state.open * state.lift * 0.45;
}

function contentRadius() {
  const { W, D, H } = state;
  return Math.sqrt(W * W + D * D + Math.pow(H + state.open * state.lift, 2)) / 2 + 40;
}

let lastCenterY = contentCenterY();
let lastRadius = contentRadius();

function frameCamera(name, instant = false) {
  const { W, D, H } = state;
  const lift = state.lift;
  const center = V3(0, H * 0.40 + state.openTarget * lift * 0.45, 0);
  const radius = Math.sqrt(W * W + D * D + Math.pow(H + lift, 2)) / 2 + 40;
  const fit = radius / Math.sin((camera.fov * Math.PI / 180) / 2);
  const aspect = Math.max(0.35, camera.aspect || 1);
  const dist = fit * Math.max(1, 1.18 / aspect) * 0.70;

  let dir;
  if (name === 'top') dir = V3(0, 1, 0.30);        // 완전 수직은 롤이 불안정해 살짝 기울임
  else if (name === 'front') dir = V3(0, 0.06, 1);
  else dir = V3(0.95, 0.60, 1.0);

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

/* ---------------------------------------------------------- UI */
function syncDimInputs(skipNum) {
  ['W', 'D', 'H', 'LH'].forEach(k => {
    $('' + k + '-range').value = String(state[k]);
    // 입력 중인 숫자칸은 덮어쓰지 않는다(자릿수 입력이 최소/최대값으로 튀는 문제 방지)
    if (k !== skipNum) $('' + k + '-num').value = String(state[k]);
  });
}

function setDim(key, raw, opts) {
  let v = Math.round(Number(raw));
  if (!isFinite(v)) return;
  const [lo, hi] = DIM_RANGE[key];
  v = clamp(v, lo, hi);

  state[key] = v;

  // 하짝 최소 높이 보정
  if (state.H - state.LH < MIN_BODY) {
    if (key === 'LH') state.H = clamp(state.LH + MIN_BODY, DIM_RANGE.H[0], DIM_RANGE.H[1]);
    if (state.H - state.LH < MIN_BODY) state.LH = state.H - MIN_BODY;
    if (state.LH < DIM_RANGE.LH[0]) { state.LH = DIM_RANGE.LH[0]; state.H = state.LH + MIN_BODY; }
  }

  syncDimInputs(opts && opts.keepField ? key : undefined);
  scheduleRebuild();
}

['W', 'D', 'H', 'LH'].forEach(k => {
  $('' + k + '-range').addEventListener('input', e => setDim(k, e.target.value));
  const num = $('' + k + '-num');

  // 타이핑 중: 범위 안의 값일 때만, 입력칸을 다시 쓰지 않고 반영한다.
  num.addEventListener('input', e => {
    const [lo, hi] = DIM_RANGE[k];
    const raw = e.target.value;
    const v = Number(raw);
    if (String(raw).trim() !== '' && isFinite(v) && v >= lo && v <= hi) {
      setDim(k, v, { keepField: true });
    }
  });

  // 확정(Enter·포커스 아웃): 범위로 clamp한 뒤 입력칸을 실제 값으로 정리한다.
  num.addEventListener('change', e => setDim(k, e.target.value));
  num.addEventListener('blur', () => syncDimInputs());
});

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
  // 치수 라벨이 프레임 밖으로 나가지 않도록 시선 방향은 유지한 채 살짝 후퇴/복귀
  const off = camera.position.clone().sub(controls.target);
  off.multiplyScalar(state.showDims ? 1.16 : 1 / 1.16);
  camera.position.copy(controls.target.clone().add(off));
  camAnim = null;
});

/* 재질 스와치 */
const swatchWrap = $('swatches');
PRESETS.forEach(p => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch' + (p.id === state.presetId ? ' active' : '');
  b.dataset.id = p.id;
  b.title = p.name;
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-checked', String(p.id === state.presetId));
  const dot = document.createElement('span');
  dot.className = 'dot';
  dot.style.background = p.swatch;
  const label = document.createElement('span');
  label.innerHTML = p.name.split(' ').join('<br>');
  b.append(dot, label);
  b.addEventListener('click', () => {
    state.presetId = p.id;
    swatchWrap.querySelectorAll('.swatch').forEach(s => {
      const on = s.dataset.id === p.id;
      s.classList.toggle('active', on);
      s.setAttribute('aria-checked', String(on));
    });
    scheduleRebuild();
  });
  swatchWrap.appendChild(b);
});

/* 업로드 */
function updateUploadLabel(face) {
  const up = state[face + 'Upload'];
  const el = $(face + '-file');
  if (up) {
    el.textContent = up.name;
    el.classList.add('on');
  } else {
    el.textContent = '샘플 그래픽';
    el.classList.remove('on');
  }
}

function handleUpload(face, file) {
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
    const prev = state[face + 'Upload'];
    if (prev && prev.tex) prev.tex.dispose();
    state[face + 'Upload'] = { tex, aspect: img.width / img.height, name: file.name };
    URL.revokeObjectURL(url);
    updateUploadLabel(face);
    scheduleRebuild();
    toast(face === 'top' ? '윗면에 디자인을 적용했습니다.' : '앞면에 디자인을 적용했습니다.');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('이미지를 읽지 못했습니다. 다른 파일로 시도해 주세요.');
  };
  img.src = url;
}

$('top-input').addEventListener('change', e => handleUpload('top', e.target.files[0]));
$('front-input').addEventListener('change', e => handleUpload('front', e.target.files[0]));

document.querySelectorAll('[data-reset-face]').forEach(btn => {
  btn.addEventListener('click', () => {
    const face = btn.dataset.resetFace;
    if (!state[face + 'Upload']) return;
    if (state[face + 'Upload'].tex) state[face + 'Upload'].tex.dispose();
    state[face + 'Upload'] = null;
    $(face + '-input').value = '';
    updateUploadLabel(face);
    scheduleRebuild();
    toast('샘플 그래픽으로 되돌렸습니다.');
  });
});

/* 토스트 */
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

/* ---------------------------------------------------------- 루프 / 리사이즈 */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  // 프레임레이트와 상관없이 같은 속도로 수렴하도록 dt 기반 이징
  const dt = Math.min(0.25, clock.getDelta());
  const kOpen = 1 - Math.pow(0.0004, dt);   // 60fps 기준 0.12

  state.open += (state.openTarget - state.open) * kOpen;
  if (Math.abs(state.openTarget - state.open) < 0.0004) state.open = state.openTarget;
  lidGroup.position.y = state.lidBase + state.open * state.lift;

  // 뚜껑이 열려도 화면 안에 들어오도록 카메라를 부드럽게 함께 이동·후퇴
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

  // 카메라 이동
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
resize();
rebuild();
frameCamera('iso', true);
syncDimInputs();
animate();

requestAnimationFrame(() => {
  $('boot-error').hidden = true;
  $('loading').classList.add('hide');
  window.__ready = true;
  setTimeout(() => $('hint').classList.add('fade'), 6500);
});

/* 테스트/디버그용 핸들 (읽기·조작) */
window.__ruendiMockup = {
  THREE,
  state,
  setView,
  rebuild,
  setDim,
  get camera() { return camera; },
  get scene() { return scene; },
  get renderer() { return renderer; },
};
