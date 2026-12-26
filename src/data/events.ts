/** Chuyện dọc đường của viễn chinh. Phần được mất của mỗi lựa chọn do máy viết ra từ số liệu, nên lời kể không cần nhắc con số. */
import type { Role } from './types';
import type { Perks } from './upgrades';

/** Thay đổi chỉ có trong trận kế. */
export interface Boost {
  perks?: Partial<Perks>;
  /** Địch mạnh thêm (hoặc yếu đi, nếu âm) bấy nhiêu phần. */
  foe?: number;
  /** Thắng thì được chọn thêm bấy nhiêu phần thưởng. */
  picks?: number;
}

export interface Gain {
  /** Độ bền thành được sửa, hoặc mất đi nếu âm. */
  city?: number;
  /** Một tướng thuộc các vai này xin theo. */
  hero?: Role[];
  relic?: boolean;
  /** Một tướng rời đội, không bao giờ là người dẫn đầu kịch bản. */
  loseHero?: boolean;
  loseRelic?: boolean;
  next?: Boost;
}

export interface Choice {
  label: string;
  gain: Gain;
  /** Được thua năm ăn năm thua: thắng thì nhận `gain`, thua thì nhận phần này. */
  orElse?: Gain;
}

export interface TrekEvent { id: string; name: string; text: string; choices: Choice[] }

const ANY: Role[] = ['melee', 'ranged', 'mage', 'support'];

export const EVENTS: TrekEvent[] = [
  { id: 'tranquan', name: 'Người khách ở trà quán', text: 'Trong góc quán có người ngồi một mình, trên bàn vẽ thế trận bằng nước trà. Người ấy nhìn cờ của bạn rồi nói tường thành kia vá sai chỗ.', choices: [
    { label: 'Mời về làm quân sư', gain: { hero: ['mage'], city: -3 } },
    { label: 'Nhờ chỉ cách vá tường', gain: { city: 4 } },
    { label: 'Uống xong chén trà rồi đi', gain: {} }] },
  { id: 'thoren', name: 'Lò rèn trong khe núi', text: 'Ông thợ rèn đã ngoài bảy mươi. Có một món ông làm mười năm mới xong, đang tìm người xứng tay để trao.', choices: [
    { label: 'Dốc quân lương ra đổi', gain: { relic: true, next: { perks: { gold: -120 } } } },
    { label: 'Nhờ mài lại đao kiếm', gain: { next: { perks: { atk: 0.15 } } } },
    { label: 'Cảm ơn ông rồi đi tiếp', gain: {} }] },
  { id: 'channan', name: 'Dân chạy loạn', text: 'Hơn trăm người dắt díu nhau đi ngược đường. Trẻ con không khóc nổi nữa vì đói.', choices: [
    { label: 'Mở kho phát lương', gain: { city: 5, next: { perks: { gold: -100 } } } },
    { label: 'Nhận trai tráng vào quân', gain: { city: -2, next: { perks: { hp: 0.25 } } } },
    { label: 'Chỉ cho họ đường an toàn', gain: {} }] },
  { id: 'khobo', name: 'Kho lương bỏ trống', text: 'Kho còn đầy mà không có lính gác. Tro bếp vẫn còn ấm, chủ của nó chưa đi xa.', choices: [
    { label: 'Chở hết về', gain: { next: { perks: { gold: 250 }, foe: 0.1 } } },
    { label: 'Đốt rồi rút', gain: { next: { foe: -0.1 } } },
    { label: 'Ngờ có phục binh, đi vòng', gain: {} }] },
  { id: 'lainguoi', name: 'Lái buôn Tây Vực', text: 'Đoàn lạc đà nằm nghỉ dưới bóng cây. Lái buôn mở từng chiếc hòm, món nào cũng bảo là vật báu có một không hai.', choices: [
    { label: 'Đổi một bảo vật lấy món khác', gain: { loseRelic: true, relic: true } },
    { label: 'Tháo gạch thành bán lấy tiền mua', gain: { city: -4, relic: true } },
    { label: 'Xem cho biết', gain: {} }] },
  { id: 'hangtuong', name: 'Hàng tướng', text: 'Một viên tướng địch cởi giáp, tự trói tay, quỳ trước cổng trại. Chủ cũ của người ấy đang cho quân đuổi theo.', choices: [
    { label: 'Cởi trói, nhận vào đội', gain: { hero: ['melee', 'ranged'], next: { foe: 0.12 } } },
    { label: 'Hỏi tình hình địch rồi thả', gain: { next: { foe: -0.08 } } },
    { label: 'Không nhận, đi tiếp', gain: {} }] },
  { id: 'duongtat', name: 'Lối mòn của tiều phu', text: 'Ông tiều phu chỉ một lối mòn đi tắt được nửa ngày. Xe đá xây thành thì không qua được.', choices: [
    { label: 'Đi lối mòn, đánh lúc địch chưa kịp bày trận', gain: { city: -2, next: { foe: -0.15 } } },
    { label: 'Đi đường lớn, vừa đi vừa vá thành', gain: { city: 3 } }] },
  { id: 'muadam', name: 'Mưa dầm', text: 'Mưa ba ngày chưa tạnh. Đường lầy đến gối, dây cung ướt sũng.', choices: [
    { label: 'Đánh ngay trong mưa', gain: { next: { perks: { snare: 0.15, rapid: -0.15 } } } },
    { label: 'Hong khô dây cung rồi mới đi', gain: { next: { perks: { rapid: 0.15, gold: -60 } } } },
    { label: 'Chờ mưa tạnh', gain: {} }] },
  { id: 'thaythuoc', name: 'Thầy thuốc đi chân đất', text: 'Thầy thuốc già xin đi nhờ một đoạn. Trong túi vải có đủ thứ lá, thầy bảo chữa người hay chữa thành cũng là một nghề.', choices: [
    { label: 'Nhờ chữa cho thương binh', gain: { next: { perks: { hp: 0.2, retreat: 5 } } } },
    { label: 'Mời thầy ở lại lâu dài', gain: { hero: ['support'], next: { perks: { gold: -80 } } } },
    { label: 'Đưa thầy qua sông rồi chia tay', gain: { city: 2 } }] },
  { id: 'chienthu', name: 'Chiến thư', text: 'Mũi tên cắm giữa trướng, mang theo một lá thư: ngày mai quyết chiến, ai sợ thì cứ bỏ thành mà chạy.', choices: [
    { label: 'Nhận lời', gain: { next: { foe: 0.2, picks: 1 } } },
    { label: 'Nhân đêm cướp trại', gain: { city: -2, next: { foe: -0.12 } } },
    { label: 'Đốt thư, coi như không biết', gain: {} }] },
  { id: 'nhonha', name: 'Người muốn về quê', text: 'Mẹ già ốm nặng, một người trong đội xin về. Người ấy để lại vật quý nhất của mình trên bàn.', choices: [
    { label: 'Cho về, nhận vật ấy làm tin', gain: { loseHero: true, relic: true } },
    { label: 'Cho người đưa thuốc về thay', gain: { next: { perks: { gold: -100, atk: 0.12 } } } },
    { label: 'Khuyên ở lại', gain: {} }] },
  { id: 'miuco', name: 'Ngôi miếu cổ', text: 'Trong miếu có chiếc hộp đá khóa chặt. Trên vách khắc một câu: có phúc thì được, vô phúc thì mất.', choices: [
    { label: 'Mở hộp', gain: { relic: true }, orElse: { city: -4 } },
    { label: 'Thắp nén hương rồi đi', gain: { next: { perks: { haste: 0.12 } } } }] },
  { id: 'ruoungon', name: 'Hầm rượu Đỗ Khang', text: 'Quân sĩ tìm được một hầm rượu trăm năm. Mọi người đều nhìn bạn, chờ một cái gật đầu.', choices: [
    { label: 'Cho uống thỏa thích', gain: { next: { perks: { atk: 0.3, hp: -0.15 } } } },
    { label: 'Mỗi người một chén', gain: { next: { perks: { fury: 0.12 } } } },
    { label: 'Đem bán lấy lương', gain: { next: { perks: { gold: 120 } } } }] },
  { id: 'danngua', name: 'Đàn ngựa hoang', text: 'Đàn ngựa gặm cỏ ven suối, con đầu đàn trắng như tuyết, không cho ai lại gần.', choices: [
    { label: 'Bắt cả đàn', gain: { next: { perks: { fury: 0.25, gold: -60 } } } },
    { label: 'Lùa đàn ngựa vào trại địch', gain: { next: { foe: -0.08 } } },
    { label: 'Để chúng yên', gain: {} }] },
  { id: 'giantiep', name: 'Người bán củi lạ mặt', text: 'Người bán củi này tay không có chai. Lục trong bó củi thấy bản đồ thành của bạn, vẽ rất kỹ.', choices: [
    { label: 'Tương kế tựu kế, đưa tin giả', gain: { next: { foe: -0.12, perks: { gold: -60 } } } },
    { label: 'Sửa lại chỗ tường bị vẽ', gain: { city: 3 } },
    { label: 'Dùng làm mồi nhử, chờ địch kéo tới đông', gain: { next: { foe: 0.15, picks: 1 } } }] },
  { id: 'hoivatvo', name: 'Võ đài đầu trấn', text: 'Trấn này mở võ đài đã mười ngày, chưa ai thắng được người giữ đài. Người ấy nói thua ai thì theo người đó.', choices: [
    { label: 'Lên đài thử sức', gain: { hero: ['melee'] }, orElse: { next: { perks: { hp: -0.12 } } } },
    { label: 'Đặt cược vào người giữ đài', gain: { next: { perks: { gold: 100 } } } }] },
  { id: 'caugay', name: 'Cây cầu gãy', text: 'Nước lũ vừa cuốn mất cây cầu. Bên kia sông, cờ địch đã thấp thoáng.', choices: [
    { label: 'Dỡ gỗ thành bắc cầu, đánh trước', gain: { city: -3, next: { perks: { gold: 200 } } } },
    { label: 'Giữ bến, để địch lội qua', gain: { next: { perks: { snare: 0.1 } } } }] },
  { id: 'sachco', name: 'Cuốn sách không tên', text: 'Cụ già rơi giày dưới cầu, nhờ bạn nhặt lên. Đi được mấy bước cụ quay lại, đưa bạn một cuốn sách.', choices: [
    { label: 'Thức đêm đọc hết', gain: { next: { perks: { haste: 0.25, atk: -0.08 } } } },
    { label: 'Đem sách đi mời người tài', gain: { hero: ANY, city: -2 } },
    { label: 'Cất vào hòm', gain: { next: { perks: { haste: 0.1 } } } }] },
];
export const EVENT_BY_ID: Record<string, TrekEvent> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

/** Ngã rẽ: một lối thường, một lối hiểm. Lối hiểm nào thắng cũng được chọn hai phần thưởng. */
export const PERILS: { name: string; boost: Boost }[] = [
  { name: 'Đường qua đại bản doanh', boost: { foe: 0.18, picks: 1 } },
  { name: 'Đường đồng trống', boost: { foe: 0.06, perks: { snare: -0.12 }, picks: 1 } },
  { name: 'Đường đèo cạn lương', boost: { foe: 0.05, perks: { gold: -140 }, picks: 1 } },
  { name: 'Đường rừng tối', boost: { foe: 0.06, perks: { rapid: -0.2 }, picks: 1 } },
  { name: 'Đường lầy', boost: { foe: 0.06, perks: { fury: -0.2 }, picks: 1 } },
];
