import type { Branch } from './branches';

export const NGO_BRANCHES: Record<string, [Branch, Branch]> = {
  tonkien: [
    { name: 'Mãnh hổ Giang Đông', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 3, hit: 0.8 } },
    { name: 'Tiên phong chư hầu', desc: 'Cổ vũ 20% sát thương thay vì 10%, chưa kể phần thêm theo cấp, và rộng tới 2,5 ô.', set: { aura: { atk: 0.2, perLevel: 0.03, range: 2.5 } } },
  ],
  hoangcai: [
    { name: 'Thuyền lửa lao đi', desc: 'Tuyệt kỹ mạnh thêm 40%.', skill: { power: 1.4, desc: 'Mất 20% máu hiện có để phóng hỏa quanh mình 2,3 ô: 350% sát thương và cháy 5 giây.' } },
    { name: 'Xương già chưa mỏi', desc: 'Chặn năm tên thay vì ba, thêm 20% máu.', hp: 1.2, set: { block: 5 } },
  ],
  handuong: [
    { name: 'Tên lửa ba ngả', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 20%.', set: { attack: 'multi', hit: 0.8 } },
    { name: 'Lửa bám không tắt', desc: 'Đánh đau hơn 20%, vết cháy mạnh gấp đôi.', atk: 1.2, set: { onHit: { burn: 0.7 } } },
  ],
  tonsach: [
    { name: 'Tiểu Bá Vương', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 3, hit: 0.8 } },
    { name: 'Đánh khắp Giang Đông', desc: 'Đánh đau hơn 25%, hồi máu bằng 35% sát thương gây ra thay vì 20%.', atk: 1.25, set: { lifesteal: 0.35 } },
  ],
  chudu: [
    { name: 'Lửa đỏ Xích Bích', desc: 'Vụ nổ rộng gấp rưỡi, đau hơn 15%.', atk: 1.15, set: { blast: 1.5 } },
    { name: 'Khúc sai Chu lang ngoảnh', desc: 'Ném nhanh hơn 50%, tuyệt kỹ hồi sau 16 giây thay vì 20.', set: { interval: 1.2 }, skill: { cooldown: 16 } },
  ],
  thaisutu: [
    { name: 'Hai tay hai kích', desc: 'Mỗi lượt đánh ba mục tiêu, mỗi mũi tên yếu đi 40%.', set: { attack: 'multi', hit: 0.6 } },
    { name: 'Thần tiễn Đông Lai', desc: 'Cơ hội chí mạng từ 20% lên 40%, bắn xa thêm nửa ô.', set: { crit: 0.4, range: 4 } },
  ],
  trinhpho: [
    { name: 'Xà mâu xuyên hàng', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 15%.', set: { attack: 'cleave', targets: 3, hit: 0.85 } },
    { name: 'Trình công lão làng', desc: 'Chặn bốn tên thay vì hai, thêm 30% máu.', hp: 1.3, set: { block: 4 } },
  ],
  daikieu: [
    { name: 'Áo bào khoác vai chàng', desc: 'Che chở 20% thay vì 12%, chưa kể phần thêm theo cấp.', set: { aura: { guard: 0.2, perLevel: 0.02 } } },
    { name: 'Đưa quân ra bến', desc: 'Tuyệt kỹ hồi sau 18 giây thay vì 26.', skill: { cooldown: 18 } },
  ],
  tieukieu: [
    { name: 'Đàn đưa kế đến', desc: 'Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 35% thay vì 25%, chưa kể phần thêm theo cấp.', set: { aura: { haste: 0.35, perLevel: 0.04 } } },
    { name: 'Nhịp phách dồn quân', desc: 'Tuyệt kỹ hồi sau 15 giây thay vì 22.', skill: { cooldown: 15 } },
  ],
  camninh: [
    { name: 'Buồm gấm sông dài', desc: 'Đánh đau hơn 10%, mỗi địch bị Cam Ninh hạ rơi thêm 8 quân lương thay vì 3.', atk: 1.1, set: { loot: 8 } },
    { name: 'Trăm người đi, trăm người về', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 18.', skill: { cooldown: 12 } },
  ],
  lotuc: [
    { name: 'Chỉ cả kho gạo', desc: 'Mỗi lần góp 13 quân lương thay vì 9, chưa kể phần thêm theo cấp.', set: { income: { gold: 13, every: 10, perLevel: 3 } } },
    { name: 'Giữ bền liên minh', desc: 'Vẫn góp lương như cũ. Tướng trong 2 ô tăng 12% sát thương, mỗi cấp thêm 3%.', set: { aura: { atk: 0.12, perLevel: 0.03, range: 2 } } },
  ],
  lumong: [
    { name: 'Ba ngày không gặp', desc: 'Mỗi đợt quân trải qua tăng 8% sát thương thay vì 4%, tối đa 80%.', set: { growth: 0.08 } },
    { name: 'Áo trắng chèo thuyền', desc: 'Tuyệt kỹ hồi sau 13 giây thay vì 19.', skill: { cooldown: 13 } },
  ],
  chuthai: [
    { name: 'Lấy thân che chúa', desc: 'Đỡ thay 50% sát thương thay vì 35%, trong 2,8 ô thay vì 2,2. Thêm 20% máu.', hp: 1.2, set: { cover: { range: 2.8, part: 0.5 } } },
    { name: 'Mỗi vết sẹo một chén rượu', desc: 'Đánh đau hơn 70%, hồi máu bằng 15% sát thương gây ra.', atk: 1.7, set: { lifesteal: 0.15 } },
  ],
  tonquyen: [
    { name: 'Tự tay bắn hổ', desc: 'Hào quang từ 20% lên 30% sát thương và từ 10% lên 18% tốc đánh, chưa kể phần thêm theo cấp. Chữa yếu đi 25%.', atk: 0.75, set: { aura: { atk: 0.3, speed: 0.18, guard: 0.1, perLevel: 0.05, range: 2.3 } } },
    { name: 'Ngồi vững Giang Đông', desc: 'Chữa mạnh hơn 30%, che chở 18% thay vì 10%, chưa kể phần thêm theo cấp.', atk: 1.3, set: { aura: { atk: 0.2, speed: 0.1, guard: 0.18, perLevel: 0.05, range: 2.3 } } },
  ],
  lucton: [
    { name: 'Bảy trăm dặm lửa', desc: 'Đánh đau hơn 15%, tuyệt kỹ hồi sau 18 giây thay vì 26.', atk: 1.15, skill: { cooldown: 18 } },
    { name: 'Chờ gió mới đốt', desc: 'Vụ nổ rộng gấp rưỡi.', set: { blast: 1.5 } },
  ],
  tuthinh: [
    { name: 'Thành cỏ như thành thật', desc: 'Tuyệt kỹ hồi sau 16 giây thay vì 24.', skill: { cooldown: 16 } },
    { name: 'Nỏ nặng bên sông', desc: 'Đánh đau hơn 25%, khả năng đẩy lùi từ 30% lên 50%.', atk: 1.25, set: { onHit: { push: 0.5, chance: 0.5 } } },
  ],
  dinhphung: [
    { name: 'Đoản đao giữa tuyết', desc: 'Mỗi nhát trúng hai tên.', set: { attack: 'cleave', targets: 2 } },
    { name: 'Tóc bạc đao bén', desc: 'Đánh đau hơn 15%, cơ hội chí mạng từ 25% lên 45%.', atk: 1.15, set: { crit: 0.45 } },
  ],
  lukhang: [
    { name: 'Vây thành bốn mặt', desc: 'Tuyệt kỹ hồi sau 17 giây thay vì 24.', skill: { cooldown: 17 } },
    { name: 'Phá đập Giang Lăng', desc: 'Dòng nước cuốn rộng hơn một nửa và đau hơn 15%.', atk: 1.15, set: { blast: 1.35 } },
  ],
};
