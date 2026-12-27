import { LOOKS } from './looks';
import type { UnitDef } from './types';

const general = { limit: 1, maxLevel: 5 } as const;

/** Lớp tướng chỉ có ở phe Hậu Thế. Khương Duy, Đặng Ngải, Lục Kháng và những người đã có ở phe khác thì nằm trong tệp của phe đó. */
export const HAU_UNITS: UnitDef[] = [
  {
    // Cố ý mạnh nhất game: tests/hauthe.test.ts canh cho không tướng nào vượt qua. Đừng cho vào phe khác, viễn chinh hay thử thách ngày.
    ...general, id: 'thuykinh', name: 'Thủy Kính', epithet: 'Tư Mã Huy, tiên sinh gương nước', role: 'support',
    cost: 340, hp: 560, atk: 132, interval: 1.25, range: 3.4, block: 0, attack: 'mirror', onHit: { slow: 0.4 }, mend: 0.35,
    desc: 'Gương nước hắt sáng vào ba kẻ địch, bỏ qua giáp và làm chậm 40%. Mỗi đòn còn chữa cho người bị thương nặng nhất trong tầm, bằng 35% sát thương. Mạnh nhất game.',
    skill: { name: 'Gương sáng soi lòng', desc: 'Mọi kẻ địch trên bản đồ chịu 300% sát thương và chậm 60% trong 5 giây. Toàn quân hồi 50% máu, tướng đã rút lui trở lại ngay.', cooldown: 26 },
    look: { face: '#f6dcbc', robe: '#dcebe8', trim: '#3f8f96', hat: 'scholar', hatColor: '#2a6f78', beard: 'long', beardColor: '#f2ead8', weapon: 'mirror' },
  },
  {
    ...general, id: 'luuthien', name: 'Lưu Thiện', epithet: 'A Đẩu, Hậu chủ', role: 'support',
    cost: 115, hp: 400, atk: 0, interval: 1, range: 2.4, block: 0, attack: 'none', income: { gold: 7, every: 10, perLevel: 2 },
    aura: { haste: 0.15, perLevel: 0.03 },
    desc: 'Không biết đánh, nhưng cứ 10 giây góp 7 quân lương, mỗi cấp thêm 2. Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 15%, mỗi cấp thêm 3%.',
    skill: { name: 'Vui quên đất Thục', desc: 'Mở tiệc đàn hát: địch trong 3 ô đứng im 3 giây, chủ tướng một nửa. Đồng đội trong 3 ô hồi 20% máu.', cooldown: 24 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#c99a2e', trim: '#2f7d57', hat: 'crown', hatColor: '#e3b94f', weapon: 'gourd' },
  },
  {
    ...general, id: 'vanuong', name: 'Văn Ương', epithet: 'Một ngựa vào ra Nhạc Gia', role: 'melee',
    cost: 205, hp: 1150, atk: 46, interval: 0.7, range: 1.35, block: 2, attack: 'slash', bonusVs: { type: 'ky', mul: 1.5 },
    desc: 'Vừa thương vừa roi sắt, đánh rất nhanh. Gây thêm 50% sát thương lên kỵ binh.',
    skill: { name: 'Một ngựa lui tám nghìn', desc: 'Xông vào mọi kẻ địch trong 2,6 ô: 260% sát thương và đẩy lùi 1 ô. Bất tử 3 giây, đánh nhanh hơn 50% trong 6 giây.', cooldown: 18 },
    look: { face: '#f8dcc0', robe: '#e4e8ea', trim: '#7a4aa0', hat: 'helmet', hatColor: '#c8d2d8', weapon: 'spear', plumes: '#7a4aa0', flags: true },
  },
  {
    ...general, id: 'nganbinh', name: 'Quan Ngân Bình', epithet: 'Con gái Quan Vũ', role: 'melee',
    cost: 165, hp: 1000, atk: 37, interval: 1.05, range: 1.3, block: 2, attack: 'cleave',
    desc: 'Đao pháp của cha: mỗi nhát chém trúng mọi kẻ địch quanh mình.',
    skill: { name: 'Hổ nữ', desc: 'Quét một vòng 290% sát thương trong 2,1 ô, rồi giảm 40% sát thương nhận vào trong 5 giây.', cooldown: 16 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#3c8a62', trim: '#f0cf7a', hat: 'buns', hatColor: '#2c1d1a', weapon: 'guandao', female: true, flags: true },
  },
  {
    ...general, id: 'hahauba', name: 'Hạ Hầu Bá', epithet: 'Trọng Quyền', role: 'ranged',
    cost: 180, hp: 440, atk: 38, interval: 0.85, range: 3.3, block: 0, attack: 'arrow', growth: 0.03,
    desc: 'Bắn nhanh như cha là Hạ Hầu Uyên. Mỗi đợt quân qua đi mạnh thêm 3%, tối đa mười đợt.',
    skill: { name: 'Thuộc đường Quan Trung', desc: 'Đón đầu bốn kẻ gần thành nhất, dù ở đâu trên bản đồ: 280% sát thương xuyên giáp và đẩy lùi 1,5 ô.', cooldown: 18 },
    look: { ...LOOKS.hahauba, weapon: 'bow' },
  },
  {
    ...general, id: 'giacatchiem', name: 'Gia Cát Chiêm', epithet: 'Tư Viễn', role: 'ranged',
    cost: 195, hp: 420, atk: 27, interval: 0.95, range: 3.1, block: 0, attack: 'multi', pierce: true,
    desc: 'Nỏ liên châu của cha: mỗi lượt ba mũi tên vào ba mục tiêu, xuyên giáp.',
    skill: { name: 'Di thư Vũ hầu', desc: 'Bắn liền mười bốn mũi vào địch trong tầm, mỗi mũi 130% sát thương xuyên giáp.', cooldown: 17 },
    look: { ...LOOKS.giacatchiem, weapon: 'crossbow' },
  },
  {
    ...general, id: 'tanhienanh', name: 'Tân Hiến Anh', epithet: 'Người nhìn thấu lòng người', role: 'mage',
    cost: 185, hp: 410, atk: 40, interval: 1.1, range: 3, block: 0, attack: 'petal',
    aura: { guard: 0.1, perLevel: 0.02 },
    desc: 'Phép bỏ qua giáp, đánh từng tên. Đồng đội đứng gần giảm 10% sát thương nhận vào, mỗi cấp thêm 2%.',
    skill: { name: 'Biết trước việc sau', desc: 'Ba kẻ khỏe nhất bản đồ chịu 200% sát thương, đứng im 2 giây (chủ tướng một nửa) và chịu thêm 30% sát thương trong 6 giây.', cooldown: 20 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#6a6fb0', trim: '#e6dcc0', hat: 'buns', hatColor: '#1f1a24', weapon: 'fan', female: true },
  },
];
