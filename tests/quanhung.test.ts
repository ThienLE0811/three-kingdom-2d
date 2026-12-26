import { expect, test } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { SKILLS } from '../src/sim/skills';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.quan.chapters[0], makeRng(1));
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
const shots = (b: Battle) => { for (const s of [...b.shots]) s.land(s); };

test('Lã Bố: quét quanh mình, làm choáng và tự tăng sát thương', () => {
  const b = fresh(), u = put(b, 'lubu'), near = foe(b, u), far = foe(b, u, 5), atk = b.attackOf(u);
  expect(SKILLS.lubu(b, u)).toBe(true);
  expect(near.maxHp - near.hp).toBeCloseTo(atk * 3.3, 0);
  expect(near.stun).toBeGreaterThan(1);
  expect(far.hp).toBe(far.maxHp);
  expect(b.attackOf(u)).toBeCloseTo(atk * 1.4);
});

test('Hoa Hùng: chém kẻ khỏe nhất, kẻ đứng quanh bị chậm', () => {
  const b = fresh(), u = put(b, 'hoahung'), weak = foe(b, u), strong = foe(b, u, 0.6);
  weak.hp = 5e5;
  SKILLS.hoahung(b, u);
  expect(strong.maxHp - strong.hp).toBeGreaterThan(b.attackOf(u) * 5);
  expect(weak.hp).toBe(5e5);
  expect([weak.slow, strong.slow]).toEqual([0.4, 0.4]);
});

test('Đổng Trác: chữa và gọi tướng về như các chúa công khác, thêm quân lương', () => {
  const b = fresh(), u = put(b, 'dongtrac'), o = put(b, 'hoahung');
  foe(b, u);
  b.hurtUnit(o, 1e6);
  expect(o.down).toBeGreaterThan(0);
  const { gold } = b;
  expect(SKILLS.dongtrac(b, u)).toBe(true);
  expect(o.down).toBe(0);
  expect(o.hp).toBeCloseTo(o.maxHp * 0.6);
  expect(b.gold).toBe(gold + 25);
});

test('Lý Nho đầu độc, Trần Cung làm cả bản đồ yếu đi và giúp đồng đội hồi chiêu', () => {
  const b = fresh(), n = put(b, 'lynho'), c = put(b, 'trancung'), e = foe(b, n), far = foe(b, n, 6);
  SKILLS.lynho(b, n);
  expect(e.poisonUntil).toBeGreaterThan(b.time + 4);
  expect(e.weak).toBe(0.25);
  n.skillCd = 9;
  c.skillCd = 9;
  SKILLS.trancung(b, c);
  expect(far.weak).toBe(0.25);
  expect([n.skillCd, c.skillCd]).toEqual([5, 9]);
});

test('Cao Thuận chặn thêm ba tên và đỡ một nửa sát thương', () => {
  const b = fresh(), u = put(b, 'caothuan');
  foe(b, u);
  SKILLS.caothuan(b, u);
  expect(b.blockOf(u)).toBe(6);
  expect(b.guardOf(u)).toBeCloseTo(0.5);
});

test('Tạng Bá đẩy lùi, Từ Vinh làm chậm, Lã Linh Khởi giúp cha hồi chiêu', () => {
  const b = fresh(), t = put(b, 'tangba'), v = put(b, 'tuvinh'), l = put(b, 'lulinh'), father = put(b, 'lubu'), e = foe(b, v), { d } = e;
  SKILLS.tangba(b, t);
  shots(b);
  expect(e.d).toBeCloseTo(d - 1);
  e.x = v.x + 0.3;
  e.y = v.y;
  SKILLS.tuvinh(b, v);
  shots(b);
  expect(e.slow).toBe(0.35);
  e.x = l.x + 0.3;
  e.y = l.y;
  father.skillCd = 9;
  expect(SKILLS.lulinh(b, l)).toBe(true);
  expect(father.skillCd).toBe(4);
});

test('Nhan Lương chém đúng hai kẻ khỏe nhất', () => {
  const b = fresh(), u = put(b, 'nhanluong'), foes = [foe(b, u), foe(b, u, 0.5), foe(b, u, 0.6)];
  foes[0].hp = 5e5;
  expect(SKILLS.nhanluong(b, u)).toBe(true);
  expect(foes[0].hp).toBe(5e5);
  for (const e of foes.slice(1)) expect(e.maxHp - e.hp).toBeCloseTo(b.attackOf(u) * 4.3, 0);
});

test('Viên Thiệu và Văn Sú bắn choáng địch, Chúc Dung bắt ba kẻ khỏe nhất', () => {
  for (const [id, mul, stun] of [['vienthieu', 4.2, 1], ['vansu', 2.6, 1.2], ['chucdung', 4.2, 2]] as const) {
    const b = fresh(), u = put(b, id), e = foe(b, u);
    expect(SKILLS[id](b, u)).toBe(true);
    shots(b);
    expect(e.maxHp - e.hp, id).toBeCloseTo(b.attackOf(u) * mul, 0);
    expect(e.stun, id).toBeCloseTo(stun);
  }
  const b = fresh(), u = put(b, 'chucdung'), foes = [0.2, 0.3, 0.4, 0.5].map((dx) => foe(b, u, dx));
  foes.forEach((e, i) => { e.x = u.x + 0.2 + i / 10; e.y = u.y; });
  foes[2].hp = 5e5;
  SKILLS.chucdung(b, u);
  shots(b);
  expect(foes.map((e) => e.stun > 0)).toEqual([true, true, false, true]);
});

test('Viên Thiệu giúp tướng đứng gần đánh mạnh hơn', () => {
  const b = fresh(), u = put(b, 'hoahung'), atk = b.attackOf(u), y = put(b, 'vienthieu');
  expect(Math.hypot(y.x - u.x, y.y - u.y)).toBeLessThan(2.4);
  expect(b.attackOf(u)).toBeCloseTo(atk * 1.15);
});

test('Mạnh Hoạch hồi máu khi tung chiêu, thua thì trở lại nhanh gấp đôi', () => {
  const b = fresh(), u = put(b, 'manhhoach'), o = put(b, 'hoahung'), e = foe(b, u);
  u.hp = 100;
  expect(SKILLS.manhhoach(b, u)).toBe(true);
  expect(u.hp).toBeCloseTo(100 + u.maxHp * 0.3);
  expect(e.stun).toBeCloseTo(1.5);
  b.hurtUnit(u, 1e6);
  b.hurtUnit(o, 1e6);
  expect(u.down).toBeCloseTo(o.down / 2);
});

test('Mộc Lộc xua thú: lính địch chạy ngược, chủ tướng chỉ bị chậm', () => {
  const b = fresh(), u = put(b, 'mocloc'), e = foe(b, u), chief = b.spawnEnemy('dinhnguyen', b.lanes[0], 6);
  chief.x = e.x;
  chief.y = e.y;
  expect(SKILLS.mocloc(b, u)).toBe(true);
  expect(e.charm).toBe(2.5);
  expect(chief.charm).toBe(0);
  expect(chief.slow).toBe(0.4);
});
