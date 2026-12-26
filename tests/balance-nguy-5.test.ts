import { FACTION_BY_ID } from '../src/data/factions';
import { checkChapters } from './bot';

// Hồi 5. Mỗi hồi một tệp để vitest chạy song song.
checkChapters(FACTION_BY_ID.nguy, 20, 25);
