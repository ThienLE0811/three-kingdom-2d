/** Tuần của Tụ nghĩa tuần và thành tích trong tuần. Đề của từng tuần nằm ở weeks.ts. Không đụng tới mạng, giao diện hay bản lưu. */
import { dayLabel, dayNumber } from './day';
import { leagueBeats, type LeagueRecord, type Lows } from './league';

/** Hạn mức điểm chiêu mộ của từng ải trong tuần. */
export const WEEK_BUDGETS = [20, 22, 24, 26, 28];
export const WEEK_LENGTH = WEEK_BUDGETS.length;

/** Điểm của đội rẻ nhất từng thắng mỗi ải. `week` là ngày thứ Hai, dạng 2026-12-28. */
export interface WeekRecord { week: string; lows: Lows }
/** Phần đưa lên bảng xếp hạng: qua mấy ải và tổng điểm. */
export interface WeekScore extends LeagueRecord { week: string }

/** Số thứ tự của tuần chứa ngày này, hai tuần liền nhau hơn kém nhau 1. */
export const weekNumber = (day: string): number => Math.floor((dayNumber(day) + 3) / 7);
const shift = (day: string, by: number): string => new Date((dayNumber(day) + by) * 86_400_000).toISOString().slice(0, 10);
/** Thứ Hai của tuần chứa ngày này. */
export const weekOf = (day: string): string => shift(day, weekNumber(day) * 7 - 3 - dayNumber(day));
/** "28/12 đến 3/1" */
export const weekLabel = (week: string): string => `${dayLabel(week)} đến ${dayLabel(shift(week, 6))}`;

const isWeek = (w: unknown): w is string => typeof w === 'string' && /^\d{4}-\d\d-\d\d$/.test(w) && !Number.isNaN(Date.parse(w)) && weekOf(w) === w;

/** Các ải phải qua lần lượt, nên chỉ tính đoạn liền từ ải 1. */
export function weekScore(r: WeekRecord | undefined): WeekScore | undefined {
  let no = 0, points = 0;
  while (r?.lows[no + 1]) points += r.lows[++no];
  return no ? { week: r!.week, no, points } : undefined;
}

/** Dữ liệu tải về có thể sai, nên chỉ nhận ải có thật và điểm trong hạn mức. */
export function readWeek(raw: unknown): WeekRecord | undefined {
  const { week, lows } = (raw ?? {}) as Record<string, unknown>;
  if (!isWeek(week) || !lows || typeof lows !== 'object') return undefined;
  const good = Object.fromEntries(WEEK_BUDGETS.map((top, i) => [i + 1, (lows as Lows)[i + 1], top]).filter(([, n, top]) => Number.isInteger(n) && n >= 1 && n <= top).map(([no, n]) => [no, n]));
  return Object.keys(good).length ? { week, lows: good } : undefined;
}

export function readWeekScore(raw: unknown): WeekScore | undefined {
  const { week, no, points } = (raw ?? {}) as Partial<WeekScore>;
  if (!isWeek(week) || !Number.isInteger(no) || no! < 1 || no! > WEEK_LENGTH || !Number.isInteger(points)) return undefined;
  return points! >= no! && points! <= WEEK_BUDGETS.slice(0, no).reduce((a, b) => a + b, 0) ? { week, no: no!, points: points! } : undefined;
}

/** Tuần sau thay tuần trước, cùng tuần thì mỗi ải lấy đội rẻ hơn. */
export function joinWeek(a: WeekRecord | undefined, b: WeekRecord | undefined): WeekRecord | undefined {
  if (!a || !b) return a ?? b;
  if (a.week !== b.week) return a.week > b.week ? a : b;
  const lows = { ...a.lows };
  for (const [no, n] of Object.entries(b.lows)) lows[no] = Math.min(lows[no] ?? n, n);
  return { week: a.week, lows };
}

/** Ghi thêm `mine` thì `theirs` có đổi không? */
export function weekBeats(mine: WeekRecord | undefined, theirs: WeekRecord | undefined): boolean {
  if (!mine || !theirs || mine.week !== theirs.week) return !!mine && (!theirs || mine.week > theirs.week);
  return Object.entries(mine.lows).some(([no, n]) => n < (theirs.lows[no] ?? Infinity));
}

export const weekScoreBeats = (a?: WeekScore, b?: WeekScore): boolean => !!a && (!b || a.week > b.week || (a.week === b.week && leagueBeats(a, b)));
