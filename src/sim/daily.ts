/**
 * Thử thách mỗi ngày: thủ vô tận với bản đồ, tướng được mời và hai luật lạ chọn theo ngày.
 * Mọi thứ tính ra từ ngày nên không cần máy chủ, và ai cũng gặp đúng một trận như nhau.
 */
import { HOUSES, HOUSE_BONDS, HOUSE_UNITS, rosterOf, type Faction } from '../data/factions';
import { dayNumber } from '../data/day';
import { SQUAD_SIZE } from '../data/squad';
import type { Chapter, Role } from '../data/types';
import { UNIT_BY_ID, type Bond } from '../data/units';
import { NO_PERKS, type Perks } from '../data/upgrades';
import { makeRng, type Twist } from './battle';

export interface Rule {
  id: string;
  name: string;
  desc: string;
  /** Số tướng được mang, nếu khác thường lệ. */
  squad?: number;
  /** Không có lính thường. */
  noSoldiers?: boolean;
  perks?: Partial<Perks>;
  /** Loại lính địch này đổi thành loại khác. */
  swap?: Record<string, string>;
  /** Máu địch nhân lên bấy nhiêu lần. */
  foeHp?: number;
}

/** Luật về quân mình. Mỗi ngày một luật. */
export const TEAM_RULES: Rule[] = [
  { id: 'nam', name: 'Ít mà tinh', desc: 'Chỉ mang được 5 tướng, nhưng quân mình tăng 25% sát thương và máu.', squad: 5, perks: { atk: 0.25, hp: 0.25 } },
  { id: 'khonglinh', name: 'Quân doanh trống', desc: 'Không có lính thường, chỉ có tướng.', noSoldiers: true },
  { id: 'chieu', name: 'Chiêu nối chiêu', desc: 'Tuyệt kỹ hồi nhanh hơn 30%.', perks: { haste: 0.3 } },
  { id: 'giaplaca', name: 'Giáp lá cà', desc: 'Tướng và lính cận chiến đánh nhanh hơn 40%.', perks: { fury: 0.4 } },
  { id: 'muaten', name: 'Trời mưa tên', desc: 'Tướng và lính tay dài đánh nhanh hơn 40%.', perks: { rapid: 0.4 } },
  { id: 'duongxa', name: 'Đường lui xa', desc: 'Người rút lui trở lại chậm gấp đôi.', perks: { retreat: -14 } },
];

/** Luật về quân địch và thành. Mỗi ngày một luật. */
export const FIELD_RULES: Rule[] = [
  { id: 'vongua', name: 'Vó ngựa', desc: 'Bộ binh, Cung binh và Thuẫn binh địch đều đổi thành Kỵ binh, nhưng địch ít hơn 15% máu.', swap: { linh: 'ky', cung: 'ky', thuan: 'ky' }, foeHp: 0.85 },
  { id: 'gap', name: 'Hành quân gấp', desc: 'Địch đi nhanh hơn 20%.', perks: { snare: -0.2 } },
  { id: 'khocan', name: 'Kho cạn', desc: 'Đầu trận chỉ có một nửa quân lương.', perks: { gold: -240 } },
  { id: 'khoday', name: 'Kho đầy', desc: 'Đầu trận có thêm 500 quân lương, nhưng địch nhiều hơn 25% máu.', perks: { gold: 500 }, foeHp: 1.25 },
  { id: 'thanhthung', name: 'Thành nứt', desc: 'Thành chỉ còn 12 độ bền.', perks: { city: -8 } },
];

/** Trà quán mời bấy nhiêu tướng mỗi vai, xen kẽ để lấy mấy người đầu cũng thành một đội cân đối. */
const SEATS: Role[] = ['melee', 'ranged', 'support', 'mage', 'melee', 'ranged', 'melee', 'support', 'mage', 'melee', 'ranged', 'support'];
export const FLAG_NEED = 3;
const FLAG_ATK = 0.15;

export interface Daily {
  day: string;
  faction: Faction;
  chapter: Chapter;
  /** Vị trí của bản đồ trong chiến dịch của phe. */
  index: number;
  rules: Rule[];
  /** Tướng được mời, từ cả bốn phe. Mấy người đầu là đội gợi ý. */
  guests: string[];
  soldiers: string[];
  /** Số tướng được mang. */
  size: number;
  /** Mọi liên kết mà các tướng được mời có thể tạo ra. */
  bonds: Bond[];
  perks: Perks;
  /** Mỗi trận gọi lại một lần, để đợt quân luôn bắt đầu từ đầu. */
  twist: () => Twist;
}

/** Tướng của cùng một phe đứng chung thì mạnh hơn. Ai thuộc hai phe thì tính cho cả hai. */
const flagBonds = (guests: string[]): Bond[] => HOUSES.map((f): Bond => ({
  id: `co-${f.id}`, name: `Chung cờ ${f.name}`, members: guests.filter((id) => rosterOf(f).includes(id)), need: FLAG_NEED, atk: FLAG_ATK,
  desc: `Có từ ${FLAG_NEED} tướng ${f.name} trở lên: họ tăng ${Math.round(FLAG_ATK * 100)}% sát thương.`,
})).filter((b) => b.members.length >= b.need);

export function dailyOf(day: string): Daily {
  const n = dayNumber(day), rng = makeRng(n * 7919);
  const shuffled = <T>(list: readonly T[]): T[] => list.map((v) => ({ v, k: rng() })).sort((a, b) => a.k - b.k).map((o) => o.v);
  // Phe và luật xoay vòng để mấy ngày liền không gặp lại nhau, còn bản đồ và tướng thì bốc theo ngày.
  const faction = HOUSES[(n + Math.floor(n / 12)) % HOUSES.length];
  const index = Math.floor(rng() * faction.chapters.length);
  const rules = [TEAM_RULES[n % TEAM_RULES.length], FIELD_RULES[n % FIELD_RULES.length]];

  // Người sắp gặp ở phía địch thì không mời.
  const foes = new Set(faction.endlessBosses.flat());
  const free = shuffled(HOUSE_UNITS.filter((u) => !u.soldier && !foes.has(u.id)).map((u) => u.id));
  // Hôm nào cũng có sẵn người cho ít nhất một liên kết đặc biệt.
  const bond = shuffled(HOUSE_BONDS.filter((b) => b.special && b.members.filter((m) => free.includes(m)).length >= b.need))[0];
  const seats = [...SEATS];
  const invited: string[] = [];
  const invite = (id: string) => {
    const seat = seats.indexOf(UNIT_BY_ID[id].role);
    if (seat < 0) return;
    seats.splice(seat, 1);
    invited.push(id);
  };
  shuffled(bond.members.filter((m) => free.includes(m))).slice(0, bond.need).forEach(invite);
  while (seats.length) invite(free.find((id) => UNIT_BY_ID[id].role === seats[0] && !invited.includes(id))!);
  // Xếp lại theo thứ tự ghế: đội gợi ý luôn cân vai, trong mỗi vai thì người của liên kết đứng trước.
  const guests = SEATS.map((role) => invited.splice(invited.findIndex((id) => UNIT_BY_ID[id].role === role), 1)[0]);

  const perks = { ...NO_PERKS };
  for (const r of rules) for (const [k, v] of Object.entries(r.perks ?? {}) as [keyof Perks, number][]) perks[k] += v;
  const flags = flagBonds(guests);
  return {
    day, faction, chapter: faction.chapters[index], index, rules, guests, perks,
    soldiers: rules.some((r) => r.noSoldiers) ? [] : rosterOf(faction).filter((id) => UNIT_BY_ID[id].soldier),
    size: Math.min(...rules.map((r) => r.squad ?? SQUAD_SIZE)),
    bonds: [...HOUSE_BONDS.filter((b) => b.members.filter((m) => guests.includes(m)).length >= b.need), ...flags],
    twist: () => ({
      waves: makeRng(n * 104_729),
      foeHp: rules.reduce((k, r) => k * (r.foeHp ?? 1), 1),
      swap: Object.assign({}, ...rules.map((r) => r.swap ?? {})),
      bonds: flags,
    }),
  };
}

/** Đội ra trận: người chơi đã chọn trong ngày thì giữ, chưa thì lấy đội gợi ý. */
export function dailySquad(d: Daily, saved?: { day: string; ids: string[] }): string[] {
  const kept = saved?.day === d.day ? d.guests.filter((id) => saved.ids.includes(id)).slice(0, d.size) : [];
  return kept.length ? kept : d.guests.slice(0, d.size);
}
