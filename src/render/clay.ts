/** Đất nặn: chất liệu và các khối cơ bản dùng chung cho nhân vật và cảnh vật 3D. */
import * as THREE from 'three';

export const GOLD = '#e8bd4e';
export const STEEL = '#dfe8ea';
export const TAU = Math.PI * 2;
/** Tạo ở lần dùng đầu tiên rồi giữ lại. */
export const lazy = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

// ---------- Nhiễu ----------
const spin = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Nhiễu mượt trong không gian, từ -1 đến 1. Cùng chỗ thì luôn cùng giá trị. */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const e = (t: number) => t * t * (3 - 2 * t);
  const u = e(x - i), v = e(y - j), w = e(z - k);
  const row = (b: number, c: number) => { const p = spin(i, j + b, k + c); return p + (spin(i + 1, j + b, k + c) - p) * u; };
  const slab = (c: number) => { const p = row(0, c); return p + (row(1, c) - p) * v; };
  const p = slab(0);
  return (p + (slab(1) - p) * w) * 2 - 1;
}

// ---------- Chất liệu ----------
type Finish = 'cloth' | 'silk' | 'steel' | 'skin' | 'metal' | 'hair' | 'leather' | 'scale' | 'glow' | 'fur';
const mats = new Map<string, THREE.Material>();

/** Vảy giáp xếp lớp, dùng làm cả màu lẫn độ gồ ghề. */
let scaleTex: THREE.CanvasTexture | null = null;
function scales(): THREE.CanvasTexture {
  if (scaleTex) return scaleTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#5a5a5a';
  c.fillRect(0, 0, 128, 128);
  for (let r = 4; r >= -1; r--) for (let i = -1; i < 3; i++) {
    const x = i * 64 + (r & 1 ? 32 : 0), y = r * 32;
    const g = c.createLinearGradient(0, y, 0, y + 46);
    g.addColorStop(0, '#9a9a9a');
    g.addColorStop(0.75, '#ffffff');
    g.addColorStop(1, '#b8b8b8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x + 3, y);
    c.lineTo(x + 61, y);
    c.lineTo(x + 61, y + 22);
    c.quadraticCurveTo(x + 58, y + 44, x + 32, y + 46);
    c.quadraticCurveTo(x + 6, y + 44, x + 3, y + 22);
    c.fill();
    c.strokeStyle = '#3c3c3c';
    c.lineWidth = 4;
    c.stroke();
  }
  scaleTex = new THREE.CanvasTexture(cv);
  scaleTex.wrapS = scaleTex.wrapT = THREE.RepeatWrapping;
  scaleTex.colorSpace = THREE.SRGBColorSpace;
  scaleTex.anisotropy = 4;
  return scaleTex;
}

function pattern(size: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Gấm dệt hoa tròn chìm, chỉ hơi sáng hơn nền vải. */
const brocade = lazy(() => pattern(128, (c) => {
  c.fillStyle = '#e0e0e0';
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineWidth = 5;
  for (const [x, y] of [[32, 32], [96, 96]]) {
    c.beginPath();
    c.arc(x, y, 22, 0, 7);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      c.beginPath();
      c.ellipse(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 8, 4.5, a, 0, 7);
      c.fill();
    }
  }
  for (const [x, y] of [[96, 32], [32, 96]]) {
    c.beginPath();
    c.moveTo(x, y - 9);
    c.lineTo(x + 9, y);
    c.lineTo(x, y + 9);
    c.lineTo(x - 9, y);
    c.fill();
  }
}));

/** Ánh thép: các vệt sáng tối chéo để lưỡi đao phẳng vẫn thấy bóng. */
const sheen = lazy(() => {
  const t = pattern(128, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 128);
    for (const [k, v] of [[0, 196], [0.12, 240], [0.2, 255], [0.27, 214], [0.5, 196], [0.62, 240], [0.7, 255], [0.77, 214], [1, 196]]) g.addColorStop(k, `rgb(${v},${v},${v})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  t.repeat.set(0.035, 0.035);
  return t;
});

/** Ánh viền: mép khối quay lên trời bắt sáng, tách nhân vật khỏi nền. */
function edgeLight(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float edge = pow(1.0 - abs(normal.z), 3.0) * smoothstep(-0.35, 0.75, normal.y);
    outgoingLight += (diffuseColor.rgb * 0.7 + vec3(0.1, 0.13, 0.15)) * edge * 0.7;
    #include <opaque_fragment>`);
}

/** Đẩy độ tươi của màu vải lên chút ít, bù cho hoa văn làm dịu màu. */
function rich(color: string): THREE.Color {
  const hsl = { h: 0, s: 0, l: 0 };
  const c = new THREE.Color(color);
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), Math.min(0.96, hsl.l * 1.14));
}

export function mat(color: string, finish: Finish = 'cloth'): THREE.Material {
  const key = color + finish;
  let m = mats.get(key);
  if (m) return m;
  const side = THREE.DoubleSide;
  switch (finish) {
    case 'metal': m = new THREE.MeshStandardMaterial({ color, metalness: 0.78, roughness: 0.26, side }); break;
    case 'steel': m = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.26, map: sheen(), side }); break;
    case 'silk': m = new THREE.MeshPhysicalMaterial({ color: rich(color), map: brocade(), bumpMap: brocade(), bumpScale: 0.8, roughness: 0.55, sheen: 0.35, sheenRoughness: 0.35, sheenColor: rich(color), side }); break;
    case 'scale': m = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.42, map: scales(), bumpMap: scales(), bumpScale: 2.2, side }); break;
    case 'skin': m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }); break;
    case 'hair': m = new THREE.MeshPhysicalMaterial({ color: color === '#17191c' ? '#26262e' : color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side }); break;
    case 'leather': m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side }); break;
    case 'fur': m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, side }); break;
    case 'glow': m = new THREE.MeshBasicMaterial({ color, side, toneMapped: false }); break;
    default: m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.78, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(mix(color, '#ffffff', 0.4)), side });
  }
  if (finish !== 'glow') m.onBeforeCompile = edgeLight;
  mats.set(key, m);
  return m;
}

// ---------- Khối ----------
export type Parent = THREE.Object3D;
export function add(p: Parent, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = !(m instanceof THREE.MeshBasicMaterial);
  p.add(mesh);
  return mesh;
}
export function group(p: Parent, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
/** Khối cầu cùng cỡ dùng chung một lưới. Không sửa trực tiếp geometry của `ball`. */
const balls = new Map<number, THREE.SphereGeometry>();
function sphere(r: number): THREE.SphereGeometry {
  let g = balls.get(r);
  if (!g) balls.set(r, g = new THREE.SphereGeometry(r, 28, 20));
  return g;
}
export const ball = (p: Parent, m: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const b = add(p, sphere(r), m, x, y, z);
  b.scale.set(sx, sy, sz);
  return b;
};
/** Khối tròn xoay từ các cặp [bán kính, độ cao]. `gap` chừa khoảng hở (radian) ở phía trước. */
export function lathe(p: Parent, m: THREE.Material, pts: [number, number][], flat = 1, gap = 0, uv?: [number, number]): THREE.Mesh {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(pts.length > 2 ? curve.getPoints(pts.length * 5) : pts.map(([r, y]) => new THREE.Vector2(r, y)), 44, gap / 2, TAU - gap);
  if (uv) {
    const a = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * uv[0], a.getY(i) * uv[1]);
  }
  const mesh = add(p, g, m);
  mesh.scale.z = flat;
  return mesh;
}
/** Xếp nếp cho vạt áo: càng xuống gấu nếp càng sâu. Chỉ dùng cho khối `lathe` khép kín. */
export function pleat(mesh: THREE.Mesh, folds: number, depth: number, top: number, bottom: number): THREE.Mesh {
  const g = mesh.geometry;
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (top - y) / (top - bottom)));
    const a = Math.atan2(x, z);
    const k = 1 + (Math.sin(a * folds) + Math.sin(a * folds * 2 + 1) * 0.3) * depth * t;
    pos.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  // Hai mép khối trùng nhau ở phía trước: san pháp tuyến để không lộ đường nối
  const n = g.attributes.normal as THREE.BufferAttribute;
  const rows = pos.count / 45, last = pos.count - rows;
  const p = V(0, 0, 0), q = V(0, 0, 0);
  for (let j = 0; j < rows; j++) {
    p.fromBufferAttribute(n, j).add(q.fromBufferAttribute(n, last + j)).normalize();
    n.setXYZ(j, p.x, p.y, p.z);
    n.setXYZ(last + j, p.x, p.y, p.z);
  }
  return mesh;
}
/** Ống thon dần theo đường cong. */
export function strand(p: Parent, m: THREE.Material, pts: THREE.Vector3[], r0: number, r1: number, flat = 1): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  const n = 18, k = 10;
  const g = new THREE.TubeGeometry(curve, n, 1, k);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c);
    const t = i / n;
    const r = (r0 + (r1 - r0) * t) * Math.min(1, 0.35 + t * 6);
    for (let j = 0; j <= k; j++) {
      const at = i * (k + 1) + j;
      q.fromBufferAttribute(pos, at).sub(c).multiplyScalar(r);
      q.z *= flat;
      q.add(c);
      pos.setXYZ(at, q.x, q.y, q.z);
    }
  }
  g.computeVertexNormals();
  return add(p, g, m);
}
export function limb(p: Parent, m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number): void {
  const d = b.clone().sub(a);
  const c = add(p, new THREE.CylinderGeometry(rb, ra, d.length(), 20, 1, true), m);
  c.position.copy(a).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  ball(p, m, ra, a.x, a.y, a.z);
  ball(p, m, rb, b.x, b.y, b.z);
}
export function ring(p: Parent, m: THREE.Material, r: number, thick: number, y: number, flat = 1): THREE.Mesh {
  const t = add(p, new THREE.TorusGeometry(r, thick, 10, 44), m, 0, y, 0);
  t.rotation.x = Math.PI / 2;
  t.scale.y = flat;
  return t;
}
/** Tấm dẹt cắt theo hình, có vát cạnh. */
export function plate(p: Parent, m: THREE.Material, draw: (s: THREE.Shape) => void, depth: number, bevel = 0.45): THREE.Mesh {
  const s = new THREE.Shape();
  draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  return add(p, g, m);
}
/** Vòng ôm quanh một khúc tay, trục theo hướng `dir`. */
export function cuff(p: Parent, m: THREE.Material, at: THREE.Vector3, dir: THREE.Vector3, r: number, thick: number): void {
  add(p, new THREE.TorusGeometry(r, thick, 10, 28), m, at.x, at.y, at.z).quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
}
export const pole = (p: Parent, color: string, from: number, to: number, r = 1.15) => add(p, new THREE.CylinderGeometry(r, r, to - from, 14), mat(color, 'leather'), 0, (from + to) / 2, 0);
