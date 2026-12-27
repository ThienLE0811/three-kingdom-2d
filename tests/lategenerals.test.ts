import { expect, test } from 'vitest';
import { FACTION_BY_ID, rosterOf } from '../src/data/factions';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { SKILLS } from '../src/sim/skills';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.hau.chapters[0], makeRng(1));
  b.gold = 1e5;
  b.autoSkill = false;
  return b;
}
function put(b: Battle, id: string): Unit {
  for (let c = 5; c < 14; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}
/** Địch đứng cách tướng `dx` ô, đã đi được `d` ô. */
function foe(b: Battle, u: Unit, type = 'linh', dx = 0.5, d = 5): Enemy {
  const e = b.spawnEnemy(type, b.lanes[0], d);
  Object.assign(e, { hp: 1e6, maxHp: 1e6, x: u.x + dx, y: u.y });
  return e;
}
const lost = (b: Battle, u: Unit, e: Enemy) => (1e6 - e.hp) / b.attackOf(u);
const land = (b: Battle) => { for (const s of b.shots.splice(0)) s.land(s); };

test('Hậu Thế có hai mươi tướng, sáu người gia nhập ở hồi 3 và hồi 4', () => {
  const { hau } = FACTION_BY_ID;
  expect(hau.chapters.slice(10).flatMap((c) => c.unlocks)).toEqual(['dodu', 'malong', 'thoduchon', 'tuanquan', 'lucco', 'luuuyen']);
  expect([...hau.line].sort()).toEqual(rosterOf(hau).filter((id) => !['daobinh', 'cungthu', 'thuongbinh', 'liennobinh'].includes(id)).sort());
});

test('Đỗ Dự chẻ tre: đánh từ kẻ gần thành nhất, tên sau đau hơn tên trước', () => {
  const b = fresh(), u = put(b, 'dodu'), foes = [9, 8, 7, 6, 5, 4].map((d) => foe(b, u, 'thuan', 9, d));
  expect(SKILLS.dodu(b, u)).toBe(true);
  expect(foes.map((e) => +lost(b, u, e).toFixed(3))).toEqual([2.5, 3.5, 4.5, 5.5, 6.5, 0]);
});

test('Mã Long hút địch đứng im, giáp dày chịu gấp đôi, chủ tướng đứng im một nửa', () => {
  const b = fresh(), u = put(b, 'malong'), soft = foe(b, u), hard = foe(b, u, 'thuan'), boss = foe(b, u, 'quanhoi'), far = foe(b, u, 'linh', 6);
  expect(SKILLS.malong(b, u)).toBe(true);
  expect([soft, hard, boss, far].map((e) => +lost(b, u, e).toFixed(3))).toEqual([2.2, 4.4, 2.2, 0]);
  expect([soft.stun, boss.stun, far.stun]).toEqual([2, 1, 0]);
});

test('Thổ Dục Hồn giẫm qua: làm chậm và đánh nhanh hơn', () => {
  const b = fresh(), u = put(b, 'thoduchon'), e = foe(b, u, 'linh', 2.8), far = foe(b, u, 'linh', 3.5), before = b.intervalOf(u);
  expect(SKILLS.thoduchon(b, u)).toBe(true);
  expect(lost(b, u, e)).toBeCloseTo(2.4);
  expect([e.slow, far.slow]).toEqual([0.45, 0]);
  expect(before / b.intervalOf(u)).toBeCloseTo(1.4);
});

test('Tuân Quán phá vây: đẩy địch, gọi người đã rút lui, che cho cả đội', () => {
  const b = fresh(), u = put(b, 'tuanquan'), o = put(b, 'dinhphung'), e = foe(b, u), { d } = e;
  o.down = 10;
  o.hp = 0;
  expect(SKILLS.tuanquan(b, u)).toBe(true);
  expect(lost(b, u, e)).toBeCloseTo(2.5);
  expect(e.d).toBeCloseTo(d - 1);
  expect(o.down).toBeLessThanOrEqual(0);
  expect(o.hp).toBeCloseTo(o.maxHp * 0.5);
  expect([b.guardOf(u), b.guardOf(o)]).toEqual([0.25, 0.25]);
});

test('Lục Cơ: địch lùi lại, đồng đội đứng gần đánh đau hơn', () => {
  const b = fresh(), u = put(b, 'lucco'), o = put(b, 'dinhphung'), e = foe(b, u, 'thuan', 3), { d } = e, mine = b.attackOf(u), his = b.attackOf(o);
  Object.assign(o, { x: u.x + 2, y: u.y });
  expect(SKILLS.lucco(b, u)).toBe(true);
  expect((1e6 - e.hp) / mine).toBeCloseTo(2.3);
  expect(e.d).toBeCloseTo(d - 1);
  expect(b.attackOf(o) / his).toBeCloseTo(1.3);
});

test('Lưu Uyên: năm toán quét cùng một chỗ', () => {
  const b = fresh(), u = put(b, 'luuuyen'), a = foe(b, u), c = foe(b, u, 'linh', 1);
  expect(SKILLS.luuuyen(b, u)).toBe(true);
  land(b);
  expect([a, c].map((e) => +lost(b, u, e).toFixed(3))).toEqual([4.5, 4.5]);
});
