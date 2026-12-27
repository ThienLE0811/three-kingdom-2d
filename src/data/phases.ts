/**
 * Trùm nhiều giai đoạn: trận cuối mỗi hồi và vài trận nổi tiếng khác, chủ tướng địch còn nửa máu thì đổi cách đánh.
 * Gắn với bản đồ chứ không gắn với người, vì cùng một người ở trận khác lại có chuyện khác. Vô tận không dùng tới.
 */
import { ENEMY_BY_ID } from './enemies';
import type { BossAbility, EnemyDef } from './types';

export interface Phase {
  boss: string;
  name: string;
  /** Câu trùm nói lúc đổi thế. */
  line: string;
  /** Điều vừa thay đổi, viết cho người chơi đọc. */
  effect: string;
  /** Đổi thế khi còn bấy nhiêu phần máu. 0 là ngã xuống rồi mới đứng dậy. */
  at: number;
  /** Hồi lên tới bấy nhiêu phần máu. */
  heal?: number;
  /** Những chiêu tung ngay lúc đổi thế, lần lượt từng chiêu. */
  cast: BossAbility[];
  /** Chỉ số và ngoại hình từ đây tới cuối trận. */
  next: EnemyDef;
}

interface Change {
  at?: number;
  heal?: number;
  cast?: BossAbility[];
  /** Nhân lên bấy nhiêu lần. `every` là nhịp ra chiêu, nhỏ hơn 1 là dày hơn. */
  speed?: number;
  atk?: number;
  interval?: number;
  every?: number;
  /** Cộng thêm, âm là bớt. */
  armor?: number;
  drum?: EnemyDef['drum'];
  /** Xuống ngựa. */
  foot?: boolean;
  /** Bỏ những chiêu có tên này. */
  drop?: string[];
}

function phase(boss: string, name: string, line: string, effect: string, c: Change): Phase {
  const def = ENEMY_BY_ID[boss];
  const next: EnemyDef = {
    ...def,
    speed: def.speed * (c.speed ?? 1),
    atk: def.atk * (c.atk ?? 1),
    interval: def.interval * (c.interval ?? 1),
    armor: Math.max(0, def.armor + (c.armor ?? 0)),
    drum: c.drum,
    abilities: def.abilities!.filter((a) => !c.drop?.includes(a.name)).map((a) => ({ ...a, every: a.every * (c.every ?? 1) })),
    look: c.foot ? { ...def.look!, mount: undefined } : def.look,
  };
  return { boss, name, line, effect, at: c.at ?? 0.5, heal: c.heal, cast: c.cast ?? [], next };
}

const call = (name: string, type: string, n: number): BossAbility => ({ kind: 'summon', name, every: 0, type, n });
const strike = (name: string, dmg: number, stun: number, n: number): BossAbility => ({ kind: 'bolt', name, every: 0, dmg, stun, n });
const times = (n: number, a: BossAbility): BossAbility[] => Array.from({ length: n }, () => a);

/** Theo mã bản đồ. */
export const PHASES: Record<string, Phase> = {
  // ---------- Ngụy ----------
  thoxuan: phase('vienthuat', 'Cận vệ tử chiến', 'Trẫm khát! Mang nước mật lại đây, còn các ngươi ra chặn hết cho trẫm!',
    'Cận vệ kéo ra che cho Viên Thuật.', { cast: [call('Hộ giá!', 'thuan', 4)] }),
  haphi: phase('lubu', 'Mất Xích Thố', 'Kẻ nào trộm ngựa của ta? Không ngựa thì ta đánh bộ!',
    'Lã Bố xuống ngựa: đi chậm hơn nhưng đánh đau hơn.', { foot: true, speed: 0.75, atk: 1.25, drop: ['Xích Thố'] }),
  gianglang: phase('chudu', 'Vết tên vỡ miệng', 'Vết thương này đã là gì. Đốt tiếp cho ta, đốt cả con sông!',
    'Chu Du phóng hỏa dày hơn hẳn.', { every: 0.65 }),
  phannguy: phase('quanvu', 'Cạo xương trị độc', 'Cạo xương ta còn ngồi đánh cờ được, mũi tên này có đáng gì!',
    'Quan Vũ hồi lại một phần máu.', { heal: 0.6 }),
  doancoc: phase('khuongduy', 'Gan to bằng quả trứng', 'Thừa tướng giao việc này cho ta. Ta còn đứng thì chưa ai được lui!',
    'Khương Duy ra đòn nhanh hơn.', { interval: 0.8 }),
  kiennghiep: phase('tonhao', 'Ép quân tử chiến', 'Đuổi hết chúng ra! Kẻ nào lui, trẫm lột da cả nhà!',
    'Một toán cảm tử ôm hũ lửa chạy ra. Hãy bắn hạ từ xa.', { cast: [call('Ai lui thì chém!', 'camtu', 5)] }),

  // ---------- Thục ----------
  khanvang: phase('truonggiac', 'Trời vàng phải lên', 'Trời xanh đã chết, trời vàng phải lên! Sét đâu, đánh xuống cho ta!',
    'Trương Giác gọi sét đánh liên tiếp.', { cast: times(4, strike('Hoàng Thiên lôi', 60, 0.8, 1)) }),
  holao: phase('lubu', 'Xuống ngựa', 'Ba anh em cùng lên một lượt à? Được, ta xuống ngựa tiếp cả ba!',
    'Lã Bố đánh bộ: đi chậm hơn nhưng đánh đau hơn.', { foot: true, speed: 0.75, atk: 1.25, drop: ['Xích Thố'] }),
  cothanh: phase('saiduong', 'Ba hồi trống', 'Trống đã dứt ba hồi mà ta vẫn còn đây! Quan Vũ, trả mạng cháu ta!',
    'Sái Dương thúc ngựa, đi và đánh đều nhanh hơn.', { speed: 1.25, interval: 0.85 }),
  linhlang: phase('hinhdaovinh', 'Trá hàng', 'Khoan, ta xin hàng! ...Lừa được các ngươi rồi nhé!',
    'Hình Đạo Vinh nhân lúc xin hàng dựng lên một lớp khiên.', { cast: [{ kind: 'shield', name: 'Lừa được rồi!', every: 0, amount: 0.16 }] }),
  phanthanh: phase('bangduc', 'Quan tài để sẵn', 'Quan tài ta mang theo đây. Không của các ngươi thì của ta!',
    'Bàng Đức liều mạng: đánh đau hơn nhưng giáp mỏng đi.', { atk: 1.3, armor: -25 }),
  lothuy: phase('manhhoach', 'Ta chưa phục!', 'Lần này là do ta trượt chân. Đánh lại!',
    'Mạnh Hoạch ngã xuống rồi đứng dậy đánh tiếp.', { at: 0, heal: 0.25 }),
  kiemcac: phase('chunghoi', 'Hai mươi vạn trong tay', 'Trong tay ta có hai mươi vạn quân, còn phải nghe lệnh ai nữa!',
    'Chung Hội gọi trọng kỵ ra trận.', { cast: [call('Trọng kỵ đâu?', 'trongky', 3)] }),
  truongan: phase('tumachieu', 'Xưng Tấn vương', 'Lòng ta người đi đường cũng biết, giấu làm gì nữa! Nổi trống lên!',
    'Quân đứng gần Tư Mã Chiêu đi và đánh nhanh hơn.', { drum: { radius: 2.2, haste: 0.35 } }),

  // ---------- Ngô ----------
  hoike: phase('vuonglang', 'Phần thứ hai', 'Khoan đã, lão phu mới nói xong phần mở đầu! Nghe cho hết!',
    'Vương Lãng giảng thêm một hồi, ai nghe phải cũng choáng.', { cast: times(3, strike('Lại nói về đạo trời', 45, 2, 1)) }),
  namquan: phase('taonhan', 'Phá vây cứu người', 'Mở cổng! Anh em ta còn ở ngoài đó, theo ta ra đón về!',
    'Tào Nhân bỏ thế thủ: đi và đánh nhanh hơn nhưng giáp mỏng đi.', { speed: 1.35, interval: 0.8, armor: -25 }),
  dilang: phase('luubi', 'Lời thề vườn đào', 'Vân Trường, Dực Đức, đợi anh thêm một chút nữa thôi!',
    'Lưu Bị hồi sức cho cả đạo quân và giục họ xông lên.', { cast: [{ kind: 'rally', name: 'Không cầu sinh cùng ngày!', every: 0, haste: 0.6, dur: 7, heal: 0.4 }] }),
  taylang: phase('duongtrieu', 'Phá vòng lũy ngoài', 'Vòng lũy sắp vỡ rồi! Cung thủ lên hết đây, bắn yểm trợ cho ta!',
    'Dương Triệu gọi một toán cung thủ.', { cast: [call('Bắn yểm trợ!', 'cung', 6)] }),
  thachdau: phase('vuongtuan', 'Gió thuận', 'Gió đang thuận, thuyền ta không dừng lại được đâu!',
    'Vương Tuấn tiến nhanh hơn hẳn. Chặn cho kỹ.', { speed: 1.5 }),

  // ---------- Quần Hùng ----------
  truonganloan: phase('lythoi', 'Mời thầy cúng', 'Thầy cúng đâu? Mời quỷ thần về giúp quân ta!',
    'Thuật sĩ kéo ra chữa thương cho địch. Nên hạ trước.', { cast: [call('Quỷ thần phù hộ!', 'phap', 3)] }),
  bachmonlau: phase('taothao', 'Hổ Báo Kỵ', 'Hổ Báo Kỵ đâu? Xông lên, bắt sống Lã Bố cho ta!',
    'Tào Tháo tung ra đội trọng kỵ tinh nhuệ.', { cast: [call('Hổ Báo Kỵ!', 'trongky', 3)] }),
  giunghiep: phase('taohong', 'Nhường ngựa', 'Ngựa ta đã nhường cho chúa công. Ta đứng đây, ai qua được thì qua!',
    'Tào Hồng xuống ngựa: đi chậm hơn nhưng giáp dày lên.', { foot: true, speed: 0.75, armor: 40 }),
  giamanh: phase('truongphi', 'Cởi mũ giáp', 'Đánh thế này mới đã! Mặc giáp vướng quá, cởi ra, trăm hiệp nữa!',
    'Trương Phi cởi mũ giáp: ra đòn nhanh hơn nhưng dễ trúng thương.', { interval: 0.7, armor: -20 }),
  banxa: phase('giacatluong', 'Thả thú gỗ', 'Bảy lần bắt, bảy lần tha. Mạnh Hoạch, ra xem thú gỗ của ta đây.',
    'Gia Cát Lượng thả thú gỗ, không ai chặn được. Dồn sức phá trước khi nó tới cổng.', { cast: [call('Thú gỗ phun lửa', 'xungxa', 1)] }),

  // ---------- Hậu Thế ----------
  thoxuanhau: phase('vuongco', 'Cãi chiếu', 'Chiếu lại tới bảo ta lui? Cất đi, ta đang bận đánh!',
    'Vương Cơ rời lũy xông ra: đi nhanh và đánh nhanh hơn, nhưng giáp mỏng đi.', { speed: 1.35, interval: 0.8, armor: -25, drop: ['Hào sâu lũy cao'] }),
  dongda: phase('tanvude', 'Vứt xe dê', 'Bỏ xe dê lại! Năm xưa trẫm cũng từng cầm quân, đưa kích đây!',
    'Tấn Vũ Đế hồi lại một phần máu và ra đòn đau hơn.', { heal: 0.6, atk: 1.2 }),
  vuuy: phase('malong', 'Xe chắn vây tròn', 'Đường rộng thì vây xe làm lũy, đường hẹp thì dựng nhà gỗ lên xe. Đẩy ra!',
    'Mã Long cho đẩy xe chắn ra, không ai chặn được. Dồn sức phá trước khi tới cổng.', { cast: [call('Đẩy xe chắn!', 'xungxa', 2)] }),
  nghiephau: phase('gianamphong', 'Rượu trong chén vàng', 'Mang chén vàng ra đây! Kẻ nào không uống, ta mời tận miệng!',
    'Giả Nam Phong đầu độc mấy tướng một lúc, rồi ra chiêu dày hơn.', { cast: times(2, strike('Rượu độc chén vàng', 60, 2, 3)), every: 0.75 }),
  taquoc: phase('luuuyen', 'Mười ngày hai vạn', 'Mười ngày ta gọi được hai vạn người, nửa tháng được năm vạn. Gọi thêm!',
    'Lưu Uyên gọi thêm một toán trọng kỵ.', { cast: [call('Năm bộ Hung Nô!', 'trongky', 4)] }),
  tracquan: phase('tumaviet', 'Người thắng cuối cùng', 'Bảy ông kia thua cả rồi, ta không thể thua được. Không thể!',
    'Tư Mã Việt hồi lại một phần máu, đi và đánh nhanh hơn.', { heal: 0.6, speed: 1.2, interval: 0.85 }),
};
