/** Hộp mở đầu của thử thách ngày: luật hôm nay, thành tích, và chọn tướng ở trà quán. */
import { dayLabel, streakOn } from '../data/day';
import { onBoard } from '../cloud/board';
import { hasCloud } from '../cloud/host';
import { DAILY } from '../cloud/rank';
import { save, setDailySquad } from '../save';
import { dailySquad, type Daily } from '../sim/daily';
import { myRank, openBoard } from './boardDialog';
import { h, setText } from './dom';
import { pickSquad } from './squadPicker';

export const dailyScore = (day: string): number => (save.daily?.day === day ? save.daily.score : 0);

/** "Bạn đã chơi 3 ngày liền." Mới một ngày thì chưa có gì để khoe. */
export function streakText(day: string): string {
  const n = streakOn(save.daily, day);
  return n > 1 ? `Bạn đã chơi ${n} ngày liền.` : '';
}

export function musterDaily(d: Daily, go: () => void, cancel: () => void = () => {}): void {
  const status = h('p', { class: 'daily-status', role: 'status' });
  const drawStatus = () => {
    const best = dailyScore(d.day), rank = myRank(DAILY);
    setText(status, [
      best ? `Hôm nay bạn dọn được ${best} đợt${rank && `, ${rank}`}.` : 'Hôm nay bạn chưa có điểm.',
      streakText(d.day),
      'Trận mới lúc 0 giờ đêm, giờ Việt Nam.',
    ].filter(Boolean).join(' '));
  };
  drawStatus();
  const stop = onBoard(drawStatus);
  pickSquad({
    title: `Thử thách ngày ${dayLabel(d.day)}`, faction: d.faction, owned: d.guests, size: d.size, bonds: d.bonds, go, cancel, onClose: stop,
    squad: dailySquad(d, save.dailySquad),
    lead: `tướng ra trận, chọn trong ${d.guests.length} vị khách của trà quán hôm nay.${d.soldiers.length ? ' Lính luôn đi theo.' : ''}`,
    store: (ids) => setDailySquad(d.day, ids),
    intro: () => [
      h('p', {}, `Thủ vô tận ở ${d.chapter.place}. Hôm nay ai cũng gặp đúng những đợt quân này và chọn trong cùng một nhóm tướng, nâng cấp bằng sao không tính.`),
      h('ul', { class: 'daily-rules' }, ...d.rules.map((r) => h('li', {}, h('strong', {}, r.name), h('span', {}, r.desc)))),
      h('div', { class: 'daily-now' }, status, hasCloud() && h('button', { class: 'btn', onclick: () => openBoard(DAILY) }, 'Xếp hạng')),
    ],
  });
}
