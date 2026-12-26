import { describe, expect, it, test } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { UNIT_BY_ID } from '../src/data/units';
import { Battle, makeRng, upgradeCost } from '../src/sim/battle';

function fresh(gold = 5000): Battle {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
  b.gold = gold;
  return b;
}
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };

describe('bày trận', () => {
  test('cận chiến chỉ đứng trên đường, tay dài chỉ đứng ngoài đường', () => {
    const b = fresh();
    expect(b.place('quanvu', 5, 5)).toBeNull();
    expect(b.place('congtontoan', 4, 4)).toBeNull();
    expect(b.place('quanvu', 4, 4)).not.toBeNull();
    expect(b.place('congtontoan', 5, 5)).not.toBeNull();
  });
  test('mỗi danh tướng ra trận một lần, lính tối đa bốn đội', () => {
    const b = fresh();
    b.place('quanvu', 4, 4);
    expect(b.place('quanvu', 4, 5)).toBeNull();
    for (const c of [5, 6, 7, 8]) expect(b.place('daobinh', c, 6)).not.toBeNull();
    expect(b.place('daobinh', 9, 5)).toBeNull();
  });
  test('trừ tiền khi đặt và nâng cấp, trả lại 70% khi cho lui quân', () => {
    const b = fresh(1000);
    const u = b.place('quanvu', 4, 4)!;
    const up = upgradeCost(u.def, 1);
    expect(b.upgrade(u)).toBe(true);
    expect(b.gold).toBe(1000 - 160 - up);
    b.sell(u);
    expect(b.gold).toBe(1000 - 160 - up + Math.floor((160 + up) * 0.7));
    expect(b.units).toHaveLength(0);
  });
  test('không đủ tiền thì không đặt được', () => {
    const b = fresh(10);
    expect(b.place('quanvu', 4, 4)).toBeNull();
    expect(b.whyNot(b.units[0]?.def ?? (fresh().place('quanvu', 4, 4)!.def), 4, 4)).toMatch(/Thiếu 150/);
  });
});

describe('giao tranh', () => {
  test('tướng chỉ chặn đúng số địch của mình, số còn lại đi tiếp', () => {
    const b = fresh();
    const u = b.place('daobinh', 4, 4)!;
    const lane = b.lanes[0];
    const foes = [0, 1, 2, 3].map(() => b.spawnEnemy('linh', lane, 6.5));
    for (const e of foes) e.hp = e.maxHp = 1e6;
    run(b, 2);
    expect(foes.filter((e) => e.blocker === u)).toHaveLength(2);
    expect(foes.filter((e) => !e.blocker).every((e) => e.d > 8)).toBe(true);
  });
  test('hết máu thì rút lui, thả địch ra, rồi trở lại', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    const e = b.spawnEnemy('linh', b.lanes[0], 7);
    e.hp = e.maxHp = 1e6;
    run(b, 0.5);
    expect(e.blocker).toBe(u);
    b.hurtUnit(u, 1e5);
    run(b, 0.5);
    expect(e.blocker).toBeNull();
    run(b, 14);
    expect(u.down).toBeLessThanOrEqual(0);
    expect(u.hp).toBeGreaterThan(0);
  });
  test('giáp giảm sát thương thường, phép và xuyên giáp thì không', () => {
    const b = fresh();
    const [p, m, x] = [0, 1, 2].map(() => b.spawnEnemy('thuan', b.lanes[0], 3));
    b.hurtEnemy(p, 100);
    b.hurtEnemy(m, 100, { magic: true });
    b.hurtEnemy(x, 100, { pierce: true });
    expect(p.maxHp - p.hp).toBeCloseTo(100 / 1.7);
    expect(m.maxHp - m.hp).toBeCloseTo(100);
    expect(x.maxHp - x.hp).toBeCloseTo(100);
  });
  test('Lưu Bị tăng sức đánh cho người đứng gần, Đào Viên cộng thêm', () => {
    const b = fresh();
    const quan = b.place('quanvu', 4, 4)!;
    expect(b.attackOf(quan)).toBeCloseTo(44);
    b.place('luubi', 5, 5);
    expect(b.attackOf(quan)).toBeCloseTo(44 * 1.2);
    b.place('truongphi', 9, 5);
    expect(b.bonds.map((x) => x.id)).toContain('daovien');
    expect(b.attackOf(quan)).toBeCloseTo(44 * 1.55);
    expect(b.guardOf(quan)).toBeCloseTo(0.2);
    expect(b.intervalOf(quan)).toBeCloseTo(1.15 / 1.25);
  });
  test.each([['luubi', 0.1], ['taothao', 0.15], ['tonquyen', 0.1]])('chúa công %s chữa thương, tăng sát thương và tốc đánh cho người đứng gần', (lord, speed) => {
    const b = fresh();
    const quan = b.place('quanvu', 4, 4)!;
    b.place(lord, 5, 5);
    expect(b.attackOf(quan)).toBeCloseTo(44 * 1.2);
    expect(b.intervalOf(quan)).toBeCloseTo(1.15 / (1 + speed));
    quan.hp = 100;
    quan.lastHurt = b.time; // chưa đủ lâu để tự hồi, máu tăng là do được chữa
    run(b, 1);
    expect(quan.hp).toBeCloseTo(142);
  });
  test.each(['luubi', 'taothao', 'tonquyen'])('chiêu của chúa công %s hồi máu, gọi tướng về, tăng sát thương và tốc đánh', (lord) => {
    const b = fresh();
    const quan = b.place('quanvu', 4, 4)!;
    const phi = b.place('truongphi', 9, 5)!;
    const chua = b.place(lord, 5, 5)!;
    quan.hp = 100;
    phi.hp = 0;
    phi.down = 10;
    const [atk, interval] = [b.attackOf(quan), b.intervalOf(quan)];
    chua.skillCd = 0;
    expect(b.castSkill(chua)).toBe(true);
    expect(quan.hp).toBeCloseTo(100 + 950 * 0.6);
    expect(phi.down).toBeLessThanOrEqual(0);
    expect(b.attackOf(quan)).toBeGreaterThan(atk);
    expect(b.intervalOf(quan)).toBeLessThan(interval);
  });
  test('Điêu Thuyền mê hoặc làm địch đi lùi, chủ tướng thì không', () => {
    const b = fresh();
    const u = b.place('dieuthuyen', 5, 3)!;
    u.skillCd = 0;
    const e = b.spawnEnemy('linh', b.lanes[0], 6);
    const boss = b.spawnEnemy('truonggiac', b.lanes[0], 6);
    e.hp = e.maxHp = 1e6;
    expect(b.castSkill(u)).toBe(true);
    run(b, 2);
    expect(e.d).toBeLessThan(6);
    expect(boss.d).toBeGreaterThan(6);
  });
  test('tuyệt kỹ không bị tiêu khi không có mục tiêu', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    u.skillCd = 0;
    expect(b.castSkill(u)).toBe(false);
    expect(u.skillCd).toBe(0);
  });
  test('địch lọt vào làm giảm độ bền thành', () => {
    const b = fresh();
    b.spawnEnemy('xungxa', b.lanes[0], b.lanes[0].len - 0.5);
    run(b, 1);
    expect(b.cityHp).toBe(16);
  });
});

describe('di chuyển tướng', () => {
  test('rảnh tay thì dời được, không mất tiền, đúng loại ô', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    const gold = b.gold;
    expect(b.move(u, 5, 5)).toBe(false); // ngoài đường
    expect(b.move(u, 9, 5)).toBe(true);
    expect([u.x, u.y]).toEqual([9.5, 5.5]);
    expect(b.gold).toBe(gold);
    expect(b.unitAt(4, 4)).toBeUndefined();
  });
  test('không dời được vào ô đã có người', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    b.place('truongphi', 4, 5);
    expect(b.move(u, 4, 5)).toBe(false);
  });
  test('đang giao chiến thì không dời được, hết địch một lúc thì được', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    const e = b.spawnEnemy('linh', b.lanes[0], 6.8);
    e.hp = e.maxHp = 1e6;
    run(b, 1);
    expect(b.inCombat(u)).toBe(true);
    expect(b.move(u, 9, 5)).toBe(false);
    b.hurtEnemy(e, 1e9);
    b['nextAt'] = 1e9;
    run(b, 1);
    expect(b.move(u, 9, 5)).toBe(false);
    run(b, 2);
    expect(b.move(u, 9, 5)).toBe(true);
  });
  test('đang rút lui hoặc bị choáng thì không dời được', () => {
    const b = fresh();
    const u = b.place('quanvu', 4, 4)!;
    u.stun = 1;
    expect(b.move(u, 9, 5)).toBe(false);
    u.stun = 0;
    b.hurtUnit(u, 1e6);
    expect(b.move(u, 9, 5)).toBe(false);
  });
});

describe('cơ chế của Ngụy và Ngô', () => {
  test('Tào Tháo tăng tốc đánh, Tôn Quyền giảm sát thương nhận vào', () => {
    const b = fresh();
    const u = b.place('dienvi', 4, 4)!;
    b.place('taothao', 5, 5);
    expect(b.intervalOf(u)).toBeCloseTo(1.2 / 1.15);
    b.place('tonquyen', 3, 4);
    b.hurtUnit(u, 100);
    expect(u.maxHp - u.hp).toBeCloseTo(90);
  });
  test('Lỗ Túc chỉ góp lương khi trận đã bắt đầu', () => {
    const b = fresh();
    const u = b.place('lotuc', 5, 5)!;
    u.skillCd = 0;
    const gold = b.gold;
    run(b, 30);
    expect(b.castSkill(u)).toBe(false);
    expect(b.gold).toBe(gold);
    b.callWave();
    run(b, 0.1);
    expect(b.castSkill(u)).toBe(true);
    expect(b.gold).toBe(gold + 45);
  });
  test('Điển Vi giữ cửa: chặn thêm bốn tên và không mất máu', () => {
    const b = fresh();
    const u = b.place('dienvi', 4, 4)!;
    for (let i = 0; i < 8; i++) { const e = b.spawnEnemy('linh', b.lanes[0], 6.6); e.hp = e.maxHp = 1e6; }
    run(b, 0.3);
    expect(b.enemies.filter((e) => e.blocker === u)).toHaveLength(2);
    u.skillCd = 0;
    expect(b.castSkill(u)).toBe(true);
    const hp = u.hp;
    expect(b.blockOf(u)).toBe(6);
    run(b, 1);
    expect(u.hp).toBeGreaterThanOrEqual(hp);
  });
  test('Quách Gia khiến địch chịu thêm 30% sát thương', () => {
    const b = fresh();
    const u = b.place('quachgia', 5, 5)!;
    const e = b.spawnEnemy('linh', b.lanes[0], 1);
    e.hp = e.maxHp = 1e6;
    u.skillCd = 0;
    b.castSkill(u);
    b.hurtEnemy(e, 100);
    expect(e.maxHp - e.hp).toBeCloseTo(130);
  });
});

describe('tự tung chiêu', () => {
  const ready = (id: string, enemies: number) => {
    const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
    b.autoSkill = true;
    b.gold = 9999;
    // Ô sát thành, xa chỗ địch xuất hiện
    const [c, r] = [...b.road].map((k) => k.split(',').map(Number)).sort((p, q) => q[0] - p[0]).find(([x, y]) => b.tileFits(UNIT_BY_ID[id], x, y))!;
    const u = b.place(id, c, r)!;
    b.callWave();
    b.step(0.01);
    const [first] = b.enemies.length ? b.enemies : (() => { while (!b.enemies.length) b.step(0.05); return b.enemies; })();
    if (enemies) Object.assign(first, { x: u.x, y: u.y });
    u.skillCd = 0;
    b.events.length = 0;
    b.step(1 / 30);
    return { b, u };
  };
  it('chiêu đầy là tung ngay, dù chỉ có một tên trong tầm', () => {
    const { b, u } = ready('quanvu', 1);
    expect(b.events.some((e) => e.k === 'skill')).toBe(true);
    expect(u.skillCd).toBeGreaterThan(10);
  });
  it('không có địch trong tầm thì giữ chiêu lại', () => {
    const { b, u } = ready('quanvu', 0);
    expect(b.events.some((e) => e.k === 'skill')).toBe(false);
    expect(u.skillCd).toBeLessThanOrEqual(0);
  });
});
