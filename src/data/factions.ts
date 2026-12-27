import { HAU_CHAPTERS } from './chapters-hau';
import { HAU_CHAPTERS_2 } from './chapters-hau-2';
import { NGO_CHAPTERS } from './chapters-ngo';
import { NGUY_CHAPTERS } from './chapters-nguy';
import { QUAN_CHAPTERS } from './chapters-quan';
import { THUC_CHAPTERS } from './chapters-thuc';
import type { Chapter, Look, UnitDef } from './types';
import { BONDS, UNITS, UNIT_BY_ID, type Bond } from './units';

export type FactionId = 'nguy' | 'thuc' | 'ngo' | 'quan' | 'hau';

export interface Faction {
  id: FactionId;
  name: string;
  /** Cách gọi cả phe trong câu, bỏ trống thì là "nhà" cộng với tên. */
  house?: string;
  /** Chiến dịch riêng: bản đồ và tướng của phe này không xuất hiện ở viễn chinh hay thử thách ngày. */
  apart?: boolean;
  lord: string;
  /** Hai người đứng hai bên chúa công trên lá cờ chọn phe. */
  escorts: [string, string];
  style: string;
  color: string;
  /** Màu tối cùng tông, làm nền. */
  dark: string;
  starters: string[];
  /** Thứ tự ưu tiên khi xếp đội hình giúp người chơi. Gồm đủ mọi tướng của phe. */
  line: string[];
  chapters: Chapter[];
  /** Tên các hồi. Mỗi hồi gồm ACT_SIZE trận liên tiếp trong `chapters`. */
  acts: string[];
  /** Chủ tướng địch ở chế độ vô tận, xếp thành sáu bậc từ dễ đến khó. Mỗi lần gặp chọn ngẫu nhiên một người trong bậc. */
  endlessBosses: string[][];
}

/** Số trận trong một hồi, cũng là số cờ hiện cùng lúc trên bản đồ chiến dịch. */
export const ACT_SIZE = 5;

export const FACTIONS: Faction[] = [
  {
    id: 'nguy', name: 'Ngụy', lord: 'taothao', escorts: ['hahaudon', 'huachu'], color: '#2f5f9e', dark: '#17305a',
    style: 'Tuyến đầu lì đòn. Tuyến sau làm chậm, đóng băng và khiến địch chịu thêm sát thương.',
    starters: ['daobinh', 'cungthu', 'hahaudon', 'dienvi', 'hahauuyen', 'taothao'],
    line: ['hahauuyen', 'dienvi', 'giahu', 'taothao', 'quachgia', 'truonglieu', 'huachu', 'tumay', 'hahaudon', 'tuanuc', 'truongcap', 'taophi', 'tuhoang', 'taonhan', 'chanco', 'nhactien', 'vucam', 'bangduc', 'dangngai', 'chunghoi'],
    chapters: NGUY_CHAPTERS,
    acts: ['Phụng thiên tử', 'Bình định phương bắc', 'Giữ ba mặt trận', 'Cơ nghiệp Đại Ngụy', 'Thiên hạ một nhà'],
    endlessBosses: [
      ['caothuan', 'trancung', 'duongphung'],
      ['nhanluong', 'vansu'],
      ['truongtu', 'vienthuong', 'dapdon'],
      ['camninh', 'chudu', 'lumong'],
      ['lubu', 'masieu', 'nguydien', 'giacatdan'],
      ['tonhao', 'giacatchiem', 'giacatluong', 'khuongduy', 'ngongan', 'tonquyen', 'vienthieu'],
    ],
  },
  {
    id: 'thuc', name: 'Thục', lord: 'luubi', escorts: ['quanvu', 'truongphi'], color: '#2f7d57', dark: '#143f30',
    style: 'Ngũ Hổ tướng dồn sát thương cực mạnh, đứng gần Lưu Bị lại càng mạnh. Dễ làm quen nhất.',
    starters: ['daobinh', 'cungthu', 'quanvu', 'truongphi', 'luubi'],
    line: ['quanvu', 'truongphi', 'luubi', 'giacatluong', 'nguyetanh', 'trieuvan', 'hoangtrung', 'tonthuonghuong', 'masieu', 'quanbinh', 'tuthu', 'mitruc', 'hoada', 'bangthong', 'phapchinh', 'nguydien', 'truongbao', 'quanhung', 'khuongduy'],
    chapters: THUC_CHAPTERS,
    acts: ['Kết nghĩa vườn đào', 'Ba lần đến lều cỏ', 'Dựng nghiệp Tây Thục', 'Nối chí Khổng Minh', 'Dựng lại cờ Hán'],
    endlessBosses: [
      ['truonggiac', 'quanhoi', 'hinhdaovinh'],
      ['hoahung', 'saiduong', 'truongnham'],
      ['huachu', 'truongcap', 'hahaudon'],
      ['hahauuyen', 'bangduc', 'tuhoang'],
      ['lubu', 'lucton', 'manhhoach', 'holiet', 'giasung'],
      ['tumachieu', 'lukhang', 'chunghoi', 'tumay', 'taothao'],
    ],
  },
  {
    id: 'ngo', name: 'Ngô', lord: 'tonquyen', escorts: ['chudu', 'tonthuonghuong'], color: '#b5301f', dark: '#5a1a14',
    style: 'Đốt cháy cả đoàn quân, kiếm thêm quân lương, và có những tướng càng đánh lâu càng mạnh.',
    starters: ['daobinh', 'cungthu', 'tonkien', 'hoangcai', 'handuong', 'tonsach'],
    line: ['handuong', 'tonkien', 'hoangcai', 'tonsach', 'chudu', 'tonquyen', 'thaisutu', 'camninh', 'tonthuonghuong', 'lucton', 'lumong', 'lotuc', 'trinhpho', 'hoada', 'tieukieu', 'daikieu', 'chuthai', 'tuthinh', 'dinhphung', 'lukhang'],
    chapters: NGO_CHAPTERS,
    acts: ['Tiểu Bá Vương', 'Lửa trên Trường Giang', 'Đòi lại Kinh Châu', 'Ngôi báu Giang Đông', 'Sáu đường quân Tấn'],
    endlessBosses: [
      ['hoahung', 'truonganh', 'vuonglang'],
      ['thaisutu', 'nghiembachho', 'tolang'],
      ['thaimao', 'hoangto', 'luuhuan'],
      ['quanhung', 'truongbao', 'truonglieu'],
      ['quanvu', 'taophi', 'taothao', 'duongban', 'dodu'],
      ['vuongtuan', 'vuonghon', 'vuongnhung', 'luubi', 'hotuan', 'duongtrieu'],
    ],
  },
  {
    id: 'quan', name: 'Quần Hùng', house: 'phe Quần Hùng', lord: 'lubu', escorts: ['dongtrac', 'dieuthuyen'], color: '#6b2f63', dark: '#331733',
    style: 'Đổng Trác, Lã Bố, họ Viên, Mã Siêu, Mạnh Hoạch. Cận chiến rất hung, tuyến sau mỏng.',
    starters: ['daobinh', 'cungthu', 'lubu', 'hoahung', 'dongtrac', 'tuvinh'],
    line: ['lubu', 'masieu', 'dongtrac', 'dieuthuyen', 'trancung', 'lynho', 'tangba', 'chucdung', 'truonglieu', 'caothuan', 'mocloc', 'tuvinh', 'vienthieu', 'manhhoach', 'hoahung', 'vansu', 'bangduc', 'nhanluong', 'congtontoan', 'lulinh'],
    chapters: QUAN_CHAPTERS,
    acts: ['Loạn ở Lạc Dương', 'Phi tướng không nhà', 'Bốn châu họ Viên', 'Vó ngựa Tây Lương', 'Bảy lần chưa phục'],
    endlessBosses: [
      ['dinhnguyen', 'duongphung', 'truonganh'],
      ['tonkien', 'quachdi', 'truongyen'],
      ['lythoi', 'vienthuat', 'truongphi'],
      ['dienvi', 'hahaudon', 'hahauuyen'],
      ['quanvu', 'taothao', 'vienthieu', 'bangduc'],
      ['luubi', 'tonquyen', 'tumay', 'giacatluong'],
    ],
  },
  {
    id: 'hau', name: 'Hậu Thế', house: 'phe Hậu Thế', apart: true, lord: 'thuykinh', escorts: ['khuongduy', 'vanuong'], color: '#94621f', dark: '#452b10',
    style: 'Chỉ có lớp tướng trẻ sau thời Khổng Minh. Thủy Kính vừa chữa, vừa làm chậm, vừa đánh đau nhất game.',
    starters: ['daobinh', 'cungthu', 'thuykinh', 'khuongduy', 'truongbao', 'quanhung'],
    line: ['truongbao', 'khuongduy', 'thuykinh', 'quanhung', 'vanuong', 'nganbinh', 'giacatchiem', 'luuthien', 'malong', 'luuuyen', 'lucco', 'hahauba', 'thoduchon', 'dodu', 'lukhang', 'tuanquan', 'chunghoi', 'dangngai', 'tanhienanh', 'dinhphung'],
    chapters: [...HAU_CHAPTERS, ...HAU_CHAPTERS_2],
    acts: ['Lứa sau ra trận', 'Gương vỡ lại lành', 'Người cầm gương', 'Tám vua một bàn cờ'],
    endlessBosses: [
      ['quachhoai', 'tranthai', 'vuongkinh'],
      ['dangtrung', 'vequan', 'hophan'],
      ['vuongky', 'vuongco', 'tumaviem'],
      ['tumasu', 'holiet', 'giasung'],
      ['duongho', 'dodu', 'vuonghon'],
      ['tumay', 'tumachieu', 'tanvude', 'vuongtuan'],
    ],
  },
];

/** Bốn phe của chiến dịch chính, dùng cho viễn chinh và thử thách ngày. */
export const HOUSES: Faction[] = FACTIONS.filter((f) => !f.apart);

export const FACTION_BY_ID = Object.fromEntries(FACTIONS.map((f) => [f.id, f])) as Record<FactionId, Faction>;

export const houseOf = (f: Faction): string => f.house ?? `nhà ${f.name}`;

export function factionOf(chapter: Chapter): Faction {
  return FACTIONS.find((f) => f.chapters.includes(chapter))!;
}

export function rosterOf(f: Faction): string[] {
  return [...f.starters, ...f.chapters.flatMap((c) => c.unlocks)];
}

const inHouses = new Set(HOUSES.flatMap(rosterOf));
/** Tướng, lính và liên kết của bốn phe chính, để tướng của chiến dịch riêng không lọt sang viễn chinh và thử thách ngày. */
export const HOUSE_UNITS: UnitDef[] = UNITS.filter((u) => inHouses.has(u.id));
export const HOUSE_BONDS: Bond[] = BONDS.filter((b) => b.members.every((m) => inHouses.has(m)));

/** Liên kết của phe, loại đặc biệt xếp trước. */
export function bondsOf(f: Faction): Bond[] {
  const all = rosterOf(f);
  return BONDS.filter((b) => b.members.every((m) => all.includes(m))).sort((a, b) => Number(!!b.special) - Number(!!a.special));
}

/** Lính thường mặc màu của phe; danh tướng giữ nguyên trang phục. */
export function lookIn(f: Faction, unitId: string): Look {
  const def = UNIT_BY_ID[unitId];
  return def.soldier ? (uniforms[f.id + unitId] ??= { ...def.look, robe: f.color }) : def.look;
}
const uniforms: Record<string, Look> = {};
