import { lookIn, type Faction } from '../data/factions';
import { portrait } from '../render/figures';
import type { Battle } from '../sim/battle';
import { reportOf, type ReportRow } from '../sim/report';
import { h } from './dom';

const num = (n: number) => Math.round(n).toLocaleString('vi-VN');
const orDash = (n: number) => (Math.round(n) ? num(n) : '–');

/** Ba người nổi bật luôn hiện, bảng đủ cả đội thì bấm mới mở. Chưa ai ra trận thì không có gì. */
export function battleReport(battle: Battle, faction: Faction): HTMLElement | null {
  const { rows, best, helpers } = reportOf(battle);
  if (!rows.length) return null;
  const face = (r: ReportRow, size: number) => portrait(lookIn(faction, r.def.id), size, '#1f5f7d');
  const star = (label: string, r: ReportRow | undefined, text: (r: ReportRow) => string) => r && h('li', {},
    face(r, 56), h('span', {}, h('span', { class: 'mvp-label' }, label), h('strong', {}, r.def.name), h('span', {}, text(r))));
  const cell = (n: number) => h('td', {}, orDash(n));
  return h('section', { class: 'report' },
    h('ul', { class: 'mvps' },
      star('Đánh đau nhất', best.damage, (r) => `${num(r.damage)} sát thương`),
      star('Chữa nhiều nhất', best.healed, (r) => `hồi ${num(r.healed)} máu`),
      star('Chặn nhiều nhất', best.held, (r) => `${num(r.held)} tên địch`)),
    h('details', {},
      h('summary', {}, 'Xem công của cả đội'),
      h('div', { class: 'report-scroll' }, h('table', {},
        h('thead', {}, h('tr', {}, ...['Tướng', 'Sát thương', 'Hạ', 'Hồi máu', 'Chặn', 'Chịu đòn'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, ...rows.map((r) => h('tr', {},
          h('th', { scope: 'row' }, h('span', { class: 'report-name' }, face(r, 34), r.def.name)),
          h('td', { class: 'report-dmg', style: `--share:${(r.share * 100).toFixed(1)}%` }, orDash(r.damage), r.share >= 0.005 && h('small', {}, ` ${Math.round(r.share * 100)}%`)),
          cell(r.kills), cell(r.healed), cell(r.held), cell(r.taken)))))),
      helpers.length ? h('p', { class: 'report-note' }, `${helpers.map((d) => d.name).join(', ')} còn có hào quang giúp người đứng gần. Phần đó tính vào công của người được giúp.`) : null));
}
