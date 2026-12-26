/** Lời nhắc từng bước ở trận đầu tiên của mỗi phe. Không đụng tới giao diện để thử được với mọi phe. */
import type { UnitDef } from '../data/types';
import type { Battle } from './battle';

/** `starters` là tướng khởi đầu của phe, có phe không có tay dài. `moved` là đã từng dời tướng chưa. */
export function firstBattleTip(starters: UnitDef[], battle: Battle, moved: boolean): string {
  const either = (role: string) => starters.filter((d) => d.role === role && !d.soldier).slice(0, 2).map((d) => d.name);
  if (!battle.units.some((u) => u.def.role === 'melee')) return `Bấm thẻ ${either('melee').join(' hoặc ')} rồi đặt lên đường để chặn giặc.`;
  if (!battle.units.some((u) => u.def.role === 'ranged')) return `Giờ đặt ${[...either('ranged').slice(0, 1), 'Cung thủ'].join(' hoặc ')} ngoài đường, gần khúc cua.`;
  if (battle.wave === 0) return 'Đội hình đã sẵn sàng. Bấm "Bắt đầu" để khai chiến.';
  if (battle.wave <= 2 && !battle.units.some((u) => u.level > 1)) return 'Bấm vào tướng trên bản đồ để nâng cấp.';
  if (battle.wave <= 3 && battle.units.some((u) => u.def.skill && u.skillCd <= 0)) return battle.autoSkill ? 'Thẻ tướng sáng là chiêu đã đầy: có địch trong tầm thì tướng tự tung.' : 'Thẻ tướng đang sáng: bấm vào thẻ để tung tuyệt kỹ.';
  if (battle.wave === 3 && !moved) return 'Tướng rảnh tay thì kéo sang ô khác được để đổi vị trí.';
  return '';
}
