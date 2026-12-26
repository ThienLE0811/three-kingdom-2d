import type { Chapter, Look } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { ENEMY_BY_ID } from '../data/enemies';
import { portrait } from '../render/figures';
import { h, openDialog } from './dom';

function speaker(id: string): { name: string; look: Look } {
  const d = UNIT_BY_ID[id] ?? ENEMY_BY_ID[id];
  return { name: d.name, look: d.look! };
}

/** Chân dung của người nói. Cùng một người có thể là tướng nhà ở phe này và là địch ở phe kia. */
export function storyFace(chapter: Chapter, who: string): [Look, number, string] {
  const foe = chapter.waves.some((w) => w.some((g) => g.type === who));
  return [speaker(who).look, 150, foe ? '#6e2b25' : '#1f5f7d'];
}

export function tellStory(chapter: Chapter, part: 'intro' | 'outro', done: () => void): void {
  const lines = chapter[part];
  let i = 0;
  const face = h('div', { class: 'story-face' });
  const name = h('p', { class: 'story-name' });
  const text = h('p', { class: 'story-text', 'aria-live': 'polite' });
  const next = h('button', { class: 'btn primary', onclick: () => advance() }, 'Tiếp');
  const skip = h('button', { class: 'btn quiet', onclick: () => d.close() }, 'Bỏ qua');
  const box = h('div', { class: 'story-box' }, face, h('div', { class: 'story-body' }, name, text, h('div', { class: 'story-actions' }, skip, next)));
  const d = openDialog('story', 'Lời dẫn truyện', [box], { onClose: done });

  function show(): void {
    const l = lines[i];
    face.replaceChildren();
    face.hidden = !l.who;
    if (l.who) {
      face.append(portrait(...storyFace(chapter, l.who)));
      name.textContent = speaker(l.who).name;
    }
    name.hidden = !l.who;
    text.textContent = l.text;
    text.classList.toggle('narration', !l.who);
    const lastLine = i === lines.length - 1;
    next.textContent = lastLine ? 'Xong' : 'Tiếp';
    skip.hidden = lastLine;
    next.focus();
  }
  function advance(): void {
    if (++i >= lines.length) d.close();
    else show();
  }
  show();
}
