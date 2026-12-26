import { houseOf, type Faction } from '../data/factions';
import { upgradesOf } from '../data/upgrades';
import { buyUpgrade, levelsOf, resetUpgrades, starsLeft, starsOf } from '../save';
import { fill, h, openDialog, setText } from './dom';
import { playUi } from '../audio';

/** Có nâng cấp nào mua được ngay không, để nhắc người chơi sau trận. */
export function canBuyUpgrade(f: Faction): boolean {
  const levels = levelsOf(f), left = starsLeft(f);
  return upgradesOf(f.id).some((u) => u.costs[levels[u.id] ?? 0] <= left);
}

/** Đổi sao lấy nâng cấp lâu dài cho phe đang chơi. */
export function openUpgrades(faction: Faction, onClose?: () => void): void {
  const purse = h('p', { class: 'upgrade-purse', role: 'status' });
  const list = h('ul', { class: 'upgrade-list' });
  const reset = h('button', { class: 'btn', onclick: () => { resetUpgrades(faction); draw(); } }, 'Lấy lại hết sao');

  function draw(focus?: string): void {
    const levels = levelsOf(faction), left = starsLeft(faction), all = starsOf(faction);
    setText(purse, all ? `Còn ${left} sao để dùng, đã dùng ${all - left}.` : 'Bạn chưa có sao nào. Thắng một trận để nhận sao.');
    reset.disabled = left === all;
    fill(list, ...upgradesOf(faction.id).map((u) => {
      const level = levels[u.id] ?? 0, max = u.costs.length, cost = u.costs[level];
      return h('li', { class: 'upgrade-row' },
        h('div', {},
          h('h3', {}, u.name, ' ', h('span', { class: 'pips', role: 'img', 'aria-label': `cấp ${level} trên ${max}` }, '●'.repeat(level), h('span', { class: 'off' }, '●'.repeat(max - level)))),
          level > 0 && h('p', { class: 'upgrade-now' }, u.text(u.step * level)),
          level < max && h('p', {}, h('strong', {}, `Cấp ${level + 1}: `), u.text(u.step * (level + 1)))),
        h('button', {
          class: level < max && cost <= left ? 'btn primary' : 'btn', 'data-id': u.id, disabled: level >= max || cost > left,
          'aria-label': level < max ? `Nâng ${u.name}, tốn ${cost} sao` : `${u.name} đã đủ cấp`,
          onclick: () => { if (buyUpgrade(faction, u)) playUi('upgrade'); draw(u.id); },
        }, level < max ? `Nâng: ${cost} ★` : 'Đủ cấp'));
    }));
    if (focus) (list.querySelector<HTMLElement>(`[data-id="${focus}"]:enabled`) ?? list.querySelector<HTMLElement>('button:enabled') ?? reset).focus();
  }
  draw();

  const d = openDialog('sheet upgrades', 'Nâng cấp', [
    h('header', {}, h('h2', {}, `Nâng cấp ${houseOf(faction)}`), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    purse,
    list,
    h('div', { class: 'upgrade-foot' },
      reset,
      h('p', {}, 'Lấy lại sao không mất gì. Nâng cấp dùng cho các trận theo truyện, không tính ở vô tận để kỷ lục công bằng.')),
  ], { onClose });
}
