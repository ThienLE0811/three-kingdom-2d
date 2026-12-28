/** Phần tính toán của bảng xếp hạng, không đụng tới mạng hay giao diện. */
import type { DailyRecord } from '../data/day';
import type { LeagueRecord } from '../data/league';
import type { Scores } from './scores';

export interface Player { id: string; best: Scores; daily?: DailyRecord; league?: LeagueRecord }
export interface Row { id: string; score: number; rank: number; /** Chỉ có ở Tụ nghĩa: bằng số ải thì ít điểm hơn đứng trên. */ points?: number }

/** Chọn mục này để cộng kỷ lục của mọi bản đồ. */
export const ALL_MAPS = 'all';
/** Chọn mục này để xếp theo thử thách của một ngày. */
export const DAILY = 'daily';

/** Chọn mục này để xếp theo Tụ nghĩa. */
export const LEAGUE = 'league';

/** Xếp từ cao xuống thấp. Bằng điểm thì đồng hạng: 1, 1, 3. */
export function rankPlayers(players: readonly Player[], map: string, day = ''): Row[] {
  const scoreOf = ({ best, daily, league }: Player): number =>
    map === LEAGUE ? league?.no ?? 0 : map === DAILY ? (daily?.day === day ? daily.score : 0) : map === ALL_MAPS ? Object.values(best).reduce((a, b) => a + b, 0) : best[map] ?? 0;
  const rows = players
    .map((p): Row => ({ id: p.id, rank: 0, score: scoreOf(p), ...(map === LEAGUE && { points: p.league?.points }) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || (a.points ?? 0) - (b.points ?? 0) || (a.id < b.id ? -1 : 1));
  rows.forEach((r, i) => { r.rank = i && rows[i - 1].score === r.score && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; });
  return rows;
}

/** Những dòng cần vẽ: tốp đầu, thêm dòng của mình nếu nằm ngoài tốp. */
export function visibleRows(rows: Row[], me: string | null, top = 50): Row[] {
  const head = rows.slice(0, top);
  const mine = rows.slice(top).find((r) => r.id === me);
  return mine ? [...head, mine] : head;
}
