import { expect, test } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { SKILLS } from '../src/sim/skills';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
  b.gold = 9999;
  b.autoSkill = false;
  return b;
}
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };

/** Đặt tướng vào ô đất đầu tiên đặt được, gần đường. */
function put(b: Battle, id: string, near?: Unit): Unit {
  const spots: [number, number][] = [];
  for (let c = 0; c < 16; c++) for (let r = 0; r < 9; r++) spots.push([c, r]);
  const far = ([c, r]: [number, number]) => near ? Math.hypot(c + 0.5 - near.x, r + 0.5 - near.y) : Math.abs(c - 6) + Math.abs(r - 4);
  spots.sort((p, q) => far(p) - far(q));
  for (const [c, r] of spots) {
    const u = b.place(id, c, r);
    if (u) return u;
  }
  throw new Error(`không đặt được ${id}`);
}

/** Địch đứng trên đường, chỗ gần tướng nhất. */
function foe(b: Battle, u: Unit, type = 'linh', hp = 1e6): Enemy {
  let best = 0, min = 1e9;
  for (let d = 0; d < b.lanes[0].len; d += 0.05) {
    const p = b.lanes[0].at(d), k = Math.hypot(p.x - u.x, p.y - u.y);
    if (k < min) { min = k; best = d; }
  }
  const e = b.spawnEnemy(type, b.lanes[0], best);
  e.hp = e.maxHp = hp;
  return e;
}

test.each(['giacatluong', 'nguyetanh', 'chudu', 'tumay'])('đòn thường của %s làm chậm một phần tư, chủ tướng một nửa', (id) => {
  for (const [type, slow] of [['linh', 0.25], ['quanhoi', 0.125]] as const) {
    const b = fresh(), u = put(b, id), e = foe(b, u, type);
    run(b, 1);
    expect(e.slow).toBeCloseTo(slow);
    expect(e.slowUntil).toBeGreaterThan(b.time);
  }
});

test('Nguyệt Anh thả thú gỗ: đốt địch và đẩy lùi một ô', () => {
  const b = fresh(), u = put(b, 'nguyetanh'), e = foe(b, u);
  b.moveEnemy(e, 3);
  const { d, hp } = e;
  expect(SKILLS.nguyetanh(b, u)).toBe(true);
  expect(e.d).toBeCloseTo(d - 1);
  expect(e.hp).toBeCloseTo(hp - b.attackOf(u) * 2.6);
  expect(e.burnUntil).toBeGreaterThan(b.time);
});

test('Lục Tốn cùng ném lửa nhưng không làm chậm', () => {
  const b = fresh(), u = put(b, 'lucton'), e = foe(b, u);
  run(b, 1);
  expect(e.hp).toBeLessThan(e.maxHp);
  expect(e.slowUntil).toBe(0);
});

test('hai phép chậm cùng mức thì giữ hạn dài hơn', () => {
  const b = fresh(), e = foe(b, put(b, 'daobinh'));
  b.slowEnemy(e, 0.25, 2);
  b.slowEnemy(e, 0.25, 0.2);
  expect(e.slowUntil).toBeCloseTo(b.time + 2);
});

test('Liên hoàn kế: đánh một tên thì tên cùng xích chịu 20%, không lan vòng', () => {
  const b = fresh(), u = put(b, 'bangthong'), a = foe(b, u), c = foe(b, u), out = foe(b, u);
  a.linkUntil = c.linkUntil = 9;
  b.hurtEnemy(a, 1000, { magic: true });
  expect(a.maxHp - a.hp).toBeCloseTo(1000);
  expect(c.maxHp - c.hp).toBeCloseTo(200);
  expect(out.hp).toBe(out.maxHp);
  expect(SKILLS.bangthong(b, u)).toBe(true);
  expect(out.linkUntil).toBeGreaterThan(b.time + 7);
});

test('Ngụy Diên chém gục kẻ còn dưới 20% máu, trừ chủ tướng', () => {
  const b = fresh(), u = put(b, 'nguydien'), weak = foe(b, u), fit = foe(b, u), boss = foe(b, u, 'quanhoi');
  weak.hp = boss.hp = 1.9e5;
  for (const e of [weak, fit, boss]) b.strike(u, e, 10);
  expect([weak.dead, fit.dead, boss.dead]).toEqual([true, false, false]);
});

test('Khương Duy mạnh thêm 6% mỗi lần tung chiêu, tối đa chín lần', () => {
  const b = fresh(), u = put(b, 'khuongduy'), base = b.attackOf(u);
  expect(SKILLS.khuongduy(b, u)).toBe(false);
  expect(u.drive).toBe(0);
  foe(b, u);
  for (let i = 0; i < 12; i++) SKILLS.khuongduy(b, u);
  expect(b.attackOf(u) / base).toBeCloseTo(1.54);
});

test('độc cộng dồn tới trần, và Thuật sĩ không chữa được kẻ trúng độc', () => {
  const b = fresh(), u = put(b, 'giahu'), e = foe(b, u);
  for (let i = 0; i < 9; i++) b.poisonEnemy(e, 5, 20, 5);
  expect(e.poison).toBe(20);
  const healed = (sick: boolean) => {
    const w = fresh(), d = put(w, 'daobinh'), t = foe(w, d), h = foe(w, d, 'phap');
    t.hp = 5e5;
    d.atkBuffUntil = 99;
    d.atkBuff = -1;
    if (sick) w.poisonEnemy(t, 0, 0, 9);
    run(w, 1);
    return h.dead ? NaN : t.hp - 5e5;
  };
  expect(healed(false)).toBeGreaterThan(0);
  expect(healed(true)).toBeLessThanOrEqual(0);
});

test('Bàng Đức gượng đánh 6 giây rồi mới lui, được chữa đủ thì ở lại', () => {
  const b = fresh(), u = put(b, 'bangduc');
  b.hurtUnit(u, 1e6);
  expect(u.down).toBe(0);
  run(b, 5);
  b.hurtUnit(u, 1e6);
  expect(u.down).toBe(0);
  run(b, 1.2);
  expect(u.down).toBeGreaterThan(0);

  const w = fresh(), v = put(w, 'bangduc');
  w.hurtUnit(v, 1e6);
  w.healUnit(v, v.maxHp);
  run(w, 6.2);
  expect(v.down).toBe(0);
  w.hurtUnit(v, 1e6);
  expect(v.down).toBeGreaterThan(0);
});

test('Đặng Ngải bắn Thuật sĩ trước dù có kẻ đi gần thành hơn', () => {
  const b = fresh(), u = put(b, 'dangngai'), front = foe(b, u), healer = foe(b, u, 'phap');
  healer.d -= 0.6;
  run(b, 0.6);
  expect(healer.hp).toBeLessThan(healer.maxHp);
  expect(front.hp).toBe(front.maxHp);
});

test('Tiểu Kiều giúp tướng đứng gần hồi chiêu nhanh hơn', () => {
  const left = (withKieu: boolean) => {
    const b = fresh(), u = put(b, 'quanvu');
    if (withKieu) put(b, 'tieukieu', u);
    foe(b, u);
    u.skillCd = 10;
    run(b, 4);
    return 10 - u.skillCd;
  };
  expect(left(true) / left(false)).toBeCloseTo(1.25, 1);
});

test('Chu Thái đỡ thay 35%, tới khi còn dưới 25% máu', () => {
  const b = fresh(), u = put(b, 'chudu'), g = put(b, 'chuthai', u);
  b.hurtUnit(u, 100);
  const own = u.maxHp - u.hp, shared = g.maxHp - g.hp;
  expect(shared).toBeGreaterThan(0);
  g.hp = g.maxHp * 0.2;
  const before = u.hp;
  b.hurtUnit(u, 100);
  expect(own / (before - u.hp)).toBeCloseTo(0.65);
  expect(g.hp).toBe(g.maxHp * 0.2);
});

test('Từ Thịnh đẩy lùi, thành giả làm lính quay lui còn chủ tướng thì chậm', () => {
  const b = fresh(), u = put(b, 'tuthinh'), e = foe(b, u), boss = foe(b, u, 'quanhoi');
  const d = e.d;
  b.pushEnemy(e, 0.5);
  expect(e.d).toBeCloseTo(d - 0.5);
  SKILLS.tuthinh(b, u);
  expect([e.charm > 0, boss.charm > 0, boss.slow]).toEqual([true, false, 0.4]);
});
