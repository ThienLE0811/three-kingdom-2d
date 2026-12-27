/**
 * Viễn chinh: đánh liền mười trận theo một kịch bản. Bắt đầu với ba tướng, thắng mỗi trận thì chọn phần thưởng, rồi gặp một
 * chuyện dọc đường hoặc một ngã rẽ. Độ bền của thành giữ nguyên từ trận này sang trận sau.
 * Mọi thứ bốc ra từ hạt giống của chuyến, nên đóng trang rồi mở lại vẫn gặp đúng những lựa chọn cũ.
 */
import { ENEMY_BY_ID } from '../data/enemies';
import { EVENTS, EVENT_BY_ID, PERILS, type Boost, type Gain, type TrekEvent } from '../data/events';
import { FACTION_BY_ID, HOUSES, HOUSE_BONDS, HOUSE_UNITS, rosterOf, type FactionId } from '../data/factions';
import { SCENARIO_BY_ID, type Scenario } from '../data/scenarios';
import { SQUAD_SIZE } from '../data/squad';
import { RELICS, RELIC_BY_ID, TREK_FLEE, TREK_GOLD, TREK_LENGTH, TREK_LEVELS, TREK_POWER, TREK_REPAIR, TREK_RULES, TREK_START } from '../data/trek';
import type { Chapter, Role } from '../data/types';
import { UNIT_BY_ID, type Bond } from '../data/units';
import { NO_PERKS, type Perks } from '../data/upgrades';
import { Battle, MAX_CITY, makeRng } from './battle';

export interface Trek {
  seed: number;
  /** Mức khó, từ 1. */
  level: number;
  /** Phe đang chơi lúc lên đường: quyết định màu cờ và loại lính đi theo. */
  faction: FactionId;
  /** Mã kịch bản. */
  scenario: string;
  /** Các trận đã qua, trận cuối là trận đang chờ đánh. Trống khi chưa chọn ba tướng đầu tiên. */
  route: string[];
  city: number;
  heroes: string[];
  /** Những người ra trận, khi có nhiều tướng hơn số được mang. */
  squad: string[];
  relics: string[];
  /** Đã thắng trận cuối của `route`, còn được chọn bấy nhiêu phần thưởng. */
  reward?: number;
  /** Chọn thưởng xong, đang gặp chuyện này dọc đường. */
  event?: string;
  /** Chọn thưởng xong, đang đứng ở ngã rẽ. */
  roads?: Road[];
  /** Thay đổi chỉ có trong trận đang chờ đánh. */
  boost?: Boost;
  /** Những chuyện đã gặp trong chuyến. */
  seen: string[];
  /** Trận đang đánh dở. */
  fighting?: boolean;
}

/** Một lối đi ở ngã rẽ. Lối hiểm thì có `boost`. */
export interface Road { chapter: string; name: string; boost?: Boost }

export type Offer = { kind: 'hero' | 'relic'; id: string } | { kind: 'repair'; amount: number };

const CHAPTERS = HOUSES.flatMap((f) => f.chapters);
const CHAPTER_BY_ID: Record<string, Chapter> = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
const HEROES = HOUSE_UNITS.filter((u) => !u.soldier).map((u) => u.id);
const BONDS_OF: Record<string, Bond[]> = Object.fromEntries(HEROES.map((id) => [id, HOUSE_BONDS.filter((b) => b.members.includes(id))]));
/** Mỗi trận của chuyến bốc trong bấy nhiêu trận liền nhau của từng phe. */
const BAND = 3;
/** Ba tướng đầu phải gọi được với số quân lương ít ỏi của những trận đầu. */
const START_COST = 200;
const START_SEATS: Role[] = ['melee', 'ranged', 'melee', 'support', 'ranged', 'melee', 'support', 'melee'];

const rngFor = (t: Trek, salt: number) => makeRng(t.seed * 31 + t.route.length * 1009 + salt * 7919);
const pick = <T>(list: T[], rng: () => number): T => list[Math.floor(rng() * list.length)];
const bossesOf = (c: Chapter) => c.waves.flat().map((g) => g.type).filter((id) => ENEMY_BY_ID[id].boss);

export const scenarioOf = (t: Trek): Scenario => SCENARIO_BY_ID[t.scenario];
export const sizeOf = (t: Trek): number => scenarioOf(t).size ?? SQUAD_SIZE;
/** Đang ở giữa hai trận: chọn thưởng, gặp chuyện, hoặc đứng ở ngã rẽ. */
const resting = (t: Trek): boolean => !!(t.reward || t.event || t.roads);

export const isNew = (t: Trek): boolean => !t.route.length;
/** Số trận đã thắng. */
export const winsOf = (t: Trek): number => Math.max(0, t.route.length - (resting(t) ? 0 : 1));
export const chapterById = (id: string): Chapter => CHAPTER_BY_ID[id];
export const chapterOf = (t: Trek): Chapter => CHAPTER_BY_ID[t.route[t.route.length - 1]];

const rulesOf = (level: number) => TREK_RULES.slice(0, level);
const sum = (level: number, key: 'foe' | 'repair' | 'worn') => rulesOf(level).reduce((n, r) => n + (r[key] ?? 0), 0);

/** Những điều khác với mức 1, phần địch mạnh thêm được cộng dồn thành một câu. */
export function rulesText(level: number): string[] {
  const foe = sum(level, 'foe');
  return [
    ...(foe ? [`Địch mạnh hơn ${Math.round(foe * 100)}%.`] : []),
    ...rulesOf(level).filter((r) => !r.foe && r.desc).map((r) => r.desc),
    ...(sum(level, 'worn') ? [`Lúc lên đường, thành đã mất sẵn ${sum(level, 'worn')} độ bền.`] : []),
  ];
}

export function trekPerks(t: Trek): Perks {
  const perks = { ...NO_PERKS, gold: TREK_GOLD };
  for (const { perks: more } of [...rulesOf(t.level), scenarioOf(t), ...t.relics.map((id) => RELIC_BY_ID[id]), t.boost ?? {}]) {
    for (const [k, v] of Object.entries(more ?? {}) as [keyof Perks, number][]) perks[k] += v;
  }
  return perks;
}
export const maxCityOf = (t: Trek): number => MAX_CITY + trekPerks(t).city;
export const foePower = (t: Trek): number => TREK_POWER[t.route.length - 1] * (1 + sum(t.level, 'foe') + (scenarioOf(t).foe ?? 0) + (t.boost?.foe ?? 0)) * scenarioOf(t).tune;

export function newTrek(seed: number, level: number, faction: FactionId, scenario = 'bonphuong'): Trek {
  const t: Trek = { seed, level, faction, scenario, route: [], city: 0, heroes: [], squad: [], relics: [...SCENARIO_BY_ID[scenario].relics ?? []], seen: [] };
  return { ...t, city: maxCityOf(t) - sum(level, 'worn') - (scenarioOf(t).worn ?? 0) };
}

/** Đổi mức trước khi lên đường, nhóm tướng để chọn vẫn như cũ. */
export const withLevel = (t: Trek, level: number): Trek => ({ ...newTrek(t.seed, level, t.faction, t.scenario), squad: t.squad });

/**
 * Nhóm tướng để chọn lúc lên đường. Ba người đầu là gợi ý: đủ người cho một liên kết đặc biệt, và có người chặn đường.
 * Kịch bản có người dẫn đầu thì họ đứng đầu nhóm, và người hợp với họ được mời trước.
 */
export function recruits(t: Trek): string[] {
  const rng = rngFor({ ...t, route: [] }, 1);
  const { lead } = scenarioOf(t);
  if (lead.length >= TREK_START) return lead;
  const free = HEROES.map((id) => ({ id, k: rng() })).sort((a, b) => a.k - b.k).map((o) => o.id).filter((id) => UNIT_BY_ID[id].cost <= START_COST && !lead.includes(id));
  const melee = (id: string) => UNIT_BY_ID[id].role === 'melee';
  // Có người cận chiến trong liên kết thì xếp một người lên đầu, để không ra ba người đều đứng sau.
  const ready = (b: Bond) => {
    const all = free.filter((id) => b.members.includes(id)), front = all.find(melee);
    return [...(front ? [front] : []), ...all.filter((id) => id !== front)].slice(0, b.need);
  };
  const liked = free.filter((id) => appeal(id, lead) > 1), blocker = lead.some(melee) ? undefined : liked.find(melee) ?? free.find(melee);
  const friends = [...new Set([...(blocker ? [blocker] : []), ...liked])].slice(0, 2);
  const out = lead.length ? [...lead, ...friends] : ready(pick(HOUSE_BONDS.filter((b) => b.special && b.need <= TREK_START && ready(b).length >= b.need), rng));
  const seats = [...START_SEATS];
  for (const id of out) { const at = seats.indexOf(UNIT_BY_ID[id].role); if (at >= 0) seats.splice(at, 1); }
  while (out.length < START_SEATS.length) { const role = seats.shift()!; out.push(free.find((id) => UNIT_BY_ID[id].role === role && !out.includes(id))!); }
  return out;
}

/** Bốc một bản đồ cho trận kế: càng về sau càng bốc trong những trận cuối của các phe, và không gặp người đang ở trong đội mình. */
function nextMap(t: Trek, rng: () => number, not: string[] = []): string {
  const stage = t.route.length, { maps } = scenarioOf(t);
  const places = [...t.route, ...not].map((id) => CHAPTER_BY_ID[id].place);
  const last = Math.round((stage / (TREK_LENGTH - 1)) * (25 - BAND)) + BAND;
  for (let width = BAND; ; width++) {
    const pool = HOUSES.filter((f) => !maps || maps.includes(f.id) || width > BAND * 2).flatMap((f) => f.chapters.slice(Math.max(0, last - width), last))
      .filter((c) => !places.includes(c.place) && !bossesOf(c).some((id) => t.heroes.includes(id)));
    if (pool.length) return pick(pool, rng).id;
  }
}

/** Đi tới trận kế, mang theo những thay đổi chỉ có trong trận ấy. */
function advance(t: Trek, boost?: Boost, map = nextMap(t, rngFor(t, 2))): Trek {
  return { ...t, route: [...t.route, map], reward: undefined, event: undefined, roads: undefined, fighting: undefined, boost };
}

export function depart(t: Trek, ids: string[]): Trek {
  const { lead } = scenarioOf(t);
  const heroes = recruits(t).filter((id) => lead.includes(id) || ids.includes(id)).slice(0, TREK_START);
  return advance({ ...t, heroes, squad: heroes });
}

/** Tướng có thể tạo liên kết với người đang có thì dễ gặp hơn, liên kết đặc biệt càng dễ. */
function appeal(id: string, owned: string[]): number {
  const ties = BONDS_OF[id].filter((b) => b.members.some((m) => owned.includes(m)));
  return ties.some((b) => b.special) ? 5 : ties.length ? 3 : 1;
}

/** Tướng chưa có trong đội, bốc theo độ hợp. */
function newHero(t: Trek, rng: () => number, fits: (id: string) => boolean = () => true): string | undefined {
  const free = HEROES.filter((id) => !t.heroes.includes(id)), wanted = free.filter(fits), pool = wanted.length ? wanted : free;
  const odds = pool.map((id) => appeal(id, t.heroes));
  let at = rng() * odds.reduce((n, k) => n + k, 0);
  return pool.find((_, i) => (at -= odds[i]) < 0) ?? pool[0];
}

function newRelic(t: Trek, rng: () => number): string | undefined {
  // Chỉ còn trận cuối thì món sửa thành sau mỗi trận không còn ích gì.
  const pool = RELICS.filter((r) => !t.relics.includes(r.id) && !(r.mend && t.route.length >= TREK_LENGTH - 1));
  return pool.length ? pick(pool, rng).id : undefined;
}

/** Ba phần thưởng: một tướng, một bảo vật, và sửa thành. Thành còn tốt thì thay bằng một tướng nữa. Kịch bản có thể đổi khác. */
export function offersOf(t: Trek): Offer[] {
  const rng = rngFor(t, 3 + (t.reward ?? 1) * 10), offers: Offer[] = [], { rewards } = scenarioOf(t);
  const taken: string[] = [];
  const hero = () => {
    const roles = taken.map((id) => UNIT_BY_ID[id].role);
    const id = newHero(t, rng, (x) => !taken.includes(x) && !roles.includes(UNIT_BY_ID[x].role));
    if (!id || taken.includes(id)) return;
    taken.push(id);
    offers.push({ kind: 'hero', id });
  };
  hero();
  const relic = rewards === 'heroes' ? undefined : newRelic(t, rng);
  if (relic) offers.push({ kind: 'relic', id: relic });
  else hero();
  const amount = rewards ? 0 : Math.min(TREK_REPAIR - sum(t.level, 'repair'), maxCityOf(t) - t.city);
  if (amount >= 3) offers.push({ kind: 'repair', amount });
  else hero();
  return offers;
}

const clampCity = (t: Trek, city: number): number => Math.max(1, Math.min(maxCityOf(t), city));

function addHero(t: Trek, id: string): Trek {
  return { ...t, heroes: [...t.heroes, id], squad: t.squad.length < sizeOf(t) ? [...t.squad, id] : t.squad };
}
/** Bảo vật cho thành thêm độ bền thì thành được cộng luôn phần ấy. */
function addRelic(t: Trek, id: string): Trek {
  return { ...t, relics: [...t.relics, id], city: t.city + (RELIC_BY_ID[id].perks?.city ?? 0) };
}
function dropRelic(t: Trek, id: string): Trek {
  const next = { ...t, relics: t.relics.filter((r) => r !== id) };
  return { ...next, city: clampCity(next, t.city) };
}

/** Nhận một phần thưởng. Hết phần thì gặp chuyện dọc đường, tới ngã rẽ, hoặc đi thẳng tới trận kế. */
export function accept(t: Trek, o: Offer): Trek {
  const got = o.kind === 'repair' ? { ...t, city: clampCity(t, t.city + o.amount) } : o.kind === 'hero' ? addHero(t, o.id) : addRelic(t, o.id);
  if ((t.reward ?? 1) > 1) return { ...got, reward: t.reward! - 1 };
  return travel({ ...got, reward: undefined });
}

/** Trận lẻ thì gặp chuyện, trận chẵn thì tới ngã rẽ. Trước trận cuối chỉ có một con đường. */
function travel(t: Trek): Trek {
  const won = t.route.length;
  if (won >= TREK_LENGTH - 1) return advance(t);
  if (won % 2) {
    const pool = EVENTS.filter((e) => !t.seen.includes(e.id) && choicesOf(t, e).length >= 2);
    if (!pool.length) return advance(t);
    const { id } = pick(pool, rngFor(t, 5));
    return { ...t, event: id, seen: [...t.seen, id] };
  }
  const rng = rngFor(t, 6), plain = nextMap(t, rng), peril = pick(PERILS, rng);
  return { ...t, roads: [{ chapter: plain, name: 'Đường cái' }, { chapter: nextMap(t, rng, [plain]), ...peril }] };
}

export const takeRoad = (t: Trek, r: Road): Trek => advance(t, r.boost, r.chapter);

/** Phần được mất đã bốc sẵn tên người và tên vật, để người chơi biết trước khi chọn. */
export interface Deal { city: number; hero?: string; lostHero?: string; relic?: string; lostRelic?: string; next?: Boost }
export interface Option { label: string; deal: Deal; /** Có nghĩa là năm ăn năm thua: thua thì nhận phần này. */ orElse?: Deal; lucky: boolean }

/** Tính ra được mất thật của một lựa chọn, hoặc null khi đội không đủ điều kiện. */
function dealOf(t: Trek, g: Gain, rng: () => number): Deal | null {
  const d: Deal = { city: 0, next: g.next };
  // Luôn bốc đủ số lần như nhau, để lựa chọn này không làm đổi lựa chọn kia.
  const heroRng = makeRng(rng() * 2 ** 31), relicRng = makeRng(rng() * 2 ** 31), lostRng = makeRng(rng() * 2 ** 31);
  if (g.city) {
    d.city = g.city > 0 ? Math.min(g.city, maxCityOf(t) - t.city) : g.city;
    if (t.city + d.city < 1 || (g.city > 0 && d.city < 1 && !g.next)) return null;
  }
  if (g.hero) {
    d.hero = newHero(t, heroRng, (id) => g.hero!.includes(UNIT_BY_ID[id].role));
    if (!d.hero) return null;
  }
  if (g.relic) {
    d.relic = newRelic(t, relicRng);
    if (!d.relic) return null;
  }
  if (g.loseHero) {
    const free = t.heroes.filter((id) => !scenarioOf(t).lead.includes(id));
    if (t.heroes.length < 5 || !free.length) return null;
    d.lostHero = pick(free, lostRng);
  }
  if (g.loseRelic) {
    if (!t.relics.length) return null;
    d.lostRelic = pick(t.relics, lostRng);
  }
  return d;
}

export function choicesOf(t: Trek, e: TrekEvent): Option[] {
  const rng = rngFor(t, 7 + EVENTS.indexOf(e));
  return e.choices.flatMap((c): Option[] => {
    const deal = dealOf(t, c.gain, rng), orElse = c.orElse && dealOf(t, c.orElse, rng), lucky = rng() < 0.5;
    return !deal || orElse === null ? [] : [{ label: c.label, deal, orElse, lucky }];
  });
}

/** Phần thật sự nhận được. Năm ăn năm thua cũng đã định sẵn, mở lại trang không bốc lại được. */
export const outcomeOf = (o: Option): Deal => (o.orElse && !o.lucky ? o.orElse : o.deal);

export function settle(t: Trek, d: Deal): Trek {
  let next = { ...t, city: clampCity(t, t.city + d.city) };
  if (d.lostHero) next = { ...next, heroes: next.heroes.filter((id) => id !== d.lostHero), squad: next.squad.filter((id) => id !== d.lostHero) };
  if (d.hero) next = addHero(next, d.hero);
  if (d.lostRelic) next = dropRelic(next, d.lostRelic);
  if (d.relic) next = addRelic(next, d.relic);
  // Người vừa về quê có thể để lại một đội trống, khi đó ai còn lại thì ra trận.
  if (!next.squad.length) next.squad = next.heroes.slice(0, sizeOf(next));
  return advance(next, d.next);
}

/** Thắng trận với thành còn `city` độ bền. Trận cuối thì hết chuyến, không còn thưởng để chọn. */
export function win(t: Trek, city: number): { trek: Trek; done: boolean } {
  const done = t.route.length >= TREK_LENGTH;
  const mend = done ? 0 : t.relics.reduce((n, id) => n + (RELIC_BY_ID[id].mend ?? 0), scenarioOf(t).mend ?? 0);
  const reward = 1 + (scenarioOf(t).picks ?? 0) + (t.boost?.picks ?? 0);
  const next: Trek = { ...t, boost: undefined, reward, fighting: undefined };
  return { trek: { ...next, city: Math.min(maxCityOf(next), city + mend) }, done };
}

const pct = (v: number) => `${Math.round(Math.abs(v) * 100)}%`;
/** Viết phần cộng thêm thành câu cho người chơi đọc. */
export function boostText({ perks = {}, foe = 0, picks = 0 }: Boost): string {
  const p: Perks = { ...NO_PERKS, ...perks }, out: string[] = [];
  const say = (v: number, up: string, down: string) => { if (v) out.push(v > 0 ? up : down); };
  say(foe, `địch mạnh hơn ${pct(foe)}`, `địch yếu hơn ${pct(foe)}`);
  say(p.gold, `thêm ${p.gold} quân lương đầu trận`, `ít hơn ${-p.gold} quân lương đầu trận`);
  say(p.atk, `quân mình tăng ${pct(p.atk)} sát thương`, `quân mình giảm ${pct(p.atk)} sát thương`);
  say(p.hp, `quân mình tăng ${pct(p.hp)} máu`, `quân mình giảm ${pct(p.hp)} máu`);
  say(p.haste, `tuyệt kỹ hồi nhanh hơn ${pct(p.haste)}`, `tuyệt kỹ hồi chậm hơn ${pct(p.haste)}`);
  say(p.fury, `cận chiến đánh nhanh hơn ${pct(p.fury)}`, `cận chiến đánh chậm hơn ${pct(p.fury)}`);
  say(p.rapid, `tay dài đánh nhanh hơn ${pct(p.rapid)}`, `tay dài đánh chậm hơn ${pct(p.rapid)}`);
  say(p.snare, `địch đi chậm hơn ${pct(p.snare)}`, `địch đi nhanh hơn ${pct(p.snare)}`);
  say(p.retreat, `người rút lui trở lại sớm hơn ${p.retreat} giây`, `người rút lui trở lại muộn hơn ${-p.retreat} giây`);
  say(picks, `thắng thì được chọn ${1 + picks} phần thưởng`, '');
  return out.join(', ');
}

/** Được mất của một lựa chọn, mỗi thứ một câu. */
export function dealText(d: Deal): string {
  const out = [
    d.hero && `${UNIT_BY_ID[d.hero].name} vào đội.`,
    d.lostHero && `${UNIT_BY_ID[d.lostHero].name} rời đội.`,
    d.relic && `Nhận ${RELIC_BY_ID[d.relic].name}: ${RELIC_BY_ID[d.relic].desc}`,
    d.lostRelic && `Mất ${RELIC_BY_ID[d.lostRelic].name}.`,
    d.city > 0 && `Thành được sửa ${d.city} độ bền.`,
    d.city < 0 && `Thành mất ${-d.city} độ bền.`,
    d.next && `Trận tới: ${boostText(d.next)}.`,
  ].filter(Boolean);
  return out.join(' ') || 'Không được, không mất gì.';
}

/** Bỏ dở một trận: giữ phần thành đã mất, mất thêm một ít, rồi phải đánh lại từ đầu trận. */
export const flee = (t: Trek): Trek => ({ ...t, city: Math.max(1, t.city - TREK_FLEE), fighting: undefined });

export function trekBattle(t: Trek, rng: () => number = Math.random): Battle {
  const c = chapterOf(t), k = foePower(t);
  const b = new Battle({ ...c, hpMul: (c.trekHp ?? c.hpMul) * k, atkMul: c.atkMul * k }, rng, false, trekPerks(t));
  b.cityHp = Math.min(t.city, b.maxCity);
  return b;
}

export const soldiersOf = (t: Trek): string[] => scenarioOf(t).noSoldiers ? [] : rosterOf(FACTION_BY_ID[t.faction]).filter((id) => UNIT_BY_ID[id].soldier);

/** Liên kết mà những tướng đang có, hoặc đang được chọn, có thể tạo ra. */
export const bondsAmong = (ids: string[]): Bond[] => HOUSE_BONDS.filter((b) => b.members.filter((m) => ids.includes(m)).length >= b.need);

/** Chuyến đi đọc từ bản lưu. Sai chỗ nào thì coi như chưa có chuyến nào. */
export function readTrek(raw: unknown): Trek | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  // Bản lưu của ngày đầu chưa có kịch bản, và `reward` chỉ là có hay không.
  const old = raw as Omit<Trek, 'reward'> & { reward?: number | boolean };
  const t: Trek = { ...old, scenario: old.scenario ?? 'bonphuong', seen: old.seen ?? [], reward: old.reward === true ? 1 : old.reward || undefined };
  const all = (list: unknown, known: (id: string) => boolean) => Array.isArray(list) && list.every((id) => typeof id === 'string' && known(id));
  const hero = (id: string) => HEROES.includes(id), map = (id: string) => Object.hasOwn(CHAPTER_BY_ID, id), event = (id: string) => Object.hasOwn(EVENT_BY_ID, id);
  const ok = Number.isSafeInteger(t.seed) && Number.isInteger(t.level) && t.level >= 1 && t.level <= TREK_LEVELS
    && Object.hasOwn(FACTION_BY_ID, t.faction ?? '') && Object.hasOwn(SCENARIO_BY_ID, t.scenario) && Number.isInteger(t.city) && t.city > 0
    && all(t.route, map) && t.route.length <= TREK_LENGTH && all(t.heroes, hero) && all(t.squad, hero) && all(t.relics, (id) => Object.hasOwn(RELIC_BY_ID, id))
    && all(t.seen, event) && (t.event === undefined || event(t.event)) && (t.reward === undefined || Number.isInteger(t.reward))
    && (t.roads === undefined || (Array.isArray(t.roads) && t.roads.length > 0 && t.roads.every((r) => map(r?.chapter))))
    && (!t.route.length || t.heroes.length > 0);
  return ok ? t : undefined;
}
