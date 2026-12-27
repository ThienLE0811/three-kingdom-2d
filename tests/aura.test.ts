import { expect, it, test } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { UNITS, UNIT_BY_ID } from '../src/data/units';
import { Battle, makeRng, type Unit } from '../src/sim/battle';

function pair(giver: string, taker: string, apart: number): [Battle, Unit, Unit] {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
  b.gold = 1e6;
  const put = (id: string): Unit => {
    for (let c = 5; c < 14; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
    throw Error(id);
  };
  const g = put(giver), t = put(taker);
  t.x = g.x + apart; t.y = g.y;
  return [b, g, t];
}

test('mô tả của tướng có hào quang ghi đúng con số', () => {
  for (const u of UNITS) for (const key of ['atk', 'speed', 'guard', 'slow', 'haste', 'perLevel'] as const) {
    const n = u.aura?.[key];
    if (n) expect(u.desc, `${u.id} ${key}`).toContain(`${Math.round(n * 100)}%`);
  }
});

test('chỉ Lã Bố và Trần Cung có hào quang đặc biệt, mỗi người một màu', () => {
  const named = UNITS.filter((u) => u.aura?.named);
  expect(named.map((u) => u.id).sort()).toEqual(['lubu', 'trancung']);
  expect(new Set(named.map((u) => u.aura!.named!.color)).size).toBe(2);
});

// Người nhận không có liên kết nào với người phát, để chỉ đo hào quang.
it.each([['lubu', 'hoangtrung'], ['trancung', 'hoangtrung']])('hào quang của %s: người đứng gần được trọn, chính mình chỉ được che chở và hồi chiêu', (giver, taker) => {
  const a = UNIT_BY_ID[giver].aura!;
  const [near, g, t] = pair(giver, taker, 1), [far, , away] = pair(giver, taker, 4);
  expect(near.attackOf(t) / far.attackOf(away)).toBeCloseTo(1 + (a.atk ?? 0));
  expect(far.intervalOf(away) / near.intervalOf(t)).toBeCloseTo(1 + (a.speed ?? 0));
  expect([near.guardOf(t), far.guardOf(away), near.guardOf(g)]).toEqual([a.guard, 0, a.guard]);
  expect(near.attackOf(g)).toBeCloseTo(UNIT_BY_ID[giver].atk);
  expect(near.intervalOf(g)).toBeCloseTo(UNIT_BY_ID[giver].interval);
  for (const u of [t, away, g]) u.skillCd = 10;
  near.autoSkill = far.autoSkill = false;
  const from = near.time;
  near.step(); far.step();
  const dt = near.time - from;
  expect(10 - t.skillCd).toBeCloseTo(dt * (1 + (a.haste ?? 0)));
  expect(10 - g.skillCd).toBeCloseTo(dt * (1 + (a.haste ?? 0)));
  expect(10 - away.skillCd).toBeCloseTo(dt);

  expect(near.blessings(t)).toEqual([a.named]);
  expect(near.blessings(g)).toEqual([a.named]);
  expect(far.blessings(away)).toEqual([]);
  g.down = 5;
  expect(near.blessings(t)).toEqual([]);
  expect(near.guardOf(t)).toBe(0);
});

test('Lã Bố và Trần Cung cùng ra trận thì cả hai sáng màu liên kết, dù đứng xa nhau', () => {
  const [b, lubu, cung] = pair('lubu', 'trancung', 6), bond = { name: 'Một kích một mưu', color: '#ffc93c' };
  expect(b.blessings(lubu)).toEqual([UNIT_BY_ID.lubu.aura!.named, bond]);
  expect(b.blessings(cung)).toEqual([UNIT_BY_ID.trancung.aura!.named, bond]);
  expect(b.attackOf(cung)).toBeCloseTo(UNIT_BY_ID.trancung.atk * 1.15);
  b.sell(cung);
  expect(b.blessings(lubu)).toEqual([UNIT_BY_ID.lubu.aura!.named]);
});
