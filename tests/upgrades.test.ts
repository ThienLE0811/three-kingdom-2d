import { beforeEach, expect, test, vi } from 'vitest';
import { FACTIONS, FACTION_BY_ID, HOUSES } from '../src/data/factions';
import { NO_PERKS, perksOf, readLevels, spentOn, upgradesOf, type Perks } from '../src/data/upgrades';
import { Battle, MAX_CITY, makeRng } from '../src/sim/battle';

const thuc = FACTION_BY_ID.thuc, ngo = FACTION_BY_ID.ngo;
const full = (f: typeof thuc) => Object.fromEntries(upgradesOf(f.id).map((u) => [u.id, u.costs.length]));
const starsUpTo = (n: number, each = 3) => Object.fromEntries(thuc.chapters.slice(0, n).map((c) => [c.id, each]));

async function fresh(data: object = {}, storage = new Map([['tam-quoc-thu-thanh', JSON.stringify(data)]])) {
  vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } });
  return { ...await import('../src/save'), storage };
}
beforeEach(() => () => vi.unstubAllGlobals());

test('mua hết nâng cấp tốn đúng 75 sao, bằng số sao của cả phe', () => {
  for (const f of FACTIONS) expect(spentOn(f.id, full(f))).toBe(75);
  // Hậu Thế mới có hai hồi nên chưa đủ sao để mua hết.
  for (const f of HOUSES) expect(f.chapters.length * 3).toBe(75);
});

test('mỗi phe có một nâng cấp riêng', () => {
  expect(FACTIONS.map((f) => upgradesOf(f.id).filter((u) => u.faction).map((u) => u.id))).toEqual([['dondien'], ['liennho'], ['xichsat'], ['thietky'], ['nuongdau']]);
});

test('bỏ nâng cấp lạ, nâng cấp của phe khác và số cấp sai', () => {
  expect(readLevels('thuc', { khothoc: 9, dondien: 2, luyenbinh: -1, rengiap: 1.5, quany: '2', la: 1 })).toEqual({ khothoc: 3 });
  for (const bad of [null, undefined, 'x', 3]) expect(readLevels('thuc', bad)).toEqual({});
});

// ---------- Trong trận ----------
const fight = (perks: Partial<Perks> = {}) => {
  const b = new Battle(thuc.chapters[0], makeRng(1), false, { ...NO_PERKS, ...perks });
  b.autoSkill = false;
  return b;
};
function put(b: Battle, id: string) {
  b.gold += 9999;
  for (let c = 0; c < 16; c++) for (let r = 0; r < 9; r++) { const u = b.place(id, c, r); if (u) return u; }
  throw Error(id);
}

test('từng nâng cấp có tác dụng đúng như mô tả', () => {
  const base = fight();
  expect(fight({ gold: 50 }).gold).toBe(base.gold + 50);
  expect(fight({ city: 4 }).cityHp).toBe(MAX_CITY + 4);

  const u = put(base, 'quanvu'), v = put(fight({ hp: 0.12 }), 'quanvu');
  expect(v.maxHp).toBeCloseTo(u.maxHp * 1.12);
  expect(v.hp).toBe(v.maxHp);

  const wild = fight({ fury: 0.08 });
  expect(wild.intervalOf(put(wild, 'quanvu'))).toBeCloseTo(u.def.interval / 1.08);
  expect(wild.intervalOf(put(wild, 'cungthu'))).toBeCloseTo(put(wild, 'cungthu').def.interval);

  const strong = fight({ atk: 0.08, haste: 0.1, rapid: 0.12 }), w = put(strong, 'quanvu'), bow = put(strong, 'cungthu');
  expect(strong.attackOf(w)).toBeCloseTo(base.attackOf(u) * 1.08);
  expect(strong.skillCooldown(w)).toBeCloseTo(base.skillCooldown(u) * 0.9);
  expect(strong.intervalOf(w)).toBeCloseTo(base.intervalOf(u));
  expect(strong.intervalOf(bow)).toBeCloseTo(bow.def.interval / 1.12);

  const quick = fight({ retreat: 4 }), x = put(quick, 'quanvu');
  quick.hurtUnit(x, 1e6);
  base.hurtUnit(u, 1e6);
  expect(u.down - x.down).toBeCloseTo(4);
});

test('máu cộng thêm vẫn đúng sau khi nâng cấp tướng', () => {
  const b = fight({ hp: 0.18 }), u = put(b, 'quanvu');
  b.upgrade(u);
  expect(u.maxHp).toBeCloseTo(b.hpAt(u.def, 2));
  expect(u.hp).toBeCloseTo(u.maxHp);
});

test('đồn điền cho thêm quân lương từ đợt hai, xích sắt làm địch đi chậm', () => {
  const run = (perks: Partial<Perks>) => {
    const b = fight(perks);
    b.callWave();
    const first = b.gold;
    for (let i = 0; i < 180; i++) b.step();
    const d = b.enemies[0].d;
    const before = b.gold + b.earlyBonus();
    b.callWave();
    return { first, d, extra: b.gold - before };
  };
  const a = run({}), rich = run({ income: 16 }), slow = run({ snare: 0.09 });
  expect(rich.first).toBe(a.first);
  expect(rich.extra).toBe(a.extra + 16);
  expect(slow.d).toBeCloseTo(a.d * 0.91, 1);
});

test('ba sao vẫn cần giữ 18 độ bền, kể cả khi thành đã đắp thêm', () => {
  const b = fight({ city: 6 });
  b.state = 'won';
  for (const [hp, stars] of [[26, 3], [18, 3], [17, 2], [10, 2], [9, 1]]) {
    b.cityHp = hp;
    expect(b.stars).toBe(stars);
  }
});

// ---------- Bản lưu ----------
test('mua trừ đúng số sao của phe, thiếu sao hoặc đủ cấp thì không mua được, lấy lại là đủ như cũ', async () => {
  const m = await fresh({ stars: starsUpTo(3) });
  const [kho] = upgradesOf('thuc');
  expect([m.starsOf(thuc), m.starsLeft(thuc), m.starsLeft(ngo)]).toEqual([9, 9, 0]);
  expect(m.buyUpgrade(ngo, kho)).toBe(false);
  expect(m.buyUpgrade(thuc, kho)).toBe(true);
  expect(m.buyUpgrade(thuc, kho)).toBe(true);
  expect(m.starsLeft(thuc)).toBe(4);
  expect(m.buyUpgrade(thuc, kho)).toBe(false);
  expect(m.starsOf(thuc)).toBe(9);
  expect(m.perksFor(thuc, false)).toEqual({ ...NO_PERKS, gold: kho.step * 2 });
  expect(m.perksFor(ngo, false)).toEqual(NO_PERKS);

  const again = await fresh({}, m.storage);
  expect(again.levelsOf(thuc)).toEqual({ khothoc: 2 });
  again.resetUpgrades(thuc);
  expect(again.starsLeft(thuc)).toBe(9);
});

test('đủ 75 sao thì mua được hết và không mua thêm được nữa', async () => {
  const m = await fresh({ stars: starsUpTo(25) });
  for (const u of upgradesOf('thuc')) for (const _ of u.costs) expect(m.buyUpgrade(thuc, u)).toBe(true);
  expect(m.starsLeft(thuc)).toBe(0);
  for (const u of upgradesOf('thuc')) expect(m.buyUpgrade(thuc, u)).toBe(false);
  expect(m.perksFor(thuc, false)).toEqual(perksOf('thuc', full(thuc)));
});

test('vô tận không tính nâng cấp', async () => {
  const m = await fresh({ stars: starsUpTo(25), upgrades: { thuc: full(thuc) } });
  expect(m.perksFor(thuc, true)).toEqual(NO_PERKS);
});

test('bản lưu dùng quá số sao đang có thì trả lại sao để chọn lại', async () => {
  const m = await fresh({ stars: starsUpTo(2), upgrades: { thuc: full(thuc) } });
  expect(m.levelsOf(thuc)).toEqual({});
  expect(m.starsLeft(thuc)).toBe(6);
});

test('nâng cấp từ máy khác chỉ lấy khi phe đó chưa chọn gì ở máy này', async () => {
  const m = await fresh({ stars: starsUpTo(5), upgrades: { thuc: { quany: 1 } } });
  m.mergeProgress({ stars: {}, best: {}, upgrades: { thuc: { khothoc: 3 }, ngo: { xichsat: 1 } } });
  expect(m.save.upgrades).toEqual({ thuc: { quany: 1 }, ngo: { xichsat: 1 } });
});

test('hai tài khoản chung máy không lẫn nâng cấp của nhau', async () => {
  const m = await fresh({ account: 'a', stars: starsUpTo(5), upgrades: { thuc: { quany: 1 } } });
  m.useAccount('b');
  expect(m.save.upgrades).toBeUndefined();
  m.useAccount('a');
  expect(m.save.upgrades).toEqual({ thuc: { quany: 1 } });
});
