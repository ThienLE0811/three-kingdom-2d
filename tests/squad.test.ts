import { beforeEach, expect, test, vi } from 'vitest';
import { FACTIONS, FACTION_BY_ID, bondsOf, rosterOf } from '../src/data/factions';
import { ENEMY_BY_ID } from '../src/data/enemies';
import { SQUAD_SIZE, bondStates, fitSquad, foesOf, generalsIn } from '../src/data/squad';
import { UNIT_BY_ID } from '../src/data/units';

const thuc = FACTION_BY_ID.thuc;
const everyone = rosterOf(thuc);
const generals = generalsIn(everyone);

test('thứ tự gợi ý của mỗi phe gồm đúng mọi tướng của phe', () => {
  for (const f of FACTIONS) expect([...f.line].sort()).toEqual(generalsIn(rosterOf(f)).sort());
});

test('ít tướng thì ra trận hết, nhiều thì lấy đội gợi ý cho tới khi người chơi tự chọn', () => {
  expect(fitSquad(thuc, thuc.starters)).toEqual(generalsIn(thuc.starters));
  expect(fitSquad(thuc, everyone)).toHaveLength(SQUAD_SIZE);
  expect(fitSquad(thuc, everyone).sort()).toEqual(thuc.line.slice(0, SQUAD_SIZE).sort());
  expect(fitSquad(thuc, everyone, ['hoada', 'masieu'])).toEqual(['hoada', 'masieu']);
});

test('đội hình đã lưu bị hỏng, thừa người hoặc có tướng chưa mở thì vẫn hợp lệ', () => {
  expect(fitSquad(thuc, everyone, ['khong-co', 'daobinh'])).toHaveLength(SQUAD_SIZE);
  expect(fitSquad(thuc, everyone, generals)).toHaveLength(SQUAD_SIZE);
  const without = everyone.filter((id) => id !== 'masieu');
  expect(fitSquad(thuc, without, ['masieu', 'quanvu'])).toEqual(['quanvu']);
});

test('liên kết: báo cái đang đủ, cái còn thiếu ai, bỏ qua cái chưa đủ tướng trong tay', () => {
  const bonds = bondsOf(thuc);
  const state = (squad: string[], owned = everyone) => Object.fromEntries(bondStates(bonds, squad, owned).map((s) => [s.bond.id, s]));
  const s = state(['luubi', 'quanvu', 'truongphi']);
  expect(s.daovien.on).toBe(true);
  expect(s.phututruong).toMatchObject({ on: false, missing: ['truongbao'] });
  expect(s.longtrung).toBeUndefined();
  expect(state(['luubi'], ['luubi', 'quanvu']).daovien).toBeUndefined();
});

test('danh sách địch của trận không trùng và có chủ tướng ở cuối', () => {
  for (const f of FACTIONS) for (const c of f.chapters) {
    const foes = foesOf(c);
    expect(new Set(foes).size).toBe(foes.length);
    expect(ENEMY_BY_ID[foes[foes.length - 1]].boss).toBe(true);
  }
});

test('đội đã lưu có người nay sang phe khác thì được lấp đủ chỗ', () => {
  const old = ['quanvu', 'hoada', 'congtontoan', 'dieuthuyen'];
  const squad = fitSquad(thuc, everyone, old);
  expect(squad).toHaveLength(SQUAD_SIZE);
  expect(squad).toEqual(expect.arrayContaining(['quanvu', 'hoada']));
  expect(squad).not.toContain('congtontoan');
});

// ---------- Bản lưu ----------
async function fresh(data: object = {}) {
  vi.resetModules();
  const storage = new Map([['tam-quoc-thu-thanh', JSON.stringify(data)]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } });
  return import('../src/save');
}
const starsUpTo = (n: number) => Object.fromEntries(thuc.chapters.slice(0, n).map((c) => [c.id, 3]));
beforeEach(() => () => vi.unstubAllGlobals());

test('trong trận có đủ lính đã mở và chỉ những tướng trong đội hình', async () => {
  const m = await fresh({ stars: starsUpTo(20) });
  m.setSquad(thuc, ['quanvu', 'hoada']);
  const ids = m.fieldedUnits(thuc);
  expect(ids.filter((id) => !UNIT_BY_ID[id].soldier)).toEqual(['quanvu', 'hoada']);
  expect(ids.filter((id) => UNIT_BY_ID[id].soldier)).toHaveLength(4);
});

test('tướng mới tự vào đội khi còn chỗ, đội đầy thì đứng chờ', async () => {
  const m = await fresh({ stars: starsUpTo(20) });
  m.setSquad(thuc, generals.slice(0, 7));
  m.enlist(thuc, ['liennobinh', generals[8], generals[9]]);
  expect(m.save.squads!.thuc).toEqual([...generals.slice(0, 7), generals[8]]);
  m.enlist(thuc, [generals[10]]);
  expect(m.save.squads!.thuc).toHaveLength(SQUAD_SIZE);
});

test('tướng mới vào đội cũ: người đã sang phe khác không còn giữ chỗ', async () => {
  const m = await fresh({ stars: starsUpTo(1), squads: { thuc: ['quanvu', 'truongphi', 'congtontoan', 'luubi'] } });
  m.enlist(thuc, ['hoada']);
  expect([...m.save.squads!.thuc!].sort()).toEqual(['hoada', 'luubi', 'quanvu', 'truongphi']);
});

test('mỗi phe nhớ đội hình riêng, đội hình từ máy khác không đè lên đội đã chọn', async () => {
  const m = await fresh({ stars: {} });
  m.setSquad(thuc, ['quanvu']);
  m.mergeProgress({ stars: {}, best: {}, squads: { thuc: ['hoada'], ngo: ['chudu'] } });
  expect(m.save.squads).toEqual({ thuc: ['quanvu'], ngo: ['chudu'] });
});
