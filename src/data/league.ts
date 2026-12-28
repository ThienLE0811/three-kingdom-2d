/** Tụ nghĩa: tự lập đội từ tướng của bốn phe rồi đi qua ba mươi ải. Tệp này chỉ có số liệu, cách chơi nằm ở sim/league.ts. */
import type { Rule } from './rules';
import type { Role } from './types';
import type { Bond } from './units';

/** Cứ bấy nhiêu ải thì hạn mức điểm tăng một lần, và ải cuối có chủ tướng đổi thế. */
export const TIER_SIZE = 5;
/** Hạn mức điểm chiêu mộ của từng chặng năm ải. */
export const BUDGETS = [20, 22, 24, 26, 28, 30];
/** Số đội lưu được, và độ dài tên đội. */
export const TEAM_SLOTS = 5;
export const TEAM_NAME = 20;

/**
 * Điểm chiêu mộ của từng tướng, từ 5 xuống 1. Dựa trên hơn hai nghìn trận bot đánh với đội bốc ngẫu nhiên,
 * và giá quân lương với những người bot dùng chưa khéo như mưu sĩ.
 */
const RANKS: [points: number, ids: string][] = [
  [5, 'lubu quanvu dienvi luubi taothao dongtrac tonquyen chudu lucton giacatluong'],
  [4, 'masieu truonglieu nguydien truongcap tuhoang tonkien caothuan trancung vienthieu lynho nguyetanh tangba hoangtrung tumay giahu'],
  [3, 'huachu khuongduy camninh dinhphung nhactien trinhpho hoangcai trieuvan truongphi tonsach nhanluong manhhoach lumong chucdung tonthuonghuong thaisutu lukhang mocloc tuanuc bangthong quachgia chunghoi hoada lotuc phapchinh daikieu dieuthuyen vansu taophi dangngai'],
  [2, 'hahaudon truongbao bangduc taonhan quanhung hoahung quanbinh tuthu tieukieu chanco lulinh tuthinh congtontoan hahauuyen handuong tuvinh'],
  [1, 'vucam chuthai mitruc'],
];
export const PRICES: Record<string, number> = Object.fromEntries(RANKS.flatMap(([n, ids]) => ids.split(' ').map((id) => [id, n])));

/** Liên kết giữa tướng khác phe, chỉ có ở Tụ nghĩa. Không phe nào tự có đủ người cho một liên kết ở đây. */
export const CROSS_BONDS: Bond[] = [
  { id: 'x-holao', name: 'Ba anh em gặp Phi tướng', members: ['lubu', 'quanvu', 'truongphi'], need: 3, special: true, atk: 0.35, speed: 0.2, desc: 'Lã Bố, Quan Vũ, Trương Phi từng đánh nhau ở Hổ Lao, nay cùng một phía: ba người tăng 35% sát thương và đánh nhanh hơn 20%.' },
  { id: 'x-chanvac', name: 'Chân vạc một bàn', members: ['taothao', 'luubi', 'tonquyen'], need: 3, special: true, atk: 0.4, speed: 0.2, guard: 0.25, desc: 'Tào Tháo, Lưu Bị, Tôn Quyền cùng ngồi một bàn: ba người tăng 40% sát thương, 20% tốc đánh và giảm 25% sát thương nhận vào.' },
  { id: 'x-giodong', name: 'Gió đông Xích Bích', members: ['chudu', 'giacatluong'], need: 2, special: true, atk: 0.3, haste: 0.3, desc: 'Chu Du và Gia Cát Lượng: cả hai tăng 30% sát thương, tuyệt kỹ hồi nhanh hơn 30%.' },
  { id: 'x-dichthu', name: 'Kỳ phùng địch thủ', members: ['giacatluong', 'tumay'], need: 2, special: true, atk: 0.35, haste: 0.25, desc: 'Gia Cát Lượng và Tư Mã Ý thôi đấu trí với nhau: cả hai tăng 35% sát thương, tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'x-cohuu', name: 'Bạn cũ khác chiến tuyến', members: ['quanvu', 'truonglieu'], need: 2, atk: 0.25, speed: 0.1, desc: 'Quan Vũ và Trương Liêu: cả hai tăng 25% sát thương và đánh nhanh hơn 10%.' },
  { id: 'x-treoan', name: 'Treo ấn gói vàng', members: ['quanvu', 'taothao'], need: 2, haste: 0.25, guard: 0.15, desc: 'Quan Vũ và Tào Tháo: tuyệt kỹ hồi nhanh hơn 25%, giảm 15% sát thương nhận vào.' },
  { id: 'x-cotran', name: 'Cởi trần đấu ngựa', members: ['huachu', 'masieu'], need: 2, atk: 0.2, speed: 0.25, desc: 'Hứa Chử và Mã Siêu: cả hai tăng 20% sát thương và đánh nhanh hơn 25%.' },
  { id: 'x-bachma', name: 'Bạch Mã nghĩa tòng', members: ['trieuvan', 'congtontoan'], need: 2, atk: 0.3, speed: 0.2, desc: 'Triệu Vân và Công Tôn Toản: cả hai tăng 30% sát thương và đánh nhanh hơn 20%.' },
  { id: 'x-quocsac', name: 'Quốc sắc thiên hương', members: ['dieuthuyen', 'chanco', 'daikieu', 'tieukieu'], need: 3, haste: 0.4, guard: 0.2, desc: 'Có ba trong bốn người Điêu Thuyền, Chân Cơ, Đại Kiều, Tiểu Kiều: tuyệt kỹ của họ hồi nhanh hơn 40%, giảm 20% sát thương nhận vào.' },
  { id: 'x-aohong', name: 'Áo hồng ra trận', members: ['tonthuonghuong', 'nguyetanh', 'chucdung', 'lulinh'], need: 3, atk: 0.3, speed: 0.25, desc: 'Có ba trong bốn người Tôn Thượng Hương, Hoàng Nguyệt Anh, Chúc Dung, Lã Linh Khởi: họ tăng 30% sát thương và đánh nhanh hơn 25%.' },
];

/** Luật của một ải: ngoài các luật chung còn có thể hạn chế đội hình. */
export interface StageRule extends Rule {
  /** Mỗi vai mang được tối đa bấy nhiêu tướng. */
  roles?: Partial<Record<Role, number>>;
  /** Mỗi phe góp tối đa bấy nhiêu tướng. */
  perHouse?: number;
  /** Tướng đắt hơn chừng này điểm thì không ra trận. */
  priceCap?: number;
}

const RULES: StageRule[] = [
  { id: 'thuong', name: 'Không có luật lạ', desc: 'Đội nào cũng ra trận được, miễn là trong hạn mức điểm.' },
  { id: 'vongua', name: 'Vó ngựa', desc: 'Bộ binh và Cung binh địch đều đổi thành Kỵ binh. Thương binh sẽ có ích.', swap: { linh: 'ky', cung: 'ky' } },
  { id: 'tuongkhien', name: 'Tường khiên', desc: 'Bộ binh và Cung binh địch đều đổi thành Thuẫn binh giáp dày. Hợp với mưu sĩ và đòn xuyên giáp.', swap: { linh: 'thuan', cung: 'thuan' } },
  { id: 'bongdem', name: 'Bóng trong đêm', desc: 'Bộ binh và Cung binh địch đều đổi thành Thích khách, lách qua được người chặn đầu tiên.', swap: { linh: 'thichkhach', cung: 'thichkhach' } },
  { id: 'hulua', name: 'Hũ lửa', desc: 'Bộ binh địch đều đổi thành Cảm tử quân, nổ khi bị chặn. Hạ chúng từ xa.', swap: { linh: 'camtu' } },
  { id: 'gap', name: 'Hành quân gấp', desc: 'Địch đi nhanh hơn 20%.', perks: { snare: -0.2 } },
  { id: 'khocan', name: 'Kho cạn', desc: 'Đầu trận ít hơn 250 quân lương. Nên có tướng rẻ.', perks: { gold: -250 } },
  { id: 'thanhnut', name: 'Thành nứt', desc: 'Thành chỉ còn 12 độ bền.', perks: { city: -8 } },
  { id: 'duongxa', name: 'Đường lui xa', desc: 'Người rút lui trở lại chậm gấp đôi. Hợp với người chữa thương.', perks: { retreat: -14 } },
  { id: 'nam', name: 'Ít mà tinh', desc: 'Chỉ mang được 5 tướng, nhưng quân mình tăng 25% sát thương và máu.', squad: 5, perks: { atk: 0.25, hp: 0.25 } },
  { id: 'khonglinh', name: 'Quân doanh trống', desc: 'Không có lính thường, chỉ có tướng.', noSoldiers: true },
  { id: 'chieu', name: 'Chiêu nối chiêu', desc: 'Tuyệt kỹ hồi nhanh hơn 30%.', perks: { haste: 0.3 } },
  { id: 'giaplaca', name: 'Giáp lá cà', desc: 'Tướng và lính cận chiến đánh nhanh hơn 40%.', perks: { fury: 0.4 } },
  { id: 'muaten', name: 'Trời mưa tên', desc: 'Tướng và lính tay dài đánh nhanh hơn 40%.', perks: { rapid: 0.4 } },
  { id: 'camquat', name: 'Quạt lông gác lại', desc: 'Mưu sĩ không ra trận.', roles: { mage: 0 } },
  { id: 'xahauphuong', name: 'Xa hậu phương', desc: 'Tướng hỗ trợ không ra trận.', roles: { support: 0 } },
  { id: 'daycung', name: 'Mưa ướt dây cung', desc: 'Tướng tay dài không ra trận.', roles: { ranged: 0 } },
  { id: 'duonghep', name: 'Đường hẹp', desc: 'Chỉ mang được tối đa 2 tướng cận chiến.', roles: { melee: 2 } },
  { id: 'chiaphe', name: 'Bốn phương góp sức', desc: 'Mỗi phe chỉ góp tối đa 2 tướng.', perHouse: 2 },
  { id: 'vodanh', name: 'Người ít tiếng tăm', desc: 'Chỉ tướng từ 3 điểm trở xuống được ra trận.', priceCap: 3 },
];
export const STAGE_RULES: Record<string, StageRule> = Object.fromEntries(RULES.map((r) => [r.id, r]));

/**
 * Ba mươi ải: bản đồ, luật, và máu cùng sức đánh của địch nhân lên bấy nhiêu lần so với trận gốc.
 * Số nhân đo bằng bot với nhiều kiểu đội khác nhau, xem tests/balance-league.test.ts.
 */
export const STAGES: [chapter: string, rule: string, power: number][] = [
  ['nguuchu', 'thuong', 1.7], ['duyenchau', 'vongua', 1.8], ['tythuy', 'nam', 2.9], ['huynhduong', 'chiaphe', 1.4], ['hoike', 'thanhnut', 1.4],
  ['quando', 'muaten', 1.15], ['bacvong', 'hulua', 1.24], ['tuyenthanh', 'bongdem', 0.7], ['tanda', 'tuongkhien', 0.92], ['gianglang', 'xahauphuong', 1.15],
  ['xichbich', 'chieu', 1.24], ['vaytieubai', 'giaplaca', 0.72], ['nhutu', 'khonglinh', 1.02], ['bachlang', 'gap', 1.04], ['phanthanh', 'duongxa', 0.78],
  ['hopphi', 'nam', 1.93], ['osao', 'khocan', 0.5], ['bachde', 'camquat', 1.43], ['quanglang', 'vongua', 0.95], ['giamanh', 'vodanh', 0.6],
  ['thachdinh', 'chiaphe', 1.3], ['lieudong', 'daycung', 1.25], ['nhaidinh', 'duonghep', 0.93], ['camdai', 'gap', 0.79], ['taylang', 'thanhnut', 1.5],
  ['hoainam', 'khonglinh', 1.9], ['ngankhanh', 'hulua', 1.18], ['tacoc', 'duongxa', 1.95], ['vuxuong', 'tuongkhien', 1.55], ['truongan', 'thuong', 1.98],
];
export const LEAGUE_LENGTH = STAGES.length;

/** Hạn mức điểm của ải `no`, đếm từ 1. */
export const budgetOf = (no: number): number => BUDGETS[Math.floor((no - 1) / TIER_SIZE)];

/** Điểm của đội rẻ nhất từng thắng mỗi ải, khóa là số thứ tự ải. */
export type Lows = Record<string, number>;
/** Thành tích để xếp hạng: đã qua bao nhiêu ải, và tổng điểm của các đội rẻ nhất. */
export interface LeagueRecord { no: number; points: number }

/** Ải đã qua mà chưa ghi điểm, vì thắng từ trước khi có bảng xếp hạng, thì tính bằng hạn mức. */
export const leagueRecord = (no: number, lows: Lows = {}): LeagueRecord | undefined =>
  no > 0 ? { no, points: Array.from({ length: no }, (_, i) => lows[i + 1] ?? budgetOf(i + 1)).reduce((a, b) => a + b, 0) } : undefined;

/** Qua nhiều ải hơn thì hơn, bằng nhau thì ít điểm hơn là hơn. */
export const leagueBeats = (a?: LeagueRecord, b?: LeagueRecord): boolean => !!a && (!b || a.no > b.no || (a.no === b.no && a.points < b.points));

/** Dữ liệu tải về có thể sai, nên chỉ nhận ải có thật và điểm trong hạn mức. */
export function readLows(raw: unknown): Lows {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([k, n]) => {
    const no = Number(k);
    return String(no) === k && Number.isInteger(no) && no >= 1 && no <= LEAGUE_LENGTH && Number.isInteger(n) && n >= 1 && n <= budgetOf(no);
  }));
}

export function readLeagueRecord(raw: unknown): LeagueRecord | undefined {
  const { no, points } = (raw ?? {}) as Partial<LeagueRecord>;
  return Number.isInteger(no) && no! >= 1 && no! <= LEAGUE_LENGTH && Number.isInteger(points) && points! >= no! && points! <= leagueRecord(no!)!.points ? { no: no!, points: points! } : undefined;
}
