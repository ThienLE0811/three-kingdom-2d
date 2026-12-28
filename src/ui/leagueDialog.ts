/** Các hộp của Tụ nghĩa, cả đường ba mươi ải lẫn năm ải của tuần: chọn ải, tự lập đội theo điểm chiêu mộ, và kết quả sau mỗi ải. */
import { board, joined, onBoard } from '../cloud/board';
import { hasCloud } from '../cloud/host';
import { LEAGUE, WEEKLY } from '../cloud/rank';
import { today } from '../data/day';
import { ENEMY_BY_ID } from '../data/enemies';
import { HOUSES, rosterOf, type Faction } from '../data/factions';
import { BUDGETS, CROSS_BONDS, LEAGUE_LENGTH, PRICES, STAGE_RULES, STAGES, TEAM_NAME, TIER_SIZE, type LeagueRecord, type Lows } from '../data/league';
import type { Chapter } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { WEEK_LENGTH, weekLabel, weekOf, weekScore } from '../data/week';
import { portrait } from '../render/figures';
import { leagueLows, leagueOwned, leagueWins, myLeague, recordLeague, recordWeek, save, setTeam, setWeekTeam, teamIndex, teamsNow, useTeam, weekNow, type LeagueWin } from '../save';
import type { Battle } from '../sim/battle';
import { HOME, LEAGUE_BONDS, LEAGUE_HEROES, barOf, costOf, houseNames, problemOf, stageOf, suggest, type Stage } from '../sim/league';
import { weekPlan, weekSquad, type Week } from '../sim/week';
import { myRank, openBoard } from './boardDialog';
import { fill, h, openDialog, setText } from './dom';
import { prepareBattle } from './prepare';
import { foeRow } from './squadDialog';
import { pickSquad, type PointRules } from './squadPicker';
import { openTeamCode } from './teamDialog';

interface LeagueExits { go: (stage: Stage, squad: string[]) => void; cancel: () => void }

const tierOf = (no: number) => Math.floor((no - 1) / TIER_SIZE);

/** Một đường đi qua nhiều ải: ba mươi ải cố định, hoặc năm ải của tuần. */
interface Trail {
  name: string;
  /** Mục trên bảng xếp hạng. */
  board: string;
  stages: number;
  stageOf: (no: number) => Stage;
  won: () => number;
  lows: () => Lows;
  mine: () => LeagueRecord | undefined;
}
const LONG: Trail = { name: 'Tụ nghĩa', board: LEAGUE, stages: LEAGUE_LENGTH, stageOf, won: leagueWins, lows: leagueLows, mine: myLeague };
const weekTrail = (w: Week): Trail => {
  const mine = () => weekScore(weekNow(w.week));
  return { name: 'Tụ nghĩa tuần', board: WEEKLY, stages: WEEK_LENGTH, stageOf: (no) => w.stages[no - 1], won: () => mine()?.no ?? 0, lows: () => weekNow(w.week)?.lows ?? {}, mine };
};

/** Mở thẳng bước lập đội cho ải `no`, bỏ trống thì chọn ải trước. Có `week` là ải của tuần, tuần đã qua thì mở đề của tuần này. */
export function openLeague(faction: Faction, exits: LeagueExits, no?: number, week?: string): void {
  const now = weekOf(today());
  if (week) return no && week === now ? gatherWeek(faction, exits, weekPlan(now), no) : openWeek(faction, exits, weekPlan(now));
  if (no) gather(faction, exits, no);
  else openLong(faction, exits);
}

/** Ghi một trận thắng vào đúng đường đi của nó. */
export const recordStage = ({ no, week }: Stage, points: number): LeagueWin => (week ? recordWeek(week, no, points) : recordLeague(no, points));

/** Dòng thứ hạng tự cập nhật. `stop` gọi khi đóng hộp. */
function rankLine(board: string, cls: string, text: (rank: string) => string): { el: HTMLElement; stop: () => void } {
  const el = h('p', { class: cls, role: 'status' }), draw = () => setText(el, text(myRank(board)));
  draw();
  return { el, stop: onBoard(draw) };
}
const boardButton = (board: string) => hasCloud() && h('button', { class: 'btn', onclick: () => openBoard(board) }, 'Xếp hạng');

const bossNames = (s: Stage) => s.bosses.map((id) => ENEMY_BY_ID[id].name).join(', ');
const ruleBox = (s: Stage) => h('ul', { class: 'daily-rules' }, h('li', {}, h('strong', {}, s.rule.name), h('span', {}, s.rule.desc)));

const openLong = (faction: Faction, exits: LeagueExits, first?: number) => stages(LONG, faction, exits, {
  first, about: [h('p', {}, `Tự lập đội từ tướng của cả bốn phe rồi đi qua ${LEAGUE_LENGTH} ải. Mỗi tướng tốn từ 1 đến 6 điểm chiêu mộ, tổng của đội phải trong hạn mức. Mỗi ải có luật riêng nên phải đổi đội dọc đường. Thua thì sửa đội rồi đánh lại, không mất gì. Thắng lại ải cũ với đội rẻ hơn thì tổng điểm giảm, dễ leo hạng hơn. Nâng cấp bằng sao không tính.`)],
  gather: (no) => gather(faction, exits, no), other: () => openWeek(faction, exits, weekPlan(weekOf(today()))),
});

const openWeek = (faction: Faction, exits: LeagueExits, w: Week, first?: number) => stages(weekTrail(w), faction, exits, {
  first, about: [
    h('p', {}, `Tuần ${weekLabel(w.week)}. Ai cũng gặp đúng ${WEEK_LENGTH} ải này và lập đội từ cùng ${w.heroes.length} tướng, kể cả người bạn chưa mở. Càng ít điểm chiêu mộ thì hạng càng cao, thua thì đánh lại thoải mái. Năm ải mới có lúc 0 giờ thứ Hai, giờ Việt Nam.`),
    h('ul', { class: 'week-heroes', 'aria-label': 'Tướng của tuần' }, ...[...w.heroes].sort((x, y) => PRICES[y] - PRICES[x]).map((id) => h('li', {}, portrait(UNIT_BY_ID[id].look, 52, '#1f5f7d'), h('span', {}, UNIT_BY_ID[id].name)))),
  ],
  gather: (no) => gatherWeek(faction, exits, w, no), other: () => openLong(faction, exits),
});

interface StageBox { first?: number; about: HTMLElement[]; gather: (no: number) => void; /** Sang đường đi kia. */ other: () => void }

/** Hộp chọn ải. Đường dài thì xếp theo chặng năm ải một. */
function stages(trail: Trail, faction: Faction, exits: LeagueExits, box: StageBox): void {
  const won = trail.won(), lows = trail.lows(), weekly = trail !== LONG;
  const rank = rankLine(trail.board, 'daily-status', (r) => {
    const mine = trail.mine();
    return mine ? `${weekly ? 'Tuần này đã' : 'Đã'} qua ${mine.no}/${trail.stages} ải, tổng ${mine.points} điểm${r && `, ${r}`}.` : `${weekly ? 'Tuần này bạn' : 'Bạn'} chưa qua ải nào.`;
  });
  let chosen = box.first ?? Math.min(won + 1, trail.stages), taken = false;
  const leave = (fn: () => void) => () => { taken = true; d.close(); fn(); };
  const nodes = Array.from({ length: trail.stages }, (_, i) => {
    const no = i + 1, open = no <= won + 1, state = no <= won ? 'đã qua' : open ? 'đang chờ' : 'chưa mở';
    return h('button', { class: `stage${no <= won ? ' won' : open ? ' next' : ''}`, disabled: !open, 'aria-label': `Ải ${no}, ${state}`, onclick: () => { chosen = no; draw(); } }, String(no));
  });
  const detail = h('section', { class: 'stage-brief', 'aria-live': 'polite' });
  const draw = () => {
    nodes.forEach((n, i) => n.setAttribute('aria-pressed', String(i + 1 === chosen)));
    const s = trail.stageOf(chosen), c = s.chapter;
    fill(detail,
      h('div', { class: 'stage-foes' }, ...s.bosses.map((id) => portrait(ENEMY_BY_ID[id].look!, 72, '#6e2b25'))),
      h('div', {},
        h('h3', {}, `Ải ${chosen}: ${c.name}`),
        h('p', {}, `Ở ${c.place}. Chủ tướng địch: ${bossNames(s)}.${weekly ? ` Hạn mức ${s.budget} điểm.` : ''}`),
        !!lows[chosen] && h('p', { class: 'stage-low' }, `Đội rẻ nhất đã thắng: ${lows[chosen]}/${s.budget} điểm.`)),
      h('button', { class: 'btn primary big', autofocus: true, onclick: () => leave(() => box.gather(chosen))() }, 'Xếp đội'),
      ruleBox(s));
  };
  draw();
  const tab = (name: string, on: boolean) => h('button', { class: 'btn', 'aria-pressed': String(on), onclick: () => { if (!on) leave(box.other)(); } }, name);
  const progress = `Đã qua ${won} trên ${trail.stages} ải`;
  const d: HTMLDialogElement = openDialog('sheet league', trail.name, [
    h('header', {}, h('h2', {}, trail.name), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    h('div', { class: 'teams', role: 'group', 'aria-label': 'Chọn đường đi' }, tab(`Đường ${LEAGUE_LENGTH} ải`, !weekly), tab(`Tuần này, ${WEEK_LENGTH} ải`, weekly)),
    ...box.about,
    h('div', { class: 'daily-now' }, rank.el, boardButton(trail.board)),
    weekly
      ? h('div', { class: 'stage-list week', role: 'group', 'aria-label': progress }, ...nodes)
      : h('ol', { class: 'stage-list', 'aria-label': progress }, ...BUDGETS.map((budget, t) => h('li', {},
        h('span', { class: 'stage-tier' }, h('strong', {}, `Chặng ${t + 1}`), ` ${budget} điểm`),
        ...nodes.slice(t * TIER_SIZE, (t + 1) * TIER_SIZE)))),
    detail,
  ], { onClose: () => {
    rank.stop();
    if (!taken) exits.cancel();
  } });
}

/** Các liên kết chỉ có ở đây, để biết mà gom người. */
function crossList(owned: string[], bonds = CROSS_BONDS): HTMLElement {
  return h('details', { class: 'cross' }, h('summary', {}, `${bonds.length} liên kết khác phe, chỉ có ở Tụ nghĩa`),
    h('ul', { class: 'plain-list' }, ...bonds.map((b) => {
      const away = b.members.filter((m) => !owned.includes(m)).map((m) => UNIT_BY_ID[m].name);
      return h('li', { class: b.special ? 'special' : '' }, h('strong', {}, `${b.name}. `), b.special ? h('em', {}, 'Đặc biệt') : null, b.special ? ' ' : null, b.desc,
        away.length ? h('span', { class: 'cross-away' }, ` Chưa mở: ${away.join(', ')}.`) : null);
    })));
}

/** Phần tính điểm của lưới chọn tướng. `team` là đội đang xếp, để lọc riêng người trong đội. */
const pointRules = (s: Stage, team: () => string[]): PointRules => ({
  price: (id) => PRICES[id],
  meter: (ids) => `${ids.length}/${s.size} tướng, ${costOf(ids)}/${s.budget} điểm.`,
  problem: (ids) => problemOf(s, ids),
  bar: (id) => barOf(s, id),
  tag: (id) => `${PRICES[id]} điểm, phe ${houseNames(id)}${s.rule.perHouse && houseNames(id).includes(' và ') ? `, ở ải này tính cho ${HOUSES.find((f) => f.id === HOME[id])!.name}` : ''}.`,
  filters: [{ name: 'Tất cả', has: () => true }, ...HOUSES.map((f) => ({ name: f.name, has: (id: string) => rosterOf(f).includes(id) })), { name: 'Trong đội', has: (id) => team().includes(id) }],
  hints: 5,
});
const namesIn = (ids: string[]) => ids.map((id) => UNIT_BY_ID[id].name).join(', ');

/** Lập đội cho một ải của tuần. Mỗi tuần chỉ có một đội, xếp lại cho từng ải. */
function gatherWeek(faction: Faction, exits: LeagueExits, w: Week, no: number): void {
  const s = w.stages[no - 1], owned = [...w.heroes].sort((a, b) => PRICES[b] - PRICES[a]);
  const cross = CROSS_BONDS.filter((b) => w.bonds.includes(b));
  let team = weekSquad(w, s, save.weekTeam), back = false;
  prepareBattle(w.faction, s.chapter);
  const store = (ids: string[]) => setWeekTeam(w.week, team = ids);
  const picker = pickSquad({
    title: `Tuần này, ải ${no}: ${s.chapter.name}`, faction: w.faction, owned, size: s.size, least: 0, bonds: w.bonds, squad: team, store,
    lead: `tướng trong đội, chọn trong ${owned.length} tướng của tuần.${s.rule.noSoldiers ? '' : ` Lính ${w.faction.name} luôn đi theo.`}`,
    go: () => exits.go(s, team),
    cancel: () => { if (!back) exits.cancel(); },
    points: pointRules(s, () => team),
    intro: (say) => [
      h('div', { class: 'trek-now' }, h('p', {}, `Ở ${s.chapter.place}. Quân địch gồm:`),
        h('button', { class: 'btn', onclick: () => {
          back = true;
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          openWeek(faction, exits, w, no);
        } }, 'Chọn ải khác')),
      foeRow(s.chapter, say),
      ruleBox(s),
      h('div', { class: 'team-tools' }, h('button', { class: 'btn', onclick: () => {
        store(suggest(s, owned));
        picker.set(team);
        say('Đã xếp giúp', `${namesIn(team)}. Bấm vào từng tướng để đổi theo ý bạn.`);
      } }, 'Xếp giúp')),
      cross.length ? crossList(owned, cross) : null,
    ],
  });
}

function gather(faction: Faction, exits: LeagueExits, no: number): void {
  const s = stageOf(no), owned = leagueOwned().sort((a, b) => PRICES[b] - PRICES[a]);
  let at = teamIndex(), back = false;
  prepareBattle(faction, s.chapter);

  const slots = teamsNow().map((_, i) => h('button', { class: 'btn', onclick: () => {
    useTeam(at = i);
    picker.set(teamsNow()[i].ids);
    drawTeams();
  } }));
  const name = h('input', { class: 'team-name', type: 'text', maxlength: TEAM_NAME, 'aria-label': 'Tên đội', autocomplete: 'off', oninput: () => { setTeam(at, { name: name.value }); drawTabs(); }, onblur: () => drawTeams() });
  const drawTabs = () => teamsNow().forEach((t, i) => {
    setText(slots[i], t.name);
    slots[i].setAttribute('aria-pressed', String(i === at));
  });
  const drawTeams = () => { drawTabs(); name.value = teamsNow()[at].name; };
  drawTeams();

  const picker = pickSquad({
    title: `Ải ${no}: ${s.chapter.name}`, faction, owned, size: s.size, least: 0, bonds: LEAGUE_BONDS, squad: teamsNow()[at].ids,
    lead: `tướng trong đội. Bạn đã mở ${owned.length}/${LEAGUE_HEROES.length} tướng, thắng các trận theo truyện của bốn phe thì mở thêm.${s.rule.noSoldiers ? '' : ` Lính ${faction.name} luôn đi theo.`}`,
    store: (ids) => setTeam(at, { ids }),
    go: () => exits.go(s, teamsNow()[at].ids),
    cancel: () => { if (!back) exits.cancel(); },
    points: pointRules(s, () => teamsNow()[at].ids),
    intro: (say) => [
      h('div', { class: 'trek-now' }, h('p', {}, `Ở ${s.chapter.place}. Quân địch gồm:`),
        h('button', { class: 'btn', onclick: () => {
          back = true;
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          openLong(faction, exits, no);
        } }, 'Chọn ải khác')),
      foeRow(s.chapter, say),
      ruleBox(s),
      h('div', { class: 'teams', role: 'group', 'aria-label': 'Đội đã lưu' }, ...slots),
      h('div', { class: 'team-tools' }, h('label', {}, 'Tên đội ', name),
        h('button', { class: 'btn', onclick: () => openTeamCode(at, (slot, ids) => {
          useTeam(at = slot);
          setTeam(at, { ids });
          picker.set(ids);
          drawTeams();
          say('Đã nhận đội', `${namesIn(ids)}, lưu ở ${teamsNow()[at].name}.`);
        }) }, 'Mã đội'),
        h('button', { class: 'btn', onclick: () => {
          const ids = suggest(s, owned);
          setTeam(at, { ids });
          picker.set(ids);
          say('Đã xếp giúp', `${namesIn(ids)}. Bấm vào từng tướng để đổi theo ý bạn.`);
        } }, 'Xếp giúp')),
      crossList(owned),
    ],
  });
}

/** Hết một ải. `win` bỏ trống khi thua. */
export function leagueOver(s: Stage, squad: string[], battle: Battle, win: LeagueWin | null, news: HTMLElement | null, exits: { map: () => void; again: () => void; gather: (no: number) => void }): void {
  const leave = (fn: () => void) => () => { d.close(); fn(); };
  const won = !!win, first = !!win?.first;
  const trail = s.week ? weekTrail(weekPlan(s.week)) : LONG, current = !s.week || s.week === weekOf(today());
  const { place }: Chapter = s.chapter, last = s.no === trail.stages, raised = !s.week && first && !last && tierOf(s.no + 1) > tierOf(s.no);
  const next = !last && trail.stageOf(s.no + 1);
  const rank = rankLine(trail.board, 'result-rank', (r) => (!current ? 'Đã sang tuần mới, điểm của trận này không còn lên bảng.' : r ? `Bạn đang ${r} ở ${trail.name}${s.week ? ' này' : ''}.` : board.phase === 'ready' && board.canWrite && !joined() ? 'Ghi danh ở bảng xếp hạng để so với người khác.' : ''));
  const d: HTMLDialogElement = openDialog('sheet result', won ? 'Qua ải' : 'Thành thất thủ', [
    h('h2', {}, won ? (last ? (s.week ? 'Trọn một tuần trăng' : 'Bốn bể một lá cờ') : `Qua ải ${s.no}`) : 'Thành thất thủ'),
    h('p', {}, won
      ? `${place} còn ${battle.cityHp}/${battle.maxCity} độ bền.${last ? (s.week ? ` Bạn đã qua cả ${WEEK_LENGTH} ải của tuần. Đánh lại với đội rẻ hơn để leo hạng.` : ` Bạn đã đi hết ${LEAGUE_LENGTH} ải với đội do chính mình lập.`) : ''}`
      : `Bạn cầm cự được đến đợt ${battle.wave}/${battle.totalWaves}. Bạn không mất gì, sửa đội rồi thử lại. ${s.rule.id === STAGE_RULES.thuong.id ? '' : `Nhớ luật của ải: ${s.rule.desc}`}`),
    won ? h('p', {}, `Đội của bạn tốn ${costOf(squad)}/${s.budget} điểm.${win.was ? ` Đây là mốc mới, mốc cũ là ${win.was} điểm.` : ''}`) : null,
    won ? rank.el : null,
    raised ? h('p', { class: 'result-note' }, `Sang chặng mới, hạn mức tăng lên ${BUDGETS[tierOf(s.no + 1)]} điểm.`) : null,
    won && next ? h('p', { class: 'result-note' }, `Ải ${next.no}, ${next.chapter.name}. ${next.rule.name}: ${next.rule.desc}`) : null,
    news,
    h('div', { class: 'result-actions' },
      h('button', { class: 'btn', onclick: leave(exits.map) }, 'Về bản đồ'),
      won && boardButton(trail.board),
      h('button', { class: 'btn', autofocus: won && last, onclick: leave(exits.again) }, 'Đánh lại'),
      won
        ? next && h('button', { class: 'btn primary', autofocus: true, onclick: leave(() => exits.gather(next.no)) }, `Sang ải ${next.no}`)
        : h('button', { class: 'btn primary', autofocus: true, onclick: leave(() => exits.gather(s.no)) }, 'Sửa đội')),
  ].filter(Boolean) as HTMLElement[], { closable: false, onClose: rank.stop });
}
