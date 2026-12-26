import { expect, test } from 'vitest';
import { BAR, TUNES, barsOf, notesOf, type Mood } from '../src/data/tunes';

const PENTATONIC = [2, 5, 7, 9, 0]; // Rê Fa Sol La Đô

test.each(Object.keys(TUNES) as Mood[])('khúc %s: ô nhịp đủ phách, các bè dài bằng nhau, đúng ngũ cung', (mood) => {
  const tune = TUNES[mood];
  for (const p of tune.parts) {
    expect(p.bars.length, p.voice).toBe(barsOf(tune));
    p.bars.forEach((bar, i) => {
      if (!bar) return;
      const len = bar.split(' ').reduce((s, token) => s + Number(token.split('/')[1] ?? 1), 0);
      expect(len, `${p.voice} ô ${i + 1}: ${bar}`).toBe(BAR);
    });
  }
  const notes = notesOf(tune);
  expect(notes[0].at).toBe(0);
  for (const n of notes) {
    expect(Number.isFinite(n.midi)).toBe(true);
    if (n.midi) expect(PENTATONIC, `${n.voice} ở ${n.at}`).toContain(n.midi % 12);
  }
});
