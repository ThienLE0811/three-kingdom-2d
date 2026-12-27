/** Tranh mặt chiếu lên đầu nhân vật: mắt, chân mày, má hồng và hóa trang kinh kịch. */
import * as THREE from 'three';
import type { Look } from '../data/types';

const PX = 512;
const R = 14;
const INK = '#1d1512';
const BLUSH = '#e58c8f';

const lum = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1; };

export function faceTexture(look: Look): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = PX;
  const c = cv.getContext('2d')!;
  c.fillStyle = look.face;
  c.fillRect(0, 0, PX, PX);
  c.translate(PX / 2, PX / 2);
  c.scale(PX / 2 / R, PX / 2 / R);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  const both = (draw: () => void) => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); draw(); c.restore(); } };
  const opera = look.paint && look.paint !== BLUSH ? look.paint : null;
  const fierce = look.beard === 'wild' || (!!opera && !look.female);

  // Khối mặt: giữa mặt sáng, trán dưới vành mũ và hai bên thái dương dịu xuống
  const form = c.createRadialGradient(-1.5, 2.5, 3, 0, 1, 14.5);
  form.addColorStop(0, 'rgba(255,246,226,0.2)');
  form.addColorStop(0.55, 'rgba(255,240,220,0)');
  form.addColorStop(1, 'rgba(120,44,30,0.26)');
  c.fillStyle = form;
  c.fillRect(-R, -R, R * 2, R * 2);
  const brim = c.createLinearGradient(0, -10, 0, -3);
  brim.addColorStop(0, 'rgba(96,34,30,0.3)');
  brim.addColorStop(1, 'rgba(96,34,30,0)');
  c.fillStyle = brim;
  c.fillRect(-R, -R, R * 2, R);

  // Má hồng
  both(() => {
    const g = c.createRadialGradient(8.2, 4.4, 0, 8.2, 4.4, 4.6);
    const rosy = look.female || look.paint === BLUSH;
    g.addColorStop(0, `rgba(232,92,88,${rosy ? 0.55 : 0.26})`);
    g.addColorStop(1, 'rgba(232,92,88,0)');
    c.fillStyle = g;
    c.fillRect(2, -2, 12, 12);
  });

  if (opera) {
    const accent = lum(opera) > 0.4 ? '#8c1f1a' : '#f6ead0';
    // Cánh bướm quanh mắt, vút lên thái dương
    both(() => {
      c.fillStyle = opera;
      c.beginPath();
      c.moveTo(1, 1.5);
      c.bezierCurveTo(1.6, -5, 5, -9.5, 12.8, -10.5);
      c.bezierCurveTo(11.6, -7, 13.4, -4, 12.4, 0.5);
      c.bezierCurveTo(11.4, 4.4, 8.4, 5.6, 6.6, 8.6);
      c.bezierCurveTo(6.4, 5.4, 3, 5.4, 1, 1.5);
      c.fill();
      c.strokeStyle = accent;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(2.6, -5.6);
      c.quadraticCurveTo(6, -9.6, 11.4, -9.2);
      c.moveTo(10.8, 3.6);
      c.quadraticCurveTo(9, 5, 7.8, 7.4);
      c.stroke();
    });
    // Ngọn lửa giữa trán
    c.fillStyle = opera;
    c.beginPath();
    c.moveTo(0, -12.6);
    c.bezierCurveTo(3.2, -9.6, 1.2, -7.4, 1.4, -4.4);
    c.quadraticCurveTo(0, -2.8, -1.4, -4.4);
    c.bezierCurveTo(-1.2, -7.4, -3.2, -9.6, 0, -12.6);
    c.fill();
    c.fillStyle = accent;
    c.beginPath();
    c.ellipse(0, -7.4, 0.7, 1.8, 0, 0, 7);
    c.fill();
  } else if (look.female) {
    // Hoa điền giữa trán
    c.fillStyle = '#d0392f';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      c.beginPath();
      c.arc(Math.cos(a) * 0.95, -6.2 + Math.sin(a) * 0.95, 0.72, 0, 7);
      c.fill();
    }
  }

  // Mắt
  const ey = 0.8, ex = 5.5, rw = look.female ? 3.15 : 2.95, rh = look.female ? 4.05 : fierce ? 3.05 : 3.55;
  both(() => {
    if (look.female || look.paint === BLUSH) {
      // Phấn mắt đỏ
      const g = c.createLinearGradient(3, 0, 11, -4);
      g.addColorStop(0, 'rgba(214,66,60,0)');
      g.addColorStop(1, 'rgba(214,66,60,0.6)');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(ex + 1.4, ey - 1.2, 4.6, 3.8, -0.4, 0, 7);
      c.fill();
    }
    c.save();
    c.beginPath();
    // Mí trên của người dữ tướng cụp vào trong
    if (fierce) {
      c.moveTo(ex - rw - 0.3, ey - rh * 0.35);
      c.lineTo(ex + rw + 0.7, ey - rh - 0.5);
      c.quadraticCurveTo(ex + rw + 0.8, ey + rh, ex, ey + rh);
      c.quadraticCurveTo(ex - rw, ey + rh, ex - rw - 0.3, ey - rh * 0.35);
    } else c.ellipse(ex, ey, rw + 0.2, rh, 0, 0, 7);
    c.fillStyle = '#fffdf6';
    c.fill();
    c.clip();
    // Tròng mắt: vành sẫm, đáy hổ phách sáng dần
    c.fillStyle = '#1a0d08';
    c.beginPath();
    c.ellipse(ex - 0.35, ey + 0.15, rw * 0.82, rh * 0.9, 0, 0, 7);
    c.fill();
    const iris = c.createLinearGradient(0, ey - rh, 0, ey + rh);
    iris.addColorStop(0, '#1c0f0a');
    iris.addColorStop(0.45, '#4a2714');
    iris.addColorStop(0.8, '#b5702f');
    iris.addColorStop(1, '#f0b45a');
    c.fillStyle = iris;
    c.beginPath();
    c.ellipse(ex - 0.35, ey + 0.25, rw * 0.7, rh * 0.78, 0, 0, 7);
    c.fill();
    c.fillStyle = '#0c0705';
    c.beginPath();
    c.ellipse(ex - 0.35, ey - 0.1, rw * 0.38, rh * 0.45, 0, 0, 7);
    c.fill();
    // Bóng mi đổ lên mắt
    const lash = c.createLinearGradient(0, ey - rh, 0, ey);
    lash.addColorStop(0, 'rgba(40,14,20,0.62)');
    lash.addColorStop(1, 'rgba(40,14,20,0)');
    c.fillStyle = lash;
    c.fillRect(0, ey - rh - 1, R, rh + 1);
    c.restore();
  });
  // Đốm sáng cùng phía ở hai mắt mới ra vẻ có hồn
  c.fillStyle = '#ffffff';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * (ex - 0.35) - 0.85, ey - rh * 0.34, 1.05, 1.35, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(s * (ex - 0.35) + 0.9, ey + rh * 0.42, 0.45, 0, 7);
    c.fill();
  }

  const browInk = opera && lum(opera) < 0.12 ? '#fff3dc' : look.beardColor && lum(look.beardColor) > 0.25 ? '#a39a8a' : INK;
  both(() => {
    // Viền mi trên, đuôi mắt hất lên
    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.beginPath();
    if (fierce) {
      c.moveTo(ex - rw - 0.9, ey - rh * 0.3);
      c.lineTo(ex + rw + 1.9, ey - rh - 1.3);
      c.lineTo(ex + rw + 0.6, ey - rh + 0.5);
      c.lineTo(ex - rw, ey - rh * 0.1);
    } else {
      c.moveTo(ex - rw - 0.6, ey - rh * 0.3);
      c.quadraticCurveTo(ex - 0.6, ey - rh * 1.55, ex + rw + 0.4, ey - rh * 0.55);
      c.lineTo(ex + rw + 2.1, ey - rh * 1.05);
      c.quadraticCurveTo(ex + rw + 0.9, ey - rh * 0.1, ex + rw + 0.1, ey + 0.2);
      c.quadraticCurveTo(ex, ey - rh * 1.05, ex - rw - 0.6, ey - rh * 0.3);
    }
    c.fill();
    // Nếp hai mí
    if (!fierce) {
      c.lineWidth = 0.32;
      c.globalAlpha = 0.45;
      c.beginPath();
      c.moveTo(ex - rw + 0.3, ey - rh * 0.98);
      c.quadraticCurveTo(ex + 0.2, ey - rh * 1.62, ex + rw + 0.9, ey - rh * 1.02);
      c.stroke();
    }
    if (look.female) {
      // Mi cong ở đuôi mắt
      c.lineWidth = 0.5;
      c.globalAlpha = 1;
      for (const [dx, dy] of [[1.9, 1.5], [2.5, 0.7]]) {
        c.beginPath();
        c.moveTo(ex + rw * 0.9, ey - rh * 0.5);
        c.quadraticCurveTo(ex + rw + dx * 0.6, ey - rh * 0.55, ex + rw + dx, ey - rh * 0.55 - dy);
        c.stroke();
      }
    }
    c.lineWidth = 0.35;
    c.globalAlpha = 0.6;
    c.beginPath();
    c.ellipse(ex, ey, rw + 0.1, rh, 0, 0.5, 2.3);
    c.stroke();
    c.globalAlpha = 1;
    // Chân mày
    c.fillStyle = browInk;
    c.beginPath();
    if (look.female) {
      c.moveTo(2.8, -4.4);
      c.quadraticCurveTo(6.6, -6.6, 10, -5.2);
      c.quadraticCurveTo(6.6, -5.8, 2.8, -4.4);
      c.lineWidth = 0.6;
      c.strokeStyle = browInk;
      c.stroke();
    } else if (fierce) {
      c.moveTo(1.7, -2.8);
      c.quadraticCurveTo(5, -5.6, 11.4, -8.4);
      c.quadraticCurveTo(8, -4.6, 2.4, -1.1);
    } else {
      c.moveTo(2.2, -3.7);
      c.quadraticCurveTo(6, -6.6, 10.8, -6.6);
      c.quadraticCurveTo(6.4, -4.9, 2.5, -2.5);
    }
    c.fill();
  });

  // Bóng dưới chóp mũi
  c.fillStyle = 'rgba(150,62,44,0.32)';
  c.beginPath();
  c.ellipse(0.2, 4.1, 1.25, 0.5, 0, 0, 7);
  c.fill();

  // Miệng
  if (look.female) {
    c.fillStyle = '#cf2f33';
    c.beginPath();
    c.moveTo(-1.8, 7);
    c.quadraticCurveTo(-0.8, 6, 0, 6.6);
    c.quadraticCurveTo(0.8, 6, 1.8, 7);
    c.quadraticCurveTo(0, 9, -1.8, 7);
    c.fill();
    c.fillStyle = 'rgba(255,226,216,0.75)';
    c.beginPath();
    c.ellipse(-0.3, 7.6, 0.6, 0.24, 0, 0, 7);
    c.fill();
  } else {
    c.strokeStyle = look.beard === 'wild' ? '#7c1f16' : '#8c3f30';
    c.lineWidth = look.beard === 'wild' ? 1.5 : 0.8;
    c.beginPath();
    c.moveTo(-2.2, 7.4);
    c.quadraticCurveTo(0, look.beard === 'wild' ? 6.8 : 8.5, 2.2, 7.2);
    c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
