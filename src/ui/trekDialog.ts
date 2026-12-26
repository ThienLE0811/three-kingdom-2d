/** Các hộp của viễn chinh: lên đường, chọn thưởng, xếp đội cho trận kế, và kết thúc chuyến. */
import { FACTION_BY_ID, lookIn, type Faction } from '../data/factions';
import { SQUAD_SIZE } from '../data/squad';
import { RELIC_BY_ID, TREK_LENGTH, TREK_LEVELS, TREK_START } from '../data/trek';
import { ROLE_NAME } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { portrait } from '../render/figures';
import { currentTrek, save, setTrek } from '../save';
import { accept, bondsAmong, chapterOf, depart, flee, isNew, maxCityOf, newTrek, offersOf, recruits, rulesText, winsOf, withLevel, type Offer, type Trek } from '../sim/trek';
import { fill, h, openDialog, setText } from './dom';
import { prepareBattle } from './prepare';
import { foeRow } from './squadDialog';
import { pickSquad } from './squadPicker';

interface TrekExits { go: (t: Trek) => void; cancel: () => void }

/** Mức cao nhất đang mở. */
export const openLevel = (): number => Math.min((save.trek ?? 0) + 1, TREK_LEVELS);
export const freshTrek = (level: number, faction: Faction): Trek =>
  newTrek(Math.floor(Math.random() * 2 ** 31), Math.min(level, openLevel()), faction.id);

/** Mở đúng chỗ của chuyến đang đi: chưa đi thì chọn ba tướng, vừa thắng thì chọn thưởng, còn lại thì xếp đội. */
export function openTrek(faction: Faction, exits: TrekExits, news: HTMLElement | null = null): void {
  let t = currentTrek() ?? freshTrek(openLevel(), faction);
  const fled = !!t.fighting;
  if (fled) t = flee(t);
  // Đổi phe trước khi lên đường thì lính và màu cờ đổi theo.
  if (isNew(t)) t = { ...t, faction: faction.id };
  setTrek(t);
  if (isNew(t)) departure(t, exits);
  else if (t.reward) rewards(t, exits, news);
  else camp(t, exits, fled);
}

function departure(t: Trek, exits: TrekExits): void {
  const pool = recruits(t), top = openLevel();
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
    title: 'Viễn chinh', faction: FACTION_BY_ID[t.faction], owned: pool, size: TREK_START, least: TREK_START, bonds: bondsAmong(pool), cancel: exits.cancel,
    squad: t.squad.length ? t.squad : pool.slice(0, TREK_START),
    lead: 'tướng lên đường cùng bạn.',
    goLabel: 'Lên đường',
    store: (ids) => setTrek(t = { ...t, squad: ids }),
    go: () => {
      setTrek(t = depart(t, t.squad));
      camp(t, exits);
    },
    intro: () => [
      h('p', {}, `Đánh liền ${TREK_LENGTH} trận trên bản đồ của cả bốn phe, càng về sau càng khó. Thắng mỗi trận thì chọn một phần thưởng: tướng của phe bất kỳ, bảo vật, hoặc sửa thành. Phần thành đã mất không tự lành, thành vỡ thì đi lại từ đầu. Nâng cấp bằng sao không tính.`),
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

function camp(t: Trek, exits: TrekExits, fled = false): void {
  const c = chapterOf(t), faction = FACTION_BY_ID[t.faction];
  prepareBattle(faction, c);
  let quitting = false;
  pickSquad({
    title: `Viễn chinh, trận ${t.route.length}/${TREK_LENGTH}`, faction, owned: t.heroes, squad: t.squad, size: SQUAD_SIZE, bonds: bondsAmong(t.heroes),
    lead: `tướng ra trận.${t.heroes.length > SQUAD_SIZE ? ' Bấm để thêm hoặc bớt.' : ''} Lính luôn đi theo.`,
    store: (ids) => setTrek(t = { ...t, squad: ids }),
    go: () => exits.go(t),
    cancel: () => { if (!quitting) exits.cancel(); },
    intro: (say) => [
      road(t),
      h('div', { class: 'trek-now' },
        h('p', {}, h('strong', {}, `Mức ${t.level}. ${cityLine(t)}`), fled ? ' Lần trước bạn bỏ dở trận này nên thành mất thêm vài độ bền.' : ''),
        h('button', { class: 'btn', onclick: () => abandon(t, () => {
          quitting = true;
          setTrek(freshTrek(t.level, faction));
          document.querySelector<HTMLDialogElement>('dialog.squad')?.close();
          openTrek(faction, exits);
        }) }, 'Bỏ chuyến này')),
      relicList(t),
      h('p', {}, `Trận tới: ${c.name}, ở ${c.place}. Quân địch gồm:`),
      foeRow(c, say),
    ],
  });
}

function abandon(t: Trek, done: () => void): void {
  const d = openDialog('sheet small', 'Bỏ chuyến viễn chinh', [
    h('h2', {}, 'Bỏ chuyến này?'),
    h('p', {}, `Bạn đã thắng ${winsOf(t)}/${TREK_LENGTH} trận. Tướng và bảo vật của chuyến này sẽ mất, và bạn chọn lại ba tướng mới.`),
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
    camp(next, exits);
  };
  const d: HTMLDialogElement = openDialog('sheet trek', 'Chọn phần thưởng', [
    h('header', {}, h('h2', {}, `Thắng trận ${t.route.length}/${TREK_LENGTH}`), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    road(t),
    h('p', {}, `${cityLine(t)} Chọn một phần thưởng rồi đi tiếp:`),
    h('div', { class: 'offers' }, ...offersOf(t).map((o) => offerCard(t, o, () => take(o)))),
    h('p', { class: 'trek-have' }, h('strong', {}, `Đang có ${t.heroes.length} tướng: `), `${names(t.heroes)}.`),
    relicList(t),
    news,
  ].filter(Boolean) as HTMLElement[], { onClose: () => { if (!taken) exits.cancel(); } });
}

/** Hết chuyến: đi trọn mười trận, hoặc thành vỡ giữa đường. `t` là chuyến vừa xong. */
export function trekOver(t: Trek, won: boolean, firstTime: boolean, news: HTMLElement | null, exits: { map: () => void; again: () => void }): void {
  const go = (fn: () => void) => () => { d.close(); fn(); };
  const c = chapterOf(t), up = firstTime && t.level < TREK_LEVELS;
  const text = h('div', { class: 'trek-end' });
  fill(text,
    h('p', {}, won
      ? `Bạn đi trọn ${TREK_LENGTH} trận ở mức ${t.level}, thành còn ${t.city}/${maxCityOf(t)} độ bền.${up ? ` Mức ${t.level + 1} đã mở.` : firstTime ? ' Đây là mức cao nhất, không còn ai cản được bạn.' : ''}`
      : `Chuyến viễn chinh mức ${t.level} dừng ở trận ${t.route.length}/${TREK_LENGTH}, ${c.name}. Lần sau bạn gặp nhóm tướng khác và những bản đồ khác.`),
    h('p', {}, `Đi cùng bạn: ${names(t.heroes)}.`),
    t.relics.length ? h('p', {}, `Bảo vật: ${t.relics.map((id) => RELIC_BY_ID[id].name).join(', ')}.`) : null);
  const d: HTMLDialogElement = openDialog('sheet result', won ? 'Trọn chuyến viễn chinh' : 'Thành thất thủ', [
    h('h2', {}, won ? 'Trọn chuyến viễn chinh' : 'Thành thất thủ'),
    road(won ? { ...t, reward: true } : t),
    text,
    news,
    h('div', { class: 'result-actions' },
      h('button', { class: 'btn', onclick: go(exits.map) }, 'Về bản đồ'),
      h('button', { class: 'btn primary', autofocus: true, onclick: go(exits.again) }, up ? `Đi mức ${t.level + 1}` : 'Đi chuyến mới')),
  ].filter(Boolean) as HTMLElement[], { closable: false });
}
