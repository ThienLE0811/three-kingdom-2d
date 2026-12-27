import { FACTION_BY_ID } from '../src/data/factions';
import { checkHard } from './bot';

// Đội rỗng nghĩa là lấy sáu người đầu theo thứ tự gợi ý của phe.
checkHard(FACTION_BY_ID.hau, [
  ['thuykinh', 'khuongduy', 'giacatchiem', 'luuthien', 'vanuong', 'truongbao'],
  ['thuykinh', 'luuthien', 'hahauba', 'khuongduy', 'truongbao', 'quanhung'],
  [],
], 0, FACTION_BY_ID.hau.chapters.length);
