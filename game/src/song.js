// Song đao và cánh: vệt chém của hai tay, vệt mây ở đầu cánh, và những chiêu chỉ robot cầm hai đao mới có (mục `twin` của bộ chiêu). Lớp Fighter ở fight.js kế thừa lớp này.
// Không có con số nào của robot nào ở đây: tầm, sát thương, khung chạm đều ở bộ chiêu, xem kits/ung.js.
import * as THREE from 'three';
import { Flocker } from './pheu.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), R = (a, b) => a + (b - a) * Math.random();
const F = 1 / 30;   // một khung hình của động tác
const MAY = [1.5, 1.8, 2.2];   // màu vệt mây đầu cánh

export class Blader extends Flocker {
  /** Ba dải sáng thêm vào dải của đao phải: đao trái và hai đầu cánh. Xoá vệt thì xoá cả hai tay. */
  ribbons() { this.trailL = this.fx.trail(); this.tips = [this.fx.trail(), this.fx.trail()]; this.tipK = 0; this.hands = 'RL'; const c = this.trail.clear; this.trail.clear = () => { c(); this.trailL.clear(); }; this.hush(); }
  /** Cất mọi vệt, lúc đổi người. */
  hush() { for (const t of [this.trail, this.trailL, ...this.tips]) { t.k = 0; t.mesh.visible = false; } this.tipK = 0; }
  /** Mỗi khung, sau khi robot đã vào tư thế. Đòn có ghi `hand` thì chỉ tay đó để lại vệt. */
  streak(dt) {
    const K = this.kit, r = this.robot, T = K.trail, A = this.trail, B = this.trailL, mine = r.kit === K;
    if (!T || !r.saber.visible) A.mesh.visible = B.mesh.visible = false; else {
      if (A.want) this.hands = K.twin && this.atk === 'strike' && this.C?.hand || 'RL'; const k = A.k, col = this.rage > 0 && mine ? [16, 3.5, 1.6] : T.col, put = (t, s) => { t.k = this.hands.includes(s) ? k : 0; t.mesh.material.uniforms.col.value.set(...col); t.push(r.edge(T.a, V(), s), r.edge(T.b * this.trailK, V(), s)); };
      put(A, 'R'); A.k = k; if (K.twin && mine) put(B, 'L'); else B.mesh.visible = false;
    }
    // bay nhanh hay lướt sát đất: không khí cuộn thành vệt trắng mảnh ở hai đầu cánh, rẽ gắt thì vệt đậm hơn
    const W = mine && K.wings; if (!W) { for (const t of this.tips) t.mesh.visible = false; return; } const v = this.vel.length(), want = this.state === 'dive' ? .9 : this.fly || this.skim || this.dodge?.air ? clamp((v - 70) / 90, 0, .8) + clamp(Math.abs(this.bank) - .2, 0, .4) * (v > 50 ? 1 : 0) : 0, was = this.tipK; this.tipK = damp(this.tipK, want, want > was ? 8 : 5, dt);
    if (this.tipK < .03) { for (const t of this.tips) t.mesh.visible = false; return; } this.tips.forEach((t, i) => { if (was < .03) t.clear(); const a = r.vent('mui', i ? 'R' : 'L'); t.k = this.tipK; t.mesh.material.uniforms.col.value.set(...MAY); t.push(a, a.clone().setY(a.y + W.w)); });
  }
  /** Vết chém loé trên thân con quái: một nét nghiêng `roll` cho mỗi số trong rolls. d: hướng chém tới. */
  gash(p, d, rolls, L = 11, col = [14, 11, 5]) {
    const right = V().crossVectors(d, UP).normalize(); for (const a of rolls) { const s = right.clone().applyAxisAngle(d, a); for (let i = -7; i <= 7; i++) { const u = i / 7, w = 1 - Math.abs(u); this.fx.add(3, p.clone().addScaledVector(s, u * L).addScaledVector(d, -2), V(), .1 + .07 * w, .6 + 2.2 * w, .3, col); } this.fx.sparks(p.clone().addScaledVector(s, L * .6), 5, 40, [44, 34, 14]); }
    this.fx.add(4, p, V(), .2, 3, 14, col.map(x => x * .5));
  }
  /** Bổ nhào xong, hai đao phanh ra bốn phía: bốn lưỡi khí chạy thành chữ X. */
  scatter(X) { for (const a of [.785, -.785, 2.356, -2.356]) this.launch(this.fwd().applyAxisAngle(UP, a), { r: 2, push: 50, ...X }, new Set(), { w: X.w ?? 15, e: X.e ?? 260, life: X.life ?? .7 }); }
  /** Đang xoay hai đao: cứ `W.fling` giây lại hất một lưỡi khí về phía con gần nhất, không có con nào thì hất theo chiều đang quay. */
  flingStep(W, dt) { if ((this.flingT = (this.flingT ?? 0) - dt) > 0) return; this.flingT = W.fling; const c = this.chest(), m = this.target(W.seek), a = this.whirlT * 9, d = m ? m.p.clone().setY(m.p.y + 1).sub(c).normalize() : V(Math.sin(a), 0, Math.cos(a)); if (!this.ground) d.setY(Math.max(d.y, -.5)).normalize(); this.flingN = (this.flingN ?? 0) + 1; this.launch(d, { roll: this.flingN % 2 ? .35 : -.35, dmg: W.dart, daze: W.daze, push: 20, r: 1.5 }, new Set(), { w: 9, e: 70, life: .5 }); this.sound.play('slash', .5); }
  /** Tuyệt kỹ song đao: lướt qua lướt lại giữa đàn quái, mỗi lượt một nhát (U.cuts là khung chạm từng nhát), rồi vọt người lên chém một chữ X chạy dọc con phố (U.hit). Nhát nào cũng ưu tiên con ít bị chém nhất. */
  storm(U) {
    const clip = this.pose('Storm'), home = this.pos.clone(), tally = new Map(), step = 5 / U.rate * F; if (clip !== 'Storm') this.hover();
    const pick = () => this.mobs.alive.filter(m => m.hp > 0 && m.p.distanceTo(home) - m.K.r * m.s < U.reach && !(m.K.boss && !(m.mad > 0) && m !== this.focusOn)).sort((a, b) => (tally.get(a) ?? 0) - (tally.get(b) ?? 0) || a.p.distanceToSquared(this.pos) - b.p.distanceToSquared(this.pos))[0];
    let foe = null, d = this.fwd(); const go = i => { // lao tới: xuyên qua con quái sang phía bên kia; con to thì chỉ tới sát da nó
      foe = pick(); if (!foe) { d = this.fwd(); return; } tally.set(foe, (tally.get(foe) ?? 0) + 1); const to = foe.p.clone().sub(this.pos).setY(0), h = this.ground ? 0 : this.perch(foe, 0).y, L = to.length(), big = foe.K.r * foe.s; if (L > .5) d = to.divideScalar(L); else d = this.fwd().setY(0).normalize(); this.face(d); /* quãng lướt tính theo mặt đất, độ cao tính riêng: gộp chung thì lướt quá đà là đâm xuống đất */ const go = d.clone().multiplyScalar(Math.min(420 * step, big > 12 ? Math.max(0, L - big - 6) : L + big + 9)).setY(h), run = go.length(); if (run > .5) d = go.divideScalar(run); this.lunge = { d: d.clone(), t: step, v: run / step }; this.sound.play('jet', .35); if (this.sky) { this.sky.d = d.clone(); this.kick(); } else this.fx.dust(this.pos.clone(), 5, 4, { up: 1.2, life: 1.6, a: .5 }); };
    const cut = i => { const right = i % 2 === 0, roll = right ? -.7 : .7, c = this.chest(), set = new Set(), C = { roll, dmg: U.dmg, daze: U.daze, push: U.push, r: 3 }, mk = this.mobs.hit(c, U.r, U.dmg, this.blow(C, null, set)) + this.sure(C, foe, d, set); this.launch(foe ? d.clone().negate().setY(0).normalize() : d.clone().setY(0).normalize(), C, set, { w: 15, e: 130, life: .4 }); if (foe) this.gash(foe.p.clone().setY(foe.p.y + 1), d, [roll]); this.sound.play('slash', 1); if (mk) { this.hit = .03; this.sound.play(this.kit.thud, .6); } this.shake(.3); this.props.blast(this.pos.clone().setY(this.pos.y + 2), 14, 22); };
    const marks = [[8 * F, () => { this.sound.play('dao', .9); this.fx.ring(this.pos, 34, .5, [9, 8, 4]); this.trail.clear(); this.trail.want = 1; }]]; U.cuts.forEach((f, i) => marks.push([(f - 5) * F, () => go(i)], [f * F, () => cut(i)]));
    marks.push([(U.hit - 14) * F, () => { foe = this.target(U.reach) ?? pick(); if (foe) { const t = foe.p.clone().sub(this.pos); if (this.ground) t.y = 0; if (t.lengthSq() > 1) d = t.normalize(); this.face(d); } else d = this.ground ? this.fwd() : this.look(); this.trailK = 1.7; this.sound.play('charge', .8); this.fx.flash(this.chest(), [1, .85, .45], 2600, .3); }],
      [U.hit * F, () => { const set = new Set(), p = this.pos.clone().addScaledVector(d, 16), C = { ...U, dmg: U.last, daze: U.lastDaze, push: 110, heavy: true }; d = d.clone().setY(Math.max(d.y, -.28)).normalize(); for (const roll of [-.8, .8]) this.launch(d, { ...C, roll }, set, { w: U.w, e: 2600, life: 1.5, rift: this.ground && roll > 0 }); this.mobs.hit(p.clone().setY(p.y + 6), 26, U.last, this.blow(C, d, set)); this.gash(this.chest().addScaledVector(d, 14), d, [-.8, .8], 24, [22, 17, 7]); if (this.ground) this.quake(p, { quake: 40, dmg: U.last * .4, daze: 18 }, set); this.post.final.flash.value = .24; this.hit = U.stop; this.shake(1.1); this.sound.play('boom', 1); this.sound.play('chat', 1); this.sound.play('crack', .8); }],
      [(U.hit + 7) * F, () => { this.trail.want = 0; }], [U.next * F, () => { this.trailK = 1; this.state = null; if (this.robot.act) this.robot.act.twist = true; this.next(); }]);
    this.robot.play(clip, { rate: U.rate, full: true, marks, end: () => { this.trailK = 1; this.trail.want = 0; if (this.state === 'roar') this.state = null; } });
  }
}
