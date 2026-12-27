import { FACTIONS, rosterOf, type FactionId } from '../data/factions';
import { UNIT_BY_ID } from '../data/units';
import { paintBackdrop } from '../render/backdrop';
import { groupPortrait } from '../render/figures';
import { ownedUnits, save, starsOf, wonHard } from '../save';
import { h } from './dom';
import { openProgress } from './progressDialog';

/** Mỗi phe một lá cờ. Bấm vào cờ là chọn phe. */
export function factionScreen(root: HTMLElement, onPick: (id: FactionId) => void): () => void {
  const banners = FACTIONS.map((f) => {
    const won = f.chapters.filter((c) => save.stars[c.id]).length;
    const stars = starsOf(f);
    const hard = f.chapters.filter((c) => wonHard(c.id)).length;
    const generals = rosterOf(f).filter((id) => !UNIT_BY_ID[id].soldier);
    const have = ownedUnits(f).filter((id) => !UNIT_BY_ID[id].soldier).length;
    const progress = won
      ? `Đã thắng ${won}/${f.chapters.length} trận, ${stars} sao${hard ? `, ${hard} huy hiệu Khó` : ''}, có ${have}/${generals.length} tướng`
      : `${f.chapters.length} trận, ${generals.length} tướng`;
    return h('button', { class: 'banner-flag', style: `--faction:${f.color};--faction-dark:${f.dark}`, onclick: () => onPick(f.id) },
      h('span', { class: 'flag-lord' }, groupPortrait(UNIT_BY_ID[f.escorts[0]].look, UNIT_BY_ID[f.lord].look, UNIT_BY_ID[f.escorts[1]].look)),
      h('span', { class: 'flag-body' },
        h('span', { class: 'flag-name' }, f.name),
        h('span', { class: 'flag-lordname' }, UNIT_BY_ID[f.lord].name),
        h('span', { class: 'flag-style' }, f.style),
        h('span', { class: 'flag-progress' }, progress)));
  });
  root.replaceChildren(h('main', { class: 'choose' }, h('div', { class: 'choose-scene' }, paintBackdrop()),
    h('header', {}, h('h1', {}, 'Tam Quốc Thủ Thành'), h('div', { class: 'choose-lead' },
      h('p', {}, 'Chọn phe để ra trận. Mỗi phe có chiến dịch và tiến độ riêng, đổi lúc nào cũng được.'),
      h('button', { class: 'btn', onclick: openProgress }, 'Lấy tiến độ từ máy khác'))),
    h('div', { class: 'flags' }, ...banners)));
  return () => {};
}
