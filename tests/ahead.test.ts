import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ahead, type Steps } from '../src/render/ahead';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** Mỗi bước tốn `ms` mili giây giả. */
function* chore(log: string[], name: string, steps: number, ms = 5): Steps {
  for (let i = 0; i < steps; i++) {
    vi.setSystemTime(Date.now() + ms);
    now += ms;
    log.push(name);
    yield;
  }
}
let now = 0;
beforeEach(() => { now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now); });
afterEach(() => { vi.restoreAllMocks(); });

test('chia việc thành nhiều lượt ngắn', () => {
  const log: string[] = [];
  ahead(chore(log, 'a', 6));
  vi.advanceTimersToNextTimer();
  expect(log).toHaveLength(2);
  vi.runAllTimers();
  expect(log).toHaveLength(6);
});

test('việc gấp chen lên trước việc làm sẵn', () => {
  const log: string[] = [];
  ahead(chore(log, 'sau', 2));
  ahead(chore(log, 'gấp', 2), true);
  vi.runAllTimers();
  expect(log).toEqual(['gấp', 'gấp', 'sau', 'sau']);
});

test('việc bị hủy thì dừng', () => {
  const log: string[] = [];
  const stop = ahead(chore(log, 'a', 6));
  vi.advanceTimersToNextTimer();
  stop();
  vi.runAllTimers();
  expect(log).toHaveLength(2);
});

test('đang chờ thì nhường việc khác, chờ xong làm tiếp', async () => {
  const log: string[] = [];
  let open = () => {};
  const gate = new Promise<void>((r) => { open = r; });
  ahead((function* (): Steps { log.push('chờ'); yield gate; log.push('tiếp'); })());
  ahead(chore(log, 'b', 1));
  await vi.runAllTimersAsync();
  expect(log).toEqual(['chờ', 'b']);
  open();
  await vi.runAllTimersAsync();
  expect(log).toEqual(['chờ', 'b', 'tiếp']);
});

test('một việc hỏng không chặn việc sau', () => {
  const log: string[] = [];
  ahead((function* (): Steps { throw new Error('hỏng'); })());
  ahead(chore(log, 'b', 1));
  expect(() => vi.runAllTimers()).toThrow('hỏng');
  vi.runAllTimers();
  expect(log).toEqual(['b']);
});
