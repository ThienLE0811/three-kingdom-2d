/**
 * Mùa của từng trận, theo mã bản đồ. Chỉ đổi cảnh vật, không đổi luật chơi.
 * Lời kể trong trận nói tháng hay mùa nào thì theo đó; không nói thì theo sử, tính tháng âm lịch
 * (giêng đến ba là xuân, tư đến sáu là hạ, bảy đến chín là thu, mười đến chạp là đông).
 */
import type { Chapter } from './types';

export type SeasonId = 'xuan' | 'ha' | 'thu' | 'dong';

const WHEN: Record<SeasonId, string> = {
  xuan: `
    uyenthanh gianglang nhutunguy hoainam thiettoa kiennghiep
    khanvang holao linhlang dinhquan hanthuy nhaidinh thanhdo vinhan tacoc truongan
    duongnhan hakhau namquan nhutu kienbinh lachuong vuxuong bankieu thachdau
    tythuy holaoquan huynhduong thuongson
    ambinh nhacgia xetu kiennghiephau huaxuong tracquan`,
  ha: `
    duyenchau dinhdao bachlang vinam tanthanh
    tanda lacthanh bachde lothuy
    ngoquan tuyenthanh ichduong dilang
    truonganloan bocduong baylo bachma dientan giunghiep giamanh camdai vuotlo ngoclong ngankhanh banxa
    thoxuanhau hienson tuongduong nghiephau taquoc`,
  thu: `
    huado thoxuan quando nghiepthanh dongquan duongbinh hopphi phannguy lieudong doancoc duongan
    bachai tieubai cothanh bacvong truongban phanthanh kyson
    nguuchu thandinh hoike tieudao quanglang thachdinh taylang
    lacduong vaytieubai thoson binhduong catrau vikieu kythanh
    baococ thaotay daptrung vuuy truonganhau`,
  dong: `
    haphi tranthuong mientruc
    xichbich ngoakhau kiemcac trucson
    hoanthanh olam kinhchau dongkhau donghung
    bachmonlau osao
    mientruchau dongda xuongle hakieu`,
};

/** Mã bản đồ → mùa. */
export const SEASON_BY_ID: Record<string, SeasonId> = Object.fromEntries(
  (Object.keys(WHEN) as SeasonId[]).flatMap((s) => WHEN[s].trim().split(/\s+/).map((id) => [id, s])),
);

export const seasonIdOf = (c: Chapter): SeasonId => SEASON_BY_ID[c.id] ?? 'xuan';
