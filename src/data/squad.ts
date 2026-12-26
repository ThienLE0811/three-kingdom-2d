/** Đội hình xuất trận: mỗi trận chỉ mang được một số tướng, còn lính thì luôn đi theo. */
import type { Chapter } from './types';
import { rosterOf, type Faction } from './factions';
import { ENEMY_BY_ID } from './enemies';
import { UNIT_BY_ID, type Bond } from './units';

export const SQUAD_SIZE = 8;

export const generalsIn = (owned: string[]): string[] => owned.filter((id) => !UNIT_BY_ID[id].soldier);

/** Đội đã lưu còn người nay thuộc phe khác, chỗ của họ cần người thay. */
export const hasLeft = (f: Faction, saved: string[]): boolean => saved.some((id) => UNIT_BY_ID[id] && !rosterOf(f).includes(id));

/** Đội hình thật sự ra trận. Chưa chọn lần nào thì lấy theo thứ tự gợi ý của phe. */
export function fitSquad(f: Faction, owned: string[], saved?: string[], size = SQUAD_SIZE): string[] {
  const all = generalsIn(owned);
  if (all.length <= size) return all;
  const kept = all.filter((id) => saved?.includes(id)).slice(0, size);
  if (kept.length && !hasLeft(f, saved!)) return kept;
  const first = [...kept, ...f.line.filter((id) => all.includes(id) && !kept.includes(id))].slice(0, size);
  return all.filter((id) => first.includes(id));
}

export interface BondState { bond: Bond; on: boolean; have: number; missing: string[] }

/** Những liên kết mà đội đã có ít nhất một người, và đủ tướng trong tay để hoàn thành. */
export function bondStates(bonds: Bond[], squad: string[], owned: string[]): BondState[] {
  return bonds
    .filter((b) => b.members.filter((m) => owned.includes(m)).length >= b.need)
    .map((bond) => {
      const have = bond.members.filter((m) => squad.includes(m)).length;
      return { bond, have, on: have >= bond.need, missing: bond.members.filter((m) => owned.includes(m) && !squad.includes(m)) };
    })
    .filter((s) => s.have > 0)
    .sort((a, b) => Number(b.on) - Number(a.on));
}

/** Các loại địch của trận theo thứ tự gặp, chủ tướng xếp cuối. */
export function foesOf(chapter: Chapter): string[] {
  const all = [...new Set(chapter.waves.flat().map((g) => g.type))];
  return [...all.filter((id) => !ENEMY_BY_ID[id].boss), ...all.filter((id) => ENEMY_BY_ID[id].boss)];
}
