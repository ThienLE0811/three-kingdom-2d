import type { Branch } from './branches';

export const HAU_BRANCHES: Record<string, [Branch, Branch]> = {
  // Hướng nào cũng phải giữ Thủy Kính đứng đầu game về sát thương lên quân thường. Lên chủ tướng thì
  // chỉ hướng sau đứng đầu, xem tests/hauthe.test.ts.
  thuykinh: [
    { name: 'Mặt nước trăm gương', desc: 'Mỗi đòn hắt sáng năm tên thay vì ba, đánh đau hơn 10%, chữa bằng 45% sát thương thay vì 35%.', atk: 1.1, set: { targets: 5, mend: 0.45 } },
    { name: 'Soi thấu lòng người', desc: 'Đánh đau hơn 25%, gặp chủ tướng đau thêm 30%.', atk: 1.25, set: { vsBoss: 0.3 } },
  ],
  nganbinh: [
    { name: 'Đao nhà họ Quan', desc: 'Đánh đau hơn 25%.', atk: 1.25 },
    { name: 'Trấn giữ Nam Trung', desc: 'Chặn bốn tên thay vì hai, thêm 40% máu.', hp: 1.4, set: { block: 4 } },
  ],
  hahauba: [
    { name: 'Tên bắn ba phương', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 35%.', set: { attack: 'multi', hit: 0.65 } },
    { name: 'Lưu lạc càng dày dạn', desc: 'Mỗi đợt quân qua đi mạnh thêm 7% thay vì 3%, tối đa mười đợt.', set: { growth: 0.07 } },
  ],
  vanuong: [
    { name: 'Roi sắt quét vòng', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 25%.', set: { attack: 'cleave', targets: 3, hit: 0.75 } },
    { name: 'Triệu Vân tái thế', desc: 'Đánh đau hơn 20%, 15% cơ hội chí mạng gấp đôi.', atk: 1.2, set: { crit: 0.15 } },
  ],
  luuthien: [
    { name: 'Mở kho đãi khách', desc: 'Mỗi lần góp 11 quân lương thay vì 7, chưa kể phần thêm theo cấp.', set: { income: { gold: 11, every: 10, perLevel: 2 } } },
    { name: 'Việc nước nhờ tướng phụ', desc: 'Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 25% thay vì 15%, chưa kể phần thêm theo cấp.', set: { aura: { haste: 0.25, perLevel: 0.03 } } },
  ],
  giacatchiem: [
    { name: 'Nỏ liền mười mũi', desc: 'Mỗi lượt bắn năm mục tiêu thay vì ba.', set: { targets: 5 } },
    { name: 'Giữ trọn Miên Trúc', desc: 'Đánh đau hơn 30%.', atk: 1.3 },
  ],
  tanhienanh: [
    { name: 'Đoán đâu trúng đấy', desc: 'Mỗi đòn trúng ba tên, mỗi tên chịu ít hơn 25%.', set: { targets: 3, hit: 0.75 } },
    { name: 'Khuyên người giữ mình', desc: 'Che chở 18% thay vì 10%, chưa kể phần thêm theo cấp.', set: { aura: { guard: 0.18, perLevel: 0.02 } } },
  ],
  dodu: [
    { name: 'Kho binh khí họ Đỗ', desc: 'Tướng trong 2,6 ô tăng 25% sát thương thay vì 15%, chưa kể phần thêm theo cấp.', set: { aura: { atk: 0.25, perLevel: 0.03, range: 2.6 } } },
    { name: 'Dao kề đốt tre', desc: 'Đánh đau hơn 25%, tuyệt kỹ hồi sau 14 giây thay vì 20.', atk: 1.25, skill: { cooldown: 14 } },
  ],
  malong: [
    { name: 'Xe chắn bắn ba phía', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 40%.', set: { attack: 'multi', hit: 0.6 } },
    { name: 'Ba nghìn rưỡi là đủ', desc: 'Đánh đau hơn 10%, 25% cơ hội chí mạng gấp đôi.', atk: 1.1, set: { crit: 0.25 } },
  ],
  thoduchon: [
    { name: 'Bảy trăm nhà theo ngựa', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 3, hit: 0.8 } },
    { name: 'Đi không ngoảnh lại', desc: 'Đánh đau hơn 15%, cơ hội chí mạng từ 20% lên 40%.', atk: 1.15, set: { crit: 0.4 } },
  ],
  tuanquan: [
    { name: 'Vài chục người vượt thành', desc: 'Mỗi nhát trúng hai tên, tuyệt kỹ hồi sau 15 giây thay vì 19.', set: { attack: 'cleave', targets: 2 }, skill: { cooldown: 15 } },
    { name: 'Thư viết thay cha', desc: 'Tướng trong 2,4 ô đánh nhanh hơn 20% thay vì 10%, chưa kể phần thêm theo cấp.', set: { aura: { speed: 0.2, perLevel: 0.02, range: 2.4 } } },
  ],
  lucco: [
    { name: 'Lời văn như biển', desc: 'Phép lan qua năm tên thay vì ba, đánh đau hơn 10%.', atk: 1.1, set: { targets: 5 } },
    { name: 'Luận chuyện mất nước', desc: 'Đánh đau hơn 15%, gặp chủ tướng đau thêm 30%.', atk: 1.15, set: { vsBoss: 0.3 } },
  ],
  luuuyen: [
    { name: 'Tay vượn giương cung', desc: 'Mỗi nhát trúng năm tên thay vì ba.', set: { targets: 5 } },
    { name: 'Nửa tháng năm vạn quân', desc: 'Mỗi đợt quân trải qua tăng 9% sát thương thay vì 4%, vẫn tối đa mười đợt.', set: { growth: 0.09 } },
  ],
};
