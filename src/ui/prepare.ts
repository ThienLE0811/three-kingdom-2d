/** Dựng sẵn hình của trận sắp đánh trong lúc người chơi còn xem bản đồ hoặc bảng kết quả. */
import { setMuted, warmAudio } from '../audio';
import { lookIn, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import type { Chapter } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { ahead, type Steps } from '../render/ahead';
import { BattleView, scaleFor } from '../render/battleView';
import { enemyLook, preparePortrait } from '../render/figures';
import { terrainFor } from '../render/terrain';
import { ownedUnits, save } from '../save';
import { Battle, COLS, ROWS } from '../sim/battle';
import { storyFace } from './story';

export const CARD_FACE = [60, '#1f5f7d'] as const;
export const FOE_FACE = [26, '#6e2b25'] as const;

/** Bề rộng bàn cờ khi biết khoảng trống của nó. */
export const fieldWidth = (w: number, h: number) => Math.max(280, Math.floor(Math.min(w, (h * 16) / 9)));

let seen = { w: 0, h: 0, field: 0 };
/** Nhớ cỡ bàn cờ thật, để lần sau dựng sẵn đúng cỡ. */
export function rememberField(field: number): void {
  seen = { w: innerWidth, h: innerHeight, field };
}
function guessField(): number {
  if (seen.w === innerWidth && seen.h === innerHeight) return seen.field;
  // Chưa vào trận lần nào: trừ đi thanh trên, hàng thẻ tướng và lề. Lệch chút ít thì vào trận tự chỉnh lại.
  return fieldWidth(innerWidth - 16, innerHeight - (innerWidth > 1240 ? 72 : 120) - 130 - 16);
}

let sound = false;
function* openSound(): Steps {
  setMuted(save.muted);
  warmAudio();
}

let rehearsed = false;
/** Vẽ thử một khung hình ngoài màn hình: lần vẽ đầu tiên trình duyệt phải biên dịch lệnh vẽ, khá lâu. */
function* rehearse(faction: Faction, chapter: Chapter, field: number): Steps {
  const battle = new Battle(chapter);
  const canvas = document.createElement('canvas');
  const view = new BattleView(canvas, battle, faction);
  view.resize(field);
  const def = UNIT_BY_ID[faction.starters[0]];
  for (let i = 0; i < COLS * ROWS && !battle.units.length; i++) {
    const c = i % COLS, r = Math.floor(i / COLS);
    if (!battle.whyNot(def, c, r)) battle.place(def.id, c, r);
  }
  view.placing = def;
  view.draw(0, 0);
  yield createImageBitmap(canvas).then((b) => b.close());
}

export function prepareBattle(faction: Faction, chapter: Chapter): void {
  const battle = new Battle(chapter);
  for (const id of ownedUnits(faction)) preparePortrait(lookIn(faction, id), ...CARD_FACE);
  const field = guessField();
  terrainFor(battle, scaleFor(field), faction.color, () => {
    if (rehearsed) return;
    rehearsed = true;
    ahead(rehearse(faction, chapter, field));
  });
  for (const g of battle.upcoming) if (g.type !== 'xungxa') preparePortrait(enemyLook(ENEMY_BY_ID[g.type], chapter.army), ...FOE_FACE);
  const first = chapter.intro.find((l) => l.who);
  if (first) preparePortrait(...storyFace(chapter, first.who!));
  if (!sound) {
    sound = true;
    ahead(openSound());
  }
}
