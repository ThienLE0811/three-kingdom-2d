import { expect, test } from 'vitest';
import { FACTIONS } from '../src/data/factions';
import { SEASON_BY_ID } from '../src/data/seasons';

test('mỗi trận được gán đúng một mùa, không sót và không thừa mã', () => {
  const ids = FACTIONS.flatMap((f) => f.chapters.map((c) => c.id));
  expect(Object.keys(SEASON_BY_ID).sort()).toEqual([...ids].sort());
});

test('mùa khớp với lời kể của những trận nói rõ thời tiết', () => {
  const told = {
    xichbich: 'dong', olam: 'dong', haphi: 'dong', bachmonlau: 'dong', donghung: 'dong', dongkhau: 'dong',
    khanvang: 'xuan', thanhdo: 'xuan', kiennghiep: 'xuan', nhutunguy: 'xuan',
    bachlang: 'ha', lothuy: 'ha', bacvong: 'thu', phanthanh: 'thu', kyson: 'thu', vikieu: 'thu',
  };
  expect(SEASON_BY_ID).toMatchObject(told);
});
