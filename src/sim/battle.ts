import type { BossAbility, Chapter, EnemyDef, Group, UnitDef } from '../data/types';
import { BONDS, UNIT_BY_ID, type Bond } from '../data/units';
import { factionOf } from '../data/factions';
import { NO_PERKS, type Perks } from '../data/upgrades';
import { BRANCHES, FORK_LEVEL, branched } from '../data/branches';
import { ENEMY_BY_ID } from '../data/enemies';
import { PHASES, type Phase } from '../data/phases';
import { BOSS_EVERY, BOSS_LEAK_CAP, ENDLESS_GOLD, MAX_OVERLAP, REPAIR, endlessAtk, endlessBossAtk, endlessBossHp, endlessHp, endlessWave } from './endless';
import { Lane } from './lane';
import { SKILLS } from './skills';

export const COLS = 16;
export const ROWS = 9;
export const STEP = 1 / 60;
export const MAX_CITY = 20;
const RETREAT_TIME = 14;
/** Phần sát thương lan sang mỗi tên bị xích chung. */
const LINK_SHARE = 0.2;
/** Sát thương cộng thêm cho mỗi lần Khương Duy tung chiêu, và số lần tối đa. */
const DRIVE = 0.06;
export const DRIVE_MAX = 9;
/** Lúc gượng đánh: mạnh thêm bấy nhiêu, được chữa tới mức này thì khỏi lui. */
const STAND_ATK = 0.6;
const STAND_SAVED = 0.4;
/** Nhiều liên kết cộng lại cũng chỉ rút ngắn được tới chừng này. */
const HASTE_CAP = 0.6;
const WAVE_GAP = 16;
/** Trùm đổi thế thì đứng lại bấy nhiêu giây, không ai đánh được, rồi cứ mỗi nhịp tung một chiêu. */
const TURN_TIME = 1;
const TURN_BEAT = 0.5;
/** Yên tĩnh bấy nhiêu giây thì coi như hết giao chiến. */
const CALM_TIME = 2;

export interface Unit {
  uid: number;
  /** Hướng đã chọn khi rẽ nhánh. */
  path?: 0 | 1;
  def: UnitDef;
  c: number;
  r: number;
  x: number;
  y: number;
  level: number;
  hp: number;
  maxHp: number;
  cd: number;
  skillCd: number;
  /** > 0: đang rút lui, còn bấy nhiêu giây nữa thì trở lại. */
  down: number;
  stun: number;
  atkBuff: number;
  atkBuffUntil: number;
  speedBuff: number;
  speedBuffUntil: number;
  invulnUntil: number;
  /** Giảm sát thương nhận vào, 0..1. */
  guard: number;
  guardUntil: number;
  extraBlock: number;
  extraBlockUntil: number;
  incomeCd: number;
  /** Đợt quân lúc ra trận, để tính tướng càng đánh càng mạnh. */
  joined: number;
  lastHurt: number;
  lastAttack: number;
  facing: 1 | -1;
  spent: number;
  /** Đã gượng dậy một lần từ lúc ra trận hoặc trở lại. */
  stood: boolean;
  /** > 0: đang gượng đánh tới thời điểm này. */
  standUntil: number;
  /** Số lần đã mạnh thêm nhờ tuyệt kỹ. */
  drive: number;
  blocking: number;
}

/** Công của một tướng hay một loại lính trong cả trận. */
export interface Tally {
  /** Sát thương thật sự lấy đi, không tính phần thừa của đòn kết liễu. */
  damage: number;
  healed: number;
  kills: number;
  /** Số địch khác nhau đã chặn lại. */
  held: number;
  /** Sát thương đã chịu. */
  taken: number;
}

export interface Enemy {
  uid: number;
  /** Đợt mà tên địch này thuộc về. */
  wave: number;
  def: EnemyDef;
  lane: Lane;
  d: number;
  x: number;
  y: number;
  /** Lệch sang bên cho đỡ chồng hình. */
  off: number;
  hp: number;
  maxHp: number;
  atk: number;
  shield: number;
  cd: number;
  stun: number;
  charm: number;
  slow: number;
  slowUntil: number;
  haste: number;
  hasteUntil: number;
  burn: number;
  burnUntil: number;
  /** Ai đốt, ai đánh độc: để tính công. */
  burnBy: Unit | null;
  poisonBy: Unit | null;
  /** Phần sát thương phải chịu thêm. */
  weak: number;
  weakUntil: number;
  /** Bị xích chung: đánh một tên thì cả nhóm cùng chịu. */
  linkUntil: number;
  poison: number;
  poisonUntil: number;
  blocker: Unit | null;
  /** Mức nhanh thêm nhờ tiếng trống. */
  drum: number;
  drumUntil: number;
  slips: number;
  /** Người chặn vừa bị lách qua. */
  passed: Unit | null;
  abilityCd: number[];
  /** Trùm đã đổi thế, và đứng yên để đổi từ lúc nào tới lúc nào. */
  turned: boolean;
  turnAt: number;
  turnUntil: number;
  /** Số chiêu đã tung trong lúc đổi thế. */
  casts: number;
  lastAttack: number;
  facing: 1 | -1;
  moving: boolean;
  dead: boolean;
}

export type ShotKind = 'arrow' | 'fireArrow' | 'fire' | 'petal' | 'ice' | 'poison' | 'enemyArrow' | 'bigArrow';
export interface Shot {
  kind: ShotKind;
  x: number;
  y: number;
  tx: number;
  ty: number;
  target: Enemy | Unit | null;
  t: number;
  dur: number;
  land: (s: Shot) => void;
}

export type BattleEvent =
  | { k: 'hit'; x: number; y: number; amount: number; crit: boolean; magic: boolean }
  | { k: 'swing'; x: number; y: number; tx: number; ty: number; r: number; wide: boolean }
  | { k: 'ring'; x: number; y: number; r: number; color: string }
  | { k: 'bolt'; pts: [number, number][]; color: string }
  | { k: 'fire'; x: number; y: number; r: number }
  | { k: 'poison'; x: number; y: number; r: number }
  | { k: 'heal'; x: number; y: number }
  | { k: 'frost'; x: number; y: number; r: number }
  | { k: 'income'; x: number; y: number; amount: number }
  | { k: 'move'; unit: Unit }
  | { k: 'shoot'; kind: ShotKind }
  | { k: 'die'; x: number; y: number; reward: number; boss: boolean }
  | { k: 'leak'; loss: number }
  | { k: 'skill'; unit: Unit }
  | { k: 'shout'; x: number; y: number; text: string }
  | { k: 'boss'; def: EnemyDef }
  | { k: 'phase'; enemy: Enemy; phase: Phase }
  | { k: 'wave'; n: number }
  | { k: 'repair'; amount: number }
  | { k: 'down'; unit: Unit }
  | { k: 'back'; unit: Unit }
  | { k: 'bond'; bond: Bond }
  | { k: 'end'; won: boolean };

export interface DamageOpts { magic?: boolean; pierce?: boolean; crit?: boolean; linked?: boolean }

interface Spawn { t: number; type: string; lane: number; wave: number }

/** Điều riêng của từng kiểu trận, phần lớn là của thử thách ngày. */
export interface Twist {
  /** Tướng được rẽ nhánh khi nâng cấp. */
  forks?: boolean;
  /** Nguồn ngẫu nhiên chỉ dùng để sinh đợt quân, để ai cũng gặp cùng những đợt đó. */
  waves?: () => number;
  /** Máu địch nhân lên bấy nhiêu lần. */
  foeHp?: number;
  /** Loại lính địch này đổi thành loại khác. */
  swap?: Record<string, string>;
  /** Liên kết chỉ có trong trận này. */
  bonds?: Bond[];
}

export const levelAtk = (l: number) => 1 + 0.35 * (l - 1);
export const levelHp = (l: number) => 1 + 0.3 * (l - 1);
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

export function upgradeCost(def: UnitDef, level: number): number {
  return Math.round((def.cost * (0.5 + 0.25 * (level - 1))) / 5) * 5;
}

/** Bộ sinh số ngẫu nhiên có hạt giống, để test lặp lại được. */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Battle {
  readonly lanes: Lane[];
  readonly road = new Set<string>();
  readonly city: [number, number];

  time = 0;
  gold: number;
  /** Độ bền lúc đầu trận, đã tính nâng cấp. */
  readonly maxCity: number;
  cityHp: number;
  /** Ghi lại cho thành tựu: ai đã ra trận, liên kết nào đã kích hoạt, tướng nào từng phải rút lui. */
  readonly used = new Set<string>();
  readonly allied = new Set<string>();
  readonly fallen = new Set<string>();
  /** Công của từng người, theo mã tướng, để tổng kết sau trận. */
  readonly tallies = new Map<string, Tally>();
  /** Số đợt đã gọi ra. */
  wave = 0;
  /** Thời điểm đợt kế tiếp tự đến; null khi chưa bắt đầu hoặc đã hết đợt. */
  nextAt: number | null = null;
  state: 'playing' | 'won' | 'lost' = 'playing';
  autoSkill = false;

  units: Unit[] = [];
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  bonds: Bond[] = [];
  events: BattleEvent[] = [];

  /** Quân của đợt sắp tới, để giao diện báo trước. */
  upcoming: Group[] = [];

  /** Trùm của trận này đổi cách đánh thế nào, nếu có. */
  readonly phase?: Phase;

  /** Người đang ra đòn, để biết công thuộc về ai. */
  private actor: Unit | null = null;
  /** Đòn đang ra là tuyệt kỹ. */
  private casting = false;
  private readonly seen = new Set<string>();
  private spawns: Spawn[] = [];
  private uid = 1;

  constructor(readonly chapter: Chapter, readonly rng: () => number = Math.random, readonly endless = false, readonly perks: Perks = NO_PERKS, private readonly twist: Twist = {}) {
    this.gold = (endless ? ENDLESS_GOLD : chapter.gold) + perks.gold;
    this.cityHp = this.maxCity = MAX_CITY + perks.city;
    if (!endless) this.phase = PHASES[chapter.id];
    this.lanes = chapter.lanes.map((l) => new Lane(l));
    for (const lane of this.lanes) for (const [c, r] of lane.tiles()) this.road.add(`${c},${r}`);
    this.city = chapter.lanes[0][chapter.lanes[0].length - 1];
    this.planNext();
  }

  // ---------- Xây dựng đội hình ----------

  inCity(c: number, r: number): boolean {
    return c >= this.city[0] && c <= this.city[0] + 1 && Math.abs(r - this.city[1]) <= 1;
  }

  isRoad(c: number, r: number): boolean {
    return this.road.has(`${c},${r}`) && !this.inCity(c, r);
  }

  unitAt(c: number, r: number): Unit | undefined {
    return this.units.find((u) => u.c === c && u.r === r);
  }

  tileFits(def: UnitDef, c: number, r: number): boolean {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS || this.inCity(c, r) || this.unitAt(c, r)) return false;
    if (def.role === 'melee') return this.isRoad(c, r);
    return !this.isRoad(c, r) && this.chapter.tiles[r][c] === '.';
  }

  count(id: string): number {
    return this.units.filter((u) => u.def.id === id).length;
  }

  /** Trả về lý do không đặt được, hoặc null nếu đặt được. */
  whyNot(def: UnitDef, c: number, r: number): string | null {
    if (this.count(def.id) >= def.limit) return def.soldier ? `Chỉ được ${def.limit} đội ${def.name}.` : `${def.name} đã ra trận.`;
    if (this.gold < def.cost) return `Thiếu ${def.cost - Math.floor(this.gold)} quân lương.`;
    if (!this.tileFits(def, c, r)) {
      return def.role === 'melee' ? `${def.name} đánh cận chiến, hãy đặt trên đường địch đi.` : `${def.name} đứng ngoài đường, hãy chọn ô đất trống.`;
    }
    return null;
  }

  place(id: string, c: number, r: number): Unit | null {
    const def = UNIT_BY_ID[id];
    if (this.whyNot(def, c, r)) return null;
    this.gold -= def.cost;
    const hp = this.hpAt(def, 1);
    const u: Unit = {
      uid: this.uid++, def, c, r, x: c + 0.5, y: r + 0.5, level: 1, hp, maxHp: hp,
      cd: 0.3, skillCd: 5, down: 0, stun: 0, atkBuff: 0, atkBuffUntil: 0, speedBuff: 0, speedBuffUntil: 0,
      invulnUntil: 0, guard: 0, guardUntil: 0, extraBlock: 0, extraBlockUntil: 0,
      incomeCd: def.income?.every ?? 0, joined: this.wave, lastHurt: -99, lastAttack: -99, facing: -1, spent: def.cost, stood: false, standUntil: 0, drive: 0, blocking: 0,
    };
    this.units.push(u);
    this.used.add(id);
    this.tallyOf(id);
    this.refreshBonds();
    return u;
  }

  /** Đang giao chiến: vừa đánh hoặc vừa bị đánh, đang choáng, đang rút lui, hay có địch trong tầm. */
  inCombat(u: Unit): boolean {
    return u.down > 0 || u.stun > 0
      || this.time - u.lastHurt < CALM_TIME || this.time - u.lastAttack < CALM_TIME
      || this.near(u.x, u.y, Math.max(1.2, u.def.range)).length > 0;
  }

  /** Lý do không dời được tướng tới ô đó, hoặc null nếu dời được. */
  whyNotMove(u: Unit, c: number, r: number): string | null {
    if (this.inCombat(u)) return `${u.def.name} đang giao chiến, chưa dời đi được.`;
    if (!this.tileFits(u.def, c, r)) {
      return u.def.role === 'melee' ? `${u.def.name} đánh cận chiến, hãy chọn ô trống trên đường.` : `${u.def.name} đứng ngoài đường, hãy chọn ô đất trống.`;
    }
    return null;
  }

  move(u: Unit, c: number, r: number): boolean {
    if (this.state !== 'playing' || !this.units.includes(u) || this.whyNotMove(u, c, r)) return false;
    u.c = c;
    u.r = r;
    u.x = c + 0.5;
    u.y = r + 0.5;
    // Đứng vào chỗ mới mất một nhịp mới đánh được.
    u.cd = Math.max(u.cd, 0.6);
    this.events.push({ k: 'move', unit: u });
    return true;
  }

  /** Vô tận cho nâng cao hơn, để quân lương luôn có chỗ dùng. */
  maxLevel(def: UnitDef): number {
    return this.endless ? def.maxLevel * 2 : def.maxLevel;
  }

  hpAt(def: UnitDef, level: number): number {
    return def.hp * levelHp(level) * (1 + this.perks.hp);
  }

  /** Lần nâng cấp tới có phải chọn hướng không. */
  atFork(u: Unit): boolean {
    return !!this.twist.forks && u.level === FORK_LEVEL - 1 && u.path === undefined && !!BRANCHES[u.def.id];
  }

  /** Tới chỗ rẽ nhánh thì phải có `pick`, thiếu thì không nâng. */
  upgrade(u: Unit, pick?: 0 | 1): boolean {
    if (u.level >= this.maxLevel(u.def)) return false;
    const fork = this.atFork(u);
    if (fork && pick === undefined) return false;
    const cost = upgradeCost(u.def, u.level);
    if (this.gold < cost) return false;
    this.gold -= cost;
    u.spent += cost;
    u.level++;
    if (fork) {
      u.path = pick;
      u.def = branched(u.def, pick!);
    }
    const max = this.hpAt(u.def, u.level);
    if (u.down <= 0) u.hp += max - u.maxHp;
    u.maxHp = max;
    return true;
  }

  sellValue(u: Unit): number {
    return Math.floor(u.spent * 0.7);
  }

  sell(u: Unit): void {
    this.gold += this.sellValue(u);
    this.units = this.units.filter((o) => o !== u);
    for (const e of this.enemies) if (e.blocker === u) e.blocker = null;
    this.refreshBonds();
  }

  private refreshBonds(): void {
    const before = this.bonds;
    this.bonds = [...BONDS, ...(this.twist.bonds ?? [])].filter((b) => b.members.filter((m) => this.count(m) > 0).length >= b.need);
    for (const b of this.bonds) if (!before.includes(b)) {
      this.allied.add(b.id);
      this.events.push({ k: 'bond', bond: b });
    }
  }

  private bondSum(u: Unit, key: 'atk' | 'speed' | 'haste' | 'guard'): number {
    let s = 0;
    for (const b of this.bonds) if (b.members.includes(u.def.id)) s += b[key] ?? 0;
    return s;
  }

  // ---------- Chỉ số ----------

  auraRange(def: UnitDef): number {
    return def.aura?.range ?? def.range;
  }

  private auraReaches(s: Unit, u: Unit): boolean {
    return s.down <= 0 && dist(s.x, s.y, u.x, u.y) <= this.auraRange(s.def);
  }

  /** Tổng hào quang đang phủ lên tướng này. */
  private auraSum(u: Unit, key: 'atk' | 'speed' | 'guard' | 'haste'): number {
    let sum = 0;
    for (const s of this.units) {
      const a = s.def.aura;
      if (!a?.[key] || !this.auraReaches(s, u)) continue;
      if (s === u && !(a.named && (key === 'guard' || key === 'haste'))) continue;
      sum += a[key]! + a.perLevel * (s.level - 1);
    }
    return sum;
  }

  /** Những gì đang làm tướng này sáng màu: hào quang đặc biệt phủ tới, kể cả của chính người đó, và liên kết có màu. */
  blessings(u: Unit): { name: string; color: string }[] {
    if (u.down > 0) return [];
    const auras = this.units.flatMap((s) => (s.def.aura?.named && this.auraReaches(s, u) ? [s.def.aura.named] : []));
    return [...auras, ...this.bonds.flatMap(({ name, color, members }) => (color && members.includes(u.def.id) ? [{ name, color }] : []))];
  }

  /** Số địch chặn được lúc này. */
  blockOf(u: Unit): number {
    return u.def.block + (u.extraBlockUntil > this.time ? u.extraBlock : 0);
  }

  /** Phần sát thương được giảm. */
  guardOf(u: Unit): number {
    return Math.min(0.75, this.bondSum(u, 'guard') + this.auraSum(u, 'guard') + (u.guardUntil > this.time ? u.guard : 0));
  }

  incomeOf(u: Unit): number {
    const i = u.def.income;
    return i ? i.gold + i.perLevel * (u.level - 1) : 0;
  }

  /** Chỉ kiếm được lương khi trận đã bắt đầu, để không ngồi chờ lấy tiền. */
  earn(u: Unit, amount: number): boolean {
    if (this.wave === 0) return false;
    this.gold += amount;
    this.events.push({ k: 'income', x: u.x, y: u.y, amount });
    return true;
  }

  attackOf(u: Unit): number {
    let mul = 1 + this.bondSum(u, 'atk') + this.auraSum(u, 'atk');
    if (u.def.rage) mul += u.def.rage * (1 - u.hp / u.maxHp);
    if (u.def.growth) mul += u.def.growth * Math.min(10, Math.max(0, this.wave - u.joined));
    mul += DRIVE * u.drive;
    if (u.standUntil) mul += STAND_ATK;
    if (u.atkBuffUntil > this.time) mul += u.atkBuff;
    if (this.casting && this.actor === u) mul *= u.def.skill?.power ?? 1;
    return u.def.atk * levelAtk(u.level) * mul * (1 + this.perks.atk);
  }

  /** Sát thương một đòn thường. */
  hitOf(u: Unit): number {
    return this.attackOf(u) * (u.def.hit ?? 1);
  }

  intervalOf(u: Unit): number {
    let speed = 1 + this.bondSum(u, 'speed') + this.auraSum(u, 'speed') + (u.def.role === 'ranged' ? this.perks.rapid : u.def.role === 'melee' ? this.perks.fury : 0);
    if (u.speedBuffUntil > this.time) speed += u.speedBuff;
    return u.def.interval / speed;
  }

  skillCooldown(u: Unit): number {
    return u.def.skill ? u.def.skill.cooldown * (1 - Math.min(HASTE_CAP, this.bondSum(u, 'haste') + this.perks.haste)) : 0;
  }

  // ---------- Đợt quân ----------

  get totalWaves(): number { return this.endless ? Infinity : this.chapter.waves.length; }

  /** Số đợt đã dọn sạch, tính từ đợt đầu. Gọi dồn nhiều đợt không làm tăng con số này. */
  get cleared(): number {
    let oldest = this.wave + 1;
    for (const s of this.spawns) oldest = Math.min(oldest, s.wave);
    for (const e of this.enemies) if (!e.dead) oldest = Math.min(oldest, e.wave);
    return oldest - 1;
  }

  /** Người chơi có được tự gọi đợt kế tiếp lúc này không. */
  get canCall(): boolean {
    if (this.state !== 'playing' || this.wave >= this.totalWaves) return false;
    return !this.endless || this.wave - this.cleared < MAX_OVERLAP;
  }

  private planNext(): void {
    if (!this.endless) {
      this.upcoming = this.chapter.waves[this.wave] ?? [];
      return;
    }
    const { waves = this.rng, swap = {} } = this.twist;
    this.upcoming = endlessWave(this.wave + 1, this.lanes.length, waves, factionOf(this.chapter).endlessBosses).map((g) => ({ ...g, type: swap[g.type] ?? g.type }));
  }

  private hpScale(wave: number): number {
    return this.endless ? endlessHp(wave) : this.chapter.hpMul;
  }

  private atkScale(wave: number, boss = false): number {
    return this.endless ? (boss ? endlessBossAtk : endlessAtk)(wave) : this.chapter.atkMul;
  }

  /** Gọi sớm được thưởng quân lương theo số giây còn lại. */
  earlyBonus(): number {
    return this.nextAt === null ? 0 : Math.max(0, Math.ceil((this.nextAt - this.time) * 1.5));
  }

  callWave(): boolean {
    if (!this.canCall) return false;
    this.startWave();
    return true;
  }

  private startWave(): void {
    this.gold += this.earlyBonus();
    if (this.wave > 0) this.gold += 35 + this.wave * 10 + this.perks.income;
    let last = 0;
    for (const g of this.upcoming) {
      for (let i = 0; i < g.n; i++) {
        const at = g.at + i * g.gap;
        last = Math.max(last, at);
        this.spawns.push({ t: this.time + at, type: g.type, lane: g.lane, wave: this.wave + 1 });
      }
    }
    this.wave++;
    this.nextAt = this.wave < this.totalWaves ? this.time + last + WAVE_GAP : null;
    this.events.push({ k: 'wave', n: this.wave });
    if (this.endless && this.wave > 1 && this.wave % BOSS_EVERY === 1 && this.cityHp < this.maxCity) {
      const amount = Math.min(REPAIR, this.maxCity - this.cityHp);
      this.cityHp += amount;
      this.events.push({ k: 'repair', amount });
    }
    this.planNext();
  }

  spawnEnemy(type: string, lane: Lane, d = 0, wave = Math.max(1, this.wave)): Enemy {
    const def = ENEMY_BY_ID[type];
    const growth = def.boss || this.endless ? 1 : 1 + 0.07 * Math.max(0, this.wave - 1);
    const hp = def.hp * (this.endless && def.boss ? endlessBossHp(wave) : this.hpScale(wave)) * growth * (this.twist.foeHp ?? 1);
    const p = lane.at(d);
    const e: Enemy = {
      uid: this.uid++, wave, def, lane, d, x: p.x, y: p.y, off: def.boss ? 0 : (this.rng() - 0.5) * 0.44,
      hp, maxHp: hp, atk: def.atk * this.atkScale(wave, def.boss), shield: 0, cd: 0.5, stun: 0, charm: 0,
      slow: 0, slowUntil: 0, haste: 0, hasteUntil: 0, burn: 0, burnUntil: 0, burnBy: null, poisonBy: null, weak: 0, weakUntil: 0, linkUntil: 0, poison: 0, poisonUntil: 0, blocker: null,
      drum: 0, drumUntil: 0, slips: def.slips ?? 0, passed: null,
      abilityCd: (def.abilities ?? []).map((a) => a.every * 0.6), turned: false, turnAt: 0, turnUntil: 0, casts: 0, lastAttack: -99, facing: 1, moving: true, dead: false,
    };
    this.enemies.push(e);
    if (def.boss) this.events.push({ k: 'boss', def });
    return e;
  }

  // ---------- Tính công ----------

  private tallyOf(id: string): Tally {
    let t = this.tallies.get(id);
    if (!t) this.tallies.set(id, t = { damage: 0, healed: 0, kills: 0, held: 0, taken: 0 });
    return t;
  }

  private credit(u: Unit | null, key: keyof Tally, amount: number): void {
    if (u && amount > 0) this.tallyOf(u.def.id)[key] += amount;
  }

  /** Mọi thứ xảy ra trong `fn` là công của tướng này. */
  private as<T>(u: Unit | null, fn: () => T, casting = false): T {
    const before = this.actor, was = this.casting;
    this.actor = u;
    this.casting = casting;
    try { return fn(); } finally { this.actor = before; this.casting = was; }
  }

  // ---------- Sát thương ----------

  hurtEnemy(e: Enemy, amount: number, o: DamageOpts = {}): void {
    if (e.dead || this.turning(e)) return;
    let v = o.magic || o.pierce ? amount : (amount * 100) / (100 + e.def.armor);
    if (e.weakUntil > this.time) v *= 1 + e.weak;
    if (e.def.boss && !o.linked) v *= 1 + (this.actor?.def.vsBoss ?? 0);
    this.events.push({ k: 'hit', x: e.x, y: e.y, amount: v, crit: !!o.crit, magic: !!o.magic });
    let dealt = 0;
    if (e.shield > 0) {
      dealt = Math.min(e.shield, v);
      e.shield -= dealt;
      v -= dealt;
    }
    const had = Math.max(0, e.hp);
    e.hp -= v;
    if (e.linkUntil > this.time && !o.linked) {
      for (const x of this.enemies) if (x !== e && x.linkUntil > this.time) this.hurtEnemy(x, v * LINK_SHARE, { magic: true, linked: true });
    }
    const turned = this.turn(e);
    this.credit(this.actor, 'damage', dealt + had - Math.max(0, e.hp));
    if (!turned && e.hp <= 0) this.fell(e);
  }

  /** Trùm đang đổi thế: đứng yên, không ai đánh được. */
  turning(e: Enemy): boolean {
    return e.turnUntil > this.time;
  }

  /** Trùm này sẽ còn đổi thế khi máu xuống tới mức đã định. */
  willTurn(e: Enemy): boolean {
    return !!this.phase && !e.turned && e.def.id === this.phase.boss;
  }

  /** Vừa xuống tới mức máu đã định thì đổi thế, dù đòn cuối mạnh tới đâu cũng dừng ở mức ấy. */
  private turn(e: Enemy): boolean {
    if (!this.willTurn(e) || e.hp > e.maxHp * this.phase!.at) return false;
    const { at, cast, next } = this.phase!;
    e.hp = Math.max(1, e.maxHp * at);
    e.turned = true;
    e.turnAt = this.time;
    e.turnUntil = this.time + TURN_TIME + TURN_BEAT * cast.length;
    e.def = next;
    e.atk = next.atk * this.atkScale(e.wave, true);
    e.abilityCd = next.abilities!.map((a) => a.every * 0.6);
    // Rũ sạch mọi thứ đang bám trên người.
    e.stun = e.charm = e.slowUntil = e.burnUntil = e.poisonUntil = e.weakUntil = e.linkUntil = 0;
    this.events.push({ k: 'phase', enemy: e, phase: this.phase! });
    return true;
  }

  private stepTurn(e: Enemy): void {
    const { at, cast, heal } = this.phase!;
    e.moving = false;
    e.stun = e.charm = 0;
    if (heal) e.hp = Math.max(e.hp, e.maxHp * (at + (heal - at) * Math.min(1, (this.time - e.turnAt) / TURN_TIME)));
    if (e.casts < cast.length && this.time >= e.turnAt + TURN_TIME + TURN_BEAT * e.casts) this.bossAct(e, cast[e.casts++]);
  }

  private fell(e: Enemy): void {
    e.dead = true;
    this.credit(this.actor, 'kills', 1);
    this.gold += e.def.reward;
    this.events.push({ k: 'die', x: e.x, y: e.y, reward: e.def.reward, boss: !!e.def.boss });
    const { burst } = e.def;
    if (!burst) return;
    this.events.push({ k: 'fire', x: e.x, y: e.y, r: burst.radius });
    for (const u of this.units) if (dist(u.x, u.y, e.x, e.y) <= burst.radius) this.hurtUnit(u, burst.dmg * this.atkScale(e.wave));
  }

  hurtUnit(u: Unit, amount: number, shared = false): void {
    if (u.down > 0 || u.invulnUntil > this.time) return;
    if (!shared) {
      const g = this.units.find((o) => o !== u && o.def.cover && o.down <= 0 && o.hp > o.maxHp * 0.25 && dist(o.x, o.y, u.x, u.y) <= o.def.cover.range);
      if (g) {
        const part = amount * g.def.cover!.part;
        amount -= part;
        this.hurtUnit(g, part, true);
      }
    }
    const loss = amount * (1 - this.guardOf(u));
    this.credit(u, 'taken', Math.min(loss, u.hp));
    u.hp -= loss;
    u.lastHurt = this.time;
    if (u.hp > 0) return;
    if (u.def.lastStand && !u.stood) {
      u.stood = true;
      u.hp = 1;
      u.standUntil = u.invulnUntil = this.time + u.def.lastStand;
      this.events.push({ k: 'shout', x: u.x, y: u.y, text: 'Quyết tử!' });
      return;
    }
    this.retreat(u);
  }

  /** Người rút lui bao lâu thì trở lại. */
  get retreatTime(): number { return RETREAT_TIME - this.perks.retreat; }
  retreatOf(u: Unit): number { return this.retreatTime * (u.def.comeback ?? 1); }

  private retreat(u: Unit): void {
    u.hp = 0;
    u.standUntil = 0;
    u.down = this.retreatOf(u);
    if (!u.def.soldier) this.fallen.add(u.def.id);
    this.events.push({ k: 'down', unit: u });
  }

  healUnit(u: Unit, amount: number): void {
    if (u.down > 0 || u.hp >= u.maxHp) return;
    this.credit(this.actor, 'healed', Math.min(amount, u.maxHp - u.hp));
    u.hp = Math.min(u.maxHp, u.hp + amount);
    this.events.push({ k: 'heal', x: u.x, y: u.y });
  }

  revive(u: Unit, frac: number): void {
    if (u.down <= 0) return;
    u.down = 0;
    u.hp = u.maxHp * frac;
    this.credit(this.actor, 'healed', u.hp);
    u.stun = 0;
    u.stood = false;
    this.events.push({ k: 'back', unit: u });
  }

  slowEnemy(e: Enemy, slow: number, dur: number): void {
    // Giữ mức chậm mạnh nhất đang còn hiệu lực.
    const on = e.slowUntil > this.time;
    if (on && e.slow > slow) return;
    // Cùng mức thì giữ hạn dài hơn, để vùng múa không cắt ngắn phép làm chậm.
    e.slowUntil = on && e.slow === slow ? Math.max(e.slowUntil, this.time + dur) : this.time + dur;
    e.slow = slow;
  }

  /** Chủ tướng địch chỉ choáng nửa thời gian. */
  stunEnemy(e: Enemy, sec: number): void {
    e.stun = Math.max(e.stun, e.def.boss ? sec / 2 : sec);
  }

  burnEnemy(e: Enemy, dps: number, dur: number): void {
    if (e.burnUntil > this.time && e.burn > dps) return;
    e.burn = dps;
    e.burnBy = this.actor;
    e.burnUntil = this.time + dur;
  }

  /** Độc cộng dồn sau mỗi lần trúng, khác với lửa chỉ giữ mức mạnh nhất. */
  poisonEnemy(e: Enemy, dps: number, cap: number, dur: number): void {
    e.poison = Math.min(cap, (e.poisonUntil > this.time ? e.poison : 0) + dps);
    e.poisonUntil = this.time + dur;
    e.poisonBy = this.actor;
  }

  /** Đẩy lùi dọc đường; người chặn mất dấu nó. */
  pushEnemy(e: Enemy, by: number): void {
    if (e.dead || e.def.unblockable || this.turning(e)) return;
    e.blocker = null;
    this.moveEnemy(e, -(e.def.boss ? by / 2 : by));
  }

  near(x: number, y: number, r: number): Enemy[] {
    return this.enemies.filter((e) => !e.dead && dist(e.x, e.y, x, y) <= r);
  }

  // ---------- Vòng lặp ----------

  step(dt = STEP): void {
    if (this.state !== 'playing') return;
    this.time += dt;
    this.stepWaves();
    for (const u of this.units) this.stepUnit(u, dt);
    this.stepShots(dt);
    for (const e of [...this.enemies]) if (!e.dead) this.stepEnemy(e, dt);
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (this.cityHp <= 0) this.finish(false);
    else if (this.wave >= this.totalWaves && !this.spawns.length && !this.enemies.length) this.finish(true);
  }

  private finish(won: boolean): void {
    this.state = won ? 'won' : 'lost';
    this.events.push({ k: 'end', won });
  }

  /** Mốc sao tính theo độ bền gốc, nên thành được đắp thêm thì dễ lấy ba sao hơn. */
  get stars(): number {
    if (this.state !== 'won') return 0;
    return this.cityHp >= MAX_CITY * 0.9 ? 3 : this.cityHp >= MAX_CITY * 0.5 ? 2 : 1;
  }

  private stepWaves(): void {
    if (this.spawns.length) {
      const due = this.spawns.filter((s) => s.t <= this.time);
      if (due.length) {
        this.spawns = this.spawns.filter((s) => s.t > this.time);
        for (const s of due) this.spawnEnemy(s.type, this.lanes[s.lane], 0, s.wave);
      }
    }
    if (this.nextAt === null) return;
    if (!this.spawns.length && !this.enemies.length) this.nextAt = Math.min(this.nextAt, this.time + 6);
    if (this.time >= this.nextAt) this.startWave();
  }

  private stepUnit(u: Unit, dt: number): void {
    if (u.down > 0) {
      u.down -= dt;
      if (u.down <= 0) {
        u.down = 0.001;
        this.revive(u, 0.6);
      }
      return;
    }
    if (u.standUntil && this.time >= u.standUntil) {
      if (u.hp < u.maxHp * STAND_SAVED) return this.retreat(u);
      u.standUntil = 0;
    }
    if (u.skillCd > 0) u.skillCd -= dt * (1 + this.auraSum(u, 'haste'));
    if (u.stun > 0) {
      u.stun -= dt;
      return;
    }
    if (this.time - u.lastHurt > 4 && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.03 * dt);

    if (u.def.income && this.wave > 0) {
      u.incomeCd -= dt;
      if (u.incomeCd <= 0) {
        u.incomeCd += u.def.income.every;
        this.earn(u, this.incomeOf(u));
      }
    }

    const slow = u.def.aura?.slow;
    if (slow) {
      for (const e of this.near(u.x, u.y, this.auraRange(u.def))) {
        const s = slow + u.def.aura!.perLevel * (u.level - 1);
        this.slowEnemy(e, e.def.boss ? s / 2 : s, 0.2);
      }
    }
    if (this.autoSkill && u.def.skill && u.skillCd <= 0 && this.skillWorthIt(u)) this.castSkill(u);

    u.cd -= dt;
    if (u.cd <= 0 && this.as(u, () => this.attack(u))) {
      u.cd = this.intervalOf(u);
      u.lastAttack = this.time;
    }
  }

  private pickTargets(u: Unit, n: number): Enemy[] {
    const list = this.near(u.x, u.y, u.def.range);
    if (u.def.targetStrongest) list.sort((a, b) => b.hp - a.hp);
    else {
      const key = (e: Enemy) => (e.blocker === u || (u.def.backline && (e.def.healPerSec || e.def.drum)) ? -1000 : 0) + e.lane.len - e.d;
      list.sort((a, b) => key(a) - key(b));
    }
    return list.slice(0, n);
  }

  private attack(u: Unit): boolean {
    const { attack: kind } = u.def;
    if (kind === 'none') return false;
    if (kind === 'heal') return this.mend(u, this.attackOf(u));
    const mended = !!u.def.mend && this.mend(u, this.attackOf(u) * u.def.mend);

    const most = u.def.targets ?? (kind === 'cleave' ? 6 : kind === 'multi' || kind === 'mirror' || kind === 'lightning' ? 3 : kind === 'chain' ? 2 : 1);
    const targets = this.pickTargets(u, kind === 'lightning' ? 1 : most);
    if (!targets.length) return mended;
    const first = targets[0];
    if (Math.abs(first.x - u.x) > 0.05) u.facing = first.x > u.x ? 1 : -1;
    const atk = this.hitOf(u);

    switch (kind) {
      case 'slash':
      case 'cleave':
        this.events.push({ k: 'swing', x: u.x, y: u.y, tx: first.x, ty: first.y, r: u.def.range, wide: kind === 'cleave' });
        for (const e of targets) this.strike(u, e, atk);
        break;
      case 'arrow':
      case 'multi':
        for (const e of targets) this.shoot(u.def.onHit?.burn ? 'fireArrow' : 'arrow', u, e, 0, () => this.strike(u, e, atk));
        break;
      case 'petal':
        for (const e of targets) this.shoot('petal', u, e, 0, () => this.hurtEnemy(e, atk, { magic: true }));
        break;
      case 'fire':
        this.shoot('fire', u, first, 0.25, (s) => {
          const r = u.def.blast ?? 1;
          this.events.push({ k: 'fire', x: s.tx, y: s.ty, r });
          for (const e of this.near(s.tx, s.ty, r)) {
            this.hurtEnemy(e, atk, { magic: true });
            this.burnEnemy(e, atk * 0.35, 3);
            this.chill(u, e);
          }
        });
        break;
      case 'ice':
        this.shoot('ice', u, first, 0.1, (s) => {
          const r = u.def.blast ?? 0.9;
          this.events.push({ k: 'frost', x: s.tx, y: s.ty, r });
          for (const e of this.near(s.tx, s.ty, r)) {
            this.hurtEnemy(e, atk, { magic: true });
            this.slowEnemy(e, e.def.boss ? 0.18 : 0.35, 2);
          }
        });
        break;
      case 'poison':
        this.shoot('poison', u, first, 0.15, (s) => {
          const r = u.def.blast ?? 0.8;
          this.events.push({ k: 'poison', x: s.tx, y: s.ty, r });
          for (const e of this.near(s.tx, s.ty, r)) {
            this.hurtEnemy(e, atk, { magic: true });
            this.poisonEnemy(e, atk * 0.25, atk, 4);
          }
        });
        break;
      case 'chain':
        this.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], ...targets.map((e) => [e.x, e.y - 0.3] as [number, number])], color: '#ffc27a' });
        for (const e of targets) {
          this.hurtEnemy(e, atk, { magic: true });
          this.slowEnemy(e, e.def.boss ? 0.1 : 0.2, 1.5);
        }
        break;
      case 'mirror':
        for (const e of targets) {
          this.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], [e.x, e.y - 0.3]], color: '#a8f0ea' });
          this.hurtEnemy(e, atk, { magic: true });
          this.chill(u, e);
        }
        break;
      case 'lightning': {
        const chain: Enemy[] = [first];
        while (chain.length < most) {
          const from = chain[chain.length - 1];
          const next = this.near(from.x, from.y, 1.8).find((e) => !chain.includes(e));
          if (!next) break;
          chain.push(next);
        }
        this.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], ...chain.map((e) => [e.x, e.y - 0.3] as [number, number])], color: '#d8f3ff' });
        chain.forEach((e, i) => {
          this.hurtEnemy(e, atk * (1 - i * 0.2), { magic: true });
          this.chill(u, e);
        });
        break;
      }
    }
    return true;
  }

  /** Chữa cho người bị thương nặng nhất trong tầm. Không ai cần thì trả về false. */
  private mend(u: Unit, amount: number): boolean {
    const hurt = this.units
      .filter((o) => o.down <= 0 && o.hp < o.maxHp * 0.97 && dist(o.x, o.y, u.x, u.y) <= u.def.range)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!hurt) return false;
    this.healUnit(hurt, amount);
    return true;
  }

  /** Phép của mưu sĩ làm chậm; chủ tướng chỉ chịu một nửa. */
  private chill(u: Unit, e: Enemy): void {
    const s = u.def.onHit?.slow;
    if (s) this.slowEnemy(e, e.def.boss ? s / 2 : s, 2);
  }

  /** Một đòn thường của tướng, tính chí mạng và khắc chế. */
  strike(u: Unit, e: Enemy, amount: number): void {
    const crit = !!u.def.crit && this.rng() < u.def.crit;
    let v = crit ? amount * 2 : amount;
    if (u.def.bonusVs?.type === (e.def.kind ?? e.def.id)) v *= u.def.bonusVs.mul;
    const { lifesteal, onHit, loot, pierce, execute } = u.def;
    const alive = !e.dead;
    this.hurtEnemy(e, v, { pierce, crit });
    if (lifesteal && u.down <= 0) {
      this.credit(this.actor, 'healed', Math.min(v * lifesteal, u.maxHp - u.hp));
      u.hp = Math.min(u.maxHp, u.hp + v * lifesteal);
    }
    if (execute && !e.dead && !e.def.boss && e.hp < e.maxHp * execute) {
      this.credit(this.actor, 'damage', e.hp);
      this.fell(e);
    }
    if (e.dead) {
      if (loot && alive) this.gold += loot;
      return;
    }
    if (onHit?.stun && this.rng() < (onHit.chance ?? 1)) this.stunEnemy(e, onHit.stun);
    if (onHit?.burn) this.burnEnemy(e, amount * onHit.burn, 2);
    if (onHit?.push && !e.blocker && this.rng() < (onHit.chance ?? 1)) this.pushEnemy(e, onHit.push);
  }

  shoot(kind: ShotKind, from: { x: number; y: number }, target: Enemy | Unit, extra: number, land: (s: Shot) => void): void {
    const d = dist(from.x, from.y, target.x, target.y);
    const by = this.actor, { casting } = this;
    this.shots.push({ kind, x: from.x, y: from.y - 0.4, tx: target.x, ty: target.y, target, t: 0, dur: 0.06 + d / 11 + extra, land: (s) => this.as(by, () => land(s), casting) });
    this.events.push({ k: 'shoot', kind });
  }

  private stepShots(dt: number): void {
    const flying = this.shots;
    this.shots = [];
    for (const s of flying) {
      s.t += dt;
      if (s.target) {
        s.tx = s.target.x;
        s.ty = s.target.y;
      }
      if (s.t >= s.dur) s.land(s);
      else this.shots.push(s);
    }
  }

  private stepEnemy(e: Enemy, dt: number): void {
    if (this.turning(e)) return this.stepTurn(e);
    const poisoned = e.poisonUntil > this.time;
    if (e.burnUntil > this.time || poisoned) {
      const burn = e.burnUntil > this.time ? e.burn * dt : 0, poison = poisoned ? e.poison * dt : 0;
      const share = Math.min(1, Math.max(0, e.hp) / (burn + poison || 1));
      this.credit(e.burnBy, 'damage', burn * share);
      this.credit(e.poisonBy, 'damage', poison * share);
      e.hp -= burn + poison;
      if (this.turn(e)) return;
      if (e.hp <= 0) {
        this.as(burn >= poison ? e.burnBy : e.poisonBy, () => this.hurtEnemy(e, 1, { magic: true }));
        return;
      }
    }
    if (e.stun > 0) {
      e.stun -= dt;
      e.moving = false;
      return;
    }

    if (e.def.healPerSec) {
      for (const o of this.near(e.x, e.y, 1.6)) {
        if (o !== e && o.poisonUntil <= this.time) o.hp = Math.min(o.maxHp, o.hp + e.def.healPerSec * this.hpScale(e.wave) * dt);
      }
    }
    if (e.def.drum) {
      const { radius, haste } = e.def.drum;
      for (const o of this.near(e.x, e.y, radius)) {
        // Tiếng trống không cộng dồn, và người đánh trống không tự giục mình.
        if (o === e || o.def.drum) continue;
        o.drum = haste;
        o.drumUntil = this.time + 0.2;
      }
    }
    e.def.abilities?.forEach((a, i) => {
      e.abilityCd[i] -= dt;
      if (e.abilityCd[i] <= 0) {
        e.abilityCd[i] = a.every;
        this.bossAct(e, a);
      }
    });

    let speed = e.def.speed * (1 - this.perks.snare);
    if (e.slowUntil > this.time) speed *= 1 - e.slow;
    const drum = e.drumUntil > this.time ? e.drum : 0;
    speed *= 1 + Math.max(drum, e.hasteUntil > this.time ? e.haste : 0);
    e.cd -= dt * (1 + drum);

    if (e.charm > 0) {
      e.charm -= dt;
      e.blocker = null;
      this.moveEnemy(e, -speed * 0.7 * dt);
      return;
    }

    if (e.blocker && (e.blocker.down > 0 || dist(e.x, e.y, e.blocker.x, e.blocker.y) > 0.9)) e.blocker = null;
    if (!e.blocker && !e.def.unblockable) {
      e.blocker = this.findBlocker(e);
      if (e.blocker) {
        // Bị đẩy ra rồi chặn lại vẫn chỉ tính một lần.
        const key = `${e.blocker.def.id},${e.uid}`;
        if (!this.seen.has(key)) this.credit(e.blocker, 'held', 1);
        this.seen.add(key);
      }
      // Ngòi cháy một lúc rồi mới nổ
      if (e.blocker && e.def.burst) e.cd = e.def.interval;
    }

    if (e.blocker) {
      e.moving = false;
      if (e.cd <= 0 && e.def.burst) this.fell(e);
      else if (e.cd <= 0) {
        e.cd = e.def.interval;
        e.lastAttack = this.time;
        if (Math.abs(e.blocker.x - e.x) > 0.05) e.facing = e.blocker.x > e.x ? 1 : -1;
        this.hurtUnit(e.blocker, e.atk);
      }
      return;
    }

    if (e.def.range && e.cd <= 0) {
      const t = this.units
        .filter((u) => u.down <= 0 && dist(u.x, u.y, e.x, e.y) <= e.def.range!)
        .sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
      if (t) {
        e.cd = e.def.interval;
        e.lastAttack = this.time;
        this.shoot('enemyArrow', e, t, 0, () => this.hurtUnit(t, e.atk));
      }
    }
    this.moveEnemy(e, speed * dt);
    if (e.d >= e.lane.len - 0.4) {
      e.dead = true;
      const loss = this.endless ? Math.min(e.def.leak, BOSS_LEAK_CAP) : e.def.leak;
      this.cityHp = Math.max(0, this.cityHp - loss);
      this.events.push({ k: 'leak', loss });
    }
  }

  moveEnemy(e: Enemy, by: number): void {
    e.d = Math.max(0, e.d + by);
    const p = e.lane.at(e.d);
    e.x = p.x - p.dy * e.off;
    e.y = p.y + p.dx * e.off;
    const dir = p.dx * Math.sign(by);
    if (dir) e.facing = dir > 0 ? 1 : -1;
    e.moving = by !== 0;
  }

  private findBlocker(e: Enemy): Unit | null {
    const weight = e.def.blockWeight ?? 1;
    for (const u of this.units) {
      if (!u.def.block || u.down > 0 || u === e.passed || dist(u.x, u.y, e.x, e.y) > 0.55) continue;
      let used = 0;
      for (const o of this.enemies) if (!o.dead && o.blocker === u) used += o.def.blockWeight ?? 1;
      if (used + weight > this.blockOf(u)) continue;
      if (!e.slips) return u;
      e.slips--;
      e.passed = u;
    }
    return null;
  }

  // ---------- Chiêu của chủ tướng địch ----------

  private bossAct(e: Enemy, a: BossAbility): void {
    const mul = this.atkScale(e.wave, true);
    const alive = this.units.filter((u) => u.down <= 0);
    this.events.push({ k: 'shout', x: e.x, y: e.y, text: a.name });
    switch (a.kind) {
      case 'summon':
        for (let i = 0; i < a.n; i++) this.spawnEnemy(a.type, e.lane, Math.max(0, e.d - 0.4 - i * 0.45), e.wave);
        break;
      case 'bolt':
        for (let i = 0; i < a.n && alive.length; i++) {
          const [u] = alive.splice(Math.floor(this.rng() * alive.length), 1);
          this.events.push({ k: 'bolt', pts: [[u.x + 0.3, u.y - 3], [u.x, u.y]], color: '#ffe48a' });
          this.hurtUnit(u, a.dmg * mul);
          if (u.invulnUntil <= this.time) u.stun = Math.max(u.stun, a.stun);
        }
        break;
      case 'shock':
        this.events.push({ k: 'ring', x: e.x, y: e.y, r: a.radius, color: '#ff8a5c' });
        for (const u of alive) {
          if (dist(u.x, u.y, e.x, e.y) > a.radius) continue;
          this.hurtUnit(u, a.dmg * mul);
          if (u.invulnUntil <= this.time) u.stun = Math.max(u.stun, a.stun);
        }
        break;
      case 'rally':
        this.events.push({ k: 'ring', x: e.x, y: e.y, r: 3, color: '#ffe48a' });
        for (const o of this.near(e.x, e.y, 3)) {
          o.haste = a.haste;
          o.hasteUntil = this.time + a.dur;
          // Chủ tướng chỉ tự hồi một phần nhỏ để trận không kéo dài vô tận.
          if (o.poisonUntil <= this.time) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.def.boss ? a.heal * 0.2 : a.heal));
        }
        break;
      case 'shield':
        e.shield = e.maxHp * a.amount;
        break;
    }
  }

  // ---------- Tuyệt kỹ ----------

  castSkill(u: Unit): boolean {
    if (!u.def.skill || u.skillCd > 0 || u.down > 0 || u.stun > 0 || this.state !== 'playing') return false;
    if (!this.as(u, () => SKILLS[u.def.id](this, u), true)) return false;
    u.skillCd = this.skillCooldown(u);
    u.lastAttack = this.time;
    this.events.push({ k: 'skill', unit: u });
    return true;
  }

  /** Có nên tự tung chiêu lúc này không: chiêu cứu chữa đợi có người cần, còn lại thì tung ngay. */
  private skillWorthIt(u: Unit): boolean {
    const hurt = this.units.filter((o) => o.down > 0 || o.hp < o.maxHp * 0.5).length;
    switch (u.def.skill!.auto) {
      case 'heal': return hurt >= 1;
      case 'revive': return this.units.some((o) => o.down > 0 || o.hp < o.maxHp * 0.3);
      case 'always': return true;
      // Chiêu đánh địch: đầy là tung. Không có ai trong tầm thì castSkill tự từ chối và chờ tiếp.
      default: return this.enemies.length > 0;
    }
  }
}
