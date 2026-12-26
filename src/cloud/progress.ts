/**
 * Tiến độ theo tài khoản: tài liệu riêng `data/users/<id>/progress`, người khác không đọc được.
 * Hai máy luôn được gộp lấy mốc cao hơn, nên không máy nào làm mất tiến độ của máy kia.
 */
import { FACTIONS, FACTION_BY_ID, rosterOf, type FactionId } from '../data/factions';
import { SQUAD_SIZE, generalsIn } from '../data/squad';
import { readLevels, type Levels } from '../data/upgrades';
import { mergeProgress, save, useAccount } from '../save';
import { isRefused, readFresh, writeQueue, type Session } from './host';
import { MAX_BEST, MAX_STARS, beats, mergeScores, readScores } from './scores';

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
function readSquads(data: unknown): Partial<Record<FactionId, string[]>> {
  const out: Partial<Record<FactionId, string[]>> = {};
  for (const f of FACTIONS) {
    const list = (data as Record<string, unknown> | undefined)?.[f.id];
    if (!Array.isArray(list)) continue;
    const squad = generalsIn(rosterOf(f)).filter((id) => list.includes(id)).slice(0, SQUAD_SIZE);
    if (squad.length) out[f.id] = squad;
  }
  return out;
}

function readUpgrades(data: unknown): Partial<Record<FactionId, Levels>> {
  const out: Partial<Record<FactionId, Levels>> = {};
  for (const f of FACTIONS) {
    const levels = readLevels(f.id, (data as Record<string, unknown> | undefined)?.[f.id]);
    if (Object.keys(levels).length) out[f.id] = levels;
  }
  return out;
}

function read(data: Record<string, unknown> | undefined) {
  const faction = data?.faction as FactionId;
  return { stars: readScores(data?.stars, MAX_STARS), best: readScores(data?.best, MAX_BEST), faction: Object.hasOwn(FACTION_BY_ID, faction ?? '') ? faction : undefined, squads: readSquads(data?.squads), upgrades: readUpgrades(data?.upgrades) };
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
      if (!beats(save.stars, theirs.stars) && !beats(save.best, theirs.best)) return;
      await session!.db.doc(path()).set({
        stars: mergeScores(theirs.stars, save.stars),
        best: mergeScores(theirs.best, save.best),
        ...(save.faction && { faction: save.faction }),
        squads: { ...theirs.squads, ...save.squads },
        upgrades: { ...theirs.upgrades, ...save.upgrades },
      });
    });
    setSync('on');
  } catch (e) {
    setSync(isRefused(e) ? 'view' : 'unsaved');
  }
}
