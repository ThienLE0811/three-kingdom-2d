import type { Faction } from '../data/factions';
import { FEATS, featSections, type Feat } from '../data/feats';
import { save, settleFeats } from '../save';
import { h, openDialog } from './dom';

export const featCount = (): string => `${FEATS.filter((f) => save.marks?.[f.id]).length}/${FEATS.length}`;

const seal = (on: boolean) => h('span', { class: `feat-seal${on ? ' on' : ''}`, role: 'img', 'aria-label': on ? 'đã đạt' : 'chưa đạt' }, '★');

function row(f: Feat): HTMLElement {
  const on = !!save.marks?.[f.id];
  const t = on ? undefined : f.tally?.(save);
  const missing = t?.missing?.length && t.have > 0 ? `Còn thiếu: ${t.missing.join(', ')}.` : '';
  return h('li', { class: on ? 'feat on' : 'feat' }, seal(on),
    h('div', {}, h('strong', {}, f.name), h('p', {}, f.desc), missing && h('p', { class: 'feat-missing' }, missing)),
    t && h('span', { class: 'feat-count' }, `${t.have}/${t.need}`));
}

export function openFeats(faction: Faction): void {
  settleFeats();
  const d = openDialog('sheet feats', 'Thành tựu', [
    h('header', {}, h('h2', {}, 'Thành tựu'), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    h('p', {}, `Đã đạt ${featCount()}. Thành tựu chỉ để ghi công, không làm quân mình mạnh thêm.`),
    ...featSections(faction.id).flatMap(({ title, feats }) => [h('h3', {}, title), h('ul', { class: 'feat-list' }, ...feats.map(row))]),
  ]);
}

/** Phần báo thành tựu vừa đạt trong hộp kết quả trận. */
export const newFeats = (feats: Feat[]): HTMLElement | null => feats.length
  ? h('section', { class: 'feat-new', 'aria-label': 'Thành tựu mới' }, h('h3', {}, 'Thành tựu mới'),
    h('ul', { class: 'feat-list' }, ...feats.map((f) => h('li', { class: 'feat on' }, seal(true), h('div', {}, h('strong', {}, f.name), h('p', {}, f.desc))))))
  : null;
