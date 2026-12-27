import { DRIVE_MAX, type Battle, type Enemy, type Unit } from './battle';

/** Kẻ địch đứng giữa đám đông nhất; chủ tướng tính bằng bốn tên. */
function crowd(b: Battle, r: number): Enemy | null {
  let best: Enemy | null = null;
  let most = 0;
  for (const e of b.enemies) {
    const n = b.near(e.x, e.y, r).reduce((s, o) => s + (o.def.boss ? 4 : 1), 0);
    if (n > most) {
      most = n;
      best = e;
    }
  }
  return best;
}

/** Chữa cho toàn quân, ai đã rút lui thì gọi về ngay. */
function rescue(b: Battle, frac: number): void {
  for (const o of b.units) {
    if (o.down > 0) b.revive(o, frac);
    else b.healUnit(o, o.maxHp * frac);
  }
}
/** Đang có mức mạnh hơn thì giữ nguyên, để hai chiêu cổ vũ không cắt của nhau. */
function cheer(b: Battle, o: Unit, atk: number, sec: number): void {
  if (o.atkBuffUntil > b.time && o.atkBuff > atk) return;
  o.atkBuff = atk;
  o.atkBuffUntil = b.time + sec;
}
function hurry(b: Battle, o: Unit, speed: number, sec: number): void {
  if (o.speedBuffUntil > b.time && o.speedBuff > speed) return;
  o.speedBuff = speed;
  o.speedBuffUntil = b.time + sec;
}
function protect(b: Battle, o: Unit, guard: number, sec: number): void {
  if (o.guardUntil > b.time && o.guard > guard) return;
  o.guard = guard;
  o.guardUntil = b.time + sec;
}
function expose(b: Battle, e: Enemy, weak: number, sec: number): void {
  if (e.weakUntil > b.time && e.weak > weak) return;
  e.weak = weak;
  e.weakUntil = b.time + sec;
}

/** Chiêu chung của ba vị chúa công: cứu chữa toàn quân rồi cổ vũ. */
function bless(b: Battle, u: Unit, color: string): void {
  b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color });
  rescue(b, 0.6);
  for (const o of b.units) {
    cheer(b, o, 0.25, 8);
    hurry(b, o, 0.25, 8);
  }
}

/** Mỗi hàm trả về false nếu không có mục tiêu, khi đó tuyệt kỹ không bị tiêu. */
export const SKILLS: Record<string, (b: Battle, u: Unit) => boolean> = {
  quanvu(b, u) {
    const hit = b.near(u.x, u.y, 2.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.2, color: '#7fe0b0' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 3.5);
    return true;
  },

  truongphi(b, u) {
    const hit = b.near(u.x, u.y, 2.5);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.5, color: '#f2ead8' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 1.2);
      e.stun = Math.max(e.stun, e.def.boss ? 1.5 : 3);
    }
    return true;
  },

  mitruc(b, u) {
    if (!b.near(u.x, u.y, u.def.range).length || !b.earn(u, 20 + 5 * (u.level - 1))) return false;
    hurry(b, u, 1, 5);
    return true;
  },

  luubi(b, u) {
    bless(b, u, '#ffe48a');
    return true;
  },

  hoada(b, u) {
    if (!b.units.some((o) => o.down > 0 || o.hp < o.maxHp)) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#a5f0c0' });
    rescue(b, 0.6);
    return true;
  },

  trieuvan(b, u) {
    const hit = b.near(u.x, u.y, 2.6);
    if (!hit.length) return false;
    u.invulnUntil = b.time + 4;
    for (let i = 0; i < 7; i++) {
      const alive = hit.filter((e) => !e.dead);
      if (!alive.length) break;
      const e = alive[i % alive.length];
      b.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.4], [e.x, e.y - 0.3]], color: '#ffffff' });
      b.hurtEnemy(e, b.attackOf(u) * 1.6);
    }
    return true;
  },

  giacatluong(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#bfe8ff' });
    for (const e of [...b.enemies]) {
      b.hurtEnemy(e, b.attackOf(u) * 1.8, { magic: true });
      b.slowEnemy(e, e.def.boss ? 0.35 : 0.6, 5);
    }
    return true;
  },

  nguyetanh(b, u) {
    const best = crowd(b, 1.7);
    if (!best) return false;
    const { x, y } = best;
    b.events.push({ k: 'fire', x, y, r: 1.7 });
    for (const e of b.near(x, y, 1.7)) {
      b.hurtEnemy(e, b.attackOf(u) * 2.6, { magic: true });
      b.burnEnemy(e, b.attackOf(u) * 0.8, 5);
      if (e.dead || e.def.unblockable) continue;
      e.blocker = null;
      b.moveEnemy(e, e.def.boss ? -0.5 : -1);
    }
    return true;
  },

  chudu(b, u) {
    const best = crowd(b, 1.7);
    if (!best) return false;
    const { x, y } = best;
    b.events.push({ k: 'fire', x, y, r: 1.7 });
    for (const e of b.near(x, y, 1.7)) {
      b.hurtEnemy(e, b.attackOf(u) * 3, { magic: true });
      b.burnEnemy(e, b.attackOf(u) * 0.8, 5);
    }
    return true;
  },

  hoangtrung(b, u) {
    const target = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    u.facing = target.x > u.x ? 1 : -1;
    b.shoot('bigArrow', u, target, 0, () => b.hurtEnemy(target, b.attackOf(u) * 8, { pierce: true, crit: true }));
    return true;
  },

  tonthuonghuong(b, u) {
    const hit = b.near(u.x, u.y, 3.5);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => b.hurtEnemy(e, b.attackOf(u) * 2.8));
    return true;
  },

  masieu(b, u) {
    const hit = b.near(u.x, u.y, 2.4);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.4, color: '#ffc27a' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 3, { pierce: true });
      if (!e.dead && !e.def.unblockable) {
        e.blocker = null;
        b.moveEnemy(e, e.def.boss ? -0.7 : -1.5);
      }
    }
    return true;
  },

  bangthong(b, u) {
    const best = crowd(b, 2.2);
    if (!best) return false;
    const linked = b.near(best.x, best.y, 2.2).sort((a, c) => c.hp - a.hp).slice(0, 6);
    b.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], ...linked.map((e) => [e.x, e.y - 0.3] as [number, number])], color: '#ffc27a' });
    // Đánh trước rồi mới xích, để nhát này không lan qua lại.
    for (const e of linked) b.hurtEnemy(e, b.attackOf(u) * 1.6, { magic: true });
    for (const e of linked) e.linkUntil = b.time + 8;
    return true;
  },

  nguydien(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => a.lane.len - a.d - (c.lane.len - c.d)).slice(0, 5);
    if (!hit.length) return false;
    for (const e of hit) {
      b.events.push({ k: 'swing', x: e.x, y: e.y, tx: e.x - 1, ty: e.y, r: 0.9, wide: true });
      b.strike(u, e, b.attackOf(u) * 2.6);
    }
    return true;
  },

  khuongduy(b, u) {
    const hit = b.near(u.x, u.y, 2.4);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.4, color: '#7fe0b0' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 2.6, { pierce: true });
    u.drive = Math.min(DRIVE_MAX, u.drive + 1);
    return true;
  },

  quanbinh(b, u) {
    const hit = b.near(u.x, u.y, 1.9);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.9, color: '#7fe0b0' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 2.8);
    const father = b.units.find((o) => o.def.id === 'quanvu');
    if (father) father.skillCd = Math.max(0, father.skillCd - 5);
    return true;
  },

  quanhung(b, u) {
    const target = b.near(u.x, u.y, 2.4).sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    b.events.push({ k: 'swing', x: target.x, y: target.y, tx: target.x + 1, ty: target.y, r: 1.2, wide: true });
    b.hurtEnemy(target, b.attackOf(u) * 4.8 * (target.def.boss ? 1.5 : 1), { pierce: true });
    return true;
  },

  truongbao(b, u) {
    const hit = b.near(u.x, u.y, 2.3);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.3, color: '#f2ead8' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2);
      b.stunEnemy(e, 2);
    }
    return true;
  },

  tuthu(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#ffe48a' });
    for (const e of b.enemies) {
      e.shield = 0;
      expose(b, e, 0.25, 6);
    }
    return true;
  },

  phapchinh(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#ffe48a' });
    for (const o of b.units) {
      if (o === u || Math.hypot(o.x - u.x, o.y - u.y) > 3) continue;
      cheer(b, o, 0.4, 6);
      o.skillCd = Math.max(0, o.skillCd - 4);
    }
    return true;
  },

  // ---------- Ngụy ----------

  tuhoang(b, u) {
    const hit = b.near(u.x, u.y, 2.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.2, color: '#ffc27a' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.8, { pierce: true });
      expose(b, e, 0.25, 5);
    }
    return true;
  },

  taonhan(b, u) {
    const hit = b.near(u.x, u.y, 2.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#9fc4ff' });
    u.extraBlock = 3;
    u.extraBlockUntil = b.time + 6;
    for (const o of b.units) if (Math.hypot(o.x - u.x, o.y - u.y) <= 3) protect(b, o, 0.4, 6);
    for (const e of hit) b.slowEnemy(e, e.def.boss ? 0.2 : 0.4, 6);
    return true;
  },

  nhactien(b, u) {
    const hit = b.near(u.x, u.y, 1.8);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.8, color: '#ffc27a' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 2.4);
    for (const o of b.units) if (o.def.role === 'melee') hurry(b, o, 0.35, 6);
    return true;
  },

  vucam(b, u) {
    if (!b.near(u.x, u.y, 2.2).length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#9fc4ff' });
    for (const o of b.units) {
      o.stun = 0;
      protect(b, o, 0.25, 6);
      if (!o.def.soldier) continue;
      cheer(b, o, 0.6, 8);
      hurry(b, o, 0.3, 8);
    }
    return true;
  },

  chunghoi(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp).slice(0, 5);
    if (!hit.length) return false;
    b.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], ...hit.map((e) => [e.x, e.y - 0.3] as [number, number])], color: '#d9c7ff' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 1.5, { magic: true });
      expose(b, e, 0.25, 6);
      if (!e.def.boss && !e.def.unblockable) e.charm = Math.max(e.charm, 3);
    }
    return true;
  },

  taothao(b, u) {
    bless(b, u, '#9fc4ff');
    for (const o of b.units) if (o !== u) o.skillCd = Math.max(0, o.skillCd - 8);
    return true;
  },

  hahaudon(b, u) {
    if (!b.near(u.x, u.y, 1.6).length) return false;
    b.healUnit(u, u.maxHp * 0.45);
    u.atkBuff = 1;
    u.atkBuffUntil = b.time + 6;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.4, color: '#ff8a5c' });
    return true;
  },

  dienvi(b, u) {
    if (!b.near(u.x, u.y, 2).length) return false;
    u.invulnUntil = b.time + 6;
    u.extraBlock = 4;
    u.extraBlockUntil = b.time + 6;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.6, color: '#ffffff' });
    return true;
  },

  hahauuyen(b, u) {
    const hit = b.near(u.x, u.y, u.def.range);
    if (!hit.length) return false;
    const dmg = b.attackOf(u) * 1.3;
    for (let i = 0; i < 10; i++) {
      const e = hit[i % hit.length];
      b.shoot('arrow', u, e, i * 0.05, () => b.hurtEnemy(e, dmg));
    }
    return true;
  },

  tuanuc(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp).slice(0, 8);
    if (!hit.length) return false;
    // Từng cặp một xô vào nhau; lẻ người thì tên cuối ăn đòn của tên đầu.
    for (let i = 0; i < hit.length; i += 2) {
      const e = hit[i], foe = hit[i + 1] ?? hit[0];
      b.events.push({ k: 'bolt', pts: [[e.x, e.y - 0.3], [foe.x, foe.y - 0.3]], color: '#a5f0c0' });
    }
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.2, { magic: true });
      b.slowEnemy(e, e.def.boss ? 0.2 : 0.4, 4);
    }
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#a5f0c0' });
    for (const o of b.units) {
      b.healUnit(o, o.maxHp * 0.25);
      o.stun = 0;
    }
    return true;
  },

  huachu(b, u) {
    const hit = b.near(u.x, u.y, 1.8);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.8, color: '#ffc27a' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.8);
      b.stunEnemy(e, 2);
    }
    return true;
  },

  quachgia(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#c9b8f0' });
    for (const e of b.enemies) {
      e.weak = 0.3;
      e.weakUntil = b.time + 6;
      b.slowEnemy(e, e.def.boss ? 0.18 : 0.35, 6);
    }
    return true;
  },

  truonglieu(b, u) {
    const hit = b.near(u.x, u.y, 2.6);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.6, color: '#9fc4ff' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.4);
      if (!e.def.boss && !e.def.unblockable) e.charm = Math.max(e.charm, 2.5);
    }
    return true;
  },

  truongcap(b, u) {
    const hit = b.near(u.x, u.y, 2.6);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.6, color: '#bfe8ff' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 3, { pierce: true });
      b.slowEnemy(e, e.def.boss ? 0.25 : 0.5, 4);
    }
    return true;
  },

  chanco(b, u) {
    const hit = b.near(u.x, u.y, 2.8);
    if (!hit.length) return false;
    b.events.push({ k: 'frost', x: u.x, y: u.y, r: 2.8 });
    for (const e of hit) e.stun = Math.max(e.stun, e.def.boss ? 1 : 2.8);
    return true;
  },

  taophi(b, u) {
    const target = b.near(u.x, u.y, u.def.range).sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    const dmg = b.attackOf(u) * 1.7;
    for (let i = 0; i < 7; i++) b.shoot('arrow', u, target, i * 0.07, () => b.hurtEnemy(target, dmg, { crit: true }));
    return true;
  },

  tumay(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp).slice(0, 5);
    if (!hit.length) return false;
    for (const e of hit) {
      b.events.push({ k: 'bolt', pts: [[e.x + 0.3, e.y - 3], [e.x, e.y - 0.3]], color: '#d9c7ff' });
      b.hurtEnemy(e, b.attackOf(u) * 3.2, { magic: true });
      b.stunEnemy(e, 2);
    }
    return true;
  },

  giahu(b, u) {
    const hit = b.near(u.x, u.y, 3);
    if (!hit.length) return false;
    b.events.push({ k: 'poison', x: u.x, y: u.y, r: 3 });
    for (const e of hit) {
      b.hurtEnemy(e, e.maxHp * (e.def.boss ? 0.03 : 0.14), { magic: true });
      if (!e.def.boss) b.stunEnemy(e, 2);
    }
    return true;
  },

  bangduc(b, u) {
    const target = b.near(u.x, u.y, 2.5).sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    b.events.push({ k: 'swing', x: target.x, y: target.y, tx: target.x + 1, ty: target.y, r: 1.2, wide: true });
    b.hurtEnemy(target, b.attackOf(u) * 6.5, { pierce: true, crit: true });
    if (target.dead) b.healUnit(u, u.maxHp * 0.3);
    return true;
  },

  dangngai(b, u) {
    const hit = b.enemies.filter((e) => !e.dead && e.d < e.lane.len / 2);
    if (!hit.length) return false;
    const dmg = b.attackOf(u) * 2;
    for (const e of hit) b.shoot('arrow', { x: e.x - 0.8, y: e.y - 2.2 }, e, 0.1, () => {
      b.hurtEnemy(e, dmg, { pierce: true });
      b.slowEnemy(e, e.def.boss ? 0.2 : 0.4, 4);
    });
    return true;
  },

  // ---------- Ngô ----------

  trinhpho(b, u) {
    const hit = b.near(u.x, u.y, 2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.5, color: '#ffb39c' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.4, { pierce: true });
      b.pushEnemy(e, 1);
    }
    for (const o of b.units) if (Math.hypot(o.x - u.x, o.y - u.y) <= 2.5) b.healUnit(o, o.maxHp * 0.2);
    return true;
  },

  dinhphung(b, u) {
    const hit = b.near(u.x, u.y, 2.6);
    if (!hit.length) return false;
    for (let i = 0; i < 6; i++) {
      const alive = hit.filter((e) => !e.dead);
      if (!alive.length) break;
      const e = alive[i % alive.length];
      b.events.push({ k: 'swing', x: e.x, y: e.y, tx: e.x + (i % 2 ? 1 : -1), ty: e.y, r: 0.7, wide: false });
      b.strike(u, e, b.attackOf(u) * 1.5);
      b.healUnit(u, u.maxHp * 0.05);
    }
    return true;
  },

  lukhang(b, u) {
    const hit = b.near(u.x, u.y, 3.5);
    if (!hit.length) return false;
    b.events.push({ k: 'frost', x: u.x, y: u.y, r: 3.5 });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 1.5, { magic: true });
      b.stunEnemy(e, 2.5);
    }
    for (const o of b.units) protect(b, o, 0.3, 6);
    return true;
  },

  tonkien(b, u) {
    const hit = b.near(u.x, u.y, 2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2, color: '#ffb39c' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 3.2);
    for (const o of b.units) {
      if (Math.hypot(o.x - u.x, o.y - u.y) > 3) continue;
      o.atkBuff = 0.3;
      o.atkBuffUntil = b.time + 6;
    }
    return true;
  },

  hoangcai(b, u) {
    const hit = b.near(u.x, u.y, 2.3);
    if (!hit.length) return false;
    u.hp *= 0.8;
    b.events.push({ k: 'fire', x: u.x, y: u.y, r: 2.3 });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.5, { magic: true });
      b.burnEnemy(e, b.attackOf(u) * 0.5, 5);
    }
    return true;
  },

  handuong(b, u) {
    const hit = b.near(u.x, u.y, 3.2);
    if (!hit.length) return false;
    const atk = b.attackOf(u);
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => {
      b.hurtEnemy(e, atk * 1.7);
      b.burnEnemy(e, atk * 0.7, 3);
      b.events.push({ k: 'fire', x: e.x, y: e.y, r: 0.4 });
    });
    return true;
  },

  tonsach(b, u) {
    if (!b.near(u.x, u.y, 1.6).length) return false;
    b.healUnit(u, u.maxHp * 0.35);
    u.speedBuff = 1;
    u.speedBuffUntil = b.time + 6;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 1.4, color: '#ffb39c' });
    return true;
  },

  thaisutu(b, u) {
    const target = b.near(u.x, u.y, u.def.range).sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    const dmg = b.attackOf(u) * 5;
    b.shoot('bigArrow', u, target, 0, () => {
      b.hurtEnemy(target, dmg, { crit: true });
      b.stunEnemy(target, 4);
    });
    return true;
  },

  camninh(b, u) {
    const hit = b.near(u.x, u.y, 3.2);
    if (!hit.length) return false;
    for (let i = 0; i < 8; i++) {
      const alive = hit.filter((e) => !e.dead);
      if (!alive.length) break;
      const e = alive[i % alive.length];
      b.events.push({ k: 'swing', x: e.x, y: e.y, tx: e.x + (i % 2 ? 1 : -1), ty: e.y, r: 0.7, wide: false });
      b.strike(u, e, b.attackOf(u) * 1.4);
    }
    return true;
  },

  lotuc(b, u) {
    return b.earn(u, 45 + 12 * (u.level - 1));
  },

  lumong(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp).slice(0, 3);
    if (!hit.length) return false;
    for (const e of hit) {
      b.events.push({ k: 'swing', x: e.x, y: e.y, tx: e.x + 1, ty: e.y, r: 0.9, wide: true });
      b.hurtEnemy(e, b.attackOf(u) * 4.2, { pierce: true, crit: true });
    }
    return true;
  },

  tonquyen(b, u) {
    bless(b, u, '#ffc27a');
    for (const o of b.units) protect(b, o, 0.45, 8);
    return true;
  },

  lucton(b, u) {
    if (!b.enemies.length) return false;
    const atk = b.attackOf(u);
    for (const e of [...b.enemies]) {
      b.events.push({ k: 'fire', x: e.x, y: e.y, r: 0.5 });
      b.hurtEnemy(e, atk * 1.3, { magic: true });
      b.burnEnemy(e, atk * 0.7, 5);
    }
    return true;
  },

  tieukieu(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#f7a8c8' });
    for (const o of b.units) {
      b.healUnit(o, o.maxHp * 0.12);
      // Đang có mức nhanh hơn thì giữ nguyên.
      if (o.speedBuffUntil > b.time && o.speedBuff > 0.35) continue;
      o.speedBuff = 0.35;
      o.speedBuffUntil = b.time + 6;
    }
    return true;
  },

  daikieu(b, u) {
    if (!b.enemies.length) return false;
    const best = b.units
      .filter((o) => o.def.skill && o.def.role !== 'support' && o.down <= 0 && o.skillCd > 0 && Math.hypot(o.x - u.x, o.y - u.y) <= 3)
      .sort((a, c) => b.attackOf(c) - b.attackOf(a))[0];
    if (!best) return false;
    b.events.push({ k: 'ring', x: best.x, y: best.y, r: 1.4, color: '#a5f0c0' });
    best.skillCd = 0;
    cheer(b, best, 0.4, 6);
    return true;
  },

  chuthai(b, u) {
    const n = b.near(u.x, u.y, 2).length;
    if (!n || u.hp > u.maxHp * 0.75) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2, color: '#a5f0c0' });
    b.healUnit(u, u.maxHp * Math.min(0.6, n * 0.15));
    u.guard = 0.5;
    u.guardUntil = b.time + 6;
    return true;
  },

  tuthinh(b, u) {
    const hit = b.enemies.filter((e) => !e.dead && !e.def.unblockable);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#9ed4d6' });
    for (const e of hit) {
      if (e.def.boss) b.slowEnemy(e, 0.4, 3);
      else e.charm = Math.max(e.charm, 2.5);
    }
    return true;
  },

  // ---------- Hậu Thế ----------

  thuykinh(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#a8f0ea' });
    for (const e of [...b.enemies]) {
      b.hurtEnemy(e, b.attackOf(u) * 3, { magic: true });
      b.slowEnemy(e, e.def.boss ? 0.35 : 0.6, 5);
    }
    rescue(b, 0.5);
    return true;
  },

  luuthien(b, u) {
    const hit = b.near(u.x, u.y, 3);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#ffe48a' });
    for (const e of hit) b.stunEnemy(e, 3);
    for (const o of b.units) if (Math.hypot(o.x - u.x, o.y - u.y) <= 3) b.healUnit(o, o.maxHp * 0.2);
    return true;
  },

  vanuong(b, u) {
    const hit = b.near(u.x, u.y, 2.6);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.6, color: '#d9c7ff' });
    for (const e of hit) {
      b.strike(u, e, b.attackOf(u) * 2.6);
      b.pushEnemy(e, 1);
    }
    u.invulnUntil = b.time + 3;
    hurry(b, u, 0.5, 6);
    return true;
  },

  nganbinh(b, u) {
    const hit = b.near(u.x, u.y, 2.1);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.1, color: '#7fe0b0' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 2.9);
    protect(b, u, 0.4, 5);
    return true;
  },

  hahauba(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => a.lane.len - a.d - (c.lane.len - c.d)).slice(0, 4);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => {
      b.hurtEnemy(e, b.attackOf(u) * 2.8, { pierce: true });
      b.pushEnemy(e, 1.5);
    });
    return true;
  },

  giacatchiem(b, u) {
    const hit = b.near(u.x, u.y, u.def.range);
    if (!hit.length) return false;
    const dmg = b.attackOf(u) * 1.3;
    for (let i = 0; i < 14; i++) {
      const e = hit[i % hit.length];
      b.shoot('arrow', u, e, i * 0.05, () => b.hurtEnemy(e, dmg, { pierce: true }));
    }
    return true;
  },

  tanhienanh(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => c.hp - a.hp).slice(0, 3);
    if (!hit.length) return false;
    for (const e of hit) {
      b.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], [e.x, e.y - 0.3]], color: '#f7d8ff' });
      b.hurtEnemy(e, b.attackOf(u) * 2, { magic: true });
      b.stunEnemy(e, 2);
      expose(b, e, 0.3, 6);
    }
    return true;
  },

  dodu(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => a.lane.len - a.d - (c.lane.len - c.d)).slice(0, 5);
    if (!hit.length) return false;
    b.events.push({ k: 'bolt', pts: [[u.x, u.y - 0.7], ...hit.map((e) => [e.x, e.y - 0.3] as [number, number])], color: '#cfe8a0' });
    for (const [i, e] of hit.entries()) b.hurtEnemy(e, b.attackOf(u) * (2.5 + i), { magic: true });
    return true;
  },

  malong(b, u) {
    const best = crowd(b, 2.2);
    if (!best) return false;
    const { x, y } = best;
    b.events.push({ k: 'ring', x, y, r: 2.2, color: '#8f9bb0' });
    for (const e of b.near(x, y, 2.2)) {
      b.hurtEnemy(e, b.attackOf(u) * (e.def.armor >= 40 ? 4.4 : 2.2), { magic: true });
      if (!e.dead) b.stunEnemy(e, 2);
    }
    return true;
  },

  thoduchon(b, u) {
    const hit = b.near(u.x, u.y, 3);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3, color: '#efe6d2' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.4);
      if (!e.dead) b.slowEnemy(e, e.def.boss ? 0.22 : 0.45, 4);
    }
    hurry(b, u, 0.4, 6);
    return true;
  },

  tuanquan(b, u) {
    const hit = b.near(u.x, u.y, 2.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.2, color: '#ffb59a' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.5);
      if (!e.dead) b.pushEnemy(e, 1);
    }
    for (const o of b.units) {
      if (o.down > 0) b.revive(o, 0.5);
      protect(b, o, 0.25, 5);
    }
    return true;
  },

  lucco(b, u) {
    const hit = b.near(u.x, u.y, 3.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 3.2, color: '#ffffff' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.3, { magic: true });
      if (!e.dead) b.pushEnemy(e, 1);
    }
    for (const o of b.units) if (Math.hypot(o.x - u.x, o.y - u.y) <= 3.2) cheer(b, o, 0.3, 6);
    return true;
  },

  luuuyen(b, u) {
    const best = crowd(b, 1.8);
    if (!best) return false;
    const { x, y } = best, dmg = b.attackOf(u) * 0.9;
    for (let i = 0; i < 5; i++) b.shoot('arrow', u, best, i * 0.22, () => {
      b.events.push({ k: 'ring', x, y, r: 1.8, color: '#ffc27a' });
      for (const e of b.near(x, y, 1.8)) b.hurtEnemy(e, dmg);
    });
    return true;
  },

  // ---------- Quần Hùng ----------

  congtontoan(b, u) {
    if (!b.near(u.x, u.y, u.def.range).length) return false;
    for (const o of b.units) if (o !== u && Math.hypot(o.x - u.x, o.y - u.y) <= 3) hurry(b, o, 0.3, 5);
    hurry(b, u, 1.5, 5);
    return true;
  },

  dieuthuyen(b, u) {
    const hit = b.near(u.x, u.y, 2.6).filter((e) => !e.def.boss);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.6, color: '#f7a8c8' });
    for (const e of hit) e.charm = 4;
    return true;
  },

  lubu(b, u) {
    const hit = b.near(u.x, u.y, 2.4);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.4, color: '#e07ad0' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 3.3);
      b.stunEnemy(e, 1.2);
    }
    cheer(b, u, 0.4, 6);
    return true;
  },

  hoahung(b, u) {
    const near = b.near(u.x, u.y, 2.2), target = [...near].sort((a, c) => c.hp - a.hp)[0];
    if (!target) return false;
    b.events.push({ k: 'swing', x: target.x, y: target.y, tx: target.x + 1, ty: target.y, r: 1.2, wide: true });
    b.hurtEnemy(target, b.attackOf(u) * 5.2, { crit: true });
    for (const e of near) b.slowEnemy(e, e.def.boss ? 0.2 : 0.4, 4);
    return true;
  },

  dongtrac(b, u) {
    bless(b, u, '#e0a0ff');
    b.earn(u, 25);
    return true;
  },

  tuvinh(b, u) {
    const hit = b.near(u.x, u.y, 3.2);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => {
      b.hurtEnemy(e, b.attackOf(u) * 2.2);
      b.slowEnemy(e, e.def.boss ? 0.18 : 0.35, 3);
    });
    return true;
  },

  lynho(b, u) {
    const best = crowd(b, 1.8);
    if (!best) return false;
    const { x, y } = best, atk = b.attackOf(u);
    b.events.push({ k: 'poison', x, y, r: 1.8 });
    for (const e of b.near(x, y, 1.8)) {
      b.hurtEnemy(e, atk * 2, { magic: true });
      b.poisonEnemy(e, atk, atk * 1.5, 5);
      expose(b, e, 0.25, 5);
    }
    return true;
  },

  caothuan(b, u) {
    const hit = b.near(u.x, u.y, 2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2, color: '#ffffff' });
    for (const e of hit) b.hurtEnemy(e, b.attackOf(u) * 2.6, { pierce: true });
    u.extraBlock = 3;
    u.extraBlockUntil = b.time + 6;
    protect(b, u, 0.5, 6);
    return true;
  },

  trancung(b, u) {
    if (!b.enemies.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 9, color: '#e0a0ff' });
    for (const e of [...b.enemies]) {
      b.hurtEnemy(e, b.attackOf(u) * 1.3, { magic: true });
      expose(b, e, 0.25, 6);
    }
    for (const o of b.units) if (o !== u) o.skillCd = Math.max(0, o.skillCd - 4);
    return true;
  },

  tangba(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => a.lane.len - a.d - (c.lane.len - c.d)).slice(0, 5);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => {
      b.strike(u, e, b.attackOf(u) * 3);
      if (e.dead || e.def.unblockable) return;
      e.blocker = null;
      b.moveEnemy(e, e.def.boss ? -0.5 : -1);
    });
    return true;
  },

  lulinh(b, u) {
    const hit = b.near(u.x, u.y, 3.4);
    if (!hit.length) return false;
    const dmg = b.attackOf(u) * 1.3;
    for (let i = 0; i < 12; i++) {
      const e = hit[i % hit.length];
      b.shoot('arrow', u, e, i * 0.05, () => b.hurtEnemy(e, dmg));
    }
    const father = b.units.find((o) => o.def.id === 'lubu');
    if (father) father.skillCd = Math.max(0, father.skillCd - 5);
    return true;
  },

  vienthieu(b, u) {
    const best = crowd(b, 2.2);
    if (!best) return false;
    b.events.push({ k: 'ring', x: best.x, y: best.y, r: 2.2, color: '#ffe48a' });
    for (const [i, e] of b.near(best.x, best.y, 2.2).entries()) b.shoot('arrow', u, e, 0.1 + i * 0.03, () => {
      b.hurtEnemy(e, b.attackOf(u) * 4.2);
      if (!e.dead) b.stunEnemy(e, 1);
    });
    return true;
  },

  nhanluong(b, u) {
    const hit = b.near(u.x, u.y, 2.4).sort((a, c) => c.hp - a.hp).slice(0, 2);
    if (!hit.length) return false;
    for (const e of hit) {
      b.events.push({ k: 'swing', x: e.x, y: e.y, tx: e.x + 1, ty: e.y, r: 1.2, wide: true });
      b.hurtEnemy(e, b.attackOf(u) * 4.3, { pierce: true });
    }
    return true;
  },

  vansu(b, u) {
    const hit = b.enemies.filter((e) => !e.dead).sort((a, c) => a.lane.len - a.d - (c.lane.len - c.d)).slice(0, 5);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('arrow', u, e, 0.1, () => {
      b.hurtEnemy(e, b.attackOf(u) * 2.6);
      if (!e.dead) b.stunEnemy(e, 1.2);
    });
    return true;
  },

  manhhoach(b, u) {
    const hit = b.near(u.x, u.y, 2.2);
    if (!hit.length) return false;
    b.events.push({ k: 'ring', x: u.x, y: u.y, r: 2.2, color: '#e8bd2f' });
    for (const e of hit) {
      b.hurtEnemy(e, b.attackOf(u) * 2.6);
      if (!e.dead) b.stunEnemy(e, 1.5);
    }
    b.healUnit(u, u.maxHp * 0.3);
    return true;
  },

  chucdung(b, u) {
    const hit = b.near(u.x, u.y, 3.4).sort((a, c) => c.hp - a.hp).slice(0, 3);
    if (!hit.length) return false;
    for (const e of hit) b.shoot('fireArrow', u, e, 0.1, () => {
      b.hurtEnemy(e, b.attackOf(u) * 4.2);
      if (!e.dead) b.stunEnemy(e, 2);
    });
    return true;
  },

  mocloc(b, u) {
    const best = crowd(b, 2.2);
    if (!best) return false;
    const { x, y } = best;
    b.events.push({ k: 'ring', x, y, r: 2.2, color: '#ffc27a' });
    for (const e of b.near(x, y, 2.2)) {
      b.hurtEnemy(e, b.attackOf(u) * 2.7, { magic: true });
      if (e.dead) continue;
      if (e.def.boss) b.slowEnemy(e, 0.4, 3);
      else if (!e.def.unblockable) e.charm = Math.max(e.charm, 2.5);
    }
    return true;
  },
};
