import type { UnitDef } from './types';
import { LOOKS } from './looks';
import { HAU_UNITS } from './units-hau';
import { NGO_UNITS } from './units-ngo';
import { NGUY_UNITS } from './units-nguy';
import { QUAN_UNITS } from './units-quan';

const SKIN = '#f1cda6';
const general = { limit: 1, maxLevel: 5 } as const;

/** Lính chung, tướng Thục và những người từng giúp nhiều phe. */
const THUC_UNITS: UnitDef[] = [
  {
    id: 'daobinh', name: 'Đao thuẫn', epithet: 'Lính cận chiến', role: 'melee', soldier: true, limit: 4, maxLevel: 3,
    cost: 55, hp: 420, atk: 15, interval: 1, range: 1, block: 2, attack: 'slash',
    desc: 'Rẻ, cầm chân được hai tên địch. Dùng để bịt các lối tướng chưa giữ.',
    look: { face: SKIN, robe: '#8c4a35', trim: '#e3b94f', hat: 'helmet', hatColor: '#5d6b70', weapon: 'shield' },
  },
  {
    id: 'cungthu', name: 'Cung thủ', epithet: 'Lính bắn xa', role: 'ranged', soldier: true, limit: 4, maxLevel: 3,
    cost: 65, hp: 240, atk: 15, interval: 1, range: 2.6, block: 0, attack: 'arrow',
    desc: 'Rẻ, bắn từng mục tiêu. Hợp để lấp chỗ trống quanh khúc cua.',
    look: { face: SKIN, robe: '#8c4a35', trim: '#e3b94f', hat: 'cap', hatColor: '#5a2d22', weapon: 'bow' },
  },
  {
    id: 'thuongbinh', name: 'Thương binh', epithet: 'Lính chống kỵ', role: 'melee', soldier: true, limit: 3, maxLevel: 3,
    cost: 70, hp: 520, atk: 20, interval: 1.1, range: 1.3, block: 2, attack: 'slash', bonusVs: { type: 'ky', mul: 2.5 },
    desc: 'Chặn hai tên. Thương dài đâm kỵ binh đau gấp 2,5 lần.',
    look: { face: SKIN, robe: '#8c4a35', trim: '#e3b94f', hat: 'turban', hatColor: '#5a2d22', weapon: 'spear' },
  },
  {
    id: 'liennobinh', name: 'Liên nỏ binh', epithet: 'Lính tinh nhuệ nhà Thục', role: 'ranged', soldier: true, limit: 2, maxLevel: 3,
    cost: 110, hp: 300, atk: 15, interval: 0.45, range: 2.6, block: 0, attack: 'arrow', pierce: true,
    desc: 'Nỏ Gia Cát bắn liên tục, tên xuyên qua giáp. Khắc Thuẫn binh.',
    look: { face: SKIN, robe: '#2f7d57', trim: '#e9c567', hat: 'helmet', hatColor: '#6f7f74', weapon: 'crossbow' },
  },
  {
    ...general, id: 'quanvu', name: 'Quan Vũ', epithet: 'Mỹ Nhiêm Công', role: 'melee',
    cost: 160, hp: 950, atk: 44, interval: 1.15, range: 1.3, block: 2, attack: 'cleave',
    desc: 'Mỗi nhát Thanh Long đao chém trúng mọi kẻ địch quanh mình.',
    skill: { name: 'Thanh Long Trảm', desc: 'Quét một vòng rộng, gây 350% sát thương lên mọi kẻ địch trong 2,2 ô.', cooldown: 16 },
    look: { face: '#b52a1f', robe: '#2c6b4b', trim: '#e3b94f', hat: 'cap', hatColor: '#2c6b4b', beard: 'long', beardColor: '#17191c', weapon: 'guandao', flags: true },
  },
  {
    ...general, id: 'truongphi', name: 'Trương Phi', epithet: 'Hổ tướng đất Yên', role: 'melee',
    cost: 140, hp: 1500, atk: 34, interval: 1.2, range: 1.15, block: 3, attack: 'slash',
    desc: 'Trâu nhất trong các tướng, một mình chặn ba tên địch.',
    skill: { name: 'Tiếng thét Đương Dương', desc: 'Làm choáng mọi kẻ địch trong 2,5 ô suốt 3 giây.', cooldown: 18 },
    look: { face: '#5e463d', paint: '#f2ead8', robe: '#33343d', trim: '#c8402b', hat: 'helmet', hatColor: '#17191c', beard: 'wild', beardColor: '#17191c', weapon: 'serpent', flags: true },
  },
  {
    ...general, id: 'luubi', name: 'Lưu Bị', epithet: 'Hoàng thúc nhà Hán', role: 'support',
    cost: 120, hp: 600, atk: 42, interval: 1.2, range: 3, block: 0, attack: 'heal',
    aura: { atk: 0.2, speed: 0.1, perLevel: 0.05, range: 2.2 },
    desc: 'Liên tục chữa cho người bị thương nặng nhất trong tầm. Tướng đứng gần tăng 20% sát thương và 10% tốc đánh, mỗi cấp thêm 5%.',
    skill: { name: 'Nhân Đức', desc: 'Hồi 60% máu cho toàn quân, gọi tướng đã rút lui trở lại ngay, tăng 25% sát thương và 25% tốc đánh trong 8 giây.', cooldown: 30, auto: 'heal' },
    look: { face: '#f6d9b4', robe: '#b9862b', trim: '#fff1c4', hat: 'crown', hatColor: '#e3b94f', weapon: 'sword' },
  },
  {
    ...general, id: 'hoada', name: 'Hoa Đà', epithet: 'Thần y', role: 'support',
    cost: 120, hp: 420, atk: 42, interval: 1.2, range: 3, block: 0, attack: 'heal',
    desc: 'Liên tục chữa cho người bị thương nặng nhất trong tầm.',
    skill: { name: 'Thanh Nang Thư', desc: 'Hồi 60% máu cho toàn quân và gọi tướng đã rút lui trở lại ngay.', cooldown: 30, auto: 'revive' },
    look: { face: SKIN, robe: '#8a7350', trim: '#4e9a82', hat: 'bald', hatColor: '#f2ead8', beard: 'long', beardColor: '#f2ead8', weapon: 'gourd' },
  },
  {
    ...general, id: 'mitruc', name: 'Mi Trúc', epithet: 'Phú thương Từ Châu', role: 'ranged',
    cost: 110, hp: 380, atk: 18, interval: 0.75, range: 2.8, block: 0, attack: 'arrow',
    desc: 'Bắn nhanh, giá rẻ. Tuyệt kỹ góp thêm quân lương.',
    skill: { name: 'Dốc nhà giúp chủ', desc: 'Nhận ngay 20 quân lương, mỗi cấp thêm 5, rồi bắn nhanh gấp đôi trong 5 giây.', cooldown: 28 },
    look: { face: SKIN, robe: '#7a6a34', trim: '#f0cf7a', hat: 'cap', hatColor: '#4a3f24', beard: 'goatee', beardColor: '#17191c', weapon: 'bow' },
  },
  {
    ...general, id: 'trieuvan', name: 'Triệu Vân', epithet: 'Thường Sơn Triệu Tử Long', role: 'melee',
    cost: 180, hp: 1100, atk: 38, interval: 0.6, range: 1.25, block: 2, attack: 'slash',
    desc: 'Thương nhanh, dồn sát thương rất mạnh vào một mục tiêu.',
    skill: { name: 'Thất tiến thất xuất', desc: 'Đâm bảy nhát vào địch trong 2,6 ô, mỗi nhát 160% sát thương. Bất tử trong 4 giây.', cooldown: 18 },
    look: { face: '#f8dcc0', paint: '#e58c8f', robe: '#eef0ec', trim: '#2a6f86', hat: 'helmet', hatColor: '#dfe6e6', weapon: 'spear', flags: true },
  },
  {
    ...general, id: 'giacatluong', name: 'Gia Cát Lượng', epithet: 'Ngọa Long', role: 'mage',
    cost: 240, hp: 420, atk: 44, interval: 1.5, range: 3.2, block: 0, attack: 'lightning', onHit: { slow: 0.25 },
    desc: 'Gọi sét lan qua ba kẻ địch, bỏ qua giáp và làm chậm 25%.',
    skill: { name: 'Bát Trận Đồ', desc: 'Mọi kẻ địch trên bản đồ chịu 180% sát thương và chậm 60% trong 5 giây.', cooldown: 26 },
    look: { face: '#f6dcbc', robe: '#dfe7dc', trim: '#17485a', hat: 'scholar', hatColor: '#17485a', beard: 'goatee', beardColor: '#17191c', weapon: 'fan' },
  },
  {
    ...general, id: 'nguyetanh', name: 'Hoàng Nguyệt Anh', epithet: 'Tài nữ Long Trung', role: 'mage',
    cost: 210, hp: 460, atk: 36, interval: 1.8, range: 3, block: 0, attack: 'fire', onHit: { slow: 0.25 },
    desc: 'Ném hỏa khí nổ lan, thiêu cháy cả đám đông, bỏ qua giáp và làm chậm 25%.',
    skill: { name: 'Mộc thú phun lửa', desc: 'Thả thú gỗ vào chỗ địch đông nhất: 260% sát thương, đẩy lùi 1 ô và cháy dữ dội trong 5 giây.', cooldown: 20 },
    look: { face: '#e3b184', paint: '#e58c8f', robe: '#4e8f6a', trim: '#f0cf7a', hat: 'buns', hatColor: '#a8743a', weapon: 'firepot', female: true },
  },
  {
    ...general, id: 'hoangtrung', name: 'Hoàng Trung', epithet: 'Lão tướng Nam Dương', role: 'ranged',
    cost: 200, hp: 420, atk: 105, interval: 2, range: 4.2, block: 0, attack: 'arrow', crit: 0.25, targetStrongest: true, pierce: true,
    desc: 'Bắn rất xa vào kẻ khỏe nhất, xuyên giáp, 25% cơ hội chí mạng gấp đôi.',
    skill: { name: 'Bách bộ xuyên dương', desc: 'Một mũi tên 800% sát thương vào kẻ địch khỏe nhất trên cả bản đồ.', cooldown: 18 },
    look: { face: '#e3b65c', robe: '#a8662a', trim: '#f7e3a1', hat: 'helmet', hatColor: '#b98a2e', beard: 'long', beardColor: '#f2ead8', weapon: 'bow', flags: true },
  },
  {
    ...general, id: 'tonthuonghuong', name: 'Tôn Thượng Hương', epithet: 'Cung Yêu Cơ', role: 'ranged',
    cost: 180, hp: 400, atk: 26, interval: 0.9, range: 3.1, block: 0, attack: 'multi',
    desc: 'Mỗi lượt bắn ba mũi tên vào ba mục tiêu khác nhau.',
    skill: { name: 'Mưa tên Giang Đông', desc: 'Trút tên lên mọi kẻ địch trong 3,5 ô, gây 280% sát thương.', cooldown: 16 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#c8402b', trim: '#fbe6c0', hat: 'buns', hatColor: '#2c1d1a', weapon: 'bow', female: true, flags: true },
  },
  {
    ...general, id: 'masieu', name: 'Mã Siêu', epithet: 'Cẩm Mã Siêu', role: 'melee',
    cost: 200, hp: 1050, atk: 72, interval: 1.2, range: 1.5, block: 2, attack: 'slash', pierce: true, bonusVs: { type: 'ky', mul: 1.6 },
    desc: 'Thương xuyên giáp, gây thêm 60% sát thương lên kỵ binh.',
    skill: { name: 'Thiết kỵ Tây Lương', desc: 'Xung phong gây 300% sát thương trong 2,4 ô và đẩy lùi địch 1,5 ô.', cooldown: 18 },
    look: { face: '#f8dcc0', robe: '#d9dcd6', trim: '#c7772e', hat: 'helmet', hatColor: '#c7772e', weapon: 'spear', flags: true, plumes: '#c7772e' },
  },
  {
    ...general, id: 'bangthong', name: 'Bàng Thống', epithet: 'Phượng Sồ', role: 'mage',
    cost: 215, hp: 430, atk: 50, interval: 1.2, range: 3.2, block: 0, attack: 'chain',
    desc: 'Mỗi đòn trúng hai tên, bỏ qua giáp và làm chậm 20%.',
    skill: { name: 'Liên hoàn kế', desc: 'Xích sáu tên ở chỗ đông nhất trong 8 giây, gây 160% sát thương. Đánh một tên thì những tên cùng xích chịu 20%.', cooldown: 20 },
    look: { face: '#b8794c', robe: '#6a5a3c', trim: '#e07a3a', hat: 'bald', hatColor: '#2a1c14', beard: 'wild', beardColor: '#2a1c14', weapon: 'gourd' },
  },
  {
    ...general, id: 'nguydien', name: 'Ngụy Diên', epithet: 'Văn Trường', role: 'melee',
    cost: 180, hp: 1100, atk: 52, interval: 1, range: 1.3, block: 2, attack: 'slash', execute: 0.2,
    desc: 'Chém gục ngay kẻ địch còn dưới 20% máu, trừ chủ tướng.',
    skill: { name: 'Kỳ mưu Tý Ngọ', desc: 'Đánh úp năm kẻ gần thành nhất, dù ở đâu trên bản đồ, mỗi tên 260% sát thương.', cooldown: 18 },
    look: LOOKS.nguydien,
  },
  {
    ...general, id: 'khuongduy', name: 'Khương Duy', epithet: 'Kỳ Lân nhi', role: 'melee',
    cost: 200, hp: 1100, atk: 48, interval: 0.85, range: 1.5, block: 2, attack: 'slash', pierce: true,
    desc: 'Thương xuyên giáp. Càng tung nhiều tuyệt kỹ càng mạnh.',
    skill: { name: 'Cửu phạt Trung Nguyên', desc: 'Gây 260% sát thương xuyên giáp trong 2,4 ô, rồi tăng 6% sát thương cho đến hết trận, cộng dồn tối đa chín lần.', cooldown: 17 },
    look: LOOKS.khuongduy,
  },
  {
    ...general, id: 'quanbinh', name: 'Quan Bình', epithet: 'Con nuôi Quan Vũ', role: 'melee',
    cost: 135, hp: 1000, atk: 36, interval: 1, range: 1.25, block: 2, attack: 'slash', onHit: { stun: 0.6, chance: 0.2 },
    desc: 'Giá rẻ, đao pháp chắc. Mỗi đòn có 20% cơ hội làm địch choáng 0,6 giây.',
    skill: { name: 'Hổ phụ hổ tử', desc: 'Gây 280% sát thương trong 1,9 ô. Quan Vũ đang ở trên bản đồ thì tuyệt kỹ của ông hồi thêm 5 giây.', cooldown: 16 },
    look: LOOKS.quanbinh,
  },
  {
    ...general, id: 'quanhung', name: 'Quan Hưng', epithet: 'An Quốc', role: 'melee',
    cost: 180, hp: 1150, atk: 47, interval: 1.05, range: 1.3, block: 2, attack: 'slash', rage: 0.6,
    desc: 'Càng mất máu đánh càng đau, tối đa thêm 60% sát thương.',
    skill: { name: 'Đoạt lại Thanh Long', desc: 'Một đao 480% sát thương xuyên giáp vào kẻ khỏe nhất trong 2,4 ô. Gặp chủ tướng thì đau thêm một nửa.', cooldown: 16 },
    look: { face: '#d9785a', robe: '#2f6b4a', trim: '#e3b94f', hat: 'cap', hatColor: '#23493a', weapon: 'guandao', flags: true },
  },
  {
    ...general, id: 'truongbao', name: 'Trương Bào', epithet: 'Con trai Trương Phi', role: 'melee',
    cost: 160, hp: 1400, atk: 34, interval: 1.15, range: 1.3, block: 3, attack: 'slash', onHit: { slow: 0.2 },
    desc: 'Chặn ba tên. Mỗi đòn làm địch chậm 20%.',
    skill: { name: 'Tiếng thét nhà họ Trương', desc: 'Gây 200% sát thương và làm choáng mọi kẻ địch trong 2,3 ô suốt 2 giây.', cooldown: 18 },
    look: { face: '#8a6656', paint: '#f2ead8', robe: '#3a4a52', trim: '#c8402b', hat: 'helmet', hatColor: '#5c6c78', weapon: 'serpent', flags: true },
  },
  {
    ...general, id: 'tuthu', name: 'Từ Thứ', epithet: 'Nguyên Trực', role: 'mage',
    cost: 175, hp: 410, atk: 28, interval: 1.4, range: 2.8, block: 0, attack: 'ice',
    aura: { haste: 0.12, perLevel: 0.03 },
    desc: 'Phép nổ nhỏ làm chậm 35%, bỏ qua giáp. Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 12%, mỗi cấp thêm 3%.',
    skill: { name: 'Phá trận Kim Tỏa', desc: 'Mọi kẻ địch trên bản đồ vỡ hết khiên và chịu thêm 25% sát thương trong 6 giây.', cooldown: 24 },
    look: { face: SKIN, robe: '#6f7f86', trim: '#e6dcc0', hat: 'cap', hatColor: '#3c4a52', beard: 'goatee', beardColor: '#17191c', weapon: 'sword' },
  },
  {
    ...general, id: 'phapchinh', name: 'Pháp Chính', epithet: 'Hiếu Trực', role: 'support',
    cost: 145, hp: 420, atk: 0, interval: 1, range: 2.2, block: 0, attack: 'none',
    aura: { speed: 0.15, perLevel: 0.03 },
    desc: 'Tướng đứng gần đánh nhanh hơn 15%, mỗi cấp thêm 3%.',
    skill: { name: 'Dĩ dật đãi lao', desc: 'Đồng đội trong 3 ô tăng 40% sát thương trong 6 giây và tuyệt kỹ hồi thêm 4 giây.', cooldown: 24 },
    look: { face: '#f6dcbc', robe: '#4a6b3f', trim: '#e9c567', hat: 'scholar', hatColor: '#2f3f2a', beard: 'goatee', beardColor: '#17191c', weapon: 'fan' },
  },
];

export const UNITS: UnitDef[] = [...THUC_UNITS, ...NGUY_UNITS, ...NGO_UNITS, ...QUAN_UNITS, ...HAU_UNITS];

export const UNIT_BY_ID: Record<string, UnitDef> = Object.fromEntries(UNITS.map((u) => [u.id, u]));

export interface Bond {
  id: string;
  name: string;
  members: string[];
  need: number;
  desc: string;
  atk?: number;
  speed?: number;
  /** Phần giảm thời gian hồi tuyệt kỹ. */
  haste?: number;
  /** Phần sát thương nhận vào được giảm. */
  guard?: number;
  /** Liên kết biểu tượng của phe: mạnh hơn hẳn và được tô nổi trong danh sách. */
  special?: boolean;
  /** Màu riêng: khi liên kết bật, các thành viên sáng màu này. */
  color?: string;
}

export const BONDS: Bond[] = [
  { id: 'daovien', name: 'Đào Viên kết nghĩa', members: ['luubi', 'quanvu', 'truongphi'], need: 3, special: true, atk: 0.35, speed: 0.15, guard: 0.2, desc: 'Lưu Bị, Quan Vũ, Trương Phi cùng ra trận: ba người tăng 35% sát thương, 15% tốc đánh và giảm 20% sát thương nhận vào.' },
  { id: 'nguho', name: 'Ngũ Hổ tướng', members: ['quanvu', 'truongphi', 'trieuvan', 'masieu', 'hoangtrung'], need: 3, special: true, atk: 0.25, speed: 0.3, desc: 'Có ba trong năm Hổ tướng: họ tăng 25% sát thương và đánh nhanh hơn 30%.' },
  { id: 'longtrung', name: 'Phu thê Long Trung', members: ['giacatluong', 'nguyetanh'], need: 2, atk: 0.3, desc: 'Gia Cát Lượng và Hoàng Nguyệt Anh: cả hai tăng 30% sát thương.' },
  { id: 'phuongso', name: 'Ngọa Long Phượng Sồ', members: ['giacatluong', 'bangthong'], need: 2, special: true, atk: 0.25, haste: 0.35, desc: 'Gia Cát Lượng và Bàng Thống: cả hai tăng 25% sát thương, tuyệt kỹ hồi nhanh hơn 35%.' },
  { id: 'bacphat', name: 'Lục xuất Kỳ Sơn', members: ['giacatluong', 'nguydien', 'khuongduy'], need: 2, atk: 0.15, desc: 'Có hai trong ba người Gia Cát Lượng, Ngụy Diên, Khương Duy: họ tăng 15% sát thương.' },
  { id: 'longphung', name: 'Long Phụng trình tường', members: ['luubi', 'tonthuonghuong'], need: 2, haste: 0.25, desc: 'Lưu Bị và Tôn Thượng Hương: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'phutuquan', name: 'Cha con họ Quan', members: ['quanvu', 'quanbinh', 'quanhung'], need: 2, atk: 0.15, desc: 'Có hai trong ba cha con Quan Vũ, Quan Bình, Quan Hưng: họ tăng 15% sát thương.' },
  { id: 'donha', name: 'Hoạn nạn có nhau', members: ['luubi', 'mitruc'], need: 2, haste: 0.2, desc: 'Lưu Bị và Mi Trúc: tuyệt kỹ hồi nhanh hơn 20%.' },
  { id: 'phututruong', name: 'Cha con họ Trương', members: ['truongphi', 'truongbao'], need: 2, guard: 0.15, desc: 'Trương Phi và Trương Bào: cả hai giảm 15% sát thương nhận vào.' },
  { id: 'nghiade', name: 'Nối nghĩa vườn đào', members: ['quanhung', 'truongbao'], need: 2, atk: 0.2, desc: 'Quan Hưng và Trương Bào: cả hai tăng 20% sát thương.' },
  { id: 'tiencu', name: 'Quay ngựa tiến cử', members: ['tuthu', 'giacatluong'], need: 2, atk: 0.2, desc: 'Từ Thứ và Gia Cát Lượng: cả hai tăng 20% sát thương.' },
  { id: 'dinhquanson', name: 'Phất cờ Định Quân', members: ['phapchinh', 'hoangtrung'], need: 2, haste: 0.25, desc: 'Pháp Chính và Hoàng Trung: tuyệt kỹ hồi nhanh hơn 25%.' },

  { id: 'hahau', name: 'Anh em Hạ Hầu', members: ['hahaudon', 'hahauuyen'], need: 2, atk: 0.2, speed: 0.1, desc: 'Hạ Hầu Đôn và Hạ Hầu Uyên: cả hai tăng 20% sát thương và đánh nhanh hơn 10%.' },
  { id: 'hove', name: 'Hộ vệ của Ngụy vương', members: ['taothao', 'dienvi', 'huachu'], need: 3, special: true, atk: 0.4, speed: 0.35, guard: 0.25, desc: 'Tào Tháo có Điển Vi và Hứa Chử hộ giá: ba người tăng 40% sát thương, 35% tốc đánh và giảm 25% sát thương nhận vào.' },
  { id: 'quansu', name: 'Trướng mưu Hứa Đô', members: ['tuanuc', 'quachgia', 'tumay', 'giahu'], need: 2, special: true, atk: 0.3, haste: 0.35, desc: 'Có hai trong bốn mưu sĩ Tuân Úc, Quách Gia, Tư Mã Ý, Giả Hủ: họ tăng 30% sát thương, tuyệt kỹ hồi nhanh hơn 35%.' },
  { id: 'ngutu', name: 'Ngũ tử lương tướng', members: ['truonglieu', 'nhactien', 'vucam', 'truongcap', 'tuhoang'], need: 2, special: true, atk: 0.35, speed: 0.2, desc: 'Có hai trong năm người Trương Liêu, Nhạc Tiến, Vu Cấm, Trương Cáp, Từ Hoảng: họ tăng 35% sát thương và đánh nhanh hơn 20%.' },
  { id: 'hangtuong', name: 'Hàng tướng lập công', members: ['truonglieu', 'truongcap', 'bangduc', 'giahu'], need: 3, speed: 0.2, desc: 'Có ba trong bốn người Trương Liêu, Trương Cáp, Bàng Đức, Giả Hủ: họ đánh nhanh hơn 20%.' },
  { id: 'trinhan', name: 'Con mắt Tư Mã', members: ['tumay', 'dangngai'], need: 2, atk: 0.2, desc: 'Tư Mã Ý và Đặng Ngải: cả hai tăng 20% sát thương.' },
  { id: 'lacthuy', name: 'Duyên bến Lạc Thủy', members: ['taophi', 'chanco'], need: 2, haste: 0.25, desc: 'Tào Phi và Chân Cơ: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'phanthanh', name: 'Giải vây Phàn Thành', members: ['taonhan', 'tuhoang'], need: 2, speed: 0.2, desc: 'Tào Nhân và Từ Hoảng: cả hai đánh nhanh hơn 20%.' },
  { id: 'matlenh', name: 'Mật lệnh Hợp Phì', members: ['truonglieu', 'nhactien'], need: 2, speed: 0.15, desc: 'Trương Liêu và Nhạc Tiến: cả hai đánh nhanh hơn 15%.' },
  { id: 'bayquan', name: 'Bảy đạo quân cứu Phàn', members: ['vucam', 'bangduc'], need: 2, atk: 0.2, desc: 'Vu Cấm và Bàng Đức: cả hai tăng 20% sát thương.' },
  { id: 'haiduong', name: 'Hai đường vào Thục', members: ['dangngai', 'chunghoi'], need: 2, atk: 0.2, desc: 'Đặng Ngải và Chung Hội: cả hai tăng 20% sát thương.' },
  { id: 'tamthe', name: 'Tôn gia tam thế', members: ['tonkien', 'tonsach', 'tonquyen'], need: 2, special: true, atk: 0.4, speed: 0.2, guard: 0.2, desc: 'Có hai trong ba cha con Tôn Kiên, Tôn Sách, Tôn Quyền: họ tăng 40% sát thương, 20% tốc đánh và giảm 20% sát thương nhận vào.' },
  { id: 'laotuong', name: 'Lão tướng Giang Đông', members: ['hoangcai', 'handuong', 'trinhpho'], need: 2, atk: 0.15, haste: 0.2, desc: 'Có hai trong ba lão tướng Hoàng Cái, Hàn Đương, Trình Phổ: họ tăng 15% sát thương, tuyệt kỹ hồi nhanh hơn 20%.' },
  { id: 'tonggiac', name: 'Tổng giác chi giao', members: ['tonsach', 'chudu'], need: 2, atk: 0.15, speed: 0.2, desc: 'Đôi bạn Tôn Sách và Chu Du: cả hai tăng 15% sát thương và đánh nhanh hơn 20%.' },
  { id: 'dongtuoc', name: 'Khúc đàn lầu Đồng Tước', members: ['chudu', 'tieukieu'], need: 2, haste: 0.25, desc: 'Chu Du và Tiểu Kiều: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'nhikieu', name: 'Giang Đông nhị Kiều', members: ['daikieu', 'tieukieu'], need: 2, haste: 0.25, desc: 'Đại Kiều và Tiểu Kiều: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'giaingau', name: 'Giai ngẫu Hoàn Thành', members: ['tonsach', 'daikieu'], need: 2, atk: 0.2, desc: 'Tôn Sách và Đại Kiều: cả hai tăng 20% sát thương.' },
  { id: 'cuuchua', name: 'Liều thân cứu chúa', members: ['tonquyen', 'chuthai'], need: 2, haste: 0.25, desc: 'Tôn Quyền và Chu Thái: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'phutuluc', name: 'Cha con họ Lục', members: ['lucton', 'lukhang'], need: 2, haste: 0.25, desc: 'Lục Tốn và Lục Kháng: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'dodoc', name: 'Tứ đại đô đốc', members: ['chudu', 'lotuc', 'lumong', 'lucton'], need: 3, special: true, atk: 0.35, haste: 0.4, desc: 'Có ba trong bốn đô đốc Chu Du, Lỗ Túc, Lữ Mông, Lục Tốn: họ tăng 35% sát thương, tuyệt kỹ hồi nhanh hơn 40%.' },
  { id: 'hothan', name: 'Giang Biểu hổ thần', members: ['thaisutu', 'camninh', 'hoangcai', 'handuong', 'chuthai', 'tuthinh', 'trinhpho', 'dinhphung'], need: 3, special: true, atk: 0.3, speed: 0.3, desc: 'Có ba trong tám người Thái Sử Từ, Cam Ninh, Hoàng Cái, Hàn Đương, Chu Thái, Từ Thịnh, Trình Phổ, Đinh Phụng: họ tăng 30% sát thương và đánh nhanh hơn 30%.' },

  { id: 'langky', name: 'Tịnh Châu lang kỵ', members: ['lubu', 'truonglieu', 'caothuan', 'tangba'], need: 3, special: true, atk: 0.3, speed: 0.25, desc: 'Có ba trong bốn người Lã Bố, Trương Liêu, Cao Thuận, Tạng Bá: họ tăng 30% sát thương và đánh nhanh hơn 25%.' },
  { id: 'phungnghi', name: 'Phụng Nghi đình', members: ['lubu', 'dieuthuyen'], need: 2, special: true, atk: 0.4, haste: 0.35, desc: 'Lã Bố và Điêu Thuyền: cả hai tăng 40% sát thương, tuyệt kỹ hồi nhanh hơn 35%.' },
  { id: 'bachmon', name: 'Một kích một mưu', members: ['lubu', 'trancung'], need: 2, special: true, color: '#ffc93c', atk: 0.15, haste: 0.1, desc: 'Lã Bố chịu nghe lời Trần Cung: cả hai tăng 15% sát thương, tuyệt kỹ hồi nhanh hơn 10%.' },
  { id: 'tayluong', name: 'Quân bản bộ Tây Lương', members: ['dongtrac', 'hoahung', 'tuvinh', 'lynho'], need: 3, special: true, atk: 0.35, guard: 0.2, desc: 'Có ba trong bốn người Đổng Trác, Hoa Hùng, Từ Vinh, Lý Nho: họ tăng 35% sát thương và giảm 20% sát thương nhận vào.' },
  { id: 'nghiaphu', name: 'Nghĩa phụ nghĩa tử', members: ['dongtrac', 'lubu'], need: 2, haste: 0.25, desc: 'Đổng Trác và Lã Bố: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'honu', name: 'Hổ phụ sinh hổ nữ', members: ['lubu', 'lulinh'], need: 2, speed: 0.25, desc: 'Lã Bố và Lã Linh Khởi: cả hai đánh nhanh hơn 25%.' },
  { id: 'hamtran', name: 'Lời can Hạ Phì', members: ['trancung', 'caothuan'], need: 2, atk: 0.2, desc: 'Trần Cung và Cao Thuận: cả hai tăng 20% sát thương.' },
  { id: 'muuchu', name: 'Hai đời mưu chủ', members: ['lynho', 'trancung'], need: 2, haste: 0.25, desc: 'Lý Nho và Trần Cung: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'cungky', name: 'Cung kỵ đất Liêu', members: ['congtontoan', 'tuvinh'], need: 2, speed: 0.2, desc: 'Công Tôn Toản và Từ Vinh: cả hai đánh nhanh hơn 20%.' },
  { id: 'habac', name: 'Bốn châu Hà Bắc', members: ['vienthieu', 'nhanluong', 'vansu'], need: 2, atk: 0.25, speed: 0.2, desc: 'Có hai trong ba người Viên Thiệu, Nhan Lương, Văn Sú: họ tăng 25% sát thương và đánh nhanh hơn 20%.' },
  { id: 'luongchau', name: 'Thiết kỵ Lương Châu', members: ['masieu', 'bangduc'], need: 2, atk: 0.2, speed: 0.15, desc: 'Mã Siêu và Bàng Đức: cả hai tăng 20% sát thương và đánh nhanh hơn 15%.' },
  { id: 'cotcach', name: 'Không kém Lã Bố năm xưa', members: ['lubu', 'masieu'], need: 2, atk: 0.2, desc: 'Lã Bố và Mã Siêu: cả hai tăng 20% sát thương.' },
  { id: 'namman', name: 'Các động Nam Trung', members: ['manhhoach', 'chucdung', 'mocloc'], need: 2, atk: 0.25, haste: 0.25, desc: 'Có hai trong ba người Mạnh Hoạch, Chúc Dung, Mộc Lộc: họ tăng 25% sát thương, tuyệt kỹ hồi nhanh hơn 25%.' },

  // Phe Hậu Thế. Chỉ những người đã có ở phe khác thì không được đủ để kích hoạt, kẻo liên kết lọt vào viễn chinh hay thử thách ngày.
  { id: 'hoctro', name: 'Học trò Thủy Kính', members: ['thuykinh', 'khuongduy', 'giacatchiem', 'luuthien'], need: 3, special: true, atk: 0.2, haste: 0.3, desc: 'Có ba trong bốn người Thủy Kính, Khương Duy, Gia Cát Chiêm, Lưu Thiện: họ tăng 20% sát thương, tuyệt kỹ hồi nhanh hơn 30%.' },
  { id: 'tieuho', name: 'Lứa hổ con', members: ['vanuong', 'nganbinh', 'quanhung', 'truongbao'], need: 3, special: true, atk: 0.3, speed: 0.2, desc: 'Có ba trong bốn người Văn Ương, Quan Ngân Bình, Quan Hưng, Trương Bào: họ tăng 30% sát thương và đánh nhanh hơn 20%.' },
  { id: 'motmam', name: 'Ba nước một mâm', members: ['luuthien', 'hahauba', 'tanhienanh', 'lukhang', 'dinhphung'], need: 3, special: true, atk: 0.25, guard: 0.2, desc: 'Có ba trong năm người Lưu Thiện, Hạ Hầu Bá, Tân Hiến Anh, Lục Kháng, Đinh Phụng: họ tăng 25% sát thương và giảm 20% sát thương nhận vào.' },
  { id: 'anhemquan', name: 'Anh em họ Quan', members: ['quanhung', 'nganbinh'], need: 2, speed: 0.15, desc: 'Quan Hưng và Quan Ngân Bình: cả hai đánh nhanh hơn 15%.' },
  { id: 'danloi', name: 'Người quen dẫn lối', members: ['hahauba', 'khuongduy'], need: 2, atk: 0.2, desc: 'Hạ Hầu Bá và Khương Duy: cả hai tăng 20% sát thương.' },
  { id: 'doantruoc', name: 'Lời đoán về Chung Hội', members: ['tanhienanh', 'chunghoi'], need: 2, haste: 0.25, desc: 'Tân Hiến Anh và Chung Hội: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'hoadinh', name: 'Cha con dưới tiếng hạc', members: ['lukhang', 'lucco'], need: 2, atk: 0.2, desc: 'Lục Kháng và Lục Cơ: cả hai tăng 20% sát thương.' },
  { id: 'haivuahan', name: 'Hai vua nhà Hán', members: ['luuthien', 'luuuyen'], need: 2, haste: 0.25, desc: 'Lưu Thiện và Lưu Uyên: tuyệt kỹ hồi nhanh hơn 25%.' },
  { id: 'haitan', name: 'Hai kho mưu nhà Tấn', members: ['dodu', 'malong'], need: 2, atk: 0.2, desc: 'Đỗ Dự và Mã Long: cả hai tăng 20% sát thương.' },
  { id: 'vongua', name: 'Vó ngựa phương Bắc', members: ['thoduchon', 'luuuyen', 'vanuong'], need: 2, atk: 0.15, speed: 0.15, desc: 'Có hai trong ba người Thổ Dục Hồn, Lưu Uyên, Văn Ương: họ tăng 15% sát thương và đánh nhanh hơn 15%.' },
  { id: 'nuanhhung', name: 'Không nhường mày râu', members: ['nganbinh', 'tuanquan', 'tanhienanh'], need: 2, speed: 0.15, guard: 0.15, desc: 'Có hai trong ba người Quan Ngân Bình, Tuân Quán, Tân Hiến Anh: họ đánh nhanh hơn 15% và giảm 15% sát thương nhận vào.' },
];
