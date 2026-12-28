import { expect, test } from 'vitest';
import { Battle, COLS, ROWS, makeRng, upgradeCost, dist } from '../src/sim/battle';
import { EVENT_BY_ID } from '../src/data/events';
import { ACT_SIZE, FACTION_BY_ID, HOUSES, type Faction } from '../src/data/factions';
import { HARD_SQUAD, harden } from '../src/data/hard';
import { SQUAD_SIZE } from '../src/data/squad';
import { perksOf, spentOn, upgradesOf, type Levels } from '../src/data/upgrades';
import { UNIT_BY_ID } from '../src/data/units';
import { accept, bondsAmong, choicesOf, depart, newTrek, offersOf, outcomeOf, recruits, settle, sizeOf, takeRoad, trekBattle, win } from '../src/sim/trek';
import { LEAGUE_HEROES, leagueBattle, stageOf, suggest, type Stage } from '../src/sim/league';
import { TIER_SIZE } from '../src/data/league';
import { WEEKS } from '../src/data/weeks';
import { weekPlan } from '../src/sim/week';
import type { UnitDef } from '../src/data/types';

export function rosterFor(chapterIndex: number, f: Faction = FACTION_BY_ID.thuc): string[] {
  return [...f.starters, ...f.chapters.slice(0, chapterIndex).flatMap((c) => c.unlocks)];
}

function bestTile(b: Battle, def: UnitDef): [number, number] | null {
  let best: [number, number] | null = null;
  let top = -Infinity;
  const spots = b.lanes.flatMap((l) => Array.from({ length: Math.floor(l.len) }, (_, d) => ({ ...l.at(d), k: d / l.len })));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!b.tileFits(def, c, r)) continue;
      const x = c + 0.5, y = r + 0.5;
      let s: number;
      if (def.role === 'melee') {
        // Đứng ở nửa sau đường, trên đoạn mọi ngả đều đi qua, trong tầm của đồng đội.
        const on = spots.filter((p) => dist(p.x, p.y, x, y) < 0.1);
        const k = Math.max(...on.map((p) => p.k));
        s = on.length * 4 - Math.abs(k - 0.62) * 8 + b.units.filter((u) => u.def.role !== 'melee' && dist(u.x, u.y, x, y) <= u.def.range).length;
      } else if (def.attack === 'none' || def.attack === 'heal') {
        s = b.units.filter((u) => dist(u.x, u.y, x, y) <= def.range).length;
      } else {
        s = spots.filter((p) => dist(p.x, p.y, x, y) <= def.range).reduce((n, p) => n + 0.6 + p.k, 0);
      }
      if (s > top) { top = s; best = [c, r]; }
    }
  }
  return best;
}

/** Bot chơi đơn giản: đặt tướng theo thứ tự cố định rồi nâng cấp. `skill` = 0 thì không làm gì. */
export function playChapter(index: number, seed: number, opts: { build?: boolean; autoSkill?: boolean; reaction?: number; endless?: boolean; roster?: string[]; faction?: Faction; /** Đội sáu người đánh bản Khó. */ hard?: string[]; /** Mua nâng cấp bằng phần này của số sao đã kiếm được. */ upgraded?: number; /** Hướng rẽ nhánh cho mọi tướng, 'none' là chơi như chưa có rẽ nhánh. */ fork?: 0 | 1 | 'none' } = {}) {
  const { build = true, autoSkill = true, reaction = 1, endless = false, faction = FACTION_BY_ID.thuc, fork = 0 } = opts;
  const twist = { forks: fork !== 'none' };
  const chapter = faction.chapters[index], hard = opts.hard;
  const perks = (fights: number) => perksOf(faction.id, buyEvenly(faction, Math.floor(fights * 2.2)));
  // Thắng rồi mới mở bản Khó, nên có thêm tướng của chính trận đó và số sao đã kiếm được.
  const b = hard ? new Battle(harden(chapter), makeRng(seed), false, perks(index + 1), twist) : new Battle(chapter, makeRng(seed), endless, opts.upgraded ? perks(index * opts.upgraded) : undefined, twist);
  b.autoSkill = autoSkill;
  const roster = opts.roster ?? rosterFor(hard ? index + 1 : index, faction);
  const line = faction.line.filter((id) => roster.includes(id));
  const picked = hard && [...line.filter((id) => hard.includes(id)), ...line.filter((id) => !hard.includes(id))].slice(0, HARD_SQUAD);
  const plan = picked ? line.filter((id) => picked.includes(id)) : line.slice(0, SQUAD_SIZE);
  return drive(b, plan, { build, reaction, fork: fork === 1 ? 1 : 0 });
}

/** Đặt tướng theo `plan`, nâng cấp, và đánh tới khi xong trận. */
function drive(b: Battle, plan: string[], { build = true, reaction = 1, fork = 0 }: { build?: boolean; reaction?: number; fork?: 0 | 1 } = {}): Battle {
  let think = 0;
  const act = () => {
    for (let guard = 0; guard < 30; guard++) {
      const next = plan.find((id) => !b.count(id));
      const strong = b.units.filter((u) => u.def.atk > 0 && u.level < b.maxLevel(u.def));
      const cheapest = strong.sort((x, y) => x.level - y.level || y.def.atk / y.def.interval - x.def.atk / x.def.interval)[0];
      // Cứ ba tướng mới thì nâng cấp vài lần.
      const levels = b.units.reduce((n, u) => n + u.level - 1, 0);
      if (next && (b.units.length < 4 || levels >= (b.units.length - 3) * 1.5 || !cheapest)) {
        const def = UNIT_BY_ID[next];
        if (b.gold < def.cost) return;
        const t = bestTile(b, def);
        if (!t || !b.place(next, ...t)) return;
      } else if (cheapest) {
        if (b.gold < upgradeCost(cheapest.def, cheapest.level) || !b.upgrade(cheapest, fork)) return;
      } else return;
    }
  };
  if (build) act();
  b.callWave();
  while (b.state === 'playing' && b.time < (b.endless ? 4000 : 1500)) {
    b.step(1 / 30);
    b.events.length = 0;
    think -= 1 / 30;
    if (build && think <= 0) { think = reaction; act(); }
  }
  return b;
}

/** Xen kẽ cận chiến với tuyến sau, người rẻ ra trước. */
function trekLine(squad: string[]): string[] {
  const by = (role: string) => squad.filter((id) => UNIT_BY_ID[id].role === role).sort((x, y) => UNIT_BY_ID[x].cost - UNIT_BY_ID[y].cost);
  const [melee, ranged, support, mage] = ['melee', 'ranged', 'support', 'mage'].map(by);
  const out: string[] = [];
  while (out.length < squad.length) for (const list of [melee, ranged, melee, support, mage]) if (list.length) out.push(list.shift()!);
  return out.length < 5 ? [...out.slice(0, 2), 'daobinh', 'cungthu', ...out.slice(2)] : out;
}

/** Đi một chuyến viễn chinh, trả về số trận thắng: gom đủ bảy tướng rồi tới bảo vật, thành yếu thì sửa. */
export function playTrek(seed: number, level = 1, build = true, scenario?: string): number {
  let t = newTrek(seed, level, 'thuc', scenario);
  t = depart(t, recruits(t).slice(0, 3));
  for (;;) {
    const b = trekBattle(t, makeRng(seed * 101 + t.route.length));
    b.autoSkill = true;
    drive(b, trekLine(t.squad), { build });
    if (b.state !== 'won') return t.route.length - 1;
    const w = win(t, b.cityHp);
    if (w.done) return t.route.length;
    const ties = (ids: string[]) => bondsAmong(ids).length;
    for (t = w.trek; t.reward;) {
      const { heroes } = t, size = sizeOf(t), offers = offersOf(t), [hero, relic] = offers, last = offers[offers.length - 1];
      const helps = hero.kind === 'hero' && heroes.length < size && (heroes.length < size - 1 || ties([...heroes, hero.id]) > ties(heroes));
      t = accept(t, last.kind === 'repair' && t.city <= 11 ? last : helps ? hero : relic);
    }
    // Dọc đường thì chọn cách không làm hại thành, tới ngã rẽ thì đi đường cái.
    if (t.event) { const all = choicesOf(t, EVENT_BY_ID[t.event]); t = settle(t, outcomeOf(all.find((o) => o.deal.city >= 0 && !o.orElse) ?? all[0])); }
    if (t.roads) t = takeRoad(t, t.roads[0]);
  }
}

/** Mua đều các nâng cấp, cấp thấp trước, cho tới khi hết sao. */
function buyEvenly(f: Faction, stars: number): Levels {
  const levels: Levels = {};
  for (let l = 1; l <= 3; l++) for (const u of upgradesOf(f.id)) {
    const next = { ...levels, [u.id]: l };
    if ((levels[u.id] ?? 0) === l - 1 && spentOn(f.id, next) <= stars) levels[u.id] = l;
  }
  return levels;
}

/** Bản Khó phải thắng được bằng ít nhất một trong các đội hợp liên kết. */
export function checkHard(faction: Faction, squads: string[][], from: number, to: number): void {
  for (let i = from; i < to; i++) {
    test(`${faction.name}, bản Khó ${faction.chapters[i].name}: có đội sáu người thắng được`, () => {
      const won = [1, 2, 3].some((seed) => squads.some((hard) => playChapter(i, seed, { faction, hard }).state === 'won'));
      expect(won).toBe(true);
    }, 30_000);
  }
}

/** Từ hồi 3 trở đi, địch mạnh lên theo số sao người chơi đã kiếm được: có nâng cấp thì dễ thở, chưa nâng cấp gì vẫn phải qua được. */
const LATE = ACT_SIZE * 2;

/** `spend`: phần số sao mà người chơi khéo phải dùng tới mới qua được các trận từ hồi 3. */
export function checkChapters(faction: Faction, from: number, to: number, spend = 0): void {
  for (let i = from; i < to; i++) {
    test(`${faction.name}, ${faction.chapters[i].name}: chơi khéo thì thắng, bỏ mặc thì thua`, () => {
      expect(playChapter(i, 1, { faction, upgraded: spend }).stars).toBeGreaterThanOrEqual(i < LATE ? 2 : 1);
      if (i >= LATE) expect([1, 2, 3].some((seed) => playChapter(i, seed, { faction, upgraded: 1 }).stars >= 2)).toBe(true);
      expect(playChapter(i, 1, { faction, build: false }).state).toBe('lost');
    }, 30_000);
  }
}

/** Tướng của người chơi đều tay: tới chặng thứ mấy của Tụ nghĩa thì đã qua bấy nhiêu hồi ở mỗi phe. */
export const leaguePool = (no: number): string[] => {
  const acts = Math.floor((no - 1) / TIER_SIZE);
  return LEAGUE_HEROES.filter((id) => HOUSES.some((f) => rosterFor(acts * ACT_SIZE, f).includes(id)));
};

/** Đội cho một ải của Tụ nghĩa. Mỗi hạt giống thích những tướng khác nhau nên ra một kiểu đội khác, 0 là đội xếp giúp trong game. */
export function leagueTeam(s: Stage, seed: number, pool = leaguePool(s.no)): string[] {
  const rng = makeRng(seed * 6151);
  return suggest(s, pool, seed ? Object.fromEntries(pool.map((id) => [id, rng() * 4])) : {});
}

export function playLeague(s: Stage, team: string[], seed: number, build = true): Battle {
  const b = leagueBattle(s, makeRng(seed * 101 + s.no));
  b.autoSkill = true;
  const line = trekLine(team);
  return drive(b, s.rule.noSoldiers ? line.filter((id) => !UNIT_BY_ID[id].soldier) : line, { build });
}

/** Ải nào cũng phải qua được bằng ít nhất hai đội khác nhau, và bỏ mặc thì thua. */
export function checkLeague(from: number, to: number): void {
  for (let no = from; no <= to; no++) test(`ải ${no}: nhiều kiểu đội qua được, bỏ mặc thì thua`, () => {
    const s = stageOf(no), won = new Set<string>();
    for (let seed = 0; seed < 12 && won.size < 2; seed++) {
      const team = leagueTeam(s, seed);
      if (playLeague(s, team, seed).state === 'won') won.add(team.join());
    }
    expect(won.size).toBe(2);
    expect(playLeague(s, leagueTeam(s, 0), 1, false).state).toBe('lost');
  }, 60_000);
}

/** Đề tuần nào cũng qua được cả năm ải với tướng của tuần. Chia `parts` phần để chạy cùng lúc. */
export function checkWeeks(part: number, parts: number): void {
  for (let i = part; i < WEEKS.length; i += parts) {
    const w = weekPlan(new Date(Date.UTC(2026, 11, 28 + i * 7)).toISOString().slice(0, 10));
    test(`tuần ${w.week}: ải nào cũng có đội qua được`, () => {
      for (const s of w.stages) {
        const won = Array.from({ length: 12 }, (_, seed) => seed).some((seed) => playLeague(s, leagueTeam(s, seed, w.heroes), seed).state === 'won');
        expect(won, `ải ${s.no}`).toBe(true);
      }
    }, 60_000);
  }
}
