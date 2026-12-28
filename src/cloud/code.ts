/**
 * Mã tiến độ: gói số sao và kỷ lục vào một mã ngắn, chép tay được, không cần mạng hay tài khoản.
 * Mỗi bản đồ: 2 bit số sao, 1 bit "có kỷ lục", rồi 10 bit kỷ lục nếu có. Trận đã thắng bản Khó thì có thêm "không sao mà
 * có kỷ lục" (001) đứng trước: thắng rồi mới có kỷ lục, nên các mã cũ không bao giờ chứa cụm này. Mã mở đầu bằng 2 ký tự kiểm tra.
 */
import { SQUAD_SIZE } from '../data/squad';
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

/** `salt` khác nhau để mã loại này không bị nhận nhầm thành loại kia. */
function checksum(body: string, salt = 7): string {
  let n = salt;
  for (const c of body) n = (n * 31 + ALPHABET.indexOf(c) + 1) % 1021;
  return ALPHABET[n >> 5] + ALPHABET[n & 31];
}

const grouped = (code: string): string => code.match(/.{1,4}/g)!.join('-');

/** Bỏ qua chữ thường, dấu cách, gạch nối và nhầm O/0, I/L/1. Trả về phần thân, hoặc null khi mã sai. */
function bodyOf(text: string, salt?: number): string | null {
  const code = text.toUpperCase().replace(/[\s\-–—]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), body = code.slice(2);
  return code.length < 2 || [...code].some((c) => !ALPHABET.includes(c)) || checksum(body, salt) !== code.slice(0, 2) ? null : body;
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
  return grouped(checksum(body) + body);
}

/** Trả về null khi mã sai. */
export function decodeProgress(text: string): Progress | null {
  const body = bodyOf(text);
  if (body === null) return null;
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

// ---------- Mã đội hình của Tụ nghĩa ----------
/** Thứ tự tướng trong mã đội. CHỈ thêm vào cuối, như `CODE_ORDER`. */
export const HERO_ORDER = [
  'quanvu', 'truongphi', 'luubi', 'hoada', 'mitruc', 'trieuvan', 'giacatluong', 'nguyetanh', 'hoangtrung', 'tonthuonghuong',
  'masieu', 'bangthong', 'nguydien', 'khuongduy', 'quanbinh', 'quanhung', 'truongbao', 'tuthu', 'phapchinh', 'taothao',
  'hahaudon', 'dienvi', 'hahauuyen', 'tuanuc', 'huachu', 'quachgia', 'truonglieu', 'truongcap', 'chanco', 'taophi',
  'tumay', 'giahu', 'bangduc', 'dangngai', 'tuhoang', 'taonhan', 'nhactien', 'vucam', 'chunghoi', 'tonkien',
  'hoangcai', 'handuong', 'tonsach', 'thaisutu', 'camninh', 'lotuc', 'lumong', 'tonquyen', 'lucton', 'chudu',
  'tieukieu', 'daikieu', 'chuthai', 'tuthinh', 'trinhpho', 'dinhphung', 'lukhang', 'lubu', 'hoahung', 'dongtrac',
  'tuvinh', 'lynho', 'caothuan', 'trancung', 'tangba', 'lulinh', 'dieuthuyen', 'congtontoan', 'vienthieu', 'nhanluong',
  'vansu', 'manhhoach', 'chucdung', 'mocloc',
];
const TEAM_SALT = 311;

/** Mỗi tướng hai ký tự, xếp theo `HERO_ORDER` nên cùng một đội thì luôn cùng một mã. */
export function encodeTeam(ids: string[]): string {
  const body = ids.map((id) => HERO_ORDER.indexOf(id)).sort((a, b) => a - b).map((n) => ALPHABET[n >> 5] + ALPHABET[n & 31]).join('');
  return grouped(checksum(body, TEAM_SALT) + body);
}

/** Trả về null khi mã sai, kể cả khi mã đến từ bản mới hơn có tướng mà bản này chưa có. */
export function decodeTeam(text: string): string[] | null {
  const pairs = bodyOf(text, TEAM_SALT)?.match(/..?/g);
  const ids = pairs?.map((p) => (p.length === 2 ? HERO_ORDER[ALPHABET.indexOf(p[0]) * 32 + ALPHABET.indexOf(p[1])] : undefined));
  return ids && ids.length <= SQUAD_SIZE && ids.every((id) => id !== undefined) && new Set(ids).size === ids.length ? ids as string[] : null;
}
