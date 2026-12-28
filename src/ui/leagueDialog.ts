/** Các hộp của Tụ nghĩa: chọn ải, tự lập đội theo điểm chiêu mộ, và kết quả sau mỗi ải. */
import { board, joined, onBoard } from '../cloud/board';
import { hasCloud } from '../cloud/host';
import { LEAGUE } from '../cloud/rank';
import { ENEMY_BY_ID } from '../data/enemies';
import { HOUSES, rosterOf, type Faction } from '../data/factions';
import { BUDGETS, CROSS_BONDS, LEAGUE_LENGTH, PRICES, STAGE_RULES, STAGES, TEAM_NAME, TIER_SIZE } from '../data/league';
import type { Chapter } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { portrait } from '../render/figures';
import { leagueLows, leagueOwned, leagueWins, myLeague, setTeam, type LeagueWin, teamIndex, teamsNow, useTeam } from '../save';
import type { Battle } from '../sim/battle';
import { HOME, LEAGUE_BONDS, LEAGUE_HEROES, barOf, costOf, houseNames, problemOf, stageOf, suggest, type Stage } from '../sim/league';
import { myRank, openBoard } from './boardDialog';
import { fill, h, openDialog, setText } from './dom';
import { prepareBattle } from './prepare';
import { foeRow } from './squadDialog';
import { pickSquad } from './squadPicker';
import { openTeamCode } from './teamDialog';

interface LeagueExits { go: (stage: Stage, squad: string[]) => void; cancel: () => void }

const tierOf = (no: number) => Math.floor((no - 1) / TIER_SIZE);

/** Mở thẳng bước lập đội cho ải `no`, bỏ trống thì chọn ải trước. */
export function openLeague(faction: Faction, exits: LeagueExits, no?: number): void {
  if (no) gather(faction, exits, no);
  else stages(faction, exits, Math.min(leagueWins() + 1, LEAGUE_LENGTH));
}

/** Dòng thứ hạng tự cập nhật. `stop` gọi khi đóng hộp. */
function rankLine(cls: string, text: (rank: string) => string): { el: HTMLElement; stop: () => void } {
  const el = h('p', { class: cls, role: 'status' }), draw = () => setText(el, text(myRank(LEAGUE)));
  draw();
  return { el, stop: onBoard(draw) };
}
const boardButton = () => hasCloud() && h('button', { class: 'btn', onclick: () => openBoard(LEAGUE) }, 'Xếp hạng');

const bossNames = (s: Stage) => s.bosses.map((id) => ENEMY_BY_ID[id].name).join(', ');
const ruleBox = (s: Stage) => h('ul', { class: 'daily-rules' }, h('li', {}, h('strong', {}, s.rule.name), h('span', {}, s.rule.desc)));

/** Ba mươi ải, xếp theo chặng năm ải một. */
function stages(faction: Faction, exits: LeagueExits, first: number): void {
  const won = leagueWins(), lows = leagueLows();
  const rank = rankLine('daily-status', (r) => {
    const mine = myLeague();
    return mine ? `Đã qua ${mine.no}/${LEAGUE_LENGTH} ải, tổng ${mine.points} điểm${r && `, ${r}`}.` : 'Bạn chưa qua ải nào.';
  });
  let chosen = first, taken = false;
  const nodes = STAGES.map((_, i) => {
    const no = i + 1, open = no <= won + 1, state = no <= won ? 'đã qua' : open ? 'đang chờ' : 'chưa mở';
    return h('button', { class: `stage${no <= won ? ' won' : open ? ' next' : ''}`, disabled: !open, 'aria-label': `Ải ${no}, ${state}`, onclick: () => { chosen = no; draw(); } }, String(no));
  });
  const detail = h('section', { class: 'stage-brief', 'aria-live': 'polite' });
  const draw = () => {
    nodes.forEach((n, i) => n.setAttribute('aria-pressed', String(i + 1 === chosen)));
    const s = stageOf(chosen), c = s.chapter;
    fill(detail,
      h('div', { class: 'stage-foes' }, ...s.bosses.map((id) => portrait(ENEMY_BY_ID[id].look!, 72, '#6e2b25'))),
      h('div', {},
        h('h3', {}, `Ải ${chosen}: ${c.name}`),
        h('p', {}, `Ở ${c.place}. Chủ tướng địch: ${bossNames(s)}.`),
        !!lows[chosen] && h('p', { class: 'stage-low' }, `Đội rẻ nhất đã thắng: ${lows[chosen]}/${s.budget} điểm.`)),
      h('button', { class: 'btn primary big', autofocus: true, onclick: () => {
        taken = true;
        d.close();
        gather(faction, exits, chosen);
      } }, 'Xếp đội'),
      ruleBox(s));
  };
  draw();
  const d: HTMLDialogElement = openDialog('sheet league', 'Tụ nghĩa', [
    h('header', {}, h('h2', {}, 'Tụ nghĩa'), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    h('p', {}, `Tự lập đội từ tướng của cả bốn phe rồi đi qua ${LEAGUE_LENGTH} ải. Mỗi tướng tốn từ 1 đến 6 điểm chiêu mộ, tổng của đội phải trong hạn mức. Mỗi ải có luật riêng nên phải đổi đội dọc đường. Thua thì sửa đội rồi đánh lại, không mất gì. Thắng lại ải cũ với đội rẻ hơn thì tổng điểm giảm, dễ leo hạng hơn. Nâng cấp bằng sao không tính.`),
    h('div', { class: 'daily-now' }, rank.el, boardButton()),
    h('ol', { class: 'stage-list', 'aria-label': `Đã qua ${won} trên ${LEAGUE_LENGTH} ải` }, ...BUDGETS.map((budget, t) => h('li', {},
      h('span', { class: 'stage-tier' }, h('strong', {}, `Chặng ${t + 1}`), ` ${budget} điểm`),
      ...nodes.slice(t * TIER_SIZE, (t + 1) * TIER_SIZE)))),
    detail,
  ], { onClose: () => {
    rank.stop();
    if (!taken) exits.cancel();
  } });
}

/** Các liên kết chỉ có ở đây, để biết mà gom người. */
function crossList(owned: string[]): HTMLElement {
  return h('details', { class: 'cross' }, h('summary', {}, `${CROSS_BONDS.length} liên kết khác phe, chỉ có ở Tụ nghĩa`),
    h('ul', { class: 'plain-list' }, ...CROSS_BONDS.map((b) => {
      const away = b.members.filter((m) => !owned.includes(m)).map((m) => UNIT_BY_ID[m].name);
      return h('li', { class: b.special ? 'special' : '' }, h('strong', {}, `${b.name}. `), b.special ? h('em', {}, 'Đặc biệt') : null, b.special ? ' ' : null, b.desc,
        away.length ? h('span', { class: 'cross-away' }, ` Chưa mở: ${away.join(', ')}.`) : null);
    })));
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
    points: {
      price: (id) => PRICES[id],
      meter: (ids) => `${ids.length}/${s.size} tướng, ${costOf(ids)}/${s.budget} điểm.`,
      problem: (ids) => problemOf(s, ids),
      bar: (id) => barOf(s, id),
      tag: (id) => `${PRICES[id]} điểm, phe ${houseNames(id)}${s.rule.perHouse && houseNames(id).includes(' và ') ? `, ở ải này tính cho ${HOUSES.find((f) => f.id === HOME[id])!.name}` : ''}.`,
      filters: [{ name: 'Tất cả', has: () => true }, ...HOUSES.map((f) => ({ name: f.name, has: (id: string) => rosterOf(f).includes(id) })), { name: 'Trong đội', has: (id) => teamsNow()[at].ids.includes(id) }],
      hints: 5,
    },
    intro: (say) => [
      h('div', { class: 'trek-now' }, h('p', {}, `Ở ${s.chapter.place}. Quân địch gồm:`),
        h('button', { class: 'btn', onclick: () => {
          back = true;
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          stages(faction, exits, no);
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
          say('Đã nhận đội', `${ids.map((id) => UNIT_BY_ID[id].name).join(', ')}, lưu ở ${teamsNow()[at].name}.`);
        }) }, 'Mã đội'),
        h('button', { class: 'btn', onclick: () => {
          const ids = suggest(s, owned);
          setTeam(at, { ids });
          picker.set(ids);
          say('Đã xếp giúp', `${ids.map((id) => UNIT_BY_ID[id].name).join(', ')}. Bấm vào từng tướng để đổi theo ý bạn.`);
        } }, 'Xếp giúp')),
      crossList(owned),
    ],
  });
}

/** Hết một ải. `win` bỏ trống khi thua. */
export function leagueOver(s: Stage, squad: string[], battle: Battle, win: LeagueWin | null, news: HTMLElement | null, exits: { map: () => void; again: () => void; gather: (no: number) => void }): void {
  const leave = (fn: () => void) => () => { d.close(); fn(); };
  const won = !!win, first = !!win?.first;
  const { place }: Chapter = s.chapter, last = s.no === LEAGUE_LENGTH, raised = first && !last && tierOf(s.no + 1) > tierOf(s.no);
  const next = !last && stageOf(s.no + 1);
  const rank = rankLine('result-rank', (r) => (r ? `Bạn đang ${r} ở Tụ nghĩa.` : board.phase === 'ready' && board.canWrite && !joined() ? 'Ghi danh ở bảng xếp hạng để so với người khác.' : ''));
  const d: HTMLDialogElement = openDialog('sheet result', won ? 'Qua ải' : 'Thành thất thủ', [
    h('h2', {}, won ? (last ? 'Bốn bể một lá cờ' : `Qua ải ${s.no}`) : 'Thành thất thủ'),
    h('p', {}, won
      ? `${place} còn ${battle.cityHp}/${battle.maxCity} độ bền.${last ? ` Bạn đã đi hết ${LEAGUE_LENGTH} ải với đội do chính mình lập.` : ''}`
      : `Bạn cầm cự được đến đợt ${battle.wave}/${battle.totalWaves}. Bạn không mất gì, sửa đội rồi thử lại. ${s.rule.id === STAGE_RULES.thuong.id ? '' : `Nhớ luật của ải: ${s.rule.desc}`}`),
    won ? h('p', {}, `Đội của bạn tốn ${costOf(squad)}/${s.budget} điểm.${win.was ? ` Đây là mốc mới, mốc cũ là ${win.was} điểm.` : ''}`) : null,
    won ? rank.el : null,
    raised ? h('p', { class: 'result-note' }, `Sang chặng mới, hạn mức tăng lên ${BUDGETS[tierOf(s.no + 1)]} điểm.`) : null,
    won && next ? h('p', { class: 'result-note' }, `Ải ${next.no}, ${next.chapter.name}. ${next.rule.name}: ${next.rule.desc}`) : null,
    news,
    h('div', { class: 'result-actions' },
      h('button', { class: 'btn', onclick: leave(exits.map) }, 'Về bản đồ'),
      won && boardButton(),
      h('button', { class: 'btn', autofocus: won && last, onclick: leave(exits.again) }, 'Đánh lại'),
      won
        ? next && h('button', { class: 'btn primary', autofocus: true, onclick: leave(() => exits.gather(next.no)) }, `Sang ải ${next.no}`)
        : h('button', { class: 'btn primary', autofocus: true, onclick: leave(() => exits.gather(s.no)) }, 'Sửa đội')),
  ].filter(Boolean) as HTMLElement[], { closable: false, onClose: rank.stop });
}
