import { FACTION_BY_ID } from '../src/data/factions';
import { checkChapters } from './bot';

// Hồi 5. Mỗi hồi một tệp để vitest chạy song song.
// Hồi này cân cho người có dùng sao: chơi khéo và tiêu một nửa số sao là qua được.
checkChapters(FACTION_BY_ID.quan, 20, 25, 0.5);
