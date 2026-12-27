import { lookIn, type Faction } from '../data/factions';
import type { Look, UnitDef } from '../data/types';
import { COLS, ROWS, dist, type Battle, type BattleEvent, type Enemy, type Shot, type Unit } from '../sim/battle';
import { drawFigure, drawRam, enemyLook } from './figures';
import { cloud, type Ctx } from './paint';
import { H, TILE, W } from './grid';
import { openWater } from './ground';
import { roughTerrain, terrainFor } from './terrain';

interface Fx { t: number; dur: number; draw: (ctx: Ctx, k: number) => void }

const FONT = '"Alegreya Sans", sans-serif';

/** Độ phóng của bàn cờ rộng `cssW` điểm ảnh CSS trên màn hình này. */
export const scaleFor = (cssW: number) => (cssW * Math.min(2, window.devicePixelRatio || 1)) / W;

const FADE = 0.35;

export class BattleView {
  placing: UnitDef | null = null;
  /** Tướng đang được dời chỗ. */
  moving: Unit | null = null;
  hover: [number, number] | null = null;
  selected: Unit | null = null;

  private readonly ctx: Ctx;
  private terrain: HTMLCanvasElement | null = null;
  /** Nền cũ đang mờ dần khi nền mới dựng xong. */
  private old: HTMLCanvasElement | null = null;
  private fade = 0;
  private scale = 1;
  private clock = 0;
  private fx: Fx[] = [];
  private shake = 0;
  private readonly water: [number, number, number][];
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(readonly canvas: HTMLCanvasElement, readonly battle: Battle, private readonly faction: Faction) {
    this.ctx = canvas.getContext('2d')!;
    this.water = openWater(battle);
  }

  private look(def: UnitDef): Look {
    return lookIn(this.faction, def.id);
  }

  resize(cssW: number): void {
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${(cssW * H) / W}px`;
    this.scale = scaleFor(cssW);
    this.canvas.width = Math.round(W * this.scale);
    this.canvas.height = Math.round(H * this.scale);
    this.old = null;
    this.terrain = terrainFor(this.battle, this.scale, this.faction.color, (cv) => {
      this.old = this.calm ? null : this.terrain;
      this.fade = FADE;
      this.terrain = cv;
    }) ?? this.terrain ?? roughTerrain(this.battle, this.scale);
  }

  tileAt(clientX: number, clientY: number): [number, number] | null {
    const b = this.canvas.getBoundingClientRect();
    const c = Math.floor(((clientX - b.left) / b.width) * COLS);
    const r = Math.floor(((clientY - b.top) / b.height) * ROWS);
    return c >= 0 && r >= 0 && c < COLS && r < ROWS ? [c, r] : null;
  }

  // ---------- Hiệu ứng ----------

  private add(dur: number, draw: Fx['draw']): void {
    this.fx.push({ t: 0, dur, draw });
  }

  private label(x: number, y: number, text: string, color: string, size: number, dur = 0.8): void {
    this.add(dur, (ctx, k) => {
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = size * 0.24;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15,42,51,0.9)';
      ctx.strokeText(text, x, y - k * 24);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y - k * 24);
    });
  }

  handle(ev: BattleEvent): void {
    switch (ev.k) {
      case 'hit':
        if (ev.amount >= 40) {
          this.label(ev.x * TILE + (Math.random() - 0.5) * 22, ev.y * TILE - 46, String(Math.round(ev.amount)), ev.crit ? '#ffd84d' : ev.magic ? '#bfe8ff' : '#ffffff', ev.crit ? 24 : Math.min(21, 13 + ev.amount / 60), 0.7);
        }
        break;
      case 'swing': {
        const a = Math.atan2(ev.ty - ev.y, ev.tx - ev.x);
        const r = ev.r * TILE * 0.85;
        const span = ev.wide ? 2.4 : 1.1;
        this.add(0.2, (ctx, k) => {
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = ev.wide ? '#c9ffe4' : '#ffffff';
          ctx.lineWidth = ev.wide ? 9 : 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ev.x * TILE, ev.y * TILE - 14, r, a - span, a - span + span * 2 * Math.min(1, k * 1.7));
          ctx.stroke();
        });
        break;
      }
      case 'ring':
        this.add(0.55, (ctx, k) => {
          ctx.globalAlpha = (1 - k) * 0.9;
          ctx.strokeStyle = ev.color;
          ctx.lineWidth = 10 * (1 - k) + 2;
          ctx.beginPath();
          ctx.ellipse(ev.x * TILE, ev.y * TILE, ev.r * TILE * Math.sqrt(k), ev.r * TILE * Math.sqrt(k), 0, 0, 7);
          ctx.stroke();
          ctx.globalAlpha = (1 - k) * 0.18;
          ctx.fillStyle = ev.color;
          ctx.fill();
        });
        break;
      case 'bolt': {
        const pts: [number, number][] = [];
        ev.pts.forEach(([x, y], i) => {
          if (i) {
            const [px, py] = ev.pts[i - 1];
            for (let j = 1; j < 5; j++) pts.push([(px + ((x - px) * j) / 5) * TILE + (Math.random() - 0.5) * 16, (py + ((y - py) * j) / 5) * TILE + (Math.random() - 0.5) * 16]);
          }
          pts.push([x * TILE, y * TILE]);
        });
        this.add(0.28, (ctx, k) => {
          ctx.globalAlpha = 1 - k;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.strokeStyle = '#2a6f86';
          ctx.lineWidth = 7;
          ctx.stroke();
          ctx.strokeStyle = ev.color;
          ctx.lineWidth = 3.2;
          ctx.stroke();
        });
        break;
      }
      case 'fire': {
        const tongues = Array.from({ length: Math.round(ev.r * 12) }, () => [Math.random() * 6.28, Math.sqrt(Math.random()), 0.6 + Math.random() * 0.8]);
        this.add(0.7, (ctx, k) => {
          for (const [a, d, s] of tongues) {
            const x = (ev.x + Math.cos(a) * d * ev.r) * TILE;
            const y = (ev.y + Math.sin(a) * d * ev.r * 0.8) * TILE;
            this.flame(ctx, x, y, s * 1.5 * Math.sin(Math.PI * Math.min(1, k + 0.15)));
          }
        });
        break;
      }
      case 'poison': {
        const puffs = Array.from({ length: Math.round(5 + ev.r * 7) }, () => [Math.random() * 6.28, Math.sqrt(Math.random()), 0.6 + Math.random() * 0.7]);
        this.add(0.8, (ctx, k) => {
          ctx.globalAlpha = 0.75 * (1 - k * k);
          for (const [a, d, s] of puffs) {
            this.fume(ctx, (ev.x + Math.cos(a) * d * ev.r) * TILE, (ev.y + Math.sin(a) * d * ev.r * 0.8) * TILE - k * 16, 9 * s * (0.6 + k * 0.7));
          }
          ctx.globalAlpha = 1;
        });
        break;
      }
      case 'frost': {
        const shards = Array.from({ length: Math.round(8 + ev.r * 9) }, () => [Math.random() * 6.28, Math.sqrt(Math.random()), 0.6 + Math.random() * 0.7]);
        this.add(0.7, (ctx, k) => {
          ctx.globalAlpha = 1 - k * k;
          ctx.strokeStyle = '#2a6f86';
          ctx.lineWidth = 1.3;
          for (const [a, d, s] of shards) {
            const x = (ev.x + Math.cos(a) * d * ev.r) * TILE;
            const y = (ev.y + Math.sin(a) * d * ev.r * 0.8) * TILE;
            const q = s * Math.min(1, k * 6);
            ctx.fillStyle = s > 0.95 ? '#ffffff' : '#bfe8ff';
            ctx.beginPath();
            ctx.moveTo(x - 5 * q, y);
            ctx.lineTo(x + 1 * q, y - 21 * q);
            ctx.lineTo(x + 6 * q, y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        });
        break;
      }
      case 'income':
        this.label(ev.x * TILE, ev.y * TILE - 60, `+${ev.amount} lương`, '#ffe48a', 17, 1.1);
        break;
      case 'heal':
        this.add(0.7, (ctx, k) => {
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = '#c9ffd9';
          ctx.strokeStyle = '#1d5a4c';
          ctx.lineWidth = 2;
          for (const [dx, d] of [[-12, 0], [10, 0.15], [0, 0.3]]) {
            const y = ev.y * TILE - 20 - Math.max(0, k - d) * 46;
            const x = ev.x * TILE + dx;
            ctx.beginPath();
            ctx.roundRect(x - 2.5, y - 7, 5, 14, 1);
            ctx.roundRect(x - 7, y - 2.5, 14, 5, 1);
            ctx.stroke();
            ctx.fill();
          }
        });
        break;
      case 'die':
        this.label(ev.x * TILE, ev.y * TILE - 26, `+${ev.reward}`, '#ffe48a', 16, 0.9);
        this.add(0.45, (ctx, k) => {
          ctx.globalAlpha = (1 - k) * 0.8;
          ctx.fillStyle = '#f4ecd2';
          for (let i = 0; i < 6; i++) {
            const a = i * 1.05;
            ctx.beginPath();
            ctx.arc(ev.x * TILE + Math.cos(a) * k * 26, ev.y * TILE - 14 + Math.sin(a) * k * 18, (ev.boss ? 17 : 9) * (1 - k * 0.6), 0, 7);
            ctx.fill();
          }
        });
        break;
      case 'leak': {
        const [c, r] = this.battle.city;
        this.shake = 0.35;
        this.label((c + 0.9) * TILE, (r - 0.6) * TILE, `Thành −${ev.loss}`, '#ff9c80', 24, 1.3);
        break;
      }
      case 'repair': {
        const [c, r] = this.battle.city;
        this.label((c + 0.9) * TILE, (r - 0.6) * TILE, `Sửa thành +${ev.amount}`, '#c9ffd9', 22, 1.6);
        break;
      }
      case 'skill':
        this.label(ev.unit.x * TILE, ev.unit.y * TILE - 76, ev.unit.def.skill!.name, '#ffe48a', 22, 1.3);
        break;
      case 'shout':
        this.label(ev.x * TILE, ev.y * TILE - 92, ev.text, '#ffb39c', 21, 1.6);
        break;
      case 'phase': {
        const { x, y } = ev.enemy;
        this.shake = 0.45;
        for (const d of [0, 0.22]) this.add(1, (ctx, k) => {
          const q = (k - d) / (1 - d);
          if (q <= 0) return;
          ctx.globalAlpha = 1 - q;
          ctx.strokeStyle = '#ffcf5a';
          ctx.lineWidth = 12 * (1 - q) + 2;
          ctx.beginPath();
          ctx.arc(x * TILE, y * TILE, 3.2 * TILE * Math.sqrt(q), 0, 7);
          ctx.stroke();
        });
        break;
      }
      case 'down':
        this.label(ev.unit.x * TILE, ev.unit.y * TILE - 66, `${ev.unit.def.name} rút lui`, '#ff9c80', 18, 1.4);
        break;
      case 'back':
        this.label(ev.unit.x * TILE, ev.unit.y * TILE - 66, `${ev.unit.def.name} trở lại`, '#c9ffd9', 18, 1.2);
        break;
    }
  }

  private flame(ctx: Ctx, x: number, y: number, s: number): void {
    if (s <= 0) return;
    for (const [c, k] of [['#d9482a', 1], ['#ffb347', 0.62], ['#fff0a8', 0.3]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - 7 * s * k, y);
      ctx.quadraticCurveTo(x - 8 * s * k, y - 12 * s * k, x + Math.sin(this.clock * 12 + x) * 2, y - 24 * s * k);
      ctx.quadraticCurveTo(x + 8 * s * k, y - 11 * s * k, x + 7 * s * k, y);
      ctx.quadraticCurveTo(x, y + 5 * s * k, x - 7 * s * k, y);
      ctx.fill();
    }
  }

  // ---------- Khung hình ----------

  draw(dt: number, gameDt: number): void {
    const { ctx, battle: b } = this;
    if (!this.terrain) return;
    this.clock += gameDt;
    this.shake = Math.max(0, this.shake - dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const { width, height } = this.canvas;
    ctx.drawImage(this.terrain, 0, 0, width, height);
    if (this.old) {
      this.fade -= dt;
      if (this.fade <= 0) this.old = null;
      else {
        ctx.globalAlpha = this.fade / FADE;
        ctx.drawImage(this.old, 0, 0, width, height);
        ctx.globalAlpha = 1;
      }
    }
    const jolt = this.calm ? 0 : this.shake * 14;
    ctx.setTransform(this.scale, 0, 0, this.scale, Math.sin(this.shake * 60) * jolt * this.scale, 0);

    if (!this.calm) this.drawRipples();
    const def = this.placing ?? this.moving?.def;
    if (def) this.drawPlacing(def);
    if (this.selected) this.drawRange(this.selected.x, this.selected.y, this.selected.def.range, '#ffe48a');
    for (const u of b.units) if (u.def.aura) this.drawAura(u);

    const actors: { y: number; draw: () => void }[] = [
      ...b.units.map((u) => ({ y: u.y + 0.14, draw: () => this.drawUnit(u) })),
      ...b.enemies.map((e) => ({ y: e.y + 0.1, draw: () => this.drawEnemy(e) })),
    ];
    actors.sort((p, q) => p.y - q.y);
    for (const a of actors) a.draw();
    this.drawLinks();
    for (const s of b.shots) this.drawShot(s);

    // Mây che chỗ địch xuất hiện
    for (const [i, lane] of b.lanes.entries()) {
      const p = lane.at(0.9);
      cloud(ctx, p.x * TILE - p.dx * 24 + Math.sin(this.clock * 0.4 + i) * 6, p.y * TILE - p.dy * 24, 128, 0.92);
    }

    this.fx = this.fx.filter((f) => {
      f.t += dt;
      if (f.t >= f.dur) return false;
      ctx.save();
      f.draw(ctx, f.t / f.dur);
      ctx.restore();
      return true;
    });
  }

  /** Ánh nước lăn tăn trên sông. */
  private drawRipples(): void {
    const { ctx } = this;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e9fbff';
    ctx.lineWidth = 1.6;
    for (const [x, y, ph] of this.water) {
      const k = (this.clock * 0.35 + ph) % 1;
      const w = 5 + k * 9;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.5;
      ctx.beginPath();
      ctx.moveTo(x - w + k * 8, y);
      ctx.quadraticCurveTo(x + k * 8, y - 3.2, x + w + k * 8, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRange(x: number, y: number, r: number, color: string): void {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x * TILE, y * TILE, r * TILE, 0, 7);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([9, 6]);
    ctx.stroke();
    ctx.restore();
  }

  private drawPlacing(def: UnitDef): void {
    const { ctx, battle: b, hover } = this;
    ctx.save();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!b.tileFits(def, c, r)) continue;
      ctx.beginPath();
      ctx.roundRect(c * TILE + 5, r * TILE + 5, TILE - 10, TILE - 10, 7);
      ctx.fillStyle = def.role === 'melee' ? 'rgba(31,95,125,0.3)' : 'rgba(255,236,160,0.26)';
      ctx.fill();
      ctx.strokeStyle = def.role === 'melee' ? 'rgba(18,63,85,0.85)' : 'rgba(255,241,190,0.8)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
    if (!hover) return;
    const [c, r] = hover;
    const ok = b.tileFits(def, c, r);
    this.drawRange(c + 0.5, r + 0.5, def.range, ok ? '#ffe48a' : '#ff7a5c');
    ctx.save();
    ctx.globalAlpha = ok ? 0.9 : 0.4;
    ctx.translate((c + 0.5) * TILE, (r + 0.5) * TILE + 20);
    drawFigure(ctx, this.look(def), { t: this.clock });
    ctx.restore();
  }

  private drawAura(u: Unit): void {
    if (u.down > 0) return;
    const { ctx } = this;
    if (u.def.aura!.named) {
      if (u === this.selected) this.drawNamedAura(u, u.def.aura!.named.color);
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = u.def.aura!.atk ? '#ffe48a' : u.def.aura!.slow || u.def.aura!.haste ? '#f7a8c8' : u.def.aura!.guard ? '#a5f0c0' : '#9fc4ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 11]);
    ctx.lineDashOffset = -this.clock * 12;
    ctx.beginPath();
    ctx.arc(u.x * TILE, u.y * TILE, this.battle.auraRange(u.def) * TILE, 0, 7);
    ctx.stroke();
    ctx.restore();
  }

  /** Tầm phủ của hào quang đặc biệt, chỉ hiện khi đang chọn tướng đó cho đỡ rối: nền sáng dần ra rìa, hai vòng quay ngược nhau. */
  private drawNamedAura(u: Unit, color: string): void {
    const { ctx } = this;
    const r = this.battle.auraRange(u.def) * TILE;
    const t = this.calm ? 0 : this.clock;
    ctx.save();
    ctx.translate(u.x * TILE, u.y * TILE);
    const glow = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    glow.addColorStop(0, `${color}14`);
    glow.addColorStop(0.75, `${color}26`);
    glow.addColorStop(1, `${color}59`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.75 + Math.sin(t * 2.4) * 0.15;
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 12]);
    ctx.lineDashOffset = -t * 18;
    ctx.stroke();
    ctx.globalAlpha *= 0.7;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 10]);
    ctx.lineDashOffset = t * 14;
    ctx.beginPath();
    ctx.arc(0, 0, r - 8, 0, 7);
    ctx.stroke();
    ctx.restore();
  }

  /** Người đang được hào quang đặc biệt phủ hoặc có liên kết màu: vòng sáng dưới chân và tia lửa bay lên cùng màu. */
  private drawBlessing(colors: string[]): void {
    const { ctx } = this;
    colors.forEach((color, i) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 9 * this.scale;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 29 + i * 5, 12 + i * 2.4, 0, 0, 7);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      if (!this.calm) for (let n = 0; n < 5; n++) {
        const k = (this.clock * 0.6 + n / 5 + i * 0.1) % 1;
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.arc(Math.cos(n * 2.5 + i) * 27, 2 - k * 44, 2.6 - k * 1.2, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  private bar(x: number, y: number, w: number, frac: number, color: string, shield = 0): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(15,42,51,0.88)';
    ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, frac)), 4);
    if (shield > 0) {
      ctx.fillStyle = '#e4f4ff';
      ctx.fillRect(x - w / 2, y, w * Math.min(1, shield), 2);
    }
  }

  private drawUnit(u: Unit): void {
    const { ctx } = this;
    if (u === this.moving) ctx.globalAlpha = 0.45;
    this.drawUnitBody(u);
    ctx.globalAlpha = 1;
  }

  private drawUnitBody(u: Unit): void {
    const { ctx, battle: b } = this;
    const x = u.x * TILE;
    const y = u.y * TILE + 20;
    ctx.save();
    ctx.translate(x, y);
    this.drawBlessing([...new Set(b.blessings(u).map((a) => a.color))]);
    // Bệ đứng: danh tướng viền vàng, lính viền xám
    const oval = (dy: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(0, dy, rx, ry, 0, 0, 7);
    };
    oval(4.5, 26.5, 11);
    ctx.fillStyle = 'rgba(12,30,38,0.55)';
    ctx.fill();
    oval(3, 25, 10);
    ctx.fillStyle = u.def.soldier ? '#5c6a6a' : '#8c6a2c';
    ctx.fill();
    oval(0.6, 25, 10);
    ctx.fillStyle = u.def.soldier ? '#7d8b89' : '#1c5a78';
    ctx.fill();
    ctx.strokeStyle = u === this.selected ? '#fff6cf' : u.def.soldier ? '#d3dada' : '#f0cd6c';
    ctx.lineWidth = u === this.selected ? 4 : 2;
    ctx.stroke();
    oval(0.6, 20, 7.6);
    ctx.strokeStyle = u.def.soldier ? 'rgba(230,238,236,0.35)' : 'rgba(240,205,108,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (u.down > 0) {
      // Cắm cờ chờ tướng quay lại
      ctx.strokeStyle = '#1a1512';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -44);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(14, -48 + Math.sin(this.clock * 4) * 3, 26, -40);
      ctx.lineTo(22, -26);
      ctx.quadraticCurveTo(12, -31, 0, -26);
      ctx.closePath();
      ctx.fillStyle = this.look(u.def).robe;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      this.bar(x, y - 58, 40, 1 - u.down / 14, '#c9d0d0');
      return;
    }

    const since = b.time - u.lastAttack;
    drawFigure(ctx, this.look(u.def), { t: this.clock + u.uid, swing: since < 0.32 ? since / 0.32 : undefined, flip: u.facing < 0 });
    if (u.guardUntil > b.time) {
      ctx.strokeStyle = '#a5f0c0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 29, 12.5, 0, 0, 7);
      ctx.stroke();
    }
    if (u.invulnUntil > b.time) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, -26, 28, 36, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (u.stun > 0) this.stars(0, -62);
    ctx.restore();

    if (u.def.role === 'melee' || u.hp < u.maxHp) this.bar(x, y - 74, 44, u.hp / u.maxHp, u.hp / u.maxHp > 0.35 ? '#7fe0a0' : '#ff7a5c');
    // Chấm cấp bậc
    if (u.level > 5) {
      // Chế độ vô tận lên quá cấp 5: ghi số thay cho hàng chấm
      ctx.font = `800 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15,42,51,0.95)';
      ctx.strokeText(`Cấp ${u.level}`, x, y + 16);
      ctx.fillStyle = '#ffe48a';
      ctx.fillText(`Cấp ${u.level}`, x, y + 16);
    } else for (let i = 0; i < u.level; i++) {
      ctx.fillStyle = '#ffe48a';
      ctx.strokeStyle = '#1a1512';
      ctx.lineWidth = 1.2;
      ctx.save();
      ctx.translate(x + (i - (u.level - 1) / 2) * 9, y + 11);
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.rect(-2.8, -2.8, 5.6, 5.6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (u.def.skill && u.skillCd <= 0) {
      const p = 1 + Math.sin(this.clock * 6) * 0.12;
      ctx.save();
      ctx.translate(x + 26, y - 60);
      ctx.scale(p, p);
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, 7);
      ctx.fillStyle = '#c8402b';
      ctx.fill();
      ctx.strokeStyle = '#ffe48a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  private stars(x: number, y: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#ffe48a';
    ctx.strokeStyle = '#1a1512';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = this.clock * 5 + i * 2.1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 5, 3.4, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  /** Bọng khói độc. */
  private fume(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = '#9ccf5c';
    ctx.fill();
    ctx.strokeStyle = '#3f5f24';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7);
    ctx.fillStyle = '#e2f5b8';
    ctx.fill();
  }

  /** Dây xích nối những kẻ trúng Liên hoàn kế, vẽ ngang thân, trước người. */
  private drawLinks(): void {
    const { ctx, battle: b } = this;
    const linked = b.enemies.filter((e) => !e.dead && e.linkUntil > b.time).sort((p, q) => p.d - q.d);
    if (linked.length < 2) return;
    ctx.save();
    ctx.beginPath();
    linked.forEach((e, i) => (i ? ctx.lineTo(e.x * TILE, e.y * TILE - 6) : ctx.moveTo(e.x * TILE, e.y * TILE - 6)));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a1512';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#c9d0d0';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 4]);
    ctx.stroke();
    ctx.restore();
  }

  /** Vòng tiếng trống loang ra tới hết tầm; gốc toạ độ ở chân người đánh trống. */
  private drumbeat(e: Enemy): void {
    const { ctx } = this;
    const k = (this.clock * 1.1 + e.uid * 0.3) % 1;
    ctx.globalAlpha = 0.55 * (1 - k);
    ctx.strokeStyle = '#ffcf7a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -18, e.def.drum!.radius * TILE * (0.25 + 0.75 * k), 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Quầng đỏ dưới chân trùm đã đổi thế; gốc toạ độ ở chân. */
  private fury(): void {
    const { ctx } = this;
    const k = 0.5 + 0.5 * Math.sin(this.clock * 5);
    ctx.globalAlpha = 0.35 + 0.25 * k;
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath();
    ctx.ellipse(0, 1, 32 + 3 * k, 13 + 1.5 * k, 0, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawEnemy(e: Enemy): void {
    const { ctx, battle: b } = this;
    // Tản ra một chút khi nhiều tên cùng đánh một tướng.
    const spread = e.blocker ? ((e.uid * 37) % 7 - 3) * 3 : 0;
    const x = e.x * TILE + spread;
    const y = e.y * TILE + 18;
    ctx.save();
    ctx.translate(x, y);
    const since = b.time - e.lastAttack;
    if (e.def.drum) this.drumbeat(e);
    // Đang lách qua người chặn thì mờ đi
    if (e.passed && dist(e.x, e.y, e.passed.x, e.passed.y) < 0.8) ctx.globalAlpha = 0.5;
    if (e.turned) this.fury();
    // Ngã xuống rồi gượng dậy
    const fallen = b.turning(e) && !b.phase!.at ? Math.min(1, (e.turnUntil - b.time) / 0.4) : 0;
    ctx.save();
    ctx.rotate(-1.35 * fallen * e.facing);
    if (e.def.id === 'xungxa') drawRam(ctx, this.clock + e.uid * 0.37, e.facing < 0);
    else drawFigure(ctx, enemyLook(e.def, b.chapter.army), { t: this.clock + e.uid * 0.37, walking: e.moving, swing: since < 0.3 ? since / 0.3 : undefined, flip: e.facing < 0 });
    ctx.restore();
    const top = -62 * (e.def.look?.size ?? 0.9) - (e.def.kind === 'ky' || e.def.id === 'ky' || e.def.look?.mount ? 13 : 0);
    ctx.globalAlpha = 1;
    if (e.burnUntil > b.time) {
      this.flame(ctx, -8, -6, 0.7);
      this.flame(ctx, 8, -10, 0.6);
    }
    if (e.poisonUntil > b.time) for (let i = 0; i < 3; i++) {
      const k = (this.clock * 0.9 + i / 3 + e.uid * 0.17) % 1;
      this.fume(ctx, (i - 1) * 9, -14 - k * 26, 4.2 * (1 - k * 0.5));
    }
    if (e.stun > 0) this.stars(0, top);
    if (e.charm > 0) {
      ctx.fillStyle = '#f77fb0';
      ctx.strokeStyle = '#1a1512';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, top + 6);
      ctx.bezierCurveTo(-14, top - 5, -6, top - 14, 0, top - 6);
      ctx.bezierCurveTo(6, top - 14, 14, top - 5, 0, top + 6);
      ctx.fill();
      ctx.stroke();
    }
    if (e.weakUntil > b.time) {
      // Mũi tên chỉ xuống: đang chịu thêm sát thương
      ctx.fillStyle = '#c9b8f0';
      ctx.strokeStyle = '#1a1512';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(15, top + 2);
      ctx.lineTo(23, top + 2);
      ctx.lineTo(19, top + 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (e.slowUntil > b.time) {
      ctx.strokeStyle = '#bfe8ff';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 6, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (e.def.boss) {
      this.bar(x, y + top - 14, 76, e.hp / e.maxHp, e.turned ? '#ffab3d' : '#e8503a', e.shield / (e.maxHp * 0.2));
      // Vạch báo chỗ trùm sẽ đổi thế
      if (b.willTurn(e) && b.phase!.at) {
        ctx.fillStyle = '#ffe48a';
        ctx.fillRect(x - 38 + 76 * b.phase!.at - 1, y + top - 17, 2, 10);
      }
      ctx.font = `800 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15,42,51,0.9)';
      ctx.strokeText(e.def.name, x, y + top - 20);
      ctx.fillStyle = '#ffd2c4';
      ctx.fillText(e.def.name, x, y + top - 20);
    } else if (e.hp < e.maxHp) {
      this.bar(x, y + top - 4, 32, e.hp / e.maxHp, '#e8503a');
    }
  }

  private drawShot(s: Shot): void {
    const { ctx } = this;
    const k = s.t / s.dur;
    const lob = s.kind === 'fire' || s.kind === 'ice' || s.kind === 'poison' ? 60 : s.kind === 'petal' ? 14 : 20 * Math.min(1, dist(s.x, s.y, s.tx, s.ty) / 3);
    const at = (q: number): [number, number] => [(s.x + (s.tx - s.x) * q) * TILE, (s.y + (s.ty - 0.25 - s.y) * q) * TILE - Math.sin(q * Math.PI) * lob];
    const [x, y] = at(k);
    const [px, py] = at(Math.max(0, k - 0.05));
    ctx.save();
    ctx.translate(x, y);
    if (s.kind === 'fire') this.flame(ctx, 0, 8, 1);
    else if (s.kind === 'poison') this.fume(ctx, 0, 0, 9);
    else if (s.kind === 'ice') {
      ctx.rotate(this.clock * 7);
      ctx.fillStyle = '#d8f3ff';
      ctx.strokeStyle = '#2a6f86';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const r = i % 2 ? 4 : 10;
        ctx.lineTo(Math.cos((i * Math.PI) / 6) * r, Math.sin((i * Math.PI) / 6) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (s.kind === 'petal') {
      ctx.rotate(this.clock * 9);
      ctx.fillStyle = '#f7a8c8';
      ctx.strokeStyle = '#8a2f55';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(5, 0, 5, 3, 0, 0, 7);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const big = s.kind === 'bigArrow' ? 2.2 : 1;
      const spin = Math.atan2(y - py, x - px || 0.01);
      ctx.rotate(spin);
      ctx.scale(big, big);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1a1512';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.strokeStyle = s.kind === 'enemyArrow' ? '#ff9c80' : big > 1 ? '#ffe48a' : '#f4ecd2';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e4ecec';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(4, -3.6);
      ctx.lineTo(4, 3.6);
      ctx.closePath();
      ctx.fill();
      if (s.kind === 'fireArrow') {
        // Lửa ở đầu tên tạt ngược về sau
        ctx.rotate(-Math.PI / 2);
        this.flame(ctx, 0, 13, 0.55);
      }
    }
    ctx.restore();
  }
}
