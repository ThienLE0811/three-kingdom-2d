import { describe, expect, it } from 'vitest';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { EVENTS, EVENT_BY_ID } from '../src/data/events';
import { FACTIONS, factionOf } from '../src/data/factions';
import { SCENARIOS } from '../src/data/scenarios';
import { SQUAD_SIZE } from '../src/data/squad';
import { RELICS, RELIC_BY_ID, TREK_GOLD, TREK_LENGTH, TREK_LEVELS, TREK_POWER, TREK_REPAIR, TREK_START } from '../src/data/trek';
import { UNIT_BY_ID } from '../src/data/units';
import { MAX_CITY, makeRng } from '../src/sim/battle';
import { accept, bondsAmong, boostText, chapterOf, choicesOf, dealText, depart, flee, foePower, isNew, maxCityOf, newTrek, offersOf, outcomeOf, readTrek, recruits, rulesText, settle, sizeOf, soldiersOf, takeRoad, trekBattle, win, winsOf, withLevel, type Trek } from '../src/sim/trek';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7717 + 3);
const start = (seed: number, level = 1, scenario?: string): Trek => { const t = newTrek(seed, level, FACTIONS[seed % 4].id, scenario); return depart(t, recruits(t).slice(0, 3)); };
/** Từ lúc vừa thắng tới lúc sắp đánh trận kế, lần nào cũng lấy lựa chọn thứ `n`. `stops` ghi lại những chỗ đã dừng. */
function onward(from: Trek, n: number, stops: Trek[] = []): Trek {
  let t = from;
  while (t.reward || t.event || t.roads) {
    stops.push(t);
    if (t.reward) { const o = offersOf(t); t = accept(t, o[n % o.length]); }
    else if (t.event) { const o = choicesOf(t, EVENT_BY_ID[t.event]); t = settle(t, outcomeOf(o[n % o.length])); }
    else t = takeRoad(t, t.roads![n % 2]);
  }
  return t;
}
/** Đi hết chuyến mà lần nào cũng lấy lựa chọn thứ `take`, trả về chuyến đi ở từng chặng. */
function walk(seed: number, take: (stage: number) => number, city = MAX_CITY, level = 1, scenario?: string, stops: Trek[] = []): Trek[] {
  const out = [start(seed, level, scenario)];
  for (;;) {
    const w = win(out[out.length - 1], city);
    if (w.done) return out;
    out.push(onward(w.trek, take(out.length), stops));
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
    expect(withLevel(t, 10).city).toBe(18);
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
    const wall = accept({ ...t, reward: 1, city: 7 }, { kind: 'relic', id: 'daluy' });
    expect([wall.city, maxCityOf(wall)]).toEqual([12, MAX_CITY + 5]);
    for (const r of RELICS) expect(!!r.perks || !!r.mend, r.id).toBe(true);
  });
});

describe('thành', () => {
  it('mang độ bền từ trận này sang trận sau', () => {
    const t = accept(win(start(4), 9).trek, { kind: 'relic', id: 'osao' });
    expect(t.city).toBe(9);
    const b = trekBattle(settle(t, { city: 0 }));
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

describe('kịch bản', () => {
  it('mã không trùng, người dẫn đầu và bảo vật đều có thật, đủ bốn câu kể', () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(10);
    for (const s of SCENARIOS) {
      for (const id of [s.face, ...s.lead]) expect(UNIT_BY_ID[id] && !UNIT_BY_ID[id].soldier, id).toBe(true);
      for (const id of s.relics ?? []) expect(RELIC_BY_ID[id], id).toBeDefined();
      expect(s.lines.every(Boolean) && s.lines.length === 4 && s.tune > 0, s.id).toBe(true);
    }
  });
  it('mỗi kịch bản đi được đủ mười trận, người dẫn đầu luôn còn trong đội, mang không quá số người cho phép', () => {
    for (const s of SCENARIOS) for (const seed of SEEDS.slice(0, 10)) for (const n of [0, 1, 2]) {
      const steps = walk(seed, () => n, 12, 1, s.id);
      expect(steps).toHaveLength(TREK_LENGTH);
      for (const t of steps) {
        expect(s.lead.filter((id) => !t.heroes.includes(id)), s.id).toEqual([]);
        expect(t.squad.length).toBeGreaterThan(0);
        expect(t.squad.length).toBeLessThanOrEqual(sizeOf(t));
        expect(t.squad.filter((id) => !t.heroes.includes(id))).toEqual([]);
        expect([new Set(t.heroes).size, new Set(t.relics).size]).toEqual([t.heroes.length, t.relics.length]);
        expect(t.city).toBeGreaterThanOrEqual(1);
        expect(t.city).toBeLessThanOrEqual(maxCityOf(t));
      }
    }
  });
  it('ba tướng đầu luôn có người chặn đường, dù bỏ chọn ai thì người dẫn đầu vẫn đi', () => {
    for (const s of SCENARIOS) for (const seed of SEEDS) {
      const t = newTrek(seed, 1, 'thuc', s.id), pool = recruits(t);
      expect(new Set(pool).size, s.id).toBe(pool.length);
      expect(pool.slice(0, TREK_START).some((id) => UNIT_BY_ID[id].role === 'melee'), s.id).toBe(true);
      expect(depart(t, pool.slice(-3)).heroes).toEqual(expect.arrayContaining(s.lead));
    }
  });
  it('luật riêng có tác dụng thật', () => {
    const at = (id: string) => start(11, 1, id), won = (id: string, city = 8) => win(at(id), city).trek;
    expect(sizeOf(at('nghindam'))).toBe(5);
    expect(trekBattle(at('nghindam')).perks.atk).toBeCloseTo(0.25);
    expect(trekBattle(at('kyson')).gold).toBe(chapterOf(at('kyson')).gold + TREK_GOLD - 60);
    expect(offersOf(won('phituong')).some((o) => o.kind === 'repair')).toBe(false);
    expect([at('giangdong').city, won('giangdong').city]).toEqual([12, 10]);
    expect(offersOf(won('chieuhien')).map((o) => o.kind)).toEqual(['hero', 'hero', 'hero']);
    expect(soldiersOf(at('khongquan'))).toEqual([]);
    expect(won('tranhba').reward).toBe(2);
    expect([at('cothanh').city, maxCityOf(at('cothanh'))]).toEqual([12, 12]);
    for (const seed of SEEDS.slice(0, 40)) for (const t of walk(seed, () => 1, 20, 1, 'kyson').slice(0, 8)) expect(['thuc', 'nguy']).toContain(factionOf(chapterOf(t)).id);
  });
  it('được chọn hai phần thưởng thì hai lần chọn là hai nhóm khác nhau', () => {
    for (const seed of SEEDS) {
      const first = win(start(seed, 1, 'tranhba'), 20).trek, second = accept(first, offersOf(first)[1]);
      expect([second.reward, second.route]).toEqual([1, first.route]);
      expect(offersOf(second)).not.toEqual(offersOf(first));
    }
  });
});

describe('dọc đường', () => {
  it('trận lẻ gặp chuyện, trận chẵn tới ngã rẽ, trước trận cuối đi thẳng, không gặp lại chuyện cũ', () => {
    for (const seed of SEEDS) {
      const stops: Trek[] = [], steps = walk(seed, (i) => i, 14, 1, undefined, stops);
      const on = stops.filter((t) => !t.reward);
      expect(on.map((t) => t.route.length)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      for (const t of on) {
        expect(!!t.event).toBe(t.route.length % 2 === 1);
        if (t.event) expect(choicesOf(t, EVENT_BY_ID[t.event]).length).toBeGreaterThanOrEqual(2);
        else {
          const [a, b] = t.roads!;
          expect(a.chapter).not.toBe(b.chapter);
          expect([a.boost, b.boost?.picks]).toEqual([undefined, 1]);
        }
      }
      const { seen } = steps.at(-1)!;
      expect([seen.length, new Set(seen).size]).toEqual([4, 4]);
    }
  });
  it('chuyện nào cũng gặp được, lựa chọn nào cũng viết ra được thành câu', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    const met = new Set(SEEDS.flatMap((s) => walk(s, () => 1, 14).at(-1)!.seen));
    expect(EVENTS.filter((e) => !met.has(e.id)).map((e) => e.id)).toEqual([]);
    const t = { ...start(5), city: 12, heroes: recruits(newTrek(5, 1, 'thuc')).slice(0, 6), relics: ['osao'] };
    for (const e of EVENTS) {
      const options = choicesOf(t, e);
      expect(options, e.id).toHaveLength(e.choices.length);
      for (const o of options) expect(dealText(o.deal)).not.toMatch(/undefined|NaN|: \.$/);
    }
  });
  it('thay đổi của một trận chỉ có trong trận ấy', () => {
    const t = settle({ ...start(4), event: 'chienthu' }, { city: 0, next: { foe: 0.2, picks: 1, perks: { gold: 50 } } });
    expect(foePower(t) / foePower({ ...t, boost: undefined })).toBeCloseTo(1.2);
    expect(trekBattle(t).gold).toBe(chapterOf(t).gold + TREK_GOLD + 50);
    const after = win(t, 20).trek;
    expect([after.reward, after.boost]).toEqual([2, undefined]);
    expect(boostText(t.boost!)).toBe('địch mạnh hơn 20%, thêm 50 quân lương đầu trận, thắng thì được chọn 2 phần thưởng');
  });
  it('được thua năm ăn năm thua đã định sẵn từ trước, cả hai bên đều xảy ra', () => {
    const luck = SEEDS.map((s) => { const read = () => choicesOf(start(s), EVENT_BY_ID.miuco)[0].lucky; expect(read()).toBe(read()); return read(); });
    const share = luck.filter(Boolean).length / luck.length;
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });
  it('không có lựa chọn nào làm mất thành hay để người dẫn đầu bỏ đi', () => {
    const t = { ...start(9, 1, 'namman'), city: 2, relics: ['osao'] };
    const full = { ...t, heroes: [...t.heroes, 'quanvu', 'hoangtrung'] };
    for (const e of EVENTS) for (const o of choicesOf(full, e)) {
      expect(full.city + o.deal.city).toBeGreaterThanOrEqual(1);
      expect(full.city + (o.orElse?.city ?? 0)).toBeGreaterThanOrEqual(1);
      expect(['manhhoach', 'chucdung', 'mocloc']).not.toContain(o.deal.lostHero);
    }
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
    expect(foePower(start(3, 10)) / foePower(start(3))).toBeCloseTo(1.36);
    expect(rulesText(10)[0]).toBe('Địch mạnh hơn 36%.');
    expect(rulesText(10).at(-1)).toBe('Lúc lên đường, thành đã mất sẵn 2 độ bền.');
    expect(trekBattle(start(3, 3)).gold).toBe(chapterOf(start(3, 3)).gold + TREK_GOLD - 40);
    expect(offersOf(win(start(3, 5), 4).trek)[2]).toEqual({ kind: 'repair', amount: TREK_REPAIR - 3 });
  });
});

describe('bản lưu', () => {
  it('đọc lại được chuyến đang đi, bỏ qua bản hỏng', () => {
    const t = walk(8, (i) => i)[6];
    expect(readTrek(JSON.parse(JSON.stringify(t)))).toEqual(JSON.parse(JSON.stringify(t)));
    for (const bad of [undefined, null, 3, {}, { ...t, level: 11 }, { ...t, heroes: ['ma'] }, { ...t, route: ['ma'] }, { ...t, relics: ['ma'] }, { ...t, city: 0 }, { ...t, faction: 'ma' }, { ...t, squad: 'a' }, { ...t, heroes: [] }, { ...t, scenario: 'ma' }, { ...t, event: 'ma' }, { ...t, roads: [{ chapter: 'ma' }] }]) expect(readTrek(bad)).toBeUndefined();
  });
  it('đang dừng ở đâu thì mở lại vẫn ở đó', () => {
    const stops: Trek[] = [];
    walk(8, () => 1, 14, 1, 'tranhba', stops);
    for (const t of stops) expect(readTrek(JSON.parse(JSON.stringify(t)))).toEqual(JSON.parse(JSON.stringify(t)));
  });
  it('đọc được bản lưu từ trước khi có kịch bản', () => {
    const { scenario: _, seen: __, ...old } = start(4);
    expect(readTrek({ ...old, reward: true })).toMatchObject({ scenario: 'bonphuong', seen: [], reward: 1, route: old.route });
    expect(readTrek(old)?.reward).toBeUndefined();
  });
  it('lính đi theo là lính của phe lúc lên đường', () => {
    expect(soldiersOf(newTrek(1, 1, 'ngo'))).toContain('hoatienbinh');
    expect(soldiersOf(newTrek(1, 1, 'nguy'))).not.toContain('hoatienbinh');
  });
});
