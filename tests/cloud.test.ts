import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../src/data/factions';
import { upgradesOf } from '../src/data/upgrades';
import { CODE_ORDER, decodeProgress, encodeProgress } from '../src/cloud/code';
import { ALL_MAPS, DAILY, LEAGUE, WEEKLY, rankPlayers, visibleRows, type Player } from '../src/cloud/rank';
import { readScores } from '../src/cloud/scores';

const ids = FACTIONS.flatMap((f) => f.chapters.map((c) => c.id));

describe('mã tiến độ', () => {
  it('có đủ mọi bản đồ, không trùng', () => {
    expect([...CODE_ORDER].sort()).toEqual([...ids].sort());
  });
  it('giữ nguyên thứ tự đã phát hành', () => {
    // Bài này hỏng nghĩa là mã người chơi đang giữ sẽ đọc sai. Chỉ được thêm bản đồ vào cuối CODE_ORDER.
    expect(decodeProgress(SAMPLE.code)).toEqual(SAMPLE.progress);
  });
  it('mã hóa rồi giải mã ra như cũ', () => {
    let seed = 1;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 500; i++) {
      const stars: Record<string, number> = {};
      const best: Record<string, number> = {};
      for (const id of ids) {
        const s = rnd(4);
        if (s) stars[id] = s;
        if (s && rnd(2)) best[id] = 1 + rnd(999);
      }
      expect(decodeProgress(encodeProgress({ stars, best }))).toEqual({ stars, best });
    }
  });
  it('qua 5 màn thì mã vẫn đủ ngắn để chép tay', () => {
    const stars = Object.fromEntries(FACTIONS[1].chapters.slice(0, 5).map((c) => [c.id, 3]));
    expect(encodeProgress({ stars, best: {} }).replace(/-/g, '').length).toBeLessThanOrEqual(20);
  });
  it('bỏ qua chữ thường, dấu cách và ký tự dễ nhầm', () => {
    const messy = SAMPLE.code.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l');
    expect(decodeProgress(messy)).toEqual(SAMPLE.progress);
  });
  it('từ chối mã gõ sai một ký tự', () => {
    const raw = SAMPLE.code.replace(/-/g, '');
    let slipped = 0, total = 0;
    for (let i = 0; i < raw.length; i++) for (const c of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') {
      if (c === raw[i]) continue;
      total++;
      if (decodeProgress(raw.slice(0, i) + c + raw.slice(i + 1))) slipped++;
    }
    expect(slipped / total).toBeLessThan(0.01);
    for (const bad of ['', 'x', '????', 'ABCD-EFGH']) expect(decodeProgress(bad)).toBeNull();
  });
});
const SAMPLE = { code: 'NNW3-D002-0000-00E6-G', progress: { stars: { duyenchau: 3, uyenthanh: 1, khanvang: 2, dilang: 3 }, best: { duyenchau: 27, dilang: 104 } } };

describe('xếp hạng', () => {
  const players: Player[] = [
    { id: 'a', best: { holao: 10, haphi: 5 } }, { id: 'b', best: { holao: 20 } },
    { id: 'c', best: { holao: 10 } }, { id: 'd', best: {} }, { id: 'e', best: { holao: 3 } },
  ];
  it('cao đứng trước, bằng điểm thì đồng hạng, chưa có điểm thì không lên bảng', () => {
    expect(rankPlayers(players, 'holao').map((r) => [r.id, r.rank])).toEqual([['b', 1], ['a', 2], ['c', 2], ['e', 4]]);
  });
  it('cộng mọi bản đồ', () => {
    expect(rankPlayers(players, ALL_MAPS).map((r) => [r.id, r.score])).toEqual([['b', 20], ['a', 15], ['c', 10], ['e', 3]]);
  });
  it('thử thách ngày: chỉ tính điểm của đúng ngày đó', () => {
    const on = (id: string, day: string, score: number): Player => ({ id, best: { holao: 50 }, daily: { day, score, streak: 1 } });
    const list = [on('a', '2026-12-26', 9), on('b', '2026-12-25', 30), on('c', '2026-12-26', 14), { id: 'd', best: { holao: 60 } }];
    expect(rankPlayers(list, DAILY, '2026-12-26').map((r) => [r.id, r.score])).toEqual([['c', 14], ['a', 9]]);
    expect(rankPlayers(list, DAILY)).toEqual([]);
  });
  it('Tụ nghĩa: nhiều ải đứng trước, bằng ải thì ít điểm đứng trước, bằng cả hai thì đồng hạng', () => {
    const on = (id: string, no: number, points: number): Player => ({ id, best: {}, league: { no, points } });
    const list = [on('a', 7, 140), on('b', 9, 190), on('c', 7, 120), on('d', 7, 140), { id: 'e', best: { holao: 60 } }];
    expect(rankPlayers(list, LEAGUE).map((r) => [r.id, r.rank, r.score, r.points])).toEqual([['b', 1, 9, 190], ['c', 2, 7, 120], ['a', 3, 7, 140], ['d', 3, 7, 140]]);
  });
  it('Tụ nghĩa tuần: chỉ tính điểm của tuần đang xem', () => {
    const on = (id: string, week: string, no: number, points: number): Player => ({ id, best: {}, league: { no: 30, points: 90 }, weekly: { week, no, points } });
    const list = [on('a', '2026-12-28', 2, 30), on('b', '2026-12-21', 5, 60), on('c', '2026-12-28', 2, 25), on('d', '2026-12-28', 3, 60), { id: 'e', best: {}, league: { no: 30, points: 90 } }];
    expect(rankPlayers(list, WEEKLY, '2027-01-01').map((r) => [r.id, r.rank, r.score, r.points])).toEqual([['d', 1, 3, 60], ['c', 2, 2, 25], ['a', 3, 2, 30]]);
    expect(rankPlayers(list, WEEKLY, '2027-01-04')).toEqual([]);
  });
  it('luôn thấy dòng của mình', () => {
    const rows = rankPlayers(players, 'holao');
    expect(visibleRows(rows, 'e', 2).map((r) => r.id)).toEqual(['b', 'a', 'e']);
    expect(visibleRows(rows, 'b', 2).map((r) => r.id)).toEqual(['b', 'a']);
  });
  it('bỏ dữ liệu sai dạng', () => {
    expect(readScores({ holao: 5, haphi: '9', la: 3, kyson: -1, dilang: 1e9, olam: 2.5 }, 999)).toEqual({ holao: 5 });
    expect(readScores('x', 999)).toEqual({});
  });
});

// ---------- Kho dữ liệu giả, theo đúng cách nền tảng trả lời ----------
type Doc = Record<string, unknown>;
function fakeCloud(docs: Map<string, Doc>, me: string | null, opts: { can?: boolean | null; refuse?: boolean } = {}) {
  const subs = new Set<() => void>();
  const snap = (path: string) => ({ id: path.split('/').at(-1)!, exists: docs.has(path), data: () => docs.get(path), metadata: { fromCache: false } });
  const stats = { writes: 0 };
  const write = async (fn: () => void) => {
    await Promise.resolve();
    if (opts.refuse) throw { code: 'invalid_argument' };
    stats.writes++;
    fn();
    subs.forEach((s) => s());
  };
  const listen = (fn: () => void) => { subs.add(fn); queueMicrotask(fn); return () => subs.delete(fn); };
  const db = {
    doc: (path: string) => ({
      get: async () => snap(path),
      set: (d: Doc) => write(() => docs.set(path, structuredClone(d))),
      delete: () => write(() => docs.delete(path)),
      onSnapshot: (next: (s: unknown) => void) => listen(() => next(snap(path))),
    }),
    collection: (path: string) => ({
      onSnapshot: (next: (s: unknown) => void) => listen(() => next({ metadata: { fromCache: false }, docs: [...docs.keys()].filter((k) => k.startsWith(path + '/')).map(snap) })),
    }),
  };
  const user = { id: async () => me, can: async () => opts.can ?? null, profiles: async (l: string[]) => Object.fromEntries(l.map((id) => [id, { name: id === 'la' ? '' : id }])) };
  return { stats, use: async (n: string) => (n === 'db' ? db : user) };
}

/** Một "máy" là một lần nạp trang: mô-đun mới, bộ nhớ trình duyệt riêng. */
async function machine(claude: unknown, storage = new Map<string, string>()) {
  vi.resetModules();
  vi.stubGlobal('claude', claude);
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v); } });
  const save = await import('../src/save');
  const board = await import('../src/cloud/board');
  const progress = await import('../src/cloud/progress');
  const { connectCloud } = await import('../src/cloud');
  return { ...save, ...board, ...progress, connectCloud, storage };
}
const settle = () => vi.advanceTimersByTimeAsync(3000);

describe('kho dữ liệu chung', () => {
  let docs: Map<string, Doc>;
  beforeEach(() => { vi.useFakeTimers(); docs = new Map(); return () => { vi.useRealTimers(); vi.unstubAllGlobals(); }; });

  it('máy A qua 6 màn, máy B cùng tài khoản chơi tiếp', async () => {
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    await settle();
    a.save.faction = 'thuc';
    a.setSquad(FACTIONS[1], ['quanvu', 'luubi']);
    FACTIONS[1].chapters.slice(0, 6).forEach((c) => a.recordWin(c.id, 2));
    a.buyUpgrade(FACTIONS[1], upgradesOf('thuc')[0]);
    a.recordHard('khanvang');
    a.setSquad(FACTIONS[1], ['quanvu'], true);
    await settle();
    expect(a.syncState()).toBe('on');

    const b = await machine(fakeCloud(docs, 'u1'));
    await b.connectCloud();
    await settle();
    expect(b.reachedIndex(FACTIONS[1])).toBe(6);
    expect(b.save.faction).toBe('thuc');
    expect(b.save.squads).toEqual({ thuc: ['quanvu', 'luubi'] });
    expect(b.starsLeft(FACTIONS[1])).toBe(10);
    expect(b.wonHard('khanvang')).toBe(true);
    expect(b.squadOf(FACTIONS[1], true)).toEqual(['quanvu']);
  });

  it('đổi đội hình, mua hay lấy lại nâng cấp đều lên tài khoản ngay, máy kia nhận lựa chọn mới nhất', async () => {
    const thuc = FACTIONS[1], [kho, thanh] = upgradesOf('thuc');
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    a.recordWin('khanvang', 3);
    a.buyUpgrade(thuc, kho);
    a.setSquad(thuc, ['quanvu']);
    await settle();
    const b = await machine(fakeCloud(docs, 'u1'));
    await b.connectCloud();
    await settle();
    expect(b.levelsOf(thuc)).toEqual({ [kho.id]: 1 });

    // Máy A đổi ý mà không có thêm sao nào.
    a.resetUpgrades(thuc);
    a.setSquad(thuc, ['luubi']);
    await settle();
    const c = await machine(fakeCloud(docs, 'u1'), b.storage);
    await c.connectCloud();
    await settle();
    expect(c.levelsOf(thuc)).toEqual({});
    expect(c.save.squads!.thuc).toEqual(['luubi']);

    // Máy còn lại chọn sau cùng thì lựa chọn đó thắng.
    c.buyUpgrade(thuc, thanh);
    await settle();
    const d = await machine(fakeCloud(docs, 'u1'), a.storage);
    await d.connectCloud();
    await settle();
    expect(d.levelsOf(thuc)).toEqual({ [thanh.id]: 1 });
  });

  it('chọn lại y như cũ thì không ghi thêm', async () => {
    const cloud = fakeCloud(docs, 'u1');
    const a = await machine(cloud);
    await a.connectCloud();
    a.setSquad(FACTIONS[1], ['quanvu']);
    await settle();
    expect(cloud.stats.writes).toBe(1);
    a.setSquad(FACTIONS[1], ['quanvu']);
    await settle();
    expect(cloud.stats.writes).toBe(1);
  });

  it('trận mới chen vào giữa không đẩy lùi người đã chơi xa', async () => {
    const m = await machine(undefined, new Map([['tam-quoc-thu-thanh', JSON.stringify({ stars: { khanvang: 3, holao: 3, truongban: 2 } })]]));
    const { chapters } = FACTIONS[1];
    expect(chapters[m.reachedIndex(FACTIONS[1])].id).toBe('xichbich');
    m.recordWin(chapters[chapters.length - 1].id, 1);
    expect(m.reachedIndex(FACTIONS[1])).toBe(chapters.length - 1);
  });

  it('hai máy có tiến độ khác nhau thì gộp, không mất bên nào', async () => {
    docs.set('data/users/u1/progress', { stars: { holao: 3, khanvang: 1 }, best: { holao: 12 } });
    const storage = new Map([['tam-quoc-thu-thanh', JSON.stringify({ stars: { khanvang: 3, haphi: 2 }, best: { holao: 9 } })]]);
    const b = await machine(fakeCloud(docs, 'u1'), storage);
    await b.connectCloud();
    await settle();
    const all = { stars: { holao: 3, khanvang: 3, haphi: 2 }, best: { holao: 12 } };
    expect(b.save).toMatchObject(all);
    expect(docs.get('data/users/u1/progress')).toMatchObject(all);
  });

  it('hai tài khoản chung một máy không lẫn tiến độ', async () => {
    const one = await machine(fakeCloud(docs, 'u1'));
    await one.connectCloud();
    one.recordWin('holao', 3);
    await settle();
    const two = await machine(fakeCloud(docs, 'u2'), one.storage);
    await two.connectCloud();
    await settle();
    expect(two.save.stars).toEqual({});
    expect(docs.has('data/users/u2/progress')).toBe(false);
    const back = await machine(null, one.storage);
    back.useAccount('u1');
    expect(back.save.stars).toEqual({ holao: 3 });
  });

  it('chưa ghi danh thì không gửi điểm, ghi danh rồi thì tự gửi', async () => {
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    a.recordEndless('holao', 8);
    await settle();
    expect(docs.has('endless/u1')).toBe(false);
    await a.joinBoard();
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 8 } });
    a.recordEndless('holao', 15);
    await settle();
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 15 } });
    await a.leaveBoard();
    a.recordEndless('holao', 16);
    await settle();
    expect(docs.has('endless/u1')).toBe(false);
  });

  it('điểm thử thách ngày: lên tài khoản và lên bảng, máy kia nối tiếp chuỗi ngày', async () => {
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    await a.joinBoard();
    a.recordDaily('2026-12-26', 0);
    expect(a.save.daily).toBeUndefined();
    a.recordDaily('2026-12-26', 11);
    a.recordDaily('2026-12-26', 7);
    await settle();
    const first = { day: '2026-12-26', score: 11, streak: 1 };
    expect(docs.get('data/users/u1/progress')).toMatchObject({ daily: first });
    expect(docs.get('endless/u1')).toEqual({ best: {}, daily: first });
    // Lập kỷ lục vô tận thì điểm trong ngày vẫn còn.
    a.recordEndless('holao', 8);
    await settle();
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 8 }, daily: first });

    // Máy B mất mạng lúc chơi ngày hôm sau, có mạng lại thì gộp.
    const b = await machine(fakeCloud(docs, 'u1'));
    b.recordDaily('2026-12-27', 5);
    await b.connectCloud();
    await settle();
    const next = { day: '2026-12-27', score: 5, streak: 2 };
    expect(b.save.daily).toEqual(next);
    expect(docs.get('data/users/u1/progress')).toMatchObject({ daily: next });
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 8 }, daily: next });
    // Trận bắt đầu từ hôm trước kết thúc muộn thì không kéo ngày lùi lại.
    b.recordDaily('2026-12-26', 40);
    expect(b.save.daily).toEqual(next);
  });

  it('Tụ nghĩa: số ải, điểm và đội theo tài khoản, ghi danh thì lên bảng, máy cũ hơn không kéo thành tích xuống', async () => {
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    a.recordLeague(1, 15);
    a.recordLeague(2, 20);
    a.setTeam(0, { name: 'Hổ Lao', ids: ['quanvu', 'lubu'] });
    await settle();
    expect(docs.has('endless/u1')).toBe(false);
    await a.joinBoard();
    expect(docs.get('endless/u1')).toEqual({ best: {}, league: { no: 2, points: 35 } });
    expect(docs.get('data/users/u1/progress')).toMatchObject({ league: 2, leagueLow: { 1: 15, 2: 20 } });

    // Máy B chơi lúc mất mạng: qua ải 1 rẻ hơn, chưa biết ải 2.
    const b = await machine(fakeCloud(docs, 'u1'));
    b.recordLeague(1, 11);
    await b.connectCloud();
    await settle();
    await settle();
    expect(b.myLeague()).toEqual({ no: 2, points: 31 });
    expect(b.teamsNow()[0].ids).toEqual(['quanvu', 'lubu']);
    expect(docs.get('endless/u1')).toEqual({ best: {}, league: { no: 2, points: 31 } });
    // Lập kỷ lục khác thì thành tích Tụ nghĩa vẫn còn trên bảng.
    b.recordEndless('holao', 8);
    await settle();
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 8 }, league: { no: 2, points: 31 } });
    b.useAccount('u2');
    expect(b.myLeague()).toBeUndefined();
  });

  it('Tụ nghĩa tuần: lên tài khoản và lên bảng, hai máy gộp từng ải, tuần mới thay tuần cũ', async () => {
    const week = '2026-12-28', next = '2027-01-04';
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    await a.joinBoard();
    a.recordWeek(week, 1, 15);
    a.recordWeek(week, 2, 20);
    await settle();
    expect(docs.get('data/users/u1/progress')).toMatchObject({ weekly: { week, lows: { 1: 15, 2: 20 } } });
    expect(docs.get('endless/u1')).toEqual({ best: {}, weekly: { week, no: 2, points: 35 } });
    const b = await machine(fakeCloud(docs, 'u1'));
    b.recordWeek(week, 1, 11);
    await b.connectCloud();
    await settle();
    await settle();
    expect(docs.get('endless/u1')).toEqual({ best: {}, weekly: { week, no: 2, points: 31 } });
    b.recordEndless('holao', 8);
    b.recordWeek(next, 1, 19);
    await settle();
    expect(docs.get('endless/u1')).toEqual({ best: { holao: 8 }, weekly: { week: next, no: 1, points: 19 } });
    // Máy A còn giữ điểm tuần cũ, chơi tiếp thì nhận tuần mới chứ không kéo ngược lại.
    a.recordWin('holao', 2);
    await settle();
    expect(docs.get('endless/u1')).toMatchObject({ weekly: { week: next, no: 1, points: 19 } });
    expect(a.save.weekly).toEqual({ week: next, lows: { 1: 19 } });
    b.useAccount('u2');
    expect([b.save.weekly, b.save.weekTeam]).toEqual([undefined, undefined]);
  });

  it('thành tựu: hai máy gộp lại, đủ thì tự đạt, tài khoản khác không thấy', async () => {
    const won = { chapter: 'xichbich', mode: 'story', won: true, cleared: 0, fallen: [], intact: true } as const;
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    await settle();
    expect(a.recordFight({ ...won, fallen: [], used: ['quanvu'], bonds: ['daovien', 'nguho'] }).map((f) => f.id)).toContain('giodong');
    expect(a.recordFight({ ...won, fallen: [], used: ['quanvu'], bonds: ['daovien'] })).toEqual([]);
    await settle();
    const b = await machine(fakeCloud(docs, 'u1'));
    b.recordFight({ ...won, chapter: 'khanvang', fallen: [], used: ['giacatluong'], bonds: ['phuongso'] });
    await b.connectCloud();
    await settle();
    // Mỗi máy có một phần liên kết, gộp lại thì đủ.
    expect(b.settleFeats().map((f) => f.id)).toEqual(['lk-thuc']);
    await settle();
    expect(docs.get('data/users/u1/progress')).toMatchObject({ marks: { giodong: 1, 'lk-thuc': 1, 'tuong:quanvu': 1, 'tuong:giacatluong': 1 } });
    b.useAccount('u2');
    expect(b.save.marks).toBeUndefined();
  });

  it('viễn chinh: mức cao nhất theo tài khoản, chuyến đang đi ở lại trên máy', async () => {
    const run = { seed: 5, level: 1, faction: 'thuc', route: ['khanvang'], city: 20, heroes: ['quanvu'], squad: ['quanvu'], relics: [], scenario: 'bonphuong', seen: [] } as const;
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    await settle();
    a.recordTrek(3, 'kyson');
    a.recordTrek(2, 'namman');
    a.setTrek({ ...run, route: [...run.route], heroes: [...run.heroes], squad: [...run.squad], relics: [], seen: [] });
    a.holdTrek(12);
    expect(a.currentTrek()).toMatchObject({ city: 12, fighting: true });
    a.holdTrek(0);
    expect(a.currentTrek()?.city).toBe(12);
    await settle();
    expect(docs.get('data/users/u1/progress')).toMatchObject({ trek: 3, marks: { 'vc:kyson': 1, 'vc:namman': 1 } });
    expect(docs.get('data/users/u1/progress')).not.toHaveProperty('trekRun');
    const b = await machine(fakeCloud(docs, 'u1'));
    await b.connectCloud();
    await settle();
    expect(b.save.trek).toBe(3);
    expect([b.toldTale('kyson'), b.toldTale('tranhba')]).toEqual([true, false]);
    expect(b.currentTrek()).toBeUndefined();
    a.useAccount('u2');
    expect([a.save.trek, a.currentTrek()]).toEqual([undefined, undefined]);
    a.useAccount('u1');
    expect([a.save.trek, a.currentTrek()?.city]).toEqual([3, 12]);
  });

  it('hai tài khoản chung một máy không lẫn điểm trong ngày', async () => {
    const one = await machine(null);
    one.useAccount('u1');
    one.recordDaily('2026-12-26', 11);
    one.setDailySquad('2026-12-26', ['quanvu']);
    one.useAccount('u2');
    expect([one.save.daily, one.save.dailySquad]).toEqual([undefined, undefined]);
    one.useAccount('u1');
    expect(one.save.daily?.score).toBe(11);
    expect(one.save.dailySquad?.ids).toEqual(['quanvu']);
  });

  it('không ghi gì khi chẳng có gì mới', async () => {
    const daily = { day: '2026-12-26', score: 11, streak: 2 };
    docs.set('data/users/u1/progress', { stars: { holao: 3 }, best: {}, daily });
    docs.set('endless/u1', { best: {}, daily });
    const cloud = fakeCloud(docs, 'u1');
    const a = await machine(cloud);
    await a.connectCloud();
    await settle();
    await settle();
    expect(cloud.stats.writes).toBe(0);
  });

  it('tài khoản chỉ được xem: báo rõ, vẫn chơi và lưu trên máy', async () => {
    for (const opts of [{ can: false }, { can: null, refuse: true }]) {
      const a = await machine(fakeCloud(docs, 'u1', opts));
      await a.connectCloud();
      a.recordWin('holao', 2);
      await settle();
      await a.joinBoard();
      expect(a.syncState()).toBe('view');
      expect(a.board.canWrite).toBe(false);
      expect(JSON.parse(a.storage.get('tam-quoc-thu-thanh')!).stars).toEqual({ holao: 2 });
    }
  });

  it('không có kho hoặc không đăng nhập: game vẫn chạy', async () => {
    for (const claude of [undefined, { use: async () => null }, { use: async () => { throw new Error('x'); } }]) {
      const a = await machine(claude);
      await a.connectCloud();
      a.recordWin('holao', 1);
      await settle();
      expect(a.save.stars.holao).toBe(1);
      if (claude) expect(a.syncState()).toBe('off');
    }
  });

  it('người không có tên hiện ra vẫn có dòng trên bảng', async () => {
    const a = await machine(fakeCloud(docs, 'u1'));
    await a.connectCloud();
    expect(await a.namesOf(['la', 'u1'])).toEqual({ la: 'Người chơi giấu tên', u1: 'u1' });
  });
});
