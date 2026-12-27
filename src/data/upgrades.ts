/** Nâng cấp lâu dài mua bằng sao. Mỗi phe có sao riêng và nâng cấp riêng, chỉ có tác dụng ở các trận theo truyện. */
import type { FactionId } from './factions';

/** Phần cộng thêm mà một trận nhận được. */
export interface Perks {
  /** Quân lương đầu trận. */
  gold: number;
  /** Quân lương thêm mỗi khi gọi đợt mới, trừ đợt đầu. */
  income: number;
  /** Độ bền của thành. */
  city: number;
  atk: number;
  hp: number;
  /** Phần thời gian hồi tuyệt kỹ được rút ngắn. */
  haste: number;
  /** Số giây rút lui được bớt đi. */
  retreat: number;
  /** Tốc đánh của tướng và lính tay dài. */
  rapid: number;
  /** Tốc đánh của tướng và lính cận chiến. */
  fury: number;
  /** Phần tốc độ địch bị giảm. */
  snare: number;
}
export const NO_PERKS: Perks = { gold: 0, income: 0, city: 0, atk: 0, hp: 0, haste: 0, retreat: 0, rapid: 0, fury: 0, snare: 0 };

export interface Upgrade {
  id: string;
  name: string;
  /** Chỉ phe này mới có. */
  faction?: FactionId;
  /** Giá sao của từng cấp. */
  costs: number[];
  perk: keyof Perks;
  /** Phần cộng thêm của mỗi cấp. */
  step: number;
  /** Câu mô tả khi tổng phần cộng thêm là `v`. */
  text: (v: number) => string;
}

/** Số cấp đã mua của từng nâng cấp. */
export type Levels = Record<string, number>;

const COMMON = [2, 3, 5];
const SPECIAL = [3, 5, 7];
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Mua hết của một phe tốn đúng 75 sao, bằng số sao của 25 trận. Hậu Thế mới có 10 trận nên phải chọn. */
export const UPGRADES: Upgrade[] = [
  { id: 'khothoc', name: 'Kho thóc', costs: COMMON, perk: 'gold', step: 20, text: (v) => `Thêm ${v} quân lương đầu trận.` },
  { id: 'thanhluy', name: 'Đắp thành lũy', costs: COMMON, perk: 'city', step: 1, text: (v) => `Thành thêm ${v} độ bền.` },
  { id: 'luyenbinh', name: 'Luyện binh', costs: COMMON, perk: 'atk', step: 0.02, text: (v) => `Tướng và lính tăng ${pct(v)} sát thương.` },
  { id: 'rengiap', name: 'Rèn giáp', costs: COMMON, perk: 'hp', step: 0.04, text: (v) => `Tướng và lính tăng ${pct(v)} máu.` },
  { id: 'binhthu', name: 'Đọc binh thư', costs: COMMON, perk: 'haste', step: 0.04, text: (v) => `Tuyệt kỹ hồi nhanh hơn ${pct(v)}.` },
  { id: 'quany', name: 'Lập trại quân y', costs: COMMON, perk: 'retreat', step: 1, text: (v) => `Người rút lui trở lại sớm hơn ${v} giây.` },
  { id: 'dondien', name: 'Đồn điền Hứa Xương', faction: 'nguy', costs: SPECIAL, perk: 'income', step: 5, text: (v) => `Mỗi đợt mới nhận thêm ${v} quân lương.` },
  { id: 'liennho', name: 'Nỏ liên châu', faction: 'thuc', costs: SPECIAL, perk: 'rapid', step: 0.04, text: (v) => `Tướng và lính tay dài đánh nhanh hơn ${pct(v)}.` },
  { id: 'xichsat', name: 'Xích sắt chặn sông', faction: 'ngo', costs: SPECIAL, perk: 'snare', step: 0.02, text: (v) => `Địch đi chậm hơn ${pct(v)}.` },
  { id: 'thietky', name: 'Thiết kỵ Tịnh Châu', faction: 'quan', costs: SPECIAL, perk: 'fury', step: 0.04, text: (v) => `Tướng và lính cận chiến đánh nhanh hơn ${pct(v)}.` },
  { id: 'nuongdau', name: 'Nương dâu Thủy Kính', faction: 'hau', costs: SPECIAL, perk: 'income', step: 5, text: (v) => `Mỗi đợt mới nhận thêm ${v} quân lương.` },
];

export const upgradesOf = (f: FactionId): Upgrade[] => UPGRADES.filter((u) => !u.faction || u.faction === f);

const paid = (u: Upgrade, level: number) => u.costs.slice(0, level).reduce((s, n) => s + n, 0);
export const spentOn = (f: FactionId, levels: Levels): number => upgradesOf(f).reduce((s, u) => s + paid(u, levels[u.id] ?? 0), 0);

/** Chỉ nhận nâng cấp có thật của phe và số cấp hợp lệ, vì bản lưu có thể do phiên bản khác ghi. */
export function readLevels(f: FactionId, raw: unknown): Levels {
  const out: Levels = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const u of upgradesOf(f)) {
    const n = (raw as Record<string, unknown>)[u.id];
    if (Number.isInteger(n) && (n as number) > 0) out[u.id] = Math.min(n as number, u.costs.length);
  }
  return out;
}

export function perksOf(f: FactionId, levels: Levels): Perks {
  const out = { ...NO_PERKS };
  for (const u of upgradesOf(f)) out[u.perk] += u.step * (levels[u.id] ?? 0);
  return out;
}
