/** Đất nặn: chất liệu và các khối cơ bản dùng chung cho nhân vật và cảnh vật 3D. */
import * as THREE from 'three';

export const GOLD = '#e8bd4e';
export const STEEL = '#dfe8ea';
export const TAU = Math.PI * 2;
/** Tạo ở lần dùng đầu tiên rồi giữ lại. */
export const lazy = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

// ---------- Chất liệu ----------
type Finish = 'cloth' | 'skin' | 'metal' | 'hair' | 'leather' | 'scale' | 'glow' | 'fur';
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

export function mat(color: string, finish: Finish = 'cloth'): THREE.Material {
  const key = color + finish;
  let m = mats.get(key);
  if (m) return m;
  const side = THREE.DoubleSide;
  switch (finish) {
    case 'metal': m = new THREE.MeshStandardMaterial({ color, metalness: 0.72, roughness: 0.3, side }); break;
    case 'scale': m = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.42, map: scales(), bumpMap: scales(), bumpScale: 2.2, side }); break;
    case 'skin': m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }); break;
    case 'hair': m = new THREE.MeshPhysicalMaterial({ color: color === '#17191c' ? '#26262e' : color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side }); break;
    case 'leather': m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side }); break;
    case 'fur': m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, side }); break;
    case 'glow': m = new THREE.MeshBasicMaterial({ color, side, toneMapped: false }); break;
    default: m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.78, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(mix(color, '#ffffff', 0.4)), side });
  }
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
export const pole = (p: Parent, color: string, from: number, to: number, r = 1.15) => add(p, new THREE.CylinderGeometry(r, r, to - from, 14), mat(color, 'leather'), 0, (from + to) / 2, 0);
