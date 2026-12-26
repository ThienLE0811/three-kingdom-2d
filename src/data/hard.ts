/** Bản Khó của các trận theo truyện: cùng bản đồ, địch mạnh hơn, mang ít tướng hơn. */
import { SQUAD_SIZE } from './squad';
import type { Chapter } from './types';

/** Kiểu chơi của một trận: theo truyện, bản Khó, hoặc thủ vô tận. */
export type Mode = 'story' | 'hard' | 'endless';

export const HARD_SQUAD = 6;
export const squadSize = (hard: boolean): number => (hard ? HARD_SQUAD : SQUAD_SIZE);

/**
 * Máu và sức đánh của địch nhân lên bấy nhiêu lần. Mỗi trận một số riêng vì trận thường khó dễ khác nhau:
 * đo bằng bot sao cho đội 6 người hợp liên kết, chơi khéo thì gần như luôn thắng, chơi trung bình thắng khoảng hai phần ba.
 */
const POWER: Record<string, number> = {
  // Ngụy
  duyenchau: 1.15, dinhdao: 1.25, huado: 1.4, uyenthanh: 2.05, thoxuan: 2.05,
  haphi: 1.5, quando: 1.85, nghiepthanh: 1.7, bachlang: 1.7, gianglang: 1.85,
  dongquan: 2.05, nhutunguy: 1.85, duongbinh: 1.4, hopphi: 1.5, phannguy: 1.4,
  tranthuong: 1.3, vinam: 1.25, lieudong: 2.05, tanthanh: 1.7, doancoc: 1.4,
  hoainam: 1.4, duongan: 1.5, mientruc: 1.4, thiettoa: 1.15, kiennghiep: 1.4,
  // Thục
  khanvang: 2.05, holao: 2.05, bachai: 1.85, tieubai: 1.7, cothanh: 1.95,
  bacvong: 2.05, tanda: 2.05, truongban: 2.05, xichbich: 2.05, linhlang: 1.85,
  lacthanh: 1.15, ngoakhau: 1.2, dinhquan: 1.4, hanthuy: 1.4, phanthanh: 1.45,
  bachde: 1.3, lothuy: 1.25, nhaidinh: 1.4, kyson: 1.6, kiemcac: 1.15,
  trucson: 1.5, thanhdo: 1.3, vinhan: 1.15, tacoc: 1.1, truongan: 1.5,
  // Ngô
  duongnhan: 1.95, nguuchu: 1.6, thandinh: 1.4, ngoquan: 1.4, hoike: 1.6,
  tuyenthanh: 1.4, hoanthanh: 1.3, hakhau: 1.3, olam: 1.25, namquan: 1.4,
  nhutu: 1.3, ichduong: 1.25, tieudao: 1.3, kinhchau: 1.6, dilang: 2.05,
  dongkhau: 1.5, quanglang: 1.95, thachdinh: 1.95, donghung: 1.6, taylang: 1.5,
  kienbinh: 1.6, lachuong: 1.6, vuxuong: 1.95, bankieu: 1.7, thachdau: 1.95,
  // Quần Hùng
  lacduong: 2.05, tythuy: 1.95, holaoquan: 1.75, huynhduong: 1.9, truonganloan: 2.05,
  thuongson: 1.4, bocduong: 1.55, baylo: 1.4, vaytieubai: 1.45, bachmonlau: 1.25,
};

export const hardPower = (c: Chapter): number => POWER[c.id];

/** Ví dụ "40%", dùng để báo trước cho người chơi. */
export const hardExtra = (c: Chapter): string => `${Math.round((hardPower(c) - 1) * 100)}%`;

export const harden = (c: Chapter): Chapter => ({ ...c, hpMul: c.hpMul * hardPower(c), atkMul: c.atkMul * hardPower(c) });
