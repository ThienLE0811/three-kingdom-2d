import { COLS, ROWS, makeRng, type Battle } from '../sim/battle';
import { ahead, type Steps } from './ahead';
import { H, TILE, W } from './grid';
import { isWater, lanePath, paintGrass, paintGround, seasonOf } from './ground';
import { INK, waves, type Ctx } from './paint';
import { castle, mountain, tree } from './scenery';

function hash(s: string): number {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h;
}

/** Thành vẽ phẳng, dùng khi máy không chạy được WebGL. */
function flatCity(ctx: Ctx, cx: number, cy: number): void {
  // Tường thành nhìn chéo, cổng quay về phía địch.
  const x = cx * TILE;
  const y = (cy - 1) * TILE;
  const w = TILE * 2;
  const h = TILE * 3;
  ctx.fillStyle = 'rgba(15,42,51,0.3)';
  ctx.fillRect(x + 4, y + 26, w - 4, h - 14);
  ctx.fillStyle = '#8d9691';
  ctx.fillRect(x + 6, y + 34, w - 10, h - 40);
  ctx.strokeStyle = 'rgba(15,42,51,0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 10; i++) {
    const yy = y + 34 + i * 15.2;
    ctx.beginPath();
    ctx.moveTo(x + 6, yy);
    ctx.lineTo(x + w - 4, yy);
    for (let j = 0; j < 6; j++) {
      const xx = x + 6 + j * 22 + (i % 2 ? 11 : 0);
      if (xx > x + w - 6) continue;
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx, Math.min(yy + 15.2, y + h - 6));
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#a7b0a8';
  for (let j = 0; j < 7; j++) ctx.fillRect(x + 6 + j * 17.4, y + 26, 11, 12);
  // Cổng
  ctx.fillStyle = '#6d2a20';
  ctx.beginPath();
  ctx.moveTo(x + 6, y + TILE * 1.5 + 30);
  ctx.lineTo(x + 6, y + TILE * 1.5 - 14);
  ctx.quadraticCurveTo(x + 30, y + TILE * 1.5 - 30, x + 46, y + TILE * 1.5 - 8);
  ctx.lineTo(x + 46, y + TILE * 1.5 + 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK.gold;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    ctx.beginPath();
    ctx.arc(x + 15 + i * 11, y + TILE * 1.5 - 5 + j * 12, 1.8, 0, 7);
    ctx.fill();
  }
  // Lầu thành hai tầng mái cong
  const roof = (ox: number, oy: number, rw: number, rh: number) => {
    ctx.beginPath();
    ctx.moveTo(ox - rw / 2 - 8, oy - 4);
    ctx.quadraticCurveTo(ox - rw / 2 + 6, oy - 4, ox - rw * 0.22, oy - rh);
    ctx.lineTo(ox + rw * 0.22, oy - rh);
    ctx.quadraticCurveTo(ox + rw / 2 - 6, oy - 4, ox + rw / 2 + 8, oy - 4);
    ctx.quadraticCurveTo(ox, oy + 6, ox - rw / 2 - 8, oy - 4);
    ctx.closePath();
    ctx.fillStyle = INK.azuriteDeep;
    ctx.fill();
    ctx.strokeStyle = INK.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  const mx = x + w * 0.62;
  ctx.fillStyle = '#a63a2a';
  ctx.fillRect(mx - 34, y + 4, 68, 34);
  ctx.fillStyle = '#5a1f18';
  for (let i = 0; i < 4; i++) ctx.fillRect(mx - 28 + i * 16, y + 10, 8, 20);
  roof(mx, y + 8, 78, 24);
  ctx.fillStyle = '#a63a2a';
  ctx.fillRect(mx - 22, y - 32, 44, 18);
  roof(mx, y - 28, 54, 24);
}

/** Mặt đất vẽ phẳng, dùng khi máy không chạy được WebGL. */
function flatGround(ctx: Ctx, battle: Battle, seed: number): void {
  const { chapter } = battle;
  const rng = makeRng(seed);
  paintGrass(ctx, rng, seasonOf(chapter));
  ctx.strokeStyle = 'rgba(29,90,76,0.4)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 170; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 4);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 3, y - 5);
    ctx.stroke();
  }

  // Nước
  const water = (c: number, r: number) => isWater(chapter, c, r);
  ctx.save();
  ctx.beginPath();
  let anyWater = false;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (water(c, r)) {
    anyWater = true;
    const grow = (n: boolean) => (n ? 1 : 7);
    const l = grow(water(c - 1, r)), t = grow(water(c, r - 1)), ri = grow(water(c + 1, r)), b = grow(water(c, r + 1));
    ctx.roundRect(c * TILE - l, r * TILE - t, TILE + l + ri, TILE + t + b, 5);
  }
  if (anyWater) {
    ctx.strokeStyle = 'rgba(234,215,166,0.75)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.fillStyle = INK.azurite;
    ctx.fill();
    ctx.clip();
    waves(ctx, 0, 0, W, H, 32);
  }
  ctx.restore();

  // Đường hành quân
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  for (const [style, width] of [['rgba(15,42,51,0.35)', 58], ['#c79a55', 54], [INK.silk, 46]] as const) {
    lanePath(ctx, chapter);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.save();
  lanePath(ctx, chapter);
  ctx.strokeStyle = 'rgba(160,112,55,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 16]);
  ctx.stroke();
  ctx.restore();
  // Ván cầu ở chỗ đường băng qua nước
  for (const key of battle.road) {
    const [c, r] = key.split(',').map(Number);
    if (c < 0 || r < 0 || !water(c, r)) continue;
    const across = battle.road.has(`${c - 1},${r}`) || battle.road.has(`${c + 1},${r}`);
    ctx.fillStyle = '#a9713c';
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      if (across) ctx.rect(c * TILE + i * 12.8, r * TILE + 7, 12.8, 50);
      else ctx.rect(c * TILE + 7, r * TILE + i * 12.8, 50, 12.8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = '#a63a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (across) {
      ctx.moveTo(c * TILE, r * TILE + 6);
      ctx.lineTo((c + 1) * TILE, r * TILE + 6);
      ctx.moveTo(c * TILE, r * TILE + 58);
      ctx.lineTo((c + 1) * TILE, r * TILE + 58);
    } else {
      ctx.moveTo(c * TILE + 6, r * TILE);
      ctx.lineTo(c * TILE + 6, (r + 1) * TILE);
      ctx.moveTo(c * TILE + 58, r * TILE);
      ctx.lineTo(c * TILE + 58, (r + 1) * TILE);
    }
    ctx.stroke();
  }

}

function sheet(scale: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale);
  cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.scale(scale, scale);
  return [cv, ctx];
}

/** Nền vẽ nhanh để dùng tạm trong lúc chờ nền 3D. */
export function roughTerrain(battle: Battle, scale: number): HTMLCanvasElement {
  const [cv, ctx] = sheet(scale);
  flatGround(ctx, battle, hash(battle.chapter.id));
  return cv;
}

/** Nắng chiều từ góc trái trên, bốn góc tối dịu để mắt dồn vào giữa trận. */
function sunlight(ctx: Ctx): void {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const sun = ctx.createRadialGradient(W * 0.24, -H * 0.1, 0, W * 0.24, -H * 0.1, W * 0.85);
  sun.addColorStop(0, 'rgba(255,232,170,0.6)');
  sun.addColorStop(1, 'rgba(255,232,170,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  const rim = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, W * 0.64);
  rim.addColorStop(0, 'rgba(54,84,110,0)');
  rim.addColorStop(1, 'rgba(54,84,110,0.32)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function* paintTerrain(battle: Battle, scale: number, banner: string): Steps<HTMLCanvasElement> {
  const { chapter } = battle;
  const [cv, ctx] = sheet(scale);
  const seed = hash(chapter.id);
  if (!(yield* paintGround(ctx, battle, scale, seed))) flatGround(ctx, battle, seed);
  const { groves, snow } = seasonOf(chapter);

  // Núi, rừng, thành: vẽ từ trên xuống để lớp trước che lớp sau
  const rng = makeRng(seed + 1);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = chapter.tiles[r][c];
      const x = (c + 0.5) * TILE;
      const y = (r + 1) * TILE;
      if (t === '^') {
        yield;
        mountain(ctx, x + 14, y - 12, TILE * 0.8, 44 + rng() * 14, rng, snow);
        yield;
        mountain(ctx, x - 6, y - 1, TILE * 1.05, 56 + rng() * 16, rng, snow);
      } else if (t === 't') {
        // Mỗi khoảnh rừng một loại cây chính, xen một cây khác
        const main = groves[(c * 5 + r * 3) % groves.length], other = groves[(c + r * 2) % groves.length];
        yield;
        tree(ctx, x - 15, y - 24, 0.95, rng, main, snow);
        yield;
        tree(ctx, x + 15, y - 15, 1.05, rng, other, snow);
        yield;
        tree(ctx, x - 6, y - 4, 1.1, rng, main, snow);
      }
    }
    if (r === battle.city[1] + 1 && !(yield* castle(ctx, (battle.city[0] + 0.78) * TILE, (battle.city[1] + 0.5) * TILE + 12, banner, snow))) flatCity(ctx, battle.city[0], battle.city[1]);
  }
  sunlight(ctx);
  return cv;
}

/** Nền vừa dựng xong và nền đang dựng. Mỗi lúc chỉ giữ một, vì mỗi tấm chiếm hàng chục MB. */
let ready: { place: string; scale: number; cv: HTMLCanvasElement } | null = null;
let making: { place: string; scale: number; stop: () => void; tell: Set<(cv: HTMLCanvasElement) => void> } | null = null;

/**
 * Nền của trận, `banner` là màu cờ của phe đang giữ thành. Có sẵn thì trả về ngay, kể cả khi lệch cỡ.
 * Chưa có đúng cỡ thì dựng dần rồi báo qua `done`.
 */
export function terrainFor(battle: Battle, scale: number, banner: string, done?: (cv: HTMLCanvasElement) => void): HTMLCanvasElement | null {
  const place = `${battle.chapter.id}|${banner}`;
  const near = ready?.place === place ? ready : null;
  if (near?.scale === scale) return near.cv;
  if (making?.place !== place || making.scale !== scale) {
    making?.stop();
    const tell = new Set<(cv: HTMLCanvasElement) => void>();
    const run = function* (): Steps {
      const cv = yield* paintTerrain(battle, scale, banner);
      ready = { place, scale, cv };
      making = null;
      tell.forEach((f) => f(cv));
    };
    making = { place, scale, tell, stop: ahead(run()) };
  }
  if (done) making.tell.add(done);
  return near && near.cv;
}
