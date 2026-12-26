import { expect, test } from 'vitest';
import { Battle, COLS, ROWS, makeRng, upgradeCost, dist } from '../src/sim/battle';
import { FACTION_BY_ID, type Faction } from '../src/data/factions';
import { HARD_SQUAD, harden } from '../src/data/hard';
import { SQUAD_SIZE } from '../src/data/squad';
import { perksOf, spentOn, upgradesOf, type Levels } from '../src/data/upgrades';
import { UNIT_BY_ID } from '../src/data/units';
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
export function playChapter(index: number, seed: number, opts: { build?: boolean; autoSkill?: boolean; reaction?: number; endless?: boolean; roster?: string[]; faction?: Faction; /** Đội sáu người đánh bản Khó. */ hard?: string[] } = {}) {
  const { build = true, autoSkill = true, reaction = 1, endless = false, faction = FACTION_BY_ID.thuc } = opts;
  const chapter = faction.chapters[index], hard = opts.hard;
  // Thắng rồi mới mở bản Khó, nên có thêm tướng của chính trận đó và số sao đã kiếm được.
  const b = hard ? new Battle(harden(chapter), makeRng(seed), false, perksOf(faction.id, buyEvenly(faction, Math.floor((index + 1) * 2.2)))) : new Battle(chapter, makeRng(seed), endless);
  b.autoSkill = autoSkill;
  const roster = opts.roster ?? rosterFor(hard ? index + 1 : index, faction);
  const line = faction.line.filter((id) => roster.includes(id));
  const picked = hard && [...line.filter((id) => hard.includes(id)), ...line.filter((id) => !hard.includes(id))].slice(0, HARD_SQUAD);
  const plan = picked ? line.filter((id) => picked.includes(id)) : line.slice(0, SQUAD_SIZE);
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
        if (b.gold < upgradeCost(cheapest.def, cheapest.level) || !b.upgrade(cheapest)) return;
      } else return;
    }
  };
  if (build) act();
  b.callWave();
  while (b.state === 'playing' && b.time < (endless ? 4000 : 1500)) {
    b.step(1 / 30);
    b.events.length = 0;
    think -= 1 / 30;
    if (build && think <= 0) { think = reaction; act(); }
  }
  return b;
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

export function checkChapters(faction: Faction, from: number, to: number): void {
  for (let i = from; i < to; i++) {
    test(`${faction.name}, ${faction.chapters[i].name}: chơi khéo thì thắng, bỏ mặc thì thua`, () => {
      const good = playChapter(i, 1, { faction });
      expect(good.state).toBe('won');
      expect(good.stars).toBeGreaterThanOrEqual(2);
      expect(playChapter(i, 1, { faction, build: false }).state).toBe('lost');
    }, 30_000);
  }
}
