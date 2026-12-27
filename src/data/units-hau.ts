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

  // ---------- Gia nhập ở hồi 3 và hồi 4 ----------
  {
    ...general, id: 'dodu', name: 'Đỗ Dự', epithet: 'Đỗ Vũ Khố, người ghiền Tả truyện', role: 'support',
    cost: 165, hp: 420, atk: 30, interval: 1.2, range: 3, block: 0, attack: 'chain',
    aura: { atk: 0.15, perLevel: 0.03, range: 2.4 },
    desc: 'Không biết cưỡi ngựa bắn cung, chỉ bày mưu. Mỗi đòn trúng hai tên, bỏ qua giáp và làm chậm 20%. Tướng trong 2,4 ô tăng 15% sát thương, mỗi cấp thêm 3%.',
    skill: { name: 'Thế như chẻ tre', desc: 'Đánh lần lượt năm kẻ gần thành nhất, dù ở đâu trên bản đồ: tên đầu chịu 250% sát thương, mỗi tên sau thêm 100%. Bỏ qua giáp.', cooldown: 20 },
    look: LOOKS.dodu,
  },
  {
    ...general, id: 'malong', name: 'Mã Long', epithet: 'Ba nghìn rưỡi quân lấy Lương Châu', role: 'ranged',
    cost: 195, hp: 460, atk: 56, interval: 1.25, range: 3.4, block: 0, attack: 'arrow', bonusVs: { type: 'thuan', mul: 1.5 }, pierce: true,
    desc: 'Nỏ nặng bắn xa, xuyên giáp, bắn Thuẫn binh đau thêm 50%.',
    skill: { name: 'Bãi đá nam châm', desc: 'Chỗ địch đông nhất bị đá hút trong 2,2 ô: đứng im 2 giây (chủ tướng một nửa) và chịu 220% sát thương bỏ qua giáp. Kẻ có giáp dày từ 40 trở lên chịu gấp đôi.', cooldown: 20 },
    look: LOOKS.malong,
  },
  {
    ...general, id: 'thoduchon', name: 'Thổ Dục Hồn', epithet: 'Người anh đi về phía tây', role: 'melee',
    cost: 185, hp: 1250, atk: 46, interval: 0.9, range: 1.35, block: 2, attack: 'slash', crit: 0.2, lifesteal: 0.12,
    desc: 'Đòn đánh có 20% cơ hội chí mạng gấp đôi, hồi lại 12% sát thương thành máu.',
    skill: { name: 'Đàn ngựa quay đầu', desc: 'Lùa đàn ngựa giẫm qua mọi kẻ địch trong 3 ô: 240% sát thương và chậm 45% trong 4 giây. Đánh nhanh hơn 40% trong 6 giây.', cooldown: 17 },
    look: { face: '#e9b98a', paint: '#4a5a6e', robe: '#7c8ea0', trim: '#efe6d2', hat: 'turban', hatColor: '#5a6b7e', weapon: 'spear', plumes: '#efe6d2', flags: true },
  },
  {
    ...general, id: 'tuanquan', name: 'Tuân Quán', epithet: 'Cô bé phá vây cứu thành', role: 'melee',
    cost: 160, hp: 1000, atk: 36, interval: 0.65, range: 1.25, block: 2, attack: 'slash',
    aura: { speed: 0.1, perLevel: 0.02, range: 2 },
    desc: 'Dòng dõi Tuân Úc, nhỏ tuổi mà gan lớn, đánh rất nhanh. Tướng trong 2 ô đánh nhanh hơn 10%, mỗi cấp thêm 2%.',
    skill: { name: 'Nửa đêm phá vây', desc: 'Đánh bật vòng vây trong 2,2 ô: 250% sát thương và đẩy lùi 1 ô. Tướng đã rút lui trở lại ngay với 50% máu, cả đội giảm 25% sát thương nhận vào trong 5 giây.', cooldown: 19 },
    look: { face: '#fbe3d2', robe: '#c9573c', trim: '#f4ecd2', hat: 'buns', hatColor: '#2a1c14', weapon: 'sword', female: true, flags: true, size: 0.92 },
  },
  {
    ...general, id: 'lucco', name: 'Lục Cơ', epithet: 'Sĩ Hành, con trai Lục Kháng', role: 'mage',
    cost: 215, hp: 400, atk: 50, interval: 1.45, range: 3.2, block: 0, attack: 'lightning', onHit: { slow: 0.2 },
    desc: 'Câu văn lan qua ba kẻ địch, bỏ qua giáp và làm chậm 20%.',
    skill: { name: 'Tiếng hạc Hoa Đình', desc: 'Hạc kêu vang trong 3,2 ô: địch chịu 230% sát thương bỏ qua giáp và lùi lại 1 ô. Tướng trong 3,2 ô tăng 30% sát thương trong 6 giây.', cooldown: 21 },
    look: { face: '#f8dcc0', robe: '#eef0ea', trim: '#8c3a2a', hat: 'cap', hatColor: '#dfe0da', weapon: 'fan' },
  },
  {
    ...general, id: 'luuuyen', name: 'Lưu Uyên', epithet: 'Hán vương của năm bộ Hung Nô', role: 'melee',
    cost: 220, hp: 1350, atk: 48, interval: 1.05, range: 1.4, block: 2, attack: 'cleave', targets: 3, growth: 0.04,
    desc: 'Mỗi nhát trúng ba tên. Người theo về mỗi ngày một đông: mỗi đợt quân trải qua tăng 4% sát thương, tối đa mười đợt.',
    skill: { name: 'Năm bộ cùng tiến', desc: 'Năm toán kỵ binh lần lượt quét qua chỗ địch đông nhất trong 1,8 ô, mỗi lượt gây 90% sát thương.', cooldown: 18 },
    look: LOOKS.luuuyen,
  },
];
