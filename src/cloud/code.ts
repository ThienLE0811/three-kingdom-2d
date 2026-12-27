/**
 * Mã tiến độ: gói số sao và kỷ lục vào một mã ngắn, chép tay được, không cần mạng hay tài khoản.
 * Mỗi bản đồ: 2 bit số sao, 1 bit "có kỷ lục", rồi 10 bit kỷ lục nếu có. Trận đã thắng bản Khó thì có thêm "không sao mà
 * có kỷ lục" (001) đứng trước: thắng rồi mới có kỷ lục, nên các mã cũ không bao giờ chứa cụm này. Mã mở đầu bằng 2 ký tự kiểm tra.
 */
import type { Progress } from '../save';
import { MAX_BEST, type Scores } from './scores';

/** Thứ tự bản đồ trong mã. CHỈ thêm vào cuối: đổi thứ tự hoặc xóa bớt sẽ làm hỏng các mã đã phát ra. */
export const CODE_ORDER = [
  'duyenchau', 'uyenthanh', 'haphi', 'quando', 'dongquan', 'hopphi',
  'khanvang', 'holao', 'truongban', 'xichbich', 'dinhquan', 'kyson',
  'duongnhan', 'thandinh', 'hakhau', 'olam', 'kinhchau', 'dilang',
  // Thêm khi mỗi phe lên 20 trận. Xếp trận đầu của cả ba phe lên trước để mã của người mới chơi vẫn ngắn.
  'dinhdao', 'nguuchu', 'huado', 'bachai', 'tieubai', 'ngoquan', 'thoxuan',
  'cothanh', 'hoike', 'bacvong', 'tuyenthanh', 'tanda', 'hoanthanh', 'nghiepthanh',
  'bachlang', 'gianglang', 'linhlang', 'namquan', 'lacthanh', 'nhutu', 'nhutunguy',
  'ngoakhau', 'ichduong', 'duongbinh', 'tieudao', 'hanthuy', 'phannguy', 'phanthanh',
  'tranthuong', 'bachde', 'dongkhau', 'vinam', 'lothuy', 'quanglang', 'lieudong',
  'nhaidinh', 'thachdinh', 'tanthanh', 'donghung', 'doancoc', 'kiemcac', 'taylang',
  // Hồi kết của Ngụy và Ngô.
  'hoainam', 'kienbinh', 'duongan', 'lachuong', 'mientruc', 'vuxuong', 'thiettoa', 'bankieu', 'thachdau', 'kiennghiep',
  // Hồi kết của Thục.
  'trucson', 'thanhdo', 'vinhan', 'tacoc', 'truongan',
  // Hai hồi đầu của Quần Hùng: Đổng Trác, Lã Bố.
  'lacduong', 'tythuy', 'holaoquan', 'huynhduong', 'truonganloan', 'thuongson', 'bocduong', 'baylo', 'vaytieubai', 'bachmonlau',
  // Quần Hùng thêm ba hồi: họ Viên, Mã Siêu, Mạnh Hoạch.
  'bachma', 'dientan', 'thoson', 'osao', 'giunghiep', 'binhduong', 'catrau', 'vikieu', 'kythanh', 'giamanh',
  'camdai', 'vuotlo', 'ngoclong', 'ngankhanh', 'banxa',
  // Hậu Thế.
  'baococ', 'ambinh', 'nhacgia', 'thaotay', 'thoxuanhau', 'daptrung', 'mientruchau', 'xetu', 'hienson', 'dongda',
  // Hai hồi sau của Hậu Thế.
  'tuongduong', 'vuuy', 'xuongle', 'kiennghiephau', 'nghiephau', 'huaxuong', 'truonganhau', 'hakieu', 'taquoc', 'tracquan',
];

/** Bỏ I, L, O, U cho khỏi nhầm khi chép tay. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function checksum(body: string): string {
  let n = 7;
  for (const c of body) n = (n * 31 + ALPHABET.indexOf(c) + 1) % 1021;
  return ALPHABET[n >> 5] + ALPHABET[n & 31];
}

export function encodeProgress({ stars, best, hard }: Progress): string {
  let bits = '';
  const put = (n: number, width: number) => { bits += n.toString(2).padStart(width, '0'); };
  for (const id of CODE_ORDER) {
    if (stars[id] && hard?.[id]) put(1, 3);
    put(stars[id] ?? 0, 2);
    const n = stars[id] ? Math.min(best[id] ?? 0, MAX_BEST) : 0;
    put(n ? 1 : 0, 1);
    if (n) put(n, 10);
  }
  const body = (bits.match(/.{1,5}/g) ?? []).map((b) => ALPHABET[parseInt(b.padEnd(5, '0'), 2)]).join('').replace(/0+$/, '');
  return (checksum(body) + body).match(/.{1,4}/g)!.join('-');
}

/** Trả về null khi mã sai. Chữ thường, dấu cách, gạch nối và nhầm O/0, I/L/1 đều được bỏ qua. */
export function decodeProgress(text: string): Progress | null {
  const code = text.toUpperCase().replace(/[\s\-–—]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  const body = code.slice(2);
  if (code.length < 2 || [...code].some((c) => !ALPHABET.includes(c)) || checksum(body) !== code.slice(0, 2)) return null;
  const bits = [...body].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0')).join('');
  let at = 0;
  const take = (width: number) => { const n = parseInt(bits.slice(at, at + width).padEnd(width, '0'), 2); at += width; return n; };
  const stars: Scores = {};
  const best: Scores = {};
  const hard: Scores = {};
  for (const id of CODE_ORDER) {
    let s = take(2), more = take(1);
    if (!s && more) {
      hard[id] = 1;
      s = take(2);
      more = take(1);
      if (!s) return null;
    }
    if (s) stars[id] = s;
    if (more) {
      const n = take(10);
      if (!n || n > MAX_BEST) return null;
      best[id] = n;
    }
  }
  return { stars, best, ...(Object.keys(hard).length && { hard }) };
}
