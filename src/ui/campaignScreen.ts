import { ACT_SIZE, lookIn, type Faction } from '../data/factions';
import { HARD_SQUAD, hardExtra, type Mode } from '../data/hard';
import { today } from '../data/day';
import { UNIT_BY_ID } from '../data/units';
import { ENEMY_BY_ID } from '../data/enemies';
import { PHASES } from '../data/phases';
import { portrait } from '../render/figures';
import { paintCampaign } from '../render/campaignMap';
import { reachedIndex, save, settleFeats, starsLeft, wonHard } from '../save';
import { fill, h, setText, starRow } from './dom';
import { openGuide, openRoster } from './roster';
import { onBoard } from '../cloud/board';
import { hasCloud } from '../cloud/host';
import { myRank, openBoard } from './boardDialog';
import { dailyScore } from './dailyDialog';
import { featCount, openFeats } from './featDialog';
import { openProgress } from './progressDialog';
import { canBuyUpgrade, openUpgrades } from './upgradeDialog';
import { prepareBattle } from './prepare';
import { musicOn, toggleMusic } from './sound';

export interface CampaignExits { start: (index: number, mode?: Mode) => void; change: () => void; daily: () => void; trek: () => void; league: () => void }

export function campaignScreen(root: HTMLElement, faction: Faction, exits: CampaignExits, focusIndex?: number): () => void {
  const { chapters } = faction;
  const reached = reachedIndex(faction);
  let chosen = Math.min(focusIndex ?? reached, reached);
  const actOf = (i: number) => Math.floor(i / ACT_SIZE);
  let act = actOf(chosen);

  // Tiến độ có từ trước, hoặc vừa nạp từ tài khoản, có thể đã đủ vài thành tựu.
  settleFeats();

  const map = h('canvas', { class: 'world', 'aria-hidden': 'true' });
  const nodes = chapters.map((c, i) => h('button', {
    class: i > reached ? 'node locked' : 'node', style: `left:${c.mapPos[0] * 100}%;top:${c.mapPos[1] * 100}%`,
    onclick: () => { chosen = i; render(); },
  },
    h('span', { class: 'node-flag' }, String(i + 1)),
    h('span', { class: 'node-name' }, c.place),
    i > reached ? h('span', { class: 'sr-only' }, 'chưa mở') : null,
    save.stars[c.id] ? starRow(save.stars[c.id]) : null,
    wonHard(c.id) ? h('span', { class: 'hard-mark', title: 'Đã thắng bản Khó' }, 'Khó') : null));
  const nodeBox = h('div', {});
  const tabs = faction.acts.map((name, a) => {
    const part = chapters.slice(a * ACT_SIZE, (a + 1) * ACT_SIZE);
    const won = part.filter((c) => save.stars[c.id]).length;
    return h('button', {
      class: a > actOf(reached) ? 'act locked' : 'act', title: name,
      onclick: () => { if (a !== act) showAct(a); },
    },
      h('span', { class: 'act-no' }, `Hồi ${a + 1}`),
      h('span', { class: 'act-count' }, `${won}/${part.length}`),
      h('span', { class: 'act-name' }, name));
  });
  const musicBtn = h('button', { class: 'btn', 'aria-pressed': String(musicOn()), onclick: () => { toggleMusic(); musicBtn.setAttribute('aria-pressed', String(musicOn())); } }, 'Nhạc');
  const upgradeBtn = h('button', { class: 'btn', onclick: () => openUpgrades(faction, drawUpgrade) });
  function drawUpgrade(): void {
    const left = starsLeft(faction);
    setText(upgradeBtn, left ? `Nâng cấp ${left}★` : 'Nâng cấp');
    upgradeBtn.classList.toggle('primary', canBuyUpgrade(faction));
  }
  drawUpgrade();
  const detail = h('section', { class: 'brief', 'aria-live': 'polite' });
  const field = h('div', { class: 'world-field' }, map, nodeBox);
  const screen = h('main', { class: 'campaign', style: `--faction:${faction.color};--faction-dark:${faction.dark}` },
    field,
    h('header', { class: 'title-block' },
      h('h1', {}, 'Tam Quốc ', h('br'), 'Thủ Thành'),
      h('div', { class: 'title-actions' },
        h('button', { class: `btn daily-go${reached > 0 && !dailyScore(today()) ? ' primary' : ''}`, title: 'Thử thách ngày', onclick: () => exits.daily() }, 'Thử thách'),
        h('button', { class: 'btn trek-go', onclick: () => exits.trek() }, 'Viễn chinh'),
        h('button', { class: 'btn league-go', title: 'Tự lập đội đi qua các ải', onclick: () => exits.league() }, 'Tụ nghĩa'),
        h('button', { class: 'btn feat-go', title: `Đã đạt ${featCount()}`, onclick: () => openFeats(faction) }, 'Thành tựu'),
        h('button', { class: 'btn', title: 'Đổi phe', onclick: exits.change }, `Phe ${faction.name}`, h('span', { class: 'roomy' }, ', đổi phe')),
        h('button', { class: 'btn', onclick: () => openRoster(faction) }, 'Danh tướng'),
        upgradeBtn,
        h('button', { class: 'btn', title: 'Lưu tiến độ', onclick: openProgress }, 'Lưu', h('span', { class: 'roomy' }, ' tiến độ')),
        hasCloud() && h('button', { class: 'btn', onclick: () => openBoard(chapters[chosen].id) }, 'Xếp hạng'),
        h('button', { class: 'btn', onclick: () => openGuide(faction) }, 'Cách chơi'),
        musicBtn)),
    h('nav', { class: 'acts', 'aria-label': 'Các hồi' }, ...tabs),
    detail);

  const record = h('p', {});
  let preparing = 0;
  function drawRecord(): void {
    const { id } = chapters[chosen];
    const rank = myRank(id);
    setText(record, save.best[id] ? `Kỷ lục: ${save.best[id]} đợt${rank && `, ${rank}`}` : 'Địch kéo đến không ngừng. Bạn trụ được bao lâu?');
  }

  /** Mở một hồi: chọn sẵn trận xa nhất đã mở trong hồi, hoặc trận đầu nếu cả hồi còn khóa. */
  function showAct(a: number): void {
    act = a;
    const first = a * ACT_SIZE;
    chosen = Math.max(first, Math.min(reached, first + ACT_SIZE - 1));
    drawAct();
    render();
    paint();
  }

  function drawAct(): void {
    fill(nodeBox, ...nodes.slice(act * ACT_SIZE, (act + 1) * ACT_SIZE));
    tabs.forEach((t, a) => t.setAttribute('aria-pressed', String(a === act)));
  }

  function render(): void {
    nodes.forEach((n, i) => {
      n.classList.toggle('chosen', i === chosen);
      if (i === chosen) n.setAttribute('aria-current', 'true');
      else n.removeAttribute('aria-current');
    });
    const c = chapters[chosen];
    const boss = c.waves[c.waves.length - 1].map((g) => ENEMY_BY_ID[g.type]).find((e) => e.boss)!;
    const won = !!save.stars[c.id];
    const locked = chosen > reached;
    fill(detail,
      h('p', { class: 'brief-act' }, `Hồi ${act + 1}: ${faction.acts[act]}`),
      h('p', { class: 'brief-year' }, `Trận ${chosen + 1}, năm ${c.year}`),
      h('h2', {}, c.name),
      h('p', {}, c.summary),
      h('div', { class: 'brief-boss' }, portrait(boss.look!, 72, '#6e2b25'),
        h('div', {}, h('p', {}, h('strong', {}, `Chủ tướng địch: ${boss.name}`)), h('p', {}, boss.hint, PHASES[c.id] && ` ${PHASES[c.id].at ? 'Còn nửa máu thì đổi cách đánh.' : 'Ngã xuống chưa chắc đã xong.'}`))),
      c.unlocks.length && !won
        ? h('div', { class: 'brief-reward' }, ...c.unlocks.map((id) => portrait(lookIn(faction, id), 44, '#1f5f7d')),
          h('p', {}, `Thắng trận, ${c.unlocks.map((id) => UNIT_BY_ID[id].name).join(' và ')} gia nhập.`))
        : won ? h('div', { class: 'brief-reward' }, starRow(save.stars[c.id]), h('p', {}, 'Đã giữ được thành.')) : null,
      locked
        ? h('p', { class: 'brief-locked' }, `Thắng trận ${chosen}, ${chapters[chosen - 1].name}, để mở trận này.`)
        : h('button', { class: 'btn primary big', onclick: () => exits.start(chosen) }, won ? 'Đánh lại trận này' : 'Ra trận'),
      won
        ? h('div', { class: 'brief-more' },
          h('button', { class: 'btn', onclick: () => exits.start(chosen, 'hard') }, 'Bản Khó'),
          h('p', {}, wonHard(c.id) ? 'Đã có huy hiệu Khó.' : `Địch mạnh hơn ${hardExtra(c)}, chỉ mang ${HARD_SQUAD} tướng.`),
          h('button', { class: 'btn', onclick: () => exits.start(chosen, 'endless') }, 'Thủ vô tận'),
          record)
        : locked ? null : h('p', { class: 'brief-hint' }, 'Thắng trận sẽ mở bản Khó và chế độ vô tận ở đây.'));
    drawRecord();
    if (!locked) {
      clearTimeout(preparing);
      preparing = window.setTimeout(() => prepareBattle(faction, c), 150);
    }
  }

  const paint = () => paintCampaign(map, field.clientWidth, field.clientHeight,
    chapters.slice(act * ACT_SIZE, (act + 1) * ACT_SIZE).map((c) => c.mapPos), Math.min(reached - act * ACT_SIZE, ACT_SIZE - 1), faction.color);
  root.replaceChildren(screen);
  drawAct();
  render();
  const ro = new ResizeObserver(paint);
  ro.observe(field);
  const stopBoard = onBoard(drawRecord);
  return () => { clearTimeout(preparing); ro.disconnect(); stopBoard(); };
}
