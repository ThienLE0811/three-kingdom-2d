import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { FACTION_BY_ID, HOUSES, HOUSE_BONDS, rosterOf } from '../src/data/factions';
import { BUDGETS, CROSS_BONDS, LEAGUE_LENGTH, leagueBeats, leagueRecord, readLeagueRecord, readLows, PRICES, STAGES, STAGE_RULES, TEAM_NAME, TEAM_SLOTS, TIER_SIZE } from '../src/data/league';
import { PHASES } from '../src/data/phases';
import { SQUAD_SIZE } from '../src/data/squad';
import { BONDS, UNIT_BY_ID } from '../src/data/units';
import { makeRng } from '../src/sim/battle';
import { HOME, LEAGUE_HEROES, barOf, costOf, leagueBattle, leagueSoldiers, problemOf, readTeams, stageOf, suggest } from '../src/sim/league';
import { leaguePool } from './bot';

const ALL = Array.from({ length: LEAGUE_LENGTH }, (_, i) => stageOf(i + 1));
const ruled = (rule: string) => ALL.find((s) => s.rule.id === rule)!;

describe('số liệu', () => {
  it('mỗi tướng của bốn phe có đúng một giá từ 1 đến 6, không có tên lạ', () => {
    expect(Object.keys(PRICES).sort()).toEqual([...LEAGUE_HEROES].sort());
    for (const n of Object.values(PRICES)) expect(n >= 1 && n <= 6).toBe(true);
  });
  it('liên kết khác phe: không phe nào tự có đủ người, lời tả đúng con số và đủ tên', () => {
    const ids = [...BONDS, ...CROSS_BONDS].map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of CROSS_BONDS) {
      for (const f of HOUSES) expect(b.members.filter((m) => rosterOf(f).includes(m)).length, `${b.id} ở ${f.id}`).toBeLessThan(b.need);
      for (const n of [b.atk, b.speed, b.haste, b.guard]) if (n) expect(b.desc, b.id).toContain(`${Math.round(n * 100)}%`);
      for (const m of b.members) expect(b.desc, b.id).toContain(UNIT_BY_ID[m].name);
    }
  });
  it('ba mươi ải trên ba mươi bản đồ, luật nào cũng được dùng, cuối mỗi chặng là chủ tướng đổi thế', () => {
    expect(STAGES).toHaveLength(BUDGETS.length * TIER_SIZE);
    expect(new Set(ALL.map((s) => s.chapter.place)).size).toBe(LEAGUE_LENGTH);
    expect(new Set(STAGES.map((s) => s[1]))).toEqual(new Set(Object.keys(STAGE_RULES)));
    for (const s of ALL) {
      expect(s.bosses.length, String(s.no)).toBeGreaterThan(0);
      if (s.no % TIER_SIZE === 0) expect(PHASES[s.chapter.id], s.chapter.id).toBeDefined();
      for (const g of s.chapter.waves.flat()) expect(ENEMY_BY_ID[g.type], g.type).toBeDefined();
    }
  });
});

describe('luật lập đội', () => {
  const s = ruled('thuong');
  it('vượt điểm, thừa người, hay chưa có ai thì chưa ra trận được', () => {
    expect(problemOf(s, [])).toContain('chưa có ai');
    const rich = ['lubu', 'quanvu', 'dienvi', 'taothao', 'luubi'];
    expect(costOf(rich)).toBeGreaterThan(s.budget);
    expect(problemOf(s, rich)).toContain(`vượt hạn mức ${costOf(rich) - s.budget} điểm`);
    expect(problemOf(s, LEAGUE_HEROES.filter((id) => PRICES[id] < 3 && !s.bosses.includes(id)).slice(0, 9))).toContain('thừa 1 người');
    expect(problemOf(s, ['lubu', 'quanvu', 'luubi', 'taothao'])).toBe('');
  });
  it('chủ tướng địch của ải không vào đội mình', () => {
    const osao = ALL.find((x) => x.chapter.id === 'osao')!;
    expect(barOf(osao, 'taothao')).toContain('chủ tướng địch');
    expect(problemOf(osao, ['taothao'])).toContain('Tào Tháo');
    expect(barOf(osao, 'luubi')).toBe('');
  });
  it('luật cấm vai, giới hạn vai, mỗi phe hai người, giới hạn điểm', () => {
    expect(barOf(ruled('camquat'), 'giacatluong')).not.toBe('');
    expect(barOf(ruled('xahauphuong'), 'luubi')).not.toBe('');
    expect(barOf(ruled('daycung'), 'hoangtrung')).not.toBe('');
    expect(barOf(ruled('vodanh'), 'quanvu')).not.toBe('');
    expect(problemOf(ruled('duonghep'), ['quanbinh', 'hoahung', 'vucam'])).toContain('cận chiến');
    expect(problemOf(ruled('chiaphe'), ['quanbinh', 'mitruc', 'tuthu'])).toContain('phe Thục');
    // Mã Siêu theo cả Thục lẫn Tây Lương, chỉ tính cho Thục.
    expect(HOME.masieu).toBe('thuc');
    expect(problemOf(ruled('chiaphe'), ['quanbinh', 'mitruc', 'masieu'])).toContain('phe Thục');
    expect(problemOf(ruled('chiaphe'), ['quanbinh', 'mitruc', 'tuvinh', 'hoahung'])).toBe('');
  });
  it('xếp giúp luôn ra đội hợp lệ và dùng gần hết điểm, kể cả khi chỉ có tướng khởi đầu', () => {
    const starters = leaguePool(1);
    expect(starters).toHaveLength(15);
    for (const s of ALL) for (const pool of [starters, leaguePool(s.no), LEAGUE_HEROES]) {
      const team = suggest(s, pool);
      expect(problemOf(s, team), `ải ${s.no}`).toBe('');
      expect(team.every((id) => pool.includes(id))).toBe(true);
      expect(team.length).toBeGreaterThanOrEqual(3);
      if (pool === LEAGUE_HEROES && s.size === SQUAD_SIZE) expect(costOf(team)).toBeGreaterThanOrEqual(Math.min(s.budget, s.size * (s.rule.priceCap ?? 5)) - 1);
    }
  }, 30_000);
});

describe('trận đánh', () => {
  it('luật và liên kết khác phe có tác dụng thật', () => {
    const plain = ruled('thuong'), b = leagueBattle(plain, makeRng(1));
    b.gold = 9999;
    const put = (id: string) => { for (let i = 0; i < 144; i++) if (b.place(id, i % 16, Math.floor(i / 16))) return; };
    ['quanvu', 'truonglieu'].forEach(put);
    expect(b.bonds.map((x) => x.id)).toContain('x-cohuu');
    expect(leagueBattle(ruled('khocan')).gold).toBe(ruled('khocan').chapter.gold - 250);
    for (const s of ALL) expect(leagueBattle(s).gold, `ải ${s.no}`).toBeGreaterThanOrEqual(300);
    expect(leagueBattle(ruled('thanhnut')).maxCity).toBe(12);
    const types = new Set(ruled('vongua').chapter.waves.flat().map((g) => g.type));
    expect([types.has('linh'), types.has('cung'), types.has('ky')]).toEqual([false, false, true]);
    expect(leagueSoldiers(ruled('khonglinh'), FACTION_BY_ID.thuc)).toEqual([]);
    expect(leagueSoldiers(plain, FACTION_BY_ID.thuc)).toContain('daobinh');
  });
  it('không làm đổi trận gốc', () => {
    const before = JSON.stringify(HOUSES.map((f) => f.chapters));
    ALL.forEach((s) => leagueBattle(s));
    expect(JSON.stringify(HOUSES.map((f) => f.chapters))).toBe(before);
    expect(HOUSE_BONDS.some((b) => b.id.startsWith('x-'))).toBe(false);
  });
});

describe('điểm xếp hạng', () => {
  it('ải chưa ghi điểm tính bằng hạn mức, qua xa hơn thì hơn, bằng nhau thì ít điểm hơn', () => {
    expect(leagueRecord(0)).toBeUndefined();
    expect(leagueRecord(6)).toEqual({ no: 6, points: 5 * 20 + 22 });
    expect(leagueRecord(6, { 1: 12, 6: 20, 9: 3 })).toEqual({ no: 6, points: 112 });
    expect([leagueBeats({ no: 6, points: 122 }, { no: 5, points: 40 }), leagueBeats({ no: 5, points: 90 }, { no: 5, points: 91 }), leagueBeats({ no: 5, points: 90 }, { no: 5, points: 90 })]).toEqual([true, true, false]);
    expect([leagueBeats(undefined, undefined), leagueBeats({ no: 1, points: 9 }), leagueBeats(undefined, { no: 1, points: 9 })]).toEqual([false, true, false]);
  });
  it('bỏ số liệu sai', () => {
    expect(readLows({ 1: 12, 2: 21, 3: 0, 0: 5, 31: 9, '04': 9, x: 3, 5: '7', 6: 22 })).toEqual({ 1: 12, 6: 22 });
    for (const bad of [null, 'x', 4]) expect(readLows(bad)).toEqual({});
    expect(readLeagueRecord({ no: 3, points: 41 })).toEqual({ no: 3, points: 41 });
    for (const bad of [null, {}, { no: 0, points: 0 }, { no: 31, points: 200 }, { no: 3, points: 61 }, { no: 3, points: 2 }, { no: 2.5, points: 9 }]) expect(readLeagueRecord(bad)).toBeUndefined();
  });
});

describe('lưu đội', () => {
  async function fresh(data: object = {}) {
    vi.resetModules();
    const storage = new Map([['tam-quoc-thu-thanh', JSON.stringify(data)]]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } });
    return import('../src/save');
  }
  beforeEach(() => () => vi.unstubAllGlobals());

  it('đọc đội từ nơi khác: bỏ tướng lạ, lính, người trùng, và cắt cho vừa', () => {
    const raw = { at: 5, list: [{ name: 'x'.repeat(99), ids: ['quanvu', 'quanvu', 'daobinh', 'thuykinh', 'ma', 7] }, null, ...Array(9).fill({ name: 'a', ids: LEAGUE_HEROES })] };
    const teams = readTeams(raw)!;
    expect(teams.list).toHaveLength(TEAM_SLOTS);
    expect(teams.list[0]).toEqual({ name: 'x'.repeat(TEAM_NAME), ids: ['quanvu'] });
    expect(teams.list[1]).toEqual({ name: '', ids: [] });
    expect(teams.list[2].ids).toHaveLength(SQUAD_SIZE);
    for (const bad of [null, 'x', {}, { at: 'a', list: [] }, { at: 1 }]) expect(readTeams(bad)).toBeUndefined();
  });
  it('chưa chơi gì thì có 15 tướng khởi đầu, thắng trận thì mở thêm', async () => {
    const m = await fresh();
    expect(m.leagueOwned()).toHaveLength(15);
    m.recordWin('khanvang', 1);
    expect(m.leagueOwned()).toContain('hoada');
    m.setTeam(1, { name: 'Đội Hổ', ids: ['quanvu', 'hoada', 'giacatluong'] });
    expect(m.teamsNow()[1]).toEqual({ name: 'Đội Hổ', ids: ['quanvu', 'hoada'] });
    m.setTeam(1, { name: '  ' });
    expect(m.teamsNow().map((t) => t.name)).toEqual(['Đội 1', 'Đội 2', 'Đội 3', 'Đội 4', 'Đội 5']);
  });
  it('thắng lại với đội rẻ hơn thì hạ tổng điểm, đắt hơn thì giữ mốc cũ', async () => {
    const m = await fresh({ league: 2 });
    expect(m.myLeague()).toEqual({ no: 2, points: 40 });
    expect(m.recordLeague(1, 14)).toEqual({ first: false, was: 20 });
    expect(m.recordLeague(1, 18)).toEqual({ first: false, was: undefined });
    expect(m.recordLeague(3, 19)).toEqual({ first: true, was: undefined });
    expect(m.myLeague()).toEqual({ no: 3, points: 14 + 20 + 19 });
    m.mergeProgress({ stars: {}, best: {}, leagueLow: { 1: 16, 2: 11 } });
    expect(m.leagueLows()).toEqual({ 1: 14, 2: 11, 3: 19 });
  });
  it('gộp hai máy: ải lấy mốc xa hơn, đội lấy lần sửa sau', async () => {
    const m = await fresh({ league: 4 });
    expect([m.recordLeague(4, 20).first, m.recordLeague(5, 20).first, m.leagueWins()]).toEqual([false, true, 5]);
    m.setTeam(0, { ids: ['quanvu'] });
    const mine = m.save.teams!;
    m.mergeProgress({ stars: {}, best: {}, league: 3, teams: { at: 1, list: [{ name: 'Cũ', ids: [] }] } });
    expect([m.leagueWins(), m.save.teams]).toEqual([5, mine]);
    m.mergeProgress({ stars: {}, best: {}, league: 9, teams: { at: mine.at + 1, list: [{ name: 'Mới', ids: ['lubu'] }] } });
    expect([m.leagueWins(), m.teamsNow()[0]]).toEqual([9, { name: 'Mới', ids: ['lubu'] }]);
  });
});
