import { describe, expect, it, test } from 'vitest';
import { FACTIONS, FACTION_BY_ID, bondsOf, rosterOf, type FactionId } from '../src/data/factions';
import { FEATS, dueFeats, featSections, marksFrom, readMarks, type FeatState, type Fight } from '../src/data/feats';
import { CROSS_BONDS } from '../src/data/league';
import { SCENARIOS, scenarioMark } from '../src/data/scenarios';
import { generalsIn } from '../src/data/squad';
import { playChapter } from './bot';

const feat = (id: string) => FEATS.find((f) => f.id === id)!;
const fight = (patch: Partial<Fight>): Fight => ({ chapter: 'xichbich', mode: 'story', won: true, cleared: 0, used: ['quanvu', 'luubi'], bonds: [], fallen: [], intact: true, ...patch });

test('mã không trùng, mỗi thành tựu có đúng một cách đạt, và hiện đủ ở mọi phe', () => {
  expect(new Set(FEATS.map((f) => f.id)).size).toBe(FEATS.length);
  expect(new Set(FEATS.map((f) => f.name)).size).toBe(FEATS.length);
  for (const f of FEATS) expect(!!f.fight !== !!f.tally, f.id).toBe(true);
  for (const f of FACTIONS) {
    const shown = featSections(f.id).flatMap((s) => s.feats);
    expect(shown).toHaveLength(FEATS.length);
    expect(featSections(f.id)[0].feats[0].faction).toBe(f.id);
  }
});

describe('mỗi thành tựu đều có đội làm được', () => {
  const plans: [id: string, faction: FactionId, chapter: string, squad: string, hard?: boolean][] = [
    ['quando5', 'nguy', 'quando', 'dienvi huachu taothao quachgia tumay'],
    ['hopphi5', 'nguy', 'hopphi', 'truonglieu nhactien taothao quachgia tumay'],
    ['tamanh', 'thuc', 'holao', 'quanvu truongphi luubi', true],
    ['motngua', 'thuc', 'truongban', 'trieuvan luubi giacatluong hoangtrung bangthong nguyetanh'],
    ['giodong', 'thuc', 'xichbich', 'quanvu truongphi luubi trieuvan hoangtrung bangthong'],
    ['khonhuc', 'ngo', 'olam', 'hoangcai tonsach tonquyen chudu lucton'],
    ['thusinh', 'ngo', 'dilang', 'tonkien tonsach tonquyen lucton thaisutu camninh handuong lotuc'],
    ['docchien', 'quan', 'holaoquan', 'lubu dongtrac dieuthuyen tuvinh lynho trancung'],
    ['vangphi', 'quan', 'bachmonlau', 'truonglieu caothuan tangba dongtrac lynho trancung tuvinh congtontoan'],
    ['khongguong', 'hau', 'thoxuanhau', 'truongbao khuongduy quanhung vanuong nganbinh luuthien hahauba thuongbinh'],
    ['bontuong', 'thuc', 'bacvong', 'quanvu truongphi luubi giacatluong'],
    ['khonglinh', 'thuc', 'bacvong', 'quanvu truongphi luubi giacatluong trieuvan'],
    ['vobien', 'thuc', 'bacvong', 'quanvu truongphi hoangtrung trieuvan masieu tonthuonghuong'],
    ['khonglui', 'thuc', 'khanvang', 'quanvu truongphi luubi giacatluong trieuvan hoangtrung', true],
    ['nguyenven', 'thuc', 'khanvang', 'quanvu truongphi luubi giacatluong trieuvan hoangtrung', true],
  ];
  it('có kế hoạch cho từng thành tựu đạt trong một trận', () => {
    expect([...plans.map((p) => p[0]), 'ngay10', 'ngay20'].sort()).toEqual(FEATS.filter((f) => f.fight).map((f) => f.id).sort());
  });
  it.each(plans)('%s', (id, faction, chapter, squad, hard = false) => {
    const line = squad.split(' '), f = { ...FACTION_BY_ID[faction], line };
    const index = f.chapters.findIndex((c) => c.id === chapter);
    const done = [1, 2, 3, 4].filter((seed) => {
      const b = playChapter(index, seed, { faction: f, roster: line, ...(hard && { hard: line }) });
      return feat(id).fight!({ chapter, mode: hard ? 'hard' : 'story', won: b.state === 'won', cleared: 0, used: [...b.used], bonds: [...b.allied], fallen: [...b.fallen], intact: b.cityHp === b.maxCity });
    });
    expect(done.length).toBeGreaterThanOrEqual(2);
  }, 60_000);
});

describe('điều kiện của từng trận', () => {
  it('thua thì không được gì, kể cả đúng đội', () => {
    expect(marksFrom(fight({ won: false }))).toEqual([]);
  });
  it('Gió đông tự đến: đúng trận, không có Gia Cát Lượng', () => {
    expect(marksFrom(fight({}))).toContain('giodong');
    expect(marksFrom(fight({ used: ['quanvu', 'giacatluong'] }))).not.toContain('giodong');
    expect(marksFrom(fight({ chapter: 'tanda' }))).not.toContain('giodong');
    expect(marksFrom(fight({ mode: 'endless', cleared: 40, won: false }))).not.toContain('giodong');
  });
  it('Quý hồ tinh không tính mấy trận đầu, lính không bị đếm là tướng', () => {
    expect(marksFrom(fight({ chapter: 'khanvang' }))).not.toContain('bontuong');
    const four = ['quanvu', 'luubi', 'truongphi', 'trieuvan', 'daobinh'];
    expect(marksFrom(fight({ used: four }))).toContain('bontuong');
    expect(marksFrom(fight({ used: four }))).not.toContain('khonglinh');
    expect(marksFrom(fight({ used: [...four, 'masieu'] }))).not.toContain('bontuong');
  });
  it('bản Khó: không ai lui, thành nguyên vẹn', () => {
    expect(marksFrom(fight({ mode: 'hard' }))).toEqual(expect.arrayContaining(['khonglui', 'nguyenven']));
    const worn = marksFrom(fight({ mode: 'hard', fallen: ['quanvu'], intact: false }));
    expect(worn).not.toContain('khonglui');
    expect(worn).not.toContain('nguyenven');
    expect(marksFrom(fight({}))).not.toContain('khonglui');
  });
  it('tướng và liên kết chỉ được đếm khi thắng hoặc trụ lâu', () => {
    const stand = { mode: 'endless', won: false, used: ['quanvu', 'daobinh'], bonds: ['daovien', 'co-thuc'] } as const;
    expect(marksFrom(fight({ ...stand, used: [...stand.used], bonds: [...stand.bonds], cleared: 9 }))).toEqual([]);
    expect(marksFrom(fight({ ...stand, used: [...stand.used], bonds: [...stand.bonds], cleared: 10 }))).toEqual(['tuong:quanvu', 'lk:daovien']);
  });
  it('thử thách ngày', () => {
    const day = (cleared: number) => marksFrom(fight({ mode: 'daily', won: false, cleared }));
    expect(day(9)).toEqual([]);
    expect(day(10)).toContain('ngay10');
    expect(day(20)).toContain('ngay20');
  });
});

test('đếm tiến độ: đủ mới đạt, mọi thành tựu loại đếm đều có thể đủ', () => {
  const all = FACTIONS.flatMap((f) => f.chapters.map((c) => c.id));
  const every = (n: number) => Object.fromEntries(all.map((id) => [id, n]));
  const marks = Object.fromEntries([...SCENARIOS.map((s) => scenarioMark(s.id)), ...CROSS_BONDS.map((b) => `lk:${b.id}`), ...FACTIONS.flatMap((f) => [...generalsIn(rosterOf(f)).map((id) => `tuong:${id}`), ...bondsOf(f).map((b) => `lk:${b.id}`)])].map((k) => [k, 1]));
  const full: FeatState = { stars: every(3), best: every(30), trek: 10, league: 30, weekly: { week: '2026-12-28', lows: { 1: 20, 2: 20, 3: 20, 4: 20, 5: 20 } }, hard: every(1), daily: { day: '2026-12-26', score: 5, streak: 7 }, marks };
  expect(readMarks(marks)).toEqual(marks);
  expect(dueFeats(full).sort()).toEqual(FEATS.filter((f) => f.tally).map((f) => f.id).sort());
  expect(dueFeats({ stars: {}, best: {} })).toEqual([]);
  expect(dueFeats({ stars: { ...every(3), khanvang: 2 }, best: {} })).toEqual(['thang-nguy', 'sao-nguy', 'thang-thuc', 'thang-ngo', 'sao-ngo', 'thang-quan', 'sao-quan', 'thang-hau', 'sao-hau']);
  expect(feat('lk-thuc').tally!({ stars: {}, best: {}, marks: { 'lk:daovien': 1 } })).toEqual({ have: 1, need: 3, missing: ['Ngũ Hổ tướng', 'Ngọa Long Phượng Sồ'] });
});

test('dấu tải về: chỉ nhận mã có thật', () => {
  expect(readMarks({ giodong: 1, 'tuong:quanvu': 1, 'tuong:daobinh': 1, la: 1, votan20: 5, 'lk:co-thuc': 1 })).toEqual({ giodong: 1, 'tuong:quanvu': 1 });
  for (const bad of [null, 'x', 3]) expect(readMarks(bad)).toEqual({});
});
