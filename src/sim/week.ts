/**
 * Tụ nghĩa tuần: năm ải mới mỗi tuần, ai cũng lập đội từ cùng mười sáu tướng, kể cả tướng chưa mở.
 * Đề tính ra từ ngày nên không cần máy chủ.
 */
import { FACTION_BY_ID, type Faction } from '../data/factions';
import type { Bond } from '../data/units';
import { WEEK_BUDGETS, weekNumber } from '../data/week';
import { WEEKS } from '../data/weeks';
import { LEAGUE_BONDS, makeStage, suggest, type Stage } from './league';

export interface Week {
  /** Thứ Hai của tuần. */
  week: string;
  /** Phe góp lính, giống nhau cho mọi người. */
  faction: Faction;
  heroes: string[];
  stages: Stage[];
  /** Mọi liên kết mà các tướng của tuần có thể tạo ra. */
  bonds: Bond[];
}

export function weekPlan(week: string): Week {
  const { house, heroes: names, stages } = WEEKS[weekNumber(week) % WEEKS.length], heroes = names.split(' ');
  return {
    week, heroes, faction: FACTION_BY_ID[house],
    stages: stages.map((row, i) => ({ ...makeStage(i + 1, row, WEEK_BUDGETS[i]), week })),
    bonds: LEAGUE_BONDS.filter((b) => b.members.filter((m) => heroes.includes(m)).length >= b.need),
  };
}

/** Đội đang dùng trong tuần. Tuần mới chưa chọn ai thì lấy đội xếp giúp. */
export function weekSquad({ week, heroes }: Week, s: Stage, saved?: { week: string; ids: string[] }): string[] {
  return saved?.week === week ? heroes.filter((id) => saved.ids.includes(id)) : suggest(s, heroes);
}
