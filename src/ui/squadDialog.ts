import type { Chapter } from '../data/types';
import { bondsOf, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import { hardExtra, squadSize, type Mode } from '../data/hard';
import { foesOf, generalsIn } from '../data/squad';
import { enemyLook, portrait } from '../render/figures';
import { ownedUnits, setSquad, squadOf } from '../save';
import { h } from './dom';
import { pickSquad } from './squadPicker';

/** Phe này đã có nhiều tướng hơn số được mang theo chưa. */
export const mustChoose = (faction: Faction, hard = false): boolean => generalsIn(ownedUnits(faction)).length > squadSize(hard);

/** Hàng quân địch của trận, bấm vào từng loại để xem cách đối phó. */
export function foeRow(chapter: Chapter, say: (name: string, text: string) => void): HTMLElement {
  return h('div', { class: 'squad-foes' }, ...foesOf(chapter).map((id) => {
    const e = ENEMY_BY_ID[id];
    return h('button', { class: `squad-foe${e.boss ? ' boss' : ''}`, onclick: () => say(e.name, e.hint), onpointerenter: (ev: PointerEvent) => ev.pointerType === 'mouse' && say(e.name, e.hint) },
      e.id === 'xungxa' ? null : portrait(enemyLook(e, chapter.army), 40, '#6e2b25'), e.name);
  }));
}

/** Hỏi đội hình rồi mới vào trận. Còn ít tướng thì vào thẳng. */
export function muster(faction: Faction, index: number, mode: Mode, go: () => void, cancel: () => void = () => {}): void {
  const owned = generalsIn(ownedUnits(faction));
  const hard = mode === 'hard', size = squadSize(hard);
  if (!mustChoose(faction, hard)) return go();
  const chapter = faction.chapters[index];

  pickSquad({
    title: 'Đội hình xuất trận', faction, owned, size, go, cancel,
    squad: squadOf(faction, hard),
    bonds: bondsOf(faction),
    lead: 'tướng ra trận. Bấm để thêm hoặc bớt, lính luôn đi theo.',
    store: (ids) => setSquad(faction, ids, hard),
    intro: (say) => [
      h('p', {}, mode === 'endless'
        ? `Thủ vô tận ở ${chapter.place}: đủ mọi loại lính, cứ 5 đợt lại có một chủ tướng địch.`
        : hard ? `Bản Khó của trận ${index + 1}, ${chapter.name}. Máu và sức đánh của địch hơn ${hardExtra(chapter)}, chỉ mang được ${size} tướng. Quân địch gồm:`
        : `Trận ${index + 1}, ${chapter.name}. Quân địch gồm:`),
      mode === 'endless' ? null : foeRow(chapter, say),
    ],
  });
}
