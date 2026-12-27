import { describe, expect, it, test } from 'vitest';
import { BRANCHES, FORK_LEVEL, branched } from '../src/data/branches';
import { FACTIONS, FACTION_BY_ID, rosterOf } from '../src/data/factions';
import { UNIT_BY_ID } from '../src/data/units';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { dailyOf } from '../src/sim/daily';
import { depart, newTrek, recruits, trekBattle } from '../src/sim/trek';
import { playChapter } from './bot';

const thuc = FACTION_BY_ID.thuc;
function fresh(forks = true): Battle {
  const b = new Battle(thuc.chapters[0], makeRng(1), false, undefined, { forks });
  b.gold = 1e6;
  return b;
}
function put(b: Battle, id: string): Unit {
  for (let c = 5; c < 14; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}
/** Tướng đã lên cấp rẽ nhánh. `pick` bỏ trống là trận không có rẽ nhánh. */
function grown(id: string, pick?: 0 | 1): [Battle, Unit] {
  const b = fresh(pick !== undefined), u = put(b, id);
  while (u.level < FORK_LEVEL) if (!b.upgrade(u, pick)) throw Error(id);
  return [b, u];
}
function foes(b: Battle, u: Unit, type: string, n: number, gap = 0.45): Enemy[] {
  return Array.from({ length: n }, (_, k) => {
    const e = b.spawnEnemy(type, b.lanes[0], 1);
    Object.assign(e, { hp: 1e9, maxHp: 1e5, stun: 1e9, x: u.x + 0.3 + (k % 3) * gap, y: u.y + Math.floor(k / 3) * (gap + 0.05) });
    return e;
  });
}
function damage(id: string, pick: 0 | 1 | undefined, type: string, n: number, gap?: number): number {
  const [b, u] = grown(id, pick);
  b.autoSkill = true;
  u.hp = u.maxHp * 0.6;
  // Giữ địch đứng yên, để chiêu đẩy lùi không làm phép đo hụt.
  const list = foes(b, u, type, n, gap).map((e) => ({ e, x: e.x, y: e.y }));
  for (let i = 0; i < 40 * 60; i++) {
    for (const { e, x, y } of list) Object.assign(e, { x, y, d: 1, stun: 9 });
    b.step();
    b.events.length = 0;
  }
  return b.tallies.get(id)!.damage;
}

describe('dữ liệu rẽ nhánh', () => {
  it('phe có rẽ nhánh thì tướng nào cũng có hai hướng khác tên', () => {
    expect(FACTIONS.filter((f) => f.forks).map((f) => f.id)).toEqual(['thuc']);
    const generals = rosterOf(thuc).filter((id) => !UNIT_BY_ID[id].soldier);
    expect(Object.keys(BRANCHES).sort()).toEqual([...generals].sort());
    const names = Object.values(BRANCHES).flat().map((w) => w.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('phần trăm và số giây trong mô tả tuyệt kỹ khớp với số thật', () => {
    for (const [id, ways] of Object.entries(BRANCHES)) for (const w of ways) {
      const old = UNIT_BY_ID[id].skill!;
      if (!w.skill) continue;
      const first = Number(/(\d+)% sát thương/.exec(old.desc)![1]);
      expect(w.skill.desc, w.name).toContain(`${Math.round(first * (w.skill.power ?? 1))}% sát thương`);
      if (w.skill.cooldown) expect(w.desc, w.name).toContain(`${w.skill.cooldown} giây thay vì ${old.cooldown}`);
      if (w.skill.power) expect(w.desc, w.name).toContain(`${Math.round((w.skill.power - 1) * 100)}%`);
    }
  });

  it('phần trăm sát thương và máu trong mô tả khớp với số thật', () => {
    for (const w of Object.values(BRANCHES).flat()) {
      for (const k of [w.atk, w.hp, w.set?.hit]) {
        if (!k) continue;
        const pct = `${Math.round(Math.abs(k - 1) * 100)}%`;
        expect(w.desc.includes(pct) || w.desc.includes(`gấp ${String(k).replace('.', ',')} lần`), `${w.name}: ${pct}`).toBe(true);
      }
      if (w.set?.vsBoss) expect(w.desc, w.name).toContain(`thêm ${Math.round(w.set.vsBoss * 100)}%`);
      if (w.set?.lifesteal) expect(w.desc, w.name).toContain(`${Math.round(w.set.lifesteal * 100)}%`);
    }
  });
});

describe('chọn hướng', () => {
  it('tới chỗ rẽ mà chưa chọn thì không nâng, không mất quân lương', () => {
    const b = fresh(), u = put(b, 'quanvu');
    expect(b.atFork(u)).toBe(false);
    b.upgrade(u);
    expect(b.atFork(u)).toBe(true);
    const { gold } = b;
    expect(b.upgrade(u)).toBe(false);
    expect([b.gold, u.level]).toEqual([gold, 2]);
    expect(b.upgrade(u, 1)).toBe(true);
    expect([u.level, u.path, u.def.attack]).toEqual([3, 1, 'slash']);
    expect(b.atFork(u)).toBe(false);
    expect(b.upgrade(u, 0)).toBe(true);
    expect([u.level, u.path]).toEqual([4, 1]);
  });

  it('không đụng tới bản gốc: đặt lại từ đầu thì được chọn lại, liên kết và số lượng vẫn đúng', () => {
    const [b, u] = grown('truongphi', 0);
    put(b, 'quanvu'); put(b, 'luubi');
    expect(b.bonds.map((x) => x.id)).toContain('daovien');
    expect(b.place('truongphi', 0, 0)).toBeNull();
    b.sell(u);
    const again = put(b, 'truongphi');
    expect([again.def.block, again.path, again.level]).toEqual([3, undefined, 1]);
  });

  it('lính và phe chưa có rẽ nhánh thì nâng cấp như cũ', () => {
    const b = fresh(), s = put(b, 'daobinh');
    b.upgrade(s);
    expect(b.atFork(s)).toBe(false);
    expect(b.upgrade(s)).toBe(true);
    const old = fresh(false), u = put(old, 'quanvu');
    old.upgrade(u);
    expect(old.upgrade(u)).toBe(true);
    expect(u.def).toBe(UNIT_BY_ID.quanvu);
  });

  it('viễn chinh và thử thách ngày không có rẽ nhánh', () => {
    const t = newTrek(3, 1, 'thuc');
    expect(trekBattle(depart(t, recruits(t).slice(0, 3)))['twist'].forks).toBeFalsy();
    expect(dailyOf('2026-12-28').twist().forks).toBeFalsy();
  });
});

describe('tác dụng', () => {
  it('chặn thêm người, thêm máu, máu đang có tăng theo', () => {
    const [b, u] = grown('truongphi', 0), [, plain] = grown('truongphi');
    expect(b.blockOf(u)).toBe(5);
    expect(u.maxHp).toBeCloseTo(plain.maxHp * 1.3);
    expect(u.hp).toBeCloseTo(u.maxHp);
  });

  it('sét lan qua năm tên, liên hoàn trúng bốn tên', () => {
    for (const [id, n] of [['giacatluong', 5], ['bangthong', 4]] as const) {
      const [b, u] = grown(id, 0), list = foes(b, u, 'linh', 6);
      b['attack'](u);
      expect(list.filter((e) => e.hp < 1e9), id).toHaveLength(n);
    }
  });

  it('đau thêm với chủ tướng cả ở đòn thường lẫn tuyệt kỹ, không đau thêm với lính', () => {
    for (const [type, k] of [['quanhoi', 1.5], ['linh', 1]] as const) {
      const hit = (pick?: 0 | 1) => {
        const [b, u] = grown('hoangtrung', pick), [e] = foes(b, u, type, 1);
        u.skillCd = 0;
        b.castSkill(u);
        for (const s of b.shots) s.land(s);
        return 1e9 - e.hp;
      };
      expect(hit(0) / hit(), type).toBeCloseTo(k);
    }
  });

  it('sức tuyệt kỹ chỉ tăng cho tuyệt kỹ', () => {
    const [b, u] = grown('quanvu', 0), [e] = foes(b, u, 'linh', 1);
    const normal = b.attackOf(u);
    u.skillCd = 0;
    b.castSkill(u);
    expect(1e9 - e.hp).toBeCloseTo(normal * 3.5 * 1.2 / (1 + e.def.armor / 100), 2);
    expect(b.attackOf(u)).toBe(normal);
  });

  // Hai hướng cùng là đánh thì mỗi hướng phải hơn hướng kia ở một mặt.
  const fighters = Object.keys(BRANCHES).filter((id) => BRANCHES[id].every((_, i) => {
    const d = branched(UNIT_BY_ID[id], i as 0 | 1);
    return d.atk > 0 && d.attack !== 'heal' && !d.income && !d.cover && d.block <= UNIT_BY_ID[id].block && !(d.aura && d.aura.haste);
  }));
  test.each(fighters)('%s: hướng nào cũng có lúc hơn hướng kia', (id) => {
    const at = (type: string, n: number, gap?: number) => damage(id, 0, type, n, gap) / damage(id, 1, type, n, gap);
    // Đám dày, đám rải rộng, một lính khiên, một chủ tướng.
    const ratios = [at('linh', 6), at('linh', 9, 0.7), at('thuan', 1), at('quanhoi', 1)];
    // Hướng sau của Gia Cát Lượng hơn ở chỗ làm chậm, không phải ở sát thương.
    if (id === 'giacatluong') return expect(ratios[0]).toBeGreaterThan(1.05);
    expect(Math.max(...ratios), ratios.join()).toBeGreaterThan(1.05);
    expect(Math.min(...ratios), ratios.join()).toBeLessThan(0.95);
  });
});

test.each([2, 8, 14, 20, 24])('Thục trận %i: chọn toàn hướng thứ hai vẫn thắng được', (i) => {
  expect([1, 2, 3].some((seed) => playChapter(i, seed, { fork: 1, upgraded: i >= 10 ? 1 : 0 }).stars >= 2)).toBe(true);
}, 30_000);
