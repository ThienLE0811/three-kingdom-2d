import { LOOKS } from './looks';
import type { UnitDef } from './types';

const FAIR = '#f8dcc0';
const general = { limit: 1, maxLevel: 5 } as const;

/** Phe Quần Hùng: Đổng Trác, Lã Bố, họ Viên ở Hà Bắc và các động Nam Man. Mã Siêu và Bàng Đức nằm ở tệp của Thục và Ngụy. */
export const QUAN_UNITS: UnitDef[] = [
  {
    id: 'phihung', name: 'Phi Hùng quân', epithet: 'Lính tinh nhuệ Tây Lương', role: 'melee', soldier: true, limit: 2, maxLevel: 3,
    cost: 115, hp: 950, atk: 42, interval: 1.1, range: 1.2, block: 2, attack: 'slash', lifesteal: 0.15,
    desc: 'Thân binh của Đổng Trác. Chém trúng thì hồi lại 15% sát thương thành máu.',
    look: { face: '#d9a77c', robe: '#6a3a5c', trim: '#c08a4a', hat: 'helmet', hatColor: '#3c3230', weapon: 'axe', mount: '#3a2c24' },
  },
  {
    ...general, id: 'lubu', name: 'Lã Bố', epithet: 'Phi tướng', role: 'melee',
    cost: 185, hp: 1150, atk: 52, interval: 1.05, range: 1.45, block: 2, attack: 'cleave',
    aura: { atk: 0.15, speed: 0.1, guard: 0.1, perLevel: 0.03, range: 2.5, named: { name: 'Chiến ý Phi tướng', color: '#ff5c43' } },
    desc: 'Phương Thiên Họa Kích quét trúng mọi kẻ địch quanh mình. Tướng trong 2,5 ô tăng 15% sát thương và 10% tốc đánh. Họ và Lã Bố chịu ít hơn 10% sát thương. Mỗi cấp thêm 3%.',
    skill: { name: 'Nhân trung Lã Bố', desc: 'Gây 330% sát thương lên mọi kẻ địch trong 2,4 ô, làm choáng 1,2 giây và tăng 40% sát thương của mình trong 6 giây.', cooldown: 18 },
    look: { ...LOOKS.lubu, mount: undefined },
  },
  {
    ...general, id: 'hoahung', name: 'Hoa Hùng', epithet: 'Kiêu tướng Tây Lương', role: 'melee',
    cost: 130, hp: 1300, atk: 38, interval: 1.15, range: 1.25, block: 2, attack: 'slash', execute: 0.12,
    desc: 'Hạ ngay kẻ địch còn dưới 12% máu, trừ chủ tướng.',
    skill: { name: 'Chém tướng trước trận', desc: 'Một đao 520% sát thương vào kẻ khỏe nhất trong 2,2 ô. Địch đứng quanh khiếp sợ, chậm 40% trong 4 giây.', cooldown: 16 },
    look: LOOKS.hoahung,
  },
  {
    ...general, id: 'dongtrac', name: 'Đổng Trác', epithet: 'Thái sư', role: 'support',
    cost: 125, hp: 720, atk: 40, interval: 1.2, range: 3, block: 0, attack: 'heal',
    aura: { atk: 0.25, speed: 0.15, perLevel: 0.05, range: 2.4 },
    desc: 'Liên tục chữa cho người bị thương nặng nhất trong tầm. Tướng đứng gần tăng 25% sát thương và 15% tốc đánh, mỗi cấp thêm 5%.',
    skill: { name: 'Yến tiệc Mi Ổ', desc: 'Hồi 60% máu cho toàn quân, gọi tướng đã rút lui trở lại ngay, tăng 25% sát thương và 25% tốc đánh trong 8 giây. Mở kho Mi Ổ lấy thêm 25 quân lương.', cooldown: 30, auto: 'heal' },
    look: LOOKS.dongtrac,
  },
  {
    ...general, id: 'tuvinh', name: 'Từ Vinh', epithet: 'Trung lang tướng', role: 'ranged',
    cost: 115, hp: 400, atk: 20, interval: 0.72, range: 2.8, block: 0, attack: 'arrow', bonusVs: { type: 'ky', mul: 1.4 },
    desc: 'Bắn nhanh, giá rẻ. Tên bắn kỵ binh đau thêm 40%.',
    skill: { name: 'Phục kích Biện Thủy', desc: 'Loạn tiễn vào mọi kẻ địch trong 3,2 ô: 220% sát thương và chậm 35% trong 3 giây.', cooldown: 16 },
    look: { face: '#e9c19a', robe: '#5f4636', trim: '#c9d0d0', hat: 'helmet', hatColor: '#6a5a4c', beard: 'goatee', beardColor: '#17191c', weapon: 'bow', flags: true },
  },
  {
    ...general, id: 'lynho', name: 'Lý Nho', epithet: 'Mưu sĩ của Thái sư', role: 'mage',
    cost: 195, hp: 400, atk: 24, interval: 1.35, range: 3.1, block: 0, attack: 'poison',
    desc: 'Ném độc nổ nhỏ, bỏ qua giáp. Độc cộng dồn, kẻ trúng độc không được chữa.',
    skill: { name: 'Chén rượu độc', desc: 'Chỗ địch đông nhất chịu 200% sát thương, trúng độc nặng trong 5 giây và chịu thêm 25% sát thương trong 5 giây.', cooldown: 20 },
    look: { face: '#e8e2d2', robe: '#3c4a3a', trim: '#c08a4a', hat: 'scholar', hatColor: '#26302a', beard: 'goatee', beardColor: '#17191c', weapon: 'gourd' },
  },
  {
    ...general, id: 'caothuan', name: 'Cao Thuận', epithet: 'Thống lĩnh Hãm Trận doanh', role: 'melee',
    cost: 160, hp: 1550, atk: 33, interval: 1.2, range: 1.15, block: 3, attack: 'slash', pierce: true,
    desc: 'Chặn ba tên, đòn đánh xuyên giáp.',
    skill: { name: 'Hãm Trận doanh', desc: 'Gây 260% sát thương xuyên giáp trong 2 ô. Trong 6 giây chặn thêm 3 tên và giảm 50% sát thương nhận vào.', cooldown: 18 },
    look: LOOKS.caothuan,
  },
  {
    ...general, id: 'trancung', name: 'Trần Cung', epithet: 'Công Đài', role: 'mage',
    cost: 230, hp: 420, atk: 44, interval: 1.5, range: 3.2, block: 0, attack: 'lightning', onHit: { slow: 0.2 },
    aura: { haste: 0.1, guard: 0.1, perLevel: 0.01, range: 2.5, named: { name: 'Mưu sâu Công Đài', color: '#b98cff' } },
    desc: 'Đòn phép lan qua ba kẻ địch, bỏ qua giáp và làm chậm 20%. Trần Cung và tướng trong 2,5 ô hồi tuyệt kỹ nhanh hơn 10%, chịu ít hơn 10% sát thương. Mỗi cấp thêm 1%.',
    skill: { name: 'Thế ỷ giốc', desc: 'Mọi kẻ địch trên bản đồ chịu 130% sát thương và chịu thêm 25% sát thương trong 6 giây. Tuyệt kỹ của mọi tướng khác hồi nhanh thêm 4 giây.', cooldown: 25 },
    look: LOOKS.trancung,
  },
  {
    ...general, id: 'tangba', name: 'Tạng Bá', epithet: 'Hảo hán Thái Sơn', role: 'ranged',
    cost: 180, hp: 450, atk: 56, interval: 1.3, range: 3.4, block: 0, attack: 'arrow', crit: 0.2, loot: 4,
    desc: 'Bắn xa, 20% cơ hội chí mạng gấp đôi. Tự tay hạ địch thì được thêm 4 quân lương.',
    skill: { name: 'Chặn đường Thái Sơn', desc: 'Bắn năm kẻ địch gần cổng thành nhất, mỗi tên 300% sát thương và bị đẩy lùi 1 ô.', cooldown: 17 },
    look: { ...LOOKS.tangba, weapon: 'bow' },
  },
  {
    ...general, id: 'lulinh', name: 'Lã Linh Khởi', epithet: 'Con gái Phi tướng', role: 'ranged',
    cost: 175, hp: 420, atk: 25, interval: 0.9, range: 3, block: 0, attack: 'multi',
    desc: 'Mỗi lượt bắn ba mũi tên vào ba mục tiêu khác nhau.',
    skill: { name: 'Hổ nữ xông vây', desc: 'Bắn 12 mũi tên vào địch trong 3,4 ô, mỗi mũi 130% sát thương. Tuyệt kỹ của Lã Bố hồi nhanh thêm 5 giây.', cooldown: 16 },
    look: { face: FAIR, paint: '#e58c8f', robe: '#7a2f4a', trim: '#f0cf7a', hat: 'buns', hatColor: '#2a1a1e', weapon: 'crossbow', female: true, flags: true, plumes: '#c8402b' },
  },
  {
    ...general, id: 'dieuthuyen', name: 'Điêu Thuyền', epithet: 'Bế Nguyệt', role: 'support',
    cost: 160, hp: 400, atk: 17, interval: 0.9, range: 2.4, block: 0, attack: 'petal',
    aura: { slow: 0.25, perLevel: 0.04 },
    desc: 'Địch đi qua vùng múa bị chậm 25%, mỗi cấp thêm 4%.',
    skill: { name: 'Điệu múa Bế Nguyệt', desc: 'Mê hoặc địch trong 2,6 ô, khiến chúng quay đầu đi ngược 4 giây. Chủ tướng không bị ảnh hưởng.', cooldown: 22 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#c76b93', trim: '#fbe6c0', hat: 'buns', hatColor: '#1c1a22', weapon: 'ribbon', female: true },
  },
  {
    ...general, id: 'congtontoan', name: 'Công Tôn Toản', epithet: 'Bạch Mã tướng quân', role: 'ranged',
    cost: 135, hp: 400, atk: 20, interval: 0.75, range: 2.8, block: 0, attack: 'arrow',
    aura: { speed: 0.15, perLevel: 0.03, range: 2.4 },
    desc: 'Bắn nhanh. Tướng trong 2,4 ô đánh nhanh hơn 15%, mỗi cấp thêm 3%.',
    skill: { name: 'Bạch Mã Nghĩa Tòng', desc: 'Bắn nhanh gấp 2,5 lần trong 5 giây, tướng trong 3 ô đánh nhanh hơn 30%.', cooldown: 16 },
    look: { face: '#f1cda6', robe: '#e8e6dc', trim: '#2a6f86', hat: 'helmet', hatColor: '#c9d0d0', weapon: 'bow', flags: true },
  },

  // ---------- Họ Viên ở Hà Bắc ----------
  {
    ...general, id: 'vienthieu', name: 'Viên Thiệu', epithet: 'Minh chủ Quan Đông', role: 'support',
    cost: 155, hp: 480, atk: 26, interval: 1, range: 2.8, block: 0, attack: 'arrow',
    aura: { atk: 0.2, perLevel: 0.04, range: 2.6 },
    desc: 'Tướng trong 2,6 ô tăng 20% sát thương, mỗi cấp thêm 4%.',
    skill: { name: 'Lầu tên Quan Độ', desc: 'Mưa tên trút xuống chỗ địch đông nhất: 420% sát thương trong 2,2 ô và choáng 1 giây.', cooldown: 18 },
    look: LOOKS.vienthieu,
  },
  {
    ...general, id: 'nhanluong', name: 'Nhan Lương', epithet: 'Dũng tướng Hà Bắc', role: 'melee',
    cost: 170, hp: 1200, atk: 48, interval: 1.1, range: 1.35, block: 2, attack: 'slash', crit: 0.25,
    desc: 'Đòn đánh có 25% cơ hội chí mạng gấp đôi.',
    skill: { name: 'Chém liền hai tướng', desc: 'Hai kẻ địch khỏe nhất trong 2,4 ô, mỗi tên chịu 430% sát thương xuyên giáp.', cooldown: 16 },
    look: LOOKS.nhanluong,
  },
  {
    ...general, id: 'vansu', name: 'Văn Sú', epithet: 'Thượng tướng Hà Bắc', role: 'ranged',
    cost: 170, hp: 440, atk: 46, interval: 1.1, range: 3.2, block: 0, attack: 'arrow', onHit: { stun: 0.6, chance: 0.2 },
    desc: 'Mũi tên nặng, 20% cơ hội ghim địch đứng yên 0,6 giây.',
    skill: { name: 'Tên xuyên ngù mũ', desc: 'Bắn năm kẻ địch gần cổng thành nhất, mỗi tên 260% sát thương và choáng 1,2 giây.', cooldown: 17 },
    look: LOOKS.vansu,
  },

  // ---------- Nam Man ----------
  {
    ...general, id: 'manhhoach', name: 'Mạnh Hoạch', epithet: 'Man vương', role: 'melee',
    cost: 180, hp: 1450, atk: 46, interval: 1.2, range: 1.3, block: 3, attack: 'slash', comeback: 0.5,
    desc: 'Chặn ba tên. Thua vẫn chưa phục: rút lui rồi trở lại nhanh gấp đôi.',
    skill: { name: 'Voi giậm núi rung', desc: 'Gây 260% sát thương trong 2,2 ô, làm choáng 1,5 giây. Mạnh Hoạch hồi 30% máu.', cooldown: 17 },
    look: LOOKS.manhhoach,
  },
  {
    ...general, id: 'chucdung', name: 'Chúc Dung', epithet: 'Con cháu thần lửa', role: 'ranged',
    cost: 180, hp: 450, atk: 24, interval: 0.95, range: 3, block: 0, attack: 'multi', onHit: { burn: 0.5 },
    desc: 'Mỗi lượt phóng ba phi đao lửa vào ba tên, kẻ trúng đao cháy thêm 2 giây.',
    skill: { name: 'Phi đao bắt tướng', desc: 'Ba kẻ địch khỏe nhất trong 3,4 ô, mỗi tên chịu 420% sát thương và choáng 2 giây.', cooldown: 17 },
    look: { face: '#c98a5a', paint: '#c8402b', robe: '#b5301f', trim: '#e8bd2f', hat: 'buns', hatColor: '#2a1c14', weapon: 'spear', female: true, flags: true, plumes: '#e8bd2f' },
  },
  {
    ...general, id: 'mocloc', name: 'Mộc Lộc', epithet: 'Đại vương động Bát Nạp', role: 'mage',
    cost: 215, hp: 420, atk: 46, interval: 1.25, range: 3.1, block: 0, attack: 'chain',
    desc: 'Mỗi đòn trúng hai tên, bỏ qua giáp và làm chậm 20%.',
    skill: { name: 'Tù và gọi thú', desc: 'Hổ báo lao vào chỗ địch đông nhất trong 2,2 ô: 270% sát thương, địch sợ quá chạy ngược 2,5 giây. Chủ tướng chỉ bị chậm 40%.', cooldown: 21 },
    look: { face: '#8a5638', paint: '#e8bd2f', robe: '#c79a4a', trim: '#3a2418', hat: 'crown', hatColor: '#e6dcc0', beard: 'wild', beardColor: '#17191c', weapon: 'staff' },
  },
];
