/**
 * Bảng xếp hạng chung. Mỗi người một tài liệu `endless/<id>` = { best: { <bản đồ>: <số đợt> }, daily: <thử thách ngày>, league: <Tụ nghĩa>, weekly: <Tụ nghĩa tuần> },
 * chỉ chính họ (và chủ trang) ghi được. Có tài liệu nghĩa là đã ghi danh.
 */
import { dailyBeats, joinDaily, readDaily } from '../data/day';
import { leagueBeats, readLeagueRecord } from '../data/league';
import { readWeek, readWeekScore, weekScore, weekScoreBeats } from '../data/week';
import { myLeague, save } from '../save';
import { isRefused, readFresh, writeQueue, type Session } from './host';
import type { Player } from './rank';
import { MAX_BEST, beats, mergeScores, readScores } from './scores';

export interface BoardState {
  /** loading: đang tải; ready: có dữ liệu; off: không kết nối được trong lần mở trang này. */
  phase: 'loading' | 'ready' | 'off';
  /** Chờ quá lâu, dữ liệu có thể thiếu hoặc cũ. */
  slow: boolean;
  players: Player[];
  me: string | null;
  canWrite: boolean;
  /** Đang ghi danh hoặc rút tên. */
  busy: boolean;
  /** Lần ghi danh hoặc rút tên gần nhất không thành. */
  failed: boolean;
}

const COLLECTION = 'endless';
export const board: BoardState = { phase: 'loading', slow: false, players: [], me: null, canWrite: false, busy: false, failed: false };
const listeners = new Set<() => void>();
const enqueue = writeQueue();
let session: Session | null = null;

const myPath = () => `${COLLECTION}/${board.me}`;
export const joined = () => !!board.me && board.players.some((p) => p.id === board.me);

export function updateBoard(patch: Partial<BoardState>): void {
  Object.assign(board, patch);
  listeners.forEach((fn) => fn());
}

export function onBoard(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function startBoard(s: Session): void {
  session = s;
  updateBoard({ me: s.me, canWrite: s.canWrite });
  let first = true;
  s.db.collection(COLLECTION).onSnapshot((snap) => {
    const players = snap.docs.map((d) => ({ id: d.id, best: readScores(d.data()?.best, MAX_BEST), daily: readDaily(d.data()?.daily), league: readLeagueRecord(d.data()?.league), weekly: readWeekScore(d.data()?.weekly) }));
    if (snap.metadata.fromCache) return updateBoard({ players, phase: players.length ? 'ready' : board.phase });
    updateBoard({ players, phase: 'ready', slow: false });
    // Kỷ lục lập lúc mất mạng hoặc đóng trang giữa trận: gửi bù khi mở trang.
    if (first) { first = false; void pushBoard(); }
  }, () => updateBoard({ phase: 'off', slow: false }));
}

async function writeBest(create: boolean): Promise<void> {
  const snap = await readFresh(session!.db, myPath());
  if (!snap.exists && !create) return;
  const theirs = readScores(snap.data()?.best, MAX_BEST);
  const mine = readScores(save.best, MAX_BEST);
  const theirDaily = readDaily(snap.data()?.daily), myDaily = readDaily(save.daily);
  const theirLeague = readLeagueRecord(snap.data()?.league), ours = myLeague(), further = leagueBeats(ours, theirLeague);
  const theirWeek = readWeekScore(snap.data()?.weekly), myWeek = weekScore(readWeek(save.weekly)), fresher = weekScoreBeats(myWeek, theirWeek);
  if (snap.exists && !beats(mine, theirs) && !dailyBeats(myDaily, theirDaily) && !further && !fresher) return;
  const daily = joinDaily(theirDaily, myDaily), league = further ? ours : theirLeague, weekly = fresher ? myWeek : theirWeek;
  await session!.db.doc(myPath()).set({ best: mergeScores(theirs, mine), ...(daily && { daily }), ...(league && { league }), ...(weekly && { weekly }) });
}

/** Gửi kỷ lục mới nếu đã ghi danh. Hỏng thì thôi: lần sau sẽ gửi bù. */
export async function pushBoard(): Promise<void> {
  if (!session || !board.canWrite || !joined()) return;
  try { await enqueue(() => writeBest(false)); } catch { /* xem trên */ }
}

async function change(job: () => Promise<void>): Promise<void> {
  if (!session || !board.canWrite || board.busy) return;
  updateBoard({ busy: true, failed: false });
  try {
    await enqueue(job);
    updateBoard({ busy: false });
  } catch (e) {
    const refused = isRefused(e);
    updateBoard({ busy: false, failed: !refused, canWrite: !refused });
  }
}

export const joinBoard = () => change(() => writeBest(true));
export const leaveBoard = () => change(() => session!.db.doc(myPath()).delete());

/** Tên hiện tại của người chơi. Chỉ để vẽ, không lưu lại. */
export async function namesOf(ids: string[]): Promise<Record<string, string>> {
  const found = await session?.user?.profiles(ids);
  return Object.fromEntries(ids.map((id) => [id, found?.[id]?.name || 'Người chơi giấu tên']));
}
