/** Một luật lạ của trận, dùng cho thử thách ngày và Tụ nghĩa. */
import type { Perks } from './upgrades';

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
