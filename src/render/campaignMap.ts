import { makeRng } from '../sim/battle';
import { INK, cloud, waves, type Ctx } from './paint';
import { mountain, tree } from './scenery';

/** Bức tranh thiên hạ: Hoàng Hà ở trên, Trường Giang ở dưới, núi Thục phía tây. */
export function paintCampaign(cv: HTMLCanvasElement, w: number, h: number, route: [number, number][], reached: number, color: string): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const rng = makeRng(208);
  const u = Math.max(w / 1280, h / 800);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#c7a765');
  bg.addColorStop(0.5, '#b5ae74');
  bg.addColorStop(1, '#7fb08c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    const x = rng() * w, y = rng() * h, r = (70 + rng() * 190) * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = rng() < 0.6 ? '86,158,130' : '220,190,120';
    g.addColorStop(0, `rgba(${c},0.36)`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Bản nháp nhỏ đánh dấu chỗ có nước và núi, để biết chỗ nào trồng cây được.
  // Đọc điểm ảnh từ bức tranh thật rất chậm vì phải chờ card đồ họa.
  const SMALL = 0.25;
  const draft = document.createElement('canvas');
  draft.width = Math.ceil(w * SMALL);
  draft.height = Math.ceil(h * SMALL);
  const taken = draft.getContext('2d', { willReadFrequently: true })!;
  taken.scale(SMALL, SMALL);
  taken.lineCap = taken.lineJoin = 'round';

  const river = (pts: number[][], width: number) => {
    const trace = (c: Ctx) => {
      c.beginPath();
      c.moveTo(pts[0][0] * w, pts[0][1] * h);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = ((pts[i][0] + pts[i + 1][0]) / 2) * w;
        const my = ((pts[i][1] + pts[i + 1][1]) / 2) * h;
        c.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
      }
      const l = pts[pts.length - 1];
      c.lineTo(l[0] * w, l[1] * h);
    };
    trace(taken);
    taken.lineWidth = width * u;
    taken.stroke();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [c, k] of [['rgba(222,200,140,0.35)', width + 13], [INK.gold, width + 5], ['#3f8f96', width], ['#2a7488', width * 0.76], [INK.azurite, width * 0.5], ['rgba(190,232,232,0.5)', 1.6]] as const) {
      trace(ctx);
      ctx.strokeStyle = c;
      ctx.lineWidth = k * u;
      ctx.stroke();
    }
  };
  river([[-0.02, 0.22], [0.12, 0.26], [0.2, 0.1], [0.32, 0.08], [0.35, 0.3], [0.5, 0.31], [0.66, 0.33], [0.78, 0.18], [1.02, 0.12]], 17);
  river([[-0.02, 0.86], [0.12, 0.88], [0.24, 0.76], [0.36, 0.73], [0.46, 0.84], [0.58, 0.68], [0.7, 0.72], [0.84, 0.6], [1.02, 0.64]], 30);

  // Biển Đông
  for (const c of [taken, ctx]) {
    c.beginPath();
    c.moveTo(w * 0.93, 0);
    c.bezierCurveTo(w * 0.87, h * 0.25, w * 0.97, h * 0.45, w * 0.9, h * 0.62);
    c.bezierCurveTo(w * 0.93, h * 0.8, w * 0.88, h * 0.9, w * 0.9, h);
    c.lineTo(w, h);
    c.lineTo(w, 0);
    c.closePath();
  }
  taken.fill();
  ctx.save();
  ctx.fillStyle = INK.azurite;
  ctx.fill();
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();
  waves(ctx, w * 0.85, 0, w * 0.15, h, 34 * u);
  ctx.restore();

  // Đường chinh chiến nối các trận
  const leg = (from: number, to: number, color: string, dash: number[]) => {
    if (to <= from) return;
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const [x, y] = route[i];
      if (i === from) ctx.moveTo(x * w, y * h);
      else {
        const [px, py] = route[i - 1];
        ctx.quadraticCurveTo(((px + x) / 2 + 0.02) * w, ((py + y) / 2 - 0.015) * h, x * w, y * h);
      }
    }
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * u;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  leg(0, route.length - 1, 'rgba(15,42,51,0.4)', [2 * u, 14 * u]);
  leg(0, reached, '#fff3cd', []);
  leg(0, reached, color, [16 * u, 9 * u]);

  // Núi: né các điểm trận để nút bấm không bị che
  const items: { x: number; y: number; s: number; tree: boolean }[] = [];
  const free = (x: number, y: number, pad: number) => route.every(([a, b]) => Math.abs(a - x) * w > pad * 1.15 || b - y > pad / h * 0.55 || y - b > pad / h * 1.35);
  const ridges: [number, number, number, number, number][] = [
    [0.02, 0.5, 0.17, 0.12, 9], [0.0, 0.7, 0.13, 0.1, 6], [0.18, 0.34, 0.12, 0.1, 6], [0.28, 0.46, 0.09, 0.08, 4],
    [0.5, 0.24, 0.07, 0.1, 4], [0.68, 0.2, 0.14, 0.09, 5], [0.62, 0.52, 0.18, 0.1, 6], [0.28, 0.93, 0.3, 0.05, 7], [0.64, 0.92, 0.2, 0.06, 6],
  ];
  for (const [x, y, dx, dy, n] of ridges) for (let i = 0; i < n; i++) items.push({ x: x + rng() * dx, y: y + rng() * dy, s: 0.7 + rng() * 0.7, tree: false });
  for (let i = 0; i < 34; i++) items.push({ x: rng() * 0.86, y: 0.15 + rng() * 0.82, s: 0.7 + rng() * 0.4, tree: true });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    if (!free(it.x, it.y, (it.tree ? 46 : 92) * u)) continue;
    if (it.tree) {
      // Không trồng cây giữa sông hay trên vách núi
      const [, , , a] = taken.getImageData(Math.floor(it.x * w * SMALL), Math.floor(it.y * h * SMALL), 1, 1).data;
      if (a < 128) tree(ctx, it.x * w, it.y * h, it.s * u, rng);
    } else {
      const x = it.x * w, y = it.y * h, mw = 120 * it.s * u, mh = 96 * it.s * u;
      mountain(ctx, x, y, mw, mh, rng);
      taken.beginPath();
      taken.moveTo(x - mw / 2, y);
      taken.lineTo(x, y - mh);
      taken.lineTo(x + mw / 2, y);
      taken.fill();
    }
  }
  for (const [x, y, s] of [[0.1, 0.3, 190], [0.3, 0.52, 150], [0.72, 0.42, 210], [0.05, 0.8, 170], [0.55, 0.94, 230], [0.36, 0.2, 140]]) cloud(ctx, x * w, y * h, s * u, 0.66);
}
