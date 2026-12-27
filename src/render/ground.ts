/**
 * Mặt đất 3D của trận: đồng cỏ, lòng sông, đường đắp nổi và cầu gỗ, chụp thành một tấm nền.
 * Máy nhìn chếch xuống, nhưng trục dọc được kéo giãn đúng bằng phần bị chếch mất,
 * nên mỗi ô trên màn hình vẫn vuông và khớp với luật chơi.
 */
import * as THREE from 'three';
import { seasonIdOf, type SeasonId } from '../data/seasons';
import type { Chapter } from '../data/types';
import { COLS, ROWS, makeRng, type Battle } from '../sim/battle';
import { GOLD, add, ball, group, lazy, mat, strand, V } from './clay';
import { H, TILE, W } from './grid';
import { INK, waves, type Ctx } from './paint';
import type { Steps } from './ahead';
import { castleMaterials, type Grove } from './scenery';
import { canShoot, precompile, settled, shootThing, type Lens } from './studio';

const PITCH = 0.96;
const LENS: Lens = { pitch: PITCH, line: 0, ink: '', span: 680 };
const WATER_Y = -14;
const BED_Y = -26;
const ROAD_Y = 3.4;
const DECK_Y = 5;

export const isWater = (chapter: Chapter, c: number, r: number) =>
  chapter.tiles[Math.max(0, Math.min(ROWS - 1, r))][Math.max(0, Math.min(COLS - 1, c))] === '~';

/** Bán kính bo ở chỗ đường rẽ. */
const BEND = 29;

export function lanePath(ctx: Ctx, chapter: Chapter): void {
  ctx.beginPath();
  for (const lane of chapter.lanes) {
    const at = lane.map(([c, r]) => [(c + 0.5) * TILE, (r + 0.5) * TILE]);
    lane.forEach(([c, r], i) => {
      const [x, y] = at[i];
      if (!i) ctx.moveTo(x - (c < 0 ? TILE : 0), y - (r < 0 ? TILE : 0));
      else if (i < lane.length - 1) ctx.arcTo(x, y, at[i + 1][0], at[i + 1][1], BEND);
      else ctx.lineTo(x, y);
    });
  }
}

// ---------- Mùa ----------
/** Mỗi trận mang một mùa (xem data/seasons.ts): màu cỏ, loại cây trong rừng, màu hoa. */
export interface Season {
  base: string;
  /** Loang màu: hai tông hay gặp rồi một tông điểm, dạng "đỏ,lục,lam". */
  wash: [string, string, string];
  /** Ngọn cỏ: gốc sẫm, thân, ngọn sáng. */
  blade: [string, string, string];
  /** Để trống là mùa không có hoa cỏ. */
  bloom: string[];
  groves: Grove[];
  /** Tuyết phủ núi, cây, mái thành; mặt nước có băng trôi. */
  snow?: boolean;
}
const SEASONS: Record<SeasonId, Season> = {
  xuan: { base: '#93c274', wash: ['92,164,96', '178,214,120', '226,210,126'], blade: ['#3f8a4c', '#64a857', '#a5cf6c'], bloom: ['#fff6e4', '#f59ac0', '#ffd45e'], groves: ['peach', 'leaf', 'pine'] },
  ha: { base: '#7fb878', wash: ['62,142,104', '148,200,118', '204,204,118'], blade: ['#2f7a52', '#4f9a5a', '#92c46a'], bloom: ['#ffffff', '#ffd45e', '#b9a2ee'], groves: ['bamboo', 'leaf', 'pine'] },
  thu: { base: '#b5b769', wash: ['142,158,82', '216,194,100', '218,160,84'], blade: ['#7d8a3e', '#a3a24a', '#dcc56a'], bloom: ['#ffb347', '#fff1c4', '#e8683c'], groves: ['maple', 'pine', 'maple'] },
  // Tùng, trúc, mai: ba người bạn mùa rét
  dong: { base: '#d6e3ec', wash: ['172,198,218', '240,247,252', '200,204,190'], blade: ['#8b8762', '#aea67c', '#e4e8df'], bloom: [], groves: ['plum', 'pine', 'bamboo'], snow: true },
};
export const seasonOf = (chapter: Chapter): Season => SEASONS[seasonIdOf(chapter)];

/** Nền cỏ loang màu như thấm lụa. */
export function paintGrass(ctx: Ctx, rng: () => number, season: Season): void {
  ctx.fillStyle = season.base;
  ctx.fillRect(0, 0, W, H);
  const blot = (r: number, a: number) => {
    const x = rng() * W;
    const y = rng() * H;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = season.wash[rng() < 0.48 ? 0 : rng() < 0.66 ? 1 : 2];
    g.addColorStop(0, `rgba(${c},${a})`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < 40; i++) blot(60 + rng() * 120, 0.36);
  for (let i = 0; i < 130; i++) blot(14 + rng() * 34, 0.3);
}

// ---------- Hình thế ----------
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ripple = (x: number, y: number) => Math.sin(x * 0.061 + y * 0.023) + Math.sin(y * 0.083 - x * 0.031 + 1.7) * 0.7 + Math.sin((x + y) * 0.17) * 0.35;

/** Khoảng cách tới mép nước: dương là trên bờ, âm là trong lòng sông. */
function shoreDistance(chapter: Chapter, x: number, y: number): number {
  const c0 = Math.floor(x / TILE), r0 = Math.floor(y / TILE);
  const wet = isWater(chapter, c0, r0);
  let best = TILE;
  for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
    if (isWater(chapter, c, r) === wet) continue;
    const dx = Math.max(c * TILE - x, 0, x - (c + 1) * TILE);
    const dy = Math.max(r * TILE - y, 0, y - (r + 1) * TILE);
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return wet ? -best : best;
}

/** Các khúc đường thẳng nối nhau, chỗ rẽ chia thành nhiều khúc ngắn theo cung tròn của `lanePath`. */
const runs = new WeakMap<Chapter, number[][]>();
function runsOf(chapter: Chapter): number[][] {
  let list = runs.get(chapter);
  if (!list) {
    list = [];
    for (const lane of chapter.lanes) {
      const at = lane.map(([c, r]) => [(c + 0.5) * TILE, (r + 0.5) * TILE]);
      let [px, py] = at[0];
      const to = (x: number, y: number) => { if (x !== px || y !== py) list!.push([px, py, x, y]); px = x; py = y; };
      for (let i = 1; i < at.length; i++) {
        const [x, y] = at[i];
        if (i === at.length - 1) { to(x, y); break; }
        const ux = Math.sign(x - at[i - 1][0]), uy = Math.sign(y - at[i - 1][1]);
        const vx = Math.sign(at[i + 1][0] - x), vy = Math.sign(at[i + 1][1] - y);
        if (ux * vx + uy * vy !== 0) { to(x, y); continue; } // đi thẳng, không rẽ
        // Tâm cung nằm phía trong góc rẽ
        const cx = x + (vx - ux) * BEND, cy = y + (vy - uy) * BEND;
        for (let k = 0; k <= 5; k++) {
          const a = (k / 5) * (Math.PI / 2);
          to(cx - vx * BEND * Math.cos(a) + ux * BEND * Math.sin(a), cy - vy * BEND * Math.cos(a) + uy * BEND * Math.sin(a));
        }
      }
    }
    runs.set(chapter, list);
  }
  return list;
}

function roadDistance(chapter: Chapter, x: number, y: number): number {
  let best = Infinity;
  for (const [x0, y0, x1, y1] of runsOf(chapter)) {
    const ex = x1 - x0, ey = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * ex + (y - y0) * ey) / (ex * ex + ey * ey)));
    const dx = x - x0 - ex * t, dy = y - y0 - ey * t;
    best = Math.min(best, dx * dx + dy * dy);
  }
  return Math.sqrt(best);
}

/** Các ô đường nối với nhau theo lối quân đi, để cầu biết hướng ván và chỗ dựng lan can. */
function links(chapter: Chapter): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const join = (a: string, d: string) => { if (!map.has(a)) map.set(a, new Set()); map.get(a)!.add(d); };
  for (const lane of chapter.lanes) for (let i = 1; i < lane.length; i++) {
    let [c, r] = lane[i - 1];
    const [tc, tr] = lane[i];
    const dc = Math.sign(tc - c), dr = Math.sign(tr - r);
    const go = dc > 0 ? 'E' : dc < 0 ? 'W' : dr > 0 ? 'S' : 'N';
    const back = { E: 'W', W: 'E', S: 'N', N: 'S' }[go];
    while (c !== tc || r !== tr) {
      join(`${c},${r}`, go);
      c += dc;
      r += dr;
      join(`${c},${r}`, back);
    }
  }
  return map;
}

// ---------- Tranh phủ lên mặt đất ----------
function* sheet(k: number, draw: (ctx: Ctx) => Steps): Steps<THREE.CanvasTexture> {
  const cv = document.createElement('canvas');
  cv.width = W * k;
  cv.height = H * k;
  const ctx = cv.getContext('2d')!;
  ctx.scale(k, k);
  yield* draw(ctx);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function landSheet(chapter: Chapter, rng: () => number, season: Season): Steps<THREE.CanvasTexture> {
  return sheet(2, function* (ctx): Steps {
    paintGrass(ctx, rng, season);
    yield;
    // Khóm cỏ: mỗi khóm xòe vài ngọn, gốc sẫm ngọn sáng. Vẽ từ xa tới gần cho lớp trước đè lớp sau.
    ctx.lineCap = 'round';
    for (let i = 0; i < 2300; i++) {
      if (i % 300 === 299) yield;
      const x = rng() * W, y = ((i + rng()) / 2300) * H, s = 0.7 + rng() * 0.8, thick = rng();
      for (let k = 0; k < 4; k++) {
        const lean = (k - 1.5) * 2.1 + (rng() - 0.5) * 1.6;
        ctx.globalAlpha = 0.16 + thick * 0.34;
        ctx.strokeStyle = season.blade[k === 0 ? 0 : k === 3 ? 2 : 1];
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(x + lean * 0.3, y);
        ctx.quadraticCurveTo(x + lean * 0.4, y - 3.4 * s, x + lean * s, y - (5.4 + rng() * 2) * s);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    yield;
    // Đường: chồng nhiều nét mờ hẹp dần để mép đất tan vào cỏ, không thành sọc
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    const lay = (style: string, from: number, to: number, step: number) => {
      ctx.strokeStyle = style;
      for (let w = from; w >= to; w -= step) {
        lanePath(ctx, chapter);
        ctx.lineWidth = w;
        ctx.stroke();
      }
    };
    lay('rgba(150,138,78,0.13)', 76, 58, 4);
    lay('rgba(146,104,58,0.4)', 57, 51, 2);
    lay('rgba(224,190,132,0.42)', 50, 38, 1.5);
    lay('rgba(150,104,54,0.03)', 31, 22, 1);
    lay('rgba(238,212,158,0.09)', 20, 6, 1.75);
    if (season.snow) {
      // Tuyết mỏng phủ mặt đường, dày dần ra hai lề
      lay('rgba(222,232,240,0.36)', 58, 58, 1);
      for (let i = 0; i < 2600; i++) {
        const x = rng() * W, y = rng() * H, d = roadDistance(chapter, x, y), r = 3 + rng() * 6;
        if (d < 17 || d > 29) continue;
        ctx.fillStyle = 'rgba(238,245,250,0.4)';
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7);
        ctx.fill();
      }
    }
    yield;
    // Loang đất khô, đất ẩm trên mặt đường
    for (let i = 0; i < 900; i++) {
      const x = rng() * W, y = rng() * H, r = 5 + rng() * 9;
      if (roadDistance(chapter, x, y) > 24 - r * 0.6) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = rng() < 0.5 ? '160,112,62' : '252,232,186';
      g.addColorStop(0, `rgba(${c},0.24)`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    yield;
    for (let i = 0; i < 3600; i++) {
      const x = rng() * W, y = rng() * H;
      if (roadDistance(chapter, x, y) > 24) continue;
      const rx = 0.7 + rng() * 1.6, ry = 0.6 + rng() * 0.9, a = rng() * 3;
      // Sỏi có bóng dưới chân
      ctx.fillStyle = 'rgba(104,68,34,0.32)';
      ctx.beginPath();
      ctx.ellipse(x + 0.5, y + 0.7, rx, ry, a, 0, 7);
      ctx.fill();
      ctx.fillStyle = rng() < 0.4 ? 'rgba(178,150,112,0.85)' : 'rgba(255,240,208,0.7)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, a, 0, 7);
      ctx.fill();
    }
    yield;
    // Bờ cát
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let r = -1; r <= ROWS; r++) for (let c = -1; c <= COLS; c++) {
      if (!isWater(chapter, c, r)) continue;
      const x = c * TILE, y = r * TILE;
      for (const [dc, dr, x0, y0, x1, y1] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) {
        if (isWater(chapter, c + dc, r + dr)) continue;
        ctx.moveTo(x + x0 * TILE, y + y0 * TILE);
        ctx.lineTo(x + x1 * TILE, y + y1 * TILE);
      }
    }
    ctx.lineCap = 'round';
    for (const [style, width] of [['rgba(214,196,140,0.3)', 34], ['rgba(218,198,142,0.55)', 24], ['#cdb27a', 15]] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  });
}

const waterSheet = () => sheet(2, function* (ctx): Steps {
  ctx.fillStyle = '#a9bcc2';
  ctx.fillRect(0, 0, W, H);
  waves(ctx, 0, 0, W, H, 32, 'rgba(255,255,255,0.75)');
});

// ---------- Chất liệu: giữ lại giữa các trận, chỉ thay tranh ----------
const blank = lazy(() => new THREE.CanvasTexture(document.createElement('canvas')));
const soil = lazy(() => new THREE.MeshStandardMaterial({ map: blank(), bumpMap: blank(), bumpScale: 1.4, roughness: 0.92, color: '#bdbab0', envMapIntensity: 0.4 }));
const sea = lazy(() => new THREE.MeshPhysicalMaterial({ map: blank(), bumpMap: blank(), bumpScale: 1.2, vertexColors: true, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 0.7 }));
const plain = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.6 }));

let warming: Promise<void> | null = null;
let warm = false;
/** Chờ trình duyệt biên dịch xong chất liệu, rồi chụp thử một tấm tí hon để card đồ họa nạp hẳn. */
function* warmUp(): Steps {
  if (warm) return;
  const g = samples();
  yield (warming ??= precompile(g));
  if (warm) return;
  warm = true;
  shootThing(g, [-1, -1, 1, 1], 8, LENS);
  yield settled();
}

function samples(): THREE.Group {
  const g = new THREE.Group();
  blank().colorSpace = THREE.SRGBColorSpace;
  for (const m of [soil(), sea(), ...castleMaterials()]) {
    const quad = new THREE.PlaneGeometry(1, 1);
    quad.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    add(g, quad, m);
  }
  scatter(g, new THREE.SphereGeometry(1, 4, 3), plain(), [{ p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], c: '#ffffff' }]);
  return g;
}

// ---------- Khối ----------
/** Lưới phủ kín bản đồ, độ cao và màu tính theo từng điểm. */
function* field(step: number, at: (x: number, y: number) => number, tint?: (x: number, y: number, c: THREE.Color) => void): Steps<THREE.BufferGeometry> {
  const pad = 48;
  const nx = Math.ceil((W + pad * 2) / step), ny = Math.ceil((H + pad * 2) / step);
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const col = tint ? new Float32Array(pos.count * 3) : null;
  const c = new THREE.Color();
  for (let j = 0; j <= ny; j++) {
    if (j % 8 === 0) yield;
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      const x = -pad + ((W + pad * 2) * i) / nx, y = -pad + ((H + pad * 2) * j) / ny;
      pos.setXYZ(k, x, at(x, y), y);
      uv.setXY(k, x / W, 1 - y / H);
      if (col) { tint!(x, y, c); c.toArray(col, k * 3); }
    }
  }
  yield;
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Rải nhiều bản sao của một khối nhỏ. */
function scatter(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, spots: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string }[]): void {
  const mesh = new THREE.InstancedMesh(g, m, Math.max(1, spots.length));
  mesh.count = spots.length;
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(...s.p);
    o.rotation.set(...s.r);
    o.scale.set(...s.s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(s.c));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  p.add(mesh);
}

const box = (p: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);

/** Cầu gỗ trên một ô nước. `open` là các hướng quân đi qua. */
function bridge(p: THREE.Object3D, chapter: Chapter, c: number, r: number, open: Set<string>, rng: () => number): void {
  const g = group(p, (c + 0.5) * TILE, 0, (r + 0.5) * TILE);
  const planks = ['#9a6a38', '#8a5b2c', '#a67641', '#7f5228'].map((k) => mat(k, 'leather'));
  const beam = mat('#6b4322', 'leather'), red = mat('#b8392a', 'leather'), gold = mat(GOLD, 'metal');
  const half = 25, edge = TILE / 2;
  const board = (x: number, z: number, w: number, d: number) => box(g, planks[Math.floor(rng() * 4)], w, 3, d, x, DECK_Y - 1.5 + rng() * 0.7, z);
  const across = open.has('E') || open.has('W');
  // Đầu cầu gối lên bờ một đoạn
  const reach = (d: string, dc: number, dr: number) => (open.has(d) ? edge + (isWater(chapter, c + dc, r + dr) ? 0 : 9) : half);
  const e = reach('E', 1, 0), w = reach('W', -1, 0), n = reach('N', 0, -1), s = reach('S', 0, 1);
  const lay = (from: number, to: number, put: (at: number, size: number) => void) => {
    const k = Math.max(1, Math.round((to - from) / 8));
    const size = (to - from) / k;
    for (let i = 0; i < k; i++) put(from + (i + 0.5) * size, size - 0.9);
  };
  if (across) {
    lay(-w, e, (x, size) => board(x, 0, size, half * 2 + rng() * 2));
    if (open.has('N')) lay(-n, -half, (z, size) => board(0, z, half * 2, size));
    if (open.has('S')) lay(half, s, (z, size) => board(0, z, half * 2, size));
  } else lay(-n, s, (z, size) => board(0, z, half * 2 + rng() * 2, size));
  // Dầm và cọc
  for (const k of [-1, 1]) {
    if (across) box(g, beam, w + e, 4, 4, (e - w) / 2, DECK_Y - 5, k * (half - 3));
    else box(g, beam, 4, 4, n + s, k * (half - 3), DECK_Y - 5, (s - n) / 2);
    for (const q of [-1, 1]) add(g, new THREE.CylinderGeometry(2.6, 3, 30, 12), beam, k * (half - 3), DECK_Y - 18, q * (half - 5));
  }
  // Lan can ở những cạnh không có lối đi
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(len / 30));
    for (let i = 0; i <= k; i++) {
      const x = x0 + ((x1 - x0) * i) / k, z = z0 + ((z1 - z0) * i) / k;
      add(g, new THREE.CylinderGeometry(1.7, 1.9, 15, 12), red, x, DECK_Y + 6.5, z);
      ball(g, gold, 2.4, x, DECK_Y + 15, z);
    }
    for (const y of [5.4, 11]) strand(g, red, [V(x0, DECK_Y + y, z0), V((x0 + x1) / 2, DECK_Y + y, (z0 + z1) / 2), V(x1, DECK_Y + y, z1)], 1.15, 1.15);
  };
  if (!open.has('N')) rail(-w, -half, e, -half);
  if (!open.has('S')) rail(-w, half, e, half);
  if (!open.has('W')) rail(-half, -n, -half, s);
  if (!open.has('E')) rail(half, -n, half, s);
}

function* buildGround(battle: Battle, seed: number, trash: { dispose(): void }[]): Steps<THREE.Object3D> {
  const { chapter } = battle;
  const rng = makeRng(seed);
  const root = new THREE.Group();
  const world = group(root, -W / 2, 0, -H / 2 / Math.sin(PITCH));
  world.scale.z = 1 / Math.sin(PITCH);

  const shore = (x: number, y: number) => shoreDistance(chapter, x, y) + ripple(x, y) * 1.5;
  const height = (x: number, y: number) => {
    const road = 1 - smooth(22.5, 28.5, roadDistance(chapter, x, y));
    const land = road * ROAD_Y + (1 - road) * ripple(x * 0.6, y * 0.6) * 0.9;
    const bank = smooth(-6, 3.5, shore(x, y));
    return BED_Y + (land - BED_Y) * bank;
  };
  const season = seasonOf(chapter);
  const land = yield* landSheet(chapter, rng, season);
  trash.push(land);
  yield;
  add(world, yield* field(3.2, height), soil());
  yield;

  if (chapter.tiles.some((t) => t.includes('~'))) {
    const map = yield* waterSheet();
    const deep = new THREE.Color('#126a96'), shallow = new THREE.Color('#3b9f9c'), foam = new THREE.Color('#d6eee0');
    trash.push(map);
    yield;
    add(world, yield* field(4, (x, y) => WATER_Y + ripple(x * 1.7, y * 1.7) * 0.35, (x, y, c) => {
      const d = -shore(x, y);
      c.copy(shallow).lerp(deep, smooth(1, 24, d));
      c.lerp(foam, 0.6 * (1 - smooth(1, 4.5, d)));
    }), sea()).castShadow = false;
    Object.assign(sea(), { map, bumpMap: map });
    yield;
  }

  const open = links(chapter);
  for (const [key, dirs] of open) {
    const [c, r] = key.split(',').map(Number);
    if (c >= 0 && r >= 0 && c < COLS && r < ROWS && isWater(chapter, c, r)) bridge(world, chapter, c, r, dirs, rng);
    yield;
  }

  // Đá viền hai bên đường, sỏi ven bờ, bụi cỏ
  const stones: Parameters<typeof scatter>[3] = [], tufts: typeof stones = [], blooms: typeof stones = [];
  const stone = (x: number, y: number, k: number, tone: number) => stones.push({
    p: [x, height(x, y) + k * 0.25, y], r: [rng() * 3, rng() * 3, rng() * 3], s: [k * (0.9 + rng() * 0.6), k * 0.75, k * (0.8 + rng() * 0.4)],
    c: ['#8d8c7e', '#777b70', '#a19a83', '#666f68'][tone],
  });
  for (const lane of chapter.lanes) for (let i = 1; i < lane.length; i++) {
    const [ac, ar] = lane[i - 1], [bc, br] = lane[i];
    const len = Math.hypot(bc - ac, br - ar) * TILE, ux = Math.sign(bc - ac), uy = Math.sign(br - ar);
    for (let q = 0; q < len; q += 9 + rng() * 9) for (const s of [-1, 1]) {
      if (rng() < 0.3) continue;
      const off = s * (26.5 + rng() * 2.5);
      const x = (ac + 0.5) * TILE + ux * q - uy * off, y = (ar + 0.5) * TILE + uy * q + ux * off;
      if (roadDistance(chapter, x, y) > 25 && shore(x, y) > 5) stone(x, y, 2 + rng() * 1.9, Math.floor(rng() * 4));
    }
  }
  yield;
  for (let i = 0; i < 2600; i++) {
    const x = rng() * W, y = rng() * H, d = shore(x, y);
    if (d > 3 && d < 9 && roadDistance(chapter, x, y) > 30 && rng() < 0.4) stone(x, y, 1.7 + rng() * 2.4, Math.floor(rng() * 4));
  }
  yield;
  const tuft = (x: number, y: number, k: number) => {
    const base = height(x, y);
    for (let q = -2; q <= 2; q++) tufts.push({ p: [x + q * 1.3 * k, base + (2.7 - Math.abs(q) * 0.4) * k, y + rng() * 1.5], r: [0, 0, -q * 0.3], s: [k * 0.8, k * (1.05 - Math.abs(q) * 0.14 + rng() * 0.25), k * 0.8], c: season.blade[q === 0 ? 2 : q % 2 ? 1 : 0] });
  };
  for (let i = 0; i < 420; i++) {
    const x = rng() * W, y = rng() * H;
    if (shore(x, y) > 12 && roadDistance(chapter, x, y) > 33) tuft(x, y, 0.8 + rng() * 0.6);
  }
  // Cỏ mọc lấn ra lề đường
  for (let i = 0; i < 1500; i++) {
    const x = rng() * W, y = rng() * H, d = roadDistance(chapter, x, y);
    if (d > 25.5 && d < 31 && shore(x, y) > 6) tuft(x, y, 0.55 + rng() * 0.4);
  }
  yield;
  // Hoa mọc thành đám, mỗi đám một màu: năm cánh quanh nhụy vàng
  if (season.bloom.length) for (let i = 0; i < 46; i++) {
    const cx = rng() * W, cy = rng() * H, c = season.bloom[Math.floor(rng() * season.bloom.length)];
    for (let q = 3 + Math.floor(rng() * 6); q > 0; q--) {
      const a = rng() * 6.28, r = Math.sqrt(rng()) * 19, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8, k = 0.65 + rng() * 0.35;
      if (shore(x, y) < 10 || roadDistance(chapter, x, y) < 32) continue;
      const top = height(x, y) + 3.4;
      for (let f = 0; f < 5; f++) blooms.push({ p: [x + Math.cos(f * 1.257) * 1.5 * k, top, y + Math.sin(f * 1.257) * 1.5 * k], r: [0, 0, 0], s: [0.8 * k, 0.4 * k, 0.8 * k], c });
      blooms.push({ p: [x, top + 0.45, y], r: [0, 0, 0], s: [0.6 * k, 0.5 * k, 0.6 * k], c: '#f2b83a' });
    }
  }
  // Hoa súng nổi trên mặt nước (mùa đông là băng trôi), lau sậy ven bờ
  const pads: typeof stones = [];
  const lily = (x: number, y: number) => {
    const k = (3.4 + rng() * 2.8) * (season.snow ? 1.5 : 1);
    pads.push({ p: [x, WATER_Y + 1, y], r: [0, rng() * 6, 0], s: [k, 1, season.snow ? k * 0.65 : k], c: season.snow ? (rng() < 0.5 ? '#e8f2f6' : '#c4dbe6') : rng() < 0.5 ? '#4f9a58' : '#78b35c' });
    if (!season.snow && rng() < 0.4) for (let f = 0; f < 6; f++) blooms.push({ p: [x + Math.cos(f * 1.05) * 1.3, WATER_Y + 2.6, y + Math.sin(f * 1.05) * 1.3], r: [0, 0, 0], s: [0.75, 0.9, 0.75], c: f % 2 ? '#ffd3e4' : '#f58fb8' });
  };
  if (chapter.tiles.some((t) => t.includes('~'))) for (let i = 0; i < 2600; i++) {
    const x = rng() * W, y = rng() * H, d = shore(x, y);
    if (roadDistance(chapter, x, y) < 38) continue;
    if (d < -9 && d > -24 && rng() < 0.3) lily(x, y);
    else if (d > -3 && d < 4 && rng() < 0.5) for (let q = 0; q < 4; q++) tufts.push({ p: [x + (q - 1.5) * 1.7, height(x, y) + 6, y + rng() * 2], r: [0, 0, (1.5 - q) * 0.13], s: [0.75, 2.1 + rng() * 0.8, 0.75], c: season.blade[q % 3] });
  }
  scatter(world, new THREE.DodecahedronGeometry(1.2, 1), plain(), stones);
  scatter(world, new THREE.ConeGeometry(1.15, 7, 5), plain(), tufts);
  scatter(world, new THREE.SphereGeometry(1.5, 10, 8), plain(), blooms);
  if (pads.length) scatter(world, season.snow ? new THREE.CylinderGeometry(0.94, 1, 1.6, 7) : new THREE.CylinderGeometry(1, 1, 0.5, 18, 1, false, 0.25, 5.8), plain(), pads);
  Object.assign(soil(), { map: land, bumpMap: land });
  return root;
}

/** Chỉ giữ tấm nền gần nhất: đủ để đổi cỡ cửa sổ không phải dựng lại. */
let last: { key: string; cv: HTMLCanvasElement } | null = null;

/** Trả về false khi máy không có WebGL. */
export function* paintGround(ctx: Ctx, battle: Battle, scale: number, seed: number): Steps<boolean> {
  if (!canShoot()) return false;
  const k = Math.min(3, Math.ceil(scale * 4) / 4);
  const key = `${battle.chapter.id}|${k}`;
  if (last?.key !== key) {
    yield* warmUp();
    const trash: { dispose(): void }[] = [];
    const model = yield* buildGround(battle, seed, trash);
    const cv = shootThing(model, [-W / 2, -H / 2, W / 2, H / 2], k, LENS);
    trash.forEach((t) => t.dispose());
    if (!cv) return false;
    last = { key, cv };
    yield settled();
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(last.cv, 0, 0, W, H);
  return true;
}

/** Những chỗ mặt nước trống để vẽ gợn sóng lăn tăn khi trận đang chạy. */
export function openWater(battle: Battle): [number, number, number][] {
  const { chapter } = battle;
  const rng = makeRng(77);
  const spots: [number, number, number][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!isWater(chapter, c, r) || battle.road.has(`${c},${r}`)) continue;
    for (let i = 0; i < 2; i++) {
      const x = (c + 0.15 + rng() * 0.7) * TILE, y = (r + 0.2 + rng() * 0.6) * TILE;
      if (shoreDistance(chapter, x, y) < -16 && shoreDistance(chapter, x, y - 14) < -8) spots.push([x, y, rng() * 6.28]);
    }
  }
  return spots;
}
