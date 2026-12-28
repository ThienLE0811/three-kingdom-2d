/** Thành tựu: chỉ để khoe, không cộng sức mạnh. Tệp này không đụng tới bản lưu hay giao diện. */
import type { DailyRecord } from './day';
import { FACTIONS, FACTION_BY_ID, HOUSES, bondsOf, rosterOf, type Faction, type FactionId } from './factions';
import { CROSS_BONDS, LEAGUE_LENGTH } from './league';
import { SCENARIOS, scenarioMark } from './scenarios';
import { generalsIn } from './squad';
import type { Role } from './types';
import { WEEK_LENGTH, weekScore, type WeekRecord } from './week';
import { BONDS, UNITS, UNIT_BY_ID } from './units';

/** Mọi thứ đã đạt, giá trị luôn là 1: mã thành tựu, `tuong:<tướng đã dùng>`, `lk:<liên kết đã kích hoạt>`, `vc:<kịch bản viễn chinh đã đi trọn>`. */
export type Marks = Record<string, number>;

/** Phần tiến độ mà thành tựu cần xem. */
export interface FeatState {
  stars: Record<string, number>;
  best: Record<string, number>;
  hard?: Record<string, number>;
  daily?: DailyRecord;
  /** Mức viễn chinh cao nhất đã đi trọn. */
  trek?: number;
  /** Số ải Tụ nghĩa đã qua. */
  league?: number;
  /** Thành tích Tụ nghĩa của tuần chơi gần nhất. */
  weekly?: WeekRecord;
  marks?: Marks;
}

/** Tóm tắt một trận vừa kết thúc. */
export interface Fight {
  chapter: string;
  mode: 'story' | 'hard' | 'endless' | 'daily' | 'trek' | 'league';
  won: boolean;
  /** Số đợt dọn sạch, chỉ dùng cho vô tận và thử thách ngày. */
  cleared: number;
  /** Mọi tướng và lính đã đặt xuống, kể cả người đã cho lui quân. */
  used: string[];
  /** Mã các liên kết đã kích hoạt trong trận. */
  bonds: string[];
  /** Những tướng từng hết máu phải rút lui. */
  fallen: string[];
  /** Thành chưa mất độ bền nào. */
  intact: boolean;
}

export interface Tally { have: number; need: number; /** Tên những thứ còn thiếu, nếu nên kể ra. */ missing?: string[] }

export interface Feat {
  id: string;
  name: string;
  desc: string;
  /** Xếp vào mục của phe này. Bỏ trống thì nằm ở mục chung. */
  faction?: FactionId;
  group: 'phe' | 'binhphap' | 'votan' | 'vienchinh' | 'tunghia';
  /** Đạt được nhờ một trận. */
  fight?: (f: Fight) => boolean;
  /** Đạt được khi đếm đủ. */
  tally?: (s: FeatState) => Tally;
}

/** Trụ vô tận từ chừng này đợt thì tướng và liên kết đã dùng cũng được tính như thắng một trận. */
export const LONG_STAND = 10;
/** Các thành tựu binh pháp tính từ trận này trở đi, vì mấy trận đầu vốn đã ít tướng. */
const FROM = 6;

const generals = (f: Fight) => generalsIn(f.used);
const has = (f: Fight, ...ids: string[]) => ids.every((id) => f.used.includes(id));
const roleOf = (f: Fight, ...roles: Role[]) => generals(f).filter((id) => roles.includes(UNIT_BY_ID[id].role));
const onMap = (f: Fight, chapter: string) => f.won && f.chapter === chapter && (f.mode === 'story' || f.mode === 'hard');
const LATE = new Set(FACTIONS.flatMap((f) => f.chapters.slice(FROM - 1).map((c) => c.id)));
const late = (f: Fight) => f.won && LATE.has(f.chapter) && (f.mode === 'story' || f.mode === 'hard');
const top = (best: Record<string, number>, f?: Faction) => Math.max(0, ...(f ? f.chapters.map((c) => best[c.id] ?? 0) : Object.values(best)));
/** Đếm có trần, để thanh tiến độ không vượt mức. */
const reach = (have: number, need: number): Tally => ({ have: Math.min(have, need), need });

const NAMES: Record<FactionId, [win: string, bonds: string, roster: string]> = {
  nguy: ['Thiên hạ về Ngụy', 'Nhân tài dưới trướng', 'Duy tài thị cử'],
  thuc: ['Cờ Hán lại bay', 'Nghĩa nặng tình sâu', 'Không bỏ sót người hiền'],
  ngo: ['Vững bền Giang Đông', 'Sông dài sóng cả', 'Giang Đông lắm tuấn kiệt'],
  quan: ['Một thời Phi tướng', 'Quần hùng tụ nghĩa', 'Hào kiệt bốn phương'],
  hau: ['Hậu sinh khả úy', 'Gương vỡ lại lành', 'Tốt, tốt, tốt'],
};

const collect = (keys: { key: string; name: string }[]) => ({ marks = {} }: FeatState): Tally => {
  const missing = keys.filter((k) => !marks[k.key]).map((k) => k.name);
  return { have: keys.length - missing.length, need: keys.length, missing };
};

function ofFaction(f: Faction): Feat[] {
  const [win, bonds, roster] = NAMES[f.id];
  const n = f.chapters.length;
  const special = bondsOf(f).filter((b) => b.special), all = generalsIn(rosterOf(f));
  const base = { faction: f.id, group: 'phe' } as const;
  return [
    { ...base, id: `thang-${f.id}`, name: win, desc: `Thắng cả ${n} trận của phe ${f.name}.`, tally: (s) => reach(f.chapters.filter((c) => s.stars[c.id]).length, n) },
    { ...base, id: `sao-${f.id}`, name: `Ba sao trọn phe ${f.name}`, desc: `Được ba sao ở mọi trận của phe ${f.name}.`, tally: (s) => reach(f.chapters.filter((c) => s.stars[c.id] === 3).length, n) },
    { ...base, id: `kho-${f.id}`, name: `Bách chiến phe ${f.name}`, desc: `Thắng bản Khó của mọi trận phe ${f.name}.`, tally: (s) => reach(f.chapters.filter((c) => s.hard?.[c.id]).length, n) },
    { ...base, id: `lk-${f.id}`, name: bonds, desc: `Thắng trận với từng liên kết đặc biệt của phe ${f.name}.`, tally: collect(special.map((b) => ({ key: `lk:${b.id}`, name: b.name }))) },
    { ...base, id: `tuong-${f.id}`, name: roster, desc: `Dùng mỗi tướng của phe ${f.name} trong ít nhất một trận thắng.`, tally: collect(all.map((id) => ({ key: `tuong:${id}`, name: UNIT_BY_ID[id].name }))) },
  ];
}

/** Thắng một trận nổi tiếng theo cách riêng. Đứng cuối mục của phe. */
const TALES: Feat[] = [
  { id: 'quando5', faction: 'nguy', group: 'phe', name: 'Lấy ít thắng nhiều', desc: 'Thắng Trận Quan Độ mà chỉ dùng tối đa 5 tướng.', fight: (f) => onMap(f, 'quando') && generals(f).length <= 5 },
  { id: 'hopphi5', faction: 'nguy', group: 'phe', name: 'Trẻ con Giang Đông nín khóc', desc: 'Thắng Uy chấn Hợp Phì với Trương Liêu, Nhạc Tiến và tối đa 3 tướng khác.', fight: (f) => onMap(f, 'hopphi') && has(f, 'truonglieu', 'nhactien') && generals(f).length <= 5 },
  { id: 'tamanh', faction: 'thuc', group: 'phe', name: 'Ba anh em một lòng', desc: 'Thắng bản Khó của Hổ Lao Quan chỉ với Lưu Bị, Quan Vũ, Trương Phi và lính.', fight: (f) => onMap(f, 'holao') && f.mode === 'hard' && has(f, 'luubi', 'quanvu', 'truongphi') && generals(f).length === 3 },
  { id: 'motngua', faction: 'thuc', group: 'phe', name: 'Bảy vào bảy ra', desc: 'Thắng Trường Bản Pha với Triệu Vân là tướng cận chiến duy nhất, và không để Triệu Vân phải rút lui.', fight: (f) => onMap(f, 'truongban') && roleOf(f, 'melee').join() === 'trieuvan' && !f.fallen.includes('trieuvan') },
  { id: 'giodong', faction: 'thuc', group: 'phe', name: 'Gió đông tự đến', desc: 'Thắng Đại chiến Xích Bích mà không dùng Gia Cát Lượng.', fight: (f) => onMap(f, 'xichbich') && !has(f, 'giacatluong') },
  { id: 'khonhuc', faction: 'ngo', group: 'phe', name: 'Khổ nhục kế', desc: 'Thắng Lửa cháy Xích Bích với Chu Du, Hoàng Cái và tối đa 3 tướng khác.', fight: (f) => onMap(f, 'olam') && has(f, 'chudu', 'hoangcai') && generals(f).length <= 5 },
  { id: 'thusinh', faction: 'ngo', group: 'phe', name: 'Thư sinh đốt trại', desc: 'Thắng Hỏa thiêu liên doanh với Lục Tốn là mưu sĩ duy nhất.', fight: (f) => onMap(f, 'dilang') && roleOf(f, 'mage').join() === 'lucton' },
  { id: 'docchien', faction: 'quan', group: 'phe', name: 'Một ngựa chặn ba anh', desc: 'Thắng Tam anh chiến Lã Bố với Lã Bố là tướng cận chiến duy nhất.', fight: (f) => onMap(f, 'holaoquan') && roleOf(f, 'melee').join() === 'lubu' },
  { id: 'vangphi', faction: 'quan', group: 'phe', name: 'Hạ Phì vắng Phi tướng', desc: 'Thắng Nước dâng Hạ Phì mà không dùng Lã Bố.', fight: (f) => onMap(f, 'bachmonlau') && !has(f, 'lubu') },
  { id: 'khongguong', faction: 'hau', group: 'phe', name: 'Học trò tự soi', desc: 'Thắng Mưa dầm Thọ Xuân mà không dùng Thủy Kính.', fight: (f) => onMap(f, 'thoxuanhau') && !has(f, 'thuykinh') },
];

const ARTS: Feat[] = [
  { id: 'bontuong', group: 'binhphap', name: 'Quý hồ tinh', desc: `Thắng một trận, từ trận ${FROM} trở đi, với tối đa 4 tướng.`, fight: (f) => late(f) && generals(f).length <= 4 },
  { id: 'khonglinh', group: 'binhphap', name: 'Tướng không quân', desc: `Thắng một trận, từ trận ${FROM} trở đi, mà không đặt lính nào.`, fight: (f) => late(f) && generals(f).length === f.used.length },
  { id: 'vobien', group: 'binhphap', name: 'Không cần quân sư', desc: `Thắng một trận, từ trận ${FROM} trở đi, không dùng mưu sĩ hay tướng hỗ trợ.`, fight: (f) => late(f) && !roleOf(f, 'mage', 'support').length },
  { id: 'khonglui', group: 'binhphap', name: 'Một bước không lùi', desc: 'Thắng một trận bản Khó mà không tướng nào phải rút lui.', fight: (f) => f.won && f.mode === 'hard' && !f.fallen.length },
  { id: 'nguyenven', group: 'binhphap', name: 'Thành không vết xước', desc: 'Thắng một trận bản Khó mà thành còn nguyên độ bền.', fight: (f) => f.won && f.mode === 'hard' && f.intact },
];

const STANDS: Feat[] = [
  { id: 'votan20', group: 'votan', name: 'Thành cao hào sâu', desc: 'Dọn sạch 20 đợt vô tận trên một bản đồ.', tally: (s) => reach(top(s.best), 20) },
  { id: 'votan30', group: 'votan', name: 'Kiên thành bất bại', desc: 'Dọn sạch 30 đợt vô tận trên một bản đồ.', tally: (s) => reach(top(s.best), 30) },
  { id: 'bonphuong', group: 'votan', name: 'Bốn phương đều giữ', desc: 'Dọn sạch 15 đợt vô tận với cả bốn phe Ngụy, Thục, Ngô, Quần Hùng.', tally: (s) => {
    const missing = HOUSES.filter((f) => top(s.best, f) < 15).map((f) => f.name);
    return { have: HOUSES.length - missing.length, need: HOUSES.length, missing };
  } },
  { id: 'ngay10', group: 'votan', name: 'Khách quen trà quán', desc: 'Dọn sạch 10 đợt trong một thử thách ngày.', fight: (f) => f.mode === 'daily' && f.cleared >= 10 },
  { id: 'ngay20', group: 'votan', name: 'Trà ngon rượu nồng', desc: 'Dọn sạch 20 đợt trong một thử thách ngày.', fight: (f) => f.mode === 'daily' && f.cleared >= 20 },
  { id: 'chuoi3', group: 'votan', name: 'Ba ngày không nghỉ', desc: 'Có điểm thử thách ba ngày liền.', tally: (s) => reach(s.daily?.streak ?? 0, 3) },
  { id: 'chuoi7', group: 'votan', name: 'Bảy ngày không xuống ngựa', desc: 'Có điểm thử thách bảy ngày liền.', tally: (s) => reach(s.daily?.streak ?? 0, 7) },
];

const trekTo = (level: number) => (s: FeatState) => reach(s.trek ?? 0, level);
const toldTales = ({ marks = {} }: FeatState, need: number): Tally => {
  const missing = SCENARIOS.filter((s) => !marks[scenarioMark(s.id)]);
  return { ...reach(SCENARIOS.length - missing.length, need), missing: missing.map((s) => s.name) };
};
const TREKS: Feat[] = [
  { id: 'kichban3', group: 'vienchinh', name: 'Ba chuyến ba câu chuyện', desc: 'Đi trọn ba kịch bản viễn chinh khác nhau.', tally: (s) => ({ ...toldTales(s, 3), missing: undefined }) },
  { id: 'kichban10', group: 'vienchinh', name: 'Người kể chuyện Tam Quốc', desc: `Đi trọn cả ${SCENARIOS.length} kịch bản viễn chinh.`, tally: (s) => toldTales(s, SCENARIOS.length) },
  { id: 'vienchinh1', group: 'vienchinh', name: 'Mười trận một thành', desc: 'Đi trọn một chuyến viễn chinh.', tally: trekTo(1) },
  { id: 'vienchinh4', group: 'vienchinh', name: 'Vó ngựa bốn phương', desc: 'Đi trọn viễn chinh mức 4.', tally: trekTo(4) },
  { id: 'vienchinh7', group: 'vienchinh', name: 'Danh chấn Hoa Hạ', desc: 'Đi trọn viễn chinh mức 7.', tally: trekTo(7) },
  { id: 'vienchinh10', group: 'vienchinh', name: 'Thiên hạ vô song', desc: 'Đi trọn viễn chinh mức 10.', tally: trekTo(10) },
];

const past = (no: number) => (s: FeatState) => reach(s.league ?? 0, no);
const LEAGUE: Feat[] = [
  { id: 'tunghia5', group: 'tunghia', name: 'Dựng cờ chiêu hiền', desc: 'Qua ải 5 của Tụ nghĩa.', tally: past(5) },
  { id: 'tunghia15', group: 'tunghia', name: 'Nửa đường thiên hạ', desc: 'Qua ải 15 của Tụ nghĩa.', tally: past(15) },
  { id: 'tunghia30', group: 'tunghia', name: 'Bốn bể một lá cờ', desc: `Qua cả ${LEAGUE_LENGTH} ải của Tụ nghĩa.`, tally: past(LEAGUE_LENGTH) },
  { id: 'tuan5', group: 'tunghia', name: 'Trọn một tuần trăng', desc: `Qua cả ${WEEK_LENGTH} ải của một tuần Tụ nghĩa.`, tally: (s) => reach(weekScore(s.weekly)?.no ?? 0, WEEK_LENGTH) },
  { id: 'lk-cheo', group: 'tunghia', name: 'Thù cũ thành bạn', desc: 'Thắng ải với từng liên kết khác phe của Tụ nghĩa.', tally: collect(CROSS_BONDS.map((b) => ({ key: `lk:${b.id}`, name: b.name }))) },
];

export const FEATS: Feat[] = [...FACTIONS.flatMap((f) => [...ofFaction(f), ...TALES.filter((t) => t.faction === f.id)]), ...ARTS, ...STANDS, ...TREKS, ...LEAGUE];

const KEYS: ReadonlySet<string> = new Set([...FEATS.map((f) => f.id), ...generalsIn(UNITS.map((u) => u.id)).map((id) => `tuong:${id}`), ...[...BONDS, ...CROSS_BONDS].map((b) => `lk:${b.id}`), ...SCENARIOS.map((s) => scenarioMark(s.id))]);

/** Dữ liệu tải về có thể sai hoặc do bản khác ghi, nên chỉ nhận những mã có thật. */
export function readMarks(raw: unknown): Marks {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([k, v]) => KEYS.has(k) && v === 1));
}

/** Những dấu mới mà trận này mang lại, chưa kể thành tựu loại đếm. */
export function marksFrom(f: Fight): string[] {
  const counts = f.won || (f.cleared >= LONG_STAND && (f.mode === 'endless' || f.mode === 'daily'));
  return [
    ...FEATS.filter((x) => x.fight?.(f)).map((x) => x.id),
    ...(counts ? [...generals(f).map((id) => `tuong:${id}`), ...f.bonds.map((id) => `lk:${id}`)] : []),
  ].filter((k) => KEYS.has(k));
}

/** Thành tựu loại đếm đã đủ mà chưa ghi. */
export const dueFeats = (s: FeatState): string[] =>
  FEATS.filter((x) => !s.marks?.[x.id] && x.tally && x.tally(s).have >= x.tally(s).need).map((x) => x.id);

/** Các mục để vẽ: phe đang chơi trước, rồi mục chung, rồi các phe khác. */
export function featSections(current: FactionId): { title: string; feats: Feat[] }[] {
  const ofPhe = (id: FactionId) => ({ title: FACTION_BY_ID[id].house ?? `Phe ${FACTION_BY_ID[id].name}`, feats: FEATS.filter((x) => x.faction === id) });
  return [
    ofPhe(current),
    { title: 'Binh pháp', feats: ARTS },
    { title: 'Tụ nghĩa', feats: LEAGUE },
    { title: 'Viễn chinh', feats: TREKS },
    { title: 'Vô tận và thử thách ngày', feats: STANDS },
    ...FACTIONS.filter((f) => f.id !== current).map((f) => ofPhe(f.id)),
  ].map((s) => ({ ...s, title: s.title[0].toUpperCase() + s.title.slice(1) }));
}
