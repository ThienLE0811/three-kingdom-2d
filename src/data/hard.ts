/** Bản Khó của các trận theo truyện: cùng bản đồ, địch mạnh hơn, mang ít tướng hơn. */
import { SQUAD_SIZE } from './squad';
import type { Chapter } from './types';

/** Kiểu chơi của một trận: theo truyện, bản Khó, thủ vô tận, một trận của chuyến viễn chinh, hoặc một ải Tụ nghĩa. */
export type Mode = 'story' | 'hard' | 'endless' | 'trek' | 'league';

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
  dongquan: 1.2, nhutunguy: 1.17, duongbinh: 1.1, hopphi: 1.23, phannguy: 1.1,
  tranthuong: 1.1, vinam: 1.12, lieudong: 1.19, tanthanh: 1.1, doancoc: 1.1,
  hoainam: 1.1, duongan: 1.1, mientruc: 1.1, thiettoa: 1.1, kiennghiep: 1.1,
  // Thục
  khanvang: 1.9, holao: 1.83, bachai: 1.57, tieubai: 1.42, cothanh: 1.6,
  bacvong: 1.58, tanda: 1.58, truongban: 1.58, xichbich: 1.58, linhlang: 1.42,
  lacthanh: 1.1, ngoakhau: 1.1, dinhquan: 1.1, hanthuy: 1.1, phanthanh: 1.1,
  bachde: 1.1, lothuy: 1.1, nhaidinh: 1.1, kyson: 1.1, kiemcac: 1.1,
  trucson: 1.1, thanhdo: 1.1, vinhan: 1.1, tacoc: 1.1, truongan: 1.11,
  // Ngô
  duongnhan: 1.81, nguuchu: 1.43, thandinh: 1.19, ngoquan: 1.17, hoike: 1.31,
  tuyenthanh: 1.1, hoanthanh: 1.1, hakhau: 1.1, olam: 1.1, namquan: 1.1,
  nhutu: 1.1, ichduong: 1.13, tieudao: 1.1, kinhchau: 1.32, dilang: 1.5,
  dongkhau: 1.17, quanglang: 1.33, thachdinh: 1.6, donghung: 1.22, taylang: 1.1,
  kienbinh: 1.2, lachuong: 1.1, vuxuong: 1.21, bankieu: 1.12, thachdau: 1.19,
  // Quần Hùng
  lacduong: 1.9, tythuy: 1.74, holaoquan: 1.48, huynhduong: 1.58, truonganloan: 1.68,
  thuongson: 1.23, bocduong: 1.25, baylo: 1.1, vaytieubai: 1.2, bachmonlau: 1.2,
  bachma: 1.15, dientan: 1.1, thoson: 1.1, osao: 1.1, giunghiep: 1.1,
  binhduong: 1.18, catrau: 1.17, vikieu: 1.1, kythanh: 1.1, giamanh: 1.1,
  camdai: 1.1, vuotlo: 1.35, ngoclong: 1.1, ngankhanh: 1.1, banxa: 1.1,
  // Hậu Thế
  baococ: 1.55, ambinh: 1.55, nhacgia: 1.9, thaotay: 1.75, thoxuanhau: 1.6,
  daptrung: 1.35, mientruchau: 1.3, xetu: 1.15, hienson: 1.2, dongda: 1.1,
  tuongduong: 1.17, vuuy: 1.15, xuongle: 1.3, kiennghiephau: 1.1, nghiephau: 1.1,
  huaxuong: 1.35, truonganhau: 1.3, hakieu: 1.22, taquoc: 1.32, tracquan: 1.1,
};

export const hardPower = (c: Chapter): number => POWER[c.id];

/** Ví dụ "40%", dùng để báo trước cho người chơi. */
export const hardExtra = (c: Chapter): string => `${Math.round((hardPower(c) - 1) * 100)}%`;

export const harden = (c: Chapter): Chapter => ({ ...c, hpMul: c.hpMul * hardPower(c), atkMul: c.atkMul * hardPower(c) });
