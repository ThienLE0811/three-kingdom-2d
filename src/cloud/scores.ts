/** Bảng "bản đồ -> số", dùng cho cả số sao lẫn kỷ lục vô tận. Không đụng tới mạng hay giao diện. */
import { FACTIONS } from '../data/factions';

export type Scores = Record<string, number>;
export const MAX_STARS = 3;
export const MAX_BEST = 999;
const MAPS: ReadonlySet<string> = new Set(FACTIONS.flatMap((f) => f.chapters.map((c) => c.id)));

/** Dữ liệu tải về có thể do trình duyệt khác ghi sai, nên chỉ nhận bản đồ có thật và số hợp lệ. */
export function readScores(raw: unknown, max: number): Scores {
  const out: Scores = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, n] of Object.entries(raw)) {
    if (MAPS.has(id) && Number.isInteger(n) && n > 0 && n <= max) out[id] = n;
  }
  return out;
}

export function mergeScores(a: Scores, b: Scores): Scores {
  const out = { ...a };
  for (const [id, n] of Object.entries(b)) out[id] = Math.max(out[id] ?? 0, n);
  return out;
}

/** `mine` có mốc nào cao hơn `theirs` không? */
export const beats = (mine: Scores, theirs: Scores) => Object.entries(mine).some(([id, n]) => n > (theirs[id] ?? 0));
