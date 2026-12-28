/**
 * Tiến độ theo tài khoản: tài liệu riêng `data/users/<id>/progress`, người khác không đọc được.
 * Hai máy luôn được gộp lấy mốc cao hơn, nên không máy nào làm mất tiến độ của máy kia.
 */
import { FACTIONS, FACTION_BY_ID, rosterOf, type FactionId } from '../data/factions';
import { dailyBeats, readDaily } from '../data/day';
import { readMarks } from '../data/feats';
import { HARD_SQUAD } from '../data/hard';
import { SQUAD_SIZE, generalsIn } from '../data/squad';
import { LEAGUE_LENGTH, readLows, type Lows } from '../data/league';
import { readWeek, weekBeats } from '../data/week';
import { TREK_LEVELS } from '../data/trek';
import { readLevels, type Levels } from '../data/upgrades';
import { CHOICES, mergeProgress, save, useAccount, type Progress } from '../save';
import { readTeams } from '../sim/league';
import { isRefused, readFresh, writeQueue, type Session } from './host';
import { MAX_BEST, MAX_STARS, beats, readScores } from './scores';

/** view: tài khoản không được ghi; unsaved: lần lưu gần nhất hỏng, sẽ thử lại; off: không kết nối được. */
export type SyncState = 'loading' | 'slow' | 'on' | 'unsaved' | 'view' | 'off';

let state: SyncState = 'loading';
const listeners = new Set<() => void>();
const enqueue = writeQueue();
let session: Session | null = null;

export const syncState = () => state;
export function setSync(next: SyncState): void {
  if (next === state) return;
  state = next;
  listeners.forEach((fn) => fn());
}
export function onSync(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Chỉ nhận tướng có thật của phe, vì tài liệu có thể do bản cũ hoặc bản mới hơn ghi. */
function readSquads(data: unknown, size: number): Partial<Record<FactionId, string[]>> {
  const out: Partial<Record<FactionId, string[]>> = {};
  for (const f of FACTIONS) {
    const list = (data as Record<string, unknown> | undefined)?.[f.id];
    if (!Array.isArray(list)) continue;
    const squad = generalsIn(rosterOf(f)).filter((id) => list.includes(id)).slice(0, size);
    if (squad.length) out[f.id] = squad;
  }
  return out;
}

function readUpgrades(data: unknown): Partial<Record<FactionId, Levels>> {
  const out: Partial<Record<FactionId, Levels>> = {};
  for (const f of FACTIONS) {
    const raw = (data as Record<string, unknown> | undefined)?.[f.id];
    // Bảng rỗng cũng là một lựa chọn: người chơi vừa lấy lại hết sao.
    if (raw && typeof raw === 'object') out[f.id] = readLevels(f.id, raw);
  }
  return out;
}

function readChosen(data: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const kind of CHOICES) for (const f of FACTIONS) {
    const at = (data as Record<string, unknown> | undefined)?.[`${kind}.${f.id}`];
    if (Number.isSafeInteger(at) && (at as number) > 0) out[`${kind}.${f.id}`] = at as number;
  }
  return out;
}

const readMark = (n: unknown, top: number): number | undefined => (Number.isInteger(n) && (n as number) > 0 ? Math.min(n as number, top) : undefined);

const cheaper = (mine: Lows, theirs: Lows) => Object.entries(mine).some(([no, n]) => n < (theirs[no] ?? Infinity));

/** Máy này có gì mà tài khoản chưa có không? */
function ahead(theirs: Progress): boolean {
  return beats(save.stars, theirs.stars) || beats(save.best, theirs.best) || beats(save.hard ?? {}, theirs.hard ?? {}) || beats(save.chosen ?? {}, theirs.chosen ?? {}) || dailyBeats(save.daily, theirs.daily) || beats(save.marks ?? {}, theirs.marks ?? {}) || (save.trek ?? 0) > (theirs.trek ?? 0)
    || (save.league ?? 0) > (theirs.league ?? 0) || cheaper(readLows(save.leagueLow), theirs.leagueLow ?? {}) || weekBeats(readWeek(save.weekly), theirs.weekly) || (save.teams?.at ?? 0) > (theirs.teams?.at ?? 0)
    || CHOICES.some((kind) => FACTIONS.some((f) => save[kind]?.[f.id] && !theirs[kind]?.[f.id]));
}

function read(data: Record<string, unknown> | undefined): Progress {
  const faction = data?.faction as FactionId;
  return { stars: readScores(data?.stars, MAX_STARS), best: readScores(data?.best, MAX_BEST), hard: readScores(data?.hard, 1), daily: readDaily(data?.daily), marks: readMarks(data?.marks), trek: readMark(data?.trek, TREK_LEVELS), league: readMark(data?.league, LEAGUE_LENGTH), leagueLow: readLows(data?.leagueLow), weekly: readWeek(data?.weekly), teams: readTeams(data?.teams), faction: Object.hasOwn(FACTION_BY_ID, faction ?? '') ? faction : undefined, squads: readSquads(data?.squads, SQUAD_SIZE), hardSquads: readSquads(data?.hardSquads, HARD_SQUAD), upgrades: readUpgrades(data?.upgrades), chosen: readChosen(data?.chosen) };
}

const path = () => `data/users/${session!.me}/progress`;

export function startProgress(s: Session): void {
  if (!s.me) return setSync('off');
  session = s;
  useAccount(s.me);
  let first = true;
  s.db.doc(path()).onSnapshot((snap) => {
    if (snap.metadata.fromCache) return;
    mergeProgress(read(snap.data()));
    if (!first) return;
    first = false;
    setSync(s.canWrite ? 'on' : 'view');
    void pushProgress();
  }, () => setSync('off'));
}

export async function pushProgress(): Promise<void> {
  if (!session || (state !== 'on' && state !== 'unsaved')) return;
  try {
    await enqueue(async () => {
      const theirs = read((await readFresh(session!.db, path())).data());
      // Lấy phần hơn của tài khoản về trước, để bản ghi lên có đủ của cả hai bên.
      mergeProgress(theirs);
      if (!ahead(theirs)) return;
      await session!.db.doc(path()).set({
        stars: save.stars,
        best: save.best,
        hard: save.hard ?? {},
        ...(save.daily && { daily: save.daily }),
        marks: save.marks ?? {},
        ...(save.trek && { trek: save.trek }),
        ...(save.league && { league: save.league, leagueLow: readLows(save.leagueLow) }),
        ...(save.weekly && { weekly: save.weekly }),
        ...(save.teams && { teams: save.teams }),
        ...(save.faction && { faction: save.faction }),
        ...Object.fromEntries(CHOICES.map((kind) => [kind, save[kind] ?? {}])),
        chosen: save.chosen ?? {},
      });
    });
    setSync('on');
  } catch (e) {
    setSync(isRefused(e) ? 'view' : 'unsaved');
  }
}
