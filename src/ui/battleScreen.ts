import { ROLE_NAME, type UnitDef } from '../data/types';
import { lookIn, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import { BRANCHES } from '../data/branches';
import { hardExtra, harden, type Mode } from '../data/hard';
import { dayLabel } from '../data/day';
import type { Phase } from '../data/phases';
import { UNIT_BY_ID } from '../data/units';
import { dailySquad, type Daily } from '../sim/daily';
import { debutIn } from '../sim/endless';
import { firstBattleTip } from '../sim/tips';
import { costOf, leagueBattle, leagueSoldiers, type Stage } from '../sim/league';
import { boostText, chapterOf, flee, soldiersOf, trekBattle, win, type Trek } from '../sim/trek';
import { TREK_LENGTH } from '../data/trek';
import { Battle, ROWS, STEP, levelAtk, upgradeCost, type BattleEvent, type Enemy, type Unit } from '../sim/battle';
import { BattleView } from '../render/battleView';
import { enemyLook, portrait, preparePortrait } from '../render/figures';
import { playEvent, playUi, unlockAudio } from '../audio';
import { playMusic } from '../music';
import { musicOn, toggleMusic, toggleSound } from './sound';
import { enlist, fieldedUnits, holdTrek, perksFor, persist, recordDaily, recordEndless, recordFight, recordHard, recordTrek, recordWin, save, setTrek, squadOf, starsLeft, wonHard } from '../save';
import { fill, h, openDialog, setText, starRow } from './dom';
import { dailyScore, streakText } from './dailyDialog';
import { newFeats } from './featDialog';
import { battleReport } from './report';
import { mustChoose } from './squadDialog';
import { canBuyUpgrade, openUpgrades } from './upgradeDialog';
import { tellStory } from './story';
import { leagueOver, recordStage } from './leagueDialog';
import { freshTrek, trekOver } from './trekDialog';
import { CARD_FACE, FOE_FACE, fieldWidth, prepareBattle, rememberField } from './prepare';
import { board, joined, onBoard } from '../cloud/board';
import { hasCloud } from '../cloud/host';
import { DAILY } from '../cloud/rank';
import { myRank, openBoard } from './boardDialog';

export interface BattleExits { map: () => void; play: (index: number, mode: Mode) => void; /** Chọn lại đội hình rồi mới đánh. */ march: (index: number, mode: Mode) => void; /** Thắng một trận viễn chinh: chọn thưởng rồi đi tiếp. */ onward?: (news: HTMLElement | null) => void }

const AURA_ROWS = [['atk', 'Tăng sát thương'], ['speed', 'Tăng tốc đánh'], ['guard', 'Che chở'], ['slow', 'Làm chậm'], ['haste', 'Hồi chiêu nhanh']] as const;

const TURN_FACE = [84, '#6e2b25'] as const;

interface Card { def: UnitDef; el: HTMLButtonElement; sub: HTMLElement; count: HTMLElement }

/** Thử thách ngày là trận vô tận (`mode` là endless) có thêm `daily`. Trận viễn chinh lấy bản đồ từ `trek`, ải Tụ nghĩa lấy từ `league`, `index` không dùng tới. */
export function battleScreen(root: HTMLElement, faction: Faction, index: number, mode: Mode, exits: BattleExits, { daily, trek, league }: { daily?: Daily; trek?: Trek; league?: { stage: Stage; squad: string[] } } = {}): () => void {
  const { chapters } = faction;
  const endless = mode === 'endless', hard = mode === 'hard';
  const chapter = league ? league.stage.chapter : trek ? chapterOf(trek) : hard ? harden(chapters[index]) : chapters[index];
  const battle = league ? leagueBattle(league.stage) : trek ? trekBattle(trek) : new Battle(chapter, Math.random, endless, daily?.perks ?? perksFor(faction, endless), daily?.twist() ?? { forks: true });
  const oldStars = save.stars[chapter.id] ?? 0;
  const hadHard = wonHard(chapter.id);
  const bestNow = () => (daily ? dailyScore(daily.day) : save.best[chapter.id] ?? 0);
  const oldBest = bestNow();
  battle.autoSkill = !save.manual;
  const canvas = h('canvas', { class: 'field' });
  const view = new BattleView(canvas, battle, faction);

  let speed = 1;
  let paused = false;
  let talking = mode === 'story';
  let over = false;

  // ---------- Thanh trên ----------
  const city = h('strong', {});
  const gold = h('strong', {});
  const wave = h('strong', {});
  const record = h('strong', {});
  const preview = h('div', { class: 'preview' });
  const callText = h('span', {});
  const callBonus = h('span', { class: 'call-bonus' });
  const callBtn = h('button', { class: 'btn primary call', onclick: () => battle.callWave() }, callText, callBonus);
  const speedBtn = h('button', { class: 'btn', title: 'Đổi tốc độ', onclick: () => { speed = (speed % 3) + 1; sync(); } });
  const pauseBtn = h('button', { class: 'btn', onclick: () => togglePause() });
  const autoBtn = h('button', { class: 'btn', onclick: () => { battle.autoSkill = !battle.autoSkill; save.manual = !battle.autoSkill; persist(); sync(); } }, 'Tự tung chiêu');
  const soundBtn = h('button', { class: 'btn', onclick: () => { toggleSound(); sync(); } });
  const musicBtn = h('button', { class: 'btn', onclick: () => { toggleMusic(); sync(); } }, 'Nhạc');
  const quit = h('button', { class: 'btn', onclick: () => confirmQuit() }, 'Rời trận');
  const hud = h('header', { class: 'hud' },
    h('div', { class: 'hud-stats' },
      h('span', { class: 'stat city' }, 'Thành ', city),
      h('span', { class: 'stat gold' }, 'Quân lương ', gold),
      h('span', { class: 'stat' }, 'Đợt ', wave),
      endless && h('span', { class: 'stat' }, 'Kỷ lục ', record)),
    h('div', { class: 'hud-next' }, preview, callBtn),
    h('div', { class: 'hud-tools' }, speedBtn, pauseBtn, autoBtn, musicBtn, soundBtn, quit));

  // ---------- Thẻ tướng ----------
  const fielded = league ? [...leagueSoldiers(league.stage, faction), ...league.squad] : trek ? [...soldiersOf(trek), ...trek.squad] : daily ? [...daily.soldiers, ...dailySquad(daily, save.dailySquad)] : fieldedUnits(faction, hard);
  const cards: Card[] = fielded.map((id) => {
    const def = UNIT_BY_ID[id];
    const sub = h('span', { class: 'card-sub' });
    const count = h('span', { class: 'card-count' });
    const el = h('button', { class: `card ${def.role}`, title: `${def.name}: ${def.desc}` },
      h('span', { class: 'card-face' }, portrait(lookIn(faction, def.id), ...CARD_FACE), h('span', { class: 'card-cd' }), count),
      h('span', { class: 'card-name' }, def.name), sub);
    el.addEventListener('pointerdown', (e) => startDrag(e, def));
    el.addEventListener('click', () => { if (!dragged) useCard(def); });
    return { def, el, sub, count };
  });
  const tray = h('div', { class: 'tray', role: 'toolbar', 'aria-label': 'Đội hình' }, ...cards.map((c) => c.el));

  const tip = h('p', { class: 'tip', role: 'status' });
  const banner = h('div', { class: 'banner', 'aria-live': 'polite' });
  const pop = h('aside', { class: 'pop', hidden: true, 'aria-label': 'Tướng đang chọn' });
  const stage = h('div', { class: 'stage' }, h('div', { class: 'mount' }, canvas, tip, banner), pop);
  const screen = h('main', { class: 'battle', style: `--faction:${faction.color};--faction-dark:${faction.dark}` }, hud, stage, tray);
  root.replaceChildren(screen);

  // ---------- Lời nhắc ----------
  const starters = faction.starters.map((id) => UNIT_BY_ID[id]);
  /** Loại lính các bản đồ trước chưa có, theo số thứ tự đợt (từ 0) mà nó ra lần đầu. */
  const strangers = new Map<number, string>();
  if (index > 0) {
    const met = new Set(chapters.slice(0, index).flatMap((c) => c.waves.flat().map((g) => g.type)));
    chapter.waves.forEach((w, i) => w.forEach((g) => {
      if (met.has(g.type) || ENEMY_BY_ID[g.type].boss) return;
      met.add(g.type);
      strangers.set(i, g.type);
    }));
  }
  let moved = false;
  let notice = '';
  let noticeUntil = 0;
  function say(text: string, sec = 2.6): void {
    notice = text;
    noticeUntil = performance.now() + sec * 1000;
  }
  function currentTip(): string {
    if (performance.now() < noticeUntil) return notice;
    if (view.moving) return `Chọn ô mới cho ${view.moving.def.name}.`;
    const p = view.placing;
    if (p) return `${p.name}: ${p.desc} Bấm một ô có khung để đặt.`;
    if (battle.wave > 0 && !over && battle.wave < battle.totalWaves) {
      const id = endless ? debutIn(battle.wave + 1) : strangers.get(battle.wave);
      // Thử thách ngày có thể đã đổi loại lính này thành loại khác.
      const e = id && battle.upcoming.some((g) => g.type === id) && ENEMY_BY_ID[id];
      if (e) return `Đợt tới có ${e.name}: ${e.hint}`;
    }
    if (index === 0 && mode === 'story' && !over) return firstBattleTip(starters, battle, moved);
    return battle.wave === 0 ? 'Bày trận xong thì bấm "Bắt đầu".' : '';
  }

  let bannerTimer = 0;
  function show(sec: number, cls: string, ...parts: HTMLElement[]): void {
    banner.className = `banner show ${cls}`;
    banner.replaceChildren(...parts);
    clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => banner.classList.remove('show'), sec * 1000);
  }
  const announce = (title: string, text: string) => show(2.6, '', h('strong', {}, title), h('span', {}, text));
  /** Trùm đổi thế: trận khựng lại một nhịp để kịp đọc câu trùm nói. */
  let hold = 0;
  function turned(e: Enemy, { name, line, effect, next }: Phase): void {
    hold = 0.8;
    // Trùm ở nửa trên bàn cờ thì bảng nằm nửa dưới, để không che mất.
    show(5, e.y < ROWS / 2 ? 'turn low' : 'turn', portrait(next.look!, ...TURN_FACE),
      h('div', {}, h('strong', {}, name), h('q', {}, line), h('span', {}, effect)));
  }

  // ---------- Đặt tướng ----------
  let dragged = false;
  let dragDef: UnitDef | null = null;
  let dragUnit: Unit | null = null;
  let dragFrom: [number, number] = [0, 0];

  function canField(def: UnitDef): boolean {
    return battle.count(def.id) < def.limit;
  }
  function setPlacing(def: UnitDef | null): void {
    view.placing = def;
    view.moving = null;
    view.hover = null;
    if (def) select(null);
    sync();
  }
  function setMoving(u: Unit | null): void {
    if (u && battle.inCombat(u)) {
      say(`${u.def.name} đang giao chiến, chưa dời đi được.`);
      playUi('deny');
      return;
    }
    view.placing = null;
    view.moving = u;
    view.hover = null;
    if (u) select(null);
    sync();
  }
  function tryMove(tile: [number, number] | null): void {
    const u = view.moving;
    if (!u || !tile) return;
    if (tile[0] === u.c && tile[1] === u.r) return setMoving(null);
    const why = battle.whyNotMove(u, ...tile);
    if (why) {
      say(why);
      playUi('deny');
      if (battle.inCombat(u)) setMoving(null);
      return;
    }
    battle.move(u, ...tile);
    moved = true;
    setMoving(null);
  }
  function useCard(def: UnitDef): void {
    if (over) return;
    if (canField(def)) {
      if (view.placing === def) return setPlacing(null);
      if (battle.gold < def.cost) {
        say(`Thiếu ${def.cost - Math.floor(battle.gold)} quân lương để gọi ${def.name}.`);
        playUi('deny');
        return;
      }
      return setPlacing(def);
    }
    const u = battle.units.find((o) => o.def.id === def.id)!;
    if (def.skill && u.skillCd <= 0 && !paused) {
      cast(u);
      return;
    }
    select(u);
  }
  function cast(u: Unit): void {
    if (battle.castSkill(u)) return;
    playUi('deny');
    if (u.down > 0) say(`${u.def.name} đang rút lui.`);
    else if (u.stun > 0) say(`${u.def.name} đang bị choáng.`);
    else if (u.skillCd > 0) say(`Tuyệt kỹ còn ${Math.ceil(u.skillCd)} giây nữa.`);
    else say(u.def.id === 'lotuc' ? 'Khai chiến rồi mới góp lương được.' : u.def.id === 'chuthai' ? 'Cần có địch ở gần và Chu Thái còn dưới 75% máu.' : u.def.skill?.auto === 'heal' || u.def.skill?.auto === 'revive' ? 'Chưa có ai bị thương.' : 'Không có địch trong tầm.');
  }
  function startDrag(e: PointerEvent, def: UnitDef): void {
    dragged = false;
    if (over || !canField(def) || battle.gold < def.cost) return;
    dragDef = def;
    dragFrom = [e.clientX, e.clientY];
  }
  function tryPlace(tile: [number, number] | null): boolean {
    const def = view.placing;
    if (!def || !tile) return false;
    const why = battle.whyNot(def, ...tile);
    if (why) {
      say(why);
      playUi('deny');
      return false;
    }
    battle.place(def.id, ...tile);
    playUi('place');
    // Lính thường thì cho đặt tiếp luôn.
    if (!def.soldier || !canField(def) || battle.gold < def.cost) setPlacing(null);
    return true;
  }

  const onMove = (e: PointerEvent) => {
    if (dragDef && !dragged && Math.hypot(e.clientX - dragFrom[0], e.clientY - dragFrom[1]) > 12) {
      dragged = true;
      setPlacing(dragDef);
    }
    if (dragUnit && !dragged && Math.hypot(e.clientX - dragFrom[0], e.clientY - dragFrom[1]) > 12) {
      if (battle.inCombat(dragUnit)) {
        setMoving(dragUnit); // báo lý do rồi thôi
        dragUnit = null;
      } else {
        dragged = true;
        setMoving(dragUnit);
      }
    }
    if ((view.placing || view.moving) && (dragged || e.pointerType !== 'touch')) view.hover = view.tileAt(e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent) => {
    if (dragDef && dragged) {
      const tile = view.tileAt(e.clientX, e.clientY);
      if (tile) tryPlace(tile);
      setPlacing(null);
      setTimeout(() => { dragged = false; }, 0);
    }
    if (dragUnit && dragged) {
      tryMove(view.tileAt(e.clientX, e.clientY));
      setMoving(null);
      setTimeout(() => { dragged = false; }, 0);
    }
    dragDef = null;
    dragUnit = null;
  };
  const onCancel = () => {
    if (dragged) setPlacing(null);
    dragDef = null;
    dragUnit = null;
    dragged = false;
  };
  canvas.addEventListener('click', (e) => {
    if (dragged || over) return;
    const tile = view.tileAt(e.clientX, e.clientY);
    if (view.moving) return tryMove(tile);
    if (view.placing) {
      const onUnit = tile && battle.unitAt(...tile);
      if (onUnit) {
        setPlacing(null);
        select(onUnit);
      } else tryPlace(tile);
      return;
    }
    select(unitUnder(tile));
  });
  /** Hình tướng cao hơn một ô: bấm vào đầu vẫn chọn được người. */
  function unitUnder(tile: [number, number] | null): Unit | null {
    return (tile && (battle.unitAt(...tile) ?? battle.unitAt(tile[0], tile[1] + 1))) ?? null;
  }
  canvas.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (over || view.placing || view.moving) return;
    dragUnit = unitUnder(view.tileAt(e.clientX, e.clientY));
    dragFrom = [e.clientX, e.clientY];
  });

  // ---------- Bảng thông tin tướng ----------
  let popKey = '';
  function select(u: Unit | null): void {
    view.selected = u;
    popKey = '';
    renderPop();
  }
  function renderPop(): void {
    const u = view.selected;
    pop.hidden = !u;
    if (!u) return;
    const { def } = u;
    const maxed = u.level >= battle.maxLevel(def);
    const cost = maxed ? 0 : upgradeCost(def, u.level);
    const fork = battle.atFork(u);
    const ways = BRANCHES[def.id];
    const ready = !!def.skill && u.skillCd <= 0 && u.down <= 0;
    const blessed = battle.blessings(u);
    const key = [u.uid, u.level, battle.gold >= cost, ready, Math.ceil(Math.max(0, u.skillCd)), Math.round(battle.attackOf(u)), Math.ceil(u.hp / 10), Math.ceil(u.down), battle.inCombat(u), battle.blockOf(u), battle.intervalOf(u).toFixed(1), battle.guardOf(u).toFixed(2), blessed.map((a) => a.name)].join();
    if (key === popKey) return;
    const focused = (document.activeElement as HTMLElement | null)?.dataset.act;
    popKey = key;

    const row = (label: string, now: string, next?: string) =>
      h('div', {}, h('dt', {}, label), h('dd', {}, now, next && !maxed && !fork && h('span', { class: 'next' }, ` lên ${next}`)));
    const grow = levelAtk(u.level + 1) / levelAtk(u.level);
    const atk = battle.hitOf(u);
    const stats = h('dl', {},
      def.atk > 0 && row(def.attack === 'heal' ? 'Hồi máu' : 'Sát thương', String(Math.round(atk)), String(Math.round(atk * grow))),
      !!def.mend && row('Chữa mỗi đòn', String(Math.round(atk * def.mend)), String(Math.round(atk * grow * def.mend))),
      ...AURA_ROWS.map(([key, label]) => {
        const base = def.aura?.[key];
        const at = (l: number) => `${Math.round((base! + def.aura!.perLevel * (l - 1)) * 100)}%`;
        return !!base && row(label, at(u.level), at(u.level + 1));
      }),
      !!def.income && row('Quân lương', `${battle.incomeOf(u)} mỗi ${def.income.every} giây`),
      battle.guardOf(u) > 0 && row('Được che chở', `giảm ${Math.round(battle.guardOf(u) * 100)}%`),
      row('Máu', u.down > 0 ? `trở lại sau ${Math.ceil(u.down)} giây` : `${Math.ceil(u.hp)}/${Math.round(u.maxHp)}`, u.down > 0 ? undefined : String(Math.round(battle.hpAt(def, u.level + 1)))),
      def.atk > 0 && row('Mỗi đòn', `${battle.intervalOf(u).toFixed(1).replace('.', ',')} giây`),
      def.block > 0 && row('Chặn', `${battle.blockOf(u)} tên`));
    fill(pop,
      h('header', {},
        h('div', {}, h('h3', {}, def.name), h('p', { class: `role ${def.role}` }, `${ROLE_NAME[def.role]}, cấp ${u.level}`), u.path !== undefined && h('p', { class: 'path-name' }, ways[u.path].name),
          ...blessed.map((a) => h('p', { class: 'aura-name', style: `--aura:${a.color}` }, a.name))),
        h('button', { class: 'btn x', 'aria-label': 'Đóng', 'data-act': 'close', onclick: () => select(null) }, '×')),
      // Đặt trên cùng để màn hình thấp không phải cuộn mới thấy.
      fork ? h('div', { class: 'forks' }, h('p', { class: 'fork-ask' }, `Nâng cấp: ${cost}. Chọn một hướng:`), ...ways.map((w, i) => h('button', {
        class: 'btn primary fork', 'data-act': `up${i}`, disabled: battle.gold < cost,
        onclick: () => upgrade(u, i as 0 | 1),
      }, h('strong', {}, w.name), h('span', {}, w.desc)))) : null,
      stats,
      def.skill ? h('p', { class: 'skill-desc' }, def.skill.desc) : null,
      h('div', { class: 'pop-actions' },
        def.skill ? h('button', { class: 'btn skill', 'data-act': 'skill', disabled: !ready, onclick: () => cast(u) }, ready ? def.skill.name : `${def.skill.name} (${Math.ceil(Math.max(u.skillCd, u.down))} giây)`) : null,
        !fork && h('button', {
          class: 'btn primary', 'data-act': 'up', disabled: maxed || battle.gold < cost,
          onclick: () => upgrade(u),
        }, maxed ? 'Đã đạt cấp cao nhất' : `Nâng cấp: ${cost}`),
        h('button', {
          class: 'btn', 'data-act': 'move', disabled: battle.inCombat(u), onclick: () => setMoving(u),
        }, battle.inCombat(u) ? 'Di chuyển (đang giao chiến)' : 'Di chuyển'),
        h('button', {
          class: 'btn', 'data-act': 'sell',
          onclick: () => { battle.sell(u); playUi('sell'); select(null); sync(); },
        }, `Cho lui quân: +${battle.sellValue(u)}`)));
    if (focused) pop.querySelector<HTMLElement>(`[data-act="${focused}"]`)?.focus();
    placePop(u);
  }
  function placePop(u: Unit): void {
    const s = stage.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    const tile = c.width / 16;
    const x = c.left - s.left + u.x * tile;
    const y = c.top - s.top + u.y * tile;
    const right = x + tile * 0.8 + pop.offsetWidth < s.width;
    pop.style.left = `${Math.max(4, right ? x + tile * 0.8 : x - tile * 0.8 - pop.offsetWidth)}px`;
    pop.style.top = `${Math.max(4, Math.min(s.height - pop.offsetHeight - 4, y - pop.offsetHeight / 2))}px`;
  }
  function upgrade(u: Unit, pick?: 0 | 1): void {
    if (battle.upgrade(u, pick)) playUi('upgrade');
    else if (pick === undefined && battle.atFork(u)) say(`${u.def.name} tới lúc chọn hướng. Bấm một trong hai hướng ở bảng thông tin.`);
    else {
      playUi('deny');
      say(u.level >= battle.maxLevel(u.def) ? `${u.def.name} đã đạt cấp cao nhất.` : 'Chưa đủ quân lương để nâng cấp.');
    }
  }

  // ---------- Đồng bộ giao diện ----------
  let previewWave = -1;
  function sync(): void {
    setText(city, `${battle.cityHp}/${battle.maxCity}`);
    city.parentElement!.classList.toggle('danger', battle.cityHp <= 6);
    setText(gold, String(Math.floor(battle.gold)));
    setText(wave, endless ? String(battle.wave) : `${battle.wave}/${battle.totalWaves}`);
    if (endless) {
      // Ghi ngay khi vượt mốc, để đóng trang giữa chừng vẫn giữ được kỷ lục.
      if (daily) recordDaily(daily.day, battle.cleared);
      else recordEndless(chapter.id, battle.cleared);
      setText(record, String(bestNow()));
    }
    if (trek && battle.wave > 0 && !over) holdTrek(battle.cityHp);
    setText(speedBtn, `Tốc độ ${speed}×`);
    setText(pauseBtn, paused ? 'Tiếp tục' : 'Tạm dừng');
    pauseBtn.setAttribute('aria-pressed', String(paused));
    autoBtn.setAttribute('aria-pressed', String(battle.autoSkill));
    setText(soundBtn, save.muted ? 'Bật tiếng' : 'Tắt tiếng');
    musicBtn.setAttribute('aria-pressed', String(musicOn()));
    if (!over) playMusic(battle.wave === 0 ? 'calm' : battle.enemies.some((e) => e.def.boss) ? 'boss' : 'battle');

    const more = battle.wave < battle.totalWaves;
    const crowded = more && !battle.canCall;
    callBtn.disabled = !more || crowded || over;
    const secs = battle.nextAt === null ? 0 : Math.max(0, Math.ceil(battle.nextAt - battle.time));
    setText(callText, !more ? 'Đợt cuối' : battle.wave === 0 ? 'Bắt đầu' : `Gọi đợt ${battle.wave + 1}`);
    setText(callBonus, crowded && !over ? `dọn bớt địch đã, còn ${secs} giây` : more && battle.wave > 0 ? `còn ${secs} giây, thưởng ${battle.earlyBonus()}` : '');

    if (previewWave !== battle.wave) {
      previewWave = battle.wave;
      const totals = new Map<string, number>();
      for (const g of battle.upcoming) totals.set(g.type, (totals.get(g.type) ?? 0) + g.n);
      preview.replaceChildren(...[...totals].map(([id, n]) => {
        const e = ENEMY_BY_ID[id];
        return h('span', { class: `foe${e.boss ? ' boss' : ''}`, title: `${e.name}: ${e.hint}` },
          id === 'xungxa' ? null : portrait(enemyLook(e, chapter.army), ...FOE_FACE),
          e.boss ? e.name : id === 'xungxa' ? `Xung xa ${n}` : `${n}`,
          !e.boss && id !== 'xungxa' && h('span', { class: 'sr' }, ` ${e.name}`));
      }));
    }

    for (const { def, el, sub, count } of cards) {
      const n = battle.count(def.id);
      const fielded = n >= def.limit;
      const u = def.soldier ? undefined : battle.units.find((o) => o.def.id === def.id);
      const ready = !!u && u.skillCd <= 0 && u.down <= 0;
      el.classList.toggle('fielded', !!u);
      el.classList.toggle('ready', ready);
      el.classList.toggle('poor', !fielded && battle.gold < def.cost);
      el.classList.toggle('active', view.placing === def);
      el.classList.toggle('full', fielded && !!def.soldier);
      el.style.setProperty('--cd', u && !ready ? String(Math.max(0, Math.min(1, u.down > 0 ? u.down / battle.retreatOf(u) : u.skillCd / battle.skillCooldown(u)))) : '0');
      setText(sub, u ? (u.down > 0 ? `Lui ${Math.ceil(u.down)}s` : ready ? (battle.autoSkill ? 'Sẵn chiêu' : 'Tung chiêu') : `${Math.ceil(u.skillCd)}s`) : fielded ? 'Đủ quân' : String(def.cost));
      setText(count, def.soldier ? `${n}/${def.limit}` : '');
    }
    const t = currentTip();
    setText(tip, t);
    tip.hidden = !t;
    if (view.selected) {
      if (battle.units.includes(view.selected)) renderPop();
      else select(null);
    }
  }

  function togglePause(): void {
    paused = !paused;
    sync();
  }

  function onEvent(ev: BattleEvent): void {
    view.handle(ev);
    playEvent(ev);
    if (ev.k === 'boss') {
      announce(ev.def.name, ev.def.hint);
      if (battle.phase?.boss === ev.def.id) preparePortrait(battle.phase.next.look!, ...TURN_FACE);
    } else if (ev.k === 'phase') turned(ev.enemy, ev.phase);
    else if (ev.k === 'bond') announce(ev.bond.name, ev.bond.desc);
    else if (ev.k === 'end') finish(ev.won);
  }

  // ---------- Kết thúc ----------
  /** Tổng kết trận và thành tựu vừa đạt, để đặt vào hộp kết quả. */
  let earned: HTMLElement | null = null;
  function finish(won: boolean): void {
    over = true;
    playMusic(null); // nhường chỗ cho tiếng báo thắng thua
    setPlacing(null);
    select(null);
    const best = save.trek ?? 0;
    const next = trek && won ? win(trek, battle.cityHp) : null;
    if (trek && next?.done) recordTrek(trek.level, trek.scenario);
    // Hết chuyến thì mở sẵn một chuyến mới: đi trọn thì ở mức kế, thành vỡ thì ở mức cũ.
    if (trek) setTrek(next && !next.done ? next.trek : freshTrek(trek.level + (won ? 1 : 0), faction, trek.scenario));
    const passed = league && won ? recordStage(league.stage, costOf(league.squad)) : null;
    const story = won && mode === 'story';
    const fresh = story && !save.stars[chapter.id] ? chapter.unlocks : [];
    if (won && hard) recordHard(chapter.id);
    else if (story) {
      enlist(faction, fresh);
      recordWin(chapter.id, battle.stars);
    }
    if (daily) recordDaily(daily.day, battle.cleared);
    else if (endless) recordEndless(chapter.id, battle.cleared);
    const feats = newFeats(recordFight({
      chapter: chapter.id, mode: daily ? 'daily' : mode, won, cleared: endless ? battle.cleared : 0,
      used: [...battle.used], bonds: [...battle.allied], fallen: [...battle.fallen], intact: battle.cityHp === battle.maxCity,
    }));
    const report = battleReport(battle, faction);
    earned = report || feats ? h('div', {}, report, feats) : null;
    if (won && mode === 'story' && index + 1 < chapters.length) prepareBattle(faction, chapters[index + 1]);
    setTimeout(() => {
      if (!alive) return;
      playMusic('calm');
      if (league) leagueOver(league.stage, league.squad, battle, passed, earned, { map: exits.map, again: () => exits.play(index, mode), gather: (no) => exits.march(no, mode) });
      else if (trek && next && !next.done) exits.onward?.(earned);
      else if (trek) trekOver(next?.trek ?? trek, won, save.trek !== best, earned, { map: exits.map, again: () => exits.march(index, mode) });
      else if (endless) endlessResult();
      else if (hard) hardResult(won);
      else if (won) tellStory(chapter, 'outro', () => alive && result(true, fresh));
      else result(false, []);
    }, 1200);
  }
  function result(won: boolean, fresh: string[]): void {
    const last = index === chapters.length - 1;
    const squad = squadOf(faction);
    const waiting = fresh.filter((id) => !UNIT_BY_ID[id].soldier && !squad.includes(id)).map((id) => UNIT_BY_ID[id].name);
    const gained = Math.max(0, battle.stars - oldStars);
    const buyable = canBuyUpgrade(faction);
    const spare = h('p', { class: 'result-note' });
    const drawSpare = () => setText(spare, `${gained ? `Nhận thêm ${gained} sao. ` : ''}Bạn còn ${starsLeft(faction)} sao chưa dùng.`);
    drawSpare();
    const go = (fn: () => void) => () => { d.close(); fn(); };
    const d: HTMLDialogElement = openDialog('sheet result', won ? 'Thắng trận' : 'Thất thủ', [
      h('h2', {}, won ? 'Giữ được thành' : 'Thành thất thủ'),
      won ? starRow(battle.stars) : null,
      h('p', {}, won
        ? `${chapter.place} còn ${battle.cityHp}/${battle.maxCity} độ bền.${battle.stars < 3 ? ' Giữ từ 18 trở lên để được ba sao.' : ''}`
        : `Bạn cầm cự được đến đợt ${battle.wave}/${battle.totalWaves}. Thử đặt tướng cận chiến ở nơi nhiều tướng tay dài bắn tới, và nâng cấp sớm hơn.`),
      fresh.length ? h('div', { class: 'joiners' }, ...fresh.map((id) => {
        const u = UNIT_BY_ID[id];
        return h('div', {}, portrait(lookIn(faction, u.id), 120, '#1f5f7d'), h('strong', {}, `${u.name} gia nhập`), h('span', { class: `role ${u.role}` }, ROLE_NAME[u.role]), h('p', {}, u.desc));
      })) : null,
      waiting.length ? h('p', { class: 'result-note' }, `Đội hình đã đủ người nên ${waiting.join(' và ')} đang chờ. Trước trận sau bạn có thể đổi người.`) : null,
      earned,
      gained || buyable ? spare : null,
      h('div', { class: 'result-actions' },
        h('button', { class: 'btn', onclick: go(exits.map) }, 'Về bản đồ'),
        buyable && h('button', { class: 'btn', onclick: () => openUpgrades(faction, drawSpare) }, 'Nâng cấp'),
        !won && mustChoose(faction) && h('button', { class: 'btn', onclick: go(() => exits.march(index, mode)) }, 'Đổi đội hình'),
        h('button', { class: won && !last ? 'btn' : 'btn primary', autofocus: !won || last, onclick: go(() => exits.play(index, mode)) }, 'Đánh lại'),
        won && !last ? h('button', { class: 'btn primary', autofocus: true, onclick: go(() => exits.march(index + 1, mode)) }, `Sang ${chapters[index + 1].name}`) : null),
    ].filter(Boolean) as HTMLElement[], { closable: false });
  }
  function hardResult(won: boolean): void {
    const next = chapters[index + 1];
    const onward = won && !!next && !!save.stars[next.id];
    const go = (fn: () => void) => () => { d.close(); fn(); };
    const d: HTMLDialogElement = openDialog('sheet result', won ? 'Thắng bản Khó' : 'Thất thủ', [
      h('h2', {}, won ? 'Thắng bản Khó' : 'Thành thất thủ'),
      won ? h('p', { class: 'hard-won' }, h('span', { class: 'hard-mark' }, 'Khó')) : null,
      h('p', {}, won
        ? `${chapter.place} còn ${battle.cityHp}/${battle.maxCity} độ bền. ${hadHard ? 'Bạn đã có huy hiệu Khó của trận này.' : 'Bạn nhận huy hiệu Khó của trận này.'}`
        : `Bạn cầm cự được đến đợt ${battle.wave}/${battle.totalWaves}. Bản Khó cần đội hình hợp: thử đổi người cho đủ một liên kết đặc biệt.`),
      earned,
      h('div', { class: 'result-actions' },
        h('button', { class: 'btn', onclick: go(exits.map) }, 'Về bản đồ'),
        !won && canBuyUpgrade(faction) && h('button', { class: 'btn', onclick: () => openUpgrades(faction) }, 'Nâng cấp'),
        mustChoose(faction, true) && !onward && h('button', { class: 'btn', onclick: go(() => exits.march(index, mode)) }, 'Đổi đội hình'),
        h('button', { class: onward ? 'btn' : 'btn primary', autofocus: !onward, onclick: go(() => exits.play(index, mode)) }, 'Đánh lại'),
        onward && h('button', { class: 'btn primary', autofocus: true, onclick: go(() => exits.march(index + 1, mode)) }, `Bản Khó: ${next.name}`)),
    ].filter(Boolean) as HTMLElement[], { closable: false });
  }
  function endlessResult(): void {
    const n = battle.cleared;
    const rank = h('p', { class: 'result-rank', role: 'status' });
    const drawRank = () => {
      const r = myRank(daily ? DAILY : chapter.id);
      setText(rank, r ? `Bạn đang ${r} ${daily ? 'trong thử thách hôm nay' : `ở ${chapter.place}`}.` : board.phase === 'ready' && board.canWrite && !joined() ? 'Ghi danh ở bảng xếp hạng để so kỷ lục với người khác.' : '');
    };
    drawRank();
    const stopRank = onBoard(drawRank);
    const go = (fn: () => void) => () => { d.close(); fn(); };
    const where = daily ? `ngày ${dayLabel(daily.day)}` : `ở ${chapter.place}`;
    const d: HTMLDialogElement = openDialog('sheet result', daily ? 'Kết thúc thử thách' : 'Kết thúc vô tận', [
      h('h2', {}, n > oldBest ? 'Kỷ lục mới' : 'Thành thất thủ'),
      h('p', { class: 'big-count' }, 'Dọn sạch ', h('strong', {}, String(n)), ' đợt'),
      h('p', {}, n > oldBest
        ? (oldBest ? `Kỷ lục cũ ${where} là ${oldBest} đợt.` : `Đây là mốc đầu tiên của bạn ${where}.`)
        : oldBest ? `Kỷ lục của bạn ${where} là ${oldBest} đợt.` : 'Dọn sạch ít nhất một đợt thì mới có điểm.'),
      daily && streakText(daily.day) ? h('p', {}, streakText(daily.day)) : null,
      rank,
      earned,
      h('div', { class: 'result-actions' },
        h('button', { class: 'btn', onclick: go(exits.map) }, 'Về bản đồ'),
        hasCloud() && h('button', { class: 'btn', onclick: () => openBoard(daily ? DAILY : chapter.id) }, 'Xếp hạng'),
        (daily || mustChoose(faction)) && h('button', { class: 'btn', onclick: go(() => exits.march(index, mode)) }, 'Đổi đội hình'),
        h('button', { class: 'btn primary', autofocus: true, onclick: go(() => exits.play(index, mode)) }, 'Thủ lại')),
    ].filter(Boolean) as HTMLElement[], { closable: false, onClose: stopRank });
  }
  function confirmQuit(): void {
    if (over) return;
    const was = paused;
    paused = true;
    const d = openDialog('sheet small', 'Rời trận', [
      h('h2', {}, 'Rời trận này?'),
      h('p', {}, trek
        ? (battle.wave ? `Thành sẽ còn ${flee({ ...trek, city: battle.cityHp }).city} độ bền, và lần sau phải đánh lại trận này từ đầu.` : 'Bạn chưa khai chiến nên chuyến đi không mất gì.')
        : endless ? 'Trận này sẽ dừng lại, kỷ lục vẫn được giữ.' : 'Tiến độ của trận đang đánh sẽ mất.'),
      h('div', { class: 'result-actions' },
        h('button', { class: 'btn', onclick: () => { d.close(); exits.map(); } }, 'Rời trận'),
        h('button', { class: 'btn primary', autofocus: true, onclick: () => d.close() }, 'Đánh tiếp')),
    ], { onClose: () => { paused = was; } });
  }

  // ---------- Bàn phím ----------
  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (e.key === 'Escape') {
      if (view.moving) setMoving(null);
      else if (view.placing) setPlacing(null);
      else select(null);
    } else if (e.key === ' ' && !onButton) {
      e.preventDefault();
      togglePause();
    } else if (e.key === 'Enter' && !onButton) battle.callWave();
    else if (/^[1-9]$/.test(e.key)) {
      const c = cards[Number(e.key) - 1];
      if (c) useCard(c.def);
    } else if (view.selected && e.key.toLowerCase() === 'u') upgrade(view.selected);
    else if (view.selected && e.key.toLowerCase() === 'q') cast(view.selected);
    else if (view.selected && e.key.toLowerCase() === 'm') setMoving(view.selected);
  };
  // Bấm chuột xong thì bỏ tiêu điểm, để Space và Enter vẫn là phím tắt của trận.
  screen.addEventListener('click', (e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur(); });

  // ---------- Vòng lặp ----------
  let alive = true;
  let raf = 0;
  let prev = performance.now();
  let acc = 0;
  function frame(now: number): void {
    if (!alive) return;
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    if (!paused) hold = Math.max(0, hold - dt);
    const running = !paused && !talking && !hold;
    if (running) {
      acc += dt * speed;
      while (acc >= STEP) {
        battle.step();
        acc -= STEP;
      }
    }
    for (const ev of battle.events.splice(0)) onEvent(ev);
    view.draw(dt, running ? dt * speed : 0);
    sync();
    raf = requestAnimationFrame(frame);
  }

  const fit = () => {
    const s = getComputedStyle(stage);
    const w = stage.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const hh = stage.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
    const width = fieldWidth(w, hh);
    rememberField(width);
    view.resize(width);
    if (view.selected) placePop(view.selected);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  window.addEventListener('keydown', onKey);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  screen.addEventListener('pointerdown', unlockAudio);
  raf = requestAnimationFrame(frame);
  if (daily) announce(`Thử thách ngày ${dayLabel(daily.day)}`, daily.rules.map((r) => `${r.name}: ${r.desc}`).join(' '));
  else if (trek) announce(`Viễn chinh, trận ${trek.route.length}/${TREK_LENGTH}`, `${chapter.name}, ${chapter.place}. ${trek.boost ? `Riêng trận này: ${boostText(trek.boost)}.` : `Thành còn ${battle.cityHp}/${battle.maxCity} độ bền.`}`);
  else if (league) announce(`Tụ nghĩa${league.stage.week ? ' tuần' : ''}, ải ${league.stage.no}`, `${chapter.name}, ${chapter.place}. ${league.stage.rule.name}: ${league.stage.rule.desc}`);
  else if (endless) announce('Thủ vô tận', `${chapter.place}. Cứ 5 đợt có chủ tướng địch, qua được thì thành được sửa 2 độ bền.`);
  else if (hard) announce('Bản Khó', `${chapter.place}. Máu và sức đánh của địch hơn ${hardExtra(chapter)}.`);
  else tellStory(chapter, 'intro', () => { talking = false; });
  if (import.meta.env.DEV) Object.assign(window, { battle, view });

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(bannerTimer);
    ro.disconnect();
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
}
