// Phễu bay: những nòng súng rời khỏi lưng robot, tự bay quanh con quái mà bắn, xong thì bay về (chiêu `move: 'swarm'`). Lớp Blader ở song.js kế thừa lớp này.
// Phễu là một phần của mô hình: mỗi chiếc nằm trên một xương. Động tác hất chúng ra, tới khung `out` thì game giữ lấy xương và tự đặt chỗ trong không gian của phố (robot.seize), nên robot đi đâu, đánh gì phễu vẫn bay riêng.
// Không có con số nào của robot nào ở đây, xem `slam.air` trong kits/cong.js.
import * as THREE from 'three';
import { Gunner } from './guns.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp, R = (a, b) => a + (b - a) * Math.random();
const P0 = V(), P1 = V(), DIR = V(), Q0 = Q(), Q1 = Q(), K = 9, FAST = 300, TURN = 13;   // K: phễu lao tới chỗ mới nhanh cỡ nào; FAST: nhanh nhất, m/giây; TURN: xoay nòng nhanh cỡ nào

export class Flocker extends Gunner {
  /** R trên không: ưỡn người hất sáu phễu ra, rồi được đi lại và đánh tiếp trong lúc phễu tự bắn. Bị ngắt trước khung `out` thì không mất lượt. */
  swarm(D) {
    if (!D.link) { if (this.qte || this.cd.r > 0 || this.atk === 'skill') return; if (this.busy()) return this.wait('slam'); } this.halt(); this.dodge = this.brk = null; this.atk = 'skill'; this.C = D; this.safe = Math.max(this.safe, D.safe ?? 0); this.sound.play('khoa', .9);
    this.stance(D, D.clip, [D.out], (C, b) => { if (!D.link) this.cd.r = D.cd; this.gain({ vang: D.start }); this.release(C, b.m?.hp > 0 ? b.m : null); });
  }
  /** Phễu rời khỏi người ngay tại chỗ động tác vừa hất chúng tới. */
  release(D, m) {
    const rb = this.robot, c = this.chest(), L = D.guns.map(g => { const [b, k] = rb.guns[g], p = b.getWorldPosition(V()), v = p.clone().sub(c).normalize().multiplyScalar(70).add(this.vel); return { g, b, kids: b.children.filter(o => o.isBone).map(o => [o, o.quaternion.clone()]), f: k.clone().normalize(), p, v, q: b.getWorldQuaternion(Q()), off: V(), p0: V(), q0: Q() }; });
    this.brood = { D, rb, L, m, t: 0, n: 0, shotT: .34, seek: 0, to: V(), back: null, done: false, k: this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1 }; L.forEach((w, i) => this.perchAt(w, i)); this.fx.ring(c, 30, .4, D.col.map(x => x * .5)); this.sound.play('ex', .8); this.sound.play('jet', .7); this.shake(.2);
  }
  /** Chọn chỗ đậu kế tiếp cho phễu w: vòng quanh con quái, chiếc cao chiếc thấp. Không có quái thì dàn hàng trước mặt robot. */
  perchAt(w, i) { const B = this.brood, m = B.m, n = B.L.length; if (!m) { const a = (i / (n - 1) - .5) * 2.4; w.off.set(Math.sin(a) * 15, 3 + 9 * Math.cos(a) + R(-2, 2), 0); return; } const r = m.K.r * m.s + B.D.ring * R(.85, 1.25), a = i / n * 6.283 + B.n * .7 + R(-.35, .35); w.off.set(Math.sin(a) * r, (B.n + i) % 2 ? R(3, 9) : R(.45, .8) * r + 6, Math.cos(a) * r); }
  /** Gọi phễu về lưng trong T giây. */
  homing(T) { const B = this.brood; if (!B || B.back !== null) return; B.back = 0; B.T = T; for (const w of B.L) { w.p0.copy(w.p); w.q0.copy(w.q); } this.sound.play('jet', .4); }
  /** Bỏ phễu ngay: robot vừa gục hoặc vừa đổi người. */
  disband() { const B = this.brood; if (!B) return; this.brood = null; for (const w of B.L) this.fx.add(3, w.p, V(), .14, 5, 1, B.D.col.map(x => x * .5)); }
  /** Mỗi khung, sau khi robot đã vào tư thế. */
  broodStep(dt) {
    const B = this.brood; if (!B) return; if (B.rb !== this.robot || this.down > 0) return this.disband(); const { D, L, rb } = B, X = this.fx, A = this.kit.ammo[D.ammo];
    B.t += dt; if (!(B.m?.hp > 0) && (B.seek -= dt) < 0) { B.seek = .15; const was = B.m; B.m = this.quarry(D.reach, A.thru); if (B.m) this.mark(B.m); else B.to.copy(this.aim(D.reach).p); if (B.m !== was) L.forEach((w, i) => this.perchAt(w, i)); }
    const m = B.m?.hp > 0 ? B.m : null, to = m ? this.heart(m) : B.to, c = m ? to : this.chest().addScaledVector(this.look().setY(0).normalize(), 20), sx = Math.cos(this.cy), sz = -Math.sin(this.cy);
    if (B.back === null && (B.t > D.time + D.last.wait + .18 || D.recall.some(n => this.posed(n)))) this.homing(B.t > D.time + D.last.wait ? .55 : .2);   // chiêu khác cần tới phễu thì gọi về gấp
    const ban = [];   // phễu nào bắn ở khung này: đợi đặt phễu vào chỗ xong mới nổ, không thì tia ra từ lưng robot
    if (B.back === null && !B.done) {
      B.shotT -= dt; while (B.shotT < 0 && B.t < D.time) { B.shotT += D.every; const i = D.order[B.n++ % L.length], w = L[i]; ban.push([w, D]); this.perchAt(w, i); }
      if (B.t > D.time && !B.ring) { B.ring = true; const r = (m ? m.K.r * m.s : 6) + D.ring * 1.05; if (m) L.forEach((w, i) => { const a = i / L.length * 6.283; w.off.set(Math.sin(a) * r, 7 + r * .25, Math.cos(a) * r); }); this.sound.play('nap', .8); }   // dàn thành vòng đều rồi cùng bắn một lượt
      if (B.t > D.time + D.last.wait) { B.done = true; const C = { ...D, ...D.last, dmg: D.last.dmg * B.k }; for (const w of L) ban.push([w, C]); if (m) { X.ring(V(to.x, this.city.floor(to.x, to.y, to.z) + 1, to.z), 26, .4, D.col); X.add(3, to, V(), .14, 10, 20, D.col.map(x => x * .6)); } this.shake(D.last.shake); this.sound.play('phat', .6); }
    }
    const u = B.back === null ? 0 : clamp((B.back += dt) / B.T, 0, 1), e = u * u * (3 - 2 * u);
    for (const w of L) {
      if (B.back === null) {
        P0.copy(w.off); if (!m) P0.set(w.off.x * sx, w.off.y, w.off.x * sz); P0.add(c); P0.y = Math.max(P0.y, this.city.floor(P0.x, P0.y + 30, P0.z) + 5); P0.sub(w.p).multiplyScalar(K * K).addScaledVector(w.v, -1.7 * K); w.v.addScaledVector(P0, Math.min(dt, .04)).clampLength(0, FAST); w.p.addScaledVector(w.v, dt);
        DIR.copy(w.f).applyQuaternion(w.q); P1.copy(to).sub(w.p).normalize(); Q0.setFromUnitVectors(DIR, P1).multiply(w.q); w.q.slerp(Q0, 1 - Math.exp(-TURN * dt)).normalize();
      } else { w.b.getWorldPosition(P0); w.b.getWorldQuaternion(Q1); w.p.lerpVectors(w.p0, P0, e); w.p.y += 7 * Math.sin(Math.PI * e); w.q.slerpQuaternions(w.q0, Q1, e); }
      rb.seize(w.b, w.p, w.q, 1 + (D.grow - 1) * Math.min(1, B.t * 4) * (1 - e)); for (const [o, open] of w.kids) rb.seize(o, null, Q0.copy(open).slerp(o.quaternion, clamp(e * 2 - 1, 0, 1))); w.b.updateWorldMatrix(false, true);
      DIR.copy(w.f).applyQuaternion(w.q); const v = B.back === null ? w.v.length() : 120; P1.copy(w.p).addScaledVector(DIR, -1.6); X.add(3, P1, V(), .05, 2 + v * .012, 1.2, D.col.map(x => x * .36)); if (v > 40 && B.back === null) X.bolts.put(V().copy(w.p).addScaledVector(w.v, -.1), V().copy(w.p), .5, D.col, .45);   // đuôi lửa, và vệt sáng lúc lao đi
    }
    for (const [w, C] of ban) this.volt(w, C, A, m, to); if (u >= 1) { this.brood = null; this.sound.play('khoa', .5); }
  }
  /** Một phễu bắn một phát rồi giật lùi. */
  volt(w, C, A, m, to) { this.fire(C, A, w.g.slice(0, -1), w.g.at(-1), m, to); w.v.addScaledVector(DIR.copy(w.f).applyQuaternion(w.q), -45); }
}
