/**
 * Viễn chinh: đánh liền mười trận trên bản đồ của cả bốn phe. Bắt đầu với ba tướng, thắng mỗi trận thì chọn một phần thưởng,
 * còn độ bền của thành giữ nguyên từ trận này sang trận sau.
 * Mọi thứ bốc ra từ hạt giống của chuyến, nên đóng trang rồi mở lại vẫn gặp đúng những lựa chọn cũ.
 */
import { ENEMY_BY_ID } from '../data/enemies';
import { FACTIONS, FACTION_BY_ID, rosterOf, type FactionId } from '../data/factions';
import { SQUAD_SIZE } from '../data/squad';
import { RELICS, RELIC_BY_ID, TREK_FLEE, TREK_GOLD, TREK_LENGTH, TREK_LEVELS, TREK_POWER, TREK_REPAIR, TREK_RULES, TREK_START } from '../data/trek';
import type { Chapter, Role } from '../data/types';
import { BONDS, UNITS, UNIT_BY_ID, type Bond } from '../data/units';
import { NO_PERKS, type Perks } from '../data/upgrades';
import { Battle, MAX_CITY, makeRng } from './battle';

export interface Trek {
  seed: number;
  /** Mức khó, từ 1. */
  level: number;
  /** Phe đang chơi lúc lên đường: quyết định màu cờ và loại lính đi theo. */
  faction: FactionId;
  /** Các trận đã qua, trận cuối là trận đang chờ đánh. Trống khi chưa chọn ba tướng đầu tiên. */
  route: string[];
  city: number;
  heroes: string[];
  /** Những người ra trận, khi có nhiều tướng hơn số được mang. */
  squad: string[];
  relics: string[];
  /** Đã thắng trận cuối của `route` mà chưa chọn thưởng. */
  reward?: boolean;
  /** Trận đang đánh dở. */
  fighting?: boolean;
}

export type Offer = { kind: 'hero' | 'relic'; id: string } | { kind: 'repair'; amount: number };

const CHAPTERS = FACTIONS.flatMap((f) => f.chapters);
const CHAPTER_BY_ID: Record<string, Chapter> = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
const HEROES = UNITS.filter((u) => !u.soldier).map((u) => u.id);
/** Mỗi trận của chuyến bốc trong bấy nhiêu trận liền nhau của từng phe. */
const BAND = 3;
/** Ba tướng đầu phải gọi được với số quân lương ít ỏi của những trận đầu. */
const START_COST = 200;
const START_SEATS: Role[] = ['melee', 'ranged', 'melee', 'support', 'ranged', 'melee', 'support', 'melee'];

const rngFor = (t: Trek, salt: number) => makeRng(t.seed * 31 + t.route.length * 1009 + salt * 7919);
const pick = <T>(list: T[], rng: () => number): T => list[Math.floor(rng() * list.length)];
const bossesOf = (c: Chapter) => c.waves.flat().map((g) => g.type).filter((id) => ENEMY_BY_ID[id].boss);

export const isNew = (t: Trek): boolean => !t.route.length;
/** Số trận đã thắng. */
export const winsOf = (t: Trek): number => Math.max(0, t.route.length - (t.reward ? 0 : 1));
export const chapterOf = (t: Trek): Chapter => CHAPTER_BY_ID[t.route[t.route.length - 1]];

const rulesOf = (level: number) => TREK_RULES.slice(0, level);
const sum = (level: number, key: 'foe' | 'repair' | 'worn') => rulesOf(level).reduce((n, r) => n + (r[key] ?? 0), 0);

/** Những điều khác với mức 1, phần địch mạnh thêm được cộng dồn thành một câu. */
export function rulesText(level: number): string[] {
  const foe = sum(level, 'foe');
  return [
    ...(foe ? [`Địch mạnh hơn ${Math.round(foe * 100)}%.`] : []),
    ...rulesOf(level).filter((r) => !r.foe && r.desc).map((r) => r.desc),
    ...(sum(level, 'worn') ? [`Lúc lên đường, thành chỉ còn ${MAX_CITY - sum(level, 'worn')} độ bền.`] : []),
  ];
}

export function trekPerks(t: Trek): Perks {
  const perks = { ...NO_PERKS, gold: TREK_GOLD };
  for (const { perks: more } of [...rulesOf(t.level), ...t.relics.map((id) => RELIC_BY_ID[id])]) {
    for (const [k, v] of Object.entries(more ?? {}) as [keyof Perks, number][]) perks[k] += v;
  }
  return perks;
}
export const maxCityOf = (t: Trek): number => MAX_CITY + trekPerks(t).city;
export const foePower = (t: Trek): number => TREK_POWER[t.route.length - 1] * (1 + sum(t.level, 'foe'));

export function newTrek(seed: number, level: number, faction: FactionId): Trek {
  return { seed, level, faction, route: [], city: MAX_CITY - sum(level, 'worn'), heroes: [], squad: [], relics: [] };
}

/** Đổi mức trước khi lên đường, nhóm tướng để chọn vẫn như cũ. */
export const withLevel = (t: Trek, level: number): Trek => ({ ...newTrek(t.seed, level, t.faction), squad: t.squad });

/** Nhóm tướng để chọn lúc lên đường. Ba người đầu là gợi ý: đủ người cho một liên kết đặc biệt, và có người chặn đường. */
export function recruits(t: Trek): string[] {
  const rng = rngFor({ ...t, route: [] }, 1);
  const free = HEROES.map((id) => ({ id, k: rng() })).sort((a, b) => a.k - b.k).map((o) => o.id).filter((id) => UNIT_BY_ID[id].cost <= START_COST);
  const melee = (id: string) => UNIT_BY_ID[id].role === 'melee';
  // Có người cận chiến trong liên kết thì xếp một người lên đầu, để không ra ba người đều đứng sau.
  const ready = (b: Bond) => {
    const all = free.filter((id) => b.members.includes(id)), front = all.find(melee);
    return [...(front ? [front] : []), ...all.filter((id) => id !== front)].slice(0, b.need);
  };
  const out = ready(pick(BONDS.filter((b) => b.special && b.need <= TREK_START && ready(b).length >= b.need), rng));
  const seats = [...START_SEATS];
  for (const id of out) { const at = seats.indexOf(UNIT_BY_ID[id].role); if (at >= 0) seats.splice(at, 1); }
  while (out.length < START_SEATS.length) { const role = seats.shift()!; out.push(free.find((id) => UNIT_BY_ID[id].role === role && !out.includes(id))!); }
  return out;
}

/** Đi tới trận kế: càng về sau càng bốc trong những trận cuối của các phe, và không gặp người đang ở trong đội mình. */
function advance(t: Trek): Trek {
  const stage = t.route.length, rng = rngFor(t, 2);
  const places = t.route.map((id) => CHAPTER_BY_ID[id].place);
  for (let width = BAND; ; width++) {
    const last = Math.round((stage / (TREK_LENGTH - 1)) * (25 - BAND)) + BAND;
    const pool = FACTIONS.flatMap((f) => f.chapters.slice(Math.max(0, last - width), last))
      .filter((c) => !places.includes(c.place) && !bossesOf(c).some((id) => t.heroes.includes(id)));
    if (pool.length) return { ...t, route: [...t.route, pick(pool, rng).id], reward: undefined, fighting: undefined };
  }
}

export function depart(t: Trek, ids: string[]): Trek {
  const heroes = recruits(t).filter((id) => ids.includes(id)).slice(0, TREK_START);
  return advance({ ...t, heroes, squad: heroes });
}

/** Tướng có thể tạo liên kết với người đang có thì dễ gặp hơn, liên kết đặc biệt càng dễ. */
function appeal(id: string, owned: string[]): number {
  const ties = BONDS.filter((b) => b.members.includes(id) && b.members.some((m) => owned.includes(m)));
  return ties.some((b) => b.special) ? 5 : ties.length ? 3 : 1;
}

/** Ba phần thưởng: một tướng, một bảo vật, và sửa thành. Thành còn tốt thì thay bằng một tướng nữa. */
export function offersOf(t: Trek): Offer[] {
  const rng = rngFor(t, 3), offers: Offer[] = [];
  // Chỉ còn trận cuối thì món sửa thành sau mỗi trận không còn ích gì.
  const lastNext = t.route.length >= TREK_LENGTH - 1;
  const hero = (not?: string) => {
    const pool = HEROES.filter((id) => !t.heroes.includes(id) && id !== not && (!not || UNIT_BY_ID[id].role !== UNIT_BY_ID[not].role));
    let at = rng() * pool.reduce((n, id) => n + appeal(id, t.heroes), 0);
    return pool.find((id) => (at -= appeal(id, t.heroes)) < 0) ?? pool[0];
  };
  const first = hero();
  offers.push({ kind: 'hero', id: first });
  offers.push({ kind: 'relic', id: pick(RELICS.filter((r) => !t.relics.includes(r.id) && !(r.mend && lastNext)), rng).id });
  const amount = Math.min(TREK_REPAIR - sum(t.level, 'repair'), maxCityOf(t) - t.city);
  offers.push(amount >= 3 ? { kind: 'repair', amount } : { kind: 'hero', id: hero(first) });
  return offers;
}

/** Nhận thưởng rồi đi tới trận kế. */
export function accept(t: Trek, o: Offer): Trek {
  const next = { ...t };
  if (o.kind === 'repair') next.city = Math.min(maxCityOf(t), t.city + o.amount);
  else if (o.kind === 'hero') {
    next.heroes = [...t.heroes, o.id];
    if (t.squad.length < SQUAD_SIZE) next.squad = [...t.squad, o.id];
  } else {
    next.relics = [...t.relics, o.id];
    next.city += RELIC_BY_ID[o.id].perks?.city ?? 0;
  }
  return advance(next);
}

/** Thắng trận với thành còn `city` độ bền. Trận cuối thì hết chuyến, không còn thưởng để chọn. */
export function win(t: Trek, city: number): { trek: Trek; done: boolean } {
  const done = t.route.length >= TREK_LENGTH;
  const mend = done ? 0 : t.relics.reduce((n, id) => n + (RELIC_BY_ID[id].mend ?? 0), 0);
  return { trek: { ...t, city: Math.min(maxCityOf(t), city + mend), reward: true, fighting: undefined }, done };
}

/** Bỏ dở một trận: giữ phần thành đã mất, mất thêm một ít, rồi phải đánh lại từ đầu trận. */
export const flee = (t: Trek): Trek => ({ ...t, city: Math.max(1, t.city - TREK_FLEE), fighting: undefined });

export function trekBattle(t: Trek, rng: () => number = Math.random): Battle {
  const c = chapterOf(t), k = foePower(t);
  const b = new Battle({ ...c, hpMul: c.hpMul * k, atkMul: c.atkMul * k }, rng, false, trekPerks(t));
  b.cityHp = Math.min(t.city, b.maxCity);
  return b;
}

export const soldiersOf = (t: Trek): string[] => rosterOf(FACTION_BY_ID[t.faction]).filter((id) => UNIT_BY_ID[id].soldier);

/** Liên kết mà những tướng đang có, hoặc đang được chọn, có thể tạo ra. */
export const bondsAmong = (ids: string[]): Bond[] => BONDS.filter((b) => b.members.filter((m) => ids.includes(m)).length >= b.need);

/** Chuyến đi đọc từ bản lưu. Sai chỗ nào thì coi như chưa có chuyến nào. */
export function readTrek(raw: unknown): Trek | undefined {
  const t = raw as Trek | undefined;
  const all = (list: unknown, known: (id: string) => boolean) => Array.isArray(list) && list.every((id) => typeof id === 'string' && known(id));
  const hero = (id: string) => HEROES.includes(id);
  const ok = !!t && typeof t === 'object' && Number.isSafeInteger(t.seed) && Number.isInteger(t.level) && t.level >= 1 && t.level <= TREK_LEVELS
    && Object.hasOwn(FACTION_BY_ID, t.faction ?? '') && Number.isInteger(t.city) && t.city > 0
    && all(t.route, (id) => Object.hasOwn(CHAPTER_BY_ID, id)) && t.route.length <= TREK_LENGTH
    && all(t.heroes, hero) && all(t.squad, hero) && all(t.relics, (id) => Object.hasOwn(RELIC_BY_ID, id))
    && (!t.route.length || t.heroes.length > 0);
  return ok ? t : undefined;
}
