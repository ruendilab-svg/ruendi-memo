/* ============================================================
   RUENDI · 브라운 시그니처(BROWN SIGNATURE) 1kg 원두 파우치 3D 목업
   Three.js r160 + OrbitControls (CDN, importmap) · 1 unit = 1 mm

   - 실물 인쇄 치수 145(W) × 400(H) × 85(옆면) mm, 상단 14 mm 열접착 실링
   - 양면 인쇄: front.png(앞) / back.png(뒤) 를 1:1 mm 로 감싸는 로프트 메쉬
   - 옆면 M방(사이드 가셋) 접힘 주름 + 상단 실링 슬래브
   - 바탕 질감(무광/유광) + 포인트 후가공(먹박·금박·은박·홀로그램·부분 유광)
     → front/back 텍스처의 휘도로 잉크 마스크를 뽑아, 포인트 영역에만
       얇은 박 레이어(오버레이 메쉬)를 올려 실제 반사를 만든다.
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------------------------------------------------- 치수 */
const DIM = { W: 145, H: 400, D: 85, SEAL: 14 };
const BASE_HEX = '#a4a5a0';        // front/back 텍스처에서 추출한 파우치 바탕색
const OVERLAY_OFFSET = 0.16;       // 박 레이어 두께(mm)

/* ---------------------------------------------------------- 단면 프로파일
   t: 0(바닥) ~ 1(상단) / w·d: 폭·깊이 배율 / n: 슈퍼타원 지수(클수록 각진 단면) */
const PROF = [
  [0.000, 0.958, 0.900, 7.0],
  [0.012, 0.986, 0.958, 7.4],
  [0.035, 0.998, 0.992, 7.6],
  [0.090, 1.000, 1.000, 7.6],
  [0.250, 1.000, 1.002, 7.6],
  [0.500, 1.000, 1.002, 7.6],
  [0.720, 1.000, 1.000, 7.6],
  [0.860, 0.999, 0.992, 7.5],
  [0.900, 0.999, 0.982, 7.5],
  [0.930, 0.997, 0.898, 7.6],
  [0.950, 0.995, 0.700, 8.2],
  [0.968, 0.992, 0.400, 9.0],
  [0.982, 0.990, 0.170, 10.0],
  [0.992, 0.990, 0.080, 11.0],
  [1.000, 0.990, 0.056, 12.0],
];

/* 몸통은 상단 실링(14 mm)을 뺀 386 mm까지 — 실링은 별도 슬래브로 붙인다 */
const BODY_TOP = DIM.H - DIM.SEAL;

/* 단조 3차 보간(Fritsch–Carlson) — 프로파일이 튀지 않게 */
function monoTable(rows) {
  const n = rows.length;
  const t = rows.map((r) => r[0]);
  const vals = rows.map((r) => r.slice(1));
  const cols = vals[0].length;
  const d = [];
  for (let c = 0; c < cols; c++) {
    const delta = [];
    for (let i = 0; i < n - 1; i++) delta.push((vals[i + 1][c] - vals[i][c]) / (t[i + 1] - t[i]));
    const m = new Array(n).fill(0);
    m[0] = delta[0];
    m[n - 1] = delta[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) m[i] = 0;
      else m[i] = (delta[i - 1] + delta[i]) / 2;
    }
    for (let i = 0; i < n - 1; i++) {
      if (delta[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / delta[i];
      const b = m[i + 1] / delta[i];
      const s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        m[i] = k * a * delta[i];
        m[i + 1] = k * b * delta[i];
      }
    }
    d.push(m);
  }
  return function (x) {
    const tt = Math.min(Math.max(x, 0), 1);
    let i = 0;
    while (i < n - 2 && tt > t[i + 1]) i++;
    const h = t[i + 1] - t[i];
    const s = (tt - t[i]) / h;
    const s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    return d.map((m, c) => h00 * vals[i][c] + h10 * h * m[i] + h01 * vals[i + 1][c] + h11 * h * m[i + 1]);
  };
}

const profileAt = monoTable(PROF);
const smoothstep = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/* 한 단면(t)의 폭·깊이·지수 + M방 접힘 세기 */
function section(t) {
  const [w, d, n] = profileAt(t);
  const fold = smoothstep(0.02, 0.10, t) * (1 - smoothstep(0.900, 0.965, t));
  return { w, d, n, fold };
}

/* 표면점: θ=0 오른쪽 옆면 → θ=π/2 앞면 → θ=π 왼쪽 옆면 → θ=3π/2 뒷면 */
function surfacePoint(t, theta, target) {
  const s = section(t);
  const hw = (DIM.W / 2) * s.w;
  const hd = (DIM.D / 2) * s.d;
  const c = Math.cos(theta), sn = Math.sin(theta);
  const p = 2 / s.n;
  let x = Math.sign(c) * Math.pow(Math.abs(c), p) * hw;
  const z = Math.sign(sn) * Math.pow(Math.abs(sn), p) * hd;

  // M방 세로 접힘 주름 (양 옆면 중앙을 살짝 안으로)
  let ang = Math.abs(((theta % Math.PI) + Math.PI) % Math.PI);
  ang = Math.min(ang, Math.PI - ang);
  const foldAmt = Math.exp(-Math.pow(ang / 0.38, 2)) * s.fold;
  x *= 1 - 0.052 * foldAmt;

  target.set(x, t * BODY_TOP, z);
  return target;
}

const _p0 = new THREE.Vector3(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3(),
      _pc = new THREE.Vector3(), _pd = new THREE.Vector3(), _rad = new THREE.Vector3();

function surfaceNormal(t, theta, target) {
  const e = 1e-3;
  surfacePoint(t, theta, _p0);
  surfacePoint(Math.min(1, t + e), theta, _pa);
  surfacePoint(Math.max(0, t - e), theta, _pb);
  surfacePoint(t, theta + e, _pc);
  surfacePoint(t, theta - e, _pd);
  const dt = _pa.clone().sub(_pb);
  const dth = _pc.clone().sub(_pd);
  target.crossVectors(dth, dt).normalize();
  _rad.set(_p0.x, 0, _p0.z);
  if (target.dot(_rad) < 0) target.negate();
  return target;
}

/* ---------------------------------------------------------- 패널 지오메트리 */
function panelGeometry(tA, tB, thA, thB, rows, cols, uvFn) {
  const pos = [], nor = [], uv = [], idx = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const t = tA + (tB - tA) * (i / rows);
    for (let j = 0; j <= cols; j++) {
      const th = thA + (thB - thA) * (j / cols);
      surfacePoint(t, th, P);
      surfaceNormal(t, th, N);
      pos.push(P.x, P.y, P.z);
      nor.push(N.x, N.y, N.z);
      const u = uvFn(P.x);
      uv.push(u, P.y / DIM.H);
    }
  }
  const stride = cols + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* 박 레이어용: 같은 패널을 법선 방향으로 살짝 띄운 복제본 */
function offsetAlongNormal(src, off) {
  const g = src.clone();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i,
      p.getX(i) + n.getX(i) * off,
      p.getY(i) + n.getY(i) * off,
      p.getZ(i) + n.getZ(i) * off);
  }
  p.needsUpdate = true;
  return g;
}

/* 바닥·상단 캡 */
function capGeometry(t, dirY) {
  const seg = 128;
  const pos = [], nor = [], uv = [], idx = [];
  const P = new THREE.Vector3();
  pos.push(0, t * DIM.H, 0);
  nor.push(0, dirY, 0);
  uv.push(0.5, 0.5);
  for (let j = 0; j <= seg; j++) {
    surfacePoint(t, (j / seg) * Math.PI * 2, P);
    pos.push(P.x, t * DIM.H, P.z);
    nor.push(0, dirY, 0);
    uv.push(P.x / DIM.W + 0.5, P.z / DIM.D + 0.5);
  }
  for (let j = 1; j <= seg; j++) {
    if (dirY > 0) idx.push(0, j, j + 1);
    else idx.push(0, j + 1, j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* ---------------------------------------------------------- 잉크 마스크 */
function buildMaskTexture(img) {
  const w = img.width, h = img.height;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const L = 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
    // 바탕(≈163)은 0, 잉크(<110)는 255
    const a = Math.max(0, Math.min(1, (150 - L) / 42));
    const v = Math.round(255 * a);
    p[i] = p[i + 1] = p[i + 2] = v;
    p[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/* ---------------------------------------------------------- 앱 상태 */
const state = { view: 'iso', base: 'matte', finish: 'none', dims: false };

const BASE_PRESETS = {
  matte: { label: '무광', roughness: 0.90, clearcoat: 0.0, clearcoatRoughness: 0.9, env: 0.22 },
  gloss: { label: '유광', roughness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.10, env: 0.62 },
};

const FINISH_PRESETS = {
  none:   { label: '없음' },
  emboss: {
    label: '먹박', color: 0x17140f, metalness: 0.25, roughness: 0.08,
    clearcoat: 1.0, clearcoatRoughness: 0.05, env: 1.35, iridescence: 0,
  },
  gold: {
    label: '금박', color: 0xd4af37, metalness: 0.92, roughness: 0.14,
    clearcoat: 0.35, clearcoatRoughness: 0.12, env: 1.55, iridescence: 0,
  },
  silver: {
    label: '은박', color: 0xd8dde4, metalness: 0.92, roughness: 0.14,
    clearcoat: 0.35, clearcoatRoughness: 0.12, env: 1.55, iridescence: 0,
  },
  holo: {
    label: '홀로그램', color: 0xe3e9f5, metalness: 0.75, roughness: 0.10,
    clearcoat: 0.45, clearcoatRoughness: 0.10, env: 1.7, iridescence: 1.0,
  },
  spot: {
    label: '부분 유광', color: 0xffffff, metalness: 0.0, roughness: 0.45,
    clearcoat: 1.0, clearcoatRoughness: 0.06, env: 0.85, iridescence: 0,
  },
};

/* ---------------------------------------------------------- 씬 */
const host = document.getElementById('viewer');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);

const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 5, 6000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = 0.9;
controls.zoomSpeed = 0.9;
controls.panSpeed = 0.8;
controls.minDistance = 240;
controls.maxDistance = 2600;
controls.minPolarAngle = 0.02;
controls.maxPolarAngle = Math.PI - 0.02;
controls.target.set(0, DIM.H * 0.5, 0);

/* --- 조명: 무광 바탕 + 박 반짝임이 같이 살아나는 스튜디오 구성 --- */
const hemi = new THREE.HemisphereLight(0xffffff, 0xb3aa99, 0.42);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfff6e9, 1.15);
key.position.set(210, 520, 340);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -300;
key.shadow.camera.right = 300;
key.shadow.camera.top = 460;
key.shadow.camera.bottom = -60;
key.shadow.camera.near = 1;
key.shadow.camera.far = 1600;
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.6;
scene.add(key);

const fill = new THREE.DirectionalLight(0xe9efff, 0.42);
fill.position.set(-360, 230, 260);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffffff, 0.60);
rim.position.set(-140, 330, -420);
scene.add(rim);

// 밑면 보조광 (360° 회전 시 바닥면 확인용)
const bounce = new THREE.DirectionalLight(0xffeedd, 0.42);
bounce.position.set(60, -300, 150);
scene.add(bounce);

// 뒷면 보조광 (뒷면 뷰에서 제품 정보표시가 읽히도록)
const backFill = new THREE.DirectionalLight(0xfff4e6, 0.72);
backFill.position.set(90, 240, -430);
scene.add(backFill);

// 박/코팅 반짝임용 스튜디오 하이라이트 (각도에 따라 이동)
const spark1 = new THREE.PointLight(0xffffff, 70000, 2400, 2);
spark1.position.set(320, 420, 420);
scene.add(spark1);
const spark2 = new THREE.PointLight(0xfff3e0, 46000, 2400, 2);
spark2.position.set(-380, 300, 180);
scene.add(spark2);

/* --- 홀로그램 전용 컬러 하이라이트 (박 표면에만 무지개 반짝임) --- */
const holoLights = new THREE.Group();
[['#ff5ad4', [-420, 400, 300], 30000], ['#57e6ff', [430, 260, -340], 26000],
 ['#ffd75e', [120, 520, -240], 20000]].forEach(([c, pos, i]) => {
  const l = new THREE.PointLight(new THREE.Color(c), i, 2200, 2);
  l.position.set(...pos);
  holoLights.add(l);
});
holoLights.visible = false;
scene.add(holoLights);

/* --- 접지 그림자 --- */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(4000, 4000),
  new THREE.ShadowMaterial({ color: 0x3a352c, opacity: 0.22 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.6;
ground.receiveShadow = true;
scene.add(ground);

/* --- 환경맵 (박·유광 반사의 각도 변화) --- */
let envTex = null;
async function setupEnv() {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
}

/* ---------------------------------------------------------- 재질 */
const baseColor = new THREE.Color(BASE_HEX);
const meshes = { front: null, back: null, shell: null, caps: [], ovFront: null, ovBack: null };
let baseMats = [];
let ovFrontMat = null, ovBackMat = null;

function makeBaseMaterial(map) {
  const m = new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : baseColor,
    map: map || null,
    metalness: 0.0,
    roughness: 0.90,
    clearcoat: 0.0,
    clearcoatRoughness: 0.9,
    envMapIntensity: 0.22,
    side: THREE.FrontSide,
  });
  if (map) m.map.anisotropy = maxAniso;
  return m;
}

function makeOverlayMaterial(maskTex, artTex) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.25,
    roughness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
    alphaMap: maskTex,
    alphaTest: 0.42,
    transparent: false,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}

/* ---------------------------------------------------------- 모델 빌드 */
function buildPouch(art) {
  const group = new THREE.Group();

  const frontGeo = panelGeometry(0, 1, 0, Math.PI, 168, 96, (x) => x / DIM.W + 0.5);
  const backGeo = panelGeometry(0, 1, Math.PI, Math.PI * 2, 168, 96, (x) => 0.5 - x / DIM.W);

  const frontMat = makeBaseMaterial(art.front);
  const backMat = makeBaseMaterial(art.back);
  const shellMat = makeBaseMaterial(null);

  meshes.front = new THREE.Mesh(frontGeo, frontMat);
  meshes.back = new THREE.Mesh(backGeo, backMat);
  meshes.shell = new THREE.Group();
  meshes.caps = [];

  const bottom = new THREE.Mesh(capGeometry(0, -1), shellMat.clone());
  // 상단 열접착 실링: 눌린 슬래브 (가로 145 × 높이 14 × 두께 4.8)
  const sealGeo = new THREE.BoxGeometry(DIM.W, DIM.SEAL + 2.4, DIM.D * 0.056);
  const seal = new THREE.Mesh(sealGeo, shellMat.clone());
  seal.position.set(0, BODY_TOP + DIM.SEAL / 2 - 1.2, 0);
  meshes.caps.push(bottom, seal);
  meshes.shell.add(bottom, seal);

  baseMats = [frontMat, backMat, ...meshes.caps.map((m) => m.material)];

  [meshes.front, meshes.back].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });
  meshes.caps.forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // 박 레이어
  ovFrontMat = makeOverlayMaterial(art.frontMask, art.front);
  ovBackMat = makeOverlayMaterial(art.backMask, art.back);
  meshes.ovFront = new THREE.Mesh(offsetAlongNormal(frontGeo, OVERLAY_OFFSET), ovFrontMat);
  meshes.ovBack = new THREE.Mesh(offsetAlongNormal(backGeo, OVERLAY_OFFSET), ovBackMat);
  meshes.ovFront.castShadow = false;
  meshes.ovBack.castShadow = false;
  meshes.ovFront.visible = false;
  meshes.ovBack.visible = false;
  group.add(meshes.ovFront, meshes.ovBack);

  return group;
}

/* ---------------------------------------------------------- 재질 반영 */
function applyBase() {
  const p = BASE_PRESETS[state.base] || BASE_PRESETS.matte;
  baseMats.forEach((m) => {
    m.roughness = p.roughness;
    m.clearcoat = p.clearcoat;
    m.clearcoatRoughness = p.clearcoatRoughness;
    m.envMapIntensity = p.env;
    m.needsUpdate = true;
  });
  document.getElementById('chip-mat').textContent =
    p.label + (state.finish === 'none' ? '' : ' · ' + FINISH_PRESETS[state.finish].label);
}

function applyFinish() {
  const f = FINISH_PRESETS[state.finish] || FINISH_PRESETS.none;
  const on = state.finish !== 'none';
  meshes.ovFront.visible = on;
  meshes.ovBack.visible = on;
  holoLights.visible = state.finish === 'holo';
  if (on) {
    [ovFrontMat, ovBackMat].forEach((m) => {
      m.color.set(f.color);
      m.metalness = f.metalness;
      m.roughness = f.roughness;
      m.clearcoat = f.clearcoat;
      m.clearcoatRoughness = f.clearcoatRoughness;
      m.envMapIntensity = f.env;
      if (state.finish === 'holo') {
        m.iridescence = 1.0;
        m.iridescenceIOR = 1.55;
        m.iridescenceThicknessRange = [150, 550];
      } else {
        m.iridescence = 0;
      }
      // 부분 유광은 원래 인쇄 색을 그대로 유지한 채 코팅만 얹는다
      if (state.finish === 'spot') {
        m.map = m.userData.art || null;
        m.transparent = false;
      } else {
        m.map = null;
      }
      if (!m.map && state.finish === 'spot') m.color.set(0xffffff);
      m.needsUpdate = true;
    });
  }
  applyBase();
}

/* ---------------------------------------------------------- 치수선 */
const dimGroup = new THREE.Group();
dimGroup.visible = false;
scene.add(dimGroup);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dimLabel(text, x, y, z, hMm) {
  const font = '700 44px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = font;
  const tw = Math.ceil(measure.measureText(text).width);
  const padX = 22, boxH = 68;
  const w = tw + padX * 2, h = boxH;
  const dpr = 2;
  const cv = document.createElement('canvas');
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  roundRect(ctx, 1, 1, w - 2, h - 2, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,64,47,0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = '#c0261a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false,
  }));
  spr.scale.set(hMm * (w / h), hMm, 1);
  spr.position.set(x, y, z);
  spr.renderOrder = 30;
  dimGroup.add(spr);
  return spr;
}

function buildDims() {
  while (dimGroup.children.length) {
    const c = dimGroup.children.pop();
    if (c.material && c.material.map) c.material.map.dispose();
    if (c.material) c.material.dispose();
    if (c.geometry) c.geometry.dispose();
  }
  const red = 0xd2352a;
  const dashMat = new THREE.LineDashedMaterial({ color: red, dashSize: 6, gapSize: 4, transparent: true, opacity: 0.95 });
  const guideMat = new THREE.LineBasicMaterial({ color: red, transparent: true, opacity: 0.30 });
  const line = (a, b, dashed = true) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    const l = new THREE.Line(g, dashed ? dashMat : guideMat);
    if (dashed) l.computeLineDistances();
    dimGroup.add(l);
  };
  const off = 30;
  const halfW = DIM.W / 2, halfD = DIM.D / 2;

  // 가로 145 mm
  const zW = halfD + off;
  line(new THREE.Vector3(-halfW, 1, zW), new THREE.Vector3(halfW, 1, zW));
  line(new THREE.Vector3(-halfW, 1, zW - 12), new THREE.Vector3(-halfW, 1, zW + 6), false);
  line(new THREE.Vector3(halfW, 1, zW - 12), new THREE.Vector3(halfW, 1, zW + 6), false);
  dimLabel('가로 145 mm', 0, 30, zW + 18, 17);

  // 옆면 85 mm
  const xD = halfW + off;
  line(new THREE.Vector3(xD, 1, -halfD), new THREE.Vector3(xD, 1, halfD));
  line(new THREE.Vector3(xD - 12, 1, -halfD), new THREE.Vector3(xD + 6, 1, -halfD), false);
  line(new THREE.Vector3(xD - 12, 1, halfD), new THREE.Vector3(xD + 6, 1, halfD), false);
  dimLabel('옆면 85 mm', xD + 26, 30, 0, 17);

  // 높이 400 mm
  const xH = -halfW - off;
  const zH = halfD + 10;
  line(new THREE.Vector3(xH, 0, zH), new THREE.Vector3(xH, DIM.H, zH));
  line(new THREE.Vector3(xH - 12, 0, zH), new THREE.Vector3(xH + 6, 0, zH), false);
  line(new THREE.Vector3(xH - 12, DIM.H, zH), new THREE.Vector3(xH + 6, DIM.H, zH), false);
  dimLabel('높이 400 mm', xH - 24, DIM.H / 2, zH, 17);
}

/* ---------------------------------------------------------- 카메라 프리셋 */
const VIEWS = {
  iso:   { dir: [0.80, 0.30, 1.00], pad: 1.12 },
  front: { dir: [0.00, 0.09, 1.00], pad: 1.06 },
  back:  { dir: [0.00, 0.09, -1.0], pad: 1.06 },
  side:  { dir: [1.00, 0.09, 0.02], pad: 1.12 },
};

const fitPoints = [];
(function sampleFitPoints() {
  const P = new THREE.Vector3();
  for (let i = 0; i <= 10; i++) {
    for (let j = 0; j < 24; j++) {
      surfacePoint(i / 10, (j / 24) * Math.PI * 2, P);
      fitPoints.push(P.clone());
    }
  }
  fitPoints.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, DIM.H, 0),
    new THREE.Vector3(DIM.W / 2, DIM.H, 0), new THREE.Vector3(-DIM.W / 2, DIM.H, 0));
})();

function fitDistance(dir) {
  const fwd = dir.clone().negate().normalize();
  const upWorld = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, upWorld);
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const tanV = Math.tan((camera.fov * Math.PI / 180) / 2);
  const tanH = tanV * camera.aspect;
  const target = controls.target;
  let need = 0;
  for (const p of fitPoints) {
    const q = p.clone().sub(target);
    const along = q.dot(dir);
    const lat = Math.abs(q.dot(right));
    const vert = Math.abs(q.dot(up));
    need = Math.max(need, lat / tanH + along, vert / tanV + along);
  }
  return need;
}

let camAnim = null;

function setView(name, animate = true) {
  const v = VIEWS[name] || VIEWS.iso;
  state.view = name;
  const dir = new THREE.Vector3(...v.dir).normalize();
  const target = new THREE.Vector3(0, DIM.H * 0.5 - 4, 0);
  const dist = fitDistance(dir) * v.pad * (state.dims ? 1.20 : 1);
  const toPos = dir.clone().multiplyScalar(dist).add(target);
  if (!animate) {
    camera.position.copy(toPos);
    controls.target.copy(target);
    controls.update();
    return;
  }
  camAnim = {
    t0: performance.now(), dur: 680,
    fromPos: camera.position.clone(), toPos,
    fromTgt: controls.target.clone(), toTgt: target,
  };
}

/* ---------------------------------------------------------- UI */
function refreshButtons() {
  document.querySelectorAll('[data-view]').forEach((b) => {
    const isReset = b.dataset.view === 'reset';
    b.classList.toggle('active', !isReset && b.dataset.view === state.view);
  });
  document.querySelectorAll('[data-base]').forEach((b) => {
    b.classList.toggle('active', b.dataset.base === state.base);
  });
  document.querySelectorAll('[data-finish]').forEach((b) => {
    b.classList.toggle('active', b.dataset.finish === state.finish);
  });
}

function bindUI() {
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.addEventListener('click', () => {
      const name = b.dataset.view;
      if (name === 'reset') {
        state.dims = false;
        document.getElementById('t-dims').checked = false;
        dimGroup.visible = false;
        setView('iso');
        state.view = 'iso';
      } else {
        setView(name);
      }
      refreshButtons();
      hideHint();
    });
  });
  document.querySelectorAll('[data-base]').forEach((b) => {
    b.addEventListener('click', () => {
      state.base = b.dataset.base;
      applyBase();
      refreshButtons();
    });
  });
  document.querySelectorAll('[data-finish]').forEach((b) => {
    b.addEventListener('click', () => {
      state.finish = b.dataset.finish;
      applyFinish();
      refreshButtons();
    });
  });
  document.getElementById('t-dims').addEventListener('change', (e) => {
    state.dims = e.target.checked;
    dimGroup.visible = state.dims;
    setView(state.view);
  });
}

let hintTimer = null;
function hideHint() {
  const h = document.getElementById('hint');
  if (h && !h.classList.contains('fade')) h.classList.add('fade');
}
function scheduleHint() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(hideHint, 6000);
}

/* ---------------------------------------------------------- 리사이즈 */
function resize() {
  const w = host.clientWidth || 1;
  const h = host.clientHeight || 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);

/* ---------------------------------------------------------- 렌더 루프 */
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = performance.now();
  if (camAnim) {
    const k = Math.min(1, (t - camAnim.t0) / camAnim.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
    controls.target.lerpVectors(camAnim.fromTgt, camAnim.toTgt, e);
    if (k >= 1) camAnim = null;
  }
  // 360° 회전 시 바닥면이 가려지지 않도록 접지 그림자는 위에서 볼 때만
  ground.visible = camera.position.y > controls.target.y - 40;
  controls.update();
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------- 부트 */
async function boot() {
  await setupEnv();

  const loader = new THREE.TextureLoader();
  const [frontTex, backTex] = await Promise.all([
    loader.loadAsync('front.png?v=1'),
    loader.loadAsync('back.png?v=1'),
  ]);
  [frontTex, backTex].forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
  });

  const art = {
    front: frontTex,
    back: backTex,
    frontMask: buildMaskTexture(frontTex.image),
    backMask: buildMaskTexture(backTex.image),
  };

  const pouch = buildPouch(art);
  scene.add(pouch);

  ovFrontMat.userData.art = art.front;
  ovBackMat.userData.art = art.back;

  buildDims();
  applyBase();
  bindUI();
  refreshButtons();
  resize();
  setView('iso', false);
  animate();

  document.getElementById('loading').classList.add('hide');
  scheduleHint();
  window.__ready = true;
  window.__mockup = {
    ready: true,
    errors: window.__errors,
    state,
    setView: (n) => { setView(n, false); refreshButtons(); },
    setBase: (b) => { state.base = b; applyBase(); refreshButtons(); },
    setFinish: (f) => { state.finish = f; applyFinish(); refreshButtons(); },
    setDims: (on) => { state.dims = !!on; dimGroup.visible = !!on; document.getElementById('t-dims').checked = !!on; },
    info: () => ({
      view: state.view, base: state.base, finish: state.finish, dims: state.dims,
      camera: camera.position.toArray().map((v) => Math.round(v)),
      target: controls.target.toArray().map((v) => Math.round(v)),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  };
}

boot().catch((err) => {
  console.error(err);
  window.__bootError(err && err.message ? err.message : String(err));
});
