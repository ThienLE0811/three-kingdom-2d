import type { EnemyDef } from './types';
import { COMMANDERS } from './commanders';
import { LOOKS } from './looks';
import { UNIT_BY_ID } from './units';

const SKIN = '#f1cda6';

const list: EnemyDef[] = [
  { id: 'linh', name: 'Bộ binh', hp: 110, speed: 0.75, atk: 14, interval: 1, armor: 0, reward: 7, leak: 1, hint: 'Đông nhưng yếu.' },
  { id: 'ky', name: 'Kỵ binh', hp: 130, speed: 1.4, atk: 20, interval: 1, armor: 10, reward: 9, leak: 1, hint: 'Chạy rất nhanh, cần người chặn đường.' },
  { id: 'thuan', name: 'Thuẫn binh', hp: 260, speed: 0.55, atk: 16, interval: 1.1, armor: 70, reward: 12, leak: 1, hint: 'Giáp dày. Mưu sĩ và đòn xuyên giáp khắc chế tốt.' },
  { id: 'cung', name: 'Cung binh', hp: 95, speed: 0.7, atk: 16, interval: 1.4, armor: 0, reward: 9, leak: 1, range: 2.3, hint: 'Vừa đi vừa bắn tướng của bạn.' },
  { id: 'phap', name: 'Thuật sĩ', hp: 150, speed: 0.65, atk: 10, interval: 1.2, armor: 0, reward: 14, leak: 1, healPerSec: 12, hint: 'Chữa lành cho quân xung quanh. Nên hạ trước.' },
  { id: 'trongtran', name: 'Lính trống trận', hp: 210, speed: 0.65, atk: 8, interval: 1.2, armor: 0, reward: 15, leak: 1, drum: { radius: 1.8, haste: 0.35 }, hint: 'Quân đứng gần tiếng trống đi và đánh nhanh hơn. Nên hạ trước.' },
  { id: 'camtu', name: 'Cảm tử quân', hp: 125, speed: 0.95, atk: 0, interval: 0.7, armor: 0, reward: 10, leak: 1, burst: { radius: 1.1, dmg: 130 }, hint: 'Ôm hũ lửa, nổ khi bị chặn hoặc khi ngã xuống. Hãy bắn hạ từ xa.' },
  { id: 'thichkhach', name: 'Thích khách', hp: 110, speed: 1.2, atk: 26, interval: 0.8, armor: 0, reward: 11, leak: 1, slips: 1, hint: 'Lách qua người chặn đầu tiên. Cần thêm một người chặn ở phía sau.' },
  { id: 'trongky', name: 'Trọng kỵ', hp: 380, speed: 1, atk: 36, interval: 1.2, armor: 50, reward: 20, leak: 2, blockWeight: 2, kind: 'ky', hint: 'Ngựa bọc giáp, một mình chiếm hai chỗ chặn. Thương binh khắc chế tốt.' },
  { id: 'xungxa', name: 'Xung xa', hp: 850, speed: 0.4, atk: 0, interval: 1, armor: 70, reward: 32, leak: 4, unblockable: true, hint: 'Không ai chặn được, lọt vào thành mất 4 độ bền.' },

  {
    id: 'truonggiac', name: 'Trương Giác', hp: 2100, speed: 0.38, atk: 45, interval: 1.4, armor: 10, reward: 120, leak: 10, boss: true, blockWeight: 2,
    hint: 'Gọi sét làm choáng tướng và hiệu triệu thêm quân.',
    abilities: [
      { kind: 'bolt', name: 'Hoàng Thiên lôi', every: 8, dmg: 130, stun: 2, n: 2 },
      { kind: 'summon', name: 'Hoàng Thiên đương lập!', every: 13, type: 'linh', n: 4 },
    ],
    look: { face: '#ecc98f', robe: '#d9a521', trim: '#7c3a1c', hat: 'turban', hatColor: '#e8bd2f', beard: 'long', beardColor: '#57534a', weapon: 'staff', size: 1.3 },
  },
  {
    id: 'hoahung', name: 'Hoa Hùng', hp: 1500, speed: 0.55, atk: 60, interval: 1.1, armor: 35, reward: 80, leak: 6, boss: true, blockWeight: 2,
    hint: 'Đô đốc của Đổng Trác, đòn đánh nặng.',
    abilities: [{ kind: 'shock', name: 'Đao phong', every: 9, dmg: 110, stun: 0.8, radius: 1.5 }],
    look: { face: '#c98a5a', paint: '#7c1f16', robe: '#5b2a26', trim: '#d08a3a', hat: 'helmet', hatColor: '#3c3230', beard: 'wild', beardColor: '#3a2418', weapon: 'guandao', flags: true, size: 1.2 },
  },
  {
    id: 'lubu', name: 'Lã Bố', hp: 3600, speed: 0.5, atk: 95, interval: 0.9, armor: 40, reward: 180, leak: 15, boss: true, blockWeight: 2,
    hint: 'Đánh cực mạnh. Cần cả Quan Vũ lẫn Trương Phi thay nhau cầm chân.',
    abilities: [
      { kind: 'shock', name: 'Thiên hạ vô song', every: 9, dmg: 200, stun: 1.2, radius: 1.8 },
      { kind: 'rally', name: 'Xích Thố', every: 14, haste: 0.6, dur: 4, heal: 0 },
    ],
    look: { face: '#f8dcc0', paint: '#c8402b', robe: '#6b2f63', trim: '#f0cf7a', hat: 'crown', hatColor: '#e3b94f', weapon: 'halberd', plumes: '#c8402b', mount: '#a4321f', flags: true, size: 1.2 },
  },
  {
    id: 'huachu', name: 'Hứa Chử', hp: 2300, speed: 0.45, atk: 75, interval: 1.2, armor: 50, reward: 100, leak: 8, boss: true, blockWeight: 2,
    hint: 'Hổ Si, da dày thịt chắc.',
    abilities: [{ kind: 'shock', name: 'Hổ Si nổi giận', every: 9, dmg: 150, stun: 1, radius: 1.5 }],
    look: { ...LOOKS.huachu, size: 1.3 },
  },
  {
    id: 'truongcap', name: 'Trương Cáp', hp: 2900, speed: 0.6, atk: 80, interval: 0.9, armor: 40, reward: 160, leak: 12, boss: true, blockWeight: 2,
    hint: 'Biết dùng binh: liên tục thúc quân tăng tốc.',
    abilities: [
      { kind: 'rally', name: 'Tiến binh thần tốc', every: 10, haste: 0.5, dur: 4, heal: 0.05 },
      { kind: 'summon', name: 'Hổ Báo kỵ!', every: 14, type: 'ky', n: 3 },
    ],
    look: { ...LOOKS.truongcap, mount: '#4a3a30', size: 1.2 },
  },
  {
    id: 'taothao', name: 'Tào Tháo', hp: 3800, speed: 0.36, atk: 80, interval: 1.2, armor: 35, reward: 220, leak: 15, boss: true, blockWeight: 2,
    hint: 'Gian hùng: hồi sức cho cả đạo quân và gọi viện binh.',
    abilities: [
      { kind: 'rally', name: 'Vọng mai chỉ khát', every: 10, haste: 0.35, dur: 5, heal: 0.18 },
      { kind: 'summon', name: 'Đại quân tám mươi vạn', every: 12, type: 'thuan', n: 3 },
      { kind: 'shield', name: 'Hộ giá!', every: 16, amount: 0.15 },
    ],
    look: { ...LOOKS.taothao, size: 1.3 },
  },
  {
    id: 'hahauuyen', name: 'Hạ Hầu Uyên', hp: 3600, speed: 0.85, atk: 95, interval: 1, armor: 45, reward: 220, leak: 15, boss: true, blockWeight: 2, range: 2.5,
    hint: 'Ba ngày năm trăm dặm, vừa phi ngựa vừa bắn cung.',
    abilities: [
      { kind: 'rally', name: 'Hổ bộ Quan Hữu', every: 9, haste: 0.7, dur: 4, heal: 0 },
      { kind: 'bolt', name: 'Tên bay liên châu', every: 7, dmg: 210, stun: 1, n: 3 },
    ],
    look: { ...LOOKS.hahauuyen, mount: '#2c2a2a', size: 1.2 },
  },
  {
    id: 'tumay', name: 'Tư Mã Ý', hp: 5600, speed: 0.34, atk: 90, interval: 1.2, armor: 40, reward: 300, leak: 20, boss: true, blockWeight: 2,
    hint: 'Nhẫn nại và khó lường: dựng khiên, đánh choáng, gọi quân.',
    abilities: [
      { kind: 'shield', name: 'Kiên thủ bất chiến', every: 13, amount: 0.14 },
      { kind: 'bolt', name: 'Ưng thị lang cố', every: 9, dmg: 240, stun: 2.2, n: 3 },
      { kind: 'summon', name: 'Phục binh!', every: 15, type: 'ky', n: 5 },
    ],
    look: { ...LOOKS.tumay, size: 1.3 },
  },

  // Địch của phe Ngụy
  {
    id: 'caothuan', name: 'Cao Thuận', hp: 2000, speed: 0.42, atk: 50, interval: 1.2, armor: 50, reward: 120, leak: 10, boss: true, blockWeight: 2,
    hint: 'Hãm Trận doanh giáp dày, luôn có thuẫn binh theo sau.',
    abilities: [
      { kind: 'summon', name: 'Hãm Trận doanh!', every: 13, type: 'thuan', n: 2 },
      { kind: 'shield', name: 'Giữ vững hàng ngũ', every: 15, amount: 0.1 },
    ],
    look: { face: '#d9a77c', robe: '#4a3a52', trim: '#b9a36a', hat: 'helmet', hatColor: '#4a4a52', beard: 'goatee', beardColor: '#17191c', weapon: 'shield', flags: true, size: 1.2 },
  },
  {
    id: 'truongtu', name: 'Trương Tú', hp: 2700, speed: 0.55, atk: 72, interval: 1, armor: 30, reward: 150, leak: 12, boss: true, blockWeight: 2,
    hint: 'Bắc địa Thương Vương, đánh úp nhanh và gọi kỵ binh.',
    abilities: [
      { kind: 'rally', name: 'Nửa đêm cướp trại', every: 11, haste: 0.5, dur: 4, heal: 0 },
      { kind: 'summon', name: 'Kỵ binh Uyển Thành!', every: 14, type: 'ky', n: 3 },
    ],
    look: { face: '#f1cda6', robe: '#8a5a2c', trim: '#f0cf7a', hat: 'helmet', hatColor: '#b9862b', weapon: 'spear', mount: '#e8e2d6', flags: true, size: 1.2 },
  },
  {
    id: 'nhanluong', name: 'Nhan Lương', hp: 2300, speed: 0.5, atk: 85, interval: 1, armor: 40, reward: 100, leak: 8, boss: true, blockWeight: 2,
    hint: 'Danh tướng Hà Bắc, đòn quét rất đau.',
    abilities: [{ kind: 'shock', name: 'Dũng quán tam quân', every: 9, dmg: 150, stun: 1, radius: 1.6 }],
    look: { face: '#c97a4a', paint: '#17191c', robe: '#a88422', trim: '#6e3c18', hat: 'helmet', hatColor: '#8a6a1e', beard: 'wild', beardColor: '#17191c', weapon: 'guandao', flags: true, size: 1.2 },
  },
  {
    id: 'vansu', name: 'Văn Sú', hp: 2300, speed: 0.6, atk: 70, interval: 0.9, armor: 40, reward: 100, leak: 8, boss: true, blockWeight: 2,
    hint: 'Phi ngựa nhanh, vừa chạy vừa bắn.', range: 2.3,
    abilities: [{ kind: 'rally', name: 'Truy kích', every: 10, haste: 0.6, dur: 4, heal: 0 }],
    look: { face: '#e9c19a', paint: '#6e3c18', robe: '#c39a2b', trim: '#5a2d22', hat: 'helmet', hatColor: '#6e5a2a', beard: 'goatee', beardColor: '#17191c', weapon: 'bow', mount: '#3a2c24', flags: true, size: 1.2 },
  },
  {
    id: 'vienthieu', name: 'Viên Thiệu', hp: 3700, speed: 0.34, atk: 70, interval: 1.3, armor: 35, reward: 220, leak: 15, boss: true, blockWeight: 2,
    hint: 'Bốn đời tam công, quân đông vô kể.',
    abilities: [
      { kind: 'summon', name: 'Bảy mươi vạn quân!', every: 10, type: 'linh', n: 6 },
      { kind: 'bolt', name: 'Lầu tên bắn xuống', every: 9, dmg: 180, stun: 1.2, n: 3 },
      { kind: 'shield', name: 'Danh môn', every: 16, amount: 0.12 },
    ],
    look: { face: '#f6d9b4', robe: '#d9a521', trim: '#7c1f16', hat: 'crown', hatColor: '#e3b94f', beard: 'long', beardColor: '#2a211c', weapon: 'sword', size: 1.3 },
  },
  {
    id: 'masieu', name: 'Mã Siêu', hp: 3500, speed: 0.75, atk: 95, interval: 0.85, armor: 40, reward: 220, leak: 15, boss: true, blockWeight: 2,
    hint: 'Không kém Lã Bố năm xưa: nhanh, mạnh, có thiết kỵ theo cùng.',
    abilities: [
      { kind: 'shock', name: 'Thương thần Tây Lương', every: 8, dmg: 190, stun: 1, radius: 1.7 },
      { kind: 'summon', name: 'Thiết kỵ!', every: 13, type: 'ky', n: 4 },
    ],
    look: { ...UNIT_BY_ID.masieu.look, mount: '#efeae0', size: 1.2 },
  },
  {
    id: 'camninh', name: 'Cam Ninh', hp: 2500, speed: 0.6, atk: 85, interval: 0.9, armor: 30, reward: 110, leak: 8, boss: true, blockWeight: 2,
    hint: 'Trăm kỵ cướp trại, lao rất nhanh.',
    abilities: [{ kind: 'rally', name: 'Trăm kỵ cướp trại', every: 10, haste: 0.6, dur: 4, heal: 0 }],
    look: { ...LOOKS.camninh, size: 1.2 },
  },
  {
    id: 'tonquyen', name: 'Tôn Quyền', hp: 5000, speed: 0.36, atk: 85, interval: 1.2, armor: 40, reward: 300, leak: 20, boss: true, blockWeight: 2,
    hint: 'Mười vạn quân Giang Đông: hồi sức, dựng khiên và gọi viện binh.',
    abilities: [
      { kind: 'rally', name: 'Sinh con phải như Trọng Mưu', every: 10, haste: 0.35, dur: 5, heal: 0.15 },
      { kind: 'summon', name: 'Thủy quân đổ bộ!', every: 12, type: 'cung', n: 5 },
      { kind: 'shield', name: 'Hộ giá!', every: 15, amount: 0.13 },
    ],
    look: { ...LOOKS.tonquyen, mount: '#7a4a2a', size: 1.25 },
  },

  // Địch của phe Ngô
  {
    id: 'thaisutu', name: 'Thái Sử Từ', hp: 2600, speed: 0.55, atk: 70, interval: 1, armor: 30, reward: 150, leak: 12, boss: true, blockWeight: 2, range: 2.6,
    hint: 'Thần tiễn, vừa đi vừa bắn, tên ghim làm choáng tướng.',
    abilities: [{ kind: 'bolt', name: 'Tên ghim cột thành', every: 8, dmg: 150, stun: 1.8, n: 2 }],
    look: { ...LOOKS.thaisutu, mount: '#6a4a34', size: 1.2 },
  },
  {
    id: 'hoangto', name: 'Hoàng Tổ', hp: 3100, speed: 0.4, atk: 65, interval: 1.2, armor: 45, reward: 160, leak: 12, boss: true, blockWeight: 2,
    hint: 'Kẻ thù giết cha của họ Tôn, cho cung thủ mai phục khắp nơi.',
    abilities: [
      { kind: 'summon', name: 'Phục binh Hiện Sơn!', every: 11, type: 'cung', n: 4 },
      { kind: 'bolt', name: 'Loạn tiễn', every: 9, dmg: 150, stun: 0.8, n: 3 },
    ],
    look: { face: '#d9a77c', paint: '#4a5a2a', robe: '#6b6a2e', trim: '#d9c78a', hat: 'helmet', hatColor: '#57562c', beard: 'long', beardColor: '#6d6a68', weapon: 'sword', size: 1.25 },
  },
  {
    id: 'thaimao', name: 'Thái Mạo', hp: 2300, speed: 0.45, atk: 65, interval: 1.2, armor: 45, reward: 100, leak: 8, boss: true, blockWeight: 2,
    hint: 'Thủy quân đô đốc, dẫn thuẫn binh lên bờ.',
    abilities: [{ kind: 'summon', name: 'Thủy quân Kinh Châu!', every: 13, type: 'thuan', n: 2 }],
    look: { face: '#e9c19a', robe: '#34507e', trim: '#9ed4d6', hat: 'cap', hatColor: '#2b3f63', beard: 'goatee', beardColor: '#17191c', weapon: 'spear', size: 1.2 },
  },
  {
    id: 'quanvu', name: 'Quan Vũ', hp: 3900, speed: 0.55, atk: 110, interval: 1, armor: 45, reward: 240, leak: 15, boss: true, blockWeight: 2,
    hint: 'Uy chấn Hoa Hạ. Đừng để một tướng đỡ đòn quá lâu.',
    abilities: [
      { kind: 'shock', name: 'Thanh Long Trảm', every: 8, dmg: 210, stun: 1, radius: 1.9 },
      { kind: 'rally', name: 'Xích Thố', every: 13, haste: 0.5, dur: 4, heal: 0.05 },
    ],
    look: { ...UNIT_BY_ID.quanvu.look, mount: '#a4321f', size: 1.25 },
  },
  {
    id: 'truongbao', name: 'Trương Bào', hp: 2600, speed: 0.6, atk: 85, interval: 0.95, armor: 35, reward: 110, leak: 8, boss: true, blockWeight: 2,
    hint: 'Con trai Trương Phi, tiếng thét cũng làm choáng.',
    abilities: [{ kind: 'shock', name: 'Tiếng thét nhà họ Trương', every: 9, dmg: 120, stun: 1.8, radius: 1.7 }],
    look: { face: '#8a6656', paint: '#f2ead8', robe: '#eceade', trim: '#33343d', hat: 'helmet', hatColor: '#dfe0da', weapon: 'serpent', flags: true, size: 1.2 },
  },
  {
    id: 'quanhung', name: 'Quan Hưng', hp: 2600, speed: 0.6, atk: 90, interval: 1, armor: 35, reward: 110, leak: 8, boss: true, blockWeight: 2,
    hint: 'Con trai Quan Vũ, phi ngựa báo thù cha.',
    abilities: [{ kind: 'rally', name: 'Báo thù!', every: 10, haste: 0.6, dur: 4, heal: 0 }],
    look: { face: '#d9785a', robe: '#eceade', trim: '#2c6b4b', hat: 'cap', hatColor: '#dfe0da', weapon: 'guandao', mount: '#5a3a28', flags: true, size: 1.2 },
  },
  {
    id: 'luubi', name: 'Lưu Bị', hp: 5200, speed: 0.36, atk: 85, interval: 1.2, armor: 40, reward: 300, leak: 20, boss: true, blockWeight: 2,
    hint: 'Dốc quân cả nước báo thù: hồi sức mạnh cho toàn quân và gọi viện binh không ngớt.',
    abilities: [
      { kind: 'rally', name: 'Báo thù cho Vân Trường!', every: 9, haste: 0.4, dur: 5, heal: 0.16 },
      { kind: 'summon', name: 'Man binh Ngũ Khê!', every: 12, type: 'linh', n: 7 },
      { kind: 'shield', name: 'Liên doanh bảy trăm dặm', every: 15, amount: 0.12 },
    ],
    look: { ...UNIT_BY_ID.luubi.look, robe: '#eceade', trim: '#b9862b', mount: '#efeae0', size: 1.25 },
  },
  ...COMMANDERS,
];

export const ENEMY_BY_ID: Record<string, EnemyDef> = Object.fromEntries(list.map((e) => [e.id, e]));

export const SOLDIER_SKIN = SKIN;
