import { expect, test } from 'vitest';
import { SCENARIOS } from '../src/data/scenarios';
import { TREK_LENGTH } from '../src/data/trek';
import { playTrek } from './bot';

for (const seed of [1, 2, 3, 4]) test(`chuyến ${seed} mức 1: bot chơi khéo qua được hai trận đầu, bỏ mặc thì thua ngay`, () => {
  expect(playTrek(seed)).toBeGreaterThanOrEqual(2);
  expect(playTrek(seed, 1, false)).toBe(0);
}, 60_000);

test('mức 1 đi trọn được', () => {
  expect([5, 6, 7, 8].some((seed) => playTrek(seed) === TREK_LENGTH)).toBe(true);
}, 90_000);

for (const s of SCENARIOS) test(`${s.name}: bot chơi khéo đi được quá nửa đường`, () => {
  expect([1, 2, 3, 4].some((seed) => playTrek(seed, 1, true, s.id) > TREK_LENGTH / 2)).toBe(true);
}, 60_000);
