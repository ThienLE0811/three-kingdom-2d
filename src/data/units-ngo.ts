import { LOOKS } from './looks';
import type { UnitDef } from './types';

const FAIR = '#f8dcc0';
const general = { limit: 1, maxLevel: 5 } as const;

/** Phe Ngô: hỏa công, kinh tế và những tướng càng đánh càng mạnh. */
export const NGO_UNITS: UnitDef[] = [
  {
    id: 'hoatienbinh', name: 'Hỏa tiễn binh', epithet: 'Lính tinh nhuệ nhà Ngô', role: 'ranged', soldier: true, limit: 2, maxLevel: 3,
    cost: 110, hp: 300, atk: 16, interval: 1.2, range: 2.7, block: 0, attack: 'multi', onHit: { burn: 0.8 },
    desc: 'Mỗi loạt bắn tên lửa vào ba tên địch, kẻ trúng tên cháy thêm 2 giây.',
    look: { face: '#f1cda6', robe: '#b5301f', trim: '#f0a13a', hat: 'cap', hatColor: '#4a1712', weapon: 'firebow' },
  },
  {
    ...general, id: 'tonkien', name: 'Tôn Kiên', epithet: 'Giang Đông mãnh hổ', role: 'melee',
    cost: 160, hp: 1100, atk: 39, interval: 1, range: 1.25, block: 2, attack: 'slash',
    aura: { atk: 0.1, perLevel: 0.03, range: 2 },
    desc: 'Vừa chặn địch vừa cổ vũ: tướng trong 2 ô tăng 10% sát thương, mỗi cấp thêm 3%.',
    skill: { name: 'Mãnh hổ xuất sơn', desc: 'Gây 320% sát thương trong 2 ô, đồng đội trong 3 ô tăng 30% sát thương 6 giây.', cooldown: 18 },
    look: { face: '#e0a878', robe: '#a5322a', trim: '#e3b94f', hat: 'cap', hatColor: '#c8402b', beard: 'goatee', beardColor: '#17191c', weapon: 'sword', flags: true },
  },
  {
    ...general, id: 'hoangcai', name: 'Hoàng Cái', epithet: 'Công Phúc', role: 'melee',
    cost: 135, hp: 1450, atk: 32, interval: 1.2, range: 1.15, block: 3, attack: 'slash',
    desc: 'Lão tướng lì đòn, một mình chặn ba tên địch.',
    skill: { name: 'Khổ nhục kế', desc: 'Mất 20% máu hiện có để phóng hỏa quanh mình 2,3 ô: 250% sát thương và cháy 5 giây.', cooldown: 16 },
    look: { face: '#c98a5a', paint: '#7c1f16', robe: '#6d4a2c', trim: '#e2573d', hat: 'bald', hatColor: '#cfcabb', beard: 'wild', beardColor: '#cfcabb', weapon: 'axe', flags: true },
  },
  {
    ...general, id: 'handuong', name: 'Hàn Đương', epithet: 'Nghĩa Công', role: 'ranged',
    cost: 115, hp: 390, atk: 17, interval: 0.75, range: 2.8, block: 0, attack: 'arrow', onHit: { burn: 0.35 },
    desc: 'Tên lửa bắn nhanh, mục tiêu cháy thêm 2 giây.',
    skill: { name: 'Hỏa tiễn', desc: 'Bắn tên lửa vào mọi kẻ địch trong 3,2 ô: 170% sát thương và cháy.', cooldown: 15 },
    look: { face: '#e9c19a', robe: '#a5493a', trim: '#f4ecd2', hat: 'helmet', hatColor: '#8a959a', weapon: 'bow', flags: true },
  },
  {
    ...general, id: 'tonsach', name: 'Tôn Sách', epithet: 'Tiểu Bá Vương', role: 'melee',
    cost: 150, hp: 950, atk: 32, interval: 0.75, range: 1.25, block: 2, attack: 'slash', lifesteal: 0.2,
    desc: 'Đánh nhanh, hồi lại 20% sát thương gây ra.',
    skill: { name: 'Khí phách Bá Vương', desc: 'Hồi 35% máu và đánh nhanh gấp đôi trong 6 giây.', cooldown: 18 },
    look: { face: FAIR, paint: '#e58c8f', robe: '#d9dcd6', trim: '#c8402b', hat: 'helmet', hatColor: '#c8402b', weapon: 'spear', flags: true, plumes: '#c8402b' },
  },
  {
    ...general, id: 'thaisutu', name: 'Thái Sử Từ', epithet: 'Tử Nghĩa', role: 'ranged',
    cost: 185, hp: 420, atk: 46, interval: 1, range: 3.5, block: 0, attack: 'arrow', crit: 0.2,
    desc: 'Bắn xa và chuẩn, 20% cơ hội chí mạng gấp đôi.',
    skill: { name: 'Tên ghim cột thành', desc: 'Mũi tên 500% sát thương ghim kẻ khỏe nhất trong tầm đứng im 4 giây, chủ tướng 2 giây.', cooldown: 17 },
    look: LOOKS.thaisutu,
  },
  {
    ...general, id: 'camninh', name: 'Cam Ninh', epithet: 'Cẩm Phàm tặc', role: 'melee',
    cost: 180, hp: 1000, atk: 60, interval: 1, range: 1.35, block: 2, attack: 'slash', loot: 3,
    desc: 'Đòn nặng. Mỗi địch bị Cam Ninh hạ rơi thêm 3 quân lương.',
    skill: { name: 'Trăm kỵ cướp trại', desc: 'Tập kích tám nhát vào địch trong 3,2 ô, mỗi nhát 140% sát thương.', cooldown: 18 },
    look: LOOKS.camninh,
  },
  {
    ...general, id: 'lotuc', name: 'Lỗ Túc', epithet: 'Tử Kính', role: 'support',
    cost: 130, hp: 420, atk: 0, interval: 1, range: 1.5, block: 0, attack: 'none', income: { gold: 9, every: 10, perLevel: 3 },
    desc: 'Cứ 10 giây góp 9 quân lương, mỗi cấp thêm 3. Đặt càng sớm càng lời.',
    skill: { name: 'Chỉ kho tặng lương', desc: 'Nhận ngay 45 quân lương, mỗi cấp thêm 12.', cooldown: 40, auto: 'always' },
    look: { face: '#f1cda6', robe: '#7a5a3a', trim: '#f0cf7a', hat: 'scholar', hatColor: '#5a2d22', beard: 'goatee', beardColor: '#17191c', weapon: 'staff' },
  },
  {
    ...general, id: 'lumong', name: 'Lữ Mông', epithet: 'Ngô hạ A Mông', role: 'melee',
    cost: 180, hp: 1000, atk: 45, interval: 1, range: 1.3, block: 2, attack: 'slash', pierce: true, growth: 0.04,
    desc: 'Xuyên giáp. Mỗi đợt quân trải qua trên chiến trường tăng 4% sát thương, tối đa 40%.',
    skill: { name: 'Bạch y độ giang', desc: 'Đánh úp ba kẻ khỏe nhất trên bản đồ, 420% sát thương xuyên giáp.', cooldown: 19 },
    look: { face: '#e9c19a', robe: '#eceade', trim: '#a5322a', hat: 'helmet', hatColor: '#a5493a', beard: 'goatee', beardColor: '#17191c', weapon: 'guandao', flags: true },
  },
  {
    ...general, id: 'tonquyen', name: 'Tôn Quyền', epithet: 'Ngô Đại Đế', role: 'support',
    cost: 170, hp: 560, atk: 42, interval: 1.2, range: 3, block: 0, attack: 'heal',
    aura: { atk: 0.2, speed: 0.1, guard: 0.1, perLevel: 0.05, range: 2.3 },
    desc: 'Liên tục chữa cho người bị thương nặng nhất trong tầm. Tướng đứng gần tăng 20% sát thương, 10% tốc đánh và nhận ít hơn 10% sát thương, mỗi cấp thêm 5%.',
    skill: { name: 'Tọa đoạn Đông Nam', desc: 'Hồi 60% máu cho toàn quân, gọi tướng đã rút lui trở lại ngay, tăng 25% sát thương và 25% tốc đánh, giảm 45% sát thương nhận vào trong 8 giây.', cooldown: 30, auto: 'heal' },
    look: LOOKS.tonquyen,
  },
  {
    ...general, id: 'lucton', name: 'Lục Tốn', epithet: 'Thư sinh bái tướng', role: 'mage',
    cost: 240, hp: 420, atk: 40, interval: 1.7, range: 3.2, block: 0, attack: 'fire',
    desc: 'Ném lửa nổ lan, thiêu cháy cả đám đông và bỏ qua giáp.',
    skill: { name: 'Hỏa thiêu liên doanh', desc: 'Đốt mọi kẻ địch trên bản đồ: 130% sát thương và cháy trong 5 giây.', cooldown: 26 },
    look: { face: FAIR, paint: '#e58c8f', robe: '#e6dcc0', trim: '#c8402b', hat: 'cap', hatColor: '#a5322a', weapon: 'torch' },
  },
  {
    ...general, id: 'chudu', name: 'Chu Du', epithet: 'Đại đô đốc Đông Ngô', role: 'mage',
    cost: 210, hp: 460, atk: 36, interval: 1.8, range: 3, block: 0, attack: 'fire', onHit: { slow: 0.25 },
    desc: 'Ném lửa nổ lan, thiêu cháy cả đám đông, bỏ qua giáp và làm chậm 25%.',
    skill: { name: 'Hỏa thiêu liên hoàn', desc: 'Phóng hỏa vào chỗ địch đông nhất: 300% sát thương và cháy dữ dội trong 5 giây.', cooldown: 20 },
    look: { face: '#f8dcc0', paint: '#e58c8f', robe: '#a92f3c', trim: '#f0cf7a', hat: 'helmet', hatColor: '#e3b94f', weapon: 'torch', plumes: '#8c5a2c' },
  },
  {
    ...general, id: 'tieukieu', name: 'Tiểu Kiều', epithet: 'Quốc sắc Giang Đông', role: 'support',
    cost: 150, hp: 390, atk: 16, interval: 1, range: 2.4, block: 0, attack: 'petal',
    aura: { haste: 0.25, perLevel: 0.04 },
    desc: 'Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 25%, mỗi cấp thêm 4%.',
    skill: { name: 'Khúc nhạc hữu tình', desc: 'Cả đội đánh nhanh hơn 35% trong 6 giây và hồi 12% máu.', cooldown: 22 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#e2909f', trim: '#fff1d8', hat: 'buns', hatColor: '#3a2018', weapon: 'fan', female: true },
  },
  {
    ...general, id: 'chuthai', name: 'Chu Thái', epithet: 'Ấu Bình', role: 'melee',
    cost: 165, hp: 1500, atk: 34, interval: 1.1, range: 1.2, block: 2, attack: 'slash', cover: { range: 2.2, part: 0.35 },
    desc: 'Đỡ thay 35% sát thương cho đồng đội trong 2,2 ô, tới khi mình còn dưới 25% máu.',
    skill: { name: 'Mười hai vết sẹo', desc: 'Hồi 15% máu cho mỗi địch trong 2 ô, tối đa 60%, và giảm 50% sát thương nhận vào trong 6 giây.', cooldown: 18, auto: 'heal' },
    look: { face: '#c98a5a', paint: '#7c1f16', robe: '#5a2a24', trim: '#c9d0d0', hat: 'turban', hatColor: '#a5322a', beard: 'wild', beardColor: '#17191c', weapon: 'shield', flags: true },
  },
  {
    ...general, id: 'tuthinh', name: 'Từ Thịnh', epithet: 'Văn Hướng', role: 'ranged',
    cost: 185, hp: 410, atk: 44, interval: 1, range: 3.2, block: 0, attack: 'arrow', onHit: { push: 0.5, chance: 0.3 },
    desc: 'Nỏ nặng, 30% khả năng đẩy lùi địch nửa ô khi chúng chưa bị ai chặn.',
    skill: { name: 'Thành giả trăm dặm', desc: 'Dựng thành giả dọc sông: mọi kẻ địch trên bản đồ hoảng sợ quay lui 2,5 giây, chủ tướng chậm 40% trong 3 giây. Xung xa vẫn đi tiếp.', cooldown: 24 },
    look: { face: '#e0a878', robe: '#9c3a2a', trim: '#9ed4d6', hat: 'helmet', hatColor: '#5c6c78', beard: 'goatee', beardColor: '#17191c', weapon: 'crossbow', flags: true },
  },
  {
    ...general, id: 'trinhpho', name: 'Trình Phổ', epithet: 'Đức Mưu', role: 'melee',
    cost: 140, hp: 1200, atk: 34, interval: 1.1, range: 1.7, block: 2, attack: 'slash', pierce: true,
    desc: 'Xà mâu sắt vươn xa gần hai ô và xuyên giáp.',
    skill: { name: 'Phá vây cứu chúa', desc: 'Gây 240% sát thương trong 2 ô và đẩy lùi địch 1 ô, đồng đội trong 2,5 ô hồi 20% máu.', cooldown: 18 },
    look: { face: '#d9a77c', robe: '#7a3b2a', trim: '#c9d0d0', hat: 'helmet', hatColor: '#6d6a68', beard: 'long', beardColor: '#cfcabb', weapon: 'serpent', flags: true },
  },
  {
    ...general, id: 'dinhphung', name: 'Đinh Phụng', epithet: 'Thừa Uyên', role: 'melee',
    cost: 175, hp: 950, atk: 36, interval: 0.7, range: 1.25, block: 2, attack: 'slash', crit: 0.25,
    desc: 'Đoản đao chém nhanh, 25% cơ hội chí mạng gấp đôi.',
    skill: { name: 'Cởi giáp trong tuyết', desc: 'Lao vào sáu nhát trong 2,6 ô, mỗi nhát 150% sát thương và hồi 5% máu.', cooldown: 17 },
    look: { face: '#e0a878', robe: '#dfe6e6', trim: '#a5322a', hat: 'turban', hatColor: '#a5322a', beard: 'goatee', beardColor: '#17191c', weapon: 'sword', flags: true },
  },
  {
    ...general, id: 'lukhang', name: 'Lục Kháng', epithet: 'Ấu Tiết', role: 'mage',
    cost: 225, hp: 430, atk: 40, interval: 1.4, range: 3.2, block: 0, attack: 'ice',
    desc: 'Tháo nước đập cuốn cả nhóm địch, bỏ qua giáp và làm chậm 35%.',
    skill: { name: 'Vòng lũy Tây Lăng', desc: 'Địch trong 3,5 ô chịu 150% sát thương và đứng im 2,5 giây, chủ tướng một nửa. Cả đội giảm 30% sát thương nhận vào trong 6 giây.', cooldown: 24 },
    look: { face: FAIR, robe: '#5f8f8a', trim: '#e6dcc0', hat: 'scholar', hatColor: '#35595c', beard: 'goatee', beardColor: '#17191c', weapon: 'sword' },
  },
];
