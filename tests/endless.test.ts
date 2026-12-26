import { expect, test } from 'vitest';
import { FACTIONS, FACTION_BY_ID } from '../src/data/factions';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { Battle, MAX_CITY, makeRng } from '../src/sim/battle';
import { BOSS_EVERY, MAX_OVERLAP, endlessWave } from '../src/sim/endless';
import { playChapter, rosterFor } from './bot';

const CHAPTERS = FACTION_BY_ID.thuc.chapters;
const fresh = () => new Battle(CHAPTERS[2], makeRng(3), true);
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };

test('đợt sinh ra luôn hợp lệ, cứ năm đợt có chủ tướng', () => {
  const rng = makeRng(9);
  for (let w = 1; w <= 120; w++) for (const lanes of [1, 2]) for (const f of FACTIONS) {
    const groups = endlessWave(w, lanes, rng, f.endlessBosses);
    const total = groups.reduce((n, g) => n + g.n, 0);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(60);
    for (const g of groups) {
      expect(ENEMY_BY_ID[g.type]).toBeDefined();
      expect(g.lane).toBeLessThan(lanes);
      expect(g.gap).toBeGreaterThan(0);
    }
    expect(groups.some((g) => ENEMY_BY_ID[g.type].boss)).toBe(w % BOSS_EVERY === 0);
  }
});

test('chủ tướng vô tận mạnh dần theo bậc, mỗi ván mỗi khác, cùng đợt thì không trùng', () => {
  const bossesAt = (w: number, seed: number, f: (typeof FACTIONS)[number]) =>
    endlessWave(w, 1, makeRng(seed), f.endlessBosses).map((g) => g.type).filter((id) => ENEMY_BY_ID[id].boss);
  for (const f of FACTIONS) {
    expect(f.endlessBosses).toHaveLength(6);
    expect(new Set(f.endlessBosses.flat()).size).toBe(f.endlessBosses.flat().length);
    const hp = f.endlessBosses.map((t) => t.reduce((n, id) => n + ENEMY_BY_ID[id].hp, 0) / t.length);
    expect([...hp].sort((a, b) => a - b), f.id).toEqual(hp);
    f.endlessBosses.forEach((tier, k) => expect(tier).toContain(bossesAt((k + 1) * BOSS_EVERY, 5, f)[0]));
    expect(new Set(Array.from({ length: 40 }, (_, s) => bossesAt(30, s, f)[0])).size).toBeGreaterThan(2);
    for (let w = 35; w <= 100; w += BOSS_EVERY) expect(new Set(bossesAt(w, w, f)).size).toBe(bossesAt(w, w, f).length);
  }
});

test('quân báo trước đúng là quân sẽ ra', () => {
  const b = fresh();
  const next = b.upcoming;
  b.callWave();
  run(b, 0.1);
  expect(next.map((g) => g.type)).toContain(b.enemies[0].def.id);
  expect(b.upcoming).not.toBe(next);
});

test('gọi dồn đợt bị giới hạn và không làm tăng kỷ lục', () => {
  const b = fresh();
  for (let i = 0; i < 50; i++) b.callWave();
  expect(b.wave).toBe(MAX_OVERLAP);
  expect(b.cleared).toBe(0);
});

test('qua đợt có chủ tướng thì thành được sửa, không quá mức tối đa', () => {
  const b = fresh();
  b.cityHp = MAX_CITY - 1;
  for (let i = 0; i < BOSS_EVERY + 1; i++) {
    b.callWave();
    b['spawns'] = [];
    b.enemies = [];
  }
  expect(b.cleared).toBe(BOSS_EVERY + 1);
  expect(b.cityHp).toBe(MAX_CITY);
});

test('chiến dịch không bị ảnh hưởng: tướng vẫn tối đa cấp 5', () => {
  const quan = new Battle(CHAPTERS[0]).place('quanvu', 4, 4)!;
  expect(new Battle(CHAPTERS[0]).maxLevel(quan.def)).toBe(5);
  expect(fresh().maxLevel(quan.def)).toBe(10);
});

test.each(FACTIONS)('phe $name: bot trụ được lâu nhưng cuối cùng vẫn thua', (faction) => {
  const b = playChapter(0, 1, { endless: true, faction, roster: rosterFor(faction.chapters.length, faction) });
  expect(b.state).toBe('lost');
  expect(b.cleared).toBeGreaterThan(12);
  expect(b.cleared).toBeLessThan(80);
  console.log(faction.name, 'vô tận:', b.cleared);
}, 30_000);
