import { expect, test } from 'vitest';
import { FACTIONS, FACTION_BY_ID } from '../src/data/factions';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { Battle, makeRng, type Enemy } from '../src/sim/battle';
import { debutIn, endlessWave } from '../src/sim/endless';

const NEW = ['trongtran', 'camtu', 'thichkhach', 'trongky'];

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

test('tiếng trống giục quân đứng gần, không giục người đánh trống và không cộng dồn', () => {
  const walked = (drums: number) => {
    const b = fresh();
    const drummers = Array.from({ length: drums }, () => tough(b, 'trongtran', 1));
    const e = tough(b, 'linh', 1);
    run(b, 1);
    return { foot: e.d - 1, drummer: drummers[0]?.d - 1 };
  };
  const plain = walked(0).foot;
  expect(walked(1).foot).toBeCloseTo(plain * 1.35, 1);
  expect(walked(3).foot).toBeCloseTo(walked(1).foot, 3);
  expect(walked(3).drummer).toBeCloseTo(ENEMY_BY_ID.trongtran.speed, 1);
});

test('ra xa tiếng trống thì trở lại như thường', () => {
  const b = fresh();
  const drum = tough(b, 'trongtran', 1), e = tough(b, 'linh', 1);
  run(b, 0.5);
  expect(e.drumUntil).toBeGreaterThan(b.time);
  drum.dead = true;
  run(b, 0.5);
  expect(e.drumUntil).toBeLessThan(b.time);
});

test('cảm tử quân nổ khi bị chặn, và nổ cả khi bị bắn hạ', () => {
  const b = fresh();
  const u = b.place('daobinh', 4, 4)!;
  const d = Array.from({ length: 200 }, (_, i) => i / 10).find((k) => { const p = b.lanes[0].at(k); return Math.hypot(p.x - u.x, p.y - u.y) < 0.4; })!;
  const e = tough(b, 'camtu', d);
  run(b, 0.3);
  expect(e.blocker).toBe(u);
  expect(e.dead).toBe(false);
  expect(u.hp).toBe(u.maxHp);
  run(b, 0.8);
  expect(e.dead).toBe(true);
  expect(u.hp).toBeLessThan(u.maxHp);

  const near = b.spawnEnemy('camtu', b.lanes[0], d), before = u.hp;
  b.hurtEnemy(near, 1e6);
  expect(u.hp).toBeLessThan(before);

  // Ngã ở xa thì không ai hề hấn, và chỉ nổ một lần
  const far = b.spawnEnemy('camtu', b.lanes[0], 0), hp = u.hp, gold = b.gold;
  b.hurtEnemy(far, 1e6);
  b.hurtEnemy(far, 1e6);
  expect(u.hp).toBe(hp);
  expect(b.gold).toBe(gold + ENEMY_BY_ID.camtu.reward);
});

test('thích khách lách qua người chặn thứ nhất, bị người thứ hai giữ lại', () => {
  const b = fresh();
  const tiles: [number, number][] = [];
  for (let k = 3; k < b.lanes[0].len - 1 && tiles.length < 2; k += 0.5) {
    const p = b.lanes[0].at(k), t: [number, number] = [Math.floor(p.x), Math.floor(p.y)];
    if (!tiles.length || Math.abs(tiles[0][0] - t[0]) + Math.abs(tiles[0][1] - t[1]) >= 2) tiles.push(t);
  }
  const [first, second] = tiles.map(([c, r]) => b.place('daobinh', c, r)!);
  for (const u of [first, second]) u.hp = u.maxHp = 1e6;
  const e = tough(b, 'thichkhach', 0);
  const foot = tough(b, 'linh', 0);
  const held = new Set<unknown>();
  for (let i = 0; i < 12 * 60; i++) { b.step(); if (e.blocker) held.add(e.blocker); }
  expect([...held]).toEqual([second]);
  expect(e.passed).toBe(first);
  expect(foot.blocker).toBe(first);
});

test('trọng kỵ chiếm hai chỗ chặn và bị khắc chế như kỵ binh', () => {
  const b = fresh();
  const u = b.place('thuongbinh', 4, 4)!;
  u.hp = u.maxHp = 1e6;
  const foes = [0, 1].map(() => tough(b, 'trongky', 6.5));
  let most = 0;
  for (let i = 0; i < 10 * 60; i++) { b.step(); most = Math.max(most, foes.filter((e) => e.blocker === u).length); }
  expect(most).toBe(1);

  const horse = tough(b, 'trongky', 1);
  b.strike(u, horse, 100);
  expect(horse.maxHp - horse.hp).toBeCloseTo(250 / 1.5);
});

test('mỗi phe gặp đủ bốn loại mới, mỗi trận ra mắt nhiều nhất hai loại, không có ở ba trận đầu', () => {
  for (const f of FACTIONS) {
    const debut = new Map<string, number>();
    f.chapters.forEach((c, i) => c.waves.flat().forEach((g) => { if (NEW.includes(g.type) && !debut.has(g.type)) debut.set(g.type, i); }));
    expect([...debut.keys()].sort()).toEqual([...NEW].sort());
    expect(Math.min(...debut.values())).toBeGreaterThanOrEqual(3);
    for (const at of debut.values()) expect([...debut.values()].filter((v) => v === at).length).toBeLessThanOrEqual(2);
    // Từ đó về sau trận nào cũng có quân mới
    for (const c of f.chapters.slice(3)) expect(c.waves.flat().some((g) => NEW.includes(g.type)), c.id).toBe(true);
  }
});

test('vô tận: loại mới ra đúng đợt ra mắt, mỗi đợt nhiều nhất hai trống', () => {
  for (const type of NEW) {
    const wave = Array.from({ length: 30 }, (_, i) => i + 1).find((w) => debutIn(w) === type)!;
    expect(wave % 5).not.toBe(0);
    expect(endlessWave(wave, 1, makeRng(2), [['lubu']]).some((g) => g.type === type)).toBe(true);
  }
  const rng = makeRng(4);
  for (let w = 7; w < 80; w++) for (const lanes of [1, 2, 3]) {
    const groups = endlessWave(w, lanes, rng, [['lubu']]);
    expect(groups.filter((g) => g.type === 'trongtran').reduce((n, g) => n + g.n, 0)).toBeLessThanOrEqual(2);
    for (const g of groups) expect(g.n).toBeGreaterThan(0);
  }
});
