import { onProgress } from '../save';
import { board, pushBoard, startBoard, updateBoard } from './board';
import { hasCloud, openSession } from './host';
import { pushProgress, setSync, startProgress, syncState } from './progress';

const SLOW_MS = 10_000;
const PUSH_DELAY_MS = 1_500;

/** Gọi một lần khi mở trang. */
export async function connectCloud(): Promise<void> {
  if (!hasCloud()) return;
  setTimeout(() => {
    if (syncState() === 'loading') setSync('slow');
    if (board.phase === 'loading') updateBoard({ slow: true });
  }, SLOW_MS);

  // Gộp các thay đổi sát nhau thành một lần ghi.
  let timer: ReturnType<typeof setTimeout> | undefined;
  onProgress(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { void pushProgress(); void pushBoard(); }, PUSH_DELAY_MS);
  });

  const session = await openSession();
  if (!session) {
    setSync('off');
    updateBoard({ phase: 'off', slow: false });
    return;
  }
  startProgress(session); // Trước bảng xếp hạng, vì có thể đổi sang bản lưu của tài khoản khác.
  startBoard(session);
}
