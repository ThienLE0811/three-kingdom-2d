import { expect, test } from 'vitest';
import { ACT_SIZE, FACTIONS, bondsOf, rosterOf } from '../src/data/factions';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { BONDS, UNITS, UNIT_BY_ID } from '../src/data/units';
import { Battle, COLS, ROWS } from '../src/sim/battle';
import { SKILLS } from '../src/sim/skills';

const CHAPTERS = FACTIONS.flatMap((f) => f.chapters);

test.each(CHAPTERS)('bản đồ và đợt quân hợp lệ: $name', (c) => {
  expect(c.tiles).toHaveLength(ROWS);
  for (const row of c.tiles) expect(row).toHaveLength(COLS);
  const b = new Battle(c);
  for (const key of b.road) {
    const [x, y] = key.split(',').map(Number);
    if (x >= 0 && y >= 0 && y < ROWS) expect(['.', '~'], key).toContain(c.tiles[y][x]);
  }
  for (const g of c.waves.flat()) {
    expect(ENEMY_BY_ID[g.type], g.type).toBeDefined();
    expect(c.lanes[g.lane]).toBeDefined();
  }
  expect(c.waves.at(-1)!.some((g) => ENEMY_BY_ID[g.type].boss)).toBe(true);
  for (const l of [...c.intro, ...c.outro]) if (l.who) expect(UNIT_BY_ID[l.who] ?? ENEMY_BY_ID[l.who], l.who).toBeDefined();
});

test('cờ trận trên bản đồ chiến dịch không nằm dưới bảng thông tin bên phải hay cụm nút góc trên bên trái', () => {
  for (const c of CHAPTERS) {
    const [x, y] = c.mapPos;
    expect(x, c.id).toBeLessThanOrEqual(0.68);
    if (x < 0.3) expect(y, c.id).toBeGreaterThanOrEqual(0.4);
  }
});

test('mã chương không trùng nhau giữa các phe', () => {
  expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  for (const f of FACTIONS) {
    expect(f.chapters.length).toBe(f.acts.length * ACT_SIZE);
    expect(new Set(f.chapters.map((c) => c.place)).size).toBe(f.chapters.length);
  }
});

test.each(FACTIONS)('phe $name: đội hình, liên kết và chủ tướng vô tận hợp lệ', (f) => {
  const roster = rosterOf(f);
  expect(new Set(roster).size).toBe(roster.length);
  for (const id of roster) {
    expect(UNIT_BY_ID[id], id).toBeDefined();
    if (!UNIT_BY_ID[id].soldier) expect(SKILLS[id], id).toBeTypeOf('function');
  }
  for (const role of ['melee', 'ranged', 'mage', 'support']) expect(roster.some((id) => UNIT_BY_ID[id].role === role)).toBe(true);
  expect(roster).toContain(f.lord);
  expect(bondsOf(f).length).toBeGreaterThanOrEqual(4);
  for (const id of f.endlessBosses.flat()) expect(ENEMY_BY_ID[id]?.boss, id).toBe(true);
});

test('lời tả liên kết ghi đúng con số, mỗi phe có ba hoặc bốn liên kết đặc biệt', () => {
  for (const b of BONDS) for (const n of [b.atk, b.speed, b.haste, b.guard]) if (n) expect(b.desc, b.id).toContain(`${Math.round(n * 100)}%`);
  for (const f of FACTIONS) expect([3, 4], f.id).toContain(bondsOf(f).filter((b) => b.special).length);
  for (const f of FACTIONS) expect(bondsOf(f).slice(0, 3).every((b) => b.special), f.id).toBe(true);
});

test('không có tướng hay liên kết nào bị bỏ quên', () => {
  const used = new Set(FACTIONS.flatMap(rosterOf));
  expect(UNITS.filter((u) => !used.has(u.id)).map((u) => u.id)).toEqual([]);
  const bonds = new Set(FACTIONS.flatMap(bondsOf));
  expect(BONDS.filter((b) => !bonds.has(b)).map((b) => b.id)).toEqual([]);
});
