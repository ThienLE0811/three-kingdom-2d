import { describe, expect, it, test } from 'vitest';
import { BRANCHES, FORK_LEVEL } from '../src/data/branches';
import { FACTIONS, FACTION_BY_ID, HOUSES, HOUSE_BONDS, HOUSE_UNITS, bondsOf, rosterOf } from '../src/data/factions';
import { HAU_UNITS } from '../src/data/units-hau';
import { BONDS, UNITS, UNIT_BY_ID } from '../src/data/units';
import { Battle, makeRng, type Enemy, type Unit } from '../src/sim/battle';
import { dailyOf } from '../src/sim/daily';
import { depart, newTrek, offersOf, recruits } from '../src/sim/trek';

const NEW = HAU_UNITS.map((u) => u.id);

function fresh(autoSkill = false, forks = false): Battle {
  const b = new Battle(FACTION_BY_ID.thuc.chapters[0], makeRng(1), false, undefined, { forks });
  b.gold = 1e5;
  b.autoSkill = autoSkill;
  return b;
}
function put(b: Battle, id: string): Unit {
  for (let c = 5; c < 14; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}
/** Địch đứng yên ngay cạnh tướng. */
function pin(b: Battle, u: Unit, type: string, n: number): Enemy[] {
  return Array.from({ length: n }, () => {
    const e = b.spawnEnemy(type, b.lanes[0], 1);
    e.hp = 1e9;
    e.maxHp = 3000;
    return e;
  });
}
function damage(id: string, type: string, n: number, sec = 90, pick?: 0 | 1): number {
  const b = fresh(true, pick !== undefined), u = put(b, id);
  if (pick !== undefined) while (u.level < FORK_LEVEL) if (!b.upgrade(u, pick)) throw Error(id);
  const foes = pin(b, u, type, n);
  for (let i = 0; i < sec * 60; i++) {
    for (const e of foes) { e.stun = 9; e.charm = 0; e.d = 1; e.x = u.x + 0.3; e.y = u.y; }
    b.step();
    b.events.length = 0;
  }
  return foes.reduce((s, e) => s + 1e9 - e.hp, 0) / sec;
}

describe('phe Hậu Thế', () => {
  const hau = FACTION_BY_ID.hau;

  it('chỉ có lớp tướng đời sau, do Thủy Kính dẫn đầu', () => {
    expect(hau.lord).toBe('thuykinh');
    const elders = ['quanvu', 'truongphi', 'trieuvan', 'luubi', 'giacatluong', 'taothao', 'tumay', 'tonquyen', 'lubu', 'chudu'];
    expect(rosterOf(hau).filter((id) => elders.includes(id))).toEqual([]);
    for (const id of NEW) expect(rosterOf(hau), id).toContain(id);
  });

  it('không làm đổi viễn chinh và thử thách ngày', () => {
    expect(HOUSES.map((f) => f.id)).toEqual(['nguy', 'thuc', 'ngo', 'quan']);
    expect(HOUSE_UNITS.filter((u) => NEW.includes(u.id))).toEqual([]);
    for (const b of HOUSE_BONDS) expect(b.members.filter((m) => NEW.includes(m)), b.id).toEqual([]);
    for (let i = 0; i < 60; i++) {
      const d = dailyOf(new Date(Date.UTC(2026, 11, 27 + i)).toISOString().slice(0, 10));
      expect(d.faction.id).not.toBe('hau');
      expect(d.guests.filter((id) => NEW.includes(id))).toEqual([]);
    }
    for (let seed = 1; seed <= 60; seed++) {
      const t = newTrek(seed, 1, FACTIONS[seed % 5].id), pool = recruits(t);
      expect(pool.filter((id) => NEW.includes(id))).toEqual([]);
      const gone = depart(t, pool.slice(0, 3));
      if (gone.reward) for (const o of offersOf(gone)) expect(o.kind === 'hero' && NEW.includes(o.id)).toBe(false);
    }
  });

  it('liên kết mới không tự bật ở phe khác', () => {
    const fresh = BONDS.filter((b) => b.members.some((m) => NEW.includes(m)));
    expect(fresh.length).toBeGreaterThan(0);
    for (const b of fresh) {
      expect(bondsOf(hau), b.id).toContain(b);
      expect(b.members.filter((m) => !NEW.includes(m)).length, b.id).toBeLessThan(b.need);
    }
  });
});

describe('Thủy Kính', () => {
  it('đòn thường vừa đánh vừa làm chậm', () => {
    const b = fresh(), u = put(b, 'thuykinh'), [e] = pin(b, u, 'linh', 1);
    e.x = u.x + 0.5; e.y = u.y;
    b['attack'](u);
    for (const s of b.shots) s.land(s);
    expect(e.hp).toBeLessThan(1e9);
    expect(e.slow).toBeCloseTo(UNIT_BY_ID.thuykinh.onHit!.slow!);
  });

  it('chữa đồng đội bị thương, kể cả khi không có địch trong tầm', () => {
    const b = fresh(), u = put(b, 'thuykinh'), ally = put(b, 'khuongduy');
    ally.x = u.x + 1; ally.y = u.y;
    ally.hp = 100;
    b.callWave();
    for (let i = 0; i < 120; i++) b.step();
    expect(ally.hp).toBeGreaterThan(130);
  });

  test.each([['linh', 1], ['linh', 6], ['thuan', 1], ['thuan', 6]] as const)('gây sát thương cao nhất game: %s x%i', (type, n) => {
    const top = damage('thuykinh', type, n);
    for (const u of UNITS) {
      if (u.soldier || !u.atk || u.attack === 'heal' || u.id === 'thuykinh') continue;
      expect(damage(u.id, type, n), u.id).toBeLessThan(top);
    }
  }, 60_000);

  test.each([['linh', 1], ['linh', 6], ['thuan', 1], ['thuan', 6], ['quanhoi', 1]] as const)('rẽ nhánh rồi vẫn cao nhất: %s x%i', (type, n) => {
    const boss = type === 'quanhoi';
    // Đánh chủ tướng thì hướng sau mới là hướng đứng đầu.
    const top = Math.min(...(boss ? [1] as const : [0, 1] as const).map((p) => damage('thuykinh', type, n, 45, p)));
    const over = Object.keys(BRANCHES).filter((id) => id !== 'thuykinh' && UNIT_BY_ID[id].atk && UNIT_BY_ID[id].attack !== 'heal')
      .flatMap((id) => ([0, 1] as const).map((p) => [id, p, Math.round(damage(id, type, n, 45, p))] as const)).filter((x) => x[2] >= top);
    expect(over, String(Math.round(top))).toEqual([]);
  }, 60_000);
});

test.each(NEW)('tuyệt kỹ của %s không bị phí khi chưa có địch, và dùng được khi có địch', (id) => {
  const b = fresh(true), u = put(b, id);
  u.skillCd = 0;
  for (let i = 0; i < 30; i++) b.step();
  expect(u.skillCd).toBeLessThanOrEqual(0);
  const foes = pin(b, u, 'linh', 3);
  for (let i = 0; i < 90 && u.skillCd <= 0; i++) { for (const e of foes) { e.d = 1; e.x = u.x + 0.5; e.y = u.y; e.stun = 9; } b.step(); }
  expect(u.skillCd).toBeGreaterThan(0);
});
