/** Đưa nhân vật 3D lên màn hình: chọn khung hình đã chụp cho trận đánh, và chụp chân dung cho giao diện. */
import type { Look } from '../data/types';
import * as flat from './flat';
import type { Action } from './model';
import type { Ctx } from './paint';
import { ahead, type Steps } from './ahead';
import { mold, shoot, type Box } from './studio';

export { enemyLook, type Pose } from './flat';

const FRAMES: Record<Action, number> = { idle: 12, walk: 12, attack: 9 };
/** Thời gian một chu kỳ, tính bằng giây. */
const PERIOD = { idle: 2, walk: 0.72 };
const STILL: Box = [-52, -98, 58, 16];
const SWING: Box = [-64, -102, 84, 20];
const RIDE: Box = [-58, -112, 66, 20];
const RIDE_SWING: Box = [-64, -116, 92, 20];

// ---------- Kho ảnh ----------
interface Shot { cv: HTMLCanvasElement; box: Box }
const shots = new Map<string, Shot>();
let stored = 0;
const LIMIT = 40_000_000; // số điểm ảnh, khoảng 160 MB

const ids = new WeakMap<Look, string>();
function idOf(look: Look): string {
  let id = ids.get(look);
  if (!id) {
    const { size: _, ...rest } = look;
    ids.set(look, id = JSON.stringify(rest));
  }
  return id;
}

/** Lượt chụp mới cho mỗi khung hình của trận; quá mức thì dùng tạm ảnh đã có để không khựng. */
let budget = 0;
let stamp = -1;
function mayShoot(): boolean {
  const now = Math.floor(performance.now() / 16);
  if (now !== stamp) { stamp = now; budget = 2; }
  return budget-- > 0;
}

function frame(id: string, look: Look | null, action: Action, n: number, scale: number): Shot | null {
  const at = (i: number) => `${scale}|${action}|${i}|${id}`;
  const hit = shots.get(at(n));
  if (hit) return hit;
  if (!mayShoot()) {
    for (let d = 1; d < FRAMES[action]; d++) {
      const near = shots.get(at((n - d + FRAMES[action]) % FRAMES[action]));
      if (near) return near;
    }
  }
  const box = look?.mount ? (action === 'attack' ? RIDE_SWING : RIDE) : action === 'attack' ? SWING : STILL;
  const cv = shoot(id, look, action, action === 'attack' ? n / (FRAMES.attack - 1) : n / FRAMES[action], box, scale);
  if (!cv) return null;
  const shot = { cv, box };
  shots.set(at(n), shot);
  stored += cv.width * cv.height;
  for (const [k, s] of shots) {
    if (stored <= LIMIT) break;
    shots.delete(k);
    stored -= s.cv.width * s.cv.height;
  }
  return shot;
}

/** Làm tròn độ phóng để cửa sổ xê dịch chút ít không phải chụp lại. */
function scaleOf(ctx: Ctx, size: number): number {
  const m = ctx.getTransform();
  return Math.min(2.5, Math.max(0.75, Math.ceil(Math.hypot(m.a, m.b) * size * 4) / 4));
}

let soft: HTMLCanvasElement | null = null;
/** Vệt bóng mềm dùng chung, vẽ một lần. */
function gloom(): HTMLCanvasElement {
  if (soft) return soft;
  soft = document.createElement('canvas');
  soft.width = soft.height = 128;
  const c = soft.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(10,28,38,0.62)');
  g.addColorStop(0.5, 'rgba(10,28,38,0.4)');
  g.addColorStop(1, 'rgba(10,28,38,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return soft;
}

function shadow(ctx: Ctx, rx: number, ry: number): void {
  // Nắng từ trái sang nên bóng ngả về bên phải
  ctx.drawImage(gloom(), 3 - rx * 1.5, 1 - ry * 1.6, rx * 3, ry * 3.2);
}

function paste(ctx: Ctx, { cv, box }: Shot): void {
  ctx.drawImage(cv, box[0], box[1], box[2] - box[0], box[3] - box[1]);
}

/** Gốc toạ độ ở giữa hai chân, cao khoảng 60 đơn vị (một ô là 64). */
export function drawFigure(ctx: Ctx, look: Look, pose: flat.Pose): void {
  const size = look.size ?? 1;
  const action: Action = pose.swing !== undefined ? 'attack' : pose.walking ? 'walk' : 'idle';
  const n = pose.swing !== undefined
    ? Math.min(FRAMES.attack - 1, Math.floor(pose.swing * FRAMES.attack))
    : Math.floor((((pose.t / PERIOD[action as 'idle' | 'walk']) % 1) + 1) % 1 * FRAMES[action]);
  const shot = frame(idOf(look), look, action, n, scaleOf(ctx, size));
  if (!shot) return flat.drawFigure(ctx, look, pose);
  ctx.save();
  ctx.scale(pose.flip ? -size : size, size);
  shadow(ctx, look.mount ? 25 : 17, look.mount ? 8 : 6);
  paste(ctx, shot);
  ctx.restore();
}

export function drawRam(ctx: Ctx, t: number, flip = false): void {
  const shot = frame('ram', null, 'walk', Math.floor(((t / 1.2) % 1) * FRAMES.walk), scaleOf(ctx, 1));
  if (!shot) return flat.drawRam(ctx, t);
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  shadow(ctx, 34, 10);
  paste(ctx, shot);
  ctx.restore();
}

// ---------- Chân dung ----------
const faces = new Map<string, HTMLCanvasElement>();
/** Những canvas trong trang đang chờ chân dung chụp xong. */
const waiting = new Map<string, Ctx[]>();

function blank(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  cv.setAttribute('aria-hidden', 'true');
  return [cv, cv.getContext('2d')!];
}

/** Ba người đứng cạnh nhau, người giữa ở trước. Nền trong suốt. */
export function groupPortrait(left: Look, middle: Look, right: Look): HTMLCanvasElement {
  const S = 5.2;
  const [cv, ctx] = blank(800, 560);
  const at = (look: Look, x: number, y: number, size: number, flip = false) => {
    const solo = { ...look, mount: undefined };
    const shot = shoot(idOf(solo), solo, 'idle', 0.2, STILL, S * size);
    if (!shot) return false;
    ctx.save();
    ctx.scale(S, S);
    ctx.translate(x, y);
    ctx.scale(flip ? -size : size, size);
    shadow(ctx, 17, 5);
    paste(ctx, { cv: shot, box: STILL });
    ctx.restore();
    return true;
  };
  if (!at(left, 40, 88, 0.98, true)) return flat.groupPortrait(left, middle, right);
  at(right, 113, 88, 0.98);
  // Bỏ cờ sau lưng để không che mặt người đứng cạnh, giáp vẫn giữ
  at(middle.flags ? { ...middle, flags: false } : middle, 76, 97, 1.2);
  return cv;
}

function backdrop(ctx: Ctx, n: number, bg: string): void {
  const g = ctx.createRadialGradient(n * 0.45, n * 0.35, 0, n * 0.5, n * 0.5, n * 0.78);
  g.addColorStop(0, 'rgba(255,240,205,0.5)');
  g.addColorStop(0.55, 'rgba(255,240,205,0.08)');
  g.addColorStop(1, 'rgba(5,16,22,0.45)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
}

const sizeOf = (px: number) => Math.round(px * Math.min(3, window.devicePixelRatio || 1));
const faceKey = (look: Look, px: number, bg: string, zoom: number) => `${sizeOf(px)}|${bg}|${zoom}|${idOf(look)}`;

function* shootFace(look: Look, px: number, bg: string, zoom: number): Steps {
  const key = faceKey(look, px, bg, zoom);
  if (faces.has(key)) return;
  const solo = { ...look, mount: undefined };
  mold(idOf(solo), solo);
  yield;
  if (faces.has(key)) return;
  const n = sizeOf(px);
  const half = 25.5 / zoom;
  const shot = shoot(idOf(solo), solo, 'idle', 0.2, [2.5 - half, -39 - half, 2.5 + half, -39 + half], n / (half * 2), -0.18);
  const [cv, ctx] = blank(n, n);
  if (shot) {
    backdrop(ctx, n, bg);
    ctx.drawImage(shot, 0, 0, n, n);
  } else ctx.drawImage(flat.portrait(look, px, bg, zoom), 0, 0, n, n);
  faces.set(key, cv);
  for (const c of waiting.get(key) ?? []) c.drawImage(cv, 0, 0);
  waiting.delete(key);
}

/** Chụp sẵn chân dung lúc máy rảnh. */
export function preparePortrait(look: Look, px: number, bg: string, zoom = 1): void {
  if (!faces.has(faceKey(look, px, bg, zoom))) ahead(shootFace(look, px, bg, zoom));
}

/** Chân dung nửa người trên canvas vuông. Chưa chụp thì hiện nền trước, người hiện ra sau một nhịp. */
export function portrait(look: Look, px: number, bg: string, zoom = 1): HTMLCanvasElement {
  // Mỗi chỗ dùng cần một canvas riêng trong trang
  const n = sizeOf(px);
  const [cv, ctx] = blank(n, n);
  cv.style.width = cv.style.height = `${px}px`;
  const key = faceKey(look, px, bg, zoom);
  const art = faces.get(key);
  if (art) ctx.drawImage(art, 0, 0);
  else {
    backdrop(ctx, n, bg);
    const queue = waiting.get(key);
    if (queue) queue.push(ctx);
    else {
      waiting.set(key, [ctx]);
      ahead(shootFace(look, px, bg, zoom), true);
    }
  }
  return cv;
}
