import { decodeProgress, encodeProgress } from '../cloud/code';
import { hasCloud } from '../cloud/host';
import { onSync, syncState, type SyncState } from '../cloud/progress';
import { mergeProgress, save } from '../save';
import { h, openDialog, setText } from './dom';

const SYNC_TEXT: Record<SyncState, string> = {
  loading: 'Đang đọc tiến độ trên tài khoản…',
  slow: 'Chưa đọc được tiến độ trên tài khoản, vẫn đang thử lại. Bạn cứ chơi bình thường.',
  on: 'Tiến độ đang tự lưu vào tài khoản claude.ai của bạn. Ở máy khác, mở trang này bằng cùng tài khoản là chơi tiếp.',
  unsaved: 'Lần lưu gần nhất chưa lên được tài khoản. Tiến độ vẫn còn trên máy này và sẽ được gửi lại ở lần lưu sau.',
  view: 'Tài khoản này chưa được phép lưu trên trang. Hãy nhờ chủ trang cấp quyền Contributor, hoặc dùng mã bên dưới.',
  off: 'Không kết nối được tài khoản. Hãy đăng nhập claude.ai rồi mở lại trang, hoặc dùng mã bên dưới.',
};

/** Xem trạng thái lưu, lấy mã để mang sang máy khác, nạp mã từ máy khác. */
export function openProgress(): void {
  const sync = h('p', { role: 'status' });
  const drawSync = () => setText(sync, SYNC_TEXT[syncState()]);

  const mine = h('input', { id: 'code-mine', readonly: true, class: 'code', onfocus: () => mine.select() });
  const copied = h('p', { class: 'code-note', role: 'status' });
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(mine.value);
      setText(copied, 'Đã sao chép mã.');
    } catch {
      mine.focus();
      mine.select();
      setText(copied, 'Trình duyệt không cho tự sao chép. Mã đã được bôi đen, bạn sao chép bằng tay nhé.');
    }
  }

  const own = h('div', {},
    h('label', { for: 'code-mine' }, 'Mã của bạn lúc này. Chơi thêm thì mã đổi, nên hãy lấy mã mới trước khi sang máy khác.'),
    h('div', { class: 'code-row' }, mine, h('button', { class: 'btn', onclick: () => { void copy(); } }, 'Sao chép')), copied);
  const none = h('p', {}, 'Thắng trận đầu tiên là có mã để mang đi.');
  function drawCode(): void {
    const has = Object.keys(save.stars).length > 0;
    own.hidden = !has;
    none.hidden = has;
    mine.value = encodeProgress(save);
  }

  const input = h('input', { id: 'code-in', class: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': 'code-result' });
  const result = h('p', { id: 'code-result', class: 'code-note', role: 'status' });
  function load(e: Event): void {
    e.preventDefault();
    const got = decodeProgress(input.value);
    if (!got) {
      setText(result, input.value.trim() ? 'Mã không đúng. Hãy so lại từng ký tự với mã ở máy kia.' : 'Hãy nhập mã lấy từ máy kia.');
      input.focus();
      return;
    }
    const raised = mergeProgress(got);
    drawCode();
    input.value = '';
    setText(result, raised ? `Đã nạp xong, nâng ${raised} mốc sao, huy hiệu và kỷ lục.` : 'Mã đúng, nhưng tiến độ trên máy này đã bằng hoặc hơn rồi.');
  }

  const stop = onSync(() => { drawSync(); drawCode(); });
  const d = openDialog('sheet progress', 'Lưu tiến độ', [
    h('header', {}, h('h2', {}, 'Lưu tiến độ'), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    ...(hasCloud() ? [h('h3', {}, 'Theo tài khoản'), sync] : []),
    h('h3', {}, 'Mang sang máy khác bằng mã'),
    own, none,
    h('h3', {}, 'Nạp mã từ máy khác'),
    h('form', { onsubmit: load },
      h('label', { for: 'code-in' }, 'Mã được gộp vào tiến độ ở đây, mốc nào cao hơn thì giữ.'),
      h('div', { class: 'code-row' }, input, h('button', { class: 'btn primary', type: 'submit' }, 'Nạp mã')), result),
  ], { onClose: stop });
  drawSync();
  drawCode();
}
