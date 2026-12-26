import { FACTION_BY_ID } from '../src/data/factions';
import { checkHard } from './bot';

// Đội rỗng nghĩa là lấy sáu người đầu theo thứ tự gợi ý của phe.
checkHard(FACTION_BY_ID.quan, [
  ['lubu', 'dieuthuyen', 'truonglieu', 'caothuan', 'dongtrac', 'trancung'],
  ['lubu', 'masieu', 'dongtrac', 'trancung', 'chucdung', 'mocloc'],
  ['lubu', 'caothuan', 'dongtrac', 'vienthieu', 'lynho', 'trancung'],
  [],
], 0, 25);
