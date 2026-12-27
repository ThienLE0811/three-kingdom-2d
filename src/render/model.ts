/**
 * Nặn nhân vật 3D từ `Look`. Đơn vị trùng với đơn vị của trận đánh (một ô là 64), gốc ở giữa hai chân,
 * y hướng lên, mặt nhìn về +z. Không có tệp mô hình nào: mọi thứ dựng từ khối cơ bản nên thêm tướng chỉ cần thêm `Look`.
 */
import * as THREE from 'three';
import type { Look } from '../data/types';
import { GOLD, STEEL, TAU, V, add, ball, cuff, group, lathe, limb, mat, mix, plate, pleat, pole, ring, strand, type Parent } from './clay';
import { faceTexture } from './face';

export type Action = 'idle' | 'walk' | 'attack';
export interface Rig {
  root: THREE.Group;
  /** Đặt tư thế; `k` chạy từ 0 đến 1 trong một chu kỳ. */
  pose(action: Action, k: number): void;
}

// ---------- Đầu ----------
const HEAD = 14;
/** Nhấc thân lên một chút cho lộ ủng, dáng cao và gọn hơn. */
const LIFT = 2.6;

function buildHead(p: Parent, look: Look): THREE.Group {
  const head = group(p, 0, 38.6, 0);
  head.scale.setScalar(0.95);
  const skull = new THREE.SphereGeometry(HEAD, 48, 36);
  // Chiếu thẳng tranh mặt lên nửa trước; nửa sau lấy mép tranh, vốn chỉ có màu da.
  const pos = skull.attributes.position as THREE.BufferAttribute;
  const uv = skull.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const back = pos.getZ(i) < 0;
    uv.setXY(i, back ? 0.5 : 0.5 + pos.getX(i) / HEAD / 2, back ? 0.01 : 0.5 + pos.getY(i) / HEAD / 2);
  }
  const face = add(head, skull, new THREE.MeshPhysicalMaterial({ map: faceTexture(look), roughness: 0.48, clearcoat: 0.3, clearcoatRoughness: 0.45 }));
  face.scale.set(1, 0.93, 0.95);
  const skin = mat(look.face, 'skin');
  for (const s of [-1, 1]) ball(head, skin, 2.7, s * 13.6, -1, 0, 0.6, 1, 0.8);
  ball(head, skin, 1.25, 0, -2.4, 13.1, 1, 0.8, 0.8);
  if (look.patch) {
    const patch = ball(head, mat('#1c1a1c', 'leather'), 4.4, -5.6, -0.2, 10.6, 1, 0.95, 0.5);
    patch.rotation.y = -0.45;
    const strap = ring(head, mat('#1c1a1c', 'leather'), 14.1, 0.55, 1.2, 0.95);
    strap.rotation.y = 0.32;
  }
  if (look.mask) {
    const cloth = add(head, new THREE.SphereGeometry(14.5, 44, 18, 0, TAU, 1.62, 1.15), mat(look.mask));
    cloth.scale.set(1.01, 0.95, 0.98);
    cloth.rotation.x = 0.1;
    for (const s of [-1, 1]) strand(head, mat(look.mask), [V(s, -2, -14), V(s * 4, -8, -17), V(s * 6, -16, -16)], 2, 0.9, 0.4);
  }
  return head;
}

function buildHair(head: Parent, look: Look, color: string): void {
  const m = mat(color, 'hair');
  const cap = add(head, new THREE.SphereGeometry(14.7, 40, 28, 0, TAU, 0, 1.78), m);
  cap.scale.set(1, 0.95, 0.98);
  cap.rotation.x = -0.72;
  for (const s of [-1, 1]) strand(head, m, [V(s * 12.8, 6, 5), V(s * 14, 0, 4), V(s * 13.2, -6, 3.4)], 2.1, 0.5);
  // Lọn tóc chải ngược, ánh sáng bắt vào từng lọn
  const light = mat(mix(color === '#17191c' ? '#26262e' : color, '#ffffff', 0.06), 'hair');
  const bare = look.hat === 'crown' || look.hat === 'buns' || look.hat === 'bald';
  if (bare) for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    const at = (t: number, r: number) => V(Math.sin(a) * Math.sin(t) * r, Math.cos(t) * r * 0.96, Math.cos(a) * Math.sin(t) * r);
    strand(head, i % 2 ? m : light, [at(0.98, 14.1), at(0.6, 14.9), at(0.1, 15), at(-0.6, 14.8)], 1.7, 1.1, 0.7);
  }
  if (look.female) {
    for (const s of [-1, 1]) {
      strand(head, m, [V(s * 1, 12.6, 6), V(s * 8, 9.8, 9.8), V(s * 12.8, 1, 7), V(s * 12.6, -9, 5.5)], 3.2, 0.5);
      strand(head, m, [V(s * 9, 0, -9), V(s * 11, -14, -9), V(s * 8.5, -27, -10)], 5.4, 0.6);
    }
    strand(head, m, [V(0, 2, -12), V(0, -15, -12.5), V(0, -31, -11)], 8, 0.8, 0.7);
  }
}

function buildBeard(head: Parent, look: Look): void {
  if (!look.beard) return;
  const m = mat(look.beardColor ?? '#17191c', 'hair');
  // Ria hai bên
  for (const s of [-1, 1]) strand(head, m, [V(s * 0.6, -4.6, 13.2), V(s * 4, -5, 12.9), V(s * 7, look.beard === 'wild' ? -4 : -8.4, 11.6)], 1.25, 0.3);
  if (look.beard === 'long') {
    for (const [x, len, r] of [[-7, 15, 2.5], [-3.6, 20, 2.9], [0, 24, 3.2], [3.6, 20, 2.9], [7, 15, 2.5]]) {
      strand(head, m, [V(x, -7, 11.4 - Math.abs(x) * 0.32), V(x * 0.95, -8 - len * 0.4, 13 - Math.abs(x) * 0.2), V(x * 0.55, -8 - len, 11.5)], r, 0.35);
    }
  } else if (look.beard === 'wild') {
    for (let ringNo = 0; ringNo < 2; ringNo++) for (let i = 0; i <= 10; i++) {
      const a = -1.5 + (i / 10) * 3;
      const r = 13 - ringNo * 0.8;
      const y = -4.5 - Math.cos(a) * 4.4 - ringNo * 1.6;
      const d = V(Math.sin(a), -0.55 - Math.cos(a) * 0.5, Math.cos(a));
      const from = V(Math.sin(a) * r * 0.95, y, Math.cos(a) * r * 0.84);
      const len = 6.5 + (i % 2) * 2.4 - ringNo;
      strand(head, m, [from, from.clone().addScaledVector(d, len * 0.5), from.clone().addScaledVector(d, len).add(V(0, 0.8, 0))], 2.5, 0.12);
    }
  } else {
    strand(head, m, [V(0, -8.8, 11), V(0, -13, 12.6), V(0, -18.5, 11.4)], 2.5, 0.25);
    for (const s of [-1, 1]) strand(head, m, [V(s * 1.8, -8.8, 10.8), V(s * 1.7, -12, 12), V(s * 0.7, -16, 11.4)], 1.7, 0.2);
  }
}

function gem(p: Parent, color: string, x: number, y: number, z: number, r = 1.7): void {
  ball(p, mat(GOLD, 'metal'), r * 1.45, x, y, z - 0.5, 1, 1, 0.55);
  ball(p, mat(color, 'metal'), r, x, y, z + 0.3, 1, 1, 0.8);
}

/** Trả về các nhánh cần đung đưa. */
function buildHat(head: Parent, look: Look): THREE.Group[] {
  const sway: THREE.Group[] = [];
  const c = look.hatColor;
  const gold = mat(GOLD, 'metal');
  const trim = mat(look.trim, 'cloth');
  const hat = group(head);
  switch (look.hat) {
    case 'helmet': {
      const steel = mat(c, 'metal');
      hat.rotation.x = -0.2;
      const dome = add(hat, new THREE.SphereGeometry(15.6, 44, 26, 0, TAU, 0, 1.5), steel);
      dome.scale.y = 1.02;
      ring(hat, gold, 15.6, 1.05, 1.1);
      // Sống mũ
      const ridge = add(hat, new THREE.TorusGeometry(15.8, 0.85, 8, 40, Math.PI), gold);
      ridge.rotation.y = Math.PI / 2;
      ridge.scale.y = 1.02;
      for (const s of [-1, 1]) {
        const rib = add(hat, new THREE.TorusGeometry(15.7, 0.42, 8, 40, Math.PI), gold);
        rib.rotation.y = Math.PI / 2 + s * 0.85;
        rib.scale.y = 1.02;
      }
      const crest = plate(hat, gold, (s) => {
        s.moveTo(0, -2);
        s.quadraticCurveTo(7, -1, 9.5, 6);
        s.quadraticCurveTo(4.5, 3.5, 3, 5);
        s.lineTo(0, 11);
        s.lineTo(-3, 5);
        s.quadraticCurveTo(-4.5, 3.5, -9.5, 6);
        s.quadraticCurveTo(-7, -1, 0, -2);
      }, 0.7);
      crest.position.set(0, 3.2, 15.4);
      crest.rotation.x = -0.16;
      gem(hat, '#c8402b', 0, 4, 16.6);
      // Diềm giáp che gáy và má
      const flap = group(head);
      lathe(flap, mat(c, 'scale'), [[15.1, 3], [15.5, -4], [17.6, -11]], 0.98, 2.35, [12, 3]);
      lathe(flap, gold, [[17.5, -10.6], [18, -12]], 0.98, 2.35);
      add(hat, new THREE.CylinderGeometry(0.6, 2, 5, 16), gold, 0, 17.5, 0);
      ball(hat, gold, 1.5, 0, 20.4, 0);
      const t = group(hat, 0, 20.5, 0);
      const tuft = mat(look.flags ? look.trim : '#c8402b', 'fur');
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        strand(t, tuft, [V(0, 0, 0), V(Math.cos(a) * 2.6, 3.2, Math.sin(a) * 2.6 - 1), V(Math.cos(a) * 4.6, -1.4, Math.sin(a) * 4.6 - 4), V(Math.cos(a) * 4.4, -7, Math.sin(a) * 4 - 6)], 1.3, 0.25);
      }
      sway.push(t);
      break;
    }
    case 'cap': {
      const cloth = mat(c, 'cloth');
      hat.rotation.x = -0.24;
      const dome = add(hat, new THREE.SphereGeometry(15.3, 40, 24, 0, TAU, 0, 1.5), cloth);
      dome.scale.set(1, 1.05, 1.02);
      ball(hat, cloth, 8.5, 0, 12.5, -5.5, 1.15, 0.85, 1);
      lathe(hat, mat(mix(c, '#000000', 0.18)), [[15.5, 0.2], [16.2, 2.4], [15.5, 5]]);
      ring(hat, gold, 15.8, 0.5, 5);
      ring(hat, gold, 15.8, 0.5, 0.2);
      gem(hat, look.trim === GOLD ? '#3f9a6b' : look.trim, 0, 3, 16.6, 2);
      const t = group(hat, 0, 3, -14.5);
      for (const s of [-1, 1]) strand(t, cloth, [V(s * 3, 0, 0), V(s * 5.5, -8, -4), V(s * 6.5, -18, -3)], 3.4, 2.6, 0.35);
      sway.push(t);
      break;
    }
    case 'turban': {
      const cloth = mat(c, 'cloth');
      const dark = mat(mix(c, '#000000', 0.14));
      hat.rotation.x = -0.2;
      add(hat, new THREE.SphereGeometry(15, 36, 20, 0, TAU, 0, 1.5), cloth);
      for (let i = 0; i < 4; i++) {
        const w = add(hat, new THREE.TorusGeometry(14.6 - i * 1.9, 2.7, 14, 44), i % 2 ? dark : cloth, 0, 2.2 + i * 3.2, 0);
        w.rotation.x = Math.PI / 2 + (i % 2 ? 0.13 : -0.13);
        w.rotation.y = i % 2 ? 0.1 : -0.1;
      }
      const t = group(hat, -14, 3, -3);
      ball(t, cloth, 3, 0, 0, 0);
      strand(t, cloth, [V(0, 0, 0), V(-5, -3, -2), V(-8, -10, -3)], 2.8, 1.4, 0.4);
      strand(t, dark, [V(0, 0, 0), V(-3, -6, -3), V(-4, -14, -4)], 2.6, 1.2, 0.4);
      sway.push(t);
      break;
    }
    case 'crown': {
      ring(hat, gold, 14.6, 1, 6.4, 0.98).rotation.x += -0.14;
      ball(hat, mat(look.beardColor ?? '#17191c', 'hair'), 5, 0, 16.5, -2, 1, 1.15, 1);
      const metal = mat(c === '#17191c' ? GOLD : c, 'metal');
      const cr = group(hat, 0, 12.6, -1.4);
      lathe(cr, metal, [[7.4, -0.6], [6.6, 1.6], [6.9, 4]]);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        const leaf = plate(cr, metal, (s) => { s.moveTo(-2.7, 0); s.quadraticCurveTo(-3, 4, 0, i ? 7 : 10); s.quadraticCurveTo(3, 4, 2.7, 0); }, 0.5, 0.3);
        leaf.position.set(Math.sin(a) * 6.8, 3, Math.cos(a) * 6.8);
        leaf.rotation.set(0.12, a, 0, 'YXZ');
      }
      gem(cr, '#c8402b', 0, 4.4, 8, 1.7);
      const pin = add(cr, new THREE.CylinderGeometry(0.55, 0.55, 23, 10), gold, 0, 5, 0);
      pin.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        ball(cr, gold, 1.3, s * 11.8, 5, 0);
        const t = group(cr, s * 11.8, 4.6, 0);
        strand(t, mat('#c8402b'), [V(0, 0, 0), V(s * 1, -6, 0.6), V(s * 0.6, -13, 0.6)], 0.9, 0.5);
        sway.push(t);
      }
      break;
    }
    case 'scholar': {
      // Luân cân: khăn cao có sóng dọc
      const cloth = mat(c, 'cloth');
      hat.rotation.x = -0.2;
      lathe(hat, cloth, [[15, 0], [15, 5], [13.2, 13], [12.6, 18.4], [9, 21], [0.1, 21.4]], 0.92);
      const rib = mat(look.trim === c ? '#dfe7dc' : look.trim, 'cloth');
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.4;
        strand(hat, rib, [[15.1, 4.6], [13.4, 13], [12.8, 18], [9, 21.2]].map(([r, y]) => V(Math.sin(a) * r, y, Math.cos(a) * r * 0.92)), 0.62, 0.62);
      }
      lathe(hat, rib, [[15.3, 0], [15.9, 2.2], [15.2, 4.4]], 0.92);
      gem(hat, '#4e9a82', 0, 2.4, 15.4, 1.7);
      const t = group(hat, 0, 3, -13);
      for (const s of [-1, 1]) strand(t, cloth, [V(s * 3, 0, 0), V(s * 5, -10, -4), V(s * 6, -22, -3)], 2.6, 2.2, 0.3);
      sway.push(t);
      break;
    }
    case 'buns': {
      const hair = mat(c, 'hair');
      for (const s of [-1, 1]) {
        ball(hat, hair, 6.2, s * 9.4, 13, -2.5);
        const loop = add(hat, new THREE.TorusGeometry(5.2, 1.9, 12, 28), hair, s * 11.5, 19, -3);
        loop.rotation.set(0.1, s * 0.5, s * -0.3);
        const tie = add(hat, new THREE.TorusGeometry(4.6, 1, 10, 24), mat(look.robe), s * 9.8, 15.4, -2.6);
        tie.rotation.set(Math.PI / 2 - 0.2, s * 0.35, 0);
        const t = group(hat, s * 14.4, 12, 1);
        strand(t, gold, [V(0, 0, 0), V(s * 0.4, -5, 0.6), V(0, -9, 0.6)], 0.34, 0.34);
        ball(t, mat('#c8402b', 'metal'), 1.2, 0, -10, 0.6);
        sway.push(t);
      }
      flower(hat, '#f7a8c8', 9.5, 10.6, 8.4, 0.62);
      flower(hat, '#fff3e0', 5.4, 13.4, 7, 0.44);
      const tiara = plate(hat, gold, (s) => { s.moveTo(-5.5, 0); s.quadraticCurveTo(-3, 3, 0, 7); s.quadraticCurveTo(3, 3, 5.5, 0); s.quadraticCurveTo(0, 1.8, -5.5, 0); }, 0.5, 0.35);
      tiara.position.set(0, 10.4, 10.6);
      tiara.rotation.x = -0.75;
      ball(hat, mat('#c8402b', 'metal'), 1.1, 0, 8.6, 12.4);
      break;
    }
    case 'bald': {
      const hair = mat(c, 'hair');
      const top = group(hat, 0, 13.6, -3);
      ball(top, hair, 4.6, 0, 3, 0, 1, 1.1, 1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        strand(top, hair, [V(0, 5, 0), V(Math.cos(a) * 2.6, 9, Math.sin(a) * 2.6), V(Math.cos(a) * 5.4, 9.6, Math.sin(a) * 5.4)], 1.6, 0.2);
      }
      ring(top, trim, 3.9, 1.1, 5.4);
      const band = lathe(hat, trim, [[14.8, 4.6], [15.3, 6.4], [14.4, 8.6]], 0.97);
      band.rotation.x = -0.14;
      gem(hat, GOLD, 0, 8, 13.9, 1.4);
      const t = group(hat, 0, 5, -13.6);
      for (const s of [-1, 1]) strand(t, trim, [V(s, 0, 0), V(s * 4, -6, -3), V(s * 6, -13, -2)], 1.7, 1, 0.4);
      sway.push(t);
      break;
    }
  }
  if (look.plumes) {
    // Lông trĩ dài, có khoang sẫm
    for (const s of [-1, 1]) {
      const t = group(head, s * 4, 14, 0);
      const pts = [V(0, 0, 0), V(s * 5, 16, -2), V(s * 17, 24, -5), V(s * 29, 17, -7), V(s * 34, 6, -8)];
      strand(t, mat(look.plumes, 'fur'), pts, 1.7, 0.5, 0.6);
      const curve = new THREE.CatmullRomCurve3(pts);
      for (let i = 2; i < 11; i++) {
        const q = curve.getPointAt(i / 11);
        ball(t, mat(mix(look.plumes, '#2a1408', 0.6), 'fur'), 1.55 - i * 0.07, q.x, q.y, q.z, 0.75, 0.75, 0.75);
      }
      sway.push(t);
    }
  }
  return sway;
}

function flower(p: Parent, color: string, x: number, y: number, z: number, s: number): void {
  const f = group(p, x, y, z);
  f.scale.setScalar(s);
  f.lookAt(x * 3, y * 3, z * 3);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ball(f, mat(color), 2.7, Math.cos(a) * 3, Math.sin(a) * 3, 0, 1, 1, 0.45);
  }
  ball(f, mat(GOLD, 'metal'), 1.7, 0, 0, 0.9);
}

// ---------- Vũ khí: tay cầm ở gốc, cán hướng lên ----------
function buildWeapon(p: Parent, look: Look): (k: number) => void {
  const steel = mat(STEEL, 'steel');
  const gold = mat(GOLD, 'metal');
  const red = mat('#c8402b', 'fur');
  const tassel = (y: number) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      strand(p, red, [V(0, y, 0), V(Math.cos(a) * 2.6, y - 1.6, Math.sin(a) * 2.6), V(Math.cos(a) * 3, y - 7, Math.sin(a) * 3)], 1.2, 0.3);
    }
  };
  const sword = (q: Parent, len: number) => {
    plate(q, steel, (s) => { s.moveTo(-1.4, 4); s.lineTo(-1.3, len - 5); s.lineTo(0, len); s.lineTo(1.3, len - 5); s.lineTo(1.4, 4); }, 0.3, 0.8);
    // Rãnh máu mạ vàng giữa lưỡi
    for (const z of [-1, 1]) strand(q, gold, [V(0, 6, z), V(0, len * 0.4, z), V(0, len * 0.66, z)], 0.42, 0.2);
    plate(q, gold, (s) => { s.moveTo(-5, 2.6); s.quadraticCurveTo(0, 5, 5, 2.6); s.lineTo(4, 5); s.quadraticCurveTo(0, 6.2, -4, 5); }, 1.4, 0.4);
    const grip = pole(q, '#5a2d22', -4.5, 3, 1.1);
    grip.castShadow = true;
    ball(q, gold, 1.7, 0, -5, 0);
  };
  switch (look.weapon) {
    case 'guandao':
      pole(p, '#8c2f20', -15, 28);
      ball(p, gold, 1.9, 0, -15.5, 0);
      plate(p, steel, (s) => {
        s.moveTo(-2, 28);
        s.quadraticCurveTo(13, 32, 11, 58);
        s.quadraticCurveTo(7, 50, 1, 47);
        s.lineTo(-3.4, 49.5);
        s.quadraticCurveTo(-1.6, 42, -4.4, 38);
        s.quadraticCurveTo(-2.6, 34, -2, 28);
      }, 0.5, 0.9);
      // Vân rồng cẩn vàng dọc sống đao
      for (const z of [-1.2, 1.2]) strand(p, gold, [V(0.4, 30, z), V(3.6, 34, z), V(2.4, 39, z), V(5.4, 43, z), V(6.8, 48, z)], 0.75, 0.25);
      lathe(p, gold, [[1.6, 24.5], [2.9, 26.4], [2.2, 29.5]]);
      ball(p, mat('#3f9a6b', 'metal'), 1.9, 0, 27, 2);
      tassel(24.5);
      break;
    case 'serpent':
      pole(p, '#2b2b33', -15, 30);
      ball(p, steel, 1.8, 0, -15.5, 0);
      plate(p, steel, (s) => {
        s.moveTo(-1.8, 30);
        s.bezierCurveTo(-7, 36, 3, 41, -2.4, 47);
        s.bezierCurveTo(-5, 52, -1, 55, 0, 61);
        s.bezierCurveTo(5, 54, 3.4, 51, 3, 47);
        s.bezierCurveTo(6.4, 41, -1.6, 37, 3, 30);
      }, 0.4, 0.85);
      for (const z of [-1.1, 1.1]) strand(p, gold, [V(0.4, 32, z), V(-1.2, 37, z), V(1.4, 42, z), V(-0.4, 48, z), V(0.6, 54, z)], 0.5, 0.2);
      lathe(p, gold, [[1.5, 27], [2.7, 29], [1.9, 31.5]]);
      tassel(27);
      break;
    case 'spear':
      pole(p, '#a8703c', -15, 32);
      ball(p, steel, 1.6, 0, -15.5, 0);
      plate(p, steel, (s) => { s.moveTo(0, 32); s.quadraticCurveTo(5, 37, 3, 41); s.lineTo(0, 51); s.lineTo(-3, 41); s.quadraticCurveTo(-5, 37, 0, 32); }, 0.3, 0.9);
      for (const z of [-1.1, 1.1]) strand(p, gold, [V(0, 34, z), V(0, 40, z), V(0, 46, z)], 0.55, 0.15);
      lathe(p, gold, [[1.4, 29], [2.2, 31], [1.5, 33]]);
      tassel(30);
      break;
    case 'halberd':
      pole(p, '#6a2438', -15, 36);
      ball(p, gold, 1.8, 0, -15.5, 0);
      plate(p, steel, (s) => { s.moveTo(-2, 36); s.lineTo(-3, 44); s.lineTo(0, 60); s.lineTo(3, 44); s.lineTo(2, 36); }, 0.4, 0.9);
      for (const k of [-1, 1]) {
        plate(p, gold, (s) => {
          s.moveTo(k * 1.4, 39); s.lineTo(k * 7, 37); s.quadraticCurveTo(k * 11, 43, k * 8.6, 52);
          s.quadraticCurveTo(k * 17, 42, k * 9, 31); s.quadraticCurveTo(k * 6, 35, k * 1.4, 35.5);
        }, 0.7, 0.45);
      }
      tassel(33);
      break;
    case 'axe':
      pole(p, '#7a4c28', -13, 33, 1.4);
      ball(p, gold, 2, 0, 34, 0);
      plate(p, steel, (s) => { s.moveTo(1, 21); s.quadraticCurveTo(8, 22, 14, 13); s.quadraticCurveTo(22, 25, 15, 39); s.quadraticCurveTo(9, 31, 1, 31); }, 1, 1.1);
      for (const z of [-1.7, 1.7]) strand(p, gold, [V(4, 23, z), V(10, 21, z), V(12.5, 27, z), V(8.5, 29, z), V(8, 25.5, z)], 0.6, 0.3);
      plate(p, steel, (s) => { s.moveTo(-1, 22); s.lineTo(-8, 26); s.lineTo(-1, 30); }, 1.4, 0.5);
      lathe(p, gold, [[1.8, 20], [2.8, 22], [2.8, 30], [1.8, 32]]);
      break;
    case 'sword':
      sword(p, 38);
      strand(p, red, [V(0, -6, 0), V(2, -10, 1), V(1, -15, 1)], 0.8, 0.6);
      break;
    case 'shield': {
      const sw = group(p, 3, 1, -4);
      sword(sw, 32);
      const sh = group(p, -1, -1.5, 5);
      const board = (m: THREE.Material, k: number, d: number, z: number) => {
        plate(sh, m, (s) => {
          s.moveTo(-9 * k, 11 * k); s.quadraticCurveTo(0, 16.5 * k, 9 * k, 11 * k); s.lineTo(9.6 * k, -5 * k);
          s.quadraticCurveTo(6 * k, -14 * k, 0, -17 * k); s.quadraticCurveTo(-6 * k, -14 * k, -9.6 * k, -5 * k);
        }, d, 0.6).position.z = z;
      };
      board(mat(look.trim, 'metal'), 1, 1.4, 0);
      board(mat(look.robe, 'leather'), 0.84, 1.2, 0.8);
      ball(sh, gold, 3.6, 0, 0, 1.8, 1, 1, 0.6);
      for (const [x, y] of [[-5.5, 8], [5.5, 8], [-5, -7], [5, -7]]) ball(sh, gold, 1, x, y, 2);
      break;
    }
    case 'crossbow': {
      // Nỏ liên châu: báng gỗ, hộp tên ở trên, cánh nỏ nghiêng ra cho dễ nhìn
      const wood = mat('#7a4826', 'leather'), dark = mat('#4b2a18', 'leather');
      const g = group(p, 2, 1, 0);
      const stock = plate(g, wood, (s) => { s.moveTo(-15, -3.4); s.quadraticCurveTo(-11, 2.4, -5, 1.9); s.lineTo(16, 1.9); s.lineTo(16, -1.4); s.lineTo(-3, -1.8); s.quadraticCurveTo(-9, -2.4, -13, -6.4); }, 2.8, 0.5);
      stock.castShadow = true;
      add(g, new THREE.BoxGeometry(12, 7, 3.6), dark, 3, 6, 0);
      add(g, new THREE.BoxGeometry(13, 1.3, 4.4), gold, 3, 9.8, 0);
      add(g, new THREE.BoxGeometry(13, 1, 4.2), gold, 3, 2.6, 0);
      const lever = group(g, -2, 4, 0);
      strand(lever, wood, [V(0, 0, 0), V(-4, 7, 0), V(-10, 9, 0)], 1.2, 1);
      ball(lever, gold, 1.6, -10.6, 9.2, 0);
      const prod = group(g, 13, 1, 0);
      prod.rotation.x = 0.62;
      strand(prod, steel, [V(-6, 17, 0), V(0.5, 9, 0), V(2, 0, 0)], 1, 1.7);
      strand(prod, steel, [V(-6, -17, 0), V(0.5, -9, 0), V(2, 0, 0)], 1, 1.7);
      for (const s of [-1, 1]) ball(prod, gold, 1.4, -6, s * 17, 0);
      const string = group(prod);
      const bolt = add(g, new THREE.ConeGeometry(1.5, 5, 10), steel, 19, 2.4, 0);
      bolt.rotation.z = -Math.PI / 2;
      return (k) => {
        // Mỗi đòn gạt cần một cái: dây lùi rồi bật
        const pull = k < 0 ? 0 : k < 0.45 ? k / 0.45 : Math.max(0, 1 - (k - 0.45) / 0.1);
        string.clear();
        for (const s of [-1, 1]) strand(string, mat('#f4ecd2'), [V(-6, s * 17, 0), V(-7 - pull * 3, s * 8, 0), V(-8 - pull * 6, 0, 0)], 0.35, 0.35);
        lever.rotation.z = pull * 0.5;
        bolt.visible = k < 0.55;
      };
    }
    case 'firebow':
    case 'bow': {
      const burning = look.weapon === 'firebow';
      const wood = mat('#b5713a', 'leather');
      const arc = [V(-3, 27, 0), V(3, 22, 0), V(9, 12, 0), V(5, 0, 0), V(9, -12, 0), V(3, -22, 0), V(-3, -27, 0)];
      add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 50, 1.35, 10), wood).position.x = -5;
      for (const s of [-1, 1]) ball(p, gold, 1.7, -8, s * 27, 0);
      ring(p, gold, 1.7, 0.7, 3.4);
      ring(p, gold, 1.7, 0.7, -3.4);
      const string = group(p);
      const arrow = group(p, 0, 0, 0);
      const shaft = add(arrow, new THREE.CylinderGeometry(0.5, 0.5, 27, 8), mat('#e8d8b0', 'leather'));
      shaft.rotation.z = Math.PI / 2;
      const tip = add(arrow, new THREE.ConeGeometry(1.5, 4.4, 10), steel, 15, 0, 0);
      tip.rotation.z = -Math.PI / 2;
      for (const s of [-1, 1]) plate(arrow, red, (q) => { q.moveTo(-13, 0); q.lineTo(-15, s * 2.4); q.lineTo(-10, s * 2.4); q.lineTo(-8, 0); }, 0.2, 0.15);
      if (burning) {
        ball(arrow, mat('#5a2d22', 'leather'), 2.3, 12, 0, 0, 1.4, 1, 1);
        for (const [c, r, h, z] of [['#e8552a', 4.2, 17, 0], ['#ffae3d', 2.9, 12, 1.8], ['#fff0a8', 1.6, 7, 3.2]] as const) {
          lathe(arrow, mat(c, 'glow'), [[0.1, -2.6], [r, 0.6], [r * 0.8, h * 0.42], [r * 0.3, h * 0.78], [0.05, h]]).position.set(12, 0, z);
        }
      }
      return (k) => {
        // Kéo dây rồi buông
        const pull = k < 0 ? 0 : k < 0.45 ? k / 0.45 : Math.max(0, 1 - (k - 0.45) / 0.1);
        string.clear();
        const m = mat('#f4ecd2');
        strand(string, m, [V(-8, 27, 0), V(-8 - pull * 5, 13.5, 0), V(-8 - pull * 10, 0, 0)], 0.35, 0.35);
        strand(string, m, [V(-8, -27, 0), V(-8 - pull * 5, -13.5, 0), V(-8 - pull * 10, 0, 0)], 0.35, 0.35);
        arrow.visible = burning ? k < 0.55 || k > 0.85 : k >= 0 && k < 0.55;
        arrow.position.x = 5 - pull * 10;
      };
    }
    case 'fan': {
      pole(p, '#6b3f1e', -7, 4, 1);
      ball(p, gold, 2, 0, 4, 0, 1, 1, 0.7);
      const white = mat('#fbfaf2', 'cloth');
      const tipM = mat('#8fa6a6', 'cloth');
      for (let i = -4; i <= 4; i++) {
        const f = group(p, 0, 3, i * 0.12);
        f.rotation.z = -i * 0.24;
        const len = 21 - Math.abs(i) * 0.9;
        ball(f, white, 1, 0, len * 0.55, 0, 3, len * 0.52, 0.55);
        ball(f, tipM, 1, 0, len * 0.97, 0.1, 1.7, 2.6, 0.55);
        strand(f, tipM, [V(0, 0, 0.6), V(0, len * 0.5, 0.7), V(0, len, 0.5)], 0.35, 0.2);
      }
      strand(p, red, [V(0, -7, 0), V(1, -11, 0.6), V(0, -15, 0.6)], 0.9, 0.6);
      break;
    }
    case 'gourd': {
      const g = mat('#d98f35', 'skin');
      lathe(p, g, [[0.1, -10], [6.6, -8], [8.6, -2], [6, 3.4], [3.2, 5.6], [5, 9], [4.4, 12.4], [1.6, 15], [1.4, 16.6]]);
      ball(p, mat('#7a2a1e', 'leather'), 1.9, 0, 17.4, 0);
      ring(p, mat('#c8402b'), 3.6, 1.1, 5.6);
      strand(p, mat('#c8402b'), [V(3, 5.6, 2), V(6.6, 1, 4), V(6.6, -8, 5)], 0.9, 0.6);
      break;
    }
    case 'mirror': {
      // Gương đồng tròn, mặt gương sáng như nước, tua ở chuôi
      pole(p, '#6b3f1e', -10, 3, 1.3);
      const disc = group(p, 0, 12, 0);
      const disk = (r: number, h: number, m: THREE.Material, z: number) => { add(disc, new THREE.CylinderGeometry(r, r, h, 40), m, 0, 0, z).rotation.x = Math.PI / 2; };
      disk(9.6, 1.8, gold, 0);
      add(disc, new THREE.TorusGeometry(9.6, 1.2, 12, 44), gold);
      disk(8.4, 0.6, mat('#bff2ee', 'glow'), 1);
      add(disc, new THREE.TorusGeometry(5.2, 0.35, 8, 36), mat('#ffffff', 'glow'), 0, 0, 1.4);
      for (let i = 0; i < 8; i++) ball(disc, mat('#4e9a82', 'metal'), 0.9, Math.cos((i / 8) * TAU) * 9.6, Math.sin((i / 8) * TAU) * 9.6, 1);
      strand(p, mat('#3f8f96'), [V(0, -10, 0), V(1, -14, 0.6), V(0, -19, 0.6)], 1, 0.6);
      break;
    }
    case 'staff': {
      pole(p, '#8a6238', -15, 31);
      const orb = group(p, 0, 37, 0);
      const hoop = add(orb, new THREE.TorusGeometry(6, 1.1, 12, 32), gold);
      hoop.scale.y = 1.05;
      for (let i = 0; i < 3; i++) add(orb, new THREE.TorusGeometry(1.7, 0.4, 8, 18), gold, (i - 1) * 6, -5 - (i === 1 ? 2.6 : 0), 0);
      ball(orb, mat(mix(look.trim, '#ffffff', 0.25), 'glow'), 3.2, 0, 0, 0);
      lathe(p, gold, [[1.4, 27], [2.6, 29], [1.6, 32]]);
      strand(p, mat(look.trim), [V(1, 29, 0), V(4, 23, 1), V(3, 15, 1)], 1.3, 0.8, 0.4);
      break;
    }
    case 'torch': {
      pole(p, '#6b4426', -9, 9, 1.4);
      lathe(p, gold, [[1.6, 7], [4, 10], [4.4, 13]]);
      const fire = group(p, 0, 11, 0);
      const tongue = (c: string, r: number, h: number, z: number) => { const m = lathe(fire, mat(c, 'glow'), [[0.1, -1], [r, 3], [r * 0.8, h * 0.45], [r * 0.3, h * 0.8], [0.05, h]]); m.position.z = z; return m; };
      const parts = [tongue('#e8552a', 6, 24, 0), tongue('#ffae3d', 4.2, 17, 2.4), tongue('#fff0a8', 2.3, 10, 4.6)];
      return (k) => parts.forEach((m, i) => { m.scale.set(1 + Math.sin(k * TAU * 2 + i) * 0.1, 1 + Math.sin(k * TAU + i * 2) * 0.13, 1); m.rotation.z = Math.sin(k * TAU + i) * 0.12; });
    }
    case 'drum': {
      const stick = group(p, 0, 0, 0);
      pole(stick, '#d8b45a', -4, 13, 1);
      ball(stick, red, 2.4, 0, 13.6, 0);
      break;
    }
    case 'firepot': {
      lathe(p, mat('#6b3a28', 'skin'), [[0.1, -8], [6.4, -6.4], [9.6, 0.5], [8, 6.4], [4.6, 8.8], [5.4, 11]]);
      ring(p, mat('#c8402b'), 9.5, 1.3, 1.6);
      const flame = group(p, 0, 10, 0);
      const tongue = (c: string, r: number, h: number, z: number) => { const m = lathe(flame, mat(c, 'glow'), [[0.1, -1], [r, 2.6], [r * 0.8, h * 0.45], [r * 0.3, h * 0.8], [0.05, h]]); m.position.z = z; return m; };
      const parts = [tongue('#e8552a', 5, 19, 0), tongue('#ffae3d', 3.4, 13, 2.2), tongue('#fff0a8', 1.8, 8, 3.8)];
      return (k) => parts.forEach((m, i) => { m.scale.set(1 + Math.sin(k * TAU * 2 + i) * 0.1, 1 + Math.sin(k * TAU + i * 2) * 0.13, 1); m.rotation.z = Math.sin(k * TAU + i) * 0.14; });
    }
    case 'ribbon': {
      const band = group(p);
      return (k) => {
        band.clear();
        for (const [ph, col, up] of [[0, '#f59cbc', 0], [1.7, '#ffe3a8', 5]] as const) {
          const n = 34;
          const g = new THREE.PlaneGeometry(1, 1, n, 1);
          const a = g.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i <= n; i++) {
            const t = i / n;
            const wave = Math.sin(k * TAU + t * 7 + ph);
            const x = t * 31 - Math.sin(t * 9 + ph) * 3, y = up + 6 + t * 24 + wave * (2 + t * 6), z = Math.cos(k * TAU + t * 6 + ph) * 5 * t;
            const w = 2.6 * (1 - t * 0.55);
            a.setXYZ(i, x - wave * 0.8, y + w, z + 1);
            a.setXYZ(i + n + 1, x + wave * 0.8, y - w, z - 1);
          }
          g.computeVertexNormals();
          add(band, g, mat(col));
        }
      };
    }
  }
  return () => {};
}

// ---------- Thân ----------
function buildCape(p: Parent, color: string, hem: string): (sway: number, lift: number) => void {
  const nx = 16, ny = 14;
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const base = new THREE.Color(color), edge = new THREE.Color(hem);
  for (let i = 0; i < pos.count; i++) {
    const v = Math.floor(i / (nx + 1)), u = i % (nx + 1);
    (v >= ny - 1 || u === 0 || u === nx ? edge : base).toArray(cols, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  add(p, g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.75, sheen: 0.5, side: THREE.DoubleSide }));
  return (sway, lift) => {
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1, v = j / ny;
      const a = u * (1.25 + v * 0.1);
      const fold = Math.sin(u * 8 + 1) * 1.1 * v;
      const r = 9.5 + v * (6 + lift * 5) + fold + Math.sin(sway + v * 3 + u * 1.4) * 1.5 * v;
      pos.setXYZ(j * (nx + 1) + i, Math.sin(a) * r * 1.08, 28 - v * (24 - lift * 5), -Math.cos(a) * r * 0.95 - v * (2 + lift * 6));
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  };
}

function buildHorse(p: Parent, color: string, trim: string, barding?: string): THREE.Group[] {
  const coat = mat(color, 'fur');
  const dark = mat(mix(color, '#120c0a', 0.62), 'hair');
  const gold = mat(GOLD, 'metal');
  const cloth = mat(trim);
  ball(p, coat, 9, 0, 19, -1, 0.98, 0.98, 1.95);
  ball(p, coat, 8.6, 0, 20, 11, 0.95, 1.02, 0.9);
  ball(p, coat, 8.8, 0, 20, -13, 1, 1.02, 0.9);
  strand(p, coat, [V(0, 20, 13), V(0, 29, 19), V(0, 38, 22)], 8, 4.6);
  const head = group(p, 0, 39, 23);
  head.rotation.x = 0.55;
  ball(head, coat, 5.2, 0, 0, 0, 0.95, 1, 1.15);
  strand(head, coat, [V(0, 0, 0), V(0, -1, 6), V(0, -2, 12)], 5, 3.5);
  ball(head, mat(mix(color, '#f0d8c0', 0.25), 'fur'), 3.8, 0, -2, 12, 1, 0.9, 0.9);
  for (const s of [-1, 1]) {
    strand(head, coat, [V(s * 2.6, 3.4, -1), V(s * 3.4, 7, -1), V(s * 3, 10, -0.4)], 1.7, 0.3);
    ball(head, mat('#17130f', 'metal'), 1.35, s * 4.5, 0.8, 3.2, 0.6, 1, 1);
    ball(head, mat('#ffffff', 'glow'), 0.45, s * 5.3, 1.4, 3.7);
    ball(head, dark, 0.7, s * 1.9, -1.2, 15);
  }
  // Mặt nạ giáp và dây cương
  const mask = plate(head, gold, (s) => { s.moveTo(0, 5); s.quadraticCurveTo(4, 3, 2.4, -3); s.lineTo(0, -8); s.lineTo(-2.4, -3); s.quadraticCurveTo(-4, 3, 0, 5); }, 0.5, 0.35);
  mask.position.set(0, 4.7, 4);
  mask.rotation.x = -1.38;
  ring(head, gold, 4, 0.55, 0).position.set(0, -1.6, 8.6);
  head.children[head.children.length - 1].rotation.set(0.1, 0, 0);
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    strand(p, dark, [V(0, 45 - t * 19, 21 - t * 11), V(-2.6, 43 - t * 19, 16.5 - t * 11), V(-4.8, 36 - t * 17, 16 - t * 11)], 2.5, 0.4);
  }
  strand(p, dark, [V(0, 25, -20), V(0, 25, -27), V(0, 14, -31), V(0, 4, -30)], 3.4, 0.6);
  if (barding) {
    // Áo giáp vảy phủ từ cổ tới mông, chỉ hở bốn chân
    const scale = mat(barding, 'scale');
    const coatOf = lathe(p, scale, [[7.6, -22], [10.6, -17], [11, -8], [10.8, 4], [10.9, 12], [8.8, 19]], 1, 1.9, [8, 5]);
    coatOf.rotation.set(Math.PI / 2, 0, 0);
    coatOf.position.set(0, 19.4, 0);
    strand(p, scale, [V(0, 21, 13.5), V(0, 29.4, 19), V(0, 36, 21.4)], 9, 5.8);
    const brow = ball(head, mat(mix(barding, '#ffffff', 0.12), 'metal'), 5, 0, 1.6, 5, 0.86, 0.62, 1.7);
    brow.rotation.x = 0.12;
    for (const s of [-1, 1]) strand(p, gold, [V(s * 9.2, 11.6, -18), V(s * 10.6, 10.6, -6), V(s * 10.6, 10.6, 5), V(s * 9.6, 12, 16)], 0.9, 0.9);
  }
  // Yên, chăn giáp, đai ngực
  const wrap = barding ? 1.7 : 0;
  const pad = lathe(p, cloth, [[9.6 + wrap, -9], [10.1 + wrap, 0], [9.6 + wrap, 9]], 1, 2.4);
  pad.rotation.set(Math.PI / 2, 0, 0);
  pad.position.set(0, 19, -1);
  for (const z of [-10.2, 8.2]) {
    const hoop = add(p, new THREE.TorusGeometry(9.9 + wrap, 0.7, 8, 40), gold, 0, 19, z);
    hoop.scale.set(1, 1, 1);
  }
  ball(p, mat('#5a2d22', 'leather'), 7, 0, 27.6, -2, 0.95, 0.42, 1.25);
  const chest = add(p, new THREE.TorusGeometry(9, 0.9, 8, 40), cloth, 0, 21, 13);
  chest.rotation.x = 0.5;
  for (const x of [-5, 0, 5]) ball(p, gold, 1.3, x, 14.5 + Math.abs(x) * 0.25, 19.4 - Math.abs(x) * 0.35);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-4.8, 12], [4.8, 12], [-4.8, -13], [4.8, -13]]) {
    const leg = group(p, x, 15, z);
    limb(leg, coat, V(0, 0, 0), V(0, -7, 0), 3.9, 2.4);
    limb(leg, coat, V(0, -7, 0), V(0, -12.4, 0), 2.4, 2.1);
    const hoof = add(leg, new THREE.CylinderGeometry(2.4, 3.1, 2.8, 16), dark, 0, -13.6, 0);
    hoof.castShadow = true;
    legs.push(leg);
  }
  return legs;
}

export function buildFigure(look: Look): Rig {
  const root = new THREE.Group();
  const gold = mat(GOLD, 'metal');
  const robe = mat(look.robe, 'silk');
  const plain = mat(look.robe);
  const deep = mat(mix(look.robe, '#0a0a12', 0.28));
  const trim = mat(look.trim);
  const grand = !!look.flags || !!look.plumes || look.hat === 'crown';
  const armored = look.hat === 'helmet' || look.weapon === 'shield' || look.flags !== undefined;
  const metalColor = look.hat === 'helmet' ? look.hatColor : mix(look.trim, '#7a6a50', 0.35);
  const wide = !armored && !look.female;

  const horse = look.mount ? group(root) : null;
  const horseLegs = horse ? buildHorse(horse, look.mount!, look.trim, look.barding) : [];
  const body = group(root);

  // Chân
  const legs: THREE.Group[] = [];
  const boot = mat('#33261f', 'leather');
  for (const s of [-1, 1]) {
    const leg = group(body, s * 4.8, look.mount ? 11 : 11 + LIFT, 0);
    if (look.mount) {
      limb(leg, robe, V(0, 1, 0), V(s * 6, -3, 6), 4.4, 3.8);
      limb(leg, boot, V(s * 6, -3, 6), V(s * 6.4, -11, 4), 3.2, 2.8);
      ball(leg, boot, 3, s * 6.4, -12.4, 6.4, 0.9, 0.7, 1.5);
    } else {
      limb(leg, mat(mix(look.robe, '#e8dcc0', 0.55)), V(0, 0, 0), V(0, -5, 0), 3.9, 3.5);
      limb(leg, boot, V(0, -4.8, 0), V(0, -8.6 - LIFT, 0), 3.5, 3.1);
      ring(leg, trim, 3.6, 0.65, -4.6);
      ball(leg, boot, 3.4, 0, -9.2 - LIFT, 1.9, 0.98, 0.62, 1.5);
      // Đế ủng trắng, mũi hếch
      ball(leg, mat('#e8dcc0', 'leather'), 3.5, 0, -10.6 - LIFT, 2, 1, 0.3, 1.52);
      ball(leg, boot, 1.5, 0, -8 - LIFT, 6.6, 1, 0.9, 1);
    }
    legs.push(leg);
  }

  const torso = group(body, 0, look.mount ? 0 : LIFT, 0);
  // Vạt áo
  const hem = look.female ? 1.5 : wide ? 3 : 6.5;
  const hemR = look.female ? 14 : wide ? 13 : 12;
  if (!look.mount) {
    const folds = look.female ? 14 : 11, fold = armored ? 0.025 : 0.045;
    const skirt = (m: THREE.Material, pts: [number, number][], uv?: [number, number]) => pleat(lathe(torso, m, pts, 0.88, 0, uv), folds, fold, 14, hem);
    skirt(robe, [[8, 17], [9.6, 13], [hemR - 1, hem + 3], [hemR, hem]], [7, 2]);
    skirt(trim, [[hemR - 0.55, hem + 2.4], [hemR + 0.45, hem + 0.2], [hemR + 0.1, hem - 0.5]]);
    // Chỉ vàng chạy trên gấu áo, lót trong sẫm
    skirt(look.trim === GOLD ? deep : gold, [[hemR - 0.55, hem + 3.5], [hemR - 0.2, hem + 3.1], [hemR - 0.45, hem + 2.7]]);
    lathe(torso, deep, [[7, hem + 7], [hemR - 1.4, hem + 0.6]], 0.88);
    if (look.female || wide) lathe(torso, deep, [[8.6, 17], [10, 12.4], [hemR - 1.3, hem + 6.4]], 0.92, look.female ? 4.9 : 5.3);
    if (wide) {
      // Ngọc bội đeo bên hông
      const jade = group(torso, -5.6, 12.6, 8.4);
      strand(jade, trim, [V(0, 1.8, -0.4), V(0, 0, 0.4), V(0, -1.2, 0.8)], 0.4, 0.4);
      const disc = add(jade, new THREE.TorusGeometry(1.35, 0.72, 10, 22), mat('#6fc7a0', 'skin'), 0, -2.9, 1.2);
      disc.rotation.x = -0.2;
      strand(jade, mat('#c8402b', 'fur'), [V(0, -4.6, 1.4), V(0.2, -6.6, 1.9), V(0, -9, 2)], 0.85, 0.5);
    }
  }
  // Thân trên
  // Lính thường để lộ áo màu phe cho dễ phân biệt địch ta; tướng mới mặc giáp vảy kín ngực.
  lathe(torso, grand && look.hat === 'helmet' ? mat(metalColor, 'scale') : armored ? plain : robe, look.female
    ? [[7, 14], [6.4, 17.5], [8.4, 23], [7.4, 27], [3.6, 29.5]]
    : [[8.8, 13], [8.8, 17], [10.4, 23], [9.2, 27], [4, 29.8]], 0.84, 0, [9, 5]);
  if (armored) {
    // Giáp váy: các tấm vảy viền vàng
    const plates = look.mount ? [-1.15, 1.15] : [-1.25, -0.42, 0.42, 1.25, 2.3, -2.3];
    for (const a of plates) {
      const t = group(torso, Math.sin(a) * 9.2, 15.6, Math.cos(a) * 8);
      t.rotation.set(-0.3, a, 0, 'YXZ');
      const tas = plate(t, mat(look.hat === 'helmet' ? metalColor : mix(look.robe, '#101018', 0.2), 'scale'), (s) => { s.moveTo(-3.6, 0); s.lineTo(3.6, 0); s.lineTo(4.3, -7.6); s.quadraticCurveTo(0, -10.6, -4.3, -7.6); }, 0.7, 0.3);
      const uv = tas.geometry.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.24, uv.getY(i) * 0.24);
      strand(t, gold, [V(-4.4, -7.4, 0.5), V(-2.4, -9.2, 0.6), V(0, -9.9, 0.6), V(2.4, -9.2, 0.6), V(4.4, -7.4, 0.5)], 0.75, 0.75);
    }
    // Hộ tâm kính
    ball(torso, gold, 4.3, 0, 22, 7.6, 1, 1, 0.42);
    ball(torso, mat(look.hat === 'helmet' ? look.trim : look.robe, 'metal'), 2.9, 0, 22, 8.6, 1, 1, 0.42);
    // Nẹp vàng ôm ngực và dây choàng qua vai
    strand(torso, gold, [V(-8.6, 24.6, 3.6), V(-5.2, 20.4, 7.4), V(0, 18.4, 8.9), V(5.2, 20.4, 7.4), V(8.6, 24.6, 3.6)], 0.62, 0.62);
    for (const s of [-1, 1]) strand(torso, mat('#5a2d22', 'leather'), [V(s * 5.4, 28, 3.4), V(s * 4.6, 25.6, 6.6), V(s * 3, 23.6, 8)], 1, 0.9, 0.5);
  } else {
    // Cổ áo vắt chéo
    strand(torso, trim, [V(-4.6, 28.4, 3.4), V(-1, 24, 8.2), V(4.6, 17.5, 7.6)], 1.5, 1.4, 0.7);
    strand(torso, trim, [V(4.6, 28.4, 3.4), V(1.6, 24.6, 7.8), V(-0.4, 22.6, 8.4)], 1.5, 1.4, 0.7);
  }
  // Đai lưng
  const waist = look.female ? 7.2 : 9.3;
  lathe(torso, look.female ? trim : mat(armored ? '#5a2d22' : mix(look.trim, '#000000', 0.1), 'leather'), [[waist, 14], [waist + 0.7, 15.6], [waist, 17.4]], 0.87);
  if (look.female) {
    ball(torso, gold, 1.7, 0, 15.6, 7);
    for (const s of [-1, 1]) strand(torso, trim, [V(s * 0.6, 15, 7), V(s * 2, 9, 11), V(s * 2.6, 3, 13)], 1.3, 1, 0.4);
  } else {
    ball(torso, gold, 2.7, 0, 15.6, 8.1, 1.15, 1, 0.5);
    if (wide) strand(torso, trim, [V(0, 14, 8.6), V(0.4, 9, 11), V(0, 4.5, 12)], 1.5, 1.7, 0.4);
  }
  if (grand) {
    // Khăn quàng cổ
    const scarf = ring(torso, mat(look.trim === look.robe ? '#c8402b' : look.trim), 6.4, 2, 28.2, 0.95);
    scarf.rotation.x += 0.1;
  }

  const cape = grand && !look.female ? buildCape(torso, mix(look.robe, '#14060a', 0.2), look.trim) : null;

  // Cờ lệnh sau lưng
  const flags: THREE.Group[] = [];
  if (look.flags) {
    for (const a of [-0.98, -0.5, 0.5, 0.98]) {
      const f = group(torso, a * 3, 22, -10);
      f.rotation.set(-0.12, 0, -a);
      pole(f, '#d8b45a', 0, 41, 0.55);
      ball(f, gold, 1.2, 0, 41.6, 0);
      const s0 = Math.sign(a);
      const flag = new THREE.PlaneGeometry(1, 1, 10, 8);
      const pos = flag.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      const inner = new THREE.Color(look.trim), edge = new THREE.Color(mix(look.robe, '#ffffff', 0.1));
      for (let i = 0; i < pos.count; i++) {
        const u = (i % 11) / 10, v = Math.floor(i / 11) / 8;
        const reach = 14 * (1 - Math.abs(v - 0.5) * 1.1);
        pos.setXYZ(i, s0 * u * reach, 40 - v * 18, Math.sin(u * 4 + v) * 1.3 * u);
        (u > 0.82 || v < 0.1 || v > 0.9 ? edge : inner).toArray(cols, i * 3);
      }
      flag.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      flag.computeVertexNormals();
      add(f, flag, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, sheen: 0.5, side: THREE.DoubleSide }));
      flags.push(f);
    }
  }

  // Tay
  const skin = mat(look.face === '#f4f1e8' || look.weapon === 'fan' ? '#f1cda6' : look.face, 'skin');
  const arm = (shoulder: THREE.Group, elbow: THREE.Vector3, hand: THREE.Vector3) => {
    if (wide || look.female) {
      const d = hand.clone().sub(V(0, 0, 0));
      const sleeve = group(shoulder);
      sleeve.quaternion.setFromUnitVectors(V(0, -1, 0), d.clone().normalize());
      const len = d.length(), r = look.female ? 4.8 : 5.6;
      pleat(lathe(sleeve, robe, [[0.1, 2.8], [3.4, 1.8], [3.9, -len * 0.4], [r, -len + 0.6]], 1, 0, [3, 1.4]), 7, 0.05, 0, -len);
      lathe(sleeve, trim, [[r - 0.7, -len + 2.4], [r + 0.4, -len + 0.3], [r - 0.2, -len - 0.2]]);
      lathe(sleeve, deep, [[r - 0.4, -len], [2.2, -len + 2.4]]);
    } else {
      limb(shoulder, plain, V(0, 0, 0), elbow, 3.9, 3.3);
      const wrist = elbow.clone().lerp(hand, 0.78), along = hand.clone().sub(elbow);
      limb(shoulder, mat(metalColor, 'metal'), elbow, wrist, 3.3, 2.9);
      cuff(shoulder, gold, elbow.clone().lerp(hand, 0.12), along, 3.3, 0.55);
      cuff(shoulder, gold, wrist, along, 2.95, 0.6);
    }
    ball(shoulder, skin, 3.1, hand.x, hand.y, hand.z);
  };
  const pauldron = (shoulder: THREE.Group, s: number) => {
    if (!armored) return;
    const g = group(shoulder, s * 0.6, 1.4, 0);
    g.rotation.z = -s * 0.55;
    const d = add(g, new THREE.SphereGeometry(5.7, 28, 16, 0, TAU, 0, 1.45), mat(metalColor, 'scale'));
    const uv = d.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 3);
    ring(g, gold, 5.75, 0.7, 0.6);
    // Lớp giáp vai thứ hai xòe ra dưới lớp trên
    lathe(g, mat(metalColor, 'scale'), [[5.2, 1.4], [6.3, -0.8], [6.7, -2.8]], 1, 0, [6, 1.4]);
    ring(g, gold, 6.75, 0.55, -2.8);
    if (grand) {
      // Đầu thú trên vai: mõm, hai mắt đỏ, đôi sừng
      ball(g, gold, 2.3, s * 1.4, 5, 1.6, 1, 0.9, 1);
      ball(g, gold, 1.2, s * 1.7, 4.4, 3.7);
      for (const e of [-1, 1]) {
        ball(g, mat('#c8402b', 'metal'), 0.5, s * 1.4 + e * 1.1, 5.8, 3.2);
        strand(g, gold, [V(s * 1.4 + e * 1.2, 6.4, 1.4), V(s * 1.4 + e * 2.3, 8, 0.8), V(s * 1.4 + e * 2, 9.4, -0.2)], 0.75, 0.15);
      }
    }
  };
  const armL = group(torso, -9, 25, 0);
  arm(armL, V(-4.4, -4, 0.6), V(-4.6, -9.4, 4.2));
  pauldron(armL, -1);
  const armR = group(torso, 9, 25, 0);
  const hand = V(5.6, -7.6, 6.4);
  arm(armR, V(4.6, -4.4, 1), hand);
  pauldron(armR, 1);
  const grip = group(armR, hand.x, hand.y, hand.z);
  const wield = buildWeapon(grip, look);

  if (look.weapon === 'drum') {
    // Trống đeo trước bụng, dùi thứ hai ở tay trái
    const drum = group(torso, 0, 15.5, 15);
    drum.rotation.x = Math.PI / 2 - 0.75;
    lathe(drum, mat('#a5322a', 'skin'), [[8.8, -6], [10.8, -2], [10.8, 2], [8.8, 6]]);
    for (const y of [-6, 6]) {
      ring(drum, gold, 9.1, 0.9, y);
      add(drum, new THREE.CylinderGeometry(8.7, 8.7, 0.8, 36), mat('#f0dfb8', 'skin'), 0, y, 0);
    }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ball(drum, gold, 0.9, Math.cos(a) * 10.7, 3.4, Math.sin(a) * 10.7); }
    for (const s of [-1, 1]) strand(torso, trim, [V(s * 8, 15, 12), V(s * 9, 22, 8), V(s * 5, 28.6, 3)], 1.1, 1.1, 0.6);
    const left = group(armL, -4.6, -9.4, 4.2);
    left.rotation.set(0.5, 0, -0.5);
    pole(left, '#d8b45a', -4, 13, 1);
    ball(left, mat('#c8402b', 'fur'), 2.4, 0, 13.6, 0);
  }

  // Đầu
  const head = buildHead(torso, look);
  const hairColor = look.hat === 'buns' || look.hat === 'bald' ? look.hatColor : look.beardColor ?? '#17191c';
  buildHair(head, look, hairColor);
  buildBeard(head, look);
  const loose = buildHat(head, look);

  const bowed = look.weapon === 'bow' || look.weapon === 'firebow';
  const aimed = bowed || look.weapon === 'crossbow';
  const ranged = ['bow', 'firebow', 'crossbow', 'fan', 'torch', 'ribbon', 'gourd', 'staff', 'firepot', 'mirror'].includes(look.weapon);
  const yaw = look.mount ? 0.98 : 0.5;

  return {
    root,
    pose(action, k) {
      const w = Math.sin(k * TAU), w2 = Math.sin(k * TAU * 2);
      const walk = action === 'walk', hit = action === 'attack';
      root.rotation.y = yaw;
      const lift = walk ? 0.75 : 0.1;
      body.position.y = (look.mount ? 16 : 0) + (walk ? Math.abs(w) * (look.mount ? 1.6 : 2.2) : 0);
      body.rotation.set(walk && !look.mount ? 0.08 : 0, look.mount ? -0.42 : 0, walk && !look.mount ? w * 0.05 : 0);
      torso.scale.y = walk || hit ? 1 : 1 + w * 0.012;
      torso.rotation.set(0, 0, 0);
      if (!look.mount) legs.forEach((l, i) => { l.rotation.x = walk ? (i ? w : -w) * 0.75 : 0; });
      horseLegs.forEach((l, i) => { l.rotation.x = walk ? Math.sin(k * TAU + [0, 0.7, 3.1, 3.9][i]) * 0.62 : 0; });
      if (horse) { horse.position.y = walk ? Math.abs(w) * 1.4 : 0; horse.rotation.x = walk ? w2 * 0.03 : 0; }
      head.rotation.set(walk ? -0.04 : w * 0.018, look.mount ? -0.12 : -0.08, walk ? -w * 0.03 : w * 0.012);
      armL.rotation.set(walk ? w * 0.45 : w * 0.03, 0, 0);
      armR.rotation.set(walk ? -0.08 : 0, 0, -0.06 + w * 0.012);
      grip.rotation.set(0, -yaw * 0.75, -0.07);
      if (look.weapon === 'drum') {
        // Hai tay thay nhau gõ, cả lúc đi lẫn lúc đứng
        const beat = Math.sin(k * TAU * 2);
        armR.rotation.set(-0.55 - beat * 0.28, 0, -0.3);
        armL.rotation.set(-0.55 + beat * 0.28, 0, 0.3);
        grip.rotation.set(0.55, 0, 0.55);
      } else if (hit) {
        if (ranged) {
          const push = Math.sin(k * Math.PI);
          armR.rotation.set(-0.55 * push, 0, 0.12 * push);
          armL.rotation.set(-0.9 * push, -0.4 * push, 0);
          torso.rotation.set(0.05 * push, aimed ? 0.18 * push : -0.16 * push, 0);
          if (!aimed) grip.rotation.z = -0.07 - 0.4 * push;
        } else {
          // Vung ra sau rồi bổ tới trước
          const wind = k < 0.28 ? k / 0.28 : 1 - (k - 0.28) / 0.72;
          const chop = k < 0.28 ? 0 : k < 0.62 ? Math.sin(((k - 0.28) / 0.34) * Math.PI / 2) : 1 - (k - 0.62) / 0.38;
          armR.rotation.set(-0.5 * wind - 0.35 * chop, 0, 0.62 * wind * (1 - chop) - 0.5 * chop);
          grip.rotation.z = -0.07 + 0.3 * wind * (1 - chop) - 0.95 * chop;
          torso.rotation.set(0.14 * chop, 0.3 * wind * (1 - chop) - 0.22 * chop, -0.08 * chop);
          armL.rotation.set(0.5 * chop - 0.3 * wind, 0, 0);
          if (!look.mount) { legs[0].rotation.x = 0.35 * chop; legs[1].rotation.x = -0.45 * chop; }
        }
      }
      cape?.(k * TAU, hit ? 0.55 : lift);
      flags.forEach((f, i) => { f.rotation.x = -0.12 + Math.sin(k * TAU + i * 1.3) * 0.04 - lift * 0.1; });
      loose.forEach((t, i) => { t.rotation.set(-lift * 0.25 + Math.sin(k * TAU + i) * 0.05, 0, Math.sin(k * TAU + i * 2) * 0.06); });
      wield(hit ? k : aimed ? -1 : k);
    },
  };
}

/** Xe húc thành, mũi nhìn về +x. */
export function buildRam(): Rig {
  const root = new THREE.Group();
  const wood = mat('#8a5a30', 'leather'), dark = mat('#5f3820', 'leather'), iron = mat('#6f7c84', 'metal'), gold = mat(GOLD, 'metal');
  const beam = group(root, 0, 19, 0);
  const log = add(beam, new THREE.CylinderGeometry(5, 5.4, 58, 24), wood);
  log.rotation.z = Math.PI / 2;
  for (const x of [-20, -4, 14]) { const b = add(beam, new THREE.TorusGeometry(5.4, 0.9, 8, 28), iron, x, 0, 0); b.rotation.y = Math.PI / 2; }
  ball(beam, iron, 7.4, 31, 0, 0, 1.15, 1, 1);
  const tip = add(beam, new THREE.ConeGeometry(4.4, 9, 20), iron, 41, 0, 0);
  tip.rotation.z = -Math.PI / 2;
  for (const s of [-1, 1]) {
    ball(beam, gold, 1.5, 36.4, 3, s * 4.4);
    strand(beam, gold, [V(31, 5, s * 4), V(30, 11, s * 6), V(34, 14, s * 7)], 1.7, 0.3);
  }
  for (const z of [-11, 11]) {
    const rail = add(root, new THREE.CylinderGeometry(1.7, 1.7, 48, 12), dark, 0, 9, z);
    rail.rotation.z = Math.PI / 2;
    for (const x of [-19, 19]) limb(root, dark, V(x, 9, z), V(x * 0.8, 40, z * 0.9), 1.8, 1.6);
  }
  const wheels: THREE.Group[] = [];
  for (const x of [-17, 17]) for (const z of [-14, 14]) {
    const w = group(root, x, 8.4, z);
    add(w, new THREE.TorusGeometry(7, 1.7, 12, 32), dark);
    add(w, new THREE.TorusGeometry(8.3, 0.6, 8, 32), iron);
    for (let i = 0; i < 4; i++) { const sp = add(w, new THREE.CylinderGeometry(0.8, 0.8, 14, 8), wood); sp.rotation.z = (i * Math.PI) / 4; }
    ball(w, gold, 2.3, 0, 0, Math.sign(z) * 0.8);
    wheels.push(w);
  }
  // Mái da che tên
  for (const s of [-1, 1]) {
    const roof = add(root, new THREE.BoxGeometry(50, 1.8, 19), mat('#8c3a26', 'leather'), 0, 45, s * 8);
    roof.rotation.x = s * 0.62;
    for (const x of [-22, -11, 0, 11, 22]) { const r = add(root, new THREE.BoxGeometry(1.8, 2.8, 19.6), gold, x, 45.3, s * 8); r.rotation.x = s * 0.62; }
  }
  const top = add(root, new THREE.CylinderGeometry(1.6, 1.6, 54, 12), gold, 0, 51, 0);
  top.rotation.z = Math.PI / 2;
  return {
    root,
    pose(_action, k) {
      root.rotation.y = -0.5;
      beam.position.x = Math.sin(k * TAU) * 4;
      wheels.forEach((w) => { w.rotation.z = (-k * TAU) / 4; });
    },
  };
}
