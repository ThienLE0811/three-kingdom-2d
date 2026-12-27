/** Tổng kết sau trận: ai gây sát thương, ai chữa thương, ai chặn địch. */
import { UNIT_BY_ID } from '../data/units';
import type { UnitDef } from '../data/types';
import type { Battle, Tally } from './battle';

export interface ReportRow extends Tally {
  def: UnitDef;
  /** Phần sát thương của người này trong cả đội, 0..1. */
  share: number;
}

export interface Report {
  /** Mọi người đã ra trận, ai gây nhiều sát thương hơn đứng trước. */
  rows: ReportRow[];
  /** Người đứng đầu từng việc. Không ai làm việc đó thì bỏ trống. */
  best: Partial<Record<'damage' | 'healed' | 'held', ReportRow>>;
  /** Tướng có hào quang: phần giúp đồng đội được tính cho người ra đòn. */
  helpers: UnitDef[];
}

export function reportOf(b: Pick<Battle, 'tallies'>): Report {
  const all = [...b.tallies];
  const total = all.reduce((n, [, t]) => n + t.damage, 0);
  const rows = all
    .map(([id, t]) => ({ ...t, def: UNIT_BY_ID[id], share: total ? t.damage / total : 0 }))
    .sort((x, y) => y.damage - x.damage || y.healed - x.healed || y.held - x.held);
  const top = (key: 'damage' | 'healed' | 'held') => {
    const r = rows.reduce<ReportRow | undefined>((m, x) => (x[key] > (m?.[key] ?? 0) ? x : m), undefined);
    return r && Math.round(r[key]) > 0 ? r : undefined;
  };
  return { rows, best: { damage: top('damage'), healed: top('healed'), held: top('held') }, helpers: rows.filter((r) => r.def.aura).map((r) => r.def) };
}
