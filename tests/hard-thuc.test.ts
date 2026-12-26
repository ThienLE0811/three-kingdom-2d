import { FACTION_BY_ID } from '../src/data/factions';
import { checkHard } from './bot';

// Đội rỗng nghĩa là lấy sáu người đầu theo thứ tự gợi ý của phe.
checkHard(FACTION_BY_ID.thuc, [
  ['luubi', 'quanvu', 'truongphi', 'trieuvan', 'giacatluong', 'bangthong'],
  [],
], 0, 25);
