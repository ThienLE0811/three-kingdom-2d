import { expect, test } from 'vitest';
import { FACTIONS, FACTION_BY_ID, lookIn, rosterOf } from '../src/data/factions';
import { UNIT_BY_ID } from '../src/data/units';
import { Battle, makeRng, type Enemy } from '../src/sim/battle';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
  b.gold = 5000;
  return b;
}
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };
const tough = (b: Battle, type: string, d: number): Enemy => {
  const e = b.spawnEnemy(type, b.lanes[0], d);
  e.hp = e.maxHp = 1e6;
  return e;
};
const lost = (e: Enemy) => e.maxHp - e.hp;

test('mỗi phe có hai lính cũ, Thương binh và một loại tinh nhuệ riêng', () => {
  const elite = { nguy: 'hobaoky', thuc: 'liennobinh', ngo: 'hoatienbinh', quan: 'phihung', hau: 'liennobinh' };
  for (const f of FACTIONS) {
    expect(rosterOf(f).filter((id) => UNIT_BY_ID[id].soldier)).toEqual(['daobinh', 'cungthu', 'thuongbinh', elite[f.id]]);
    expect(lookIn(f, elite[f.id]).robe).toBe(f.color);
    // Thương binh có trong hồi 1, tinh nhuệ trong hồi 2. Quần Hùng có Phi Hùng quân ngay từ thời Đổng Trác.
    expect(f.chapters.findIndex((c) => c.unlocks.includes('thuongbinh'))).toBeLessThan(5);
    const at = f.chapters.findIndex((c) => c.unlocks.includes(elite[f.id]));
    const early = f.id === 'quan';
    expect(at).toBeGreaterThanOrEqual(early ? 0 : 5);
    expect(at).toBeLessThan(early ? 5 : 10);
  }
});

test('Thương binh đánh kỵ binh đau gấp 2,5 lần', () => {
  const b = fresh();
  const u = b.place('thuongbinh', 4, 4)!;
  const foot = tough(b, 'linh', 1), horse = tough(b, 'ky', 1);
  b.strike(u, foot, 100);
  b.strike(u, horse, 100);
  expect(lost(foot)).toBeCloseTo(100);
  expect(lost(horse)).toBeCloseTo(250 / 1.1);
});

test('Hổ Báo Kỵ chặn ba tên và có lúc làm choáng', () => {
  const b = fresh();
  const u = b.place('hobaoky', 4, 4)!;
  const foes = [0, 1, 2, 3].map(() => tough(b, 'linh', 6.5));
  let stunned = false;
  for (let i = 0; i < 20 * 60; i++) { b.step(); stunned ||= foes.some((e) => e.stun > 0); }
  expect(foes.filter((e) => e.blocker === u)).toHaveLength(3);
  expect(stunned).toBe(true);
});

test('tên của Liên nỏ binh xuyên giáp', () => {
  const b = fresh();
  const u = b.place('liennobinh', 5, 5)!;
  const shield = tough(b, 'thuan', 1);
  b.strike(u, shield, 100);
  expect(lost(shield)).toBeCloseTo(100);
});

test('Hỏa tiễn binh bắn tên lửa vào ba tên và đốt cháy cả ba', () => {
  const b = fresh();
  const u = b.place('hoatienbinh', 5, 5)!;
  const foes = [0, 1, 2, 3].map(() => tough(b, 'linh', b.lanes[0].len * 0.35));
  for (const e of foes) e.stun = 99;
  // Đặt địch vào giữa tầm bắn
  for (const e of foes) { e.x = u.x + 1; e.y = u.y; }
  b['attack'](u);
  expect(b.shots.map((s) => s.kind)).toEqual(['fireArrow', 'fireArrow', 'fireArrow']);
  for (const s of b.shots) s.land(s);
  expect(foes.filter((e) => e.burnUntil > b.time)).toHaveLength(3);
});

test('lính tinh nhuệ chỉ đặt được hai đội', () => {
  const b = fresh();
  expect(b.place('hobaoky', 5, 6)).not.toBeNull();
  expect(b.place('hobaoky', 6, 6)).not.toBeNull();
  expect(b.whyNot(UNIT_BY_ID.hobaoky, 7, 6)).toBe('Chỉ được 2 đội Hổ Báo Kỵ.');
});
