import { describe, expect, it, test } from 'vitest';
import { dailyBeats, dayLabel, dayNumber, joinDaily, readDaily, streakOn, today } from '../src/data/day';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { FACTIONS, HOUSES } from '../src/data/factions';
import { UNIT_BY_ID } from '../src/data/units';
import { Battle, MAX_CITY, makeRng, type Unit } from '../src/sim/battle';
import { FIELD_RULES, FLAG_NEED, TEAM_RULES, dailyOf, dailySquad, type Daily } from '../src/sim/daily';
import { firstBattleTip } from '../src/sim/tips';

const DAYS = Array.from({ length: 400 }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));
const ALL = DAYS.map(dailyOf);
const withRule = (id: string): Daily => ALL.find((d) => d.rules.some((r) => r.id === id))!;
const start = (d: Daily, seed = 1) => new Battle(d.chapter, makeRng(seed), true, d.perks, d.twist());
const placeAnywhere = (b: Battle, id: string): Unit => {
  b.gold = 9999;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 16; c++) if (!b.whyNot(UNIT_BY_ID[id], c, r)) return b.place(id, c, r)!;
  throw new Error(`không có chỗ đặt ${id}`);
};

describe('thử thách của một ngày', () => {
  it('cùng ngày thì giống hệt nhau', () => {
    for (const day of DAYS.slice(0, 40)) {
      const { twist: a, ...x } = dailyOf(day), { twist: b, ...y } = dailyOf(day);
      expect(x).toEqual(y);
      expect(a().foeHp).toBe(b().foeHp);
    }
  });

  it('ai cũng gặp cùng những đợt quân, dù trận diễn ra khác nhau', () => {
    const waves = (d: Daily, seed: number) => {
      const b = start(d, seed), out = [];
      b.cityHp = 1e9;
      for (let i = 0; i < 60 * 150; i++) { b.step(); if (b.canCall) { out.push(b.upcoming); b.callWave(); } b.rng(); }
      return out;
    };
    for (const d of ALL.slice(0, 3)) {
      const a = waves(d, 1), b = waves(d, 99);
      const n = Math.min(a.length, b.length);
      expect(n).toBeGreaterThan(3);
      expect(a.slice(0, n)).toEqual(b.slice(0, n));
    }
  }, 30_000);

  it('khách mời đủ vai, không trùng, không đứng ở cả hai phía', () => {
    for (const d of ALL) {
      expect(new Set(d.guests).size).toBe(12);
      const roles = d.guests.map((id) => UNIT_BY_ID[id].role);
      expect(['melee', 'ranged', 'support', 'mage'].map((r) => roles.filter((x) => x === r).length), d.day).toEqual([4, 3, 3, 2]);
      const foes = d.faction.endlessBosses.flat();
      expect(d.guests.filter((id) => foes.includes(id))).toEqual([]);
      expect(d.faction.chapters[d.index]).toBe(d.chapter);
      // Đội gợi ý ít người nhất vẫn có người chặn đường và tay dài.
      expect(roles.slice(0, 5).filter((r) => r === 'melee')).toHaveLength(2);
      expect(roles.slice(0, 5)).toContain('ranged');
    }
  });

  it('hôm nào cũng ghép được một liên kết đặc biệt và một lá cờ', () => {
    for (const d of ALL) {
      expect(d.bonds.some((b) => b.special), d.day).toBe(true);
      expect(d.bonds.some((b) => b.id.startsWith('co-')), d.day).toBe(true);
    }
  });

  it('hai ngày liền không trùng phe hay trùng luật, và mọi luật, cả bốn phe đều có lượt', () => {
    ALL.slice(1).forEach((d, i) => {
      expect(d.rules.some((r) => ALL[i].rules.includes(r))).toBe(false);
    });
    expect(new Set(ALL.slice(0, 30).map((d) => d.rules.map((r) => r.id).join())).size).toBe(TEAM_RULES.length * FIELD_RULES.length);
    expect(new Set(ALL.slice(0, 30).map((d) => d.faction.id)).size).toBe(HOUSES.length);
  });
});

describe('luật lạ', () => {
  it('Ít mà tinh: năm người, mạnh hơn', () => {
    const d = withRule('nam');
    expect(d.size).toBe(5);
    expect(dailySquad(d)).toHaveLength(5);
    expect(d.perks.atk).toBeCloseTo(0.25);
  });
  it('Quân doanh trống: không có lính', () => {
    expect(withRule('khonglinh').soldiers).toEqual([]);
    expect(withRule('chieu').soldiers.length).toBeGreaterThan(0);
  });
  it('Vó ngựa: không còn bộ binh, cung binh, thuẫn binh', () => {
    const b = start(withRule('vongua'));
    b.cityHp = 1e9;
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 300; i++) { b.upcoming.forEach((g) => seen.add(g.type)); b.step(); if (b.canCall) b.callWave(); }
    expect(seen).toContain('ky');
    for (const id of ['linh', 'cung', 'thuan']) expect(seen).not.toContain(id);
    for (const id of seen) expect(ENEMY_BY_ID[id]).toBeDefined();
  });
  it('Kho cạn, Kho đầy, Thành nứt, Đường lui xa đổi đúng con số đầu trận', () => {
    const plain = new Battle(FACTIONS[0].chapters[0], makeRng(1), true);
    expect(start(withRule('khocan')).gold).toBe(plain.gold / 2);
    expect(start(withRule('khoday')).gold).toBe(plain.gold + 500);
    expect(withRule('khoday').twist().foeHp).toBe(1.25);
    expect(start(withRule('thanhthung')).maxCity).toBe(MAX_CITY - 8);
    expect(start(withRule('duongxa')).retreatTime).toBe(plain.retreatTime * 2);
  });
  it('máu địch nhân đúng hệ số', () => {
    const c = FACTIONS[1].chapters[3];
    const hpWith = (foeHp: number) => {
      const b = new Battle(c, makeRng(4), true, undefined, { foeHp });
      b.callWave();
      for (let i = 0; i < 120; i++) b.step();
      return b.enemies[0].maxHp;
    };
    expect(hpWith(1.25) / hpWith(1)).toBeCloseTo(1.25);
  });
  it(`Chung cờ: đủ ${FLAG_NEED} người cùng phe thì đánh mạnh hơn`, () => {
    const d = ALL.find((x) => x.bonds.some((b) => b.id.startsWith('co-') && b.members.filter((m) => UNIT_BY_ID[m].atk > 0).length >= FLAG_NEED))!;
    const flag = d.bonds.find((b) => b.id.startsWith('co-'))!;
    const b = start(d);
    flag.members.slice(0, FLAG_NEED).forEach((id, i) => {
      placeAnywhere(b, id);
      expect(b.bonds.some((x) => x.id === flag.id)).toBe(i === FLAG_NEED - 1);
    });
    const plain = new Battle(d.chapter, makeRng(1), true);
    flag.members.slice(0, FLAG_NEED).forEach((id) => placeAnywhere(plain, id));
    expect(plain.bonds.some((x) => x.id === flag.id)).toBe(false);
  });
});

test('đội đã chọn chỉ dùng cho đúng ngày đó, và không vượt số người', () => {
  const [a, b] = ALL;
  const mine = a.guests.slice(-3);
  expect(dailySquad(a, { day: a.day, ids: mine })).toEqual(mine);
  expect(dailySquad(b, { day: a.day, ids: mine })).toEqual(b.guests.slice(0, b.size));
  expect(dailySquad(a, { day: a.day, ids: ['khongco'] })).toEqual(a.guests.slice(0, a.size));
  expect(dailySquad(a, { day: a.day, ids: a.guests })).toHaveLength(a.size);
});

describe('ngày và điểm', () => {
  it('đổi ngày lúc 0 giờ Việt Nam', () => {
    expect(today(Date.UTC(2026, 11, 26, 16, 59, 59))).toBe('2026-12-26');
    expect(today(Date.UTC(2026, 11, 26, 17, 0, 0))).toBe('2026-12-27');
    expect(dayLabel('2027-01-05')).toBe('5/1');
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
  });
  const rec = (day: string, score: number, streak = 1) => ({ day, score, streak });
  it('gộp: cùng ngày lấy mốc cao, ngày liền sau nối chuỗi, bỏ một ngày thì chuỗi về lại', () => {
    expect(joinDaily(rec('2026-12-26', 9, 2), rec('2026-12-26', 5, 4))).toEqual(rec('2026-12-26', 9, 4));
    expect(joinDaily(rec('2026-12-31', 9, 3), rec('2027-01-01', 5))).toEqual(rec('2027-01-01', 5, 4));
    expect(joinDaily(rec('2027-01-01', 5, 4), rec('2026-12-31', 9, 3))).toEqual(rec('2027-01-01', 5, 4));
    expect(joinDaily(rec('2026-12-26', 9, 3), rec('2026-12-28', 5))).toEqual(rec('2026-12-28', 5));
    expect(joinDaily(undefined, undefined)).toBeUndefined();
  });
  it('chỉ báo có gì mới khi thật sự có', () => {
    expect(dailyBeats(rec('2026-12-26', 9), rec('2026-12-26', 9))).toBe(false);
    expect(dailyBeats(rec('2026-12-25', 30), rec('2026-12-26', 9))).toBe(true); // nối thêm chuỗi
    expect(dailyBeats(rec('2026-12-20', 30), rec('2026-12-26', 9))).toBe(false);
    expect(dailyBeats(undefined, undefined)).toBe(false);
  });
  it('chuỗi ngày còn giữ tới hết hôm sau', () => {
    const r = rec('2026-12-26', 9, 3);
    expect(['2026-12-26', '2026-12-27', '2026-12-28'].map((d) => streakOn(r, d))).toEqual([3, 3, 0]);
  });
  it('bỏ dữ liệu sai dạng', () => {
    for (const bad of [null, 5, 'x', {}, rec('26/12/2026', 3), rec('2026-13-40', 3), rec('2026-12-26', 0), rec('2026-12-26', 1.5), rec('2026-12-26', 5000)]) expect(readDaily(bad)).toBeUndefined();
    expect(readDaily({ day: '2026-12-26', score: 7, streak: -2, them: 1 })).toEqual(rec('2026-12-26', 7));
  });
});

test('lời nhắc trận đầu chạy được với mọi phe, kể cả phe không có tướng tay dài', () => {
  for (const f of FACTIONS) {
    const starters = f.starters.map((id) => UNIT_BY_ID[id]);
    const b = new Battle(f.chapters[0], makeRng(1));
    expect(firstBattleTip(starters, b, false), f.id).toMatch(/^Bấm thẻ \S.* rồi đặt/);
    placeAnywhere(b, starters.find((d) => d.role === 'melee' && !d.soldier)!.id);
    expect(firstBattleTip(starters, b, false), f.id).toContain('Cung thủ');
    placeAnywhere(b, starters.find((d) => d.role === 'ranged')!.id);
    expect(firstBattleTip(starters, b, false), f.id).toContain('Bắt đầu');
    for (const wave of [1, 2, 3, 4]) { b.wave = wave; expect(firstBattleTip(starters, b, false)).not.toContain('undefined'); }
  }
});
