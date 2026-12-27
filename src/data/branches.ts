/**
 * Rẽ nhánh: khi lên cấp FORK_LEVEL, tướng chọn một trong hai hướng và giữ hướng đó tới hết trận.
 * Hiện mới có tướng của phe Thục, và chỉ dùng trong chiến dịch của phe đó.
 */
import type { UnitDef } from './types';

export const FORK_LEVEL = 3;

export interface Branch {
  name: string;
  /** Khác gì so với trước, viết cho người chơi đọc lúc chọn. */
  desc: string;
  /** Sát thương hoặc sức chữa, và máu, nhân lên bấy nhiêu lần. */
  atk?: number;
  hp?: number;
  /** Những chỉ số thay hẳn. */
  set?: Partial<Omit<UnitDef, 'id' | 'atk' | 'hp' | 'skill' | 'role'>>;
  /** Tuyệt kỹ đổi thì phải viết lại mô tả. */
  skill?: { desc: string; power?: number; cooldown?: number };
}

export const BRANCHES: Record<string, [Branch, Branch]> = {
  quanvu: [
    {
      name: 'Uy chấn Hoa Hạ', desc: 'Đao quét rộng hơn một phần ba, tuyệt kỹ mạnh thêm 20%.',
      set: { range: 1.75 },
      skill: { power: 1.2, desc: 'Quét một vòng rộng, gây 420% sát thương lên mọi kẻ địch trong 2,2 ô.' },
    },
    {
      name: 'Chém tướng giữa trận', desc: 'Dồn vào một tên: mỗi nhát đau gấp 2,2 lần, gặp chủ tướng đau thêm 50%. Không còn chém lan, tuyệt kỹ giữ nguyên.',
      set: { attack: 'slash', hit: 2.2, vsBoss: 0.5 },
    },
  ],
  truongphi: [
    { name: 'Một mình giữ cầu', desc: 'Chặn năm tên thay vì ba, thêm 30% máu.', hp: 1.3, set: { block: 5 } },
    { name: 'Rượu vào máu nóng', desc: 'Đánh đau hơn 80%, hồi máu bằng 15% sát thương gây ra.', atk: 1.8, set: { lifesteal: 0.15 } },
  ],
  luubi: [
    { name: 'Lấy nhân làm gốc', desc: 'Chữa mạnh hơn 40%, tầm chữa xa thêm nửa ô.', atk: 1.4, set: { range: 3.5 } },
    { name: 'Hán Trung Vương', desc: 'Hào quang từ 20% lên 30% sát thương và từ 10% lên 18% tốc đánh, chưa kể phần thêm theo cấp. Chữa yếu đi 25%.', atk: 0.75, set: { aura: { atk: 0.3, speed: 0.18, perLevel: 0.05, range: 2.2 } } },
  ],
  hoada: [
    { name: 'Mổ xương trị độc', desc: 'Chữa mạnh hơn 50%.', atk: 1.5 },
    { name: 'Ngũ cầm hí', desc: 'Dạy quân luyện sức: tướng đứng gần chịu ít hơn 10% sát thương, mỗi cấp thêm 2%.', set: { aura: { guard: 0.1, perLevel: 0.02 } } },
  ],
  mitruc: [
    { name: 'Buôn ngựa Từ Châu', desc: 'Cứ 10 giây kiếm 6 quân lương, mỗi cấp thêm 1.', set: { income: { gold: 6, every: 10, perLevel: 1 } } },
    { name: 'Gia binh hai nghìn', desc: 'Mỗi lượt bắn ba mục tiêu, mỗi mũi tên yếu đi 15%.', set: { attack: 'multi', hit: 0.85 } },
  ],
  trieuvan: [
    { name: 'Thường thắng tướng quân', desc: 'Đánh đau hơn 25%, 15% cơ hội chí mạng gấp đôi.', atk: 1.25, set: { crit: 0.15 } },
    { name: 'Xông pha giữa vòng vây', desc: 'Mỗi nhát trúng ba tên, mỗi tên chịu ít hơn 20%.', set: { attack: 'cleave', targets: 3, hit: 0.8, range: 1.4 } },
  ],
  giacatluong: [
    { name: 'Lên đàn gọi sấm', desc: 'Sét lan qua năm tên thay vì ba.', set: { targets: 5 } },
    {
      name: 'Tám cửa vây khốn', desc: 'Làm chậm 40% thay vì 25%, tuyệt kỹ hồi sau 20 giây thay vì 26.',
      set: { onHit: { slow: 0.4 } },
      skill: { cooldown: 20, desc: 'Mọi kẻ địch trên bản đồ chịu 180% sát thương và chậm 60% trong 5 giây.' },
    },
  ],
  nguyetanh: [
    { name: 'Hỏa khí cỡ lớn', desc: 'Vụ nổ rộng gấp rưỡi, đau hơn 15%.', atk: 1.15, set: { blast: 1.5 } },
    { name: 'Máy ném liên hoàn', desc: 'Ném nhanh hơn 70%.', set: { interval: 1.06 } },
  ],
  hoangtrung: [
    { name: 'Chém tướng Định Quân', desc: 'Đòn đánh và tuyệt kỹ lên chủ tướng đau thêm 50%.', set: { vsBoss: 0.5 } },
    { name: 'Càng già càng dẻo', desc: 'Mỗi lượt bắn ba kẻ khỏe nhất trong tầm, mỗi mũi tên yếu đi 45%. Tuyệt kỹ giữ nguyên.', set: { attack: 'multi', hit: 0.55 } },
  ],
  tonthuonghuong: [
    { name: 'Tên bay như châu chấu', desc: 'Mỗi lượt bắn năm mục tiêu thay vì ba.', set: { targets: 5 } },
    { name: 'Cung cứng nhà họ Tôn', desc: 'Tên xuyên giáp, đau hơn 20%, bắn xa thêm 0,4 ô.', atk: 1.2, set: { pierce: true, range: 3.5 } },
  ],
  masieu: [
    { name: 'Gấm giáp phá trận', desc: 'Mỗi nhát thương trúng ba tên, mỗi tên chịu ít hơn 10%.', set: { attack: 'cleave', targets: 3, hit: 0.9 } },
    { name: 'Không kém Lã Bố', desc: 'Đánh đau hơn 20%, gặp chủ tướng đau thêm 30%.', atk: 1.2, set: { vsBoss: 0.3 } },
  ],
  bangthong: [
    { name: 'Nối thuyền thành bãi', desc: 'Mỗi đòn trúng bốn tên thay vì hai, mỗi tên chịu ít hơn 20%.', set: { targets: 4, hit: 0.8 } },
    {
      name: 'Kế nọ gối kế kia', desc: 'Đánh đau hơn 15%, tuyệt kỹ hồi sau 15 giây thay vì 20.', atk: 1.15,
      skill: { cooldown: 15, desc: 'Xích sáu tên ở chỗ đông nhất trong 8 giây, gây 160% sát thương. Đánh một tên thì những tên cùng xích chịu 20%.' },
    },
  ],
  nguydien: [
    { name: 'Ai dám giết ta', desc: 'Chém gục kẻ còn dưới 35% máu thay vì 20%, đánh đau hơn 10%.', atk: 1.1, set: { execute: 0.35 } },
    { name: 'Trấn thủ Hán Trung', desc: 'Chặn bốn tên thay vì hai, thêm 40% máu.', hp: 1.4, set: { block: 4 } },
  ],
  khuongduy: [
    {
      name: 'Chín lần bắc phạt', desc: 'Tuyệt kỹ hồi sau 12 giây thay vì 17, nên mạnh lên nhanh hơn.',
      skill: { cooldown: 12, desc: 'Gây 260% sát thương xuyên giáp trong 2,4 ô, rồi tăng 6% sát thương cho đến hết trận, cộng dồn tối đa chín lần.' },
    },
    { name: 'Cố thủ Kiếm Các', desc: 'Chặn bốn tên thay vì hai, thêm 40% máu.', hp: 1.4, set: { block: 4 } },
  ],
  quanbinh: [
    { name: 'Theo cha ra trận', desc: 'Đánh đau hơn 30%, cơ hội làm choáng từ 20% lên 35%.', atk: 1.3, set: { onHit: { stun: 0.6, chance: 0.35 } } },
    { name: 'Che chắn cho cha', desc: 'Chịu thay 30% sát thương cho đồng đội trong 1,8 ô, thêm 50% máu.', hp: 1.5, set: { cover: { range: 1.8, part: 0.3 } } },
  ],
  quanhung: [
    { name: 'Báo thù cho cha', desc: 'Càng mất máu đánh càng đau, tối đa thêm 120% thay vì 60%. Hồi máu bằng 10% sát thương gây ra.', set: { rage: 1.2, lifesteal: 0.1 } },
    { name: 'Thanh Long về tay', desc: 'Đao chém lan bốn tên, mỗi tên chịu ít hơn 25%.', set: { attack: 'cleave', targets: 4, hit: 0.75 } },
  ],
  truongbao: [
    { name: 'Giọng cha còn vang', desc: 'Mỗi đòn làm địch chậm 40% thay vì 20%, chặn thêm một tên.', set: { onHit: { slow: 0.4 }, block: 4 } },
    { name: 'Bát xà mâu', desc: 'Mâu xuyên giáp và đau hơn 60%.', atk: 1.6, set: { pierce: true } },
  ],
  tuthu: [
    { name: 'Phá Bát Môn', desc: 'Phép nổ rộng hơn một nửa và đau hơn 10%.', atk: 1.1, set: { blast: 1.35 } },
    { name: 'Tiến cử Ngọa Long', desc: 'Tuyệt kỹ của tướng đứng gần hồi nhanh hơn 25% thay vì 12%, chưa kể phần thêm theo cấp.', set: { aura: { haste: 0.25, perLevel: 0.03 } } },
  ],
  phapchinh: [
    { name: 'Mưu chủ Hán Trung', desc: 'Tướng đứng gần còn tăng 12% sát thương, mỗi cấp thêm 3%.', set: { aura: { speed: 0.15, atk: 0.12, perLevel: 0.03 } } },
    {
      name: 'Lấy khỏe chờ mệt', desc: 'Hào quang rộng thêm 0,8 ô, tuyệt kỹ hồi sau 18 giây thay vì 24.', set: { range: 3 },
      skill: { cooldown: 18, desc: 'Đồng đội trong 3 ô tăng 40% sát thương trong 6 giây và tuyệt kỹ hồi thêm 4 giây.' },
    },
  ],
};

/** Tướng sau khi đã chọn hướng. */
export function branched(def: UnitDef, pick: 0 | 1): UnitDef {
  const b = BRANCHES[def.id][pick];
  return {
    ...def, ...b.set, atk: def.atk * (b.atk ?? 1), hp: def.hp * (b.hp ?? 1),
    ...(def.skill && b.skill && { skill: { ...def.skill, desc: b.skill.desc, cooldown: b.skill.cooldown ?? def.skill.cooldown, power: b.skill.power } }),
  };
}
