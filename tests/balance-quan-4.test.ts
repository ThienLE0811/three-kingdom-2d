import { FACTION_BY_ID } from '../src/data/factions';
import { checkChapters } from './bot';

// Hồi 4. Mỗi hồi một tệp để vitest chạy song song.
checkChapters(FACTION_BY_ID.quan, 15, 20);
