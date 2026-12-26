import { beforeEach, expect, test, vi } from 'vitest';
import { FACTIONS, FACTION_BY_ID, rosterOf } from '../src/data/factions';
import { HARD_SQUAD, hardPower, harden } from '../src/data/hard';
import { SQUAD_SIZE, generalsIn } from '../src/data/squad';
import { decodeProgress, encodeProgress } from '../src/cloud/code';

const thuc = FACTION_BY_ID.thuc;
const generals = generalsIn(rosterOf(thuc));
const starsUpTo = (n: number) => Object.fromEntries(thuc.chapters.slice(0, n).map((c) => [c.id, 3]));

async function fresh(data: object = {}) {
  vi.resetModules();
  const storage = new Map([['tam-quoc-thu-thanh', JSON.stringify(data)]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } });
  return import('../src/save');
}
beforeEach(() => () => vi.unstubAllGlobals());

test('trận nào cũng có bản Khó, địch mạnh hơn bản thường và bản thường không bị đổi theo', () => {
  for (const f of FACTIONS) for (const c of f.chapters) {
    const { hpMul, atkMul } = c, hard = harden(c);
    expect(hardPower(c)).toBeGreaterThanOrEqual(1.1);
    expect(hard.hpMul).toBeCloseTo(hpMul * hardPower(c));
    expect(hard.atkMul).toBeCloseTo(atkMul * hardPower(c));
    expect([c.hpMul, c.atkMul, hard.id]).toEqual([hpMul, atkMul, c.id]);
  }
});

test('đội bản Khó có sáu người, lấy từ đội thường cho tới khi được chọn riêng', async () => {
  const m = await fresh({ stars: starsUpTo(25) });
  const usual = generals.slice(4, 4 + SQUAD_SIZE);
  m.setSquad(thuc, usual);
  expect(m.squadOf(thuc, true)).toEqual(usual.slice(0, HARD_SQUAD));
  m.setSquad(thuc, ['quanvu', 'hoada'], true);
  expect(m.squadOf(thuc, true)).toEqual(['quanvu', 'hoada']);
  expect(m.squadOf(thuc)).toEqual(usual);
  expect(m.fieldedUnits(thuc, true)).toHaveLength(2 + 4);
});

test('thắng bản Khó chỉ cho huy hiệu, không thêm sao', async () => {
  const m = await fresh({ stars: { khanvang: 1 } });
  m.recordHard('khanvang');
  expect(m.wonHard('khanvang')).toBe(true);
  expect(m.wonHard('holao')).toBe(false);
  expect(m.starsOf(thuc)).toBe(1);
  expect(m.mergeProgress({ stars: {}, best: {}, hard: { khanvang: 1, holao: 1 } })).toBe(1);
  expect(m.wonHard('holao')).toBe(true);
});

test('mã tiến độ mang theo huy hiệu Khó, người chưa có huy hiệu thì mã vẫn như cũ', () => {
  const stars = { duyenchau: 3, khanvang: 2, truongan: 1 }, best = { khanvang: 40 };
  const hard = { khanvang: 1, truongan: 1 };
  expect(decodeProgress(encodeProgress({ stars, best, hard }))).toEqual({ stars, best, hard });
  expect(encodeProgress({ stars, best, hard: {} })).toBe(encodeProgress({ stars, best }));
  const all = Object.fromEntries(FACTIONS.flatMap((f) => f.chapters.map((c) => [c.id, 1])));
  expect(decodeProgress(encodeProgress({ stars: all, best: all, hard: all }))).toEqual({ stars: all, best: all, hard: all });
});
