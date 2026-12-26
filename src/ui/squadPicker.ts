/** Phần chung của mọi hộp chọn đội hình: lưới thẻ tướng, đếm người, liên kết và nút xuất trận. */
import { ROLE_NAME, type Role } from '../data/types';
import { lookIn, type Faction } from '../data/factions';
import { bondStates } from '../data/squad';
import { UNIT_BY_ID, type Bond } from '../data/units';
import { portrait } from '../render/figures';
import { fill, h, openDialog, setText } from './dom';
import { CARD_FACE } from './prepare';

const ROLES = Object.keys(ROLE_NAME) as Role[];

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
  cancel: () => void;
  onClose?: () => void;
}

export function pickSquad(o: PickerOptions): void {
  const { owned, size, faction } = o;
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
    say(u.name, `${ROLE_NAME[u.role]}. ${u.desc}${u.skill ? ` ${u.skill.name}: ${u.skill.desc}` : ''}`);
  };
  const toggle = (id: string) => {
    if (o.fixed?.includes(id)) return say(UNIT_BY_ID[id].name, 'Người dẫn đầu kịch bản này nên luôn lên đường cùng bạn.');
    if (!squad.delete(id)) {
      if (squad.size >= size) return say('Đội đã đủ người', `Bỏ bớt một tướng rồi hãy thêm ${UNIT_BY_ID[id].name}.`);
      squad.add(id);
    }
    if (squad.size) o.store([...squad]);
    describe(id);
    draw();
  };

  const cards = ROLES.flatMap((role) => owned.filter((id) => UNIT_BY_ID[id].role === role)).map((id) => {
    const u = UNIT_BY_ID[id];
    return { id, el: h('button', { class: `card pick ${u.role}`, onclick: () => toggle(id), onpointerenter: (e: PointerEvent) => e.pointerType === 'mouse' && describe(id) },
      h('span', { class: 'card-face' }, portrait(lookIn(faction, id), ...CARD_FACE), h('span', { class: 'pick-mark', 'aria-hidden': 'true' }, '✓')),
      h('span', { class: 'card-name' }, u.name),
      h('span', { class: 'card-sub' }, ROLE_NAME[u.role])) };
  });

  function draw(): void {
    for (const { id, el } of cards) el.setAttribute('aria-pressed', String(squad.has(id)));
    setText(count, `${squad.size}/${size}`);
    ready.disabled = squad.size < (o.least ?? 1);
    fill(links, ...bondStates(o.bonds, [...squad], owned).map(({ bond, on, have, missing }) => h('li', { class: `${on ? 'on' : ''}${bond.special ? ' special' : ''}` },
      h('strong', {}, `${bond.name}. `),
      bond.special ? h('em', {}, 'Đặc biệt') : null, bond.special ? ' ' : null,
      on ? bond.desc : `Cần thêm ${bond.need - have} người: ${missing.map((id) => UNIT_BY_ID[id].name).join(', ')}.`)));
    links.hidden = !links.childElementCount;
  }

  const d: HTMLDialogElement = openDialog('sheet squad', o.title, [
    h('header', {}, h('h2', {}, o.title), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    ...o.intro(say),
    h('p', { class: 'squad-lead' }, count, ` ${o.lead}`),
    h('div', { class: 'squad-grid' }, ...cards.map((c) => c.el)),
    links,
    h('div', { class: 'squad-go' }, info, ready),
  ].filter(Boolean) as HTMLElement[], { onClose: () => {
    o.onClose?.();
    if (!leaving) o.cancel();
  } });
  say('Chọn cho hợp trận', 'Bấm vào từng tướng để xem chi tiết.');
  draw();
}
