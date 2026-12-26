/** Cảnh vật 3D: núi, thông và thành trì. Mỗi mẫu chụp một lần rồi dán lại nhiều chỗ. */
import * as THREE from 'three';
import { GOLD, TAU, V, add, ball, group, lathe, lazy, mat, mix, plate, strand, type Parent } from './clay';
import { INK, peak, pine, type Ctx } from './paint';
import type { Steps } from './ahead';
import { canShoot, settled, shootOnce, shootThing, type Box, type Lens } from './studio';

const PITCH = 0.52;
const HILL: Lens = { pitch: 0.34, line: 0.9, ink: '#d9b35a', span: 90 };
const WOOD: Lens = { pitch: 0.3, line: 0.6, ink: '#123c33', span: 60 };
const FORT: Lens = { pitch: PITCH, line: 0.9, ink: '#1c1a1a', span: 150 };

// ---------- Kho mẫu ----------
const prints = new Map<string, HTMLCanvasElement>();
function keep(key: string, cv: HTMLCanvasElement): HTMLCanvasElement {
  prints.set(key, cv);
  if (prints.size > 60) prints.delete(prints.keys().next().value!);
  return cv;
}
const sizeFor = (zoom: number) => Math.min(4, Math.max(0.5, Math.ceil(zoom * 4) / 4));

/** Dán mẫu đã chụp. Trả về false khi máy không có WebGL để nơi gọi vẽ nét phẳng. */
function stamp(ctx: Ctx, name: string, build: () => THREE.Object3D, box: Box, lens: Lens, x: number, y: number, sx: number, sy: number): boolean {
  const m = ctx.getTransform();
  const scale = sizeFor(Math.hypot(m.a, m.b) * Math.max(Math.abs(sx), sy));
  const key = `${name}|${scale}`;
  let cv = prints.get(key);
  if (!cv) {
    const shot = shootOnce(build, box, scale, lens);
    if (!shot) return false;
    cv = keep(key, shot);
  }
  paste(ctx, cv, box, x, y, sx, sy);
  return true;
}
function paste(ctx: Ctx, cv: HTMLCanvasElement, box: Box, x: number, y: number, sx: number, sy: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cv, box[0], box[1], box[2] - box[0], box[3] - box[1]);
  ctx.restore();
}

function shade(ctx: Ctx, x: number, y: number, rx: number, ry: number, a: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
  g.addColorStop(0, `rgba(12,40,44,${a})`);
  g.addColorStop(1, 'rgba(12,40,44,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ---------- Núi ----------
const HILLS = 5;

/** Một ngọn núi có sống đá: đỉnh lam, thân lục, chân ngả đất như tranh thanh lục. */
function crag(p: Parent, x: number, z: number, R: number, H: number, seed: number): void {
  const nt = 26, na = 72;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const top = new THREE.Color('#16587a'), mid = new THREE.Color('#1f7566'), low = new THREE.Color('#4a8a62'), foot = new THREE.Color('#8f8f58');
  const c = new THREE.Color();
  const lean = Math.sin(seed * 3.1) * R * 0.25;
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= na; i++) {
    const t = j / nt, a = (i / na) * TAU;
    const spine = 1 - Math.abs(Math.sin(a * 2.5 + seed + t * 0.7));
    const crack = 1 - Math.abs(Math.sin(a * 5.5 + seed * 2.3 - t * 1.6));
    const near = (i === na ? 0 : i) === 0 ? 0 : 1; // khép kín đường nối
    const bump = (0.24 * spine + 0.1 * crack) * Math.min(1, near + 1);
    const r = R * (0.55 * Math.pow(1 - t, 0.62) + 0.45 * (1 - t)) * (0.84 + bump * (1 - t * 0.35));
    const y = H * t + Math.sin(a * 3 + seed) * H * 0.03 * Math.sin(t * Math.PI);
    pos.push(x + Math.cos(a) * r + lean * t * t, y, z + Math.sin(a) * r * 0.72);
    const k = t + (spine - 0.5) * 0.16;
    if (k > 0.55) c.copy(mid).lerp(top, Math.min(1, (k - 0.55) / 0.3));
    else if (k > 0.2) c.copy(low).lerp(mid, (k - 0.2) / 0.35);
    else c.copy(foot).lerp(low, Math.max(0, k / 0.2));
    c.multiplyScalar(0.62 + spine * 0.42);
    col.push(c.r, c.g, c.b);
    if (j < nt && i < na) { const q = j * (na + 1) + i; idx.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  add(p, g, rock);
}
const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });

function buildHill(n: number): THREE.Object3D {
  const g = new THREE.Group();
  const s = n * 1.7 + 0.6;
  crag(g, 0, 0, 40, 100, s);
  crag(g, n % 2 ? 24 : -24, 6, 27, 58 + (n % 3) * 8, s + 2.2);
  crag(g, n % 2 ? -26 : 27, 9, 22, 40 + (n % 2) * 8, s + 4.1);
  return g;
}

export function mountain(ctx: Ctx, x: number, base: number, w: number, h: number, rng: () => number): void {
  const n = Math.floor(rng() * HILLS);
  shade(ctx, x + w * 0.08, base - h * 0.03, w * 0.62, h * 0.2, 0.42);
  const flip = rng() < 0.5 ? -1 : 1;
  if (!stamp(ctx, `hill${n}`, () => buildHill(n), [-62, -106, 62, 16], HILL, x, base - h * 0.06, (w / 104) * flip, h / 100)) peak(ctx, x, base, w, h, rng);
}

// ---------- Cây ----------
const TREES = 4;

/** Thông cổ: thân cong, tán xếp tầng như mây. */
function buildTree(n: number): THREE.Object3D {
  const g = new THREE.Group();
  const bark = mat('#7a5233', 'leather');
  const bend = [3, -4, 2, -2][n];
  strand(g, bark, [V(0, -0.5, 0), V(-bend, 9, 0.6), V(bend * 0.6, 19, 0), V(0, 30, -0.5)], 2.5, 1.1);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + n;
    strand(g, bark, [V(0, 2.6, 0), V(Math.cos(a) * 3, 0.8, Math.sin(a) * 3), V(Math.cos(a) * 5, 0, Math.sin(a) * 5)], 1.3, 0.3);
  }
  const tones = [['#1f6b52', '#2f8a66', '#58ab78'], ['#23705a', '#36916f', '#6bb583']][n % 2];
  const pad = (x: number, y: number, z: number, r: number) => {
    ball(g, mat(tones[0]), r, x, y, z, 1, 0.46, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + n;
      ball(g, mat(tones[1]), r * 0.46, x + Math.cos(a) * r * 0.72, y + r * 0.14, z + Math.sin(a) * r * 0.62, 1, 0.72, 1);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + n * 1.3;
      ball(g, mat(tones[2]), r * 0.4, x + Math.cos(a) * r * 0.3, y + r * 0.38, z + Math.sin(a) * r * 0.28, 1, 0.72, 1);
    }
  };
  const layout = [
    [[-7.5, 17, 1, 8], [7.5, 20, 0, 7.6], [0, 30, 0, 9]],
    [[8, 15.5, 1, 7.4], [-7.6, 20.5, 0, 8], [1, 29, 0, 8.6], [-1, 36, 0, 5.4]],
    [[-6, 14, 2, 6.8], [7.4, 17.4, 0, 7.4], [-5.6, 24, 0, 7.2], [2, 32, 0, 7.8]],
    [[6.6, 21, 1, 9], [-7, 25, 0, 8.4], [0, 33, 0, 7.6]],
  ][n];
  for (const [x, y, z, r] of layout) pad(x, y, z, r);
  return g;
}

export function tree(ctx: Ctx, x: number, y: number, s: number, rng: () => number): void {
  const n = Math.floor(rng() * TREES);
  shade(ctx, x + 3 * s, y, 15 * s, 5.5 * s, 0.5);
  if (!stamp(ctx, `tree${n}`, () => buildTree(n), [-21, -46, 21, 8], WOOD, x, y, rng() < 0.5 ? -s : s, s)) pine(ctx, x, y, s);
}

// ---------- Thành ----------
let brickTex: THREE.CanvasTexture | null = null;
function bricks(): THREE.CanvasTexture {
  if (brickTex) return brickTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#7d7d78';
  c.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) for (let i = -1; i < 2; i++) {
    const v = 214 + ((r * 7 + i * 13 + 20) % 5) * 9;
    c.fillStyle = `rgb(${v},${v},${v - 5})`;
    c.beginPath();
    c.roundRect(i * 64 + (r % 2 ? 32 : 0) + 2.5, r * 32 + 2.5, 59, 27, 4);
    c.fill();
    if (i === -1) { c.beginPath(); c.roundRect(128 - (r % 2 ? 32 : 64) + 2.5, r * 32 + 2.5, 59, 27, 4); c.fill(); }
  }
  brickTex = new THREE.CanvasTexture(cv);
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
  brickTex.colorSpace = THREE.SRGBColorSpace;
  brickTex.anisotropy = 4;
  return brickTex;
}
let tileTex: THREE.CanvasTexture | null = null;
function roofTiles(): THREE.CanvasTexture {
  if (tileTex) return tileTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 64, 0);
  for (const [k, v] of [[0, 90], [0.3, 255], [0.6, 215], [0.75, 80], [1, 90]]) g.addColorStop(k, `rgb(${v},${v},${v})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = 'rgba(0,0,0,0.28)';
  for (const y of [0, 32]) c.fillRect(0, y, 64, 5);
  tileTex = new THREE.CanvasTexture(cv);
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.colorSpace = THREE.SRGBColorSpace;
  tileTex.anisotropy = 4;
  return tileTex;
}
const stone = lazy(() => new THREE.MeshStandardMaterial({ color: '#c3c8bd', map: bricks(), bumpMap: bricks(), bumpScale: 1.6, roughness: 0.85 }));
const glaze = lazy(() => new THREE.MeshPhysicalMaterial({ color: '#23698a', map: roofTiles(), bumpMap: roofTiles(), bumpScale: 2, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));

/** Các chất liệu chỉ có ở thành, để biên dịch trước (xem warmUp). */
export const castleMaterials = () => [stone(), glaze(), cloth()];

const slab = (p: Parent, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);

/** Khối tường gạch thuôn dần lên trên, có lỗ châu mai quanh mép. */
function rampart(p: Parent, w: number, h: number, d: number, x = 0, z = 0): THREE.Group {
  const g = group(p, x, 0, z);
  const body = new THREE.BoxGeometry(w, h, d);
  const pos = body.attributes.position as THREE.BufferAttribute;
  const uv = body.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const side = Math.floor(i / 4); // 0,1: ±x; 2,3: ±y; 4,5: ±z
    uv.setXY(i, uv.getX(i) * ((side < 2 ? d : w) / 26), uv.getY(i) * ((side === 2 || side === 3 ? d : h) / 26));
    if (pos.getY(i) < 0) { pos.setX(i, pos.getX(i) + Math.sign(pos.getX(i)) * 2.4); pos.setZ(i, pos.getZ(i) + Math.sign(pos.getZ(i)) * 2.4); }
  }
  body.computeVertexNormals();
  add(g, body, stone(), 0, h / 2, 0);
  const lip = mat('#8f3324', 'leather');
  slab(g, lip, w + 2.4, 2, d + 2.4, 0, h - 1, 0);
  const cap = mat('#d5d8cb', 'leather');
  const row = (len: number, along: 'x' | 'z', at: number) => {
    const n = Math.max(2, Math.round(len / 11));
    for (let i = 0; i < n; i++) {
      const k = -len / 2 + (i + 0.5) * (len / n);
      const [mx, mz] = along === 'x' ? [k, at] : [at, k];
      slab(g, cap, along === 'x' ? 6.6 : 3.4, 7, along === 'x' ? 3.4 : 6.6, mx, h + 1, mz);
    }
  };
  row(w, 'x', d / 2 - 1);
  row(w, 'x', -d / 2 + 1);
  row(d, 'z', w / 2 - 1);
  row(d, 'z', -w / 2 + 1);
  return g;
}

/** Mái ngói cong, bốn góc hất lên. */
function roof(p: Parent, w: number, d: number, H: number, ridge: number, lift: number, y: number): void {
  const g = group(p, 0, y, 0);
  const per = 2 * (w + d), nu = 96, nt = 12;
  const eave = (u: number): [number, number] => {
    let s = u * per;
    if (s < w) return [-w / 2 + s, d / 2];
    if ((s -= w) < d) return [w / 2, d / 2 - s];
    if ((s -= d) < w) return [w / 2 - s, -d / 2];
    return [-w / 2, -d / 2 + (s - w)];
  };
  const at = (ex: number, ez: number, t: number) => {
    const rx = Math.max(-ridge / 2, Math.min(ridge / 2, ex));
    const corner = Math.pow((Math.abs(ex) / (w / 2)) * (Math.abs(ez) / (d / 2)), 5);
    const flare = 1 + corner * 0.07 * (1 - t);
    return V((ex + (rx - ex) * t) * flare, H * Math.pow(t, 1.45) + corner * lift * (1 - t) * (1 - t), ez * (1 - t) * flare);
  };
  // Thêm điểm đúng ở bốn góc để mái không bị cụt
  const us = [...Array(nu + 1).keys()].map((i) => i / nu).concat([w / per, (w + d) / per, (2 * w + d) / per]).sort((a, b) => a - b);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nt; j++) us.forEach((u, i) => {
    const [ex, ez] = eave(Math.min(u, 0.99999));
    const q = at(ex, ez, j / nt);
    pos.push(q.x, q.y, q.z);
    uv.push((Math.abs(Math.abs(ez) - d / 2) < 0.01 ? q.x : q.z) / 4.2, (j / nt) * (d / 11));
    if (j < nt && i < us.length - 1) { const k = j * us.length + i; idx.push(k, k + 1, k + us.length, k + 1, k + us.length + 1, k + us.length); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  add(g, geo, glaze());
  const gold = mat(GOLD, 'metal');
  const side = (a: [number, number], b: [number, number]) => strand(g, gold, [...Array(9).keys()].map((i) => at(a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8, 0)), 1.1, 1.1);
  const [A, B, C, D]: [number, number][] = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  side(A, B); side(B, C); side(C, D); side(D, A);
  for (const [x, z] of [A, B, C, D]) {
    strand(g, gold, [0, 0.25, 0.5, 0.75, 1].map((t) => at(x, z, t).add(V(0, 0.7, 0))), 1.3, 1.3);
    const tip = at(x, z, 0);
    ball(g, gold, 1.9, tip.x, tip.y + 0.8, tip.z);
  }
  if (ridge > 0) {
    strand(g, gold, [V(-ridge / 2 - 1, H + 1, 0), V(0, H + 0.6, 0), V(ridge / 2 + 1, H + 1, 0)], 1.8, 1.8);
    for (const s of [-1, 1]) strand(g, gold, [V((s * ridge) / 2, H, 0), V(s * (ridge / 2 + 3), H + 3, 0), V(s * (ridge / 2 + 1), H + 8, 0)], 2.1, 0.5);
  }
  lathe(g, gold, [[0.1, H], [2.6, H + 1.5], [1.3, H + 4], [2.1, H + 6], [0.1, H + 11]]);
}

function banner(p: Parent, color: string, x: number, y: number, z: number, h: number): void {
  const gold = mat(GOLD, 'metal');
  add(p, new THREE.CylinderGeometry(0.8, 0.8, h, 10), mat('#7a4c28', 'leather'), x, y + h / 2, z);
  ball(p, gold, 1.7, x, y + h + 1, z);
  const flag = new THREE.PlaneGeometry(20, 13, 14, 6);
  const pos = flag.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  const main = new THREE.Color(color), edge = new THREE.Color(GOLD);
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + 10) / 20, v = (pos.getY(i) + 6.5) / 13;
    pos.setXYZ(i, u * 20 * (1 - 0.18 * Math.abs(v - 0.5)), pos.getY(i) - u * 2 + Math.sin(u * 5) * 1.1, Math.sin(u * 6.5 + v) * 2.6 * u);
    (u > 0.9 || v < 0.1 || v > 0.9 ? edge : main).toArray(col, i * 3);
  }
  flag.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  flag.computeVertexNormals();
  add(p, flag, cloth(), x + 0.6, y + h - 7, z);
}
const cloth = lazy(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, sheen: 0.5, side: THREE.DoubleSide }));

function* buildCastle(color: string): Steps<THREE.Object3D> {
  const root = new THREE.Group();
  root.rotation.y = -0.86; // cổng quay về phía địch, chếch ra trước để thấy rõ
  const red = mat('#b03a28', 'leather'), dark = mat('#4a1a14', 'leather'), gold = mat(GOLD, 'metal');
  const L = 128, D = 30, HW = 46;

  // Trong thành: sân và mái nhà dân
  slab(root, mat('#cdb98a', 'leather'), L, 1, 130, 0, 0, -72);
  for (const [x, z, w, tone] of [[-32, -52, 34, 0.1], [14, -58, 40, 0], [-20, -92, 40, 0.05], [36, -96, 34, 0.1]]) {
    const house = group(root, x, 0, z);
    slab(house, mat(mix('#e6d6ae', '#a5673a', tone * 3), 'leather'), w, 20, 22, 0, 0, 0);
    roof(house, w + 12, 34, 13, w * 0.6, 4, 20);
    yield;
  }

  const front = rampart(root, L, HW, D);
  for (const s of [-1, 1]) {
    rampart(root, 22, HW - 6, 128, s * (L / 2 - 10), -76);
    const tower = rampart(root, 32, HW + 13, 34, s * (L / 2 - 6), 0);
    for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) add(tower, new THREE.CylinderGeometry(1.5, 1.5, 15, 10), red, x, HW + 20, z);
    slab(tower, dark, 15, 12, 15, 0, HW + 13, 0);
    roof(tower, 36, 36, 17, 0, 5, HW + 26);
    yield;
  }

  // Cổng vòm
  const zf = D / 2 + 1.8;
  const arch = (w: number, h: number) => (s: THREE.Shape) => { s.moveTo(-w, 0); s.lineTo(-w, h - w * 0.8); s.bezierCurveTo(-w, h + w * 0.25, w, h + w * 0.25, w, h - w * 0.8); s.lineTo(w, 0); };
  plate(front, mat('#e2dfcd', 'leather'), arch(21, 34), 3, 0.6).position.set(0, 0, zf);
  plate(front, mat('#8f2a1c', 'leather'), arch(16.5, 29.5), 2.4, 0.3).position.set(0, 0, zf + 1.6);
  slab(front, dark, 1, 29, 0.8, 0, 0, zf + 3.2);
  for (const x of [-12.5, -8, -3.6, 3.6, 8, 12.5]) for (const y of [5, 10.5, 16, 21.5]) ball(front, gold, 1.25, x, y, zf + 3.3, 1, 1, 0.7);
  for (const s of [-1, 1]) {
    const knock = add(front, new THREE.TorusGeometry(2.1, 0.55, 8, 20), gold, s * 5.6, 13.4, zf + 4);
    knock.rotation.x = 0.2;
  }
  // Biển treo trên cổng
  slab(front, gold, 25, 9, 1.6, 0, 35, zf + 0.6);
  slab(front, mat('#173f5c', 'leather'), 22, 6.4, 1.8, 0, 36.3, zf + 0.9);
  // Phướn màu phe hai bên cổng
  for (const s of [-1, 1]) {
    const x = s * 32;
    slab(front, gold, 13, 1.8, 2, x, 38, zf + 0.6);
    plate(front, mat(GOLD), (q) => { q.moveTo(-5.6, 38); q.lineTo(5.6, 38); q.lineTo(5.6, 14); q.lineTo(0, 9); q.lineTo(-5.6, 14); }, 0.5, 0.2).position.set(x, 0, zf);
    plate(front, mat(color), (q) => { q.moveTo(-4.4, 37); q.lineTo(4.4, 37); q.lineTo(4.4, 15); q.lineTo(0, 11); q.lineTo(-4.4, 15); }, 0.7, 0.2).position.set(x, 0, zf + 0.6);
    ball(front, gold, 2.4, x, 27, zf + 1.4, 1, 1, 0.4);
  }

  yield;

  // Lầu thành hai tầng
  const hall = group(root, 0, HW, 0);
  slab(hall, mat('#d5d8cb', 'leather'), 76, 3, 28, 0, 0, 0);
  const storey = (w: number, h: number, d: number, y: number, bays: number) => {
    slab(hall, red, w - 6, h, d - 6, 0, y, 0);
    for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) add(hall, new THREE.CylinderGeometry(1.5, 1.7, h, 12), mat('#c9452f', 'leather'), -w / 2 + (i * w) / bays, y + h / 2, (s * d) / 2);
    for (let i = 0; i < bays; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / bays, ww = w / bays - 4.6;
      slab(hall, mat('#ffe2a0', 'glow'), ww, h * 0.56, 0.6, x, y + h * 0.24, d / 2 - 2.8);
      for (let q = -1; q <= 1; q++) slab(hall, dark, 0.8, h * 0.56, 1, x + (q * ww) / 3, y + h * 0.24, d / 2 - 2.6);
      slab(hall, dark, ww, 0.8, 1, x, y + h * 0.5, d / 2 - 2.6);
    }
    slab(hall, gold, w + 2, 1.6, d + 2, 0, y + h - 1.6, 0);
  };
  storey(66, 19, 25, 3, 5);
  roof(hall, 92, 46, 15, 50, 7, 21);
  yield;
  storey(42, 14, 17, 31, 3);
  roof(hall, 68, 37, 20, 30, 7, 45);

  for (const s of [-1, 1]) banner(root, color, s * (L / 2 - 6), HW + 41, 0, 27);
  return root;
}

const YARD: Box = [-78, -150, 110, 62];

/** Thành của người chơi, (x, y) là chân tường giữa cổng. */
export function* castle(ctx: Ctx, x: number, y: number, color: string): Steps<boolean> {
  shade(ctx, x + 34, y + 20, 92, 40, 0.6);
  if (!canShoot()) return false;
  const m = ctx.getTransform();
  const scale = sizeFor(Math.hypot(m.a, m.b));
  const key = `castle${color}|${scale}`;
  let cv = prints.get(key);
  if (!cv) {
    const model = yield* buildCastle(color);
    yield;
    const shot = shootThing(model, YARD, scale, FORT);
    if (!shot) return false;
    cv = keep(key, shot);
    yield settled();
  }
  paste(ctx, cv, YARD, x, y, 1, 1);
  return true;
}
