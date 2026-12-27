import type { Branch } from './branches';

export const QUAN_BRANCHES: Record<string, [Branch, Branch]> = {
  lubu: [
    { name: 'Ngựa Xích Thố', desc: 'Đánh đau hơn 10%, tuyệt kỹ mạnh thêm 20%.', atk: 1.1, skill: { power: 1.2, desc: 'Gây 396% sát thương lên mọi kẻ địch trong 2,4 ô, làm choáng 1,2 giây và tăng 40% sát thương của mình trong 6 giây.' } },
    { name: 'Bắn kích cửa viên', desc: 'Chỉ chém ba tên thay vì sáu, mỗi tên đau hơn 50%, gặp chủ tướng đau thêm 40%.', set: { targets: 3, hit: 1.5, vsBoss: 0.4 } },
  ],
  hoahung: [
    { name: 'Đầu tướng treo cửa ải', desc: 'Hạ ngay kẻ còn dưới 30% máu thay vì 12%.', set: { execute: 0.3 } },
    { name: 'Kiêu tướng Tây Lương', desc: 'Đánh đau hơn 40%.', atk: 1.4 },
  ],
  dongtrac: [
    { name: 'Thái sư nhiếp chính', desc: 'Hào quang từ 20% lên 30% sát thương và từ 10% lên 18% tốc đánh, chưa kể phần thêm theo cấp. Chữa yếu đi 25%.', atk: 0.75, set: { aura: { atk: 0.3, speed: 0.18, perLevel: 0.05, range: 2.2 } } },
    { name: 'Của chìm Mi Ổ', desc: 'Cứ 10 giây góp 6 quân lương, mỗi cấp thêm 1.', set: { income: { gold: 6, every: 10, perLevel: 1 } } },
  ],
  tuvinh: [
    { name: 'Phục binh hai bờ', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 20%.', set: { attack: 'multi', hit: 0.8 } },
    { name: 'Khắc tinh kỵ binh', desc: 'Đánh đau hơn 20%, bắn kỵ binh đau gấp 2 lần thay vì 1,4.', atk: 1.2, set: { bonusVs: { type: 'ky', mul: 2 } } },
  ],
  lynho: [
    { name: 'Độc ngấm cả bàn tiệc', desc: 'Vũng độc rộng gấp rưỡi.', set: { blast: 1.2 } },
    { name: 'Lời hiến kế thâm hiểm', desc: 'Đánh đau hơn 25%.', atk: 1.25 },
  ],
  dieuthuyen: [
    { name: 'Bước múa giữ chân', desc: 'Vùng múa làm chậm 35% thay vì 25%, chưa kể phần thêm theo cấp.', set: { aura: { slow: 0.35, perLevel: 0.04 } } },
    { name: 'Mỹ nhân liên hoàn kế', desc: 'Tuyệt kỹ hồi sau 15 giây thay vì 22.', skill: { cooldown: 15 } },
  ],
  caothuan: [
    { name: 'Đánh đâu vỡ đó', desc: 'Đánh đau hơn 70%.', atk: 1.7 },
    { name: 'Bảy trăm quân giáp sắt', desc: 'Chặn năm tên thay vì ba, thêm 30% máu.', hp: 1.3, set: { block: 5 } },
  ],
  trancung: [
    { name: 'Mưu chậm mà sâu', desc: 'Phép lan qua năm tên thay vì ba.', set: { targets: 5 } },
    { name: 'Thà chết không quay lại', desc: 'Tuyệt kỹ hồi sau 17 giây thay vì 25.', skill: { cooldown: 17 } },
  ],
  congtontoan: [
    { name: 'Ngựa trắng dàn hàng', desc: 'Tướng trong 2,5 ô đánh nhanh hơn 18% thay vì 10%, chưa kể phần thêm theo cấp.', set: { aura: { speed: 0.18, perLevel: 0.02, range: 2.5 } } },
    { name: 'Tên từ lưng ngựa', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 20%.', set: { attack: 'multi', hit: 0.8 } },
  ],
  tangba: [
    { name: 'Chúa núi Thái Sơn', desc: 'Cơ hội chí mạng từ 20% lên 35%, tự tay hạ địch thì thêm 9 quân lương thay vì 4.', set: { crit: 0.35, loot: 9 } },
    { name: 'Chặn hết lối về', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 17.', skill: { cooldown: 12 } },
  ],
  lulinh: [
    { name: 'Tên bay kín trời', desc: 'Mỗi lượt bắn năm mục tiêu thay vì ba.', set: { targets: 5 } },
    { name: 'Con gái Phi tướng', desc: 'Đánh đau hơn 10%, 25% cơ hội chí mạng gấp đôi.', atk: 1.1, set: { crit: 0.25 } },
  ],
  nhanluong: [
    { name: 'Vào trận như chỗ không người', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 3, hit: 0.8 } },
    { name: 'Thượng tướng Hà Bắc', desc: 'Cơ hội chí mạng từ 25% lên 45%, gặp chủ tướng đau thêm 20%.', set: { crit: 0.45, vsBoss: 0.2 } },
  ],
  vansu: [
    { name: 'Ba mũi liền tay', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 40%.', set: { attack: 'multi', hit: 0.6 } },
    { name: 'Tên nặng ghim đất', desc: 'Đánh đau hơn 15%, cơ hội ghim địch từ 20% lên 40%.', atk: 1.15, set: { onHit: { stun: 0.6, chance: 0.4 } } },
  ],
  vienthieu: [
    { name: 'Minh chủ mười tám lộ', desc: 'Tướng trong 2,8 ô tăng 24% sát thương thay vì 15%, chưa kể phần thêm theo cấp.', set: { aura: { atk: 0.24, perLevel: 0.03, range: 2.8 } } },
    { name: 'Vạn nỏ cùng bắn', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 18.', skill: { cooldown: 12 } },
  ],
  manhhoach: [
    { name: 'Man vương cưỡi voi', desc: 'Mỗi nhát trúng bốn tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 4, hit: 0.8 } },
    { name: 'Bảy lần thả, bảy lần về', desc: 'Rút lui rồi trở lại nhanh gấp bốn thay vì gấp đôi, thêm 25% máu.', hp: 1.25, set: { comeback: 0.25 } },
  ],
  chucdung: [
    { name: 'Năm ngọn phi đao', desc: 'Mỗi lượt phóng vào năm mục tiêu thay vì ba.', set: { targets: 5 } },
    { name: 'Con cháu thần lửa', desc: 'Đánh đau hơn 10%, vết cháy mạnh gấp đôi.', atk: 1.1, set: { onHit: { burn: 1 } } },
  ],
  mocloc: [
    { name: 'Hổ báo từng bầy', desc: 'Mỗi đòn trúng bốn tên thay vì hai, mỗi tên chịu ít hơn 20%.', set: { targets: 4, hit: 0.8 } },
    { name: 'Lắc chuông niệm chú', desc: 'Tuyệt kỹ hồi sau 14 giây thay vì 21.', skill: { cooldown: 14 } },
  ],
};
