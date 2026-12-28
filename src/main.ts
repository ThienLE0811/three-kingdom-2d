import '@fontsource/charm/vietnamese-700.css';
import '@fontsource/charm/latin-700.css';
import '@fontsource/alegreya-sans/vietnamese-500.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/vietnamese-800.css';
import '@fontsource/alegreya-sans/latin-800.css';
import './styles.css';
import { FACTION_BY_ID, type FactionId } from './data/factions';
import type { Mode } from './data/hard';
import { today } from './data/day';
import { weekOf } from './data/week';
import { dailyOf, type Daily } from './sim/daily';
import { campaignScreen } from './ui/campaignScreen';
import { battleScreen } from './ui/battleScreen';
import { muster } from './ui/squadDialog';
import { musterDaily } from './ui/dailyDialog';
import { openTrek } from './ui/trekDialog';
import { openLeague } from './ui/leagueDialog';
import type { Trek } from './sim/trek';
import type { Stage } from './sim/league';
import { weekPlan } from './sim/week';
import { prepareBattle } from './ui/prepare';
import { factionScreen } from './ui/factionScreen';
import { onProgress, persist, save } from './save';
import { unlockAudio } from './audio';
import { playMusic } from './music';
import { applySound } from './ui/sound';
import { connectCloud } from './cloud';

const app = document.getElementById('app')!;
let leave = () => {};
let screen: 'choose' | 'map' | 'battle' = 'choose';
/** Đang hỏi phe vì chưa từng chọn, chứ không phải người chơi bấm đổi phe. */
let firstPick = false;

function choose(): void {
  leave();
  screen = 'choose';
  playMusic('calm');
  firstPick = !hasFaction();
  leave = factionScreen(app, (id: FactionId) => {
    save.faction = id;
    persist();
    showMap();
  });
}

const hasFaction = () => !!save.faction && !!FACTION_BY_ID[save.faction];
const current = () => FACTION_BY_ID[save.faction!];

function showMap(focus?: number): void {
  leave();
  screen = 'map';
  playMusic('calm');
  leave = campaignScreen(app, current(), { start: march, change: choose, daily: openDaily, trek: () => march(0, 'trek'), league: () => openLeague(current(), { go: playLeague, cancel: () => {} }) }, focus);
}

/** Chọn đội hình rồi vào trận. */
function march(index: number, mode: Mode = 'story', cancel: () => void = () => {}): void {
  if (mode === 'trek') return openTrek(current(), { go: playTrek, cancel });
  muster(current(), index, mode, () => play(index, mode), cancel);
}

function play(index: number, mode: Mode = 'story'): void {
  leave();
  screen = 'battle';
  unlockAudio();
  const map = () => showMap(mode === 'story' ? undefined : index);
  leave = battleScreen(app, current(), index, mode, { map, play, march: (i, next) => march(i, next, map) });
}

/** Trận kế của chuyến viễn chinh. */
function playTrek(t: Trek): void {
  leave();
  screen = 'battle';
  unlockAudio();
  const map = () => showMap(), faction = FACTION_BY_ID[t.faction];
  leave = battleScreen(app, faction, 0, 'trek', { map, play: () => playTrek(t), march: () => openTrek(current(), { go: playTrek, cancel: map }), onward: (news) => openTrek(faction, { go: playTrek, cancel: map }, news) }, { trek: t });
}

/** Một ải Tụ nghĩa với đội vừa xếp. */
function playLeague(stage: Stage, squad: string[]): void {
  leave();
  screen = 'battle';
  unlockAudio();
  const { week } = stage, map = () => showMap(), march = (no: number) => openLeague(current(), { go: playLeague, cancel: map }, no, week);
  // Qua đêm Chủ nhật thì "Đánh lại" mở đề của tuần mới. Lính của tuần theo phe chung cho mọi người.
  const again = () => (week && week !== weekOf(today()) ? march(stage.no) : playLeague(stage, squad));
  leave = battleScreen(app, week ? weekPlan(week).faction : current(), 0, 'league', { map, play: again, march }, { league: { stage, squad } });
}

/** Thử thách của hôm nay: xem luật, chọn tướng rồi vào trận. */
function openDaily(cancel?: () => void): void {
  const d = dailyOf(today());
  prepareBattle(d.faction, d.chapter);
  musterDaily(d, () => playDaily(d), cancel);
}

function playDaily(d: Daily): void {
  leave();
  screen = 'battle';
  unlockAudio();
  const map = () => showMap();
  const again = () => openDaily(map);
  // Qua nửa đêm thì "Thủ lại" mở trận của ngày mới.
  leave = battleScreen(app, d.faction, d.index, 'endless', { map, play: () => (d.day === today() ? playDaily(d) : again()), march: again }, { daily: d });
}

applySound();
// Trình duyệt chỉ cho phát nhạc sau lần chạm đầu tiên.
for (const ev of ['pointerup', 'keydown'] as const) window.addEventListener(ev, unlockAudio);

if (hasFaction()) showMap();
else choose();

// Tiến độ nạp từ tài khoản hoặc từ mã: vẽ lại màn hình đang mở. Đang đánh thì để yên, về bản đồ sẽ thấy.
onProgress((loaded) => {
  if (!loaded || screen === 'battle') return;
  if (hasFaction() && (screen === 'map' || firstPick)) showMap();
  else choose();
});
void connectCloud();
