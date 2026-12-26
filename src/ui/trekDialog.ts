/** Các hộp của viễn chinh: lên đường, chọn thưởng, xếp đội cho trận kế, và kết thúc chuyến. */
import { FACTION_BY_ID, lookIn, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import { EVENT_BY_ID } from '../data/events';
import { SCENARIOS } from '../data/scenarios';
import { RELIC_BY_ID, TREK_LENGTH, TREK_LEVELS, TREK_START } from '../data/trek';
import { ROLE_NAME } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { portrait } from '../render/figures';
import { currentTrek, save, setTrek, toldTale } from '../save';
import { accept, bondsAmong, boostText, chapterById, chapterOf, choicesOf, dealText, depart, flee, isNew, maxCityOf, newTrek, offersOf, outcomeOf, recruits, rulesText, scenarioOf, settle, sizeOf, takeRoad, winsOf, withLevel, type Offer, type Road, type Trek } from '../sim/trek';
import { fill, h, openDialog, setText } from './dom';
import { prepareBattle } from './prepare';
import { foeRow } from './squadDialog';
import { pickSquad } from './squadPicker';

interface TrekExits { go: (t: Trek) => void; cancel: () => void }

/** Mức cao nhất đang mở. */
export const openLevel = (): number => Math.min((save.trek ?? 0) + 1, TREK_LEVELS);
export const freshTrek = (level: number, faction: Faction, scenario?: string): Trek =>
  newTrek(Math.floor(Math.random() * 2 ** 31), Math.min(level, openLevel()), faction.id, scenario);

/** Mở đúng chỗ của chuyến đang đi: chưa đi thì chọn kịch bản, vừa thắng thì chọn thưởng, rồi chuyện dọc đường, ngã rẽ, và xếp đội. */
export function openTrek(faction: Faction, exits: TrekExits, news: HTMLElement | null = null): void {
  let t = currentTrek() ?? freshTrek(openLevel(), faction);
  const fled = !!t.fighting;
  if (fled) t = flee(t);
  // Đổi phe trước khi lên đường thì lính và màu cờ đổi theo.
  if (isNew(t)) t = { ...t, faction: faction.id };
  setTrek(t);
  if (isNew(t)) tales(t, exits);
  else go(t, exits, { fled, news });
}

function go(t: Trek, exits: TrekExits, { fled = false, news = null, told = '' }: { fled?: boolean; news?: HTMLElement | null; told?: string } = {}): void {
  if (t.reward) rewards(t, exits, news);
  else if (t.event) happening(t, exits);
  else if (t.roads) crossroads(t, t.roads, exits);
  else camp(t, exits, fled, told);
}

/** Chọn kịch bản cho chuyến mới. */
function tales(t: Trek, exits: TrekExits): void {
  const faction = FACTION_BY_ID[t.faction];
  let taken = false;
  const d: HTMLDialogElement = openDialog('sheet trek', 'Viễn chinh', [
    h('header', {}, h('h2', {}, 'Viễn chinh'), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    h('p', {}, `Đánh liền ${TREK_LENGTH} trận, càng về sau càng khó. Thắng mỗi trận thì chọn phần thưởng, rồi gặp một chuyện dọc đường hoặc một ngã rẽ. Phần thành đã mất không tự lành, thành vỡ thì đi lại từ đầu. Nâng cấp bằng sao không tính.`),
    h('h3', { class: 'trek-ask' }, 'Chọn một kịch bản'),
    h('div', { class: 'offers tales' }, ...SCENARIOS.map((s) => h('button', { class: 'offer', autofocus: s.id === t.scenario, onclick: () => {
      taken = true;
      const next = s.id === t.scenario ? t : newTrek(t.seed, t.level, t.faction, s.id);
      setTrek(next);
      d.close();
      departure(next, exits);
    } }, portrait(lookIn(faction, s.face), 96, '#1f5f7d'), h('strong', {}, s.name), toldTale(s.id) && h('span', { class: 'offer-tie' }, 'Đã đi trọn'), h('span', {}, s.story), h('span', { class: 'offer-kind' }, s.rule)))),
  ], { onClose: () => { if (!taken) exits.cancel(); } });
}

function departure(t: Trek, exits: TrekExits): void {
  const pool = recruits(t), top = openLevel(), tale = scenarioOf(t);
  let back = false;
  const rules = h('p', { class: 'trek-rules', role: 'status' });
  const levels = Array.from({ length: TREK_LEVELS }, (_, i) => h('button', {
    class: 'btn', disabled: i + 1 > top, title: i + 1 > top ? `Đi trọn mức ${i} để mở` : `Mức ${i + 1}`, 'aria-label': `Mức ${i + 1}`,
    onclick: () => { setTrek(t = withLevel(t, i + 1)); draw(); },
  }, String(i + 1)));
  const draw = () => {
    levels.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === t.level)));
    setText(rules, `Mức ${t.level}. ${rulesText(t.level).join(' ') || 'Mức đầu tiên, không có luật nào thêm.'}${top < TREK_LEVELS ? ` Đi trọn mức ${top} để mở mức ${top + 1}.` : ''}`);
  };
  draw();
  pickSquad({
    title: tale.name, faction: FACTION_BY_ID[t.faction], owned: pool, size: TREK_START, least: TREK_START, fixed: tale.lead, bonds: bondsAmong(pool),
    cancel: () => { if (!back) exits.cancel(); },
    squad: t.squad.length ? t.squad : pool.slice(0, TREK_START),
    lead: tale.lead.length ? `tướng lên đường. ${names(tale.lead)} luôn đi cùng.` : 'tướng lên đường cùng bạn.',
    goLabel: 'Lên đường',
    store: (ids) => setTrek(t = { ...t, squad: ids }),
    go: () => {
      setTrek(t = depart(t, t.squad));
      camp(t, exits);
    },
    intro: () => [
      h('div', { class: 'trek-now' }, h('p', {}, `${tale.story} `, h('strong', { class: 'tale-rule' }, tale.rule)),
        h('button', { class: 'btn', onclick: () => {
          back = true;
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          tales(t, exits);
        } }, 'Đổi kịch bản')),
      h('div', { class: 'trek-levels', role: 'group', 'aria-label': 'Mức khó' }, h('span', {}, 'Mức'), ...levels),
      rules,
    ],
  });
}

const cityLine = (t: Trek) => `Thành còn ${t.city}/${maxCityOf(t)} độ bền.`;

/** Mười chặng của chuyến, chặng đang tới được tô đậm. */
const road = (t: Trek): HTMLElement => h('ol', { class: 'trek-road', 'aria-label': `Đã thắng ${winsOf(t)} trên ${TREK_LENGTH} trận` },
  ...Array.from({ length: TREK_LENGTH }, (_, i) => h('li', { class: i < winsOf(t) ? 'won' : i === winsOf(t) ? 'next' : '', 'aria-hidden': 'true' }, String(i + 1))));

const relicList = (t: Trek): HTMLElement | null => t.relics.length
  ? h('ul', { class: 'trek-relics' }, ...t.relics.map((id) => h('li', {}, h('strong', {}, RELIC_BY_ID[id].name), ` ${RELIC_BY_ID[id].desc}`))) : null;

/** Lời kể ở ba chặng đáng nhớ: lúc lên đường, giữa đường, và trước trận cuối. */
function lineAt(t: Trek): string {
  const [first, middle, last] = scenarioOf(t).lines;
  return { 1: first, 5: middle, [TREK_LENGTH]: last }[t.route.length] ?? '';
}

function camp(t: Trek, exits: TrekExits, fled = false, told = ''): void {
  const c = chapterOf(t), faction = FACTION_BY_ID[t.faction], size = sizeOf(t), line = lineAt(t), change = t.boost && boostText(t.boost);
  prepareBattle(faction, c);
  let quitting = false;
  pickSquad({
    title: `${scenarioOf(t).name}, trận ${t.route.length}/${TREK_LENGTH}`, faction, owned: t.heroes, squad: t.squad, size, bonds: bondsAmong(t.heroes),
    lead: `tướng ra trận.${t.heroes.length > size ? ' Bấm để thêm hoặc bớt.' : ''}${scenarioOf(t).noSoldiers ? ' Kịch bản này không có lính.' : ' Lính luôn đi theo.'}`,
    store: (ids) => setTrek(t = { ...t, squad: ids }),
    go: () => exits.go(t),
    cancel: () => { if (!quitting) exits.cancel(); },
    intro: (say) => [
      road(t),
      told ? h('p', { class: 'trek-told' }, told) : null,
      line ? h('p', { class: 'trek-line' }, line) : null,
      h('div', { class: 'trek-now' },
        h('p', {}, h('strong', {}, `Mức ${t.level}. ${cityLine(t)}`), fled ? ' Lần trước bạn bỏ dở trận này nên thành mất thêm vài độ bền.' : ''),
        h('button', { class: 'btn', onclick: () => abandon(t, () => {
          quitting = true;
          setTrek(freshTrek(t.level, faction, t.scenario));
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          openTrek(faction, exits);
        }) }, 'Bỏ chuyến này')),
      relicList(t),
      change ? h('p', { class: 'trek-told' }, `Riêng trận này: ${change}.`) : null,
      h('p', {}, `Trận tới: ${c.name}, ở ${c.place}. Quân địch gồm:`),
      foeRow(c, say),
    ],
  });
}

function abandon(t: Trek, done: () => void): void {
  const d = openDialog('sheet small', 'Bỏ chuyến viễn chinh', [
    h('h2', {}, 'Bỏ chuyến này?'),
    h('p', {}, `Bạn đã thắng ${winsOf(t)}/${TREK_LENGTH} trận. Tướng và bảo vật của chuyến này sẽ mất, và bạn chọn lại từ đầu.`),
    h('div', { class: 'result-actions' },
      h('button', { class: 'btn', onclick: () => { d.close(); done(); } }, 'Bỏ chuyến'),
      h('button', { class: 'btn primary', autofocus: true, onclick: () => d.close() }, 'Đi tiếp')),
  ]);
}

const names = (ids: string[]) => ids.map((id) => UNIT_BY_ID[id].name).join(', ');

/** Những liên kết mà người này sẽ hoàn thành hoặc góp thêm cho đội. */
function ties(id: string, owned: string[]): string {
  const news = bondsAmong([...owned, id]).filter((b) => b.members.includes(id));
  return news.length ? `Đủ người cho ${news.map((b) => b.name).join(', ')}.` : '';
}

function offerCard(t: Trek, o: Offer, onclick: () => void): HTMLElement {
  if (o.kind === 'hero') {
    const u = UNIT_BY_ID[o.id], tie = ties(o.id, t.heroes);
    return h('button', { class: 'offer', onclick }, portrait(lookIn(FACTION_BY_ID[t.faction], o.id), 96, '#1f5f7d'),
      h('span', { class: 'offer-kind' }, `Tướng, ${ROLE_NAME[u.role].toLowerCase()}, ${u.cost} quân lương`), h('strong', {}, u.name),
      h('span', {}, u.desc), u.skill && h('span', {}, `${u.skill.name}: ${u.skill.desc}`), tie && h('span', { class: 'offer-tie' }, tie));
  }
  const [kind, name, desc] = o.kind === 'repair'
    ? ['Sửa thành', `Thêm ${o.amount} độ bền`, `Thành từ ${t.city} lên ${t.city + o.amount} độ bền.`]
    : ['Bảo vật', RELIC_BY_ID[o.id].name, `${RELIC_BY_ID[o.id].desc} Có tác dụng tới hết chuyến.`];
  return h('button', { class: 'offer', onclick }, h('span', { class: `offer-art ${o.kind}`, 'aria-hidden': 'true' }), h('span', { class: 'offer-kind' }, kind), h('strong', {}, name), h('span', {}, desc));
}

function rewards(t: Trek, exits: TrekExits, news: HTMLElement | null): void {
  let taken = false;
  const take = (o: Offer) => {
    taken = true;
    const next = accept(t, o);
    setTrek(next);
    d.close();
    go(next, exits);
  };
  const d: HTMLDialogElement = openDialog('sheet trek', 'Chọn phần thưởng', [
    h('header', {}, h('h2', {}, `Thắng trận ${t.route.length}/${TREK_LENGTH}`), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    road(t),
    h('p', {}, `${cityLine(t)} ${t.reward! > 1 ? `Bạn được chọn ${t.reward} phần thưởng, mỗi lần một phần:` : 'Chọn một phần thưởng rồi đi tiếp:'}`),
    h('div', { class: 'offers' }, ...offersOf(t).map((o) => offerCard(t, o, () => take(o)))),
    h('p', { class: 'trek-have' }, h('strong', {}, `Đang có ${t.heroes.length} tướng: `), `${names(t.heroes)}.`),
    relicList(t),
    news,
  ].filter(Boolean) as HTMLElement[], { onClose: () => { if (!taken) exits.cancel(); } });
}

/** Khung chung của chuyện dọc đường và ngã rẽ. Đóng lại thì lần sau mở ra vẫn ở đúng chỗ này. */
function stop(t: Trek, exits: TrekExits, title: string, text: string, cards: (close: (then: () => void) => void) => HTMLElement[], cls = ''): void {
  let taken = false;
  const d: HTMLDialogElement = openDialog('sheet trek', title, [
    h('header', {}, h('h2', {}, title), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    road(t),
    h('p', { class: 'trek-line' }, text),
    h('div', { class: `offers ${cls}` }, ...cards((then) => { taken = true; d.close(); then(); })),
    h('p', { class: 'trek-have' }, h('strong', {}, `${cityLine(t)} Đang có ${t.heroes.length} tướng: `), `${names(t.heroes)}.`),
    relicList(t),
  ].filter(Boolean) as HTMLElement[], { onClose: () => { if (!taken) exits.cancel(); } });
}

function happening(t: Trek, exits: TrekExits): void {
  const e = EVENT_BY_ID[t.event!];
  stop(t, exits, e.name, e.text, (close) => choicesOf(t, e).map((o) => h('button', { class: 'offer choice', onclick: () => close(() => {
    const got = outcomeOf(o), next = settle(t, got);
    setTrek(next);
    // Chỉ khi có may rủi thì mới cần báo lại đã được gì.
    go(next, exits, { told: o.orElse ? `${o.lucky ? 'Gặp may!' : 'Không may rồi.'} ${dealText(got)}` : '' });
  }) }, h('strong', {}, o.label),
  o.orElse
    ? h('span', {}, `Năm ăn năm thua. Được: ${dealText(o.deal)} Thua: ${dealText(o.orElse)}`)
    : h('span', {}, dealText(o.deal)))), 'choices');
}

function crossroads(t: Trek, roads: Road[], exits: TrekExits): void {
  const faction = FACTION_BY_ID[t.faction];
  stop(t, exits, 'Ngã rẽ', 'Đường chia làm hai. Một lối dễ đi, một lối hiểm hơn nhưng phần thưởng cũng nhiều hơn.', (close) => roads.map((r) => {
    const c = chapterById(r.chapter), boss = c.waves[c.waves.length - 1].map((g) => ENEMY_BY_ID[g.type]).find((e) => e.boss)!;
    return h('button', { class: 'offer', onpointerenter: () => prepareBattle(faction, c), onclick: () => close(() => {
      const next = takeRoad(t, r);
      setTrek(next);
      go(next, exits);
    }) }, portrait(boss.look!, 96, '#6e2b25'), h('span', { class: 'offer-kind' }, r.name), h('strong', {}, c.name),
    h('span', {}, `Ở ${c.place}, chủ tướng địch là ${boss.name}.`),
    h('span', { class: r.boost ? 'offer-tie' : '' }, r.boost ? `${cap(boostText(r.boost))}.` : 'Không có gì khác thường.'));
  }), 'roads');
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Hết chuyến: đi trọn mười trận, hoặc thành vỡ giữa đường. `t` là chuyến vừa xong. */
export function trekOver(t: Trek, won: boolean, firstTime: boolean, news: HTMLElement | null, exits: { map: () => void; again: () => void }): void {
  const leave = (fn: () => void) => () => { d.close(); fn(); };
  const tale = scenarioOf(t), c = chapterOf(t), up = firstTime && t.level < TREK_LEVELS;
  const text = h('div', { class: 'trek-end' });
  fill(text,
    won ? h('p', { class: 'trek-line' }, tale.lines[3]) : null,
    h('p', {}, won
      ? `${tale.name}: bạn đi trọn ${TREK_LENGTH} trận ở mức ${t.level}, thành còn ${t.city}/${maxCityOf(t)} độ bền.${up ? ` Mức ${t.level + 1} đã mở.` : firstTime ? ' Đây là mức cao nhất, không còn ai cản được bạn.' : ''}`
      : `${tale.name}, mức ${t.level}: chuyến đi dừng ở trận ${t.route.length}/${TREK_LENGTH}, ${c.name}. Lần sau bạn gặp nhóm tướng khác và những bản đồ khác.`),
    h('p', {}, `Đi cùng bạn: ${names(t.heroes)}.`),
    t.relics.length ? h('p', {}, `Bảo vật: ${t.relics.map((id) => RELIC_BY_ID[id].name).join(', ')}.`) : null);
  const d: HTMLDialogElement = openDialog('sheet result', won ? 'Trọn chuyến viễn chinh' : 'Thành thất thủ', [
    h('h2', {}, won ? 'Trọn chuyến viễn chinh' : 'Thành thất thủ'),
    road(won ? { ...t, reward: 1 } : t),
    text,
    news,
    h('div', { class: 'result-actions' },
      h('button', { class: 'btn', onclick: leave(exits.map) }, 'Về bản đồ'),
      h('button', { class: 'btn primary', autofocus: true, onclick: leave(exits.again) }, up ? `Đi mức ${t.level + 1}` : 'Đi chuyến mới')),
  ].filter(Boolean) as HTMLElement[], { closable: false });
}
