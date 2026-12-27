/** Tranh sơn thủy lúc hoàng hôn làm nền cho màn chọn phe: mặt trời, núi nhiều lớp, sương và nước. */
import { noise } from './clay';
import { cloud } from './paint';

const BW = 1600;
const BH = 900;

export function paintBackdrop(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = BW;
  cv.height = BH;
  cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d')!;
  const wash = (y0: number, y1: number, stops: [number, string][]) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (const [k, col] of stops) g.addColorStop(k, col);
    return g;
  };
  c.fillStyle = wash(0, BH * 0.8, [[0, '#0b2730'], [0.42, '#164a58'], [0.72, '#4f8078'], [1, '#c79a5c']]);
  c.fillRect(0, 0, BW, BH);

  // Mặt trời lặn sau núi
  const sx = BW * 0.5, sy = BH * 0.66;
  const glow = c.createRadialGradient(sx, sy, 0, sx, sy, 560);
  glow.addColorStop(0, 'rgba(255,214,140,0.75)');
  glow.addColorStop(0.3, 'rgba(240,160,92,0.32)');
  glow.addColorStop(1, 'rgba(240,160,92,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, BW, BH);
  c.fillStyle = '#f3b268';
  c.beginPath();
  c.arc(sx, sy, 78, 0, 7);
  c.fill();

  // Các lớp núi: xa nhạt, gần sẫm, chân mỗi lớp chìm trong sương
  const layers = [
    { y: 0.7, tall: 190, wide: 0.0042, top: '#4d8586', foot: '#8fa98c' },
    { y: 0.79, tall: 230, wide: 0.0034, top: '#2c6670', foot: '#5f9088' },
    { y: 0.89, tall: 240, wide: 0.003, top: '#174a56', foot: '#34707a' },
    { y: 1.0, tall: 230, wide: 0.0026, top: '#0c2f39', foot: '#123f4b' },
  ];
  layers.forEach(({ y, tall, wide, top, foot }, n) => {
    const base = BH * y;
    const line = new Path2D();
    line.moveTo(-10, BH + 10);
    for (let x = -10; x <= BW + 10; x += 4) {
      const ridge = 1 - Math.abs(noise(x * wide, n * 9.1, 0.5));
      const crag = noise(x * wide * 5, n * 9.1, 3.5) * 0.12 + noise(x * wide * 16, n * 9.1, 7.5) * 0.035;
      // Giữa tranh thấp xuống chừa chỗ cho mặt trời, hai bên dựng cao
      const frame = 0.3 + 0.75 * Math.min(1, Math.abs(x / BW - 0.5) * 2.1);
      line.lineTo(x, base - tall * (Math.pow(ridge, 2.4) + crag) * frame);
    }
    line.lineTo(BW + 14, BH + 10);
    c.fillStyle = wash(base - tall, base, [[0, top], [1, foot]]);
    c.fill(line);
    c.strokeStyle = 'rgba(233,197,103,0.28)';
    c.lineWidth = 1.5;
    c.stroke(line);
    c.fillStyle = wash(base - 90, base + 90, [[0, 'rgba(236,222,180,0)'], [0.5, `rgba(236,222,180,${0.2 - n * 0.05})`], [1, 'rgba(236,222,180,0)']]);
    c.fillRect(0, base - 90, BW, 180);
  });
  for (const [x, y, w, a] of [[0.09, 0.6, 210, 0.5], [0.92, 0.57, 230, 0.46], [0.29, 0.83, 230, 0.32], [0.74, 0.87, 270, 0.3]]) cloud(c, x * BW, y * BH, w, a);
  return cv;
}
