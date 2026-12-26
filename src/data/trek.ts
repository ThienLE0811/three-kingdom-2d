/** Viễn chinh: bảo vật nhặt được trên đường và các mức khó. Tệp này chỉ có số liệu, cách chơi nằm ở sim/trek.ts. */
import type { Perks } from './upgrades';

/** Số trận của một chuyến. */
export const TREK_LENGTH = 10;
/** Số tướng được chọn lúc lên đường. */
export const TREK_START = 3;
/** Quân lương đầu trận được thêm, bù cho đội còn ít người. */
export const TREK_GOLD = 80;
/** Độ bền thành được sửa khi chọn phần thưởng sửa thành. */
export const TREK_REPAIR = 8;
/** Rời trận giữa chừng thì ngoài phần đã mất, thành mất thêm bấy nhiêu. */
export const TREK_FLEE = 2;

export interface Relic {
  id: string;
  name: string;
  desc: string;
  perks?: Partial<Perks>;
  /** Thắng mỗi trận thì thành tự sửa bấy nhiêu độ bền. */
  mend?: number;
}

/** Mỗi món chỉ gặp một lần trong một chuyến, và có tác dụng tới hết chuyến. */
export const RELICS: Relic[] = [
  { id: 'thanhcong', name: 'Kiếm Thanh Công', desc: 'Quân mình tăng 12% sát thương.', perks: { atk: 0.12 } },
  { id: 'danggiap', name: 'Giáp mây', desc: 'Quân mình tăng 20% máu.', perks: { hp: 0.2 } },
  { id: 'quatlong', name: 'Quạt lông vũ', desc: 'Tuyệt kỹ hồi nhanh hơn 20%.', perks: { haste: 0.2 } },
  { id: 'phuongthien', name: 'Phương Thiên Họa Kích', desc: 'Tướng và lính cận chiến đánh nhanh hơn 20%.', perks: { fury: 0.2 } },
  { id: 'liennho', name: 'Nỏ liên châu', desc: 'Tướng và lính tay dài đánh nhanh hơn 20%.', perks: { rapid: 0.2 } },
  { id: 'xichtho', name: 'Ngựa Xích Thố', desc: 'Người rút lui trở lại sớm hơn 5 giây.', perks: { retreat: 5 } },
  { id: 'mocnguu', name: 'Mộc ngưu lưu mã', desc: 'Mỗi đợt mới nhận thêm 20 quân lương.', perks: { income: 20 } },
  { id: 'osao', name: 'Kho lương Ô Sào', desc: 'Đầu mỗi trận có thêm 120 quân lương.', perks: { gold: 120 } },
  { id: 'battran', name: 'Bát trận đồ', desc: 'Địch đi chậm hơn 8%.', perks: { snare: 0.08 } },
  { id: 'ngocty', name: 'Ngọc tỷ truyền quốc', desc: 'Quân mình tăng 6% sát thương và 10% máu, tuyệt kỹ hồi nhanh hơn 8%.', perks: { atk: 0.06, hp: 0.1, haste: 0.08 } },
  { id: 'daluy', name: 'Lũy đá', desc: 'Thành thêm 5 độ bền.', perks: { city: 5 } },
  { id: 'thanhlong', name: 'Thanh Long Yển Nguyệt Đao', desc: 'Quân mình tăng 6% sát thương, tướng và lính cận chiến đánh nhanh hơn 10%.', perks: { atk: 0.06, fury: 0.1 } },
  { id: 'cungthan', name: 'Cung Dưỡng Do Cơ', desc: 'Quân mình tăng 6% sát thương, tướng và lính tay dài đánh nhanh hơn 10%.', perks: { atk: 0.06, rapid: 0.1 } },
  { id: 'binhphap', name: 'Binh pháp Tôn Tử', desc: 'Tuyệt kỹ hồi nhanh hơn 12%, địch đi chậm hơn 4%.', perks: { haste: 0.12, snare: 0.04 } },
  { id: 'tieuvi', name: 'Đàn Tiêu Vĩ', desc: 'Tuyệt kỹ hồi nhanh hơn 12%, quân mình tăng 8% máu.', perks: { haste: 0.12, hp: 0.08 } },
  { id: 'minhquang', name: 'Giáp Minh Quang', desc: 'Quân mình tăng 12% máu, người rút lui trở lại sớm hơn 2 giây.', perks: { hp: 0.12, retreat: 2 } },
  { id: 'dongtuoc', name: 'Ngói đài Đồng Tước', desc: 'Đầu mỗi trận có thêm 60 quân lương, mỗi đợt mới nhận thêm 10.', perks: { gold: 60, income: 10 } },
  { id: 'thomoc', name: 'Đội thợ mộc', desc: 'Sau mỗi trận thắng, thành tự sửa 2 độ bền.', mend: 2 },
];
export const RELIC_BY_ID: Record<string, Relic> = Object.fromEntries(RELICS.map((r) => [r.id, r]));

/** Điều mà một mức thêm vào. Mức sau giữ nguyên mọi điều của các mức trước. */
export interface TrekRule {
  desc: string;
  /** Máu và sức đánh của địch cộng thêm bấy nhiêu phần. */
  foe?: number;
  perks?: Partial<Perks>;
  /** Mỗi lần sửa thành được ít đi bấy nhiêu. */
  repair?: number;
  /** Lúc lên đường thành đã mất sẵn bấy nhiêu độ bền. */
  worn?: number;
}

/** Phần tử đầu là mức 1, không thêm gì. */
export const TREK_RULES: TrekRule[] = [
  { desc: '' },
  { desc: 'Địch mạnh hơn 8%.', foe: 0.08 },
  { desc: 'Đầu mỗi trận ít hơn 40 quân lương.', perks: { gold: -40 } },
  { desc: 'Địch mạnh hơn 8%.', foe: 0.08 },
  { desc: 'Mỗi lần sửa thành được ít hơn 3 độ bền.', repair: 3 },
  { desc: 'Địch mạnh hơn 8%.', foe: 0.08 },
  { desc: 'Người rút lui trở lại muộn hơn 4 giây.', perks: { retreat: -4 } },
  { desc: 'Địch mạnh hơn 8%.', foe: 0.08 },
  { desc: 'Địch đi nhanh hơn 6%.', perks: { snare: -0.06 } },
  { desc: 'Địch mạnh hơn 8%, và lúc lên đường thành đã mất sẵn 5 độ bền.', foe: 0.08, worn: 5 },
];
export const TREK_LEVELS = TREK_RULES.length;

/**
 * Máu và sức đánh của địch ở mức 1 so với trận gốc trong chiến dịch, từ trận đầu tới trận cuối của chuyến.
 * Thấp hơn 1 vì đội chỉ có vài người và thành không được sửa sau mỗi trận. Đo bằng bot: chơi khéo đi trọn mức 1 khoảng
 * hai phần ba số chuyến, chơi trung bình khoảng một nửa; ở mức 10 thì chơi khéo cũng chỉ trọn khoảng một phần mười.
 */
export const TREK_POWER = [0.64, 0.58, 0.5, 0.54, 0.45, 0.47, 0.56, 0.57, 0.61, 0.64];
