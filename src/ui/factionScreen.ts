import { FACTIONS, rosterOf, type FactionId } from '../data/factions';
import { UNIT_BY_ID } from '../data/units';
import { groupPortrait } from '../render/figures';
import { ownedUnits, save } from '../save';
import { h } from './dom';
import { openProgress } from './progressDialog';

/** Ba lá cờ của ba nước. Bấm vào cờ là chọn phe. */
export function factionScreen(root: HTMLElement, onPick: (id: FactionId) => void): () => void {
  const banners = FACTIONS.map((f) => {
    const won = f.chapters.filter((c) => save.stars[c.id]).length;
    const stars = f.chapters.reduce((n, c) => n + (save.stars[c.id] ?? 0), 0);
    const generals = rosterOf(f).filter((id) => !UNIT_BY_ID[id].soldier);
    const have = ownedUnits(f).filter((id) => !UNIT_BY_ID[id].soldier).length;
    const progress = won
      ? `Đã thắng ${won}/${f.chapters.length} trận, ${stars} sao, có ${have}/${generals.length} tướng`
      : `${f.chapters.length} trận, ${generals.length} tướng`;
    return h('button', { class: 'banner-flag', style: `--faction:${f.color};--faction-dark:${f.dark}`, onclick: () => onPick(f.id) },
      h('span', { class: 'flag-lord' }, groupPortrait(UNIT_BY_ID[f.escorts[0]].look, UNIT_BY_ID[f.lord].look, UNIT_BY_ID[f.escorts[1]].look)),
      h('span', { class: 'flag-body' },
        h('span', { class: 'flag-name' }, f.name),
        h('span', { class: 'flag-lordname' }, UNIT_BY_ID[f.lord].name),
        h('span', { class: 'flag-style' }, f.style),
        h('span', { class: 'flag-progress' }, progress)));
  });
  root.replaceChildren(h('main', { class: 'choose' },
    h('header', {}, h('h1', {}, 'Tam Quốc Thủ Thành'), h('div', { class: 'choose-lead' },
      h('p', {}, 'Chọn phe để ra trận. Mỗi phe có chiến dịch và tiến độ riêng, đổi lúc nào cũng được.'),
      h('button', { class: 'btn', onclick: openProgress }, 'Lấy tiến độ từ máy khác'))),
    h('div', { class: 'flags' }, ...banners)));
  return () => {};
}
