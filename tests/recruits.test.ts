import { expect, test } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { SKILLS } from '../src/sim/skills';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.nguy.chapters[0], makeRng(1));
  b.gold = 9999;
  b.autoSkill = false;
  return b;
}
function put(b: Battle, id: string): Unit {
  const spots: [number, number][] = [];
  for (let c = 0; c < 16; c++) for (let r = 0; r < 9; r++) spots.push([c, r]);
  spots.sort((p, q) => Math.hypot(p[0] - 8, p[1] - 4) - Math.hypot(q[0] - 8, q[1] - 4));
  for (const [c, r] of spots) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}
/** Một tên lính rất trâu đứng ngay cạnh tướng, đã đi được nửa đường. */
function foe(b: Battle, u: Unit, dx = 0.3): Enemy {
  if (!b.wave) b.callWave();
  const known = new Set(b.enemies);
  b['spawns'] = [{ t: b.time, type: 'linh', lane: 0, wave: 1 }];
  b.step();
  const e = b.enemies.find((x) => !known.has(x))!;
  b.moveEnemy(e, 6);
  e.x = u.x + dx;
  e.y = u.y;
  e.hp = e.maxHp = 1e6;
  return e;
}

test('Nhạc Tiến giục mọi người cận chiến, không giục cung thủ', () => {
  const b = fresh(), u = put(b, 'nhactien'), o = put(b, 'daobinh'), bow = put(b, 'cungthu'), e = foe(b, u), [near, far] = [b.intervalOf(o), b.intervalOf(bow)];
  expect(SKILLS.nhactien(b, u)).toBe(true);
  expect(e.hp).toBeLessThan(e.maxHp);
  expect(b.intervalOf(o)).toBeCloseTo(near / 1.35);
  expect(b.intervalOf(bow)).toBeCloseTo(far);
});

test('Vu Cấm: lính mạnh hẳn, tướng chỉ được che chở, ai choáng cũng tỉnh', () => {
  const b = fresh(), u = put(b, 'vucam'), o = put(b, 'daobinh'), g = put(b, 'huachu'), atk = [b.attackOf(o), b.attackOf(g)];
  foe(b, u);
  g.stun = 3;
  SKILLS.vucam(b, u);
  expect(b.attackOf(o)).toBeCloseTo(atk[0] * 1.6);
  expect(b.attackOf(g)).toBeCloseTo(atk[1]);
  expect([g.stun, b.guardOf(g)]).toEqual([0, 0.25]);
});

test('Quan Hưng chém chủ tướng đau hơn lính một nửa, xuyên giáp', () => {
  const b = fresh(), u = put(b, 'quanhung'), e = foe(b, u);
  SKILLS.quanhung(b, u);
  const soldier = e.maxHp - e.hp;
  e.hp = 1;
  const boss = b.spawnEnemy('truongtu', b.lanes[0], 6);
  boss.x = u.x + 0.3;
  boss.y = u.y;
  boss.hp = boss.maxHp = 1e6;
  SKILLS.quanhung(b, u);
  expect(boss.maxHp - boss.hp).toBeCloseTo(soldier * 1.5, 0);
});

test('Trương Bào làm choáng quanh mình', () => {
  const b = fresh(), u = put(b, 'truongbao'), e = foe(b, u), far = foe(b, u, 4);
  SKILLS.truongbao(b, u);
  expect(e.stun).toBe(2);
  expect(far.stun).toBe(0);
});

test('Đại Kiều trả tuyệt kỹ cho người đánh đau nhất đang chờ hồi, bỏ qua tướng hỗ trợ', () => {
  const b = fresh(), u = put(b, 'daikieu'), strong = put(b, 'huachu'), weak = put(b, 'vucam'), lord = put(b, 'tonquyen');
  foe(b, u);
  for (const o of [strong, weak, lord]) o.skillCd = 9;
  expect(SKILLS.daikieu(b, u)).toBe(true);
  expect([strong.skillCd, weak.skillCd, lord.skillCd]).toEqual([0, 9, 9]);
  strong.skillCd = weak.skillCd = 0;
  expect(SKILLS.daikieu(b, u)).toBe(false);
});

test('Mi Trúc góp quân lương theo cấp rồi bắn nhanh gấp đôi, không có địch thì giữ chiêu', () => {
  const b = fresh(), u = put(b, 'mitruc');
  expect(SKILLS.mitruc(b, u)).toBe(false);
  foe(b, u);
  u.level = 3;
  const [gold, pace] = [b.gold, b.intervalOf(u)];
  expect(SKILLS.mitruc(b, u)).toBe(true);
  expect(b.gold).toBe(gold + 30);
  expect(b.intervalOf(u)).toBeCloseTo(pace / 2);
});

test('Công Tôn Toản giục đồng đội đứng gần', () => {
  const b = fresh(), u = put(b, 'congtontoan'), o = put(b, 'hoahung');
  foe(b, u);
  const [mine, his] = [b.intervalOf(u), b.intervalOf(o)];
  SKILLS.congtontoan(b, u);
  expect(b.intervalOf(u)).toBeCloseTo(mine / 2.5);
  expect(b.intervalOf(o)).toBeLessThan(his);
});
