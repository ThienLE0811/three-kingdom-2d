import { bondsOf, houseOf, lookIn, rosterOf, type Faction } from '../data/factions';
import { ROLE_NAME, type UnitDef } from '../data/types';
import { UNIT_BY_ID } from '../data/units';
import { ENEMY_BY_ID } from '../data/enemies';
import { enemyLook, portrait } from '../render/figures';
import { ownedUnits } from '../save';
import { BRANCHES, FORK_LEVEL } from '../data/branches';
import { HARD_SQUAD } from '../data/hard';
import { LEAGUE_LENGTH } from '../data/league';
import { SQUAD_SIZE } from '../data/squad';
import { hasCloud } from '../cloud/host';
import { h, openDialog } from './dom';

export function openRoster(faction: Faction): void {
  const owned = new Set(ownedUnits(faction));
  const row = (u: UnitDef) => {
    const has = owned.has(u.id);
    const from = faction.chapters.find((c) => c.unlocks.includes(u.id));
    const face = portrait(lookIn(faction, u.id), 92, has ? '#1f5f7d' : '#5c6b6b');
    return h('li', { class: `hero-row${has ? '' : ' locked'}` },
      face,
      h('div', {},
        h('h3', {}, u.name, ' ', h('span', { class: 'price' }, `${u.cost} quân lương`)),
        h('p', { class: `role ${u.role}` }, `${ROLE_NAME[u.role]}, ${u.epithet}`),
        u.aura?.named && h('p', { class: 'aura-name', style: `--aura:${u.aura.named.color}` }, `Hào quang đặc biệt: ${u.aura.named.name}`),
        h('p', {}, u.desc),
        u.skill ? h('p', {}, h('strong', {}, `${u.skill.name}. `), u.skill.desc) : h('p', {}, `Đặt được ${u.limit} đội, nâng tới cấp ${u.maxLevel}.`),
        BRANCHES[u.id] && h('ul', { class: 'ways' }, ...BRANCHES[u.id].map((w) => h('li', {}, h('strong', {}, `${w.name}. `), w.desc))),
        !has && from && h('p', { class: 'unlock-note' }, `Gia nhập sau khi thắng ${from.name}.`)));
  };
  const all = rosterOf(faction).map((id) => UNIT_BY_ID[id]);
  const bonds = bondsOf(faction).map((b) => h('li', { class: b.special ? 'special' : '' }, b.color && h('span', { class: 'bond-dot', style: `--aura:${b.color}` }), h('strong', {}, `${b.name}. `), b.special ? h('em', {}, 'Đặc biệt') : null, b.special ? ' ' : null, b.desc));
  const d = openDialog('sheet', 'Danh tướng', [
    h('header', {}, h('h2', {}, `Danh tướng ${houseOf(faction)}`), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    h('p', { class: 'ways-lead' }, `Lên cấp ${FORK_LEVEL}, mỗi tướng chọn một trong hai hướng ghi bên dưới và giữ tới hết trận.`),
    h('ul', { class: 'hero-list' }, ...all.filter((u) => !u.soldier).map(row)),
    h('h2', {}, 'Quân lính'),
    h('ul', { class: 'hero-list' }, ...all.filter((u) => u.soldier).map(row)),
    h('h2', {}, 'Liên kết'),
    h('ul', { class: 'plain-list' }, ...bonds),
  ]);
}

export function openGuide(faction: Faction): void {
  const { army } = faction.chapters[0];
  const foes = ['linh', 'ky', 'thuan', 'cung', 'phap', 'trongtran', 'camtu', 'thichkhach', 'trongky'].map((id) => {
    const e = ENEMY_BY_ID[id];
    return h('li', { class: 'foe-row' }, portrait(enemyLook(e, army), 56, '#6e2b25'), h('div', {}, h('strong', {}, `${e.name}. `), e.hint));
  });
  const d = openDialog('sheet', 'Cách chơi', [
    h('header', {}, h('h2', {}, 'Cách chơi'), h('button', { class: 'btn', onclick: () => d.close() }, 'Đóng')),
    h('ul', { class: 'plain-list' },
      h('li', {}, h('strong', {}, 'Giữ thành. '), 'Địch đi theo đường tới cổng thành. Mỗi tên lọt qua làm giảm độ bền, về 0 là thua.'),
      h('li', {}, h('strong', {}, 'Tướng cận chiến đứng trên đường. '), 'Họ chặn địch lại để đánh. Mỗi người chỉ chặn được vài tên, số còn lại sẽ đi tiếp.'),
      h('li', {}, h('strong', {}, 'Tay dài, mưu sĩ và hỗ trợ đứng ngoài đường. '), 'Chọn chỗ nhìn được nhiều khúc cua nhất.'),
      h('li', {}, h('strong', {}, 'Đội hình. '), `Mỗi trận mang được ${SQUAD_SIZE} tướng, lính thì luôn đi theo. Có nhiều tướng hơn thì chọn người trước khi ra trận.`),
      h('li', {}, h('strong', {}, 'Tung tuyệt kỹ. '), 'Nạp đầy là tướng tự tung ngay khi có địch trong tầm, riêng chiêu cứu chữa đợi có người bị thương nặng. Muốn tự canh lúc bấm thì tắt "Tự tung chiêu", rồi bấm vào thẻ đang sáng.'),
      h('li', {}, h('strong', {}, 'Đổi vị trí. '), 'Tướng không giao chiến thì kéo sang ô khác được, không tốn gì. Cũng có thể bấm vào tướng rồi chọn "Di chuyển".'),
      h('li', {}, h('strong', {}, 'Hết máu thì rút lui. '), 'Tướng trở lại sau 14 giây, không mất hẳn.'),
      h('li', {}, h('strong', {}, 'Đổi sao lấy nâng cấp. '), 'Mỗi trận cho tối đa ba sao. Dùng sao ở mục "Nâng cấp" để phe mình mạnh lên lâu dài, muốn chọn lại lúc nào cũng được.'),
      h('li', {}, h('strong', {}, 'Rẽ nhánh. '), `Tướng lên cấp ${FORK_LEVEL} thì chọn một trong hai hướng, ví dụ chém lan hay dồn vào chủ tướng. Chọn rồi giữ tới hết trận. Viễn chinh và thử thách ngày không có phần này.`),
      h('li', {}, h('strong', {}, 'Gọi đợt sớm '), 'để nhận thêm quân lương.'),
      h('li', {}, h('strong', {}, 'Trùm đổi thế. '), 'Trận cuối mỗi hồi, và vài trận nổi tiếng khác, chủ tướng địch có vạch vàng trên thanh máu. Máu xuống tới vạch ấy thì trùm đứng lại nói một câu rồi đổi cách đánh.'),
      h('li', {}, h('strong', {}, 'Bản Khó. '), `Mở ở mỗi trận sau khi thắng. Địch mạnh hơn, chỉ mang được ${HARD_SQUAD} tướng, thắng thì nhận huy hiệu Khó.`),
      h('li', {}, h('strong', {}, 'Thủ vô tận. '), 'Mở ở mỗi bản đồ sau khi thắng. Địch mạnh dần mãi, tướng nâng được tới cấp 10. Kỷ lục là số đợt đã dọn sạch.'),
      h('li', {}, h('strong', {}, 'Viễn chinh. '), 'Chọn một trong mười kịch bản rồi đánh mười trận liền nhau, bắt đầu với ba tướng. Thắng mỗi trận được chọn tướng, bảo vật hoặc sửa thành, rồi gặp chuyện dọc đường hoặc ngã rẽ. Thành không tự lành, vỡ là đi lại từ đầu. Đi trọn thì mở mức khó hơn. Đóng trang rồi mở lại vẫn đi tiếp được trên máy này.'),
      h('li', {}, h('strong', {}, 'Tụ nghĩa. '), `Tự lập đội từ tướng đã mở của Ngụy, Thục, Ngô và Quần Hùng rồi đi qua ${LEAGUE_LENGTH} ải. Mỗi tướng tốn điểm chiêu mộ, đội phải trong hạn mức, cứ năm ải hạn mức lại tăng. Tướng khác phe đứng chung có liên kết riêng. Tướng đang là chủ tướng địch của ải thì không vào đội được. Bấm "Mã đội" để gửi đội cho bạn bè hoặc dùng đội của họ.`),
      h('li', {}, h('strong', {}, 'Tụ nghĩa tuần. '), 'Mở trong mục "Tụ nghĩa". Mỗi tuần năm ải mới, ai cũng lập đội từ cùng 16 tướng, kể cả người bạn chưa mở. Bảng xếp hạng tuần làm lại từ đầu lúc 0 giờ thứ Hai, giờ Việt Nam.'),
      h('li', {}, h('strong', {}, 'Thử thách ngày. '), 'Mỗi ngày một trận vô tận với hai luật lạ. Trà quán mời 12 tướng của Ngụy, Thục, Ngô và Quần Hùng, ai cũng chọn trong nhóm đó và gặp cùng những đợt quân. Ba tướng một phe đứng chung thì mạnh hơn. Trận đổi lúc 0 giờ, giờ Việt Nam.'),
      h('li', {}, h('strong', {}, 'Thành tựu. '), 'Có cả thành tựu theo điển tích, ví dụ thắng Xích Bích mà không dùng Gia Cát Lượng. Xem ở mục "Thành tựu".'),
      hasCloud() && h('li', {}, h('strong', {}, 'Xếp hạng. '), 'Ghi danh ở mục "Xếp hạng" để so kỷ lục vô tận, điểm thử thách ngày và thành tích Tụ nghĩa với những người cùng mở trang này.')),
    h('h2', {}, 'Quân địch'),
    h('ul', { class: 'plain-list' }, ...foes,
      h('li', {}, h('strong', {}, 'Xung xa. '), ENEMY_BY_ID.xungxa.hint)),
    h('h2', { class: 'desktop-only' }, 'Phím tắt'),
    h('p', { class: 'desktop-only' }, '1–9 chọn thẻ tướng, Enter gọi đợt, Space tạm dừng, U nâng cấp, Q tung tuyệt kỹ, M di chuyển, Esc hủy chọn.'),
  ]);
}
