export type Role = 'melee' | 'ranged' | 'mage' | 'support';

export const ROLE_NAME: Record<Role, string> = {
  melee: 'Cận chiến',
  ranged: 'Tay dài',
  mage: 'Mưu sĩ',
  support: 'Hỗ trợ',
};

/** Thông số để vẽ nhân vật (xem render/figures.ts). */
export interface Look {
  face: string;
  paint?: string;
  robe: string;
  trim: string;
  hat: 'helmet' | 'cap' | 'crown' | 'scholar' | 'turban' | 'buns' | 'bald';
  hatColor: string;
  beard?: 'long' | 'wild' | 'goatee';
  beardColor?: string;
  weapon: 'guandao' | 'serpent' | 'spear' | 'halberd' | 'axe' | 'sword' | 'bow' | 'fan' | 'gourd' | 'ribbon' | 'staff' | 'torch' | 'shield' | 'crossbow' | 'firebow' | 'drum' | 'firepot' | 'mirror';
  flags?: boolean;
  plumes?: string;
  female?: boolean;
  mount?: string;
  size?: number;
  /** Bịt một mắt. */
  patch?: boolean;
  /** Màu khăn che nửa mặt dưới. */
  mask?: string;
  /** Màu giáp phủ kín ngựa. */
  barding?: string;
}

export type AttackKind = 'slash' | 'cleave' | 'arrow' | 'multi' | 'fire' | 'lightning' | 'petal' | 'ice' | 'heal' | 'none' | 'chain' | 'poison' | 'mirror';

export interface UnitDef {
  id: string;
  name: string;
  epithet: string;
  role: Role;
  /** Lính thường: đặt được nhiều lần, không có tuyệt kỹ. */
  soldier?: boolean;
  limit: number;
  maxLevel: number;
  cost: number;
  hp: number;
  atk: number;
  interval: number;
  /** Tầm đánh, tính bằng ô. */
  range: number;
  /** Số địch chặn được cùng lúc (chỉ cận chiến). */
  block: number;
  attack: AttackKind;
  /** Ứng với `kind` của quân địch. */
  bonusVs?: { type: string; mul: number };
  /** Sát thương cộng thêm lên chủ tướng, cả đòn thường lẫn tuyệt kỹ. */
  vsBoss?: number;
  /** Đòn thường nhân lên bấy nhiêu lần, tuyệt kỹ không đổi. */
  hit?: number;
  /** Số mục tiêu mỗi đòn, bỏ trống thì theo kiểu đánh. */
  targets?: number;
  /** Bán kính vụ nổ, bỏ trống thì theo kiểu đánh. */
  blast?: number;
  pierce?: boolean;
  crit?: number;
  targetStrongest?: boolean;
  /** Hào quang quanh tướng. `range` bỏ trống thì lấy tầm đánh. */
  aura?: {
    atk?: number; speed?: number; guard?: number; slow?: number; haste?: number; perLevel: number; range?: number;
    /** Hào quang đặc biệt: có tên và màu riêng, người được phủ cũng sáng màu đó. Phần che chở và hồi chiêu có cho cả chính tướng này. */
    named?: { name: string; color: string };
  };
  /** Phần sát thương cộng thêm khi gần cạn máu. */
  rage?: number;
  /** Phần sát thương gây ra được hồi thành máu. */
  lifesteal?: number;
  onHit?: { stun?: number; chance?: number; burn?: number; push?: number; slow?: number };
  /** Mỗi đòn đánh còn chữa cho đồng đội bị thương nặng nhất trong tầm, bằng bấy nhiêu phần sát thương. */
  mend?: number;
  /** Hạ ngay kẻ địch còn dưới phần máu này, trừ chủ tướng. */
  execute?: number;
  /** Hết máu lần đầu thì còn đánh tiếp bấy nhiêu giây rồi mới lui. */
  lastStand?: number;
  /** Rút lui chỉ mất bấy nhiêu phần thời gian thường lệ. */
  comeback?: number;
  /** Chịu thay một phần sát thương cho đồng đội trong tầm. */
  cover?: { range: number; part: number };
  /** Ưu tiên bắn Thuật sĩ và lính trống. */
  backline?: boolean;
  /** Quân lương thêm khi tự tay hạ địch. */
  loot?: number;
  income?: { gold: number; every: number; perLevel: number };
  /** Sát thương cộng thêm sau mỗi đợt quân, tối đa 10 đợt. */
  growth?: number;
  desc: string;
  /** `auto`: khi nào máy nên tự tung. Bỏ trống: khi có vài tên địch ở gần. */
  skill?: { name: string; desc: string; cooldown: number; auto?: 'heal' | 'revive' | 'always'; /** Sức tuyệt kỹ nhân lên bấy nhiêu lần. */ power?: number };
  look: Look;
}

export type BossAbility =
  | { kind: 'summon'; name: string; every: number; type: string; n: number }
  | { kind: 'bolt'; name: string; every: number; dmg: number; stun: number; n: number }
  | { kind: 'shock'; name: string; every: number; dmg: number; stun: number; radius: number }
  | { kind: 'rally'; name: string; every: number; haste: number; dur: number; heal: number }
  | { kind: 'shield'; name: string; every: number; amount: number };

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  speed: number;
  atk: number;
  interval: number;
  armor: number;
  reward: number;
  /** Số độ bền thành mất đi khi lọt qua. */
  leak: number;
  range?: number;
  healPerSec?: number;
  unblockable?: boolean;
  /** Số chỗ chiếm của người chặn. */
  blockWeight?: number;
  /** Loại lính dùng để tính khắc chế, bỏ trống thì lấy `id`. */
  kind?: string;
  /** Giục quân xung quanh đi và đánh nhanh hơn. */
  drum?: { radius: number; haste: number };
  /** Nổ khi ngã xuống hoặc khi bị chặn. */
  burst?: { radius: number; dmg: number };
  /** Số người chặn lách qua được. */
  slips?: number;
  boss?: boolean;
  abilities?: BossAbility[];
  /** Chủ tướng có ngoại hình riêng; lính thường lấy màu theo đạo quân. */
  look?: Look;
  hint: string;
}

export interface Group { type: string; n: number; gap: number; at: number; lane: number }

export interface Line { who: string | null; text: string }

export interface Chapter {
  id: string;
  name: string;
  year: string;
  place: string;
  summary: string;
  mapPos: [number, number];
  army: { name: string; robe: string; trim: string; hat: Look['hat']; hatColor: string };
  tiles: string[];
  lanes: [number, number][][];
  gold: number;
  hpMul: number;
  /** Máu địch khi viễn chinh mượn trận này. Bỏ trống thì như `hpMul`; có khi trận gốc tính sẵn một cặp tướng mạnh của phe mà đội viễn chinh chưa chắc có. */
  trekHp?: number;
  atkMul: number;
  waves: Group[][];
  unlocks: string[];
  intro: Line[];
  outro: Line[];
}
