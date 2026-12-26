import type { EnemyDef } from '../data/types';
import { bondsOf, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import { hardExtra, squadSize, type Mode } from '../data/hard';
import { foesOf, generalsIn } from '../data/squad';
import { enemyLook, portrait } from '../render/figures';
import { markKnown, ownedUnits, save, setSquad, squadOf } from '../save';
import { h } from './dom';
import { pickSquad } from './squadPicker';

/** Phe này đã có nhiều tướng hơn số được mang theo chưa. */
export const mustChoose = (faction: Faction, hard = false): boolean => generalsIn(ownedUnits(faction)).length > squadSize(hard);

/** Hỏi đội hình rồi mới vào trận. Còn ít tướng thì vào thẳng. */
export function muster(faction: Faction, index: number, mode: Mode, go: () => void, cancel: () => void = () => {}): void {
  const owned = generalsIn(ownedUnits(faction));
  const hard = mode === 'hard', size = squadSize(hard);
  if (!mustChoose(faction, hard)) {
    markKnown(owned);
    return go();
  }
  const chapter = faction.chapters[index];
  // Lần đầu dùng bước này với phe đang chơi dở thì không gắn nhãn, kẻo tướng nào cũng thành mới.
  const known = save.known ?? [];
  const met = generalsIn(faction.starters).every((id) => known.includes(id));

  pickSquad({
    title: 'Đội hình xuất trận', faction, owned, size, cancel,
    squad: squadOf(faction, hard),
    bonds: bondsOf(faction),
    fresh: new Set(met ? owned.filter((id) => !known.includes(id)) : []),
    lead: 'tướng ra trận. Bấm để thêm hoặc bớt, lính luôn đi theo.',
    store: (ids) => setSquad(faction, ids, hard),
    go: () => { markKnown(owned); go(); },
    intro: (say) => {
      const foe = (e: EnemyDef) => h('button', { class: `squad-foe${e.boss ? ' boss' : ''}`, onclick: () => say(e.name, e.hint), onpointerenter: (ev: PointerEvent) => ev.pointerType === 'mouse' && say(e.name, e.hint) },
        e.id === 'xungxa' ? null : portrait(enemyLook(e, chapter.army), 40, '#6e2b25'), e.name);
      return [
        h('p', {}, mode === 'endless'
          ? `Thủ vô tận ở ${chapter.place}: đủ mọi loại lính, cứ 5 đợt lại có một chủ tướng địch.`
          : hard ? `Bản Khó của trận ${index + 1}, ${chapter.name}. Máu và sức đánh của địch hơn ${hardExtra(chapter)}, chỉ mang được ${size} tướng. Quân địch gồm:`
          : `Trận ${index + 1}, ${chapter.name}. Quân địch gồm:`),
        mode === 'endless' ? null : h('div', { class: 'squad-foes' }, ...foesOf(chapter).map((id) => foe(ENEMY_BY_ID[id]))),
      ];
    },
  });
}
