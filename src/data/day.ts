/** Ngày của thử thách và thành tích trong ngày. Không đụng tới mạng, giao diện hay bản lưu. */

/** Tài liệu tải về có thể sai, nên điểm chỉ nhận trong khoảng này. */
const MAX_SCORE = 999;
const DAY_MS = 86_400_000;
/** Mọi nơi đều đổi ngày lúc 0 giờ Việt Nam, để ai cũng chơi cùng một trận. */
const VIETNAM_MS = 7 * 3_600_000;

export interface DailyRecord {
  /** Dạng 2026-12-26. */
  day: string;
  /** Số đợt dọn sạch nhiều nhất trong ngày. */
  score: number;
  /** Số ngày chơi liền nhau, tính cả ngày này. */
  streak: number;
}

export const today = (now = Date.now()): string => new Date(now + VIETNAM_MS).toISOString().slice(0, 10);
/** Số thứ tự của ngày, hai ngày liền nhau hơn kém nhau 1. */
export const dayNumber = (day: string): number => Math.round(Date.parse(day) / DAY_MS);
/** "26/12" */
export const dayLabel = (day: string): string => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;

export function readDaily(raw: unknown): DailyRecord | undefined {
  const { day, score, streak } = (raw ?? {}) as Record<string, unknown>;
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day))) return undefined;
  if (!Number.isInteger(score) || (score as number) < 1 || (score as number) > MAX_SCORE) return undefined;
  return { day, score: score as number, streak: Number.isInteger(streak) && (streak as number) > 0 ? (streak as number) : 1 };
}

/** Gộp thành tích của hai lần chơi hoặc hai máy: ngày sau thay ngày trước, cùng ngày thì lấy mốc cao hơn. */
export function joinDaily(a: DailyRecord | undefined, b: DailyRecord | undefined): DailyRecord | undefined {
  if (!a || !b) return a ?? b;
  const [old, late] = a.day <= b.day ? [a, b] : [b, a];
  const gap = dayNumber(late.day) - dayNumber(old.day);
  if (gap === 0) return { day: late.day, score: Math.max(a.score, b.score), streak: Math.max(a.streak, b.streak) };
  return gap === 1 && old.streak >= late.streak ? { ...late, streak: old.streak + 1 } : late;
}

/** Ghi thêm `mine` thì `theirs` có đổi không? */
export function dailyBeats(mine: DailyRecord | undefined, theirs: DailyRecord | undefined): boolean {
  const all = joinDaily(theirs, mine);
  return !!all && (all.day !== theirs?.day || all.score !== theirs.score || all.streak !== theirs.streak);
}

/** Chuỗi ngày còn giữ được không: hôm nay đã chơi, hoặc hôm qua chơi rồi và hôm nay còn kịp. */
export const streakOn = (r: DailyRecord | undefined, day: string): number =>
  r && [0, 1].includes(dayNumber(day) - dayNumber(r.day)) ? r.streak : 0;
