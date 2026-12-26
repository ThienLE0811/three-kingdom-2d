import { FACTION_BY_ID } from '../src/data/factions';
import { checkHard } from './bot';

// Đội rỗng nghĩa là lấy sáu người đầu theo thứ tự gợi ý của phe.
checkHard(FACTION_BY_ID.nguy, [
  ['taothao', 'dienvi', 'huachu', 'quachgia', 'tumay', 'hahauuyen'],
  ['taothao', 'quachgia', 'tumay', 'truonglieu', 'truongcap', 'tuhoang'],
], 0, 25);
