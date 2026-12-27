import { describe, expect, it, test } from 'vitest';
import { BRANCHES, FORK_LEVEL, branched, type Branch } from '../src/data/branches';
import { FACTIONS, FACTION_BY_ID } from '../src/data/factions';
import type { UnitDef } from '../src/data/types';
import { UNITS, UNIT_BY_ID } from '../src/data/units';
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

const WORDS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu'];
const pct = (n: number) => `${Math.round(n * 100)}%`;
const vi = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Những gì mô tả của một hướng bắt buộc phải nhắc tới, suy ra từ con số thật. */
function mustSay(old: UnitDef, w: Branch): string[][] {
  const out: string[][] = [], set = w.set ?? {};
  const say = (...any: string[]) => out.push(any);
  for (const k of [w.atk, w.hp, set.hit]) if (k) say(pct(Math.abs(k - 1)), `gấp ${vi(k)} lần`);
  if (set.vsBoss) say(`chủ tướng đau thêm ${pct(set.vsBoss)}`);
  if (set.lifesteal) say(`${pct(set.lifesteal)} sát thương gây ra`);
  if (set.crit) say(old.crit ? `từ ${pct(old.crit)} lên ${pct(set.crit)}` : `${pct(set.crit)} cơ hội chí mạng`);
  if (set.block) say(set.block === old.block + 1 && !w.hp ? 'chặn thêm một tên' : `Chặn ${WORDS[set.block]} tên thay vì ${WORDS[old.block]}`);
  if (set.targets) say(`${WORDS[set.targets]} tên`, `${WORDS[set.targets]} mục tiêu`);
  if (set.attack === 'multi') say('ba mục tiêu', 'ba kẻ khỏe nhất');
  if (set.rage) say(`${pct(set.rage)} thay vì ${pct(old.rage!)}`);
  if (set.execute) say(`${pct(set.execute)} máu thay vì ${pct(old.execute!)}`);
  if (set.growth) say(`${pct(set.growth)} thay vì ${pct(old.growth!)}`, `${pct(set.growth)} sát thương thay vì ${pct(old.growth!)}`);
  if (set.lastStand) say(`${set.lastStand} giây thay vì ${old.lastStand}`);
  if (set.loot) say(`${set.loot} quân lương thay vì ${old.loot}`);
  if (set.mend) say(`${pct(set.mend)} sát thương thay vì ${pct(old.mend!)}`);
  if (set.income) say(old.income ? `${set.income.gold} quân lương thay vì ${old.income.gold}` : `${set.income.gold} quân lương, mỗi cấp thêm ${set.income.perLevel}`);
  if (set.interval) say(`nhanh hơn ${Math.round((old.interval / set.interval - 1) * 10) * 10}%`);
  if (set.blast) say(set.blast / BLAST[old.attack]! > 1.45 ? 'gấp rưỡi' : '?', 'hơn một nửa');
  if (set.bonusVs) say(`gấp ${vi(set.bonusVs.mul)} lần thay vì ${vi(old.bonusVs!.mul)}`);
  if (set.cover) say(`trong ${vi(set.cover.range)} ô`);
  if (set.cover) say(`${pct(set.cover.part)} sát thương`);
  if (set.onHit) for (const k of ['slow', 'chance'] as const) if (set.onHit[k] && set.onHit[k] !== old.onHit?.[k]) say(pct(set.onHit[k]));
  if (set.onHit?.burn) say(`gấp ${set.onHit.burn / old.onHit!.burn! === 2 ? 'đôi' : '?'}`);
  if (set.aura) for (const k of ['atk', 'speed', 'guard', 'slow', 'haste'] as const) {
    if (set.aura[k] !== old.aura?.[k]) say(pct(set.aura[k] ?? 0));
    if (set.aura[k] !== old.aura?.[k] && old.aura?.[k]) say(pct(old.aura[k]));
  }
  if (set.aura && set.aura.range && set.aura.range !== old.aura?.range) say(`${vi(set.aura.range)} ô`);
  if (set.range && !set.aura) say(`thêm ${vi(set.range - old.range)} ô`, set.range - old.range === 0.5 ? 'nửa ô' : '?', 'rộng hơn', 'Mỗi nhát trúng ba tên');
  if (w.skill?.cooldown) say(`${w.skill.cooldown} giây thay vì ${old.skill!.cooldown}`);
  if (w.skill && 'power' in w.skill) say(`Tuyệt kỹ mạnh thêm ${pct(w.skill.power - 1)}`, `tuyệt kỹ mạnh thêm ${pct(w.skill.power - 1)}`);
  return out;
}
const BLAST: Partial<Record<UnitDef['attack'], number>> = { fire: 1, ice: 0.9, poison: 0.8 };
const all = Object.entries(BRANCHES).flatMap(([id, ways]) => ways.map((w) => ({ id, w, old: UNIT_BY_ID[id] })));

describe('dữ liệu rẽ nhánh', () => {
  it('tướng nào cũng có hai hướng, tên hướng không trùng', () => {
    expect(Object.keys(BRANCHES).sort()).toEqual(UNITS.filter((u) => !u.soldier).map((u) => u.id).sort());
    const names = all.map((x) => x.w.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  it('mọi con số trong mô tả khớp với số thật', () => {
    const wrong = all.flatMap(({ id, w, old }) => mustSay(old, w).filter((any) => !any.some((t) => w.desc.includes(t))).map((any) => `${id}, ${w.name}: thiếu "${any.join('" hoặc "')}"`));
    expect(wrong).toEqual([]);
  });

  it('hướng nào cũng có thay đổi, và những khả năng ghép vào phải hợp kiểu đánh', () => {
    for (const { id, w, old } of all) {
      const now = branched(old, BRANCHES[id].indexOf(w) as 0 | 1);
      expect(w.atk || w.hp || w.set || w.skill, w.name).toBeTruthy();
      if (w.set?.blast) expect(Object.keys(BLAST), w.name).toContain(now.attack);
      // Chí mạng, hút máu, xuyên giáp chỉ có ở đòn chém và bắn.
      if (w.set?.crit || w.set?.lifesteal || w.set?.pierce || w.set?.execute || w.set?.loot) expect(['slash', 'cleave', 'arrow', 'multi'], w.name).toContain(now.attack);
      if (w.set?.targets) expect(['cleave', 'multi', 'chain', 'lightning', 'mirror', 'petal'], w.name).toContain(now.attack);
      expect(now.role).toBe(old.role);
    }
  });

  it('mô tả tuyệt kỹ mạnh thêm: chỉ đổi đúng con số sát thương', () => {
    for (const { w, old } of all) {
      if (!w.skill || !('power' in w.skill)) continue;
      const { power } = w.skill, first = Number(/(\d+)% sát thương/.exec(old.skill!.desc)![1]);
      expect(w.skill.desc, w.name).toBe(old.skill!.desc.replace(`${first}% sát thương`, `${Math.round(first * power)}% sát thương`));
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

  it('lính và trận không có rẽ nhánh thì nâng cấp như cũ', () => {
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
  const SHARP = ['atk', 'attack', 'hit', 'vsBoss', 'targets', 'range', 'blast', 'interval', 'pierce', 'crit', 'bonusVs', 'onHit', 'lifesteal'];
  /** Tuyệt kỹ của họ còn khống chế địch hay giúp đồng đội, nên một hướng hơn ở chỗ đó chứ không ở sát thương. */
  const TRICKY = ['giacatluong', 'tuanuc', 'nhactien', 'quachgia', 'giahu', 'chunghoi', 'lukhang', 'trancung', 'tuthinh'];
  const fighters = Object.keys(BRANCHES).filter((id) => UNIT_BY_ID[id].atk > 0 && !TRICKY.includes(id) && !['heal', 'mirror'].includes(UNIT_BY_ID[id].attack)
    && BRANCHES[id].every((w) => !w.hp && Object.keys(w.set ?? {}).every((k) => SHARP.includes(k))) && !UNIT_BY_ID[id].aura);
  test.each(fighters)('%s: hướng nào cũng có lúc hơn hướng kia', (id) => {
    const at = (type: string, n: number, gap?: number) => damage(id, 0, type, n, gap) / damage(id, 1, type, n, gap);
    // Đám dày, đám rải rộng, một lính khiên, một chủ tướng.
    const ratios = [at('linh', 6), at('linh', 9, 0.7), at('thuan', 1), at('quanhoi', 1)];
    expect(Math.max(...ratios), ratios.join()).toBeGreaterThan(1.05);
    expect(Math.min(...ratios), ratios.join()).toBeLessThan(0.95);
  });
});

test.each(FACTIONS.flatMap((f) => [2, 8, 14, 24].filter((i) => i < f.chapters.length).map((i) => [f.name, i, f] as const)))('%s trận %i: chọn toàn hướng thứ hai vẫn thắng được', (_, i, faction) => {
  expect([1, 2, 3].some((seed) => playChapter(i, seed, { faction, fork: 1, upgraded: i >= 10 ? 1 : 0 }).stars >= 2)).toBe(true);
}, 30_000);
