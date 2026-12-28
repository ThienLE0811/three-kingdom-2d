import { dayLabel, today } from '../data/day';
import { FACTIONS } from '../data/factions';
import { weekLabel, weekOf } from '../data/week';
import { board, joinBoard, joined, leaveBoard, namesOf, onBoard } from '../cloud/board';
import { ALL_MAPS, DAILY, LEAGUE, WEEKLY, rankPlayers, visibleRows } from '../cloud/rank';
import { fill, h, openDialog, setText } from './dom';

/** Hạng của người chơi ở một bản đồ, ở thử thách hôm nay hoặc ở một kiểu Tụ nghĩa, bỏ trống khi chưa có. */
export function myRank(map: string): string {
  const rows = rankPlayers(board.players, map, today());
  const mine = rows.find((r) => r.id === board.me);
  return mine ? `hạng ${mine.rank}/${rows.length}` : '';
}

export function openBoard(map: string): void {
  const select = h('select', { id: 'board-map', onchange: () => { void draw(); } },
    h('option', { value: DAILY }, `Thử thách hôm nay (${dayLabel(today())})`),
    h('option', { value: WEEKLY }, `Tụ nghĩa tuần này (${weekLabel(weekOf(today()))})`),
    h('option', { value: LEAGUE }, 'Tụ nghĩa, 30 ải'),
    h('option', { value: ALL_MAPS }, 'Vô tận: cộng mọi bản đồ'),
    ...FACTIONS.map((f) => h('optgroup', { label: `Phe ${f.name}` }, ...f.chapters.map((c) => h('option', { value: c.id }, c.place)))));
  select.value = map;
  const note = h('p', { class: 'board-note', role: 'status' });
  const how = h('p', { class: 'board-how' }, 'Ai qua nhiều ải hơn thì đứng trên. Bằng nhau thì so tổng điểm chiêu mộ của đội rẻ nhất từng thắng ở mỗi ải, ít hơn đứng trên.');
  const list = h('ol', { class: 'board-list' });
  const member = h('div', { class: 'board-member' });

  let turn = 0;
  async function draw(): Promise<void> {
    const mine = ++turn;
    drawMember();
    how.hidden = select.value !== LEAGUE && select.value !== WEEKLY;
    const rows = visibleRows(rankPlayers(board.players, select.value, today()), board.me);
    setText(note, noteText(rows.length));
    const names = rows.length ? await namesOf(rows.map((r) => r.id)) : {};
    if (mine !== turn) return; // Đã có lần vẽ mới hơn trong lúc chờ tên.
    fill(list, ...rows.map((r) => h('li', { class: r.id === board.me ? 'me' : '' },
      h('span', { class: 'board-rank' }, String(r.rank)),
      h('span', { class: 'board-name' }, names[r.id], r.id === board.me && ' (bạn)'),
      h('span', { class: 'board-score' }, r.points === undefined ? `${r.score} đợt` : `${r.score} ải, ${r.points} điểm`))));
  }

  function noteText(count: number): string {
    if (board.phase === 'off') return 'Không kết nối được bảng xếp hạng. Hãy đăng nhập claude.ai rồi mở lại trang. Kỷ lục của bạn vẫn lưu trên máy này.';
    if (board.slow) return count ? 'Mạng đang chậm, thứ hạng có thể chưa mới nhất.' : 'Chưa tải được bảng xếp hạng, vẫn đang thử lại.';
    if (board.phase === 'loading') return 'Đang tải bảng xếp hạng…';
    return count ? '' : select.value === DAILY ? 'Hôm nay chưa ai lên bảng.' : select.value === WEEKLY ? 'Tuần này chưa ai qua ải nào.' : select.value === LEAGUE ? 'Chưa ai qua ải nào.' : 'Chưa ai lên bảng ở đây.';
  }

  // Chỉ dựng lại khi trạng thái đổi, để nút đang được chọn bằng bàn phím không mất tiêu điểm.
  let shown = '';
  function drawMember(): void {
    const kind = board.phase !== 'ready' ? 'none' : joined() ? 'in' : board.canWrite ? 'out' : 'view';
    const key = `${kind} ${board.busy} ${board.failed}`;
    if (key === shown) return;
    shown = key;
    const error = board.failed && h('p', { class: 'board-error', role: 'alert' }, 'Chưa lưu được. Kiểm tra mạng rồi bấm lại.');
    if (kind === 'none') fill(member);
    else if (kind === 'view') fill(member, h('p', {}, 'Tài khoản này chỉ xem được bảng. Muốn ghi danh, hãy nhờ chủ trang cấp quyền Contributor.'));
    else if (kind === 'out') fill(member,
      h('p', {}, 'Ghi danh thì mọi kỷ lục vô tận, điểm thử thách ngày và thành tích Tụ nghĩa của bạn, cả cũ lẫn mới, sẽ tự lên bảng. Ai mở được trang này đều thấy tên tài khoản claude.ai của bạn.'),
      error, h('button', { class: 'btn primary', disabled: board.busy, onclick: joinBoard }, board.busy ? 'Đang ghi danh…' : 'Ghi danh'));
    else fill(member,
      h('p', {}, 'Bạn đã ghi danh. Kỷ lục mới ở vô tận, thử thách ngày và Tụ nghĩa sẽ tự lên bảng.'),
      error, h('button', { class: 'btn', disabled: board.busy, onclick: leaveBoard }, board.busy ? 'Đang rút tên…' : 'Rút tên'));
  }

  const stop = onBoard(() => { void draw(); });
  const d = openDialog('sheet board', 'Bảng xếp hạng', [
    h('header', {}, h('h2', {}, 'Bảng xếp hạng'), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    h('label', { class: 'board-pick', for: 'board-map' }, 'Xếp theo ', select),
    how, note, list, member,
  ], { onClose: stop });
  void draw();
}
