import { FACTION_BY_ID } from '../src/data/factions';
import { checkChapters } from './bot';

// Hồi 3. Mỗi hồi một tệp để vitest chạy song song.
checkChapters(FACTION_BY_ID.nguy, 10, 15);
