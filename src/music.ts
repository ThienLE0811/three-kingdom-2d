import { audioContext, onAudio } from './audio';
import { BAR, TUNES, barsOf, notesOf, type Mood, type Note } from './data/tunes';

/** Nhạc nền phát từng nốt bằng WebAudio, không cần tệp nhạc. Bản nhạc nằm ở data/tunes.ts. */
const VOLUME = 0.3;
/** Xếp sẵn nốt cho bấy nhiêu giây tới, để lúc máy bận vẽ thì nhạc không khựng. */
const AHEAD = 1.2;
const FADE = 1.2;

interface Track { mood: Mood; gain: GainNode; notes: Note[]; next: number; unit: number; start: number; length: number }

let on = false;
let want: Mood | null = null;
let track: Track | null = null;
let timer = 0;
let bus: GainNode | null = null;

export function setMusicOn(v: boolean): void {
  on = v;
  refresh();
}

/** Đổi khúc nhạc; null là im lặng. Gọi lại với khúc đang phát thì không có gì xảy ra. */
export function playMusic(mood: Mood | null): void {
  if (want === mood) return;
  want = mood;
  refresh();
}

onAudio(refresh);

function refresh(): void {
  const mood = on ? want : null;
  if (mood === (track?.mood ?? null)) return;
  const ac = audioContext();
  if (!ac) return; // Khi thiết bị âm thanh mở ra thì onAudio gọi lại.
  if (track) {
    const { gain } = track;
    gain.gain.cancelScheduledValues(ac.currentTime);
    gain.gain.setTargetAtTime(0, ac.currentTime, FADE / 4);
    setTimeout(() => gain.disconnect(), (FADE + 0.5) * 1000);
    track = null;
  }
  clearInterval(timer);
  if (!mood) return;
  bus ??= hall(ac, ac.destination);
  const gain = ac.createGain();
  gain.connect(bus);
  const tune = TUNES[mood];
  track = { mood, gain, notes: notesOf(tune), next: 0, unit: 30 / tune.bpm, start: ac.currentTime + 0.25, length: barsOf(tune) * BAR };
  timer = window.setInterval(() => fillAhead(ac), 250);
  fillAhead(ac);
}

function fillAhead(ac: AudioContext): void {
  if (!track) return;
  const t = track;
  // Trang bị treo lâu hơn phần đã xếp: dời cả khúc đi, đừng dồn các nốt lỡ vào một lúc.
  const late = ac.currentTime - (t.start + t.notes[t.next].at * t.unit);
  if (late > 0) t.start += late + 0.05;
  for (;;) {
    const n = t.notes[t.next];
    const when = t.start + n.at * t.unit;
    if (when > ac.currentTime + AHEAD) return;
    playNote(ac, t.gain, n, when, n.dur * t.unit);
    if (++t.next === t.notes.length) {
      t.next = 0;
      t.start += t.length * t.unit;
    }
  }
}

/** Đường tiếng chung: phần chính cộng một ít vang như trong sảnh gỗ. */
export function hall(ac: BaseAudioContext, to: AudioNode): GainNode {
  const input = ac.createGain();
  input.gain.value = VOLUME;
  input.connect(to);
  const len = Math.floor(ac.sampleRate * 1.6);
  const echo = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  const room = ac.createConvolver();
  room.buffer = echo;
  const wet = ac.createGain();
  wet.gain.value = 0.22;
  input.connect(room).connect(wet).connect(to);
  return input;
}

// ---------- Nhạc cụ ----------
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function playNote(ac: BaseAudioContext, to: AudioNode, n: Note, t: number, dur: number): void {
  switch (n.voice) {
    case 'zither': case 'pipa': case 'bass': return pluck(ac, to, n.voice, n.midi, t, dur, n.vol);
    case 'xiao': return xiao(ac, to, hz(n.midi), t, dur, n.vol);
    case 'erhu': return erhu(ac, to, hz(n.midi), t, dur, n.vol);
    case 'drum': return drum(ac, to, t, n.vol);
    case 'rim': return hiss(ac, to, t, 0.07, 1900, n.vol * 5);
    case 'gong': return gong(ac, to, t, n.vol);
  }
}

const STRINGS: Record<'zither' | 'pipa' | 'bass', { sec: number; soft: number; keep: number }> = {
  zither: { sec: 2.6, soft: 0.55, keep: 0.997 },
  pipa: { sec: 0.7, soft: 0.2, keep: 0.985 },
  bass: { sec: 1.4, soft: 0.8, keep: 0.994 },
};
const strings = new Map<string, { buffer: AudioBuffer; rate: number }>();

/** Dây gảy theo thuật toán Karplus-Strong: một nhúm nhiễu chạy vòng và mềm dần. */
function string(ac: BaseAudioContext, voice: keyof typeof STRINGS, midi: number): { buffer: AudioBuffer; rate: number } {
  const id = `${voice}${midi}@${ac.sampleRate}`;
  const old = strings.get(id);
  if (old) return old;
  const { sec, soft, keep } = STRINGS[voice];
  const period = Math.round(ac.sampleRate / hz(midi));
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate);
  const d = buffer.getChannelData(0);
  let low = 0, mean = 0;
  for (let i = 0; i < period; i++) {
    low += (Math.random() * 2 - 1 - low) * (1 - soft);
    d[i] = low;
    mean += low / period;
  }
  let peak = 0;
  for (let i = 0; i < period; i++) { d[i] -= mean; peak = Math.max(peak, Math.abs(d[i])); }
  for (let i = 0; i < period; i++) d[i] /= peak;
  for (let i = period; i < d.length; i++) d[i] = keep * 0.5 * (d[i - period] + d[Math.max(0, i - period - 1)]);
  for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / (ac.sampleRate * 0.15));
  // Vòng dài nguyên số mẫu nên hơi lệch cao độ, bù lại bằng tốc độ phát.
  const made = { buffer, rate: (hz(midi) * (period + 0.5)) / ac.sampleRate };
  strings.set(id, made);
  return made;
}

function pluck(ac: BaseAudioContext, to: AudioNode, voice: keyof typeof STRINGS, midi: number, t: number, dur: number, vol: number): void {
  const { buffer, rate } = string(ac, voice, midi);
  const s = ac.createBufferSource();
  s.buffer = buffer;
  s.playbackRate.setValueAtTime(rate, t);
  if (voice === 'zither' && dur > 0.8) {
    // Nốt ngân thì nhấn dây: vuốt từ dưới lên.
    s.playbackRate.setValueAtTime(rate * 0.944, t);
    s.playbackRate.linearRampToValueAtTime(rate, t + 0.12);
  }
  const g = ac.createGain();
  g.gain.value = vol;
  s.connect(g).connect(to);
  s.start(t);
}

/** Hơi thổi hoặc cung kéo: vào êm, giữ, buông êm. */
function swell(ac: BaseAudioContext, to: AudioNode, t: number, dur: number, vol: number, attack: number): GainNode {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, Math.max(t + attack, t + dur * 0.8));
  g.gain.linearRampToValueAtTime(0, Math.max(t + attack, t + dur * 0.8) + dur * 0.2 + 0.08);
  g.connect(to);
  return g;
}

function sing(ac: BaseAudioContext, type: OscillatorType, f: number, t: number, end: number, vibrato: number): OscillatorNode {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f * 0.97, t);
  o.frequency.linearRampToValueAtTime(f, t + 0.07);
  const shake = ac.createOscillator();
  shake.frequency.value = 5.4;
  const depth = ac.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(f * vibrato, t + 0.5);
  shake.connect(depth).connect(o.frequency);
  for (const x of [o, shake]) { x.start(t); x.stop(end); }
  return o;
}

function xiao(ac: BaseAudioContext, to: AudioNode, f: number, t: number, dur: number, vol: number): void {
  const end = t + dur + 0.15;
  const g = swell(ac, to, t, dur, vol * 0.42, 0.09);
  sing(ac, 'sine', f, t, end, 0.007).connect(g);
  const over = ac.createGain();
  over.gain.value = 0.16;
  sing(ac, 'triangle', f * 2, t, end, 0.007).connect(over).connect(g);
  hiss(ac, g, t, Math.min(dur, 0.35), f * 2.5, 0.25);
}

function erhu(ac: BaseAudioContext, to: AudioNode, f: number, t: number, dur: number, vol: number): void {
  const g = swell(ac, to, t, dur, vol * 0.4, 0.06);
  const body = ac.createBiquadFilter();
  body.type = 'lowpass';
  body.frequency.value = Math.min(3200, f * 4);
  body.Q.value = 1.5;
  body.connect(g);
  sing(ac, 'sawtooth', f, t, t + dur + 0.15, 0.009).connect(body);
}

function drum(ac: BaseAudioContext, to: AudioNode, t: number, vol: number): void {
  for (const [from, low, sec, v] of [[125, 54, 0.6, 1], [230, 110, 0.18, 0.35]]) {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(low, t + 0.09);
    fadeOut(ac, o, to, t, sec, vol * v);
  }
  hiss(ac, to, t, 0.05, 420, vol * 0.5);
}

function gong(ac: BaseAudioContext, to: AudioNode, t: number, vol: number): void {
  for (const [f, v, sec] of [[98, 0.5, 5], [147, 0.3, 4], [211, 0.26, 3.4], [317, 0.16, 2.6], [463, 0.1, 1.8]]) {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(f * 1.02, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.5);
    fadeOut(ac, o, to, t, sec, vol * v);
  }
  hiss(ac, to, t, 0.9, 2600, vol * 0.18);
}

function fadeOut(ac: BaseAudioContext, o: OscillatorNode, to: AudioNode, t: number, sec: number, vol: number): void {
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + sec);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + sec);
}

let noise: AudioBuffer | null = null;
function hiss(ac: BaseAudioContext, to: AudioNode, t: number, sec: number, freq: number, vol: number): void {
  if (noise?.sampleRate !== ac.sampleRate) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource();
  s.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + sec);
  s.connect(f).connect(g).connect(to);
  s.start(t, 0, sec);
}
