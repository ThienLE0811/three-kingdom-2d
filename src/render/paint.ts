/** Nét vẽ kiểu tranh thanh lục sơn thủy, dùng chung cho bản đồ trận và bản đồ chiến dịch. */
export type Ctx = CanvasRenderingContext2D;

export const INK = {
  azurite: '#1f5f7d',
  azuriteDeep: '#123f55',
  malachite: '#3f8f78',
  malachitePale: '#8fc3a4',
  ochre: '#cf9f58',
  silk: '#ead7a6',
  gold: '#e9c567',
  ink: '#0f2a33',
};

/** Một ngọn núi: đỉnh lam, thân lục, chân ngả màu đất, viền vàng. */
export function peak(ctx: Ctx, x: number, base: number, w: number, h: number, rng: () => number): void {
  const lean = (rng() - 0.5) * w * 0.25;
  const shoulder = 0.45 + rng() * 0.2;
  const top = base - h;
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, base);
    ctx.bezierCurveTo(x - w * 0.42, base - h * 0.35, x - w * 0.3, base - h * shoulder, x - w * 0.2, base - h * shoulder);
    ctx.bezierCurveTo(x - w * 0.16, base - h * 0.85, x - w * 0.08 + lean, top, x + lean, top);
    ctx.bezierCurveTo(x + w * 0.1 + lean, top, x + w * 0.14, base - h * 0.75, x + w * 0.22, base - h * (shoulder + 0.05));
    ctx.bezierCurveTo(x + w * 0.34, base - h * shoulder, x + w * 0.42, base - h * 0.25, x + w / 2, base);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, top, 0, base);
  g.addColorStop(0, INK.azurite);
  g.addColorStop(0.42, '#2f7f80');
  g.addColorStop(0.75, INK.malachite);
  g.addColorStop(1, '#a9a565');
  outline();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  outline();
  ctx.clip();
  ctx.strokeStyle = 'rgba(15,42,51,0.28)';
  ctx.lineWidth = Math.max(1, w * 0.018);
  for (let i = 0; i < 4; i++) {
    const k = (i + 0.6) / 4.4;
    ctx.beginPath();
    ctx.moveTo(x + lean * (1 - k) + (i % 2 ? 1 : -1) * w * 0.02, top + h * k * 0.5);
    ctx.quadraticCurveTo(x + (i % 2 ? 1 : -1) * w * 0.18 * k, top + h * (0.35 + k * 0.4), x + (i % 2 ? 1 : -1) * w * 0.36 * k, base);
    ctx.stroke();
  }
  ctx.restore();
  outline();
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = Math.max(1, w * 0.016);
  ctx.stroke();
}

export function pine(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.strokeStyle = '#5b3d25';
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 3 * s, y - 10 * s, x + 1 * s, y - 22 * s);
  ctx.stroke();
  for (const [dx, dy, r] of [[-8, -17, 9], [8, -20, 9], [0, -29, 10]]) {
    ctx.fillStyle = '#1d5a4c';
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s + 2 * s, r * s * 1.15, r * s * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#358268';
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

let puff: HTMLCanvasElement | null = null;
/** Cụm mây lành: búi tròn chồng nhau, xoáy cuộn viền vàng. Vẽ một lần rồi dán. */
function cloudSprite(): HTMLCanvasElement {
  if (puff) return puff;
  puff = document.createElement('canvas');
  puff.width = 520;
  puff.height = 260;
  const c = puff.getContext('2d')!;
  c.translate(260, 150);
  const lobes = [[-168, 26, 34], [-118, 4, 50], [-52, -26, 66], [28, -40, 74], [104, -8, 56], [164, 22, 38]];
  const shape = (grow: number) => {
    c.beginPath();
    for (const [x, y, r] of lobes) { c.moveTo(x + r + grow, y); c.arc(x, y, r + grow, 0, 7); }
    c.roundRect(-226 - grow, 18 - grow, 452 + grow * 2, 44 + grow * 2, 22 + grow);
  };
  shape(3);
  c.fillStyle = '#d6ab66';
  c.fill();
  shape(0);
  const g = c.createLinearGradient(0, -110, 0, 62);
  g.addColorStop(0, '#fffdf4');
  g.addColorStop(0.6, '#f8efd8');
  g.addColorStop(1, '#d5dccb');
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = 'rgba(207,159,88,0.6)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (const [x, y, r, s] of [[-52, -22, 34, 1], [36, -32, 40, -1], [108, 2, 26, -1], [-122, 12, 24, 1]]) {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = -0.4 + t * 8.4, q = r * (1 - t * 0.86);
      c.lineTo(x + Math.cos(a) * q * s, y + Math.sin(a) * q);
    }
    c.stroke();
  }
  return puff;
}

export function cloud(ctx: Ctx, x: number, y: number, w: number, alpha = 0.85): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cloudSprite(), x - w * 0.55, y - w * 0.3, w * 1.1, w * 0.55);
  ctx.restore();
}

/** Vân sóng hình vảy cá. */
export function waves(ctx: Ctx, x0: number, y0: number, w: number, h: number, cell: number, ink = 'rgba(158,212,214,0.42)'): void {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.1;
  for (let row = 0, y = y0 + cell * 0.5; y < y0 + h + cell; y += cell * 0.5, row++) {
    for (let x = x0 + (row % 2 ? cell / 2 : 0); x < x0 + w + cell; x += cell) {
      for (const k of [0.48, 0.28]) {
        ctx.beginPath();
        ctx.arc(x, y, cell * k, Math.PI, 0);
        ctx.stroke();
      }
    }
  }
}
