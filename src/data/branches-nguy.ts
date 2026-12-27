import type { Branch } from './branches';

export const NGUY_BRANCHES: Record<string, [Branch, Branch]> = {
  hahaudon: [
    { name: 'Độc nhãn trấn ải', desc: 'Chặn bốn tên thay vì ba, thêm 35% máu.', hp: 1.35, set: { block: 4 } },
    { name: 'Máu chảy càng hăng', desc: 'Càng mất máu đánh càng đau, tối đa thêm 160% thay vì 90%. Hồi máu bằng 10% sát thương gây ra.', set: { rage: 1.6, lifesteal: 0.1 } },
  ],
  dienvi: [
    { name: 'Song kích tám mươi cân', desc: 'Đánh đau hơn 30%.', atk: 1.3 },
    { name: 'Chết không rời cửa trại', desc: 'Chặn bốn tên thay vì hai, thêm 40% máu.', hp: 1.4, set: { block: 4 } },
  ],
  hahauuyen: [
    { name: 'Mưa tên đường dài', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 25%.', set: { attack: 'multi', hit: 0.75 } },
    { name: 'Hành quân thần tốc', desc: 'Bắn nhanh hơn 40%.', set: { interval: 0.5 } },
  ],
  taothao: [
    { name: 'Chỉ dùng người tài', desc: 'Hào quang từ 20% lên 30% sát thương và từ 15% lên 22% tốc đánh, chưa kể phần thêm theo cấp. Chữa yếu đi 25%.', atk: 0.75, set: { aura: { atk: 0.3, speed: 0.22, perLevel: 0.05, range: 2.2 } } },
    { name: 'Gian hùng thời loạn', desc: 'Chữa mạnh hơn 20%, tuyệt kỹ hồi sau 22 giây thay vì 30.', atk: 1.2, skill: { cooldown: 22 } },
  ],
  tuanuc: [
    { name: 'Tài giúp nên nghiệp vương', desc: 'Mỗi đòn trúng bốn tên thay vì hai, mỗi tên chịu ít hơn 20%.', set: { targets: 4, hit: 0.8 } },
    { name: 'Giữ nhà cho chúa công', desc: 'Đánh đau hơn 10%, tuyệt kỹ hồi sau 18 giây thay vì 25.', atk: 1.1, skill: { cooldown: 18 } },
  ],
  nhactien: [
    { name: 'Người trèo thành đầu tiên', desc: 'Mỗi nhát trúng hai tên, tuyệt kỹ hồi sau 16 giây thay vì 20.', set: { attack: 'cleave', targets: 2 }, skill: { cooldown: 16 } },
    { name: 'Nhỏ người gan lớn', desc: 'Đánh đau hơn 15%, cơ hội chí mạng từ 15% lên 35%.', atk: 1.15, set: { crit: 0.35 } },
  ],
  tuhoang: [
    { name: 'Phá vòng Phàn Thành', desc: 'Tuyệt kỹ mạnh thêm 25% và hồi sau 13 giây thay vì 18.', skill: { power: 1.25, cooldown: 13, desc: 'Phá vây trong 2,2 ô: 350% sát thương xuyên giáp, địch chịu thêm 25% sát thương trong 5 giây.' } },
    { name: 'Rìu bổ khiên tan', desc: 'Bổ Thuẫn binh đau gấp 2,2 lần thay vì 1,5, gặp chủ tướng đau thêm 30%.', set: { bonusVs: { type: 'thuan', mul: 2.2 }, vsBoss: 0.3 } },
  ],
  huachu: [
    { name: 'Cởi giáp vung đao', desc: 'Mỗi nhát trúng bốn tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 4, hit: 0.8 } },
    { name: 'Hổ si', desc: 'Đánh đau hơn 20%, cơ hội làm choáng từ 25% lên 40%.', atk: 1.2, set: { onHit: { stun: 0.8, chance: 0.4 } } },
  ],
  quachgia: [
    { name: 'Tính trước mười bước', desc: 'Tuyệt kỹ hồi sau 17 giây thay vì 24.', skill: { cooldown: 17 } },
    { name: 'Băng phong Liêu Đông', desc: 'Phép nổ rộng hơn một nửa và đau hơn 25%.', atk: 1.25, set: { blast: 1.35 } },
  ],
  vucam: [
    { name: 'Hàng ngũ không rối', desc: 'Đồng đội trong 2 ô chịu ít hơn 10% sát thương, mỗi cấp thêm 2%.', set: { aura: { guard: 0.1, perLevel: 0.02, range: 2 } } },
    { name: 'Nghiêm như sương tuyết', desc: 'Đánh đau hơn 80%.', atk: 1.8 },
  ],
  truonglieu: [
    { name: 'Tám trăm quân cảm tử', desc: 'Tuyệt kỹ mạnh thêm 50% và hồi sau 14 giây thay vì 19.', skill: { power: 1.5, cooldown: 14, desc: 'Gây 360% sát thương trong 2,6 ô và làm địch hoảng loạn chạy ngược 2,5 giây.' } },
    { name: 'Trẻ Giang Đông nín khóc', desc: 'Đòn thường đau hơn 35%.', set: { hit: 1.35 } },
  ],
  truongcap: [
    { name: 'Thương dài quét ngang', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 25%.', set: { attack: 'cleave', targets: 3, hit: 0.75 } },
    { name: 'Lão tướng Nhai Đình', desc: 'Đánh đau hơn 10%, 30% cơ hội chí mạng gấp đôi.', atk: 1.1, set: { crit: 0.3 } },
  ],
  chanco: [
    { name: 'Lạc Thần lướt sóng', desc: 'Vùng múa làm chậm 32% thay vì 22%, chưa kể phần thêm theo cấp.', set: { aura: { slow: 0.32, perLevel: 0.04 } } },
    { name: 'Tay áo gió sương', desc: 'Tuyệt kỹ hồi sau 15 giây thay vì 22.', skill: { cooldown: 15 } },
  ],
  giahu: [
    { name: 'Độc sĩ', desc: 'Vũng độc rộng gấp rưỡi, đau hơn 20%.', atk: 1.2, set: { blast: 1.2 } },
    { name: 'Tính không sót nước nào', desc: 'Tuyệt kỹ hồi sau 20 giây thay vì 26.', skill: { cooldown: 20 } },
  ],
  taonhan: [
    { name: 'Thiên nhân tướng quân', desc: 'Che chở 20% thay vì 12%, chưa kể phần thêm theo cấp, và rộng tới 2,6 ô.', set: { aura: { guard: 0.2, perLevel: 0.02, range: 2.6 } } },
    { name: 'Tử thủ Giang Lăng', desc: 'Chặn năm tên thay vì ba, thêm 30% máu.', hp: 1.3, set: { block: 5 } },
  ],
  taophi: [
    { name: 'Phi ngựa bắn hai tay', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 45%.', set: { attack: 'multi', hit: 0.55 } },
    { name: 'Bảy bước giục thơ', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 17.', skill: { cooldown: 12 } },
  ],
  tumay: [
    { name: 'Sấm rền gò Ngũ Trượng', desc: 'Sét lan qua năm tên thay vì ba.', set: { targets: 5 } },
    { name: 'Nhẫn mười năm, đánh một trận', desc: 'Tuyệt kỹ mạnh thêm 25%, gặp chủ tướng đau thêm 20%.', set: { vsBoss: 0.2 }, skill: { power: 1.25, desc: 'Giáng sét 400% sát thương xuống năm kẻ khỏe nhất bản đồ, làm choáng 2 giây.' } },
  ],
  bangduc: [
    { name: 'Khiêng quan ra trận', desc: 'Hết máu vẫn đánh tiếp 10 giây thay vì 6, hồi máu bằng 12% sát thương gây ra.', set: { lastStand: 10, lifesteal: 0.12 } },
    { name: 'Bạch Mã tướng quân', desc: 'Đánh đau hơn 30%.', atk: 1.3 },
  ],
  dangngai: [
    { name: 'Quấn chăn lăn núi', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 20.', skill: { cooldown: 12 } },
    { name: 'Đi đâu cũng đo đất', desc: 'Bắn xa thêm 0,7 ô, đòn thường đau hơn 25%.', set: { range: 4, hit: 1.25 } },
  ],
  chunghoi: [
    { name: 'Thư giả chữ thật', desc: 'Mỗi đòn trúng ba tên thay vì hai.', set: { targets: 3 } },
    { name: 'Tự ví với Trương Lương', desc: 'Đánh đau hơn 15%, tuyệt kỹ hồi sau 16 giây thay vì 22.', atk: 1.15, skill: { cooldown: 16 } },
  ],
};
