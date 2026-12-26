/**
 * Nhạc nền, soạn riêng cho game theo thang ngũ cung điệu Vũ (Rê Fa Sol La Đô).
 *
 * Mỗi phần tử của `bars` là một ô nhịp dài 8 đơn vị (móc đơn), rỗng là nghỉ cả ô.
 * Nốt viết `D4/2`: cao độ rồi độ dài, bỏ độ dài là 1. `-` là lặng. Trống: `x` nhẹ, `X` mạnh.
 */
export type Mood = 'calm' | 'battle' | 'boss';
export type Voice = 'zither' | 'pipa' | 'bass' | 'xiao' | 'erhu' | 'drum' | 'rim' | 'gong';

export interface Part { voice: Voice; vol: number; bars: string[] }
export interface Tune { bpm: number; parts: Part[] }
/** `at` và `dur` tính bằng móc đơn kể từ đầu khúc. Trống chiêng thì `midi` là 0. */
export interface Note { voice: Voice; at: number; dur: number; midi: number; vol: number }

export const BAR = 8;
const times = (n: number, ...bars: string[]) => Array.from({ length: n }, () => bars).flat();

// ---------- Bản đồ, kể chuyện, bày trận: đàn tranh và tiêu, thong thả ----------
const ARP = {
  D: 'D3 A3 D4 F4 A4 F4 D4 A3',
  F: 'F3 C4 F4 A4 C5 A4 F4 C4',
  G: 'G3 D4 G4 A4 D5 A4 G4 D4',
  C: 'C3 G3 C4 D4 G4 D4 C4 G3',
};
const CALM: Tune = {
  bpm: 66,
  parts: [
    { voice: 'zither', vol: 0.5, bars: [
      ARP.D, ARP.D,
      ARP.D, ARP.C, ARP.F, ARP.D, ARP.G, ARP.D, ARP.G, ARP.D,
      'D3/4 A3/4', 'G3/4 D3/4', 'F3/4 C3/4', ARP.D,
      ARP.F, ARP.G, ARP.C, 'D3 A3 D4 F4 A4 D5/3',
    ] },
    // Đàn tranh hát ở đoạn giữa, khi tiêu nghỉ.
    { voice: 'zither', vol: 0.85, bars: [
      '', '-/4 A4 C5 D5/2',
      ...times(8, ''),
      'D5 F5 G5/2 A5/4', 'G5 F5 D5/2 C5/2 A4/2', 'C5/2 D5/2 F5/3 D5', 'D5/4 -/4',
      ...times(4, ''),
    ] },
    { voice: 'xiao', vol: 0.6, bars: [
      '', '',
      'A4/3 C5 D5/4', 'C5/2 A4/2 G4/4', 'F4/2 G4/2 A4/3 C5', 'A4/6 -/2',
      'D5/3 F5 G5/2 F5/2', 'D5/2 C5/2 A4/4', 'G4/2 A4/2 F4/2 G4/2', 'D4/6 -/2',
      '', '', '', '',
      'F5/3 G5 A5/4', 'G5/2 F5/2 D5/4', 'C5/2 D5/2 A4/2 C5/2', 'D5/6 -/2',
    ] },
    { voice: 'gong', vol: 0.14, bars: ['x/8', ...times(9, ''), 'x/8', ...times(7, '')] },
  ],
};

// ---------- Giao chiến: trống trận và tỳ bà ----------
const run = (a: string, b: string, c: string) => [a, a, c, a, b, a, c, a, a, a, c, a, b, c, b, a].map((n) => `${n}/.5`).join(' ');
const RUN = { D: run('D4', 'F4', 'A4'), C: run('C4', 'D4', 'G4'), F: run('F4', 'G4', 'C5'), G: run('G3', 'D4', 'G4') };
const LOW = { D: 'D2/3 D2 D3/2 A2/2', C: 'C2/3 C2 C3/2 G2/2', F: 'F2/3 F2 F3/2 C3/2', G: 'G2/3 G2 G3/2 D3/2' };
const MARCH = 'X - x x X - x -';
const MARCH_END = 'X - x x X x/.5 x/.5 X X';
const CHORDS = ['D', 'C', 'G', 'D', 'D', 'G', 'F', 'D', 'D', 'F', 'C', 'G', 'F', 'C', 'G', 'D'] as const;
const HERO = [
  'D4/3 F4 G4/2 A4/2', 'C5/3 A4 G4/2 F4/2', 'G4/3 A4 C5/2 D5/2', 'A4/7 -',
  'D5/3 C5 A4/2 C5/2', 'G4/3 A4 F4/2 D4/2', 'F4/2 G4/2 A4/2 C5/2', 'D5/7 -',
  'F5/3 D5 C5/2 D5/2', 'A4/4 C5/2 A4/2', 'G4/2 A4/2 C5/3 A4', 'G4/6 -/2',
  'F5/2 G5/2 F5/2 D5/2', 'C5/2 D5/2 A4/4', 'G4/2 F4/2 G4/2 C5/2', 'D5/7 -',
];
const BATTLE: Tune = {
  bpm: 112,
  parts: [
    { voice: 'drum', vol: 0.5, bars: [...times(6, MARCH, MARCH, MARCH, MARCH_END)] },
    { voice: 'rim', vol: 0.3, bars: [...times(4, ''), ...times(16, '- - x - - - x x'), ...times(4, '')] },
    { voice: 'pipa', vol: 0.5, bars: [...times(2, RUN.D, RUN.C), ...CHORDS.map((c) => RUN[c]), RUN.D, RUN.G, RUN.C, RUN.D] },
    { voice: 'bass', vol: 0.36, bars: ['', '', LOW.D, LOW.C, ...CHORDS.map((c) => LOW[c]), LOW.D, LOW.G, LOW.C, LOW.D] },
    { voice: 'erhu', vol: 0.95, bars: [...times(4, ''), ...HERO, ...times(4, '')] },
    { voice: 'xiao', vol: 0.4, bars: [...times(12, ''), ...HERO.slice(8), ...times(4, '')] },
    { voice: 'gong', vol: 0.3, bars: ['X/8', ...times(11, ''), 'x/8', ...times(7, ''), 'X/8', '', '', ''] },
  ],
};

// ---------- Chủ tướng địch: trống dồn, chiêng, nhị gắt ----------
const RUSH = 'X x/.5 x/.5 X x X x/.5 x/.5 X x';
const RUSH_END = 'X X x/.5 x/.5 x/.5 x/.5 X X X x';
const FURY = ['D', 'D', 'C', 'G', 'F', 'D', 'F', 'D', 'G', 'G', 'F', 'C', 'F', 'D', 'C', 'D'] as const;
const BOSS: Tune = {
  bpm: 138,
  parts: [
    { voice: 'drum', vol: 0.55, bars: times(4, RUSH, RUSH, RUSH, RUSH_END) },
    { voice: 'rim', vol: 0.34, bars: times(16, '- x - x - x - x') },
    { voice: 'pipa', vol: 0.5, bars: FURY.map((c) => RUN[c]) },
    { voice: 'bass', vol: 0.4, bars: FURY.map((c) => LOW[c]) },
    { voice: 'erhu', vol: 1, bars: [
      'D5/2 D5 C5 A4/2 C5/2', 'D5/2 F5/2 D5/4', 'C5/2 C5 A4 G4/2 A4/2', 'C5/2 A4/2 G4/4',
      'A4/2 A4 G4 F4/2 G4/2', 'A4/2 C5/2 D5/4', 'F5 D5 C5 A4 C5 A4 G4 F4', 'D4/2 F4 G4 D4/4',
      'G5/3 F5 D5/2 F5/2', 'G5/2 A5/2 G5/4', 'F5/3 D5 C5/2 D5/2', 'F5/2 D5/2 C5/4',
      'A4/2 A4 C5 F5/2 C5/2', 'D5/2 F5/2 A5/4', 'G5 F5 D5 C5 D5 C5 A4 G4', 'D5/7 -',
    ] },
    { voice: 'gong', vol: 0.36, bars: times(2, 'X/8', '', '', '', 'x/8', '', '', '') },
  ],
};

export const TUNES: Record<Mood, Tune> = { calm: CALM, battle: BATTLE, boss: BOSS };

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = (name: string) => 12 * (Number(name[1]) + 1) + STEPS[name[0]];

/** Số ô nhịp của khúc nhạc, hết thì quay lại từ đầu. */
export const barsOf = (t: Tune) => t.parts[0].bars.length;

/** Đổi bản nhạc viết bằng chữ thành danh sách nốt theo thứ tự thời gian. */
export function notesOf(t: Tune): Note[] {
  const notes: Note[] = [];
  for (const { voice, vol, bars } of t.parts) {
    bars.forEach((bar, i) => {
      let at = i * BAR;
      for (const token of bar.split(' ').filter(Boolean)) {
        const [name, len = '1'] = token.split('/');
        const dur = Number(len);
        const hit = name.toLowerCase() === 'x';
        if (name !== '-') notes.push({ voice, at, dur, midi: hit ? 0 : midiOf(name), vol: name === 'x' ? vol * 0.6 : vol });
        at += dur;
      }
    });
  }
  return notes.sort((a, b) => a.at - b.at);
}
