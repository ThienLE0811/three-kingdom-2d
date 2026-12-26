import type { Group } from './types';

/** Một nhóm quân: loại, số lượng, cách nhau mấy giây, bắt đầu ở giây thứ mấy, đi ngả nào. */
export const g = (type: string, n: number, gap: number, at = 0, lane = 0): Group => ({ type, n, gap, at, lane });
