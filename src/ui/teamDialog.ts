/** Mã đội hình của Tụ nghĩa: lấy mã gửi cho bạn bè, và xem trước rồi nhận đội từ mã của họ. */
import { decodeProgress, decodeTeam, encodeTeam } from '../cloud/code';
import { FACTION_BY_ID, HOUSES, lookIn } from '../data/factions';
import { PRICES } from '../data/league';
import { UNIT_BY_ID } from '../data/units';
import { portrait } from '../render/figures';
import { leagueOwned, teamsNow } from '../save';
import { HOME, costOf } from '../sim/league';
import { copyField, fill, h, openDialog, setText } from './dom';

/** "Thắng Trận Quan Độ của phe Ngụy để mở." */
function wayTo(id: string): string {
  for (const f of HOUSES) {
    const c = f.chapters.find((x) => x.unlocks.includes(id));
    if (c) return `Thắng ${c.name} của phe ${f.name} để mở.`;
  }
  return '';
}

/** `take` nhận chỗ lưu và những tướng đã mở trong mã. */
export function openTeamCode(at: number, take: (slot: number, ids: string[]) => void): void {
  const owned = leagueOwned(), teams = teamsNow(), mine = teams[at];
  const code = h('input', { id: 'team-mine', readonly: true, class: 'code', onfocus: () => code.select() });
  code.value = mine.ids.length ? encodeTeam(mine.ids) : '';
  const copied = h('p', { class: 'code-note', role: 'status' });

  const input = h('input', { id: 'team-in', class: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': 'team-result' });
  const result = h('p', { id: 'team-result', class: 'code-note', role: 'status' });
  const preview = h('div', {});

  function look(e: Event): void {
    e.preventDefault();
    const ids = decodeTeam(input.value);
    fill(preview);
    if (!ids) {
      setText(result, !input.value.trim() ? 'Hãy nhập mã đội bạn nhận được.'
        : decodeProgress(input.value) ? 'Đây là mã tiến độ, hãy nạp ở mục "Lưu tiến độ" ngoài bản đồ.' : 'Mã không đúng. Hãy so lại từng ký tự với mã được gửi.');
      input.focus();
      return;
    }
    const have = ids.filter((id) => owned.includes(id)), away = ids.length - have.length;
    // Còn chỗ trống thì để vào đó, khỏi mất đội nào.
    const empty = teams.findIndex((t) => !t.ids.length), slot = empty < 0 ? at : empty;
    setText(result, `Đội ${ids.length} tướng, ${costOf(ids)} điểm.${away ? ` Bạn chưa mở ${away} người, họ sẽ được để trống.` : ''}`);
    fill(preview,
      h('ul', { class: 'team-cards' }, ...ids.map((id) => {
        const has = have.includes(id);
        return h('li', { class: has ? '' : 'away' }, portrait(lookIn(FACTION_BY_ID[HOME[id]], id), 52, has ? '#1f5f7d' : '#5c6b6b'),
          h('div', {}, h('strong', {}, UNIT_BY_ID[id].name), h('span', {}, has ? `${PRICES[id]} điểm` : wayTo(id))));
      })),
      h('button', { class: 'btn primary big', disabled: !have.length, onclick: () => { d.close(); take(slot, have); } },
        !have.length ? 'Chưa mở tướng nào trong đội này' : empty < 0 ? `Thay cho ${teams[slot].name}` : `Đưa vào ${teams[slot].name}`));
    preview.querySelector('button')?.scrollIntoView({ block: 'nearest' });
  }

  const d: HTMLDialogElement = openDialog('sheet progress', 'Mã đội hình', [
    h('header', {}, h('h2', {}, 'Mã đội hình'), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    h('h3', {}, 'Gửi đội cho bạn bè'),
    mine.ids.length
      ? h('div', {}, h('label', { for: 'team-mine' }, `Mã của ${mine.name}. Đổi tướng thì mã cũng đổi.`),
        h('div', { class: 'code-row' }, code, h('button', { class: 'btn', onclick: () => { void copyField(code, copied); } }, 'Sao chép')), copied)
      : h('p', {}, `${mine.name} chưa có ai. Chọn tướng rồi mở lại để lấy mã.`),
    h('h3', {}, 'Dùng đội của bạn bè'),
    h('form', { onsubmit: look },
      h('label', { for: 'team-in' }, 'Nhập mã để xem đội trước, chưa đổi gì của bạn.'),
      h('div', { class: 'code-row' }, input, h('button', { class: 'btn primary', type: 'submit' }, 'Xem đội')), result),
    preview,
  ]);
}
