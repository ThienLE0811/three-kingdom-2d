import { LOOKS } from './looks';
import type { UnitDef } from './types';

const FAIR = '#f8dcc0';
const general = { limit: 1, maxLevel: 5 } as const;

/** Phe Ngụy: trâu bò ở tuyến đầu, khống chế và làm suy yếu ở tuyến sau. */
export const NGUY_UNITS: UnitDef[] = [
  {
    id: 'hobaoky', name: 'Hổ Báo Kỵ', epithet: 'Lính tinh nhuệ nhà Ngụy', role: 'melee', soldier: true, limit: 2, maxLevel: 3,
    cost: 120, hp: 1150, atk: 34, interval: 1.1, range: 1.15, block: 3, attack: 'slash', onHit: { stun: 0.7, chance: 0.18 },
    desc: 'Kỵ binh giáp nặng, chặn ba tên. Mỗi đòn có 18% khả năng làm choáng địch.',
    look: { face: '#f1cda6', robe: '#2f5f9e', trim: '#e39a3b', hat: 'helmet', hatColor: '#4a525c', weapon: 'spear', mount: '#34323a', plumes: '#e39a3b' },
  },
  {
    ...general, id: 'taothao', name: 'Tào Tháo', epithet: 'Trị thế năng thần', role: 'support',
    cost: 130, hp: 620, atk: 42, interval: 1.2, range: 3, block: 0, attack: 'heal',
    aura: { atk: 0.2, speed: 0.15, perLevel: 0.05, range: 2.2 },
    desc: 'Liên tục chữa cho người bị thương nặng nhất trong tầm. Tướng đứng gần tăng 20% sát thương và 15% tốc đánh, mỗi cấp thêm 5%.',
    skill: { name: 'Vọng mai chỉ khát', desc: 'Hồi 60% máu cho toàn quân, gọi tướng đã rút lui trở lại ngay, tăng 25% sát thương và 25% tốc đánh trong 8 giây. Tuyệt kỹ của mọi tướng khác hồi nhanh thêm 8 giây.', cooldown: 30, auto: 'heal' },
    look: LOOKS.taothao,
  },
  {
    ...general, id: 'hahaudon', name: 'Hạ Hầu Đôn', epithet: 'Độc nhãn tướng quân', role: 'melee',
    cost: 145, hp: 1450, atk: 33, interval: 1.2, range: 1.15, block: 3, attack: 'slash', rage: 0.9,
    desc: 'Chặn ba tên. Càng mất máu đánh càng đau, tối đa thêm 90% sát thương.',
    skill: { name: 'Nhổ tên nuốt mắt', desc: 'Hồi 45% máu cho mình và tăng gấp đôi sát thương trong 6 giây.', cooldown: 20 },
    look: { face: '#d99a6c', robe: '#2f4f86', trim: '#c9d0d0', hat: 'helmet', hatColor: '#46586b', beard: 'goatee', beardColor: '#17191c', weapon: 'spear', flags: true, patch: true },
  },
  {
    ...general, id: 'dienvi', name: 'Điển Vi', epithet: 'Cổ chi Ác Lai', role: 'melee',
    cost: 165, hp: 1100, atk: 43, interval: 1.2, range: 1.3, block: 2, attack: 'cleave',
    desc: 'Song kích quét trúng mọi kẻ địch quanh mình.',
    skill: { name: 'Giữ cửa trại', desc: 'Trong 6 giây không mất máu và chặn thêm 4 tên địch.', cooldown: 20 },
    look: { face: '#b8794c', paint: '#5b2a1c', robe: '#4a4038', trim: '#d08a3a', hat: 'bald', hatColor: '#17191c', beard: 'wild', beardColor: '#2a1c14', weapon: 'halberd', flags: true },
  },
  {
    ...general, id: 'hahauuyen', name: 'Hạ Hầu Uyên', epithet: 'Tướng quân thần tốc', role: 'ranged',
    cost: 115, hp: 400, atk: 19, interval: 0.7, range: 2.8, block: 0, attack: 'arrow',
    desc: 'Bắn nhanh, giá rẻ, mở trận rất tốt.',
    skill: { name: 'Ba ngày năm trăm dặm', desc: 'Bắn liền 10 mũi tên vào địch trong tầm, mỗi mũi 130% sát thương.', cooldown: 15 },
    look: LOOKS.hahauuyen,
  },
  {
    ...general, id: 'tuanuc', name: 'Tuân Úc', epithet: 'Vương tá chi tài', role: 'support',
    cost: 125, hp: 420, atk: 40, interval: 1.2, range: 3, block: 0, attack: 'heal',
    desc: 'Liên tục hồi sức cho người bị thương nặng nhất trong tầm.',
    skill: { name: 'Trấn thủ hậu phương', desc: 'Hồi 45% máu và giải choáng cho cả đội, giảm 30% sát thương nhận vào trong 6 giây.', cooldown: 28, auto: 'heal' },
    look: { face: FAIR, robe: '#d8d3c0', trim: '#2f4f86', hat: 'scholar', hatColor: '#2f4f86', beard: 'goatee', beardColor: '#17191c', weapon: 'staff' },
  },
  {
    ...general, id: 'huachu', name: 'Hứa Chử', epithet: 'Hổ Si', role: 'melee',
    cost: 170, hp: 1350, atk: 62, interval: 1.35, range: 1.2, block: 2, attack: 'slash', onHit: { stun: 0.8, chance: 0.25 },
    desc: 'Mỗi nhát búa có 25% cơ hội làm địch choáng 0,8 giây.',
    skill: { name: 'Cởi trần đại chiến', desc: 'Gây 280% sát thương trong 1,8 ô và làm choáng 2 giây.', cooldown: 17 },
    look: LOOKS.huachu,
  },
  {
    ...general, id: 'quachgia', name: 'Quách Gia', epithet: 'Quỷ tài', role: 'mage',
    cost: 215, hp: 400, atk: 35, interval: 1.6, range: 3.1, block: 0, attack: 'ice',
    desc: 'Phép băng nổ nhỏ, bỏ qua giáp và làm chậm 35%.',
    skill: { name: 'Mười điều tất thắng', desc: 'Mọi kẻ địch trên bản đồ chịu thêm 30% sát thương và chậm 35% trong 6 giây.', cooldown: 24 },
    look: { face: FAIR, paint: '#e58c8f', robe: '#4f7fa8', trim: '#f4ecd2', hat: 'cap', hatColor: '#35506e', weapon: 'gourd' },
  },
  {
    ...general, id: 'truonglieu', name: 'Trương Liêu', epithet: 'Uy chấn Tiêu Dao Tân', role: 'melee',
    cost: 190, hp: 1100, atk: 50, interval: 0.8, range: 1.35, block: 2, attack: 'slash',
    desc: 'Đánh nhanh và đều, toàn diện nhất trong các tướng Ngụy.',
    skill: { name: 'Tám trăm phá mười vạn', desc: 'Gây 240% sát thương trong 2,6 ô và làm địch hoảng loạn chạy ngược 2,5 giây.', cooldown: 19 },
    look: { face: '#c98a5a', robe: '#2b3f63', trim: '#e3b94f', hat: 'helmet', hatColor: '#c9a24a', beard: 'goatee', beardColor: '#17191c', weapon: 'guandao', flags: true },
  },
  {
    ...general, id: 'truongcap', name: 'Trương Cáp', epithet: 'Bậc thầy xảo biến', role: 'melee',
    cost: 175, hp: 1000, atk: 45, interval: 1, range: 1.9, block: 2, attack: 'slash', pierce: true,
    desc: 'Thương dài với tới gần hai ô và xuyên giáp.',
    skill: { name: 'Xảo biến', desc: 'Đâm xuyên giáp 300% sát thương trong 2,6 ô, làm chậm 50% trong 4 giây.', cooldown: 17 },
    look: LOOKS.truongcap,
  },
  {
    ...general, id: 'chanco', name: 'Chân Cơ', epithet: 'Lạc Thần', role: 'support',
    cost: 160, hp: 390, atk: 18, interval: 1, range: 2.4, block: 0, attack: 'petal',
    aura: { slow: 0.22, perLevel: 0.04 },
    desc: 'Địch đi qua vùng múa bị chậm 22%, mỗi cấp thêm 4%.',
    skill: { name: 'Lạc Thần phú', desc: 'Đóng băng mọi kẻ địch trong 2,8 ô suốt 2,8 giây, chủ tướng 1 giây.', cooldown: 22 },
    look: { face: '#fbe3d2', paint: '#e58c8f', robe: '#5f8fc4', trim: '#eaf3f6', hat: 'buns', hatColor: '#1c1a22', weapon: 'ribbon', female: true },
  },
  {
    ...general, id: 'taophi', name: 'Tào Phi', epithet: 'Ngụy Văn Đế', role: 'ranged',
    cost: 185, hp: 410, atk: 58, interval: 1.3, range: 3.6, block: 0, attack: 'arrow', crit: 0.3,
    desc: 'Bắn xa, 30% cơ hội chí mạng gấp đôi.',
    skill: { name: 'Hạn bảy bước', desc: 'Bảy mũi tên vào kẻ khỏe nhất trong tầm, mỗi mũi 170% sát thương.', cooldown: 17 },
    look: { face: FAIR, robe: '#35306a', trim: '#e3b94f', hat: 'crown', hatColor: '#e3b94f', weapon: 'bow', flags: true },
  },
  {
    ...general, id: 'tumay', name: 'Tư Mã Ý', epithet: 'Trủng hổ', role: 'mage',
    cost: 250, hp: 440, atk: 46, interval: 1.5, range: 3.2, block: 0, attack: 'lightning', onHit: { slow: 0.25 },
    desc: 'Gọi sét lan qua ba kẻ địch, bỏ qua giáp và làm chậm 25%.',
    skill: { name: 'Ưng thị lang cố', desc: 'Giáng sét 320% sát thương xuống năm kẻ khỏe nhất bản đồ, làm choáng 2 giây.', cooldown: 24 },
    look: LOOKS.tumay,
  },
  {
    ...general, id: 'giahu', name: 'Giả Hủ', epithet: 'Độc sĩ', role: 'mage',
    cost: 210, hp: 410, atk: 22, interval: 1.4, range: 3.1, block: 0, attack: 'poison',
    desc: 'Ném độc nổ nhỏ, bỏ qua giáp. Độc cộng dồn, kẻ trúng độc không được chữa.',
    skill: { name: 'Loạn Vũ', desc: 'Địch trong 3 ô quay ra đánh lẫn nhau: đứng yên 2 giây và mất 14% máu tối đa. Chủ tướng chỉ mất 3%, không bị giữ chân.', cooldown: 26 },
    look: { face: '#dcd3bd', robe: '#3f3a4e', trim: '#8fbf5a', hat: 'cap', hatColor: '#2a2833', beard: 'goatee', beardColor: '#8f8a7d', weapon: 'staff' },
  },
  {
    ...general, id: 'bangduc', name: 'Bàng Đức', epithet: 'Bạch Mã tướng quân', role: 'melee',
    cost: 180, hp: 1150, atk: 54, interval: 1, range: 1.3, block: 2, attack: 'slash', lastStand: 6,
    desc: 'Hết máu vẫn đánh tiếp 6 giây, mạnh thêm 60%. Lúc ấy được chữa lên 40% máu thì khỏi phải lui.',
    skill: { name: 'Khiêng quan quyết chiến', desc: 'Một đao 650% sát thương xuyên giáp vào kẻ khỏe nhất trong 2,5 ô. Hạ được thì hồi 30% máu.', cooldown: 16 },
    look: LOOKS.bangduc,
  },
  {
    ...general, id: 'dangngai', name: 'Đặng Ngải', epithet: 'Sĩ Tái', role: 'ranged',
    cost: 195, hp: 410, atk: 38, interval: 1, range: 3.3, block: 0, attack: 'arrow', pierce: true, backline: true,
    desc: 'Nỏ xuyên giáp, luôn nhắm Thuật sĩ và lính trống trước.',
    skill: { name: 'Vượt núi Âm Bình', desc: 'Đánh úp phía sau: mọi kẻ địch chưa đi quá nửa đường chịu 200% sát thương xuyên giáp và chậm 40% trong 4 giây.', cooldown: 20 },
    look: { ...LOOKS.dangngai, weapon: 'crossbow' },
  },
  {
    ...general, id: 'tuhoang', name: 'Từ Hoảng', epithet: 'Công Minh', role: 'melee',
    cost: 165, hp: 1150, atk: 50, interval: 1.15, range: 1.3, block: 2, attack: 'slash', pierce: true, bonusVs: { type: 'thuan', mul: 1.5 },
    desc: 'Rìu lớn xuyên giáp, bổ Thuẫn binh đau thêm 50%.',
    skill: { name: 'Trường khu trực nhập', desc: 'Phá vây trong 2,2 ô: 280% sát thương xuyên giáp, địch chịu thêm 25% sát thương trong 5 giây.', cooldown: 18 },
    look: LOOKS.tuhoang,
  },
  {
    ...general, id: 'taonhan', name: 'Tào Nhân', epithet: 'Thiên nhân tướng quân', role: 'melee',
    cost: 160, hp: 1600, atk: 29, interval: 1.2, range: 1.15, block: 3, attack: 'slash',
    aura: { guard: 0.12, perLevel: 0.02, range: 2 },
    desc: 'Chặn ba tên. Tướng trong 2 ô nhận ít hơn 12% sát thương, mỗi cấp thêm 2%.',
    skill: { name: 'Bát Môn Kim Tỏa', desc: 'Trong 6 giây chặn thêm 3 tên, đồng đội trong 3 ô giảm 40% sát thương nhận vào, địch trong 2,2 ô chậm 40%.', cooldown: 20 },
    look: LOOKS.taonhan,
  },
  {
    ...general, id: 'chunghoi', name: 'Chung Hội', epithet: 'Sĩ Quý', role: 'mage',
    cost: 220, hp: 420, atk: 46, interval: 1.2, range: 3.2, block: 0, attack: 'chain',
    desc: 'Mỗi đòn trúng hai tên, bỏ qua giáp và làm chậm 20%.',
    skill: { name: 'Mật thư ly gián', desc: 'Năm kẻ khỏe nhất bản đồ chịu 150% sát thương và chịu thêm 25% sát thương trong 6 giây. Lính trong số đó còn quay lui 3 giây.', cooldown: 22 },
    look: LOOKS.chunghoi,
  },
];
