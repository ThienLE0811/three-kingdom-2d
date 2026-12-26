import type { Group } from '../data/types';

/** Cứ bấy nhiêu đợt thì có chủ tướng địch, và thành được sửa lại một ít. */
export const BOSS_EVERY = 5;
export const REPAIR = 2;
export const ENDLESS_GOLD = 480;
/** Số đợt được phép chồng lên nhau khi người chơi tự gọi sớm. */
export const MAX_OVERLAP = 3;

/** Máu tăng theo cấp số nhân, còn quân lương chỉ tăng đều: sớm muộn thành cũng vỡ. */
export const endlessHp = (wave: number) => 1.1 * 1.105 ** (wave - 1);
/** Chủ tướng vốn đã nhiều máu nên tăng chậm hơn, để đợt có trùm không thành bức tường. */
export const endlessBossHp = (wave: number) => 0.9 * 1.053 ** (wave - 1);
/** Một chủ tướng lọt qua thì đau, nhưng không mất thành ngay. */
export const BOSS_LEAK_CAP = 8;
export const endlessAtk = (wave: number) => 1.05 * 1.052 ** (wave - 1);
/** Chiêu của chủ tướng đánh cả đội cùng lúc nên cũng phải tăng chậm hơn. */
export const endlessBossAtk = (wave: number) => 1.05 * 1.035 ** (wave - 1);

const TROOPS: { type: string; from: number; cost: number; gap: number; max?: number }[] = [
  { type: 'linh', from: 1, cost: 1, gap: 0.75 },
  { type: 'ky', from: 2, cost: 1.3, gap: 0.7 },
  { type: 'cung', from: 3, cost: 1.4, gap: 0.9 },
  { type: 'thuan', from: 4, cost: 2, gap: 1 },
  { type: 'phap', from: 6, cost: 2.6, gap: 1.6 },
  // Một hai trống là đủ giục cả đợt, phần còn lại đổi thành bộ binh đi cùng.
  { type: 'trongtran', from: 7, cost: 2.8, gap: 3, max: 2 },
  { type: 'xungxa', from: 9, cost: 7, gap: 4 },
  { type: 'camtu', from: 11, cost: 1.6, gap: 1 },
  { type: 'thichkhach', from: 13, cost: 1.7, gap: 0.9 },
  { type: 'trongky', from: 16, cost: 4, gap: 1.6 },
];

/** Loại lính ra mắt ở đợt này, nếu có. */
export const debutIn = (wave: number) => TROOPS.find((t) => t.from === wave)?.type;

export function endlessWave(wave: number, lanes: number, rng: () => number, bosses: string[][]): Group[] {
  const boss = wave % BOSS_EVERY === 0;
  const budget = Math.min(46, 6 + wave * 1.9) * (boss ? 0.6 : 1);
  const pool = TROOPS.filter((t) => t.from <= wave);
  const kinds = Math.min(pool.length, wave < 4 ? 1 + Math.floor(wave / 2) : 2 + Math.floor(rng() * 2));
  const picked: typeof TROOPS = [];
  // Loại vừa mở khóa chắc chắn xuất hiện để người chơi làm quen.
  const debut = pool.find((t) => t.from === wave);
  if (debut) picked.push(debut);
  while (picked.length < kinds) {
    const t = pool[Math.floor(rng() * pool.length)];
    if (!picked.includes(t)) picked.push(t);
  }

  const groups: Group[] = [];
  picked.forEach((t, i) => {
    const share = budget / picked.length;
    const n = Math.min(t.max ?? 99, Math.max(1, Math.round(share / t.cost)));
    send(t, n, i);
    if (t.max) send(TROOPS[0], Math.round(share - n * t.cost), i);
  });
  function send(t: (typeof TROOPS)[number], n: number, i: number): void {
    if (n <= 0) return;
    const gap = t.gap * Math.max(0.5, 1 - wave * 0.015);
    for (let lane = 0; lane < lanes; lane++) {
      const share = Math.floor(n / lanes) + (lane === (wave + i) % lanes ? n % lanes : 0);
      if (share) groups.push({ type: t.type, n: share, gap, at: i * 2.5 + lane * 0.6, lane });
    }
  }
  if (boss) {
    const k = wave / BOSS_EVERY - 1;
    const count = Math.min(3, 1 + Math.floor(k / 6));
    // Lên hết các bậc thì xoay vòng ba bậc cuối. Mỗi người cùng ra một đợt thuộc một bậc khác nhau nên không trùng.
    const loop = Math.min(3, bosses.length);
    for (let i = 0; i < count; i++) {
      const tier = bosses[k + i < bosses.length ? k + i : bosses.length - loop + (k + i) % loop];
      groups.push({ type: tier[Math.floor(rng() * tier.length)], n: 1, gap: 1, at: 4 + i * 4, lane: (k + i) % lanes });
    }
  }
  return groups;
}
