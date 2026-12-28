import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATS } from '../src/data/feats';
import { HOUSES, rosterOf } from '../src/data/factions';
import { PRICES, STAGE_RULES } from '../src/data/league';
import { UNIT_BY_ID } from '../src/data/units';
import { WEEK_BUDGETS, WEEK_LENGTH, joinWeek, readWeek, readWeekScore, weekBeats, weekLabel, weekNumber, weekOf, weekScore, weekScoreBeats } from '../src/data/week';
import { WEEKS } from '../src/data/weeks';
import { HOME, LEAGUE_HEROES, barOf, problemOf, suggest } from '../src/sim/league';
import { weekPlan, weekSquad } from '../src/sim/week';

const MONDAYS = Array.from({ length: WEEKS.length }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i * 7)).toISOString().slice(0, 10));
const ALL = MONDAYS.map(weekPlan);

describe('tuần', () => {
  it('bắt đầu từ thứ Hai, hết vào Chủ nhật, qua năm mới cũng vậy', () => {
    for (const day of ['2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03']) expect(weekOf(day), day).toBe('2026-12-28');
    expect([weekOf('2026-12-27'), weekOf('2027-01-04')]).toEqual(['2026-12-21', '2027-01-04']);
    expect(weekNumber('2027-01-04') - weekNumber('2027-01-03')).toBe(1);
    expect(weekLabel('2026-12-28')).toBe('28/12 đến 3/1');
  });
});

describe('đề của tuần', () => {
  it('cùng tuần thì giống nhau, tuần kế thì khác, hết bảng thì quay vòng', () => {
    expect(weekPlan(MONDAYS[0])).toEqual(ALL[0]);
    ALL.slice(1).forEach((w, i) => {
      expect(w.heroes).not.toEqual(ALL[i].heroes);
      expect(w.stages.filter((s) => ALL[i].stages.some((o) => o.chapter.id === s.chapter.id))).toEqual([]);
    });
    const later = new Date(Date.UTC(2026, 11, 28 + WEEKS.length * 7)).toISOString().slice(0, 10);
    expect(weekPlan(later).heroes).toEqual(ALL[0].heroes);
  });

  it('mười sáu tướng có thật, mỗi phe bốn người, đủ vai, có liên kết đặc biệt để ghép', () => {
    for (const w of ALL) {
      expect(new Set(w.heroes).size, w.week).toBe(16);
      expect(w.heroes.every((id) => LEAGUE_HEROES.includes(id))).toBe(true);
      for (const f of HOUSES) expect(w.heroes.filter((id) => HOME[id] === f.id), w.week).toHaveLength(4);
      const count = (role: string) => w.heroes.filter((id) => UNIT_BY_ID[id].role === role).length;
      expect(['melee', 'ranged', 'mage', 'support'].map(count)).toEqual([6, 4, 3, 3]);
      expect(w.bonds.some((b) => b.special), w.week).toBe(true);
      expect(rosterOf(w.faction).some((id) => UNIT_BY_ID[id].soldier)).toBe(true);
    }
    // Trong nửa năm, ai cũng được mời.
    expect(new Set(ALL.flatMap((w) => w.heroes)).size).toBe(LEAGUE_HEROES.length);
  });

  it('năm ải năm luật khác nhau, ải nào cũng còn nhiều người ra trận được và xếp giúp ra đội hợp lệ', () => {
    for (const w of ALL) {
      expect(w.stages).toHaveLength(WEEK_LENGTH);
      expect(new Set(w.stages.map((s) => s.rule.id)).size, w.week).toBe(WEEK_LENGTH);
      w.stages.forEach((s, i) => {
        expect([s.no, s.week, s.budget]).toEqual([i + 1, w.week, WEEK_BUDGETS[i]]);
        expect(STAGE_RULES[s.rule.id]).toBe(s.rule);
        expect(s.bosses.length).toBeGreaterThan(0);
        expect(w.heroes.filter((id) => !barOf(s, id)).length).toBeGreaterThanOrEqual(9);
        const team = suggest(s, w.heroes);
        expect(problemOf(s, team), `${w.week} ải ${s.no}`).toBe('');
        expect(team.length).toBeGreaterThanOrEqual(4);
      });
    }
  });

  it('đội đang xếp giữ trong tuần, sang tuần mới thì bỏ', () => {
    const w = ALL[0], s = w.stages[0], ids = w.heroes.slice(2, 5);
    expect(weekSquad(w, s, { week: w.week, ids: [...ids, 'khongco'] })).toEqual(ids);
    expect(weekSquad(w, s, { week: w.week, ids: [] })).toEqual([]);
    expect(weekSquad(w, s, { week: ALL[1].week, ids })).toEqual(suggest(s, w.heroes));
  });
});

describe('thành tích trong tuần', () => {
  const week = MONDAYS[0], next = MONDAYS[1];
  it('chỉ tính các ải liền từ ải 1', () => {
    expect(weekScore(undefined)).toBeUndefined();
    expect(weekScore({ week, lows: { 2: 9 } })).toBeUndefined();
    expect(weekScore({ week, lows: { 1: 12, 2: 9, 4: 20 } })).toEqual({ week, no: 2, points: 21 });
  });
  it('gộp: tuần sau thay tuần trước, cùng tuần thì mỗi ải lấy đội rẻ hơn', () => {
    const a = { week, lows: { 1: 12, 2: 20 } }, b = { week, lows: { 1: 15, 2: 11, 3: 24 } };
    expect(joinWeek(a, b)).toEqual({ week, lows: { 1: 12, 2: 11, 3: 24 } });
    expect(joinWeek(b, a)).toEqual(joinWeek(a, b));
    expect(joinWeek({ week: next, lows: { 1: 19 } }, a)).toEqual({ week: next, lows: { 1: 19 } });
    expect([weekBeats(a, b), weekBeats(a, a), weekBeats(a, undefined), weekBeats(undefined, a), weekBeats({ week: next, lows: { 1: 20 } }, a), weekBeats(a, { week: next, lows: {} })]).toEqual([true, false, true, false, true, false]);
    expect([weekScoreBeats({ week, no: 3, points: 60 }, { week, no: 2, points: 20 }), weekScoreBeats({ week: next, no: 1, points: 20 }, { week, no: 5, points: 60 }), weekScoreBeats({ week, no: 2, points: 20 }, { week, no: 2, points: 20 })]).toEqual([true, true, false]);
  });
  it('bỏ số liệu sai', () => {
    expect(readWeek({ week, lows: { 1: 12, 2: 23, 3: 0, 4: '9', 5: 28, 6: 9 } })).toEqual({ week, lows: { 1: 12, 5: 28 } });
    for (const bad of [null, 'x', { week, lows: {} }, { week: '2026-12-29', lows: { 1: 9 } }, { week: 'xxxx-xx-xx', lows: { 1: 9 } }, { lows: { 1: 9 } }]) expect(readWeek(bad)).toBeUndefined();
    expect(readWeekScore({ week, no: 2, points: 42 })).toEqual({ week, no: 2, points: 42 });
    for (const bad of [null, { week, no: 0, points: 0 }, { week, no: 6, points: 60 }, { week, no: 2, points: 43 }, { week, no: 2, points: 1 }, { week: '2026-12-30', no: 1, points: 9 }]) expect(readWeekScore(bad)).toBeUndefined();
  });
});

describe('lưu trên máy', () => {
  const [week, next] = MONDAYS;
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
  });
  it('ghi mốc rẻ nhất, sang tuần thì làm lại, trận của tuần cũ kết thúc muộn thì bỏ', async () => {
    const m = await import('../src/save');
    expect(m.recordWeek(week, 1, 15)).toEqual({ first: true, was: undefined });
    expect(m.recordWeek(week, 1, 18)).toEqual({ first: false, was: undefined });
    expect(m.recordWeek(week, 1, 11)).toEqual({ first: false, was: 15 });
    expect(m.weekNow(week)).toEqual({ week, lows: { 1: 11 } });
    expect(m.weekNow(next)).toBeUndefined();
    m.recordWeek(next, 1, 19);
    m.recordWeek(week, 2, 9);
    expect(m.weekNow(next)).toEqual({ week: next, lows: { 1: 19 } });
    expect(m.leagueWins()).toBe(0);
  });
  it('qua đủ năm ải thì có thành tựu, sang tuần sau vẫn giữ', async () => {
    const m = await import('../src/save');
    WEEK_BUDGETS.forEach((n, i) => m.recordWeek(week, i + 1, n));
    expect(m.settleFeats().map((f) => f.id)).toEqual(['tuan5']);
    m.recordWeek(next, 1, 20);
    expect(m.save.marks).toMatchObject({ tuan5: 1 });
    expect(FEATS.find((f) => f.id === 'tuan5')!.tally!(m.save)).toEqual(expect.objectContaining({ have: 1, need: 5 }));
  });
  it('giá của tướng không đổi mà không đo lại đề: mỗi tuần đủ người rẻ cho ải chỉ nhận tướng ít điểm', () => {
    for (const w of ALL) expect(w.heroes.filter((id) => PRICES[id] <= 3).length, w.week).toBeGreaterThanOrEqual(9);
  });
});
