/**
 * Tụ nghĩa: người chơi tự lập đội từ tướng đã mở của bốn phe, trong hạn mức điểm chiêu mộ, rồi đi qua ba mươi ải.
 * Mỗi ải có một luật riêng nên khó có đội nào đi hết được cả đường.
 */
import { ENEMY_BY_ID } from '../data/enemies';
import { FACTION_BY_ID, HOUSES, HOUSE_BONDS, HOUSE_UNITS, rosterOf, type Faction, type FactionId } from '../data/factions';
import { CROSS_BONDS, PRICES, STAGES, STAGE_RULES, TEAM_NAME, TEAM_SLOTS, budgetOf, type StageRow, type StageRule } from '../data/league';
import { SQUAD_SIZE } from '../data/squad';
import { ROLE_NAME, type Chapter, type Role } from '../data/types';
import { UNIT_BY_ID, type Bond } from '../data/units';
import { NO_PERKS } from '../data/upgrades';
import { Battle } from './battle';

export interface Stage {
  /** Số thứ tự của ải, từ 1. */
  no: number;
  /** Thứ Hai của tuần, chỉ có ở ải của Tụ nghĩa tuần. */
  week?: string;
  /** Trận gốc, đã đổi loại lính theo luật và nhân sức địch. */
  chapter: Chapter;
  rule: StageRule;
  budget: number;
  size: number;
  /** Chủ tướng địch: ai đang ở phía bên kia thì không thể vào đội mình. */
  bosses: string[];
}

const CHAPTERS: Record<string, Chapter> = Object.fromEntries(HOUSES.flatMap((f) => f.chapters).map((c) => [c.id, c]));
export const LEAGUE_HEROES: string[] = HOUSE_UNITS.filter((u) => !u.soldier).map((u) => u.id);
const known = new Set(LEAGUE_HEROES);
export const LEAGUE_BONDS: Bond[] = [...CROSS_BONDS, ...HOUSE_BONDS];

/** Ai từng theo hai phe thì chỉ tính cho phe đứng trước, để luật mỗi phe hai người không lách được. */
export const HOME: Record<string, FactionId> = Object.fromEntries(LEAGUE_HEROES.map((id) => [id, HOUSES.find((f) => rosterOf(f).includes(id))!.id]));

/** Dựng một ải từ dòng số liệu của nó. */
export function makeStage(no: number, [id, ruleId, power]: StageRow, budget: number): Stage {
  const c = CHAPTERS[id], rule = STAGE_RULES[ruleId], swap = rule.swap ?? {};
  return {
    no, rule, budget, size: rule.squad ?? SQUAD_SIZE,
    chapter: { ...c, hpMul: (c.trekHp ?? c.hpMul) * power, atkMul: c.atkMul * power, waves: c.waves.map((w) => w.map((g) => ({ ...g, type: swap[g.type] ?? g.type }))) },
    bosses: [...new Set(c.waves.flat().map((g) => g.type).filter((t) => ENEMY_BY_ID[t].boss))],
  };
}

export const stageOf = (no: number): Stage => makeStage(no, STAGES[no - 1], budgetOf(no));

export const costOf = (ids: string[]): number => ids.reduce((n, id) => n + PRICES[id], 0);

/** Vì sao người này không ra trận được ở ải này, dù đội có thế nào. Rỗng là được. */
export function barOf({ bosses, rule }: Stage, id: string): string {
  const u = UNIT_BY_ID[id];
  if (bosses.includes(id)) return `Ở ải này ${u.name} là chủ tướng địch.`;
  if (rule.roles?.[u.role] === 0) return `${rule.name}: ${rule.desc}`;
  if (rule.priceCap && PRICES[id] > rule.priceCap) return `${rule.name}: ${rule.desc}`;
  return '';
}

type Excess = { by: number } & ({ kind: 'size' } | { kind: 'points' } | { kind: 'house'; house: FactionId } | { kind: 'role'; role: Role });
/** Đội vượt giới hạn nào của ải: số người, số người mỗi vai, mỗi phe, hay tổng điểm. */
function excess({ size, budget, rule }: Stage, ids: string[]): Excess | null {
  if (ids.length > size) return { kind: 'size', by: ids.length - size };
  for (const role in rule.roles) {
    const by = ids.reduce((n, id) => n + (UNIT_BY_ID[id].role === role ? 1 : 0), 0) - rule.roles[role as Role]!;
    if (by > 0) return { kind: 'role', role: role as Role, by };
  }
  if (rule.perHouse) for (const { id: house } of HOUSES) {
    const by = ids.reduce((n, id) => n + (HOME[id] === house ? 1 : 0), 0) - rule.perHouse;
    if (by > 0) return { kind: 'house', house, by };
  }
  const by = costOf(ids) - budget;
  return by > 0 ? { kind: 'points', by } : null;
}

/** Điều đầu tiên khiến đội này chưa ra trận được. Rỗng là đội hợp lệ. */
export function problemOf(s: Stage, ids: string[]): string {
  if (!ids.length) return 'Đội chưa có ai.';
  for (const id of ids) {
    const bar = barOf(s, id);
    if (bar) return `Hãy cho ${UNIT_BY_ID[id].name} nghỉ ải này. ${bar}`;
  }
  const extra = excess(s, ids);
  if (!extra) return '';
  const { by } = extra;
  return extra.kind === 'size' ? `Ải này chỉ mang được ${s.size} tướng, đội đang thừa ${by} người.`
    : extra.kind === 'points' ? `Đội vượt hạn mức ${by} điểm.`
    : extra.kind === 'house' ? `Mỗi phe chỉ góp được ${s.rule.perHouse} tướng, phe ${FACTION_BY_ID[extra.house].name} đang thừa ${by} người.`
    : `Ải này chỉ mang được ${s.rule.roles![extra.role]} tướng ${ROLE_NAME[extra.role].toLowerCase()}, đội đang thừa ${by} người.`;
}

/** Lính theo phe đang chơi, như ở viễn chinh. */
export const leagueSoldiers = (s: Stage, faction: Faction): string[] => (s.rule.noSoldiers ? [] : rosterOf(faction).filter((id) => UNIT_BY_ID[id].soldier));

/** Rẽ nhánh vẫn có, còn nâng cấp bằng sao thì không vì đó là của riêng từng phe. */
export function leagueBattle(s: Stage, rng: () => number = Math.random): Battle {
  return new Battle(s.chapter, rng, false, { ...NO_PERKS, ...s.rule.perks }, { forks: true, bonds: CROSS_BONDS });
}

/** Số thứ tự những liên kết mà mỗi tướng có mặt, để chỉ xét các liên kết dính tới đội. */
const TIES: Record<string, number[]> = Object.fromEntries(LEAGUE_HEROES.map((id) => [id, LEAGUE_BONDS.flatMap((b, i) => (b.members.includes(id) ? [i] : []))]));
const have = new Int8Array(LEAGUE_BONDS.length);

/** Đội tốt đến đâu theo giấy tờ: điểm của từng người, liên kết, và đủ vai. `taste` là phần thích riêng từng tướng. */
function worth(ids: string[], taste: Record<string, number>): number {
  const count: Record<Role, number> = { melee: 0, ranged: 0, mage: 0, support: 0 };
  let n = 0;
  for (const id of ids) {
    count[UNIT_BY_ID[id].role]++;
    n += 1 + PRICES[id] + (taste[id] ?? 0);
    for (const b of TIES[id]) have[b]++;
  }
  // Đếm xong bộ nào thì trả về 0 luôn, để lần sau dùng lại.
  for (const id of ids) for (const b of TIES[id]) {
    if (have[b] >= LEAGUE_BONDS[b].need) n += have[b] * (LEAGUE_BONDS[b].special ? 1.5 : 0.7);
    have[b] = 0;
  }
  const { melee, ranged, mage, support } = count;
  n -= Math.max(0, 3 - melee) * 3 + Math.max(0, melee - 4) * 2 + Math.max(0, support - 2) * 2;
  return n - (support ? 0 : 1.5) - (ranged ? 0 : 1.5) - (mage ? 0 : 1.5);
}

/** Xếp giúp một đội hợp lệ cho ải: bắt đầu từ từng liên kết đặc biệt, thêm và đổi người tới khi không tốt hơn được nữa. */
export function suggest(s: Stage, owned: string[], taste: Record<string, number> = {}): string[] {
  const pool = owned.filter((id) => known.has(id) && !barOf(s, id));
  const seeds = LEAGUE_BONDS.filter((b) => b.special).map((b) => ({ need: b.need, ids: b.members.filter((m) => pool.includes(m)).slice(0, b.need) }))
    .filter(({ need, ids }) => ids.length === need && !excess(s, ids)).map(({ ids }) => ids);
  let best: string[] = [], top = -Infinity;
  for (const seed of [[], ...seeds]) {
    let team: string[] = seed, value = team.length ? worth(team, taste) : -Infinity;
    for (;;) {
      let next: string[] | null = null;
      const consider = (ids: string[]) => {
        if (excess(s, ids)) return;
        const v = worth(ids, taste);
        if (v > value + 1e-9) { value = v; next = [...ids]; }
      };
      const more = [...team, ''], other = [...team];
      for (const id of pool) {
        if (team.includes(id)) continue;
        more[team.length] = id;
        consider(more);
        for (let i = 0; i < team.length; i++) {
          other[i] = id;
          consider(other);
          other[i] = team[i];
        }
      }
      if (!next) break;
      team = next;
    }
    if (value > top) { top = value; best = team; }
  }
  return pool.filter((id) => best.includes(id));
}

export interface Team { name: string; ids: string[] }
/** Các đội đã lưu, và lúc sửa lần cuối: hai máy lệch nhau thì lấy lần sửa sau. */
export interface Teams { at: number; list: Team[] }

/** Bản lưu có thể do bản khác ghi, nên chỉ nhận tướng có thật và cắt cho vừa. */
export function readTeams(raw: unknown): Teams | undefined {
  const { at, list } = (raw ?? {}) as Partial<Teams>;
  if (!Number.isSafeInteger(at) || !Array.isArray(list)) return undefined;
  const teams = list.slice(0, TEAM_SLOTS).map((t: Partial<Team> | null): Team => ({
    name: typeof t?.name === 'string' ? t.name.slice(0, TEAM_NAME) : '',
    ids: Array.isArray(t?.ids) ? [...new Set(t.ids.filter((id) => known.has(id)))].slice(0, SQUAD_SIZE) : [],
  }));
  return { at: at!, list: teams };
}

/** "Ngụy và Quần Hùng" */
export const houseNames = (id: string): string => HOUSES.filter((f) => rosterOf(f).includes(id)).map((f) => f.name).join(' và ');
