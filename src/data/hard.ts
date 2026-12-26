/** Bản Khó của các trận theo truyện: cùng bản đồ, địch mạnh hơn, mang ít tướng hơn. */
import { SQUAD_SIZE } from './squad';
import type { Chapter } from './types';

/** Kiểu chơi của một trận: theo truyện, bản Khó, thủ vô tận, hoặc một trận của chuyến viễn chinh. */
export type Mode = 'story' | 'hard' | 'endless' | 'trek';

export const HARD_SQUAD = 6;
export const squadSize = (hard: boolean): number => (hard ? HARD_SQUAD : SQUAD_SIZE);

/**
 * Máu và sức đánh của địch nhân lên bấy nhiêu lần. Mỗi trận một số riêng vì trận thường khó dễ khác nhau:
 * đo bằng bot sao cho đội 6 người hợp liên kết, chơi khéo thì gần như luôn thắng, chơi trung bình thắng khoảng hai phần ba.
 */
const POWER: Record<string, number> = {
  // Ngụy
  duyenchau: 1.1, dinhdao: 1.1, huado: 1.1, uyenthanh: 1.55, thoxuan: 1.5,
  haphi: 1.13, quando: 1.18, nghiepthanh: 1.1, bachlang: 1.2, gianglang: 1.18,
  dongquan: 1.52, nhutunguy: 1.36, duongbinh: 1.16, hopphi: 1.21, phannguy: 1.1,
  tranthuong: 1.17, vinam: 1.16, lieudong: 1.38, tanthanh: 1.1, doancoc: 1.18,
  hoainam: 1.1, duongan: 1.12, mientruc: 1.1, thiettoa: 1.22, kiennghiep: 1.1,
  // Thục
  khanvang: 1.9, holao: 1.83, bachai: 1.57, tieubai: 1.42, cothanh: 1.6,
  bacvong: 1.58, tanda: 1.58, truongban: 1.58, xichbich: 1.58, linhlang: 1.42,
  lacthanh: 1.13, ngoakhau: 1.1, dinhquan: 1.11, hanthuy: 1.25, phanthanh: 1.17,
  bachde: 1.18, lothuy: 1.1, nhaidinh: 1.11, kyson: 1.23, kiemcac: 1.1,
  trucson: 1.15, thanhdo: 1.2, vinhan: 1.11, tacoc: 1.1, truongan: 1.15,
  // Ngô
  duongnhan: 1.81, nguuchu: 1.43, thandinh: 1.19, ngoquan: 1.17, hoike: 1.31,
  tuyenthanh: 1.1, hoanthanh: 1.1, hakhau: 1.1, olam: 1.1, namquan: 1.1,
  nhutu: 1.14, ichduong: 1.2, tieudao: 1.1, kinhchau: 1.45, dilang: 1.71,
  dongkhau: 1.34, quanglang: 1.63, thachdinh: 1.84, donghung: 1.43, taylang: 1.27,
  kienbinh: 1.38, lachuong: 1.25, vuxuong: 1.5, bankieu: 1.39, thachdau: 1.5,
  // Quần Hùng
  lacduong: 1.9, tythuy: 1.74, holaoquan: 1.48, huynhduong: 1.58, truonganloan: 1.68,
  thuongson: 1.23, bocduong: 1.25, baylo: 1.1, vaytieubai: 1.2, bachmonlau: 1.2,
  bachma: 1.22, dientan: 1.13, thoson: 1.3, osao: 1.13, giunghiep: 1.1,
  binhduong: 1.42, catrau: 1.4, vikieu: 1.22, kythanh: 1.13, giamanh: 1.22,
  camdai: 1.13, vuotlo: 1.3, ngoclong: 1.3, ngankhanh: 1.3, banxa: 1.3,
};

export const hardPower = (c: Chapter): number => POWER[c.id];

/** Ví dụ "40%", dùng để báo trước cho người chơi. */
export const hardExtra = (c: Chapter): string => `${Math.round((hardPower(c) - 1) * 100)}%`;

export const harden = (c: Chapter): Chapter => ({ ...c, hpMul: c.hpMul * hardPower(c), atkMul: c.atkMul * hardPower(c) });
