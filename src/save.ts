import { HOUSES, type Faction, type FactionId } from './data/factions';
import { dailyBeats, joinDaily, type DailyRecord } from './data/day';
import { FEATS, dueFeats, marksFrom, type Feat, type Fight, type Marks } from './data/feats';
import { squadSize } from './data/hard';
import { scenarioMark } from './data/scenarios';
import { LEAGUE_LENGTH, TEAM_SLOTS, budgetOf, leagueRecord, readLows, type LeagueRecord, type Lows } from './data/league';
import { fitSquad, generalsIn, hasLeft } from './data/squad';
import { UNIT_BY_ID } from './data/units';
import { joinWeek, readWeek, weekBeats, type WeekRecord } from './data/week';
import { LEAGUE_HEROES, readTeams, type Team, type Teams } from './sim/league';
import { readTrek, type Trek } from './sim/trek';
import { NO_PERKS, perksOf, readLevels, spentOn, type Levels, type Perks, type Upgrade } from './data/upgrades';

const KEY = 'tam-quoc-thu-thanh';

export interface Progress {
  stars: Record<string, number>;
  /** Kỷ lục vô tận: số đợt dọn sạch trên từng bản đồ. */
  best: Record<string, number>;
  /** Những trận đã thắng bản Khó, giá trị luôn là 1. */
  hard?: Record<string, number>;
  /** Thành tựu, cùng những tướng và liên kết đã dùng để đếm thành tựu. Chỉ có thêm, không bớt. */
  marks?: Marks;
  /** Thành tích của ngày chơi thử thách gần nhất. */
  daily?: DailyRecord;
  /** Mức viễn chinh cao nhất đã đi trọn. */
  trek?: number;
  /** Số ải Tụ nghĩa đã qua. */
  league?: number;
  /** Điểm của đội rẻ nhất từng thắng mỗi ải Tụ nghĩa. Chỉ có giảm. */
  leagueLow?: Lows;
  /** Thành tích Tụ nghĩa của tuần chơi gần nhất. */
  weekly?: WeekRecord;
  /** Các đội Tụ nghĩa người chơi tự lập. */
  teams?: Teams;
  /** Phe đang chơi; bỏ trống khi chưa chọn lần nào. */
  faction?: FactionId;
  /** Đội hình người chơi đã chọn cho từng phe. */
  squads?: Partial<Record<FactionId, string[]>>;
  /** Đội hình riêng cho bản Khó, ít người hơn. Chưa chọn thì lấy từ đội thường. */
  hardSquads?: Partial<Record<FactionId, string[]>>;
  /** Nâng cấp đã mua bằng sao của từng phe. Sao không bị trừ, chỉ tính là đã dùng. */
  upgrades?: Partial<Record<FactionId, Levels>>;
  /** Lúc chọn đội hình hay nâng cấp lần cuối, khóa là `squads.thuc`. Hai máy lệch nhau thì lấy lần chọn sau. */
  chosen?: Record<string, number>;
}

/** Những thứ người chơi tự chọn cho từng phe, khác với sao và kỷ lục là thứ chỉ có tăng. */
export const CHOICES = ['squads', 'hardSquads', 'upgrades'] as const;
type Choice = (typeof CHOICES)[number];

interface SaveData extends Progress {
  muted: boolean;
  /** Nhạc nền; tắt riêng được mà vẫn nghe tiếng trận đánh. */
  music: boolean;
  /** Người chơi muốn tự bấm tung chiêu. Mặc định tướng tự tung khi nạp đầy. */
  manual: boolean;
  /** Đội hình đã chọn cho thử thách, chỉ dùng trong ngày đó. */
  dailySquad?: { day: string; ids: string[] };
  /** Chuyến viễn chinh đang đi, chỉ có trên máy này. */
  trekRun?: Trek;
  /** Đội cho Tụ nghĩa tuần, chỉ dùng trong tuần đó. */
  weekTeam?: { week: string; ids: string[] };
  /** Đội Tụ nghĩa đang dùng, chỉ nhớ trên máy này. */
  team?: number;
  /** Tài khoản mà bản lưu này thuộc về; bỏ trống khi chưa từng kết nối. */
  account?: string;
}

function read(key: string): Partial<SaveData> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {};
  } catch {
    return {}; // Trình duyệt chặn lưu trữ: vẫn chơi được, chỉ không nhớ tiến độ.
  }
}

function write(key: string, data: SaveData): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch { /* xem read() */ }
}

export const save: SaveData = { stars: {}, best: {}, muted: false, music: true, manual: false, ...read(KEY) };

export const persist = () => write(KEY, save);

// ---------- Báo cho nơi khác khi tiến độ đổi ----------
type Listener = (loaded: boolean) => void;
const listeners = new Set<Listener>();
/** `loaded` là true khi tiến độ được nạp từ tài khoản hoặc từ mã, false khi vừa chơi mà có. */
export function onProgress(fn: Listener): void { listeners.add(fn); }

function changed(loaded: boolean): void {
  persist();
  listeners.forEach((fn) => fn(loaded));
}

function raise(to: Record<string, number>, id: string, n: number): boolean {
  if (n <= (to[id] ?? 0)) return false;
  to[id] = n;
  return true;
}

export function recordWin(id: string, stars: number): void {
  if (raise(save.stars, id, stars)) changed(false);
}

export function recordEndless(id: string, cleared: number): void {
  if (raise(save.best, id, cleared)) changed(false);
}

/** Ghi điểm thử thách. Trận bắt đầu từ hôm trước mà nay đã chơi trận mới thì thôi. */
export function recordDaily(day: string, score: number): void {
  const mine = { day, score, streak: 1 };
  if (score < 1 || (save.daily && save.daily.day > day) || !dailyBeats(mine, save.daily)) return;
  save.daily = joinDaily(save.daily, mine);
  changed(false);
}

export function setDailySquad(day: string, ids: string[]): void {
  save.dailySquad = { day, ids };
  persist();
}

// ---------- Viễn chinh ----------
export const currentTrek = (): Trek | undefined => readTrek(save.trekRun);

export function setTrek(t: Trek): void {
  save.trekRun = t;
  persist();
}

/** Ghi độ bền thành trong lúc đánh, để rời trận hay đóng trang cũng không lấy lại được phần đã mất. */
export function holdTrek(city: number): void {
  const t = save.trekRun;
  if (t && city > 0 && !(t.fighting && t.city === city)) setTrek({ ...t, city, fighting: true });
}

export const toldTale = (scenario: string): boolean => !!save.marks?.[scenarioMark(scenario)];

/** Đi trọn một chuyến theo kịch bản này, ở mức này. */
export function recordTrek(level: number, scenario: string): void {
  const told = raise(save.marks ??= {}, scenarioMark(scenario), 1), higher = level > (save.trek ?? 0);
  if (higher) save.trek = level;
  if (told || higher) changed(false);
}

// ---------- Tụ nghĩa ----------
/** Số ải đã qua, cũng là ải xa nhất đang mở trừ một. */
export const leagueWins = (): number => Math.min(save.league ?? 0, LEAGUE_LENGTH);

export const leagueLows = (): Lows => readLows(save.leagueLow);
export const myLeague = (): LeagueRecord | undefined => leagueRecord(leagueWins(), leagueLows());

function lower(to: Lows, from: Lows): boolean {
  let any = false;
  for (const [no, n] of Object.entries(from)) if (n < (to[no] ?? Infinity)) {
    to[no] = n;
    any = true;
  }
  return any;
}

/** `first`: lần đầu qua ải này. `was`: mốc điểm cũ của ải, chỉ có khi lần này rẻ hơn. */
export interface LeagueWin { first: boolean; was?: number }

/** Qua một ải với đội tốn `points` điểm. */
export function recordLeague(no: number, points: number): LeagueWin {
  const first = no > leagueWins(), old = leagueLows()[no] ?? budgetOf(no);
  if (first) save.league = no;
  const less = lower(save.leagueLow ??= {}, { [no]: points });
  if (first || less) changed(false);
  return { first, was: !first && points < old ? old : undefined };
}

/** Thành tích của tuần này, bỏ trống khi chưa qua ải nào. */
export function weekNow(week: string): WeekRecord | undefined {
  const r = readWeek(save.weekly);
  return r?.week === week ? r : undefined;
}

/** Qua một ải của tuần. Trận bắt đầu từ tuần trước mà nay đã có điểm tuần mới thì thôi. */
export function recordWeek(week: string, no: number, points: number): LeagueWin {
  const mine = readWeek(save.weekly), old = mine?.week === week ? mine.lows[no] : undefined, now = { week, lows: { [no]: points } };
  if (weekBeats(now, mine)) {
    save.weekly = joinWeek(mine, now);
    changed(false);
  }
  return { first: old === undefined, was: old !== undefined && points < old ? old : undefined };
}

export function setWeekTeam(week: string, ids: string[]): void {
  save.weekTeam = { week, ids };
  persist();
}

/** Tướng đã mở ở cả bốn phe. */
export function leagueOwned(): string[] {
  const all = new Set(HOUSES.flatMap(ownedUnits));
  return LEAGUE_HEROES.filter((id) => all.has(id));
}

/** Luôn đủ số đội, đội chưa lập thì trống. */
export function teamsNow(): Team[] {
  const owned = leagueOwned(), saved = readTeams(save.teams)?.list ?? [];
  return Array.from({ length: TEAM_SLOTS }, (_, i) => ({ name: saved[i]?.name.trim() || `Đội ${i + 1}`, ids: (saved[i]?.ids ?? []).filter((id) => owned.includes(id)) }));
}
export const teamIndex = (): number => Math.min(Math.max(0, Math.trunc(save.team ?? 0) || 0), TEAM_SLOTS - 1);

export function useTeam(index: number): void {
  save.team = index;
  persist();
}

export function setTeam(index: number, team: Partial<Team>): void {
  const list = teamsNow().map((t, i) => (i === index ? { ...t, ...team } : t));
  if (JSON.stringify(list) === JSON.stringify(save.teams?.list)) return;
  save.teams = { at: Math.max(Date.now(), (save.teams?.at ?? 0) + 1), list };
  changed(false);
}

export const wonHard = (id: string): boolean => !!save.hard?.[id];

export function recordHard(id: string): void {
  if (raise(save.hard ??= {}, id, 1)) changed(false);
}

/** Ghi thêm dấu, rồi xem dấu mới có làm đủ thành tựu nào nữa không. Trả về thành tựu vừa đạt. */
function mark(keys: string[]): Feat[] {
  const marks = save.marks ??= {};
  const added = keys.filter((k) => raise(marks, k, 1));
  const due = dueFeats(save);
  for (const k of due) raise(marks, k, 1);
  if (added.length || due.length) changed(false);
  return FEATS.filter((f) => added.includes(f.id) || due.includes(f.id));
}

/** Ghi các thành tựu mà trận vừa xong mang lại. Gọi sau khi đã ghi sao và kỷ lục. */
export const recordFight = (f: Fight): Feat[] => mark(marksFrom(f));

/** Ghi những thành tựu đã đủ nhờ tiến độ có từ trước, ví dụ khi nạp từ tài khoản hoặc từ mã. */
export const settleFeats = (): Feat[] => mark([]);

function keep<K extends Choice>(kind: K, f: FactionId, value: NonNullable<Progress[K]>[FactionId], at: number): void {
  Object.assign(save, { [kind]: { ...save[kind], [f]: value } });
  if (at) save.chosen = { ...save.chosen, [`${kind}.${f}`]: at };
}

/** Ghi lựa chọn mới của người chơi. Luôn muộn hơn mọi lần chọn đã biết, kể cả khi đồng hồ hai máy lệch nhau. */
function choose<K extends Choice>(kind: K, f: FactionId, value: NonNullable<Progress[K]>[FactionId]): void {
  if (JSON.stringify(save[kind]?.[f]) === JSON.stringify(value)) return;
  keep(kind, f, value, Math.max(Date.now(), (save.chosen?.[`${kind}.${f}`] ?? 0) + 1));
  changed(false);
}

/** Gộp tiến độ từ nơi khác, luôn giữ mốc cao hơn. Trả về số mốc được nâng lên. */
export function mergeProgress(from: Progress): number {
  let raised = 0;
  for (const [id, n] of Object.entries(from.stars)) if (raise(save.stars, id, n)) raised++;
  for (const [id, n] of Object.entries(from.best)) if (raise(save.best, id, n)) raised++;
  for (const [id, n] of Object.entries(from.hard ?? {})) if (raise(save.hard ??= {}, id, n)) raised++;
  let joined = false;
  for (const id of Object.keys(from.marks ?? {})) if (raise(save.marks ??= {}, id, 1)) joined = true;
  if ((from.trek ?? 0) > (save.trek ?? 0)) {
    save.trek = from.trek;
    joined = true;
  }
  if ((from.league ?? 0) > (save.league ?? 0)) {
    save.league = from.league;
    joined = true;
  }
  if (from.leagueLow && lower(save.leagueLow ??= {}, from.leagueLow)) joined = true;
  if (weekBeats(from.weekly, readWeek(save.weekly))) {
    save.weekly = joinWeek(readWeek(save.weekly), from.weekly);
    joined = true;
  }
  if (from.teams && from.teams.at > (save.teams?.at ?? 0)) {
    save.teams = from.teams;
    joined = true;
  }
  const adopt = !save.faction && from.faction;
  if (adopt) save.faction = from.faction;
  if (dailyBeats(from.daily, save.daily)) {
    save.daily = joinDaily(save.daily, from.daily);
    joined = true;
  }
  for (const kind of CHOICES) for (const [f, value] of Object.entries(from[kind] ?? {}) as [FactionId, never][]) {
    const at = from.chosen?.[`${kind}.${f}`] ?? 0;
    if (save[kind]?.[f] && at <= (save.chosen?.[`${kind}.${f}`] ?? 0)) continue;
    keep(kind, f, value, at);
    joined = true;
  }
  if (raised || adopt || joined) changed(true);
  return raised;
}

/**
 * Gắn bản lưu trên máy với một tài khoản. Nếu máy đang giữ tiến độ của tài khoản khác thì cất riêng ra,
 * để hai người dùng chung máy không lẫn điểm của nhau.
 */
export function useAccount(id: string): void {
  if (save.account === id) return;
  if (!save.account) {
    save.account = id;
    persist();
    return;
  }
  write(`${KEY}:${save.account}`, save);
  const own = read(`${KEY}:${id}`);
  Object.assign(save, { stars: own.stars ?? {}, best: own.best ?? {}, hard: own.hard, marks: own.marks, daily: own.daily, dailySquad: own.dailySquad, trek: own.trek, trekRun: own.trekRun, league: own.league, leagueLow: own.leagueLow, weekly: own.weekly, weekTeam: own.weekTeam, teams: own.teams, team: own.team, faction: own.faction, squads: own.squads, hardSquads: own.hardSquads, upgrades: own.upgrades, chosen: own.chosen, account: id });
  changed(true);
}

/**
 * Vị trí trận xa nhất đang mở: ngay sau trận xa nhất đã thắng.
 * Không đòi thắng liền mạch, vì trận mới có thể được chen vào giữa những trận người chơi đã qua.
 */
export function reachedIndex({ chapters }: Faction): number {
  return Math.min(chapters.reduce((next, c, i) => (save.stars[c.id] ? i + 1 : next), 0), chapters.length - 1);
}

export function ownedUnits(f: Faction): string[] {
  return [...f.starters, ...f.chapters.filter((c) => save.stars[c.id]).flatMap((c) => c.unlocks)];
}

// ---------- Đội hình ----------
export const squadOf = (f: Faction, hard = false): string[] =>
  fitSquad(f, ownedUnits(f), (hard && save.hardSquads?.[f.id]) || save.squads?.[f.id], squadSize(hard));

/** Những thẻ có trong trận: lính và các tướng trong đội hình. */
export function fieldedUnits(f: Faction, hard = false): string[] {
  const squad = squadOf(f, hard);
  return ownedUnits(f).filter((id) => UNIT_BY_ID[id].soldier || squad.includes(id));
}

export function setSquad(f: Faction, ids: string[], hard = false): void {
  choose(hard ? 'hardSquads' : 'squads', f.id, ids);
}

/** Tướng mới tự vào đội khi đội người chơi đã chọn còn chỗ. */
export function enlist(f: Faction, ids: string[]): void {
  for (const hard of [false, true]) {
    const saved = save[hard ? 'hardSquads' : 'squads']?.[f.id];
    const squad = saved && hasLeft(f, saved) ? squadOf(f, hard) : saved;
    if (squad) setSquad(f, [...new Set([...squad, ...generalsIn(ids)])].slice(0, Math.max(squadSize(hard), squad.length)), hard);
  }
}

// ---------- Nâng cấp bằng sao ----------
export const starsOf = (f: Faction): number => f.chapters.reduce((s, c) => s + (save.stars[c.id] ?? 0), 0);

/** Các cấp đang có hiệu lực. Bản lưu dùng quá số sao đang có thì coi như chưa mua gì, để người chơi chọn lại. */
export function levelsOf(f: Faction): Levels {
  const levels = readLevels(f.id, save.upgrades?.[f.id]);
  return spentOn(f.id, levels) <= starsOf(f) ? levels : {};
}

export const starsLeft = (f: Faction): number => starsOf(f) - spentOn(f.id, levelsOf(f));

/** Vô tận không tính nâng cấp, để kỷ lục của mọi người so được với nhau. */
export const perksFor = (f: Faction, endless: boolean): Perks => (endless ? NO_PERKS : perksOf(f.id, levelsOf(f)));

function setLevels(f: Faction, levels: Levels): void {
  choose('upgrades', f.id, levels);
}

export function buyUpgrade(f: Faction, u: Upgrade): boolean {
  const levels = levelsOf(f);
  const level = levels[u.id] ?? 0;
  if (level >= u.costs.length || u.costs[level] > starsLeft(f)) return false;
  setLevels(f, { ...levels, [u.id]: level + 1 });
  return true;
}

/** Lấy lại toàn bộ sao đã dùng để chọn lại từ đầu. */
export const resetUpgrades = (f: Faction): void => setLevels(f, {});
