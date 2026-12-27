/** Nét vẽ phẳng, dùng khi máy không chạy được WebGL (xem figures.ts). */
import type { Chapter, EnemyDef, Look } from '../data/types';
import { SOLDIER_SKIN } from '../data/enemies';
import type { Ctx } from './paint';

const LINE = '#1a1512';

export interface Pose {
  /** Đồng hồ hoạt cảnh, tính bằng giây. */
  t: number;
  walking?: boolean;
  /** 0..1 tiến trình của đòn đánh; bỏ trống khi không đánh. */
  swing?: number;
  flip?: boolean;
}

const armies = new WeakMap<Chapter['army'], Map<string, Look>>();

/** Luôn trả về cùng một đối tượng cho cùng một loại lính, để kho ảnh nhận ra nhau. */
export function enemyLook(def: EnemyDef, army: Chapter['army']): Look {
  if (def.look) return def.look;
  let known = armies.get(army);
  if (!known) armies.set(army, known = new Map());
  let look = known.get(def.id);
  if (!look) known.set(def.id, look = soldierLook(def, army));
  return look;
}

function soldierLook(def: EnemyDef, army: Chapter['army']): Look {
  const base: Look = { face: SOLDIER_SKIN, robe: army.robe, trim: army.trim, hat: army.hat, hatColor: army.hatColor, weapon: 'spear', size: 0.88 };
  switch (def.id) {
    case 'ky': return { ...base, mount: '#7a5230' };
    case 'thuan': return { ...base, weapon: 'shield', hat: 'helmet', hatColor: '#59656b', size: 0.96 };
    case 'cung': return { ...base, weapon: 'bow' };
    case 'trongtran': return { ...base, weapon: 'drum', hat: 'turban', hatColor: '#c8402b' };
    case 'camtu': return { ...base, weapon: 'firepot', hat: 'bald', hatColor: '#17191c', beard: 'wild' };
    case 'thichkhach': return { ...base, weapon: 'sword', robe: '#2c2b36', hat: 'turban', hatColor: '#23222b', mask: '#23222b', size: 0.84 };
    case 'trongky': return { ...base, mount: '#3b2c26', barding: army.hat === 'helmet' ? army.hatColor : '#59656b', weapon: 'halberd', hat: 'helmet', hatColor: army.hat === 'helmet' ? army.hatColor : '#59656b', size: 1 };
    case 'phap': return { ...base, weapon: 'staff', hat: 'scholar', robe: '#6a4f86', trim: '#d9c7ee', beard: 'goatee', beardColor: '#e9e4d8' };
    default: return base;
  }
}

function shape(ctx: Ctx, fill: string, stroke = LINE, lw = 1.6): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function line(ctx: Ctx, color: string, lw: number, ...p: number[]): void {
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function pole(ctx: Ctx, color: string, top: number, bottom: number): void {
  line(ctx, LINE, 4.4, 0, bottom, 0, top);
  line(ctx, color, 2.4, 0, bottom, 0, top);
}

function drawWeapon(ctx: Ctx, look: Look, t: number): void {
  const steel = '#e4ecec';
  ctx.beginPath();
  switch (look.weapon) {
    case 'guandao':
      pole(ctx, '#7a2a1e', -26, 22);
      ctx.beginPath();
      ctx.moveTo(-2, -24);
      ctx.quadraticCurveTo(13, -30, 9, -52);
      ctx.quadraticCurveTo(-4, -44, -4, -26);
      ctx.closePath();
      shape(ctx, steel);
      ctx.beginPath();
      ctx.arc(0, -24, 3, 0, 7);
      shape(ctx, '#3f9a6b');
      break;
    case 'serpent':
      pole(ctx, '#2b2b2f', -28, 22);
      ctx.beginPath();
      ctx.moveTo(-3, -26);
      ctx.bezierCurveTo(5, -32, -6, -38, 0, -54);
      ctx.bezierCurveTo(8, -40, 0, -34, 4, -26);
      ctx.closePath();
      shape(ctx, steel);
      break;
    case 'spear':
      pole(ctx, '#8a5a30', -30, 22);
      ctx.beginPath();
      ctx.moveTo(-4, -29);
      ctx.lineTo(0, -45);
      ctx.lineTo(4, -29);
      ctx.closePath();
      shape(ctx, steel);
      ctx.beginPath();
      ctx.ellipse(0, -26, 4, 5, 0, 0, 7);
      shape(ctx, '#c8402b', LINE, 1);
      break;
    case 'halberd':
      pole(ctx, '#3a2430', -34, 24);
      ctx.beginPath();
      ctx.moveTo(-4, -34);
      ctx.lineTo(0, -56);
      ctx.lineTo(4, -34);
      ctx.closePath();
      shape(ctx, steel);
      ctx.beginPath();
      ctx.moveTo(4, -46);
      ctx.quadraticCurveTo(20, -38, 4, -26);
      ctx.quadraticCurveTo(11, -36, 4, -46);
      ctx.closePath();
      shape(ctx, '#f0cf7a');
      break;
    case 'axe':
      pole(ctx, '#6b4426', -30, 20);
      ctx.beginPath();
      ctx.moveTo(1, -34);
      ctx.quadraticCurveTo(18, -44, 17, -26);
      ctx.quadraticCurveTo(16, -12, 1, -20);
      ctx.closePath();
      shape(ctx, steel);
      break;
    case 'sword':
      ctx.moveTo(-2.4, -4);
      ctx.lineTo(-2, -32);
      ctx.lineTo(0, -37);
      ctx.lineTo(2, -32);
      ctx.lineTo(2.4, -4);
      ctx.closePath();
      shape(ctx, steel, LINE, 1.3);
      line(ctx, '#e3b94f', 4, -6, -4, 6, -4);
      break;
    case 'shield':
      ctx.save();
      ctx.translate(6, 0);
      pole(ctx, steel, -24, 0);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-9, -13);
      ctx.quadraticCurveTo(0, -18, 9, -13);
      ctx.lineTo(9, 8);
      ctx.quadraticCurveTo(0, 18, -9, 8);
      ctx.closePath();
      shape(ctx, look.trim);
      ctx.beginPath();
      ctx.arc(0, -2, 4, 0, 7);
      shape(ctx, look.robe);
      break;
    case 'bow':
    case 'firebow':
    case 'crossbow':
      ctx.moveTo(-3, -24);
      ctx.quadraticCurveTo(17, -14, 7, 0);
      ctx.quadraticCurveTo(17, 14, -3, 24);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#b5713a';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      line(ctx, '#f4ecd2', 1, -3, -24, -3, 24);
      if (look.weapon === 'crossbow') line(ctx, '#6b3f1e', 5, -12, 0, 13, 0);
      if (look.weapon === 'firebow') {
        line(ctx, '#e8d8b0', 1.6, -3, 0, 15, 0);
        ctx.beginPath();
        ctx.ellipse(16, -3, 4, 7, 0, 0, 7);
        shape(ctx, '#ff9a2e', '#c8402b', 1.4);
      }
      break;
    case 'fan':
      for (let i = -3; i <= 3; i++) {
        ctx.save();
        ctx.rotate(i * 0.27);
        ctx.beginPath();
        ctx.ellipse(0, -15, 3.6, 12, 0, 0, 7);
        shape(ctx, '#fbfaf2', '#6d7a7a', 1);
        ctx.restore();
      }
      line(ctx, '#5b3a1e', 3, 0, 6, 0, -4);
      break;
    case 'gourd':
      ctx.arc(0, 4, 8, 0, 7);
      shape(ctx, '#d08a3a');
      ctx.beginPath();
      ctx.arc(0, -7, 5, 0, 7);
      shape(ctx, '#d08a3a');
      line(ctx, '#c8402b', 2.5, -5, -2, 5, -2);
      break;
    case 'mirror':
      pole(ctx, '#6b3f1e', -6, 10);
      ctx.beginPath();
      ctx.arc(0, -14, 10, 0, 7);
      shape(ctx, '#e3b94f');
      ctx.beginPath();
      ctx.arc(0, -14, 7.4, 0, 7);
      shape(ctx, '#bff2ee', LINE, 0);
      break;
    case 'staff':
      pole(ctx, '#7a5a38', -32, 22);
      ctx.beginPath();
      ctx.arc(0, -35, 6, 0, 7);
      shape(ctx, look.trim);
      ctx.beginPath();
      ctx.arc(0, -35, 2.2, 0, 7);
      shape(ctx, '#fff6cf', LINE, 0);
      break;
    case 'torch': {
      pole(ctx, '#6b4426', -10, 10);
      const f = Math.sin(t * 13) * 2;
      ctx.beginPath();
      ctx.moveTo(-7, -11);
      ctx.quadraticCurveTo(-9, -24, f, -34);
      ctx.quadraticCurveTo(10, -22, 7, -11);
      ctx.closePath();
      shape(ctx, '#e8622c', '#8f2a16', 1.2);
      ctx.beginPath();
      ctx.moveTo(-3, -11);
      ctx.quadraticCurveTo(-4, -18, f / 2, -24);
      ctx.quadraticCurveTo(5, -18, 3, -11);
      ctx.closePath();
      shape(ctx, '#ffd76a', LINE, 0);
      break;
    }
    case 'drum':
      ctx.beginPath();
      ctx.ellipse(-13, 3, 12, 11, 0, 0, 7);
      shape(ctx, '#a5322a');
      ctx.beginPath();
      ctx.ellipse(-13, 1, 9, 8, 0, 0, 7);
      shape(ctx, '#f0dfb8', '#7a2a1e', 1.2);
      line(ctx, LINE, 4.5, 2, 2, -8, -9 + Math.sin(t * 12) * 5);
      line(ctx, '#d8b45a', 2.6, 2, 2, -8, -9 + Math.sin(t * 12) * 5);
      break;
    case 'firepot': {
      ctx.beginPath();
      ctx.arc(0, -3, 9, 0, 7);
      shape(ctx, '#5a3426');
      line(ctx, '#c8402b', 3, -8, -3, 8, -3);
      const f = Math.sin(t * 13) * 2;
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.quadraticCurveTo(-6, -20, f, -27);
      ctx.quadraticCurveTo(6, -19, 4, -12);
      ctx.closePath();
      shape(ctx, '#ffae3d', '#8f2a16', 1.2);
      break;
    }
    case 'ribbon':
      for (const [k, col] of [[0, '#f7c6d6'], [1.6, '#fbe6c0']] as const) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 1; i <= 14; i++) ctx.lineTo(i * 2.4, -10 - i * 1.4 + Math.sin(t * 4 + i * 0.55 + k) * (3 + i * 0.5));
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 5.4;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.6;
        ctx.stroke();
      }
      break;
  }
}

function drawHorse(ctx: Ctx, color: string, t: number, walking: boolean, trim: string, barding?: string): void {
  const s = walking ? Math.sin(t * 14) * 5 : 0;
  for (const [x, k] of [[-14, 1], [-8, -1], [9, -1], [15, 1]]) line(ctx, LINE, 6.5, x, -12, x + s * k, 0);
  for (const [x, k] of [[-14, 1], [-8, -1], [9, -1], [15, 1]]) line(ctx, color, 4, x, -12, x + s * k, -1);
  ctx.beginPath();
  ctx.moveTo(-20, -14);
  ctx.quadraticCurveTo(-34, -14 + s * 0.4, -30, -2);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -17, 22, 10, 0, 0, 7);
  shape(ctx, color);
  ctx.beginPath();
  ctx.moveTo(12, -20);
  ctx.lineTo(23, -38);
  ctx.quadraticCurveTo(29, -42, 37, -30);
  ctx.quadraticCurveTo(35, -25, 28, -29);
  ctx.lineTo(21, -13);
  ctx.closePath();
  shape(ctx, color);
  line(ctx, LINE, 4, 12, -24, 22, -40);
  ctx.beginPath();
  ctx.arc(29, -34, 1.5, 0, 7);
  shape(ctx, '#fff', LINE, 0.8);
  if (barding) {
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.quadraticCurveTo(0, -30, 13, -23);
    ctx.lineTo(23, -37);
    ctx.lineTo(28, -29);
    ctx.lineTo(23, -7);
    ctx.lineTo(-22, -7);
    ctx.closePath();
    shape(ctx, barding);
    line(ctx, trim, 2, -21, -9, 22, -9);
  }
  ctx.beginPath();
  ctx.roundRect(-9, -27, 17, 15, 3);
  shape(ctx, trim);
}

function drawFace(ctx: Ctx, look: Look): void {
  const lightPaint = look.paint === '#f2ead8';
  // Chân mày và mắt kẻ xếch kiểu tuồng
  if (look.paint) {
    ctx.fillStyle = look.paint;
    ctx.globalAlpha = look.female || look.paint === '#e58c8f' ? 0.6 : 1;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (look.paint === '#e58c8f') ctx.ellipse(s * 6, 3.5, 4.4, 3, 0, 0, 7);
      else {
        ctx.moveTo(s * 1.5, 0);
        ctx.quadraticCurveTo(s * 5, -9, s * 12.5, -8);
        ctx.quadraticCurveTo(s * 11, 3, s * 5, 4);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const over = look.paint && look.paint !== '#e58c8f';
  const eyeInk = over ? (lightPaint ? LINE : '#fff8e6') : LINE;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    line(ctx, eyeInk, look.female ? 1.4 : 2.2, s * 2.6, -4.2, s * 8.6, look.female ? -6 : -7.6);
    ctx.beginPath();
    ctx.ellipse(s * 5.2, -0.4, 2, look.female ? 2.8 : 2.4, 0, 0, 7);
    ctx.fillStyle = eyeInk;
    ctx.fill();
    line(ctx, eyeInk, 1.4, s * 6.4, -1.6, s * 9.4, -3.4);
  }
  if (look.patch) {
    line(ctx, LINE, 2, -12.5, -6, 11, 3);
    ctx.beginPath();
    ctx.ellipse(-5.4, -0.8, 4.4, 4, 0, 0, 7);
    ctx.fillStyle = LINE;
    ctx.fill();
  }
  if (look.mask) {
    ctx.beginPath();
    ctx.moveTo(-13.2, 1.5);
    ctx.quadraticCurveTo(0, 5, 13.2, 1.5);
    ctx.quadraticCurveTo(10, 12.5, 0, 12.5);
    ctx.quadraticCurveTo(-10, 12.5, -13.2, 1.5);
    shape(ctx, look.mask, LINE, 1.2);
  } else if (!look.beard) line(ctx, look.female ? '#c8402b' : '#8c4a35', look.female ? 2.4 : 1.6, -2, 6.6, 2, 6.6);
}

function drawBeard(ctx: Ctx, look: Look, t: number): void {
  const col = look.beardColor ?? LINE;
  const edge = col === LINE || col.startsWith('#17') ? '#4a4a50' : '#8f8a7d';
  const sway = Math.sin(t * 2) * 1.2;
  ctx.beginPath();
  if (look.beard === 'long') {
    ctx.moveTo(-9, 4);
    ctx.quadraticCurveTo(0, 7.5, 9, 4);
    ctx.quadraticCurveTo(9, 20, sway, 30);
    ctx.quadraticCurveTo(-9, 20, -9, 4);
  } else if (look.beard === 'wild') {
    ctx.moveTo(-13, -1);
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      const r = i % 2 ? 19 : 14;
      ctx.lineTo(Math.cos(a) * r, 1 + Math.sin(a) * r);
    }
    ctx.lineTo(13, -1);
    ctx.quadraticCurveTo(9, 6, 0, 4.6);
    ctx.quadraticCurveTo(-9, 6, -13, -1);
  } else {
    ctx.moveTo(-6.5, 5);
    ctx.quadraticCurveTo(0, 7.5, 6.5, 5);
    ctx.quadraticCurveTo(3, 9, sway * 0.6, 20);
    ctx.quadraticCurveTo(-3, 9, -6.5, 5);
  }
  ctx.closePath();
  shape(ctx, col, edge, 1.1);
  if (look.beard === 'wild') line(ctx, '#d9573f', 3, -3.4, 8, 3.4, 8);
}

function drawHat(ctx: Ctx, look: Look, t: number): void {
  const c = look.hatColor;
  if (look.plumes) {
    // Lông trĩ dài trên mũ
    const s = Math.sin(t * 2.6) * 3;
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(k * 4, -14);
      ctx.bezierCurveTo(k * 8, -36, k * 24, -38 + s, k * 30, -17 + s);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = look.plumes;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  switch (look.hat) {
    case 'helmet':
      ctx.moveTo(-14.5, -1);
      ctx.quadraticCurveTo(-15, -17, 0, -18);
      ctx.quadraticCurveTo(15, -17, 14.5, -1);
      ctx.lineTo(10.5, -6.5);
      ctx.quadraticCurveTo(0, -10.5, -10.5, -6.5);
      ctx.closePath();
      shape(ctx, c);
      ctx.beginPath();
      ctx.moveTo(-3, -17);
      ctx.lineTo(0, -26);
      ctx.lineTo(3, -17);
      ctx.closePath();
      shape(ctx, look.trim);
      ctx.beginPath();
      ctx.arc(0, -11.5, 2.4, 0, 7);
      shape(ctx, look.trim, LINE, 1);
      break;
    case 'cap':
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(-17, -20, -2, -21);
      ctx.quadraticCurveTo(14, -24, 14, -4);
      ctx.quadraticCurveTo(0, -11, -14, -4);
      ctx.closePath();
      shape(ctx, c);
      line(ctx, look.trim, 2.4, -12, -8.5, 0, -11.5, 12, -8.5);
      break;
    case 'turban':
      ctx.moveTo(-14, -3);
      ctx.quadraticCurveTo(-15, -18, 0, -18);
      ctx.quadraticCurveTo(15, -18, 14, -3);
      ctx.quadraticCurveTo(0, -10, -14, -3);
      ctx.closePath();
      shape(ctx, c);
      line(ctx, 'rgba(0,0,0,0.3)', 1.2, -11, -9, 5, -15);
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-22, 1);
      ctx.lineTo(-17, -9);
      ctx.closePath();
      shape(ctx, c);
      break;
    case 'crown':
      ctx.moveTo(-14, -3);
      ctx.quadraticCurveTo(-15, -16, 0, -16);
      ctx.quadraticCurveTo(15, -16, 14, -3);
      ctx.quadraticCurveTo(0, -10, -14, -3);
      ctx.closePath();
      shape(ctx, '#17191c');
      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.lineTo(-11, -23);
      ctx.lineTo(-4, -18);
      ctx.lineTo(0, -26);
      ctx.lineTo(4, -18);
      ctx.lineTo(11, -23);
      ctx.lineTo(9, -12);
      ctx.closePath();
      shape(ctx, c === '#17191c' ? '#e3b94f' : c);
      ctx.beginPath();
      ctx.arc(0, -15.5, 2.2, 0, 7);
      shape(ctx, '#c8402b', LINE, 0.8);
      break;
    case 'scholar':
      ctx.moveTo(-13.5, -4);
      ctx.lineTo(-12, -25);
      ctx.quadraticCurveTo(0, -29, 12, -25);
      ctx.lineTo(13.5, -4);
      ctx.quadraticCurveTo(0, -11, -13.5, -4);
      ctx.closePath();
      shape(ctx, c);
      for (const x of [-6, 0, 6]) line(ctx, look.trim === c ? '#dfe7dc' : look.trim, 1.3, x, -10, x * 0.9, -25);
      break;
    case 'buns':
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * 9, -15, 6.5, 0, 7);
        shape(ctx, c);
      }
      ctx.beginPath();
      ctx.moveTo(-14.5, 5);
      ctx.quadraticCurveTo(-17, -16, 0, -16);
      ctx.quadraticCurveTo(17, -16, 14.5, 5);
      ctx.quadraticCurveTo(12, -6, 0, -9);
      ctx.quadraticCurveTo(-12, -6, -14.5, 5);
      ctx.closePath();
      shape(ctx, c);
      line(ctx, '#e3b94f', 2, -8, -13, 8, -13);
      for (const [x, y] of [[-9, -13], [0, -14], [9, -13]]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, 7);
        shape(ctx, x ? '#f7a8c8' : '#c8402b', LINE, 0.9);
      }
      break;
    case 'bald':
      ctx.arc(0, -17, 5.5, 0, 7);
      shape(ctx, c);
      line(ctx, look.trim, 2.4, -12.5, -5.5, 0, -9, 12.5, -5.5);
      break;
  }
}

/** Gốc toạ độ ở giữa hai chân, cao khoảng 60 đơn vị (một ô là 64). */
export function drawFigure(ctx: Ctx, look: Look, pose: Pose): void {
  const { t, walking = false, swing } = pose;
  const size = look.size ?? 1;
  ctx.save();
  ctx.scale(pose.flip ? -size : size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(15,42,51,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 0, look.mount ? 25 : 16, 5.5, 0, 0, 7);
  ctx.fill();

  const bob = walking ? Math.abs(Math.sin(t * 9)) * 2.5 : Math.sin(t * 2.4) * 0.7;
  if (look.mount) {
    drawHorse(ctx, look.mount, t, walking, look.trim, look.barding);
    ctx.translate(-1, -15 - bob * 0.6);
  } else {
    const s = walking ? Math.sin(t * 9) * 4 : 0;
    line(ctx, LINE, 7, -5, -8, -5 + s, -1.5);
    line(ctx, LINE, 7, 5, -8, 5 - s, -1.5);
    ctx.translate(0, -bob);
  }

  if (look.flags) {
    // Cờ lệnh sau lưng, dấu hiệu nhận ra danh tướng
    for (const a of [-0.95, -0.45, 0.45, 0.95]) {
      ctx.save();
      ctx.translate(0, -22);
      ctx.rotate(a + Math.sin(t * 3 + a * 4) * 0.03);
      line(ctx, LINE, 2, 0, 0, 0, -38);
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(a < 0 ? -13 : 13, -30);
      ctx.lineTo(0, -21);
      ctx.closePath();
      shape(ctx, look.trim, LINE, 1.3);
      ctx.restore();
    }
  }

  // Thân áo
  ctx.beginPath();
  ctx.moveTo(-8, -27);
  ctx.quadraticCurveTo(0, -30, 8, -27);
  ctx.lineTo(look.female ? 14 : 13, -5);
  ctx.quadraticCurveTo(0, -1, look.female ? -14 : -13, -5);
  ctx.closePath();
  shape(ctx, look.robe);
  line(ctx, look.trim, 2.6, 0, -27, 0, -5);
  line(ctx, look.trim, 3, -10.5, -14, 10.5, -14);

  // Tay trái
  line(ctx, LINE, 8.5, -9, -22, -13, -14);
  line(ctx, look.robe, 5.8, -9, -22, -13, -14);

  // Đầu
  ctx.save();
  ctx.translate(0, -38);
  ctx.beginPath();
  ctx.ellipse(0, 0, 13.5, 12.5, 0, 0, 7);
  shape(ctx, look.face);
  drawFace(ctx, look);
  if (look.beard) drawBeard(ctx, look, t);
  drawHat(ctx, look, t);
  ctx.restore();

  // Tay phải cầm vũ khí
  const ranged = look.weapon === 'bow' || look.weapon === 'firebow' || look.weapon === 'crossbow' || look.weapon === 'fan' || look.weapon === 'torch' || look.weapon === 'ribbon' || look.weapon === 'gourd' || look.weapon === 'firepot' || look.weapon === 'staff' || look.weapon === 'mirror';
  const k = swing === undefined ? 0 : Math.sin(Math.min(1, swing) * Math.PI);
  ctx.save();
  ctx.translate(14 + (ranged ? k * 3 : k * 5), -17);
  ctx.rotate(ranged ? k * 0.35 : swing === undefined ? 0.12 : -0.5 + Math.min(1, swing * 1.6) * 2.1 * (1 - Math.max(0, swing - 0.6) * 2));
  drawWeapon(ctx, look, t);
  ctx.restore();
  line(ctx, LINE, 8.5, 9, -22, 14, -17);
  line(ctx, look.robe, 5.8, 9, -22, 14, -17);
  ctx.beginPath();
  ctx.arc(14.5, -16.5, 3.2, 0, 7);
  shape(ctx, look.weapon === 'fan' ? '#f1cda6' : look.face === '#f4f1e8' ? '#f1cda6' : look.face, LINE, 1.2);
  ctx.restore();
}

export function drawRam(ctx: Ctx, t: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(15,42,51,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 7, 0, 0, 7);
  ctx.fill();
  const push = Math.sin(t * 3) * 3;
  line(ctx, LINE, 13, -26 + push, -20, 34 + push, -20);
  line(ctx, '#8a5a30', 9.5, -26 + push, -20, 34 + push, -20);
  ctx.beginPath();
  ctx.arc(35 + push, -20, 7.5, 0, 7);
  shape(ctx, '#59656b');
  for (const x of [-17, 17]) {
    ctx.save();
    ctx.translate(x, -6);
    ctx.rotate(t * 1.6);
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, 7);
    shape(ctx, '#7a4a26');
    line(ctx, LINE, 1.6, -7, 0, 7, 0);
    line(ctx, LINE, 1.6, 0, -7, 0, 7);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-28, -24);
  ctx.lineTo(-14, -48);
  ctx.lineTo(16, -48);
  ctx.lineTo(27, -24);
  ctx.closePath();
  shape(ctx, '#6b3a24');
  for (const x of [-14, 0, 13]) line(ctx, '#c08a4a', 2, x, -27, x * 0.6, -45);
  ctx.restore();
}

/** Ba người đứng cạnh nhau, người giữa ở trước. Nền trong suốt. */
export function groupPortrait(left: Look, middle: Look, right: Look): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = 800;
  cv.height = 530;
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d')!;
  ctx.scale(5.2, 5.2);
  const at = (look: Look, x: number, y: number, size: number, flip = false) => {
    ctx.save();
    ctx.translate(x, y);
    drawFigure(ctx, { ...look, size, mount: undefined }, { t: 0.4, flip });
    ctx.restore();
  };
  at(left, 39, 88, 1.02, true);
  at(right, 111, 88, 1.02);
  at(middle, 76, 96, 1.3);
  return cv;
}

/** Vẽ chân dung nửa người lên canvas vuông. */
export function portrait(look: Look, px: number, bg: string, zoom = 1): HTMLCanvasElement {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(px * dpr);
  cv.style.width = cv.style.height = `${px}px`;
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cv.width, cv.height);
  const s = ((px * dpr) / 58) * zoom;
  ctx.translate(cv.width / 2 - 1.5 * s, cv.height / 2 + 36 * s);
  ctx.scale(s, s);
  drawFigure(ctx, { ...look, size: 1, mount: undefined }, { t: 0.4 });
  return cv;
}
