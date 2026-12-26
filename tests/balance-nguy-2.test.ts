import { FACTION_BY_ID } from '../src/data/factions';
import { checkChapters } from './bot';

// Hồi 2. Mỗi hồi một tệp để vitest chạy song song.
checkChapters(FACTION_BY_ID.nguy, 5, 10);
