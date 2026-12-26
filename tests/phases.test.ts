import { describe, expect, it, test } from 'vitest';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { ACT_SIZE, FACTIONS } from '../src/data/factions';
import { harden } from '../src/data/hard';
import { PHASES } from '../src/data/phases';
import { Battle, makeRng, type Enemy } from '../src/sim/battle';

const CHAPTERS = FACTIONS.flatMap((f) => f.chapters);
const at = (id: string) => CHAPTERS.find((c) => c.id === id)!;
/** Trận ở bản đồ `id` với trùm vừa ra đường. */
function face(id: string, endless = false): { b: Battle; e: Enemy } {
  const b = new Battle(at(id), makeRng(1), endless);
  return { b, e: b.spawnEnemy(PHASES[id].boss, b.lanes[0], 2) };
}
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };
const half = (b: Battle, e: Enemy) => b.hurtEnemy(e, e.maxHp * 0.6, { magic: true });
const shouts = (b: Battle) => b.events.flatMap((ev) => (ev.k === 'shout' ? [ev.text] : []));

describe('dữ liệu', () => {
  it('trận cuối của cả 20 hồi đều có, và trùm đổi thế ra ở đợt cuối', () => {
    for (const f of FACTIONS) f.chapters.forEach((c, i) => { if (i % ACT_SIZE === ACT_SIZE - 1) expect(PHASES[c.id], c.id).toBeDefined(); });
    for (const [id, p] of Object.entries(PHASES)) {
      expect(at(id).waves.at(-1)!.map((g) => g.type), id).toContain(p.boss);
      expect(!!p.name && !!p.line && !!p.effect, id).toBe(true);
      for (const a of p.cast) if (a.kind === 'summon') expect(ENEMY_BY_ID[a.type], id).toBeDefined();
    }
  });
  it('lần đổi thế nào cũng thay đổi một thứ có thật', () => {
    for (const [id, { boss, next, cast, heal }] of Object.entries(PHASES)) {
      const { name: _, ...old } = ENEMY_BY_ID[boss], { name: __, ...now } = next;
      expect(cast.length > 0 || !!heal || JSON.stringify(old) !== JSON.stringify(now), id).toBe(true);
      expect(next.abilities!.length, id).toBeGreaterThan(0);
    }
  });
});

test('đòn mạnh tới đâu cũng dừng ở vạch, trùm đứng yên không ai đánh được, rồi đi tiếp với cách đánh mới', () => {
  const { b, e } = face('haphi'), before = e.atk;
  e.stun = 5;
  b.hurtEnemy(e, 1e9, { magic: true });
  expect([e.dead, e.hp / e.maxHp, b.turning(e)]).toEqual([false, 0.5, true]);
  expect(b.events.filter((ev) => ev.k === 'phase')).toHaveLength(1);
  b.hurtEnemy(e, 1e9);
  const { d } = e;
  run(b, 0.5);
  expect([e.d, e.hp / e.maxHp]).toEqual([d, 0.5]);
  run(b, 1.5);
  expect(e.d).toBeGreaterThan(d);
  expect(e.atk).toBeCloseTo(before * 1.25);
  expect(e.def.look!.mount).toBeUndefined();
  b.hurtEnemy(e, 1e9, { magic: true });
  expect(e.dead).toBe(true);
});

test('chỉ đổi thế một lần, và chỉ đúng trùm của trận ấy', () => {
  const { b, e } = face('phannguy');
  half(b, e);
  run(b, 2);
  expect(e.hp / e.maxHp).toBeCloseTo(PHASES.phannguy.heal!, 1);
  half(b, e);
  expect(b.events.filter((ev) => ev.k === 'phase')).toHaveLength(1);
  const other = b.spawnEnemy('quanbinh', b.lanes[0], 2);
  half(b, other);
  expect(other.turned).toBe(false);
});

test('lửa và độc đốt xuống tới vạch cũng làm trùm đổi thế, và tắt ngay lúc ấy', () => {
  const { b, e } = face('phanthanh');
  e.hp = e.maxHp * 0.5 + 1;
  b.burnEnemy(e, 600, 30);
  b.poisonEnemy(e, 600, 600, 30);
  run(b, 0.3);
  expect(b.turning(e)).toBe(true);
  run(b, 2);
  expect(e.hp).toBeCloseTo(e.maxHp * 0.5);
});

test('Mạnh Hoạch ngã xuống rồi mới đứng dậy, ngã lần nữa thì thôi', () => {
  const { b, e } = face('lothuy');
  half(b, e);
  expect(e.turned).toBe(false);
  half(b, e);
  expect([e.turned, e.dead]).toEqual([true, false]);
  run(b, 2);
  expect(e.hp / e.maxHp).toBeCloseTo(0.25, 1);
  half(b, e);
  expect(e.dead).toBe(true);
});

test('chiêu lúc đổi thế tung lần lượt, đủ số, chỉ một lần', () => {
  const { b, e } = face('khanvang');
  b.place('truongphi', 3, 4) ?? b.place('daobinh', 3, 4);
  half(b, e);
  run(b, 1.2);
  expect(shouts(b)).toHaveLength(1);
  run(b, 1.9);
  expect(shouts(b)).toHaveLength(4);
  expect(b.turning(e)).toBe(false);

  const { b: c, e: boss } = face('bachmonlau');
  half(c, boss);
  run(c, 1.6);
  expect(c.enemies.filter((o) => o.def.id === 'trongky')).toHaveLength(3);
});

test('vô tận không có đổi thế, bản Khó thì có', () => {
  const { b, e } = face('haphi', true);
  half(b, e);
  expect([b.phase, e.turned]).toEqual([undefined, false]);
  expect(new Battle(harden(at('haphi'))).phase).toBe(PHASES.haphi);
});
