// Робо-ящеры: виды, характеристики, модели (собраны из простых фигур) и анимация.
// Все модели — машины, нарисованные в коде: металл, гидравлика, шестерни. Никаких чужих моделей и текстур.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, TAU = PI * 2;
// металл с отражениями окружения (карта окружения ставится в game.js через scene.environment)
export const SKIN = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.36, envMapIntensity: 1.0 });
export const HURT = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff4a1a, emissiveIntensity: 0.65, metalness: 0.4, roughness: 0.4 });
export const CHARGE = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff7a10, emissiveIntensity: 0.2, metalness: 0.62, roughness: 0.36 }); // замах: робот раскаляется
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true }); // светящиеся глаза-сенсоры

// ---------------- Виды ----------------
// Числа — для взрослой особи. Скорости в м/с, время роста в минутах.
export const SPECIES = {
  rex: {
    name: 'Тиран-Х', emoji: '🦖', diet: 'carn', mass: 8000, grow: 24,
    hp: 1600, dmg: 210, bleed: 1.6, reach: 3.4, cd: 1.3, walk: 2.4, trot: 5.2, sprint: 8.6, turn: 1.25, stam: 0.9,
    atk: 'Пресс', spec: 'Дробилка', specInfo: 'Гидравлическая челюсть сминает привод: враг хромает 7 с',
    info: 'Тяжёлая машина с гидропрессом вместо челюсти. Медленно поворачивает, но один укус Прайма решает бой.',
    hatch: 0.17, call: 0.45,
  },
  carno: {
    name: 'Таран-Бык', emoji: '🐂', diet: 'carn', mass: 1500, grow: 15,
    hp: 820, dmg: 105, bleed: 1.0, reach: 2.4, cd: 0.95, walk: 2.6, trot: 6.4, sprint: 12.5, turn: 1.9, stam: 1.0,
    atk: 'Укус', spec: 'Таран', specInfo: 'Разгон и удар стальными рогами. Сила = масса × скорость: разгонись — ударишь сильнее',
    info: 'Самый быстрый крупный робот. Догоняет почти всех, но на бегу плохо поворачивает.',
    hatch: 0.22, call: 0.7, charge: true,
  },
  deino: {
    name: 'Коготь', emoji: '🦅', diet: 'carn', mass: 80, grow: 9,
    hp: 230, dmg: 34, bleed: 2.4, reach: 1.1, cd: 0.55, walk: 2.0, trot: 5.0, sprint: 11.5, turn: 4.2, stam: 1.15,
    atk: 'Лезвие', spec: 'Захват', specInfo: 'Прыжок на спину врага: держится, режет и откачивает его энергию. Большой враг стряхнёт быстрее',
    info: 'Лёгкий охотник с лезвиями. Ходит отрядом, запрыгивает на крупных и высасывает их батарею.',
    hatch: 0.3, call: 1.5, pounce: true,
  },
  trike: {
    name: 'Щитоносец', emoji: '🦏', diet: 'herb', mass: 6000, grow: 20,
    hp: 1500, dmg: 130, bleed: 1.2, reach: 3.0, cd: 1.2, walk: 2.0, trot: 4.6, sprint: 8.0, turn: 1.3, stam: 0.9,
    atk: 'Бур', spec: 'Бур-таран', specInfo: 'Разгон и удар рогами-бурами. Щит спереди всегда гасит 45% урона',
    info: 'Танк. Не убегает: встречает врага лбом, бронированный щит держит удары спереди. Слабое место — бока и спина.',
    hatch: 0.18, call: 0.55, frontArmor: 0.45, charge: true,
  },
  stego: {
    name: 'Пилохвост', emoji: '🦕', diet: 'herb', mass: 4200, grow: 17,
    hp: 1300, dmg: 150, bleed: 2.2, reach: 3.6, cd: 1.15, walk: 1.8, trot: 3.8, sprint: 6.4, turn: 1.4, stam: 0.85,
    atk: 'Пила', spec: 'Вихрь пилы', specInfo: 'Разворот на месте: дисковая пила на хвосте режет всех вокруг, сильная течь масла',
    info: 'Медленный, но опасный сзади: на хвосте дисковая пила. Бьёт назад и в стороны, спереди уязвим.',
    hatch: 0.19, call: 0.6, tailAtk: true,
  },
  dryo: {
    name: 'Искра', emoji: '🦎', diet: 'herb', mass: 90, grow: 8,
    hp: 170, dmg: 20, bleed: 0.3, reach: 1.0, cd: 0.6, walk: 2.2, trot: 5.6, sprint: 13.2, turn: 4.6, stam: 1.3,
    atk: 'Шокер', spec: 'Рывок', specInfo: 'Электрорывок: 2 секунды почти без расхода заряда. Шокер на миг ослабляет приводы врага',
    info: 'Маленький и самый быстрый. Шокером сбивает погоню, а потом уходит рывком.',
    hatch: 0.32, call: 1.7,
  },
};
export const SP_KEYS = Object.keys(SPECIES);

// ---------------- Рост ----------------
export const STAGES = ['Прототип', 'Модель I', 'Модель II', 'Прайм'];
export const stageOf = g => (g >= 1 ? 3 : g >= 0.6 ? 2 : g >= 0.25 ? 1 : 0);
export const scaleOf = (S, g) => S.hatch + (1 - S.hatch) * Math.min(1, g);
export const massOf = (S, g) => S.mass * scaleOf(S, g) ** 3;
export const statK = g => 0.12 + 0.88 * Math.min(1, g); // сила и корпус растут с апгрейдом

// ---------------- Детали моделей ----------------
const _q = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3(), _e = new THREE.Euler();
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
function fin(g) { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
function ell(r, pos, rot = [0, 0, 0], seg = [14, 10]) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  g.scale(r[0], r[1], r[2]); g.applyQuaternion(_q.setFromEuler(_e.set(rot[0], rot[1], rot[2]))); g.translate(pos[0], pos[1], pos[2]);
  return fin(g);
}
function tube(a, b, r0, r1, seg = 10) {
  _dv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _dv.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.translate(0, len / 2, 0); g.applyQuaternion(_q.setFromUnitVectors(_Y, _dv.normalize())); g.translate(a[0], a[1], a[2]);
  return fin(g);
}
// конус от точки a к точке b (основание в a)
function spike(a, b, r, seg = 5) {
  _dv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _dv.length();
  const g = new THREE.ConeGeometry(r, len, seg);
  g.translate(0, len / 2, 0); g.applyQuaternion(_q.setFromUnitVectors(_Y, _dv.normalize())); g.translate(a[0], a[1], a[2]);
  return fin(g);
}

// Раскраска: металлические панели (швы, заклёпки), краска сверху, голый металл снизу.
const _c = new THREE.Color(), _c2 = new THREE.Color();
const u0 = (y, h) => y < h * 0.12;
const fr = v => v - Math.floor(v);
function paint(g, P, fixed, limb) {
  const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  const back = new THREE.Color(P.back), belly = new THREE.Color(P.belly), mark = new THREE.Color(P.mark || P.back);
  const pf = P.panel || 3;
  for (let i = 0; i < n; i += 3) {
    if (fixed) { _c.set(fixed); const s = Math.sin(i * 7.31) * 9137.1; _c.offsetHSL(0, 0, (fr(s) - 0.5) * 0.06); }
    else {
      const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      let t = (y - P.yLo) / (P.yHi - P.yLo); t = t < 0 ? 0 : t > 1 ? 1 : t; t = t * t * (3 - 2 * t);
      if (limb) { const u = y / (limb + 1e-3); t = 0.5 + 0.4 * (u > 1 ? 1 : u < 0 ? 0 : u); if (u < 0.12) t = 0.15; }
      _c.copy(belly).lerp(back, t > 0.42 ? 1 : 0.15);
      // швы между листами брони
      if (fr(z * pf + 0.13) < 0.05) _c.multiplyScalar(0.45);
      // полоса предупреждающей краски на спине
      if (P.hazard && t > 0.55 && fr((z + Math.abs(x)) * P.hazard) < 0.5) _c.lerp(mark, 0.85);
      else if (t > 0.42 && fr(z * pf * 0.5 + 0.7) < 0.12) _c.lerp(mark, 0.6);
      // заклёпки
      const h = fr(Math.sin(Math.floor(x * 6) * 12.9898 + Math.floor(y * 6) * 78.233 + Math.floor(z * 6) * 37.719) * 43758.5);
      if (h > 0.96) _c.offsetHSL(0, -0.05, 0.1);
      if (limb && u0(y, limb)) _c.lerp(mark, 0.35);
      const s = Math.sin(i * 12.9898) * 43758.5453; _c.offsetHSL(0, 0, (fr(s) - 0.5) * 0.025);
    }
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = _c.r; col[(i + k) * 3 + 1] = _c.g; col[(i + k) * 3 + 2] = _c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// поршень-гидравлика: блестящий шток + тёмный цилиндр
const STEEL = '#c3cad0', DARK = '#2b2e33', BRASS = '#b8913a';
function piston(list, a, b, r) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  list.push({ g: tube(a, m, r * 1.35, r * 1.35, 6), fixed: DARK });
  list.push({ g: tube(m, b, r * 0.7, r * 0.7, 6), fixed: STEEL });
}
// шестерня: диск + зубцы, ось по X
function gear(list, c, r, w, col = BRASS) {
  const g = new THREE.CylinderGeometry(r, r, w, 10, 1); g.rotateZ(PI / 2); g.translate(c[0], c[1], c[2]);
  list.push({ g: fin(g), fixed: col });
  const hub = new THREE.CylinderGeometry(r * 0.35, r * 0.35, w * 1.6, 6, 1); hub.rotateZ(PI / 2); hub.translate(c[0], c[1], c[2]);
  list.push({ g: fin(hub), fixed: DARK });
}

// ---------------- Скелет ----------------
// Модель описывается в «модельных» координатах (метры, взрослая особь), потом каждая часть
// переносится к своему шарниру. Шарниры: body → neck → head → jaw; body → tail0 → tail1 → tail2; body → ноги (бедро → колено).
function skeleton() {
  return { parts: { body: [], neck: [], head: [], jaw: [], tail0: [], tail1: [], tail2: [], eyes: [] }, piv: {}, legs: [] };
}
function put(sk, grp, g, fixed) { sk.parts[grp].push({ g, fixed }); }
function legPut(leg, lo, g, fixed) { (lo ? leg.lo : leg.up).push({ g, fixed }); }

function head(sk, P, N, h) {
  // h: { L, H, W, carn, beak }
  sk.piv.head = N;
  const skull = add3(N, [0, h.H * 0.08, h.L * 0.3]);
  put(sk, 'head', ell([h.W * 0.5, h.H * 0.5, h.L * 0.42], skull));
  put(sk, 'head', ell([h.W * 0.36, h.H * 0.34, h.L * 0.32], add3(N, [0, -h.H * 0.02, h.L * 0.72]), [0.08, 0, 0]));
  // глаза и надбровья
  for (const s of [-1, 1]) {
    put(sk, 'eyes', ell([h.W * 0.1, h.H * 0.08, h.W * 0.11], add3(N, [s * h.W * 0.45, h.H * 0.24, h.L * 0.42]), [0, 0, 0], [6, 4]), '#ffffff');
    put(sk, 'head', ell([h.W * 0.16, h.H * 0.07, h.L * 0.16], add3(N, [s * h.W * 0.38, h.H * 0.37, h.L * 0.42])), DARK);
    put(sk, 'head', ell([h.W * 0.05, h.H * 0.05, h.W * 0.05], add3(N, [s * h.W * 0.18, h.H * 0.12, h.L * 0.98]), [0, 0, 0], [5, 3]), DARK);
  }
  // гидроцилиндры челюсти
  for (const s of [-1, 1]) piston(sk.parts.head, add3(N, [s * h.W * 0.47, h.H * 0.12, h.L * 0.05]), add3(N, [s * h.W * 0.42, -h.H * 0.18, h.L * 0.28]), h.W * 0.05);
  const J = add3(N, [0, -h.H * 0.26, h.L * 0.08]);
  sk.piv.jaw = J;
  put(sk, 'jaw', ell([h.W * 0.34, h.H * 0.16, h.L * 0.46], add3(J, [0, -h.H * 0.06, h.L * 0.46])));
  if (h.carn) {
    // зубы сверху и снизу
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const z = h.L * (0.42 + i * 0.13), x = s * h.W * (0.3 - i * 0.03);
      put(sk, 'head', spike(add3(N, [x, -h.H * 0.22, z]), add3(N, [x, -h.H * 0.36, z + 0.02]), h.W * 0.05, 4), '#d9e0e6');
      put(sk, 'jaw', spike(add3(J, [x * 0.9, -h.H * 0.02, z - h.L * 0.06]), add3(J, [x * 0.9, h.H * 0.11, z - h.L * 0.04]), h.W * 0.04, 4), '#d9e0e6');
    }
  }
  if (h.beak) {
    put(sk, 'head', spike(add3(N, [0, -h.H * 0.08, h.L * 0.86]), add3(N, [0, -h.H * 0.24, h.L * 1.12]), h.W * 0.24, 5), h.beak);
    put(sk, 'jaw', spike(add3(J, [0, -h.H * 0.02, h.L * 0.78]), add3(J, [0, h.H * 0.02, h.L * 1.0]), h.W * 0.18, 5), h.beak);
  }
}

function tail(sk, T0, L, R, droop = 0.12) {
  const ks = [0.36, 0.34, 0.3], rs = [R, R * 0.62, R * 0.32, R * 0.07];
  let a = T0;
  for (let i = 0; i < 3; i++) {
    sk.piv['tail' + i] = a;
    const b = add3(a, [0, -L * ks[i] * droop * (i === 0 ? 1.2 : 0.4), -L * ks[i]]);
    put(sk, 'tail' + i, tube(a, b, rs[i], rs[i + 1], 7));
    if (i < 2) { put(sk, 'tail' + i, ell([rs[i + 1], rs[i + 1], rs[i + 1]], b, [0, 0, 0], [7, 5])); put(sk, 'tail' + i, tube(add3(b, [0, 0, 0.04]), add3(b, [0, 0, -0.04]), rs[i + 1] * 1.18, rs[i + 1] * 1.18, 8), DARK); }
    a = b;
  }
  sk.tailEnd = a;
}
// точка на хвосте по доле длины (0 — основание, 1 — кончик): нужна для шипов и пластин
function tailPoint(sk, u) {
  const p = [sk.piv.tail0, sk.piv.tail1, sk.piv.tail2, sk.tailEnd];
  const ks = [0.36, 0.34, 0.3];
  let acc = 0;
  for (let i = 0; i < 3; i++) {
    if (u <= acc + ks[i] || i === 2) { const k = Math.min(1, (u - acc) / ks[i]); return { grp: 'tail' + i, p: [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k, p[i][2] + (p[i + 1][2] - p[i][2]) * k] }; }
    acc += ks[i];
  }
}

// ---------- Двуногие ----------
function biped(p) {
  const sk = skeleton();
  const { hip, bl, bw, bh, bz } = p;
  sk.piv.body = [0, hip, 0];
  const ty = hip + bh * 0.12;
  put(sk, 'body', ell([bw / 2, bh / 2, bl / 2], [0, ty, bz], [-0.06, 0, 0], [18, 12]));
  put(sk, 'body', ell([bw * 0.44, bh * 0.42, bl * 0.3], [0, hip + bh * 0.05, bz - bl * 0.3]));        // таз
  put(sk, 'body', ell([bw * 0.36, bh * 0.38, bl * 0.28], [0, ty + bh * 0.06, bz + bl * 0.36], [-0.3, 0, 0])); // грудь
  for (const s of [-1, 1]) gear(sk.parts.body, [s * bw * 0.5, hip, 0], p.legW * 1.05, p.legW * 0.35);
  for (let i = 0; i < 5; i++) put(sk, 'body', ell([bw * 0.05, bh * 0.16, bl * 0.06], [0, ty + bh * 0.42, bz + bl * (0.3 - i * 0.16)], [0, 0, 0], [4, 3]), DARK);
  const C = [0, ty + bh * 0.18, bz + bl * 0.42];
  const N = add3(C, [0, Math.sin(p.neckA) * p.neckL, Math.cos(p.neckA) * p.neckL]);
  sk.piv.neck = C;
  put(sk, 'neck', tube(C, N, p.neckR * 1.25, p.neckR, 6));
  for (let i = 1; i < 4; i++) { const u = i / 4; put(sk, 'neck', tube(add3(C, [0, (N[1] - C[1]) * u - 0.02, (N[2] - C[2]) * u - 0.02]), add3(C, [0, (N[1] - C[1]) * u + 0.02, (N[2] - C[2]) * u + 0.02]), p.neckR * 1.3, p.neckR * 1.3, 6), DARK); }
  put(sk, 'neck', ell([p.neckR * 1.05, p.neckR * 1.05, p.neckR * 1.05], N, [0, 0, 0], [7, 5]));
  head(sk, p, N, { L: p.headL, H: p.headH, W: p.headW, carn: p.carn, beak: p.beak });
  tail(sk, [0, hip + bh * 0.1, bz - bl * 0.45], p.tailL, p.tailR, 0.1);
  // ручки
  for (const s of [-1, 1]) {
    const S = [s * bw * 0.36, ty - bh * 0.12, bz + bl * 0.38], E = add3(S, [s * 0.03, -p.armL * 0.38, p.armL * 0.22]), Hd = add3(E, [0, -p.armL * 0.08, p.armL * 0.45]);
    sk.arm = sk.arm || {}; sk.arm[s] = [S, E, Hd];
    put(sk, 'body', tube(S, E, p.armR, p.armR * 0.8, 5));
    put(sk, 'body', tube(E, Hd, p.armR * 0.8, p.armR * 0.5, 5));
    for (const d of [-1, 1]) put(sk, 'body', spike(Hd, add3(Hd, [d * p.armR * 0.6, -p.armL * 0.12, p.armL * 0.16]), p.armR * 0.3, 4), STEEL);
  }
  // ноги: бедро → колено (вперёд) → голень назад → плюсна вниз → пальцы
  for (const s of [-1, 1]) {
    const H = [s * bw * 0.4, hip, 0];
    const K = add3(H, [s * 0.01, -0.45 * hip, 0.17 * hip]);
    const A = add3(K, [0, -0.4 * hip, -0.25 * hip]);
    const F = add3(A, [0, -0.15 * hip, 0.08 * hip]);
    const leg = { hip: H, knee: K, up: [], lo: [], ph: s > 0 ? 0 : PI, front: false };
    legPut(leg, 0, ell([p.legW * 0.95, hip * 0.3, p.legW * 1.7], add3(H, [0, -hip * 0.1, hip * 0.02]), [-0.35, 0, 0]));
    legPut(leg, 0, tube(add3(H, [0, -hip * 0.2, 0]), K, p.legW * 0.8, p.legW * 0.55, 6));
    { const jg = new THREE.CylinderGeometry(p.legW * 0.55, p.legW * 0.55, p.legW * 1.3, 8, 1); jg.rotateZ(PI / 2); jg.translate(K[0], K[1], K[2]); legPut(leg, 1, fin(jg), DARK); }
    piston(leg.up, add3(H, [s * p.legW * 0.9, -hip * 0.05, -p.legW * 0.6]), add3(K, [s * p.legW * 0.7, hip * 0.02, -p.legW * 0.4]), p.legW * 0.16);
    piston(leg.lo, add3(K, [s * p.legW * 0.55, -hip * 0.02, -p.legW * 0.55]), add3(A, [s * p.legW * 0.4, hip * 0.02, -p.legW * 0.2]), p.legW * 0.12);
    legPut(leg, 1, tube(K, A, p.legW * 0.55, p.legW * 0.32, 6));
    legPut(leg, 1, tube(A, add3(F, [0, 0.02, 0]), p.legW * 0.32, p.legW * 0.26, 5));
    for (const d of [-1, 0, 1]) legPut(leg, 1, spike(add3(F, [0, 0.03 * hip, 0]), add3(F, [d * p.legW * 0.55, 0.005, p.legW * (d ? 0.9 : 1.15)]), p.legW * 0.16, 4), DARK);
    if (p.sickle) legPut(leg, 1, spike(add3(F, [0, 0.06 * hip, 0.02]), add3(F, [0, 0.16 * hip, p.legW * 1.1]), p.legW * 0.14, 4), STEEL);
    sk.legs.push(leg);
  }
  return sk;
}

// ---------- Четвероногие ----------
function quad(p) {
  const sk = skeleton();
  const { hip, sh, bl, bw, bh, bz } = p;
  const midY = (hip + sh) / 2 + bh * 0.12, tilt = Math.atan((hip - sh) / bl) * 0.8;
  sk.piv.body = [0, midY - bh * 0.12, 0];
  put(sk, 'body', ell([bw / 2, bh / 2, bl / 2], [0, midY, bz], [tilt, 0, 0], [18, 12]));
  put(sk, 'body', ell([bw * 0.42, bh * 0.4, bl * 0.28], [0, hip + bh * 0.08, bz - bl * 0.32]));
  for (const L of [{ z: bz - bl * 0.28, y: hip }, { z: bz + bl * 0.3, y: sh }]) for (const s of [-1, 1]) gear(sk.parts.body, [s * bw * 0.48, L.y, L.z], p.legW * 1.0, p.legW * 0.3);
  const C = [0, sh + bh * 0.12, bz + bl * 0.44];
  const N = add3(C, [0, Math.sin(p.neckA) * p.neckL, Math.cos(p.neckA) * p.neckL]);
  sk.piv.neck = C;
  put(sk, 'neck', tube(C, N, p.neckR * 1.2, p.neckR, 8));
  head(sk, p, N, { L: p.headL, H: p.headH, W: p.headW, beak: p.beak });
  tail(sk, [0, hip + bh * 0.08, bz - bl * 0.46], p.tailL, p.tailR, 0.14);
  const legsDef = [
    { z: bz - bl * 0.28, y: hip, front: false, w: p.legW },
    { z: bz + bl * 0.3, y: sh, front: true, w: p.legW * 0.85 },
  ];
  for (const L of legsDef) for (const s of [-1, 1]) {
    const H = [s * bw * 0.38, L.y, L.z];
    const K = add3(H, [s * 0.02, -0.5 * L.y, L.front ? -0.06 * L.y : 0.1 * L.y]);
    const F = add3(K, [s * 0.01, -0.5 * L.y + 0.06, L.front ? 0.06 * L.y : -0.1 * L.y]);
    // диагональная рысь: левый-передний с правым-задним
    const leg = { hip: H, knee: K, up: [], lo: [], ph: (s > 0) === L.front ? 0 : PI, front: L.front };
    legPut(leg, 0, ell([L.w * 1.0, L.y * 0.32, L.w * 1.35], add3(H, [0, -L.y * 0.2, 0]), [L.front ? 0.1 : -0.15, 0, 0]));
    legPut(leg, 0, tube(add3(H, [0, -L.y * 0.25, 0]), K, L.w * 0.8, L.w * 0.65, 6));
    legPut(leg, 1, tube(K, F, L.w * 0.65, L.w * 0.55, 6));
    { const jg = new THREE.CylinderGeometry(L.w * 0.72, L.w * 0.72, L.w * 1.5, 8, 1); jg.rotateZ(PI / 2); jg.translate(K[0], K[1], K[2]); legPut(leg, 1, fin(jg), DARK); }
    piston(leg.up, add3(H, [s * L.w * 1.05, -L.y * 0.12, -L.w * 0.5]), add3(K, [s * L.w * 0.85, L.y * 0.04, -L.w * 0.4]), L.w * 0.16);
    legPut(leg, 1, ell([L.w * 0.75, 0.06 + L.w * 0.25, L.w * 0.85], add3(F, [0, 0.03, L.w * 0.15]), [0, 0, 0], [7, 4]));
    for (const d of [-1, 0, 1]) legPut(leg, 1, ell([L.w * 0.16, L.w * 0.14, L.w * 0.2], add3(F, [d * L.w * 0.42, 0.02, L.w * 0.85]), [0, 0, 0], [5, 3]), DARK);
    sk.legs.push(leg);
  }
  return sk;
}

// ---------- Внешность каждого вида ----------
const MODELS = {
  rex() {
    const p = { hip: 3.0, bl: 4.8, bw: 2.0, bh: 2.5, bz: 0.4, neckL: 1.3, neckR: 0.62, neckA: 0.45, headL: 1.7, headH: 0.9, headW: 0.78,
      tailL: 5.8, tailR: 0.78, legW: 0.56, armL: 0.75, armR: 0.13, carn: true };
    const sk = biped(p);
    sk.pal = { back: '#6b737c', belly: '#a9b0b6', mark: '#8c2a1e', yLo: 2.4, yHi: 4.1, panel: 1.6 }; sk.eye = '#ff3a2a';
    for (let i = 0; i < 4; i++) put(sk, 'body', tube([0.35, 3.9 - i * 0.05, -0.2 - i * 0.45], [0.55, 4.4 - i * 0.05, -0.45 - i * 0.45], 0.09, 0.07, 6), DARK); // выхлопные трубы
    sk.len = 11; sk.r = 2.2;
    return sk;
  },
  carno() {
    const p = { hip: 2.1, bl: 3.1, bw: 1.2, bh: 1.55, bz: 0.3, neckL: 1.05, neckR: 0.36, neckA: 0.5, headL: 0.85, headH: 0.58, headW: 0.48,
      tailL: 4.0, tailR: 0.46, legW: 0.34, armL: 0.32, armR: 0.07, carn: true };
    const sk = biped(p);
    const N = sk.piv.head;
    for (const s of [-1, 1]) put(sk, 'head', spike(add3(N, [s * 0.18, 0.32, 0.32]), add3(N, [s * 0.42, 0.62, 0.18]), 0.09, 5), STEEL);
    for (let i = 0; i < 6; i++) put(sk, 'body', ell([0.08, 0.06, 0.1], [0, 2.6 - i * 0.02, 1.2 - i * 0.5], [0, 0, 0], [5, 3]), DARK);
    sk.pal = { back: '#8c3b22', belly: '#a2a8ae', mark: '#2a2d31', yLo: 1.6, yHi: 2.9, panel: 2.4 }; sk.eye = '#ffb000';
    sk.len = 8; sk.r = 1.4;
    return sk;
  },
  deino() {
    const p = { hip: 0.86, bl: 1.15, bw: 0.42, bh: 0.55, bz: 0.08, neckL: 0.55, neckR: 0.12, neckA: 0.85, headL: 0.4, headH: 0.21, headW: 0.18,
      tailL: 1.7, tailR: 0.14, legW: 0.12, armL: 0.58, armR: 0.045, carn: true, sickle: true };
    const sk = biped(p);
    // перья: гребень на голове, «крылья» на руках, веер на хвосте
    const N = sk.piv.head;
    for (let i = 0; i < 4; i++) put(sk, 'head', spike(add3(N, [0, 0.08, 0.14 - i * 0.06]), add3(N, [0, 0.22 - i * 0.02, 0.02 - i * 0.1]), 0.03, 4), STEEL);
    for (const s of [-1, 1]) { const [S0, E, Hd] = sk.arm[s]; for (let i = 0; i < 5; i++) { const u = i / 4, b = [E[0] + (Hd[0] - E[0]) * u, E[1] + (Hd[1] - E[1]) * u, E[2] + (Hd[2] - E[2]) * u]; put(sk, 'body', spike(b, add3(b, [s * 0.05, -0.2, -0.12]), 0.04, 3), '#25344a'); } }
    for (let i = 0; i < 6; i++) { const t = tailPoint(sk, 0.55 + i * 0.08); for (const s of [-1, 1]) put(sk, t.grp, spike(t.p, add3(t.p, [s * 0.22, 0.02, -0.08]), 0.04, 3), STEEL); }
    sk.pal = { back: '#2f4058', belly: '#a9b3bd', mark: '#29e6ff', yLo: 0.7, yHi: 1.25, panel: 7, hazard: 0 }; sk.eye = '#29e6ff';
    sk.len = 3.2; sk.r = 0.5;
    return sk;
  },
  dryo() {
    const p = { hip: 0.8, bl: 0.95, bw: 0.38, bh: 0.5, bz: 0.06, neckL: 0.5, neckR: 0.1, neckA: 0.95, headL: 0.3, headH: 0.18, headW: 0.16,
      tailL: 1.55, tailR: 0.13, legW: 0.12, armL: 0.32, armR: 0.035, beak: '#6f767d' };
    const sk = biped(p);
    sk.pal = { back: '#d2a51e', belly: '#b3b9bf', mark: '#25272b', yLo: 0.65, yHi: 1.15, panel: 8, hazard: 6 }; sk.eye = '#62f0ff';
    { const N = sk.piv.head; put(sk, 'head', tube(add3(N, [0.05, 0.1, 0.05]), add3(N, [0.08, 0.27, -0.08]), 0.012, 0.01, 4), DARK); put(sk, 'eyes', ell([0.025, 0.025, 0.025], add3(N, [0.08, 0.28, -0.085]), [0, 0, 0], [5, 3]), '#ffffff'); } // антенна
    sk.len = 2.8; sk.r = 0.45;
    return sk;
  },
  trike() {
    const p = { hip: 2.2, sh: 1.85, bl: 4.3, bw: 2.4, bh: 2.2, bz: 0, neckL: 0.55, neckR: 0.6, neckA: -0.15, headL: 1.7, headH: 1.0, headW: 0.95,
      tailL: 2.9, tailR: 0.58, legW: 0.5, beak: '#5f666c' };
    const sk = quad(p);
    const N = sk.piv.head;
    // воротник-щит, два рога над глазами и рог на носу
    put(sk, 'head', ell([1.45, 1.25, 0.16], add3(N, [0, 0.75, -0.15]), [-0.75, 0, 0], [12, 8]), '#4f5b33');
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; put(sk, 'head', ell([0.13, 0.13, 0.1], add3(N, [Math.sin(a) * 1.42, 0.75 + Math.cos(a) * 1.2 * 0.66, -0.15 - Math.cos(a) * 0.82]), [0, 0, 0], [5, 3]), '#e0a020'); }
    for (const s of [-1, 1]) put(sk, 'head', spike(add3(N, [s * 0.33, 0.48, 0.55]), add3(N, [s * 0.42, 1.25, 1.85]), 0.13, 6), STEEL);
    put(sk, 'head', spike(add3(N, [0, 0.25, 1.3]), add3(N, [0, 0.72, 1.6]), 0.11, 5), STEEL);
    sk.pal = { back: '#5a6838', belly: '#9ea4a2', mark: '#e0a020', yLo: 1.4, yHi: 3.2, panel: 1.8 }; sk.eye = '#55ff70';
    sk.frill = true;
    sk.len = 8.5; sk.r = 2.0;
    return sk;
  },
  stego() {
    const p = { hip: 2.6, sh: 1.35, bl: 4.0, bw: 1.8, bh: 2.0, bz: -0.1, neckL: 1.1, neckR: 0.35, neckA: -0.35, headL: 0.65, headH: 0.36, headW: 0.34,
      tailL: 3.6, tailR: 0.5, legW: 0.42, beak: '#61686e' };
    const sk = quad(p);
    // пластины вдоль спины и хвоста, шипы на конце хвоста
    const PL = '#e07a1a';
    for (let i = 0; i < 7; i++) {
      const z = 1.7 - i * 0.55, y = 2.0 + 1.2 * Math.sin((i + 0.6) / 7 * PI), h = 0.5 + 0.75 * Math.sin((i + 0.5) / 7 * PI);
      for (const s of [-1, 1]) put(sk, 'body', ell([0.06, h * 0.6, h * 0.42], [s * 0.18, y + h * 0.3, z + s * 0.12], [0.15, 0, s * 0.12], [6, 5]), PL);
    }
    for (let i = 0; i < 4; i++) { const t = tailPoint(sk, 0.08 + i * 0.12), h = 0.45 - i * 0.08; for (const s of [-1, 1]) put(sk, t.grp, ell([0.05, h * 0.6, h * 0.42], add3(t.p, [s * 0.12, 0.28 + h * 0.2, s * 0.1]), [0.2, 0, s * 0.15], [6, 4]), PL); }
    sk.saw = { at: tailPoint(sk, 0.93).p, r: 0.78 }; // дисковая пила на конце хвоста
    sk.pal = { back: '#3c5a5e', belly: '#a5adb0', mark: '#e07a1a', yLo: 1.3, yHi: 3.0, panel: 2 }; sk.eye = '#ff8a1a';
    sk.len = 8.5; sk.r = 1.7;
    return sk;
  },
};

// ---------------- Сборка ----------------
const cache = {};
const shadowGeo = new THREE.CircleGeometry(1, 14).rotateX(-PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false });

function mergeAt(list, P, piv, limb) {
  if (!list.length) return null;
  const gs = list.map(({ g, fixed }) => paint(g.clone(), P, fixed, limb));
  const m = mergeGeometries(gs);
  m.translate(-piv[0], -piv[1], -piv[2]);
  m.computeBoundingSphere();
  return m;
}
function geos(key) {
  if (cache[key]) return cache[key];
  const sk = MODELS[key]();
  const P = sk.pal, pv = sk.piv;
  const out = { sk };
  for (const k of ['body', 'neck', 'head', 'jaw', 'tail0', 'tail1', 'tail2']) out[k] = mergeAt(sk.parts[k], P, pv[k]);
  out.eyes = mergeAt(sk.parts.eyes.map(o => ({ g: o.g, fixed: sk.eye || '#7fe8ff' })), P, pv.head);
  if (sk.saw) {
    const parts = [], r = sk.saw.r;
    const disc = new THREE.CylinderGeometry(r, r, 0.07, 14, 1); disc.rotateZ(PI / 2); parts.push({ g: fin(disc), fixed: STEEL });
    const hub = new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.16, 8, 1); hub.rotateZ(PI / 2); parts.push({ g: fin(hub), fixed: '#e07a1a' });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; parts.push({ g: spike([0, Math.sin(a) * r * 0.92, Math.cos(a) * r * 0.92], [0, Math.sin(a + 0.35) * r * 1.22, Math.cos(a + 0.35) * r * 1.22], 0.06, 3), fixed: '#e9eef2' }); }
    out.saw = mergeAt(parts, P, [0, 0, 0]);
  }
  out.legs = sk.legs.map(l => ({ l, up: mergeAt(l.up, P, l.hip, l.hip[1] * 1.15), lo: mergeAt(l.lo, P, l.knee, l.hip[1] * 1.15) }));
  return (cache[key] = out);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function buildDino(key) {
  const G = geos(key), sk = G.sk, pv = sk.piv;
  const meshes = [];
  const mesh = g => { const m = new THREE.Mesh(g, SKIN); m.castShadow = true; meshes.push(m); return m; };
  const node = (parent, at, g) => { const o = new THREE.Group(); o.position.set(at[0], at[1], at[2]); o.rotation.order = 'YXZ'; if (g) o.add(mesh(g)); parent.add(o); return o; };
  const root = new THREE.Group();
  const body = node(root, pv.body, G.body);
  const neck = node(body, sub(pv.neck, pv.body), G.neck);
  const headN = node(neck, sub(pv.head, pv.neck), G.head);
  const jaw = node(headN, sub(pv.jaw, pv.head), G.jaw);
  if (G.eyes) headN.add(new THREE.Mesh(G.eyes, GLOW));
  const t0 = node(body, sub(pv.tail0, pv.body), G.tail0);
  const t1 = node(t0, sub(pv.tail1, pv.tail0), G.tail1);
  const t2 = node(t1, sub(pv.tail2, pv.tail1), G.tail2);
  const saw = G.saw ? node(t2, sub(sk.saw.at, pv.tail2), G.saw) : null;
  const legs = G.legs.map(({ l, up, lo }) => {
    const hip = node(body, sub(l.hip, pv.body), up);
    const knee = node(hip, sub(l.knee, l.hip), lo);
    return { hip, knee, ph: l.ph, front: l.front, h: l.hip[1] };
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.scale.set(sk.r * 1.1, 1, sk.len * 0.42); shadow.position.y = 0.06; shadow.renderOrder = -1;
  root.add(shadow);
  return {
    root, body, neck, head: headN, jaw, tail: [t0, t1, t2], legs, meshes, shadow, saw,
    bodyY: pv.body[1], hip: sk.legs[0].hip[1], len: sk.len, r: sk.r, quad: sk.legs.length > 2,
    headPt: [pv.head[0], pv.head[1], pv.head[2] + 0.6 * (sk.len / 8)],
  };
}

export function setHurt(m, on) { setTint(m, on ? 'hurt' : null); }
// подсветка: 'hurt' — вспышка от удара, 'charge' — замах (видно, что сейчас ударит)
export function setTint(m, k) {
  if (m.tint === k) return; m.tint = k;
  const mat = k === 'hurt' ? HURT : k === 'charge' ? CHARGE : SKIN;
  for (const mesh of m.meshes) mesh.material = mat;
}

// ---------------- Анимация ----------------
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const sm = u => u * u * (3 - 2 * u);
// e: { m, S, scale, spd, turn, rest(0..1), dead(0..1), act:{k,t,d}, phase, swim, slope }
export function animate(e, dt, time) {
  const m = e.m, S = e.S, sc = e.scale;
  const stride = m.hip * (m.quad ? 2.2 : 2.6) * sc;
  e.phase = (e.phase || 0) + (e.spd * dt) / stride * TAU;
  const ratio = cl(e.spd / (S.sprint * sc * 0.9 + 0.01));
  e.mv = (e.mv || 0) + ((e.spd > 0.15 ? 1 : 0) - (e.mv || 0)) * Math.min(1, dt * 6);
  const mv = e.mv * (1 - e.rest) * (1 - e.dead);
  const amp = (m.quad ? 0.3 : 0.38) + 0.32 * ratio;
  const ph = e.phase, rest = sm(cl(e.rest)), dead = sm(cl(e.dead));
  const breath = Math.sin(time * 2.1 + (e.seed || 0)) * 0.012;

  // действие (укус, спецприём, зов, еда, питьё)
  let jaw = 0.04 + breath, neckX = 0, neckY = 0, headX = 0, lunge = 0, tailWhip = 0, crouch = 0;
  const A = e.act;
  if (A) {
    const u = cl(A.t / A.d);
    if (A.k === 'bite' || A.k === 'spec') {
      if (S.tailAtk) { const W = 0.45; tailWhip = (u < W ? -0.55 * sm(u / W) : -0.55 + 2.1 * sm(cl((u - W) / 0.2)) * (1 - sm(cl((u - 0.7) / 0.3)))) * (A.k === 'spec' ? 1.25 : 1.0) * (A.side || 1); }
      else {
        const W = 0.47, wind = u < W ? u / W : 1, snap = u >= W ? cl((u - W) / 0.12) : 0, back = u >= W + 0.12 ? 1 - (u - W - 0.12) / (1 - W - 0.12) : 1;
        const big = A.k === 'spec' ? 1.35 : 1;
        // замах: голова назад и вверх, пасть широко; удар: резкий выпад вперёд и захлоп
        jaw = u < W ? 0.85 * big * sm(wind) : 0.85 * big * (1 - snap) * back + 0.04;
        neckX = u < W ? -0.5 * big * sm(wind) : (-0.5 + 1.15 * snap) * big * back;
        headX = u < W ? -0.25 * sm(wind) : 0.3 * snap * back;
        lunge = u < W ? -0.12 * sm(wind) : (-0.12 + 0.42 * snap) * big * back;
        if (m.quad) { neckX = u < W ? -0.45 * sm(wind) : (-0.45 + 1.1 * snap) * back; headX = u < W ? -0.3 * sm(wind) : 0.35 * snap * back; jaw = 0.1; }
        if (A.k === 'spec' && S.charge) { neckX = 0.5; headX = 0.35; jaw = 0.12; lunge = 0.15; } // таран: голова опущена, рога вперёд
        if (A.k === 'spec' && S.pounce) { crouch = Math.sin(u * PI); neckX = -0.3 * crouch; }
      }
    } else if (A.k === 'call') {
      const k = Math.sin(u * PI);
      jaw = 0.75 * k; neckX = -0.55 * k; headX = -0.2 * k;
    } else if (A.k === 'eat' || A.k === 'drink') {
      const k = cl(A.t / 0.4) * cl((A.d - A.t) / 0.3);
      neckX = (m.quad ? 0.55 : 0.95) * k; headX = (m.quad ? 0.25 : 0.35) * k;
      jaw = A.k === 'eat' ? 0.12 + 0.18 * Math.max(0, Math.sin(time * 11)) * k : 0.08 + 0.05 * Math.sin(time * 14) * k;
    }
  }

  // туловище
  const b = m.body;
  const bob = -Math.abs(Math.sin(ph)) * 0.035 * m.hip * mv * (0.6 + ratio);
  b.position.y = m.bodyY + bob - m.hip * 0.3 * crouch - m.hip * 0.42 * rest - m.hip * 0.5 * dead + (e.swimY || 0);
  b.position.z = lunge * m.len * 0.1;
  b.rotation.x = (e.slope || 0) * (1 - dead) + 0.05 * ratio * mv - (m.quad ? 0 : 0.04 * rest) + breath * 0.5;
  b.rotation.z = -(e.turn || 0) * 0.06 * mv + dead * 1.42;
  b.rotation.y = A && A.k === 'spec' && S.tailAtk ? sm(cl(A.t / A.d)) * TAU * (A.side || 1) : 0;
  if (m.saw) m.saw.rotation.x += dt * (A && (A.k === 'bite' || A.k === 'spec') ? 38 : 2.5) * (1 - dead);
  b.scale.set(1, 1 + breath, 1);

  // шея и голова
  m.neck.rotation.x = neckX + 0.15 * rest + Math.sin(ph * 2) * 0.03 * mv - 0.25 * dead;
  m.neck.rotation.y = neckY + cl(e.turn || 0, -1.5, 1.5) * 0.12 + Math.sin(time * 0.5 + (e.seed || 0)) * 0.05 * (1 - mv);
  m.head.rotation.x = headX + Math.sin(ph * 2 + 0.5) * 0.04 * mv;
  m.jaw.rotation.x = jaw + 0.3 * dead;

  // хвост: волна, отстаёт при повороте, удар хвостом
  const tw = Math.sin(time * 1.4 + (e.seed || 0));
  for (let i = 0; i < 3; i++) {
    const t = m.tail[i];
    t.rotation.y = tw * 0.05 * (1 + i * 0.5) + Math.sin(ph - i * 0.9) * 0.05 * mv - (e.turn || 0) * 0.13 * (i + 1) * 0.5 + tailWhip * (0.55 - i * 0.1);
    t.rotation.x = (i === 0 ? -0.06 * ratio * mv + 0.12 * rest : 0.03 * rest) + dead * 0.08;
  }

  // ноги
  for (const L of m.legs) {
    const s = Math.sin(ph + L.ph), c = Math.cos(ph + L.ph);
    let hx = -s * amp * mv, kx = Math.max(0, c) * amp * (m.quad ? 0.7 : 1.1) * mv;
    if (m.quad && L.front) kx = -kx * 0.6; // передние гнутся назад
    if (rest > 0) {
      if (m.quad) { hx += (L.front ? -0.25 : 0.55) * rest; kx += (L.front ? 0.9 : -1.2) * rest; }
      else { hx += -1.05 * rest; kx += 1.9 * rest; }
    }
    if (dead > 0) { hx = hx * (1 - dead) + (L.front ? -0.3 : 0.25) * dead; kx *= 1 - dead; }
    if (crouch > 0 && !m.quad) { hx += -0.9 * crouch; kx += 1.5 * crouch; }
    L.hip.rotation.x = hx; L.knee.rotation.x = kx;
  }
}

// Заполнение модели для иконки в меню: строим один раз и рендерим.
export function speciesStats(key) {
  const S = SPECIES[key];
  return {
    hp: Math.round(S.hp / 16), dmg: Math.round(S.dmg / 2.2), spd: Math.round(S.sprint / 13.5 * 100), grow: S.grow,
  };
}
