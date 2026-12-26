import { ROLE_NAME, type EnemyDef, type Role } from '../data/types';
import { bondsOf, lookIn, type Faction } from '../data/factions';
import { ENEMY_BY_ID } from '../data/enemies';
import { hardExtra, squadSize, type Mode } from '../data/hard';
import { bondStates, foesOf, generalsIn } from '../data/squad';
import { UNIT_BY_ID } from '../data/units';
import { enemyLook, portrait } from '../render/figures';
import { markKnown, ownedUnits, save, setSquad, squadOf } from '../save';
import { fill, h, openDialog, setText } from './dom';
import { CARD_FACE } from './prepare';

const ROLES = Object.keys(ROLE_NAME) as Role[];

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
  const squad = new Set(squadOf(faction, hard));
  // Lần đầu dùng bước này với phe đang chơi dở thì không gắn nhãn, kẻo tướng nào cũng thành mới.
  const known = save.known ?? [];
  const met = generalsIn(faction.starters).every((id) => known.includes(id));
  const fresh = new Set(met ? owned.filter((id) => !known.includes(id)) : []);
  let leaving = false;

  const count = h('strong', { class: 'squad-count' });
  const info = h('p', { class: 'squad-info', role: 'status' });
  const links = h('ul', { class: 'squad-bonds' });
  const ready = h('button', { class: 'btn primary big', autofocus: true, onclick: () => {
    leaving = true;
    setSquad(faction, [...squad], hard);
    markKnown(owned);
    d.close();
    go();
  } }, 'Xuất trận');

  const say = (name: string, text: string) => fill(info, h('strong', {}, `${name}. `), text);
  const describe = (id: string) => {
    const u = UNIT_BY_ID[id];
    say(u.name, `${ROLE_NAME[u.role]}. ${u.desc}${u.skill ? ` ${u.skill.name}: ${u.skill.desc}` : ''}`);
  };
  const toggle = (id: string) => {
    if (!squad.delete(id)) {
      if (squad.size >= size) return say('Đội đã đủ người', `Bỏ bớt một tướng rồi hãy thêm ${UNIT_BY_ID[id].name}.`);
      squad.add(id);
    }
    if (squad.size) setSquad(faction, [...squad], hard);
    describe(id);
    draw();
  };

  const cards = ROLES.flatMap((role) => owned.filter((id) => UNIT_BY_ID[id].role === role)).map((id) => {
    const u = UNIT_BY_ID[id];
    return { id, el: h('button', { class: `card pick ${u.role}`, onclick: () => toggle(id), onpointerenter: (e: PointerEvent) => e.pointerType === 'mouse' && describe(id) },
      h('span', { class: 'card-face' }, portrait(lookIn(faction, id), ...CARD_FACE), h('span', { class: 'pick-mark', 'aria-hidden': 'true' }, '✓')),
      h('span', { class: 'card-name' }, u.name),
      h('span', { class: 'card-sub' }, fresh.has(id) ? 'Mới gia nhập' : ROLE_NAME[u.role])) };
  });

  const foe = (e: EnemyDef) => h('button', { class: `squad-foe${e.boss ? ' boss' : ''}`, onclick: () => say(e.name, e.hint), onpointerenter: (ev: PointerEvent) => ev.pointerType === 'mouse' && say(e.name, e.hint) },
    e.id === 'xungxa' ? null : portrait(enemyLook(e, chapter.army), 40, '#6e2b25'), e.name);

  function draw(): void {
    for (const { id, el } of cards) el.setAttribute('aria-pressed', String(squad.has(id)));
    setText(count, `${squad.size}/${size}`);
    ready.disabled = !squad.size;
    fill(links, ...bondStates(bondsOf(faction), [...squad], owned).map(({ bond, on, have, missing }) => h('li', { class: `${on ? 'on' : ''}${bond.special ? ' special' : ''}` },
      h('strong', {}, `${bond.name}. `),
      bond.special ? h('em', {}, 'Đặc biệt') : null, bond.special ? ' ' : null,
      on ? bond.desc : `Cần thêm ${bond.need - have} người: ${missing.map((id) => UNIT_BY_ID[id].name).join(', ')}.`)));
    links.hidden = !links.childElementCount;
  }

  const d: HTMLDialogElement = openDialog('sheet squad', 'Đội hình xuất trận', [
    h('header', {}, h('h2', {}, 'Đội hình xuất trận'), h('button', { class: 'btn', onclick: () => d.close() }, 'Để sau')),
    h('p', {}, mode === 'endless'
      ? `Thủ vô tận ở ${chapter.place}: đủ mọi loại lính, cứ 5 đợt lại có một chủ tướng địch.`
      : hard ? `Bản Khó của trận ${index + 1}, ${chapter.name}. Máu và sức đánh của địch hơn ${hardExtra(chapter)}, chỉ mang được ${size} tướng. Quân địch gồm:`
      : `Trận ${index + 1}, ${chapter.name}. Quân địch gồm:`),
    mode === 'endless' ? null : h('div', { class: 'squad-foes' }, ...foesOf(chapter).map((id) => foe(ENEMY_BY_ID[id]))),
    h('p', { class: 'squad-lead' }, count, ` tướng ra trận. Bấm để thêm hoặc bớt, lính luôn đi theo.`),
    h('div', { class: 'squad-grid' }, ...cards.map((c) => c.el)),
    links,
    h('div', { class: 'squad-go' }, info, ready),
  ].filter(Boolean) as HTMLElement[], { onClose: () => { if (!leaving) cancel(); } });
  say('Chọn cho hợp trận', 'Bấm vào từng tướng, từng loại địch để xem chi tiết.');
  draw();
}
