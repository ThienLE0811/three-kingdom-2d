import { describe, expect, it } from 'vitest';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { FACTIONS, factionOf } from '../src/data/factions';
import { SQUAD_SIZE } from '../src/data/squad';
import { RELICS, TREK_GOLD, TREK_LENGTH, TREK_LEVELS, TREK_POWER, TREK_REPAIR, TREK_START } from '../src/data/trek';
import { UNIT_BY_ID } from '../src/data/units';
import { MAX_CITY, makeRng } from '../src/sim/battle';
import { accept, bondsAmong, chapterOf, depart, flee, foePower, isNew, maxCityOf, newTrek, offersOf, readTrek, recruits, rulesText, soldiersOf, trekBattle, win, winsOf, withLevel, type Trek } from '../src/sim/trek';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7717 + 3);
const start = (seed: number, level = 1): Trek => { const t = newTrek(seed, level, FACTIONS[seed % 4].id); return depart(t, recruits(t).slice(0, 3)); };
/** Đi hết chuyến mà lần nào cũng nhận phần thưởng thứ `take`, trả về chuyến đi ở từng chặng. */
function walk(seed: number, take: (stage: number) => number, city = MAX_CITY, level = 1): Trek[] {
  const out = [start(seed, level)];
  for (;;) {
    const w = win(out[out.length - 1], city);
    if (w.done) return out;
    const offers = offersOf(w.trek);
    out.push(accept(w.trek, offers[take(out.length) % offers.length]));
  }
}

describe('lên đường', () => {
  it('có tám tướng khác nhau để chọn, đủ người chặn đường, và ba người đầu tạo được liên kết đặc biệt', () => {
    for (const seed of SEEDS) {
      const pool = recruits(newTrek(seed, 1, 'thuc'));
      expect(new Set(pool).size).toBe(8);
      expect(pool.every((id) => UNIT_BY_ID[id] && !UNIT_BY_ID[id].soldier)).toBe(true);
      expect(pool.filter((id) => UNIT_BY_ID[id].role === 'melee').length).toBeGreaterThanOrEqual(3);
      expect(pool.slice(0, TREK_START).some((id) => UNIT_BY_ID[id].role === 'melee')).toBe(true);
      expect(bondsAmong(pool.slice(0, TREK_START)).some((b) => b.special), String(seed)).toBe(true);
    }
  });
  it('đổi mức thì nhóm tướng vẫn như cũ', () => {
    const t = newTrek(5, 1, 'ngo');
    expect(recruits(withLevel(t, 10))).toEqual(recruits(t));
    expect(withLevel(t, 10).city).toBe(15);
  });
  it('chỉ nhận tướng trong nhóm, tối đa ba người', () => {
    const t = newTrek(9, 1, 'ngo'), pool = recruits(t);
    expect(depart(t, [...pool, 'ma']).heroes).toHaveLength(TREK_START);
    expect(isNew(t)).toBe(true);
    expect(isNew(depart(t, pool.slice(0, 3)))).toBe(false);
  });
});

describe('đường đi', () => {
  it('đủ mười trận, không lặp địa danh, càng về sau càng là trận cuối của các phe, không gặp người trong đội ở phía địch', () => {
    for (const seed of SEEDS) {
      const steps = walk(seed, (i) => (i % 3 === 1 ? 1 : 0));
      expect(steps).toHaveLength(TREK_LENGTH);
      const maps = steps.map(chapterOf);
      expect(new Set(maps.map((c) => c.place)).size).toBe(TREK_LENGTH);
      const at = maps.map((c) => factionOf(c).chapters.indexOf(c));
      at.forEach((n, i) => { if (i) expect(n).toBeGreaterThanOrEqual(at[i - 1] - 3); });
      expect(at[0]).toBeLessThan(3);
      expect(at[9]).toBeGreaterThanOrEqual(22);
      steps.forEach((t, i) => {
        const bosses = maps[i].waves.flat().map((g) => g.type).filter((id) => ENEMY_BY_ID[id].boss);
        expect(bosses.filter((id) => t.heroes.includes(id))).toEqual([]);
      });
    }
  });
  it('các chuyến khác nhau đi qua cả bốn phe', () => {
    expect(new Set(SEEDS.flatMap((s) => walk(s, () => 1).map((t) => factionOf(chapterOf(t)).id))).size).toBe(4);
  });
  it('cùng hạt giống và cùng lựa chọn thì giống hệt nhau, nên mở lại trang không bốc lại được', () => {
    for (const seed of SEEDS.slice(0, 20)) expect(JSON.parse(JSON.stringify(walk(seed, (i) => i)))).toEqual(JSON.parse(JSON.stringify(walk(seed, (i) => i))));
  });
});

describe('phần thưởng', () => {
  const won = (city: number, level = 1) => win(start(11, level), city).trek;
  it('thành sứt mẻ: một tướng, một bảo vật, sửa thành', () => {
    const t = won(6), offers = offersOf(t);
    expect(offers.map((o) => o.kind)).toEqual(['hero', 'relic', 'repair']);
    expect(accept(t, offers[2]).city).toBe(6 + TREK_REPAIR);
    expect(accept(won(15), offersOf(won(15))[2]).city).toBe(MAX_CITY);
  });
  it('thành còn tốt: có hai tướng khác vai để chọn', () => {
    for (const seed of SEEDS) {
      const [a, r, b] = offersOf(win(start(seed), MAX_CITY).trek);
      if (a.kind !== 'hero' || b.kind !== 'hero') throw new Error('phải là tướng');
      expect(r.kind).toBe('relic');
      expect(UNIT_BY_ID[a.id].role).not.toBe(UNIT_BY_ID[b.id].role);
    }
  });
  it('không mời lại tướng hay bảo vật đã có, tướng mới tự vào đội khi còn chỗ', () => {
    for (const seed of SEEDS) for (const take of [0, 1]) {
      const end = walk(seed, () => take).at(-1)!;
      expect(new Set(end.heroes).size).toBe(end.heroes.length);
      expect(new Set(end.relics).size).toBe(end.relics.length);
      expect(end.squad).toHaveLength(Math.min(SQUAD_SIZE, end.heroes.length));
    }
  });
  it('trước trận cuối không mời Đội thợ mộc, vì chẳng còn trận nào để sửa', () => {
    for (const seed of SEEDS) {
      const ninth = win(walk(seed, () => 0)[8], 20).trek;
      expect(ninth.route).toHaveLength(9);
      expect(offersOf(ninth)).not.toContainEqual({ kind: 'relic', id: 'thomoc' });
    }
  });
  it('bảo vật có tác dụng thật', () => {
    const t = start(11), plain = trekBattle(t, makeRng(1));
    const having = (...relics: string[]) => ({ ...t, relics });
    expect(trekBattle(having('osao'), makeRng(1)).gold).toBe(plain.gold + 120);
    expect(trekBattle(having('thanhcong'), makeRng(1)).perks.atk).toBeCloseTo(0.12);
    expect(win(having('thomoc'), 10).trek.city).toBe(12);
    const wall = accept({ ...t, reward: true, city: 7 }, { kind: 'relic', id: 'daluy' });
    expect([wall.city, maxCityOf(wall)]).toEqual([12, MAX_CITY + 5]);
    for (const r of RELICS) expect(!!r.perks || !!r.mend, r.id).toBe(true);
  });
});

describe('thành', () => {
  it('mang độ bền từ trận này sang trận sau', () => {
    const t = accept(win(start(4), 9).trek, { kind: 'relic', id: 'osao' });
    const b = trekBattle(t);
    expect([b.cityHp, b.maxCity]).toEqual([9, MAX_CITY]);
  });
  it('bỏ dở thì mất thêm một ít nhưng không hết chuyến', () => {
    const t = { ...start(4), city: 9, fighting: true };
    expect(flee(t)).toMatchObject({ city: 7, route: t.route });
    expect(flee(t).fighting).toBeFalsy();
    expect(flee({ ...t, city: 1 }).city).toBe(1);
  });
  it('đếm đúng số trận đã thắng', () => {
    const t = start(4);
    expect([winsOf(t), winsOf(win(t, 20).trek), winsOf(newTrek(1, 1, 'thuc'))]).toEqual([0, 1, 0]);
  });
});

describe('mức khó', () => {
  it('mức sau giữ mọi luật của mức trước', () => {
    expect(TREK_POWER).toHaveLength(TREK_LENGTH);
    expect(rulesText(1)).toEqual([]);
    for (let l = 2; l <= TREK_LEVELS; l++) {
      expect(foePower(start(3, l))).toBeGreaterThanOrEqual(foePower(start(3, l - 1)));
      expect(rulesText(l)).not.toEqual(rulesText(l - 1));
    }
    expect(foePower(start(3, 10)) / foePower(start(3))).toBeCloseTo(1.4);
    expect(rulesText(10)[0]).toBe('Địch mạnh hơn 40%.');
    expect(rulesText(10).at(-1)).toBe('Lúc lên đường, thành chỉ còn 15 độ bền.');
    expect(trekBattle(start(3, 3)).gold).toBe(chapterOf(start(3, 3)).gold + TREK_GOLD - 40);
    expect(offersOf(win(start(3, 5), 4).trek)[2]).toEqual({ kind: 'repair', amount: TREK_REPAIR - 3 });
  });
});

describe('bản lưu', () => {
  it('đọc lại được chuyến đang đi, bỏ qua bản hỏng', () => {
    const t = walk(8, (i) => i)[6];
    expect(readTrek(JSON.parse(JSON.stringify(t)))).toEqual(JSON.parse(JSON.stringify(t)));
    for (const bad of [undefined, null, 3, {}, { ...t, level: 11 }, { ...t, heroes: ['ma'] }, { ...t, route: ['ma'] }, { ...t, relics: ['ma'] }, { ...t, city: 0 }, { ...t, faction: 'ma' }, { ...t, squad: 'a' }, { ...t, heroes: [] }]) expect(readTrek(bad)).toBeUndefined();
  });
  it('lính đi theo là lính của phe lúc lên đường', () => {
    expect(soldiersOf(newTrek(1, 1, 'ngo'))).toContain('hoatienbinh');
    expect(soldiersOf(newTrek(1, 1, 'nguy'))).not.toContain('hoatienbinh');
  });
});
