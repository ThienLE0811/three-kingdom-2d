import { expect, test } from 'vitest';
import { SCENARIOS } from '../src/data/scenarios';
import { TREK_LENGTH } from '../src/data/trek';
import { playTrek } from './bot';

for (const s of SCENARIOS) test(`${s.name}: bot chơi khéo đi được quá nửa đường`, () => {
  expect([1, 2, 3, 4].some((seed) => playTrek(seed, 1, true, s.id) > TREK_LENGTH / 2)).toBe(true);
}, 60_000);
