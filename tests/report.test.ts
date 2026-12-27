import { describe, expect, it } from 'vitest';
import { FACTION_BY_ID } from '../src/data/factions';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { reportOf } from '../src/sim/report';
import { playChapter } from './bot';

function fresh(): Battle {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1));
  b.gold = 1e5;
  return b;
}
function put(b: Battle, id: string): Unit {
  for (let c = 5; c < 14; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}
function foe(b: Battle, u: Unit, hp = 1000): Enemy {
  const e = b.spawnEnemy('linh', b.lanes[0], 1);
  e.hp = e.maxHp = hp;
  e.x = u.x + 0.3; e.y = u.y; e.stun = 99;
  return e;
}
const run = (b: Battle, sec: number) => { for (let i = 0; i < sec * 60; i++) b.step(); };
const of = (b: Battle, id: string) => b.tallies.get(id)!;

describe('ghi công trong trận', () => {
  it('đòn kết liễu chỉ tính phần máu còn lại, và tính một lần hạ địch', () => {
    const b = fresh(), u = put(b, 'quanvu');
    foe(b, u, 5);
    u.cd = 0;
    b.step();
    expect(of(b, 'quanvu')).toMatchObject({ damage: 5, kills: 1 });
  });

  it('tên đang bay và lửa cháy vẫn là công của người bắn', () => {
    const b = fresh(), u = put(b, 'nguyetanh'), e = foe(b, u, 5000);
    u.skillCd = 99;
    run(b, 6);
    expect(e.burnBy).toBe(u);
    expect(of(b, 'nguyetanh').damage).toBeCloseTo(5000 - e.hp, 3);
  });

  it('chết cháy thì công thuộc về người đốt', () => {
    const b = fresh(), u = put(b, 'nguyetanh'), e = foe(b, u, 50);
    e.burn = 100; e.burnUntil = 99; e.burnBy = u;
    u.cd = 99;
    run(b, 1);
    expect(e.dead).toBe(true);
    expect(of(b, 'nguyetanh')).toMatchObject({ kills: 1 });
    expect(of(b, 'nguyetanh').damage).toBeCloseTo(50);
  });

  it('tuyệt kỹ, chữa thương và gọi người trở lại đều được tính', () => {
    const b = fresh(), healer = put(b, 'hoada'), ally = put(b, 'quanvu');
    b.callWave();
    healer.cd = 99;
    healer.skillCd = 0;
    ally.hp = ally.maxHp - 100;
    expect(b.castSkill(healer)).toBe(true);
    expect(of(b, 'hoada').healed).toBeCloseTo(100);
    b.hurtUnit(ally, 1e6);
    healer.skillCd = 0;
    b.castSkill(healer);
    expect(of(b, 'hoada').healed).toBeCloseTo(100 + ally.maxHp * 0.6);
  });

  it('bị chặn lại lần nữa vẫn chỉ tính một tên, máu tự hồi không tính cho ai', () => {
    const b = fresh(), u = put(b, 'truongphi'), e = foe(b, u, 1e6);
    e.stun = 0;
    u.cd = u.skillCd = 1e9;
    b.step();
    expect(e.blocker).toBe(u);
    e.blocker = null;
    b.step();
    expect(of(b, 'truongphi').held).toBe(1);
    e.stun = 1e9;
    u.hp -= 500;
    run(b, 10);
    expect(of(b, 'truongphi').healed).toBe(0);
  });

  it('sát thương đã chịu không vượt quá máu đang có', () => {
    const b = fresh(), u = put(b, 'quanvu');
    b.hurtUnit(u, 1e9);
    expect(of(b, 'quanvu').taken).toBeCloseTo(u.maxHp);
  });
});

it('bảng tổng kết: đủ người đã ra trận, xếp theo sát thương, phần trăm cộng lại là một', () => {
  const b = playChapter(8, 1), { rows, best, helpers } = reportOf(b);
  expect(new Set(rows.map((r) => r.def.id))).toEqual(b.used);
  expect(rows.reduce((n, r) => n + r.share, 0)).toBeCloseTo(1);
  rows.slice(1).forEach((r, i) => expect(r.damage).toBeLessThanOrEqual(rows[i].damage));
  expect(best.damage).toBe(rows[0]);
  expect(best.held!.def.block).toBeGreaterThan(0);
  expect(helpers.every((d) => d.aura)).toBe(true);
  // Mỗi tên địch chỉ có một người hạ.
  const foes = b.chapter.waves.flat().reduce((n, g) => n + g.n, 0);
  expect(rows.reduce((n, r) => n + r.kills, 0)).toBeLessThanOrEqual(foes + 40);
  expect(rows.reduce((n, r) => n + r.kills, 0)).toBeGreaterThan(foes * 0.8);
});

it('chưa ai ra trận thì bảng trống, không ai đứng đầu', () => {
  expect(reportOf(fresh())).toEqual({ rows: [], best: { damage: undefined, healed: undefined, held: undefined }, helpers: [] });
});
