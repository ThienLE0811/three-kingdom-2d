import { expect, test } from 'vitest';
import { HERO_ORDER, decodeProgress, decodeTeam, encodeProgress, encodeTeam } from '../src/cloud/code';
import { makeRng } from '../src/sim/battle';
import { LEAGUE_HEROES } from '../src/sim/league';

const SAMPLE = { code: 'FT00-0102-040K-1H1S-29', ids: ['quanvu', 'truongphi', 'luubi', 'mitruc', 'taothao', 'chudu', 'lubu', 'mocloc'] };

test('có đủ mọi tướng của bốn phe, không trùng', () => {
  expect([...HERO_ORDER].sort()).toEqual([...LEAGUE_HEROES].sort());
});

test('giữ nguyên thứ tự đã phát hành', () => {
  // Bài này hỏng nghĩa là mã đội đã gửi cho nhau sẽ đọc ra người khác. Chỉ được thêm tướng vào cuối HERO_ORDER.
  expect(decodeTeam(SAMPLE.code)).toEqual(SAMPLE.ids);
  expect(HERO_ORDER.slice(0, 74).at(-1)).toBe('mocloc');
});

test('mã hóa rồi giải mã ra đúng đội, chọn tướng theo thứ tự nào thì mã cũng như nhau', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 500; i++) {
    const ids = LEAGUE_HEROES.map((id) => [rng(), id] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 1 + (i % 8));
    const code = encodeTeam(ids);
    expect([...decodeTeam(code)!].sort()).toEqual([...ids].sort());
    expect(encodeTeam([...ids].reverse())).toBe(code);
  }
});

test('bỏ qua chữ thường, dấu cách và ký tự dễ nhầm', () => {
  expect(decodeTeam(` ${SAMPLE.code.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l')} `)).toEqual(SAMPLE.ids);
});

test('từ chối mã sai', () => {
  const raw = SAMPLE.code.replace(/-/g, '');
  for (let i = 0; i < raw.length; i++) for (const c of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') if (c !== raw[i]) expect(decodeTeam(raw.slice(0, i) + c + raw.slice(i + 1)), `${i}${c}`).toBeNull();
  for (const bad of ['', 'x', '????', raw.slice(0, -1), encodeTeam([]), encodeTeam(['quanvu', 'quanvu']), encodeTeam(LEAGUE_HEROES.slice(0, 9))]) expect(decodeTeam(bad), bad).toBeNull();
});

test('mã đội và mã tiến độ không lẫn vào nhau', () => {
  expect(decodeProgress(SAMPLE.code)).toBeNull();
  expect(decodeTeam(encodeProgress({ stars: { duyenchau: 3, khanvang: 2 }, best: {} }))).toBeNull();
});
