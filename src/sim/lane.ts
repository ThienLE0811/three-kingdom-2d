export interface LanePos { x: number; y: number; dx: number; dy: number }

/** Đường gấp khúc đi qua tâm các ô; đơn vị là ô. */
export class Lane {
  readonly len: number;
  private readonly pts: [number, number][];
  private readonly acc: number[] = [0];

  constructor(corners: [number, number][]) {
    this.pts = corners.map(([c, r]) => [c + 0.5, r + 0.5]);
    for (let i = 1; i < this.pts.length; i++) {
      const [ax, ay] = this.pts[i - 1];
      const [bx, by] = this.pts[i];
      this.acc.push(this.acc[i - 1] + Math.abs(bx - ax) + Math.abs(by - ay));
    }
    this.len = this.acc[this.acc.length - 1];
  }

  at(d: number): LanePos {
    const dist = Math.max(0, Math.min(this.len, d));
    let i = 1;
    while (i < this.acc.length - 1 && this.acc[i] < dist) i++;
    const seg = this.acc[i] - this.acc[i - 1];
    const k = (dist - this.acc[i - 1]) / seg;
    const [ax, ay] = this.pts[i - 1];
    const [bx, by] = this.pts[i];
    return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dx: Math.sign(bx - ax), dy: Math.sign(by - ay) };
  }

  /** Các ô mà đường đi qua, theo thứ tự. */
  tiles(): [number, number][] {
    const out: [number, number][] = [];
    for (let d = 0; d <= this.len + 1e-6; d += 1) {
      const p = this.at(d);
      out.push([Math.floor(p.x), Math.floor(p.y)]);
    }
    return out;
  }
}
