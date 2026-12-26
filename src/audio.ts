import type { BattleEvent } from './sim/battle';

/** Âm thanh tổng hợp bằng WebAudio: trống, chiêng, dây đàn. Không cần tệp nhạc. */
let ac: AudioContext | null = null;
let out: GainNode | null = null;
let muted = false;
const last: Record<string, number> = {};

export function setMuted(m: boolean): void {
  muted = m;
}

export const audioContext = (): AudioContext | null => ac;
const openers: (() => void)[] = [];
/** Gọi lại khi thiết bị âm thanh vừa mở xong. */
export function onAudio(fn: () => void): void { openers.push(fn); }

/** Mở thiết bị âm thanh mất vài trăm mili giây, nên làm sẵn trước khi vào trận. */
export function warmAudio(): void {
  if (ac || muted || typeof AudioContext === 'undefined') return;
  ac = new AudioContext();
  out = ac.createGain();
  out.gain.value = 0.35;
  out.connect(ac.destination);
  // Chuyển sang trang khác thì im, quay lại thì nhạc chơi tiếp từ chỗ cũ.
  document.addEventListener('visibilitychange', () => void (document.hidden ? ac!.suspend() : ac!.resume()));
  openers.forEach((fn) => fn());
}

/** Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang. */
export function unlockAudio(): void {
  warmAudio();
  if (ac && ac.state !== 'running') void ac.resume();
}

function ready(id: string, gap: number): boolean {
  if (!ac || !out || muted || ac.state !== 'running') return false;
  if (ac.currentTime - (last[id] ?? -9) < gap) return false;
  last[id] = ac.currentTime;
  return true;
}

function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, at = 0): void {
  const t = ac!.currentTime + at;
  const o = ac!.createOscillator();
  const g = ac!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out!);
  o.start(t);
  o.stop(t + dur);
}

function noise(dur: number, vol: number, freq: number, at = 0): void {
  const t = ac!.currentTime + at;
  const n = Math.floor(ac!.sampleRate * dur);
  const buf = ac!.createBuffer(1, n, ac!.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac!.createBufferSource();
  s.buffer = buf;
  const f = ac!.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ac!.createGain();
  g.gain.value = vol;
  s.connect(f).connect(g).connect(out!);
  s.start(t);
}

const drum = (at = 0, vol = 0.9) => { tone('sine', 130, 45, 0.35, vol, at); noise(0.06, vol * 0.4, 300, at); };
const gong = () => { for (const [f, v] of [[196, 0.4], [294, 0.2], [417, 0.16], [588, 0.1]]) tone('sine', f, f * 0.985, 2.2, v); };
const pluck = (f: number, at = 0) => tone('triangle', f, f * 0.995, 0.5, 0.35, at);

export function playUi(kind: 'place' | 'upgrade' | 'deny' | 'sell'): void {
  if (!ready(kind, 0.05)) return;
  if (kind === 'place') drum(0, 0.7);
  else if (kind === 'upgrade') [523, 659, 784].forEach((f, i) => pluck(f, i * 0.07));
  else if (kind === 'sell') { pluck(440); pluck(330, 0.08); }
  else tone('square', 150, 110, 0.12, 0.12);
}

export function playEvent(ev: BattleEvent): void {
  switch (ev.k) {
    case 'swing': if (ready('swing', 0.09)) noise(0.1, 0.22, ev.wide ? 900 : 1700); break;
    case 'shoot': if (ready('shoot', 0.07)) noise(0.07, 0.16, ev.kind === 'fire' ? 500 : ev.kind === 'fireArrow' ? 1500 : 2600); break;
    case 'fire': if (ready('fire', 0.15)) noise(0.4, 0.5, 260); break;
    case 'frost': if (ready('frost', 0.15)) tone('triangle', 1800, 900, 0.22, 0.14); break;
    case 'income': if (ready('income', 0.2)) { pluck(880); pluck(1175, 0.06); } break;
    case 'move': if (ready('move', 0.05)) drum(0, 0.45); break;
    case 'bolt': if (ready('bolt', 0.12)) noise(0.18, 0.35, 3200); break;
    case 'die': if (ready('die', 0.06)) tone('triangle', 330, 160, 0.13, 0.15); break;
    case 'leak': if (ready('leak', 0.2)) { drum(0, 1); drum(0.14, 0.8); } break;
    case 'skill': if (ready('skill', 0.1)) [392, 523, 659, 784].forEach((f, i) => pluck(f, i * 0.045)); break;
    case 'bond': if (ready('bond', 0.4)) [523, 659, 784, 1046].forEach((f, i) => pluck(f, i * 0.09)); break;
    case 'wave': if (ready('wave', 0.4)) [0, 0.22, 0.44, 0.55, 0.66].forEach((t) => drum(t, 0.7)); break;
    case 'phase': if (ready('phase', 0.5)) { gong(); [0.35, 0.5, 0.65].forEach((t) => drum(t, 0.9)); } break;
    case 'boss': if (ready('boss', 0.5)) gong(); break;
    case 'end':
      if (!ready('end', 1)) break;
      if (ev.won) [392, 440, 523, 587, 784].forEach((f, i) => pluck(f, i * 0.13));
      else { gong(); drum(0.3); }
      break;
  }
}
