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

/** Đặt tướng vào ô hợp lệ gần `near` nhất, hoặc gần giữa bản đồ. */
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
function foe(b: Battle, u: Unit, type = 'linh'): Enemy {
  let best = 0, min = 1e9;
  for (let d = 0; d < b.lanes[0].len; d += 0.05) {
    const p = b.lanes[0].at(d), k = Math.hypot(p.x - u.x, p.y - u.y);
    if (k < min) { min = k; best = d; }
  }
  const e = b.spawnEnemy(type, b.lanes[0], best);
  e.hp = e.maxHp = 1e6;
  return e;
}
const lost = (e: Enemy) => e.maxHp - e.hp;

test.each(['tuhoang', 'taonhan', 'chunghoi', 'quanbinh', 'tuthu', 'phapchinh', 'trinhpho', 'dinhphung', 'lukhang'])('%s không phí tuyệt kỹ khi chưa có địch', (id) => {
  const b = fresh(), u = put(b, id);
  expect(SKILLS[id](b, u)).toBe(false);
  foe(b, u);
  expect(SKILLS[id](b, u)).toBe(true);
});

test('Từ Hoảng bổ Thuẫn binh đau thêm 50% và làm địch chịu thêm sát thương', () => {
  const b = fresh(), u = put(b, 'tuhoang'), foot = foe(b, u), wall = foe(b, u, 'thuan');
  b.strike(u, foot, 100);
  b.strike(u, wall, 100);
  expect([lost(foot), lost(wall)]).toEqual([100, 150]);
  SKILLS.tuhoang(b, u);
  expect(foot.weak).toBe(0.25);
});

test('Tào Nhân che chở đồng đội đứng gần, tung chiêu thì chặn sáu tên', () => {
  const b = fresh(), u = put(b, 'taonhan'), o = put(b, 'cungthu', u);
  expect(b.guardOf(o)).toBeCloseTo(0.12);
  foe(b, u);
  SKILLS.taonhan(b, u);
  expect(b.blockOf(u)).toBe(6);
  expect(b.guardOf(o)).toBeCloseTo(0.52);
});

test('Chung Hội ly gián lính, còn chủ tướng và Xung xa không quay lui', () => {
  const b = fresh(), u = put(b, 'chunghoi'), e = foe(b, u), boss = foe(b, u, 'quanhoi'), ram = foe(b, u, 'xungxa');
  SKILLS.chunghoi(b, u);
  expect([e.charm, boss.charm, ram.charm]).toEqual([3, 0, 0]);
  expect([e.weak, boss.weak, ram.weak]).toEqual([0.25, 0.25, 0.25]);
});

test('Quan Bình tung chiêu thì Quan Vũ hồi chiêu nhanh thêm 5 giây', () => {
  const b = fresh(), u = put(b, 'quanbinh'), father = put(b, 'quanvu');
  foe(b, u);
  father.skillCd = 8;
  SKILLS.quanbinh(b, u);
  expect(father.skillCd).toBe(3);
});

test('Từ Thứ phá khiên và không đè lên mức suy yếu mạnh hơn của Quách Gia', () => {
  const b = fresh(), u = put(b, 'tuthu'), a = foe(b, u), c = foe(b, u, 'taonhan');
  c.shield = 5000;
  a.weak = 0.3;
  a.weakUntil = b.time + 5;
  SKILLS.tuthu(b, u);
  expect([c.shield, c.weak, a.weak]).toEqual([0, 0.25, 0.3]);
});

test('Pháp Chính cổ vũ đồng đội ở gần, không cộng cho chính mình', () => {
  const b = fresh(), u = put(b, 'phapchinh'), o = put(b, 'hoangtrung', u);
  expect(b.intervalOf(o)).toBeCloseTo(2 / 1.15);
  foe(b, u);
  o.skillCd = 10;
  u.skillCd = 10;
  const before = b.attackOf(o);
  SKILLS.phapchinh(b, u);
  expect(b.attackOf(o) / before).toBeCloseTo(1.4);
  expect([o.skillCd, u.skillCd]).toEqual([6, 10]);
});

test('Trình Phổ đẩy lùi địch một ô và hồi máu đồng đội', () => {
  const b = fresh(), u = put(b, 'trinhpho'), e = foe(b, u), d = e.d;
  u.hp = u.maxHp * 0.5;
  SKILLS.trinhpho(b, u);
  expect(e.d).toBeCloseTo(d - 1);
  expect(u.hp / u.maxHp).toBeCloseTo(0.7);
});

test('Đinh Phụng chém sáu nhát, mỗi nhát hồi 5% máu', () => {
  const b = fresh(), u = put(b, 'dinhphung'), e = foe(b, u);
  u.hp = u.maxHp * 0.5;
  SKILLS.dinhphung(b, u);
  expect(lost(e)).toBeGreaterThanOrEqual(b.attackOf(u) * 1.5 * 6 - 0.01);
  expect(u.hp / u.maxHp).toBeCloseTo(0.8);
});

test('Lục Kháng giữ chân lính 2,5 giây, chủ tướng một nửa', () => {
  const b = fresh(), u = put(b, 'lukhang'), e = foe(b, u), boss = foe(b, u, 'quanhoi');
  SKILLS.lukhang(b, u);
  expect([e.stun, boss.stun]).toEqual([2.5, 1.25]);
  expect(b.guardOf(u)).toBeCloseTo(0.3);
});
