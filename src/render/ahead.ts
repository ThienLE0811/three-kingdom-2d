/**
 * Hàng việc làm trước: chia việc nặng (dựng cảnh, chụp chân dung) thành nhiều bước nhỏ,
 * mỗi lượt chỉ làm vài mili giây rồi trả máy lại cho giao diện.
 */

/** Việc chia bước. `yield` là chỗ có thể tạm dừng; yield một Promise thì chờ nó xong mới làm tiếp. */
export type Steps<T = void> = Generator<Promise<unknown> | void, T>;

const SLICE = 8; // mili giây mỗi lượt
const REST = 4;

interface Job { steps: Steps; parked: boolean }
const urgent: Job[] = [];
const later: Job[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

const next = () => urgent.find((j) => !j.parked) ?? later.find((j) => !j.parked);

function drop(job: Job): void {
  for (const line of [urgent, later]) {
    const i = line.indexOf(job);
    if (i >= 0) line.splice(i, 1);
  }
}

function wake(): void {
  if (timer === null && next()) timer = setTimeout(work, REST);
}

function work(): void {
  timer = null;
  const end = performance.now() + SLICE;
  let job: Job | undefined;
  try {
    do {
      job = next();
      if (!job) return;
      const { done, value } = job.steps.next();
      if (done) drop(job);
      else if (value) {
        const held = job;
        held.parked = true;
        const go = () => { held.parked = false; wake(); };
        value.then(go, go);
      }
    } while (performance.now() < end);
  } catch (e) {
    // Một việc hỏng không được chặn các việc sau
    if (job) drop(job);
    throw e;
  } finally {
    wake();
  }
}

/** Xếp việc vào hàng. `now` dành cho thứ đang chờ hiện lên màn hình. Trả về hàm hủy. */
export function ahead(steps: Steps, now = false): () => void {
  const job = { steps, parked: false };
  (now ? urgent : later).push(job);
  wake();
  return () => drop(job);
}
