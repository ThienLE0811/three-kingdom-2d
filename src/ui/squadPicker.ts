/** Phần chung của mọi hộp chọn đội hình: lưới thẻ tướng, đếm người, liên kết và nút xuất trận. */
import { ROLE_NAME, type Role } from '../data/types';
import { lookIn, type Faction } from '../data/factions';
import { bondStates } from '../data/squad';
import { UNIT_BY_ID, type Bond } from '../data/units';
import { portrait } from '../render/figures';
import { fill, h, openDialog, setText } from './dom';
import { CARD_FACE } from './prepare';

const ROLES = Object.keys(ROLE_NAME) as Role[];

export interface PointRules {
  price: (id: string) => number;
  /** Câu tóm tắt đội, luôn hiện cạnh nút xuất trận. */
  meter: (ids: string[]) => string;
  /** Vì sao đội chưa ra trận được, rỗng là được. */
  problem: (ids: string[]) => string;
  /** Vì sao riêng người này không ra trận được, rỗng là được. */
  bar: (id: string) => string;
  /** Lời giới thiệu ngắn đứng trước mô tả của tướng. */
  tag: (id: string) => string;
  /** Các nút lọc lưới thẻ. */
  filters: { name: string; has: (id: string) => boolean }[];
  /** Kể tối đa bấy nhiêu liên kết còn thiếu người. */
  hints: number;
}
/** Để hộp mở ra nó đổi cả đội một lúc. */
export interface Picker { set: (ids: string[]) => void }

export interface PickerOptions {
  title: string;
  faction: Faction;
  /** Những tướng được chọn. */
  owned: string[];
  squad: string[];
  size: number;
  /** Những người luôn ra trận, không bỏ ra được. */
  fixed?: string[];
  /** Phải chọn ít nhất bấy nhiêu người, bỏ trống là một. */
  least?: number;
  bonds: Bond[];
  /** Phần giới thiệu trên lưới thẻ. Nhận hàm để hiện chi tiết ở dòng thông tin dưới cùng. */
  intro: (say: (name: string, text: string) => void) => (HTMLElement | null)[];
  /** Câu theo sau số người đã chọn. */
  lead: string;
  store: (ids: string[]) => void;
  /** Bấm xuất trận. */
  go: () => void;
  goLabel?: string;
  /** Phần chỉ có khi lập đội theo điểm ở Tụ nghĩa. */
  points?: PointRules;
  cancel: () => void;
  onClose?: () => void;
}

export function pickSquad(o: PickerOptions): Picker {
  const { owned, size, faction, points } = o;
  const squad = new Set(o.squad);
  let leaving = false;

  const count = h('strong', { class: 'squad-count' });
  const info = h('p', { class: 'squad-info', role: 'status' });
  const links = h('ul', { class: 'squad-bonds' });
  const ready = h('button', { class: 'btn primary big', autofocus: true, onclick: () => {
    leaving = true;
    o.store([...squad]);
    d.close();
    o.go();
  } }, o.goLabel ?? 'Xuất trận');

  const say = (name: string, text: string) => fill(info, h('strong', {}, `${name}. `), text);
  const describe = (id: string) => {
    const u = UNIT_BY_ID[id];
    say(u.name, `${points ? `${points.tag(id)} ` : ''}${ROLE_NAME[u.role]}. ${u.desc}${u.skill ? ` ${u.skill.name}: ${u.skill.desc}` : ''}`);
  };
  const toggle = (id: string) => {
    if (o.fixed?.includes(id)) return say(UNIT_BY_ID[id].name, 'Người dẫn đầu kịch bản này nên luôn lên đường cùng bạn.');
    if (!squad.delete(id)) {
      const bar = points?.bar(id);
      if (bar) return say(UNIT_BY_ID[id].name, bar);
      if (squad.size >= size) return say('Đội đã đủ người', `Bỏ bớt một tướng rồi hãy thêm ${UNIT_BY_ID[id].name}.`);
      squad.add(id);
    }
    if (squad.size || points) o.store([...squad]);
    describe(id);
    draw();
  };

  const cards = ROLES.flatMap((role) => owned.filter((id) => UNIT_BY_ID[id].role === role)).map((id) => {
    const u = UNIT_BY_ID[id];
    return { id, el: h('button', { class: `card pick ${u.role}${points?.bar(id) ? ' barred' : ''}`, onclick: () => toggle(id), onpointerenter: (e: PointerEvent) => e.pointerType === 'mouse' && describe(id) },
      h('span', { class: 'card-face' }, portrait(lookIn(faction, id), ...CARD_FACE), h('span', { class: 'pick-mark', 'aria-hidden': 'true' }, '✓'),
        points && h('span', { class: 'pick-price' }, String(points.price(id)), h('span', { class: 'sr-only' }, ' điểm'))),
      h('span', { class: 'card-name' }, u.name),
      h('span', { class: 'card-sub' }, ROLE_NAME[u.role])) };
  });

  let filter = points?.filters[0];
  const tabs = (points?.filters ?? []).map((f) => ({ f, el: h('button', { class: 'btn', onclick: () => { filter = f; draw(); } }, f.name) }));
  const state = points ? h('p', { class: 'squad-state', role: 'status' }) : null;

  function draw(): void {
    for (const { f, el } of tabs) el.setAttribute('aria-pressed', String(f === filter));
    if (filter) for (const { id, el } of cards) el.hidden = !filter.has(id);
    const problem = points?.problem([...squad]) ?? '';
    if (state) fill(state, h('strong', {}, points!.meter([...squad])), problem && h('span', {}, ` ${problem}`));
    for (const { id, el } of cards) el.setAttribute('aria-pressed', String(squad.has(id)));
    setText(count, `${squad.size}/${size}`);
    ready.disabled = squad.size < (o.least ?? 1) || !!problem;
    // Liên kết đã đủ người đứng trước, nên cắt bớt chỉ mất những cái còn thiếu.
    const states = bondStates(o.bonds, [...squad], owned), on = states.filter((s) => s.on).length;
    fill(links, ...(points ? [...states.slice(0, on), ...states.slice(on).sort((a, b) => (a.bond.need - a.have) - (b.bond.need - b.have)).slice(0, points.hints)] : states).map(({ bond, on, have, missing }) => h('li', { class: `${on ? 'on' : ''}${bond.special ? ' special' : ''}` },
      h('strong', {}, `${bond.name}. `),
      bond.special ? h('em', {}, 'Đặc biệt') : null, bond.special ? ' ' : null,
      on ? bond.desc : `Cần thêm ${bond.need - have} người: ${missing.map((id) => UNIT_BY_ID[id].name).join(', ')}.`)));
    links.hidden = !links.childElementCount;
  }

  const d: HTMLDialogElement = openDialog('sheet squad', o.title, [
    h('header', {}, h('h2', {}, o.title), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    ...o.intro(say),
    h('p', { class: 'squad-lead' }, count, ` ${o.lead}`),
    tabs.length ? h('div', { class: 'squad-filter', role: 'group', 'aria-label': 'Lọc tướng' }, ...tabs.map((t) => t.el)) : null,
    h('div', { class: 'squad-grid' }, ...cards.map((c) => c.el)),
    links,
    h('div', { class: 'squad-go' }, state ? h('div', { class: 'squad-say' }, state, info) : info, ready),
  ].filter(Boolean) as HTMLElement[], { onClose: () => {
    o.onClose?.();
    if (!leaving) o.cancel();
  } });
  say('Chọn cho hợp trận', 'Bấm vào từng tướng để xem chi tiết.');
  draw();
  return { set: (ids) => {
    squad.clear();
    for (const id of ids) squad.add(id);
    draw();
  } };
}
