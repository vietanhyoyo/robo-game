// Bắn xa: đòn `type: 'shot'` của chuỗi đánh; giữ chuột trái (mục laze) là tia laze, hoặc xả đạn nếu mục đó có `ammo`; chiêu gatling (giữ E), grenade (E), bazooka và snipe (R), salvo và kata (Q); và mọi viên đạn đang bay. Lớp Fighter ở fight.js kế thừa lớp này.
// Không có con số nào ở đây: đầu nòng (guns), loại đạn (ammo) và từng đòn đều nằm trong bộ chiêu, xem kits/unicorn.js và kits/mieu.js. Robot nào khai đủ hai mục đó là dùng được.
import * as THREE from 'three';
import { HALF } from './material.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, R = (a, b) => a + (b - a) * Math.random(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const F = 1 / 30;   // một khung hình của động tác
const EMBER = [5, 1.3, .18];   // màu vết nứt rực lửa

export class Gunner {
  // ---------------------------------------------------------------- ngắm
  /** Chỗ nhắm trên thân con quái. */
  heart(m) { return m.p.clone().setY(m.p.y + (m.K.boss ? 0 : 1)); }
  /** Soi đường đạn từ p theo hướng d, dài L mét, xuyên được `thru` mét nhà. holes: những chỗ đạn chui vào nhà; stop: chỗ phải dừng vì gặp nhà dày hoặc mặt đất, null là đường thông. Bốn mét đầu không tính, để đứng sát tường nòng thò qua nhà vẫn bắn được. */
  path(p, d, L, thru = 0) { const holes = []; let thick = 0, was = false; for (let t = 0; t < L; t += 2) { const x = p.x + d.x * t, y = p.y + d.y * t, z = p.z + d.z * t; if (y < this.city.base(x, z) + .1) return { holes, stop: t, soil: true }; const c = !!(Math.abs(x) < HALF && Math.abs(z) < HALF && this.city.cellAt(x, y, z)); if (c && !was) holes.push(t); if (c && t >= 4 && (thick += 2) > thru) return { holes, stop: t, soil: false }; was = c; } return { holes, stop: null, soil: false }; }
  /** Chọn con để bắn: con đang khoá, rồi con đang đánh dở, rồi con gần hướng nhìn và gần mình; con núp sau nhà dày thì xếp cuối. Bắn xa dễ vô tình chọc giận boss, nên chưa đánh nhau với nó thì chỉ nhắm khi người chơi đặt thẳng tâm ngắm lên nó. */
  quarry(range, thru = 0) {
    const gap = m => m.p.distanceTo(this.pos) - m.K.r * m.s, L = this.focusOn; if (L && gap(L) < range) return L; const l = this.level(), c = this.chest(); let b = null, bs = -1e9;
    for (const m of this.mobs.alive) { if (gap(m) > range) continue; const calm = m.K.boss && !(m.mad > 0); if (calm && this.aim(range).mob !== m) continue; const d = this.heart(m).sub(c), D = d.length() || 1, cos = d.divideScalar(D).dot(l), hid = this.path(c, d, D - m.K.r * m.s, thru).stop !== null, s = cos * 1.5 + (cos > .4 ? 1 : 0) - D / range + (m === this.soft && !(this.mouseT > 0) ? .8 : 0) - (hid ? 2.5 : 0) - (calm ? 1.2 : 0); if (s > bs) { bs = s; b = m; } }
    return b;
  }
  /** Bắt đầu ngắm. C: số liệu của đòn (reach, gun, ammo); m: con đã chọn sẵn; free: rê chuột thì bắn theo tâm, không rê thì tự bám con gần hướng nhìn. */
  train(C, m = null, free = false) { const A = this.kit.ammo[C.ammo ?? C.gun], b = this.bead = { C, m: m?.hp > 0 ? m : this.quarry(C.reach, A.thru), to: V(), free, t: .2, slope: 0 }; this.mark(b.m); this.foe = b.m; this.sight(b); const d = b.to.clone().sub(this.pos); if (Math.hypot(d.x, d.z) > 2) this.face(d); return b; }
  /** Cập nhật điểm ngắm: con đang nhắm, không có thì chỗ tâm ngắm chỉ vào. */
  sight(b) {
    if (b.m?.hp > 0) b.to.copy(this.heart(b.m)); else { const a = this.aim(320); b.to.copy(a.p); b.hot = a.mob; if (b.C.low && !this.ground && !a.hit) { const f = this.look().setY(0).normalize(); b.to.copy(this.pos).addScaledVector(f, 80); b.to.y = this.city.base(b.to.x, b.to.z); } /* bay mà tâm ngắm chỉ lên trời: bazooka vẫn chúc xuống phố trước mặt */ }
    b.slope = b.C.flat ? 0 : /* flat: hai nắm đấm phải chạm đúng mặt đất, người không cúi ngửa theo mục tiêu */ clamp(Math.atan2(this.pos.y + this.kit.body.chest - b.to.y, Math.max(9, Math.hypot(b.to.x - this.pos.x, b.to.z - this.pos.z))), -.6, this.ground ? .55 : .95);
  }
  /** Mỗi khung trong lúc bắn: bám mục tiêu, xoay người, tính độ cúi ngửa (player.js dùng `bead.slope`: dưới đất gập ở eo, trên không nghiêng cả người). */
  gunStep(dt) {
    const b = this.bead, rb = this.robot; rb.legsT = 0; if (!b) return; if (!this.atk && !this.state) { this.bead = this.linkM = null; return; }
    if (b.free && this.mouseT > 0 && !this.focusOn) b.m = null; else if (!(b.m?.hp > 0) || b.free && (b.t -= dt) < 0) { b.t = .2; b.m = this.quarry(b.C.reach, this.kit.ammo[b.C.ammo ?? b.C.gun].thru); this.mark(b.m); this.foe = b.m; } this.sight(b);
    const dx = b.to.x - this.pos.x, dz = b.to.z - this.pos.z; if (Math.hypot(dx, dz) > 2) this.yaw += wrap(Math.atan2(dx, dz) + (b.lean ?? 0) - this.yaw) * (1 - Math.exp(-(b.free ? 12 : 18) * dt));
    const C = b.C, f = (rb.act?.t ?? 0) / F; if (C.gather && (this.atk || this.state === 'roar') && f >= C.gather && f < C.hit || C.hail && f >= C.close && f < C.hit) this.gatherAt(C.duo ? this.between(C.gun) : this.robot.muzzle(C.gun, C.side ?? 'R'), this.kit.ammo[C.ammo ?? C.gun], (f - (C.gather ?? C.close)) / (C.hit - (C.gather ?? C.close)), C.duo);
    if (this.state === 'gatling') this.gatlingStep(dt, b); else if (this.state === 'laser') this.H.ammo ? this.sprayStep(dt, b) : this.laserStep(dt, b);
  }
  /** Năng lượng tụ vào đầu nòng trước phát mạnh. u: 0 tới 1. */
  gatherAt(p, A, u, k = 1) { const c = A.col; this.fx.add(3, p, this.vel, .05, (1.5 + 2.6 * u) * k, (1 + 2 * u) * k, c.map(x => x * (.25 + .5 * u))); if (Math.random() < .7) { const o = V().randomDirection().multiplyScalar(R(5, 9)); this.fx.add(2, p.clone().add(o), o.multiplyScalar(-5).add(this.vel), .19, .16, .05, c, { drag: .1, a: 0 }); } }

  /** Điểm giữa hai đầu nòng trái phải. */
  between(gun) { return this.robot.muzzle(gun, 'R').lerp(this.robot.muzzle(gun, 'L'), .5); }

  // ---------------------------------------------------------------- đòn bắn của chuỗi chuột trái
  /** Ra một đòn bắn: đứng tại chỗ xoay về mục tiêu, không lao tới. Trên không thì động cơ giữ nguyên độ cao. */
  shoot(C, foe) {
    this.brk = this.lunge = null; if (C.safe) this.safe = Math.max(this.safe, C.safe); this.train(C, foe); this.shotN = 0; if (this.ground) { const v = Math.hypot(this.vel.x, this.vel.z); if (v > 70) { this.vel.multiplyScalar(.5); this.fx.dust(this.sole(1), 5, 4, { up: 1, life: 1.8, a: .55 }); } /* đang lướt thì ghì gót lại mà bắn */ } else this.hover(this.fwd()); this.swing(C, this.bead.m, null);
  }
  /** Mốc của từng viên trong đòn C. Đòn bị bỏ dở (né, đổi người) thì những viên chưa nổ thôi luôn. */
  rounds(C, m, done) { const tag = this.bead, out = []; for (let i = done ? this.shotN : 0; i < (C.n ?? 1); i++) out.push([(C.hit + i * (C.every ?? 0)) * F, () => { if (this.bead !== tag || this.atk !== 'strike') return; this.shotN = i + 1; this.done = true; if (this.robot.act) this.robot.act.rate = C.rate; this.impact(C, tag.m, null, i); }]); return out; }
  /** Một viên của đòn bắn nổ ra. */
  round(C, i) {
    const b = this.bead, A = this.kit.ammo[C.ammo ?? C.gun]; this.sight(b); const to = b.to.clone(); if (!(b.m?.hp > 0) && C.fan) to.sub(this.chest()).applyAxisAngle(V(0, 1, 0), C.fan * (i / Math.max(1, C.n - 1) - .5)).add(this.chest());   // không có quái thì quạt ngang
    this.fire(C, A, C.gun, C.sides?.[i % C.sides.length] ?? C.side ?? 'R', b.m?.hp > 0 ? b.m : b.hot, to); this.recoil(C); if (C.shake) this.shake(C.shake);
  }
  /** Súng giật: đẩy người lùi theo phương ngang, giữ nguyên độ cao. back: m/giây, chân hay động cơ hãm lại ngay. */
  recoil(C) { if (!C.back) return; this.shove(C.back); if (this.ground) for (const s of [-1, 1]) this.fx.dust(this.sole(s), 4, 3, { up: 1.2, life: 1.8, a: .55 }); else if (this.sky) this.sky.d = this.fwd(); }
  /** Đẩy người ngược hướng bắn v m/giây. Biết bay thì động cơ giữ độ cao, chỉ bị lùi. Không biết bay mà đang rơi thì bị đẩy đúng ngược chiều nòng: bắn chúc xuống là rơi chậm lại, nhưng không khi nào được đẩy lên cao. */
  shove(v) { if (this.flies || this.ground || !this.bead) { this.vel.addScaledVector(this.fwd(), -v); return; } const y = this.vel.y; this.vel.addScaledVector(this.bead.to.clone().sub(this.chest()).normalize(), -v); if (this.vel.y > y) this.vel.y = Math.max(y, Math.min(this.vel.y, -6)); }
  /** Bắn một viên: chớp đầu nòng, tiếng, vỏ đạn, rồi thả viên đạn. */
  fire(C, A, gun, side, m, to) { const p = this.robot.muzzle(gun, side), d = (m ? this.heart(m) : to.clone()).sub(p); if (d.lengthSq() < .01) d.copy(this.fwd()); this.blaze(A, gun, side, p, d.normalize(), C.big ?? 1); this.bolt(C, A, p, m, to); }
  /** Hai nòng hai tay cùng nổ, lửa gộp thành một quả bay ra từ giữa. */
  fuse(C, A, gun, m, to) { const p = this.between(gun), d = (m ? this.heart(m) : to.clone()).sub(p); if (d.lengthSq() < .01) d.copy(this.fwd()); d.normalize(); for (const s of 'RL') this.blaze(A, gun, s, this.robot.muzzle(gun, s), d, C.big ?? 1); this.bolt(C, A, p, m, to); }
  /** Chớp đầu nòng. Lưỡi lửa bám theo nòng mỗi khung, vì súng giật là nòng hất đi vài mét ngay. */
  blaze(A, gun, side, p, d, k = 1) {
    const X = this.fx, c = A.col, f = A.flash * k, v = this.vel; X.add(3, V().copy(p).addScaledVector(d, f * .15), v, .045, f * .3, f * .4, c.map(x => x * .8)); this.bolts.push({ A, gun, side, d, f, L: f * R(.9, 1.2), out: 0 }); for (let i = 0; i < A.rays; i++) X.add(2, p, d.clone().multiplyScalar(R(30, 75) * k).add(V(R(-16, 16), R(-16, 16), R(-16, 16))).add(v), R(.05, .11), .2 * k, .06, c.map(x => x * 1.2), { a: 0, drag: 2 });
    if (A.light) X.flash(p, A.tint, A.light * k, .12); if (A.puff) for (let i = 0; i < A.puff; i++) X.add(0, p, d.clone().multiplyScalar(R(6, 26)).add(V(R(-5, 5), R(-3, 5), R(-5, 5))), R(.5, 1.1), 1.2, 5, [.58, .57, .56], { drag: 2.6, a: .45 }); if (A.shell) this.eject(p, d); this.sound.play(k > 1.5 ? A.loud ?? A.sound : A.sound, k > 1 ? 1.15 : 1);
  }
  /** Vỏ đạn văng sang bên, rơi xuống đất nảy một cái rồi mất. */
  eject(p, d) { if (this.brass.length > 44) return; const r = V(d.z, 0, -d.x).normalize(), s = Math.sign(r.dot(V().copy(p).sub(this.pos))) || 1; this.brass.push({ p: p.clone().addScaledVector(d, -5), v: r.multiplyScalar(s * R(9, 17)).add(V(R(-2, 2), R(9, 16), R(-2, 2))).add(this.vel), d: V().randomDirection(), x: V().randomDirection(), w: R(9, 20), t: 0, y: this.city.floor(p.x, this.pos.y + 2, p.z) + .2 }); }

  // ---------------------------------------------------------------- viên đạn đang bay
  /** Thả một viên. m: con phải trúng, chỉ trượt khi có nhà dày chắn giữa đường; không có m thì bay về `to` cho tới khi gặp gì đó. */
  bolt(C, A, p, m, to) {
    const d = (m ? this.heart(m) : to.clone()).sub(p), D = Math.max(d.length(), .1), far = m && !A.pierce || A.arc ? D : A.far; d.divideScalar(D); let w = this.path(p, d, far, A.thru); if (m && w.stop !== null && (!w.soil || w.stop < D - m.K.r * m.s - 3) && w.stop < D - m.K.r * m.s) m = null;
    this.bolts.push({ C, A, kit: this.kit, p: p.clone(), o: p.clone(), d, m, t: 0, run: 0, end: w.stop ?? far, wall: w.stop !== null, soil: w.soil, holes: w.holes, set: new Set(), s: 0, L: D });
  }
  /** Mọi viên đang bay, vỏ đạn, tia kết của tuyệt kỹ. */
  flyGuns(dt) {
    const X = this.fx, T = X.bolts, S = X.shells, B = this.bolts;
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i], A = b.A, C = b.C; if (b.f) { const u = (b.out += dt) / .07; if (u >= 1 || !this.robot.guns[b.gun + b.side]) B.splice(i, 1); else { const q = this.robot.muzzle(b.gun, b.side); T.put(V().copy(q).addScaledVector(b.d, b.L), q.addScaledVector(b.d, -b.f * .08), b.f * .2 * (1 - .4 * u), A.col, 1.2 * (1 - u)); } continue; } b.t += dt;
      if (b.out === undefined) {
        let L = A.v * (A.boom && !A.arc && !A.trace ? Math.min(1, .35 + b.t * 3) : 1) * dt, on = null, end = false; if (b.m && b.m.hp <= 0) { b.m = null; b.end = Math.max(b.end, b.run + 30); } if (b.m) { const e = this.heart(b.m).sub(b.p), D = e.length(); if (D > .5) b.d.copy(e).divideScalar(D); if (D <= L + 1) { on = b.m; L = D; } } else if (b.run + L >= b.end) { L = Math.max(0, b.end - b.run); end = true; }
        const q = b.p.clone().addScaledVector(b.d, L), n0 = b.set.size; if (A.pierce) this.mobs.line(b.p, q, A.r, C.dmg, this.blow(C, b.d, b.set)); b.p.copy(q); b.run += L; while (b.holes.length && b.holes[0] <= b.run) { const t = b.holes.shift(), h = b.p.clone().addScaledVector(b.d, t - b.run + 2); this.bore(h, b, C.hole ?? A.hole); }
        if (on && !b.set.has(on) && !A.boom) { b.set.add(on); this.mobs.damage(on, C.dmg, b.d, C.push, C); } if (b.set.size > n0 && !b.paid) { b.paid = true; this.score(b, on ?? [...b.set].at(-1)); } if (on) { b.m = null; if (!A.pierce) end = true; else b.end = Math.max(b.end, b.run); }
        if (end) { b.out = 0; if (A.boom) this.boomAt(b, on); else if (b.wall && !on) { if (b.soil) { X.dust(b.p.clone().setY(this.city.base(b.p.x, b.p.z) + .6), 2.6, 2, { up: 2, life: 1.4, a: .6 }); X.sparks(b.p, 4, 22, A.col); } else this.bore(b.p.clone().addScaledVector(b.d, 2), b, C.hole ?? A.hole); } }
      } else b.out += dt;
      const u = b.out === undefined ? 0 : b.out / A.stay; if (u >= 1) { B.splice(i, 1); continue; } const tail = Math.min(b.run, A.len * (C.big ?? 1)) * (1 - u); if (A.boom && !A.trace) { if (b.out === undefined) this.plume(b, S, dt); } else if (tail > .5) T.put(b.run < A.len ? V().lerpVectors(b.p, b.o, 1 - u) : b.p.clone().addScaledVector(b.d, -tail), b.p, A.w * (C.big ?? 1) * (1 - .5 * u), A.col, 1 - u);
    }
    for (const m of this.missiles) if (m.C.gun) S.put(m.p, V().copy(m.v).normalize(), .8, 2.6, [.75, .74, .7]);
    for (let i = this.brass.length - 1; i >= 0; i--) { const c = this.brass[i]; c.t += dt; c.v.y -= 60 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < c.y) { c.p.y = c.y; c.v.set(c.v.x * .4, Math.abs(c.v.y) * .3, c.v.z * .4); c.w *= .5; } c.d.applyAxisAngle(c.x, c.w * dt); if (c.t > 1.1) { this.brass.splice(i, 1); continue; } S.put(c.p, c.d, .34, .95, [.95, .62, .2]); }
    for (let i = this.cracks.length - 1; i >= 0; i--) { const c = this.cracks[i], u = (c.t += dt) / c.life; if (u >= 1) { this.cracks.splice(i, 1); continue; } const w = c.w * (1 - u * u); T.put(c.a, c.b, w, EMBER, 1 - u); if (!c.tip) T.put(c.b, c.a, w, EMBER, 1 - u); }   // vẽ hai chiều vì mỗi vệt mờ dần về đuôi; nhánh thì để mờ dần ra đầu nhọn
    T.flush(); S.flush(); this.lanceStep(dt); this.aura(dt);
  }
  /** Trúng quái: thưởng năng lượng, khựng hình. Bắn trúng từ xa hơn kit.far.from mét thì năng lượng nhân far.energy. */
  score(b, m) { const C = b.C, f = b.kit.far, k = f && m.p.distanceTo(this.pos) - m.K.r * m.s > f.from ? f.energy : 1; this.gain({ energy: (C.energy ?? 0) * k, vang: C.vang }); if (C.stop) this.hit = Math.max(this.hit, C.stop); this.fx.add(3, b.p, V(), .09, 2.6 * (C.big ?? 1), 4 * (C.big ?? 1), b.A.col.map(x => x * .5)); if (b.A.hitSound) this.sound.play(b.A.hitSound, .8); }
  /** Đạn khoét một lỗ nhỏ trên nhà. */
  bore(p, b, r) { if (!r) return; const k = this.dest.blast(p, r, { dir: b.d, force: 20, debris: 3, burn: .4, dust: .35, props: false }); this.fx.sparks(p, b.A.boom ? 0 : 4, 30, b.A.col); if (k) { this.charge(k * (b.pay ?? .14)); this.sound.play('crash', .35 * Math.min(1.6, r / 3)); } }
  /** Quả đạn bazooka: thân đạn, lửa đuôi, vệt khói. */
  plume(b, S, dt) { if (b.A.arc) return this.lob(b, S, dt); if (b.A.ball) return this.comet(b, dt); const X = this.fx, c = b.A.col; S.put(b.p, b.d, 1.5, 4.6, [.42, .44, .4]); const q = b.p.clone().addScaledVector(b.d, -2.8); X.add(3, q, V(), .05, 4, 3, c.map(x => x * .7)); b.s += dt; while (b.s > .012) { b.s -= .012; const o = q.clone().addScaledVector(b.d, -R(0, b.A.v * .012)); X.add(0, o, b.d.clone().multiplyScalar(-8).add(V(R(-2, 2), R(-1, 2), R(-2, 2))), R(.8, 1.5), 1, 4, [.66, .64, .61], { drag: 2, g: .8, a: .55 }); if (Math.random() < .5) X.add(1, o, V(), .22, .9, 1.6, [.1, .09, .08], { drag: 1 }); } }
  /** Quả cầu lửa (ammo có `ball`: bán kính, mét): lõi sáng, lưỡi lửa cuộn ngược ra sau, khói đen kéo dài. */
  comet(b, dt) {
    const X = this.fx, A = b.A, c = A.col, r = A.ball; X.add(3, b.p, V(), .05, r * 2.6, r * 2.2, c.map(x => x * .9)); X.add(3, b.p, V(), .05, r * 1.3, r * 1.1, [60, 40, 18]); b.s += dt;
    while (b.s > .012) { b.s -= .012; const o = b.p.clone().addScaledVector(b.d, -R(0, A.v * .012)).add(V().randomDirection().multiplyScalar(r * .5)); X.add(1, o, b.d.clone().multiplyScalar(R(10, 40)).add(V(R(-5, 5), R(-5, 5), R(-5, 5))), R(.25, .5), r * .9, r * 1.5, [.1, .08, .06], { drag: 2, g: 3, spin: R(-2, 2) }); if (Math.random() < .6) X.add(0, o, V(R(-3, 3), R(1, 5), R(-3, 3)), R(.9, 1.6), r * .7, r * 2.1, [.17, .16, .15], { drag: 1.6, g: 1.5, a: .6 }); if (Math.random() < .5) X.sparks(o, 1, 20, c); }
  }
  /** Lựu đạn bay vồng lên rồi rơi xuống (ammo có `arc`: vồng cao bằng mấy phần quãng đường). Đường tính trúng vẫn thẳng, độ vồng chỉ để nhìn và về 0 ở chỗ nổ. */
  lob(b, S, dt) { const X = this.fx, D = Math.max(Math.min(b.L, b.end), 1), u = clamp(b.run / D, 0, 1), h = 4 * Math.min(13, D * b.A.arc), p = V(b.p.x, b.p.y + h * u * (1 - u), b.p.z), d = b.d.clone(); d.y += h * (1 - 2 * u) / D; S.put(p, d.normalize(), .8, 2, [.5, .53, .48]); X.add(3, p, V(), .05, 2.2, 1.6, b.A.col.map(x => x * .5)); b.s += dt; if (b.s > .016) { b.s = 0; X.add(0, p, V(R(-1, 1), R(-1, 1), R(-1, 1)), R(.5, .9), .5, 2, [.7, .7, .68], { drag: 2, a: .4 }); } }
  /** Nắm đấm vừa chạm thì pháo trên cẳng tay nổ luôn vào chỗ đó (mục `blast` của đòn đấm): cầu lửa ở đầu nắm đấm, quái quanh đó dính thêm, người bật lùi. */
  contact(C, p, d) {
    const B = C.blast, A = this.kit.ammo[B.ammo], X = this.fx, q = p.clone().addScaledVector(d, 5), k = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1; for (const g of B.guns) this.blaze(A, g.slice(0, -1), g.at(-1), this.robot.muzzle(g.slice(0, -1), g.at(-1)), d, B.big ?? 1);
    this.mobs.hit(q, B.r, B.dmg * k, { dir: d, falloff: true, push: C.push, daze: B.daze, heavy: C.heavy }); const n = this.dest.blast(q, B.r * .6, { dir: d, force: 34, debris: 12, burn: 1 }); this.charge(n * .1); X.boom(q, B.r * .5, { smoke: .6 }); X.ring(V(q.x, this.pos.y + 1, q.z), B.r * 1.8, .4, [14, 8, 3]); this.props.blast(q, B.r, 30); this.sound.play('boom', .8); if (n) this.sound.play('crash', .8); this.recoil(B);
  }
  /** Quả đạn nổ: cầu lửa, quái đứng quanh cũng dính, nhà sập. */
  boomAt(b, on) {
    const { C, A, d, set } = b, p = b.p.clone(), r = C.boom ?? A.boom, X = this.fx; if (on) { set.add(on); this.mobs.damage(on, C.dmg, d, C.push, C); } const n = this.mobs.hit(p, r, C.dmg, { falloff: true, push: C.push, daze: C.daze, heavy: C.heavy, set }); if (n || on) this.score(b, on ?? [...set][0]);
    const k = this.dest.blast(p, r * .62, { dir: d, force: 32, debris: 12, burn: 1 }); this.charge(k * .1); X.boom(p, r * .62, { smoke: 1 }); X.ring(V(p.x, this.city.floor(p.x, p.y + 1, p.z), p.z), r * 2.2, .5, [14, 8, 3]); if (p.y < this.city.base(p.x, p.z) + 8) X.surge(p, r * .5, 10, .7); this.props.blast(p, r * 1.4, 30); this.sound.play('boom', 1); if (k) this.sound.play('crash', .8); this.shake(A.rung ?? .7, p); if (Math.random() < (A.chay ?? .5)) X.fire(p, R(12, 24), 4);
    if (C.raze) for (const h of this.city.around(p.x, p.z, C.raze)) { const q = V(clamp(p.x, h.x, h.x + h.sx), 5, clamp(p.z, h.z, h.z + h.sz)), D = Math.hypot(q.x - p.x, q.z - p.z); if (D > C.raze) continue; const o = V(h.x + h.sx / 2 - p.x, 0, h.z + h.sz / 2 - p.z).normalize(); this.after.push([.05 + D / 150, () => { const c = this.dest.blast(q.addScaledVector(o, 3), 7 + 6 * (1 - D / C.raze), { dir: o.clone().negate(), force: 22, debris: 6, props: false, hint: o }); this.charge(c * .1); if (c) this.sound.play('crash', .8); }]); }   // chân nhà quanh chỗ nổ bị khoét, nhà đổ
  }

  // ---------------------------------------------------------------- giữ E: gatling
  /** Mọi nòng gatling cùng xả, vừa bắn vừa đi được. Buông E hoặc hết giờ thì dừng. */
  gatling(G = this.kit.hold) {
    if (!this.pay(G)) return; this.halt(); this.dodge = this.brk = null; this.H = G; this.state = 'gatling'; this.gunT = -G.spin; this.shotT = this.shotN = 0; if (!this.ground) this.hover(); this.train(G, G.link, !G.link); this.sound.play('nong', 1); this.robot.play(this.pose('Gatling'), { rate: G.rate, full: true, loop: true, twist: true });
  }
  gatlingStep(dt, b) {
    const G = this.H, rb = this.robot; this.stride('Gatling');
    if ((this.gunT += dt) > 0) this.hose(G, dt, b);
    if (this.gunT > G.time || !G.link && !this.key.KeyE && this.gunT > G.least) { this.state = null; this.bead = this.linkM = null; rb.stop(); this.lock = .08; this.sound.play('nong', .5); }
  }

  /** Xả liên thanh: cứ G.every giây một viên, lần lượt từng nòng trong G.guns. heavy: viên này có mở được liên kích không. */
  hose(G, dt, b, heavy = G.heavy) {
    const k = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1, C = k > 1 || heavy !== G.heavy ? { ...G, heavy, dmg: G.dmg * k } : G; for (let n = 0; (this.shotT -= dt) < 0 && n < 4; n++) { this.shotT += G.every + dt; const g = G.guns[this.shotN++ % G.guns.length], m = b.m?.hp > 0 ? b.m : b.hot, to = b.to.clone().add(V().randomDirection().multiplyScalar(m ? 0 : G.spread)); this.fire(C, this.kit.ammo[G.ammo], g.slice(0, -1), g.at(-1), m, to); }
    this.shake(G.shake ?? .1); if (!this.ground) this.shove(G.back * dt);
  }

  /** Vừa bắn vừa đi, động tác lặp `n`: dưới đất chân bước theo hướng phím, người vẫn quay về mục tiêu, đi ra sau thì bước lùi. Rời đất thì đổi sang bản bay. */
  stride(n) {
    const rb = this.robot, act = rb.act, go = this.moving; if (act) { act.full = !this.ground || !go; if (!this.ground && act.name === n && rb.clips['Air' + n]) rb.swap('Air' + n); }
    if (this.ground && go) { const a = wrap(Math.atan2(this.wish.x, this.wish.z) - this.yaw); if (Math.abs(a) > 1.85) this.rear = true; else if (Math.abs(a) < 1.45) this.rear = false; rb.legsT = clamp(this.rear ? wrap(a - Math.PI) : a, -1.5, 1.5); } else this.rear = false;
  }

  // ---------------------------------------------------------------- giữ chuột trái: tia laze hoặc xả đạn
  /** Giữ chuột trái: bắn mãi tới khi thả. Mục laze có `ammo` thì là súng máy vừa chạy vừa xả (sprayStep), không thì là tia laze (laserStep). Khác các chiêu chiếm cả người (WHOLE ở fight.js): đang bắn mà bấm né, đổi robot, E, R, Q, nhảy đều ăn ngay, chiêu nào gọi halt() là tia tắt. */
  laser(C = this.kit.laze) {
    this.halt(); this.dodge = this.brk = null; this.H = C; this.state = 'laser'; this.gunT = this.shotT = this.boreT = this.shotN = 0; this.outT = null; this.lz = null; if (!this.ground) this.hover(this.fwd()); this.train(C, null, true); if (C.ammo) { this.robot.play(this.pose(C.clip), { rate: C.rate, full: true, loop: true, twist: true }); return; }
    const u = this.tia.material.uniforms; u.col.value.set(...C.col); u.core.value.set(...C.core); u.w.value = 0; this.sound.play('phat', .4); this.sound.beam(true); this.robot.play(this.pose('Laser'), { rate: C.rate, full: true, loop: true, twist: true });
  }
  /** Tắt tia ngay. */
  cease() { if (this.state !== 'laser') return; this.state = this.bead = null; this.held = 0; this.tia.visible = false; this.sound.beam(false); this.robot.legsT = 0; if (this.posed(this.H.clip ?? 'Laser')) this.robot.stop(); }
  /** Xả đạn: cùng luật với tia laze (bấm gì cũng cắt ngang được), giữ quá `link` giây lên con đang choáng thì mở liên kích. */
  sprayStep(dt, b) { const C = this.H; this.stride(C.clip); this.gunT += dt; if (!this.key.M0 && this.gunT > C.least) return this.cease(); this.hose(C, dt, b, this.gunT > C.link); }
  laserStep(dt, b) {
    const C = this.H, X = this.fx, A = this.kit.ammo[C.gun], u = this.tia.material.uniforms, m = b.m?.hp > 0 ? b.m : b.hot, t = this.gunT += dt, k = clamp(t / C.full, 0, 1); this.stride('Laser'); if (!this.ground) { if (!this.sky) this.hover(this.fwd()); this.sky.j = .85; this.sky.d = this.fwd(); this.vel.addScaledVector(this.fwd(), -C.back * dt); }   // tia đẩy ngược liên tục: dưới đất chân sau chống, trên không động cơ ở chân đẩy lại
    if (this.outT === null && !this.key.M0 && t > C.least) this.outT = C.fade; if (this.outT !== null && (this.outT -= dt) <= 0) return this.cease();
    // Hướng tia: từ đầu nòng thật tới mục tiêu, lệch khỏi hướng người tối đa C.swing. Súng ở bên phải nên người xoay thêm một chút (lean) cho nòng chĩa đúng mục tiêu
    // Đứng dưới đất mà tâm ngắm chỉ chạm mặt đường thì tia đi là là dọc phố, trừ khi người chơi cố ý nhìn hẳn xuống (steep)
    const p = this.robot.muzzle(C.gun, 'R'), e = (m ? this.heart(m) : b.to.clone()).sub(p), D = Math.max(Math.hypot(e.x, e.z), .1), off = (p.z - this.pos.z) * Math.sin(this.yaw) - (p.x - this.pos.x) * Math.cos(this.yaw); b.lean = Math.asin(clamp(off / Math.max(D, 9), -.5, .5)); const a = clamp(wrap(Math.atan2(e.x, e.z) - this.yaw), -C.swing, C.swing), v = Math.max(clamp(Math.atan2(e.y, D), -1.2, 1.2), !m && this.ground && b.to.y < 1 && this.cp > C.steep ? -(p.y - 3) / C.skim : -9), z = this.lz ??= { a, v }, s = 1 - Math.exp(-16 * dt); z.a += (a - z.a) * s; z.v += (v - z.v) * s;
    const h = this.yaw + z.a, d = V(Math.sin(h) * Math.cos(z.v), Math.sin(z.v), Math.cos(h) * Math.cos(z.v)), w = this.path(p, d, C.far, C.thru), on = this.mobs.ray(p, d, w.stop ?? C.far); let L = w.stop ?? C.far; const big = on?.m.K.boss; if (big) L = Math.min(L, on.t + 16); /* ăn sâu vào thân boss một đoạn, vì khối tính trúng nhỏ hơn hình */ const run = Math.min(L, t * 1100), q = p.clone().addScaledVector(d, run), hit = on && on.t <= run ? p.clone().addScaledVector(d, Math.max(on.t - 1.5, 0)) : null, glow = A.col;
    this.tia.visible = true; u.A.value.copy(p); u.B.value.copy(q); u.w.value = (C.w[0] + (C.w[1] - C.w[0]) * k) * Math.min(1, .3 + t * 9) * (this.outT === null ? 1 : this.outT / C.fade) * (1 + .08 * Math.sin(t * 90));
    X.add(3, p, this.vel, .05, 1.8 + .8 * k, 2.4 + .8 * k, glow.map(x => x * .6)); X.flash(p.clone().addScaledVector(d, 5), A.tint, 1100 + 500 * k, .1); if (Math.random() < dt * 40) X.add(2, p, d.clone().multiplyScalar(R(30, 70)).add(V(R(-18, 18), R(-18, 18), R(-18, 18))).add(this.vel), R(.06, .14), .22, .06, glow, { a: 0, drag: 2 }); this.shake(.06);
    if (this.ground && Math.random() < dt * 9) X.dust(this.sole(-1), 3.4, 1, { up: 1, life: 1.4, a: .4 }); if (hit) X.add(3, hit, V(), .07, 4 + 2 * k, 6 + 2 * k, glow.map(x => x * .7)); else if (run >= L - 1 && w.stop !== null) X.add(3, q, V(), .07, 8 + 4 * k, 12 + 4 * k, glow.map(x => x * .8));
    if ((this.boreT -= dt) < 0) { // mỗi nhịp chỉ khoan một chỗ, lần lượt từ gần ra xa: nhiều chỗ một lúc thì khựng hình
      this.boreT = C.bore; const wall = !hit && run >= L - 1 && w.stop !== null, at = w.holes.filter(g => g <= run && !(big && g > on.t)).slice(0, 2); if (wall && !w.soil) at.push(w.stop); if (at.length) this.bore(p.clone().addScaledVector(d, at[this.shotN++ % at.length] + 2), { d, A, pay: C.wreck }, C.hole);
      if (wall) { if (w.soil) { X.dust(q.clone().setY(.6), 3, 2, { up: 4, life: 1.6, a: .6 }); X.sparks(q, 8, 44, glow); this.props.blast(q, 5, 16); } this.sound.play('hitbeam', .35); }
    }
    if ((this.shotT -= dt) < 0) {
      this.shotT = Math.max(this.shotT + C.every, 0); const set = new Set(), G = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1; for (const o of this.mobs.alive) if (o.K.boss && !(o.mad > 0) && o !== m) set.add(o);   // boss đang yên mà người chơi không nhắm thì tia quét qua cũng không chọc giận
      const n = this.mobs.line(p, q, C.r, C.dmg * (1 + C.grow * k) * G, { dir: d, push: C.push, daze: C.daze, heavy: t > C.link, set }); if (n) { const f = this.kit.far, c = on?.m ?? m; this.gain({ energy: C.energy * (f && c && c.p.distanceTo(this.pos) - c.K.r * c.s > f.from ? f.energy : 1), vang: C.vang }); if (hit) X.sparks(hit, 9, 52, glow); this.sound.play('hitbeam', .4); }
    }
  }

  // ---------------------------------------------------------------- R: bazooka
  /** Hai quả bazooka trái rồi phải, nổ lan, sập nhà. Trên không thì bắn chúc xuống. Bị ngắt trước khi quả đầu rời nòng thì không mất lượt.
   *  duo: hai tay cùng bắn, lửa gộp thành một quả (số là độ lớn của cục lửa lúc gom); brake: khung động cơ chân nổ để hãm người lại, mặc định năm khung sau phát cuối. */
  bazooka(D = this.kit.slam) {
    if (!D.link) { if (this.qte || this.cd.r > 0 || this.atk === 'skill') return; if (this.busy()) return this.wait('slam'); } this.halt(); this.dodge = this.brk = null; this.atk = 'skill'; this.C = D; this.safe = Math.max(this.safe, D.safe ?? 0); if (!this.ground) this.hover(this.fwd()); const b = this.train(D, D.link), live = () => this.bead === b && this.atk === 'skill', k = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1, C = { ...D, dmg: D.dmg * k }; this.sound.play('khoa', .9);
    this.robot.play(this.pose('Bazooka'), { rate: D.rate, full: true, marks: [...D.at.map(([f, s], i) => [f * F, () => { if (!live()) return; if (!i && !D.link) this.cd.r = D.cd; this.sight(b); const A = this.kit.ammo[D.ammo ?? D.gun], m = b.m?.hp > 0 ? b.m : b.hot; if (D.duo) this.fuse(C, A, D.gun, m, b.to); else this.fire(C, A, D.gun, s, m, b.to); this.recoil(D); this.shake(.45); }]), [(D.brake ?? D.at.at(-1)[0] + 5) * F, () => { if (live() && this.sky) this.kick(); }], [D.next * F, () => { if (!live()) return; this.atk = this.bead = this.linkM = null; this.next(); }]], end: () => { if (live()) this.atk = null; } });
  }

  // ---------------------------------------------------------------- chiêu một súng: lựu đạn, bắn tỉa, vũ khúc
  /** Khung chung của chiêu bắn không giữ: ngắm, phát động tác `clip`, tới mỗi khung trong `at` thì gọi go(C, b, i). Bị ngắt (né, đổi người) thì những phát chưa nổ thôi luôn. */
  stance(D, clip, at, go) {
    if (!this.ground) this.hover(this.fwd()); const b = this.train(D, D.link), live = () => this.bead === b && this.atk === 'skill', k = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1, C = { ...D, dmg: D.dmg * k };
    this.robot.play(this.pose(clip), { rate: D.rate, full: true, marks: [...at.map((f, i) => [f * F, () => { if (live()) { this.sight(b); go(C, b, i); } }]), [D.next * F, () => { if (!live()) return; this.atk = this.bead = this.linkM = null; this.next(); }]], end: () => { if (live()) this.atk = this.bead = this.linkM = null; } });
  }
  /** E: lựu đạn từ ống phóng dưới nòng, mỗi khung trong C.at một quả. Có nhiều con thì mỗi quả một con. Boss đang yên thì không tự nhắm vào nó. */
  grenade(C) { this.sound.play('khoa', .7); this.stance(C, C.clip ?? 'Nade', C.at, (D, b, i) => { const L = this.flock(b.m).filter(m => m === b.m || !(m.K.boss && !(m.mad > 0))); this.fire(D, this.kit.ammo[D.ammo ?? D.gun], D.gun, 'R', L.length ? L[i % L.length] : b.hot, b.to); this.recoil(D); this.shake(.25); }); }
  /** R: đứng tại chỗ nện hai nắm đấm xuống đất (khung D.hit), không nhảy, không lao tới. Bị ngắt trước khi nắm đấm chạm đất thì không mất lượt. */
  pound(D = this.kit.slam) {
    if (!D.link) { if (this.qte || this.cd.r > 0 || this.atk === 'skill') return; if (this.busy()) return this.wait('slam'); } this.halt(); this.dodge = this.brk = null; this.atk = 'skill'; this.C = D; this.safe = Math.max(this.safe, D.safe ?? 0); this.sound.play('khoa', .9);
    this.stance(D, 'Pound', [D.swing, D.hit], (C, b, i) => { if (!i) return this.sound.play('swing', 1); if (!D.link) this.cd.r = D.cd; this.fissure(C, b); });
  }
  /** Mặt đất nứt từ hai nắm đấm chạy thẳng về phía mục tiêu rồi đi tiếp cho đủ C.far mét: cứ C.gap mét đất nổ tung một cụm, chạy C.speed m/giây. C.burst.wait giây sau, lửa phun ngược lên lần lượt dọc đúng vết nứt đó. Mỗi con ăn một lần đất nổ, một lần lửa phun. Boss đang yên mà không nhắm vào thì không dính. */
  fissure(C, b) {
    const X = this.fx, B = C.burst, k = C.dmg / (b.C.dmg || C.dmg), d = this.fwd(); if (b.m?.hp > 0) { const e = b.m.p.clone().sub(this.pos).setY(0); if (e.lengthSq() > 9) d.copy(e.normalize()); } const side = V(d.z, 0, -d.x), at = (l, w = 0) => { const q = this.pos.clone().addScaledVector(d, l).addScaledVector(side, w); q.y = this.city.base(q.x, q.z); return q; };
    const calm = this.mobs.alive.filter(m => m.K.boss && !(m.mad > 0) && m !== b.m), set = new Set(calm), hot = new Set(calm), A = this.kit.ammo[C.ammo], o = at(C.from), heavy = C.heavy && !C.link;
    for (const s of 'RL') { const p = this.robot.muzzle(C.gun, s); this.blaze(A, C.gun, s, p, d.clone().setY(-.8).normalize(), 1.6); }
    X.ring(o, C.near * 1.5, .6, [18, 10, 4]); X.ring(o, C.near * .9, .4, [30, 18, 8]); X.surge(o, 9, 12, .7); X.crater(o.x, o.z, 20); this.rubble(o, 9); this.props.blast(o.clone().setY(o.y + 2), C.near, 30); this.shake(C.shake); this.sound.play('land', 1.2); this.sound.play('boom', 1); this.hit = C.stop; const n0 = this.mobs.hit(o.clone().setY(o.y + 4), C.near, C.dmg, { push: C.push, daze: C.daze, heavy, set }); if (n0) this.gain({ vang: C.vang });
    let last = o; for (let l = C.from + C.gap, i = 0; l <= C.far; l += C.gap, i++) {
      const q = at(l, (i % 2 ? 1 : -1) * R(1, 4)), a = last; if (Math.abs(q.x) > HALF - 8 || Math.abs(q.z) > HALF - 8) break; last = q; const t = (l - C.from) / C.speed, up = q.clone().setY(q.y + 20), low = q.clone().setY(q.y + 4);
      this.after.push([t, () => { this.crack(a, q, side, B.wait + .9); X.add(3, a.clone().lerp(q, .5).setY(q.y + 1), V(), B.wait + .5, 9, 7, [1.5, .42, .06]); X.crater(q.x, q.z, 12); X.dust(q, 7, 7, { up: 7, life: 2.6, sp: 2 }); X.sparks(low, 8, 34, A.col); this.rubble(q, 3); this.props.blast(low, C.r, 24); if (this.mobs.line(low, up, C.r, C.dmg, { dir: d, push: C.push, daze: C.daze, heavy, set })) this.gain({ vang: C.vang }); this.charge(this.dest.blast(low, 8, { dir: d, force: 26, debris: 6, props: false }) * .12); this.sound.play('crack', .5); }],
        [t + B.wait, () => { const g = i % 2; X.add(3, low, V(0, 24, 0), .2, 10, 16, [13, 5, 1.2]); for (let j = 0; j < 9; j++) X.add(1, q.clone().add(V(R(-3, 3), R(0, 3), R(-3, 3))), V(R(-5, 5), R(22, 70), R(-5, 5)), R(.5, .95), 4, 9, [.11, .09, .07], { drag: 2.2, spin: R(-2, 2) }); X.sparks(low, 10, 46, A.col); if (g) { X.flash(up, [1, .5, .18], 9000, .3); this.sound.play('boom', .55); } if (!(i % 3)) X.fire(q, R(8, 15), 4); this.mobs.line(low, up, C.r, B.dmg * k, { dir: d, push: 20, daze: B.daze, heavy, set: hot }); }]);
    }
  }
  /** Vết nứt rực lửa từ a tới b: đường gãy khúc, mỗi khúc toè một nhánh ngắn. side: hướng ngang của vết nứt. */
  crack(a, b, side, life) {
    const at = (u, w) => { const p = a.clone().lerp(b, u).addScaledVector(side, w); p.y = this.city.base(p.x, p.z) + .35; return p; }, L = [at(0, 0), at(.3, R(-2.4, 2.4)), at(.65, R(-2.4, 2.4)), at(1, 0)];
    for (let i = 0; i < 3; i++) { this.cracks.push({ a: L[i], b: L[i + 1], w: R(.55, .95), t: 0, life }); if (i) { const s = i % 2 ? 1 : -1, p = L[i].clone().addScaledVector(side, s * R(4, 8)).lerp(L[i + 1], .35); p.y = this.city.base(p.x, p.z) + .35; this.cracks.push({ a: p, b: L[i], w: .45, t: 0, life: life * .8, tip: true }); } }
  }
  /** Đất đá văng lên từ chỗ p, n cục. */
  rubble(p, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a); this.props.body('chunk_' + (1 + i % 6), V(p.x + c * R(2, 8), p.y + 1.5, p.z + s * R(2, 8)), V(c * R(5, 18), R(14, 38), s * R(5, 18)), null, R(.9, 2.8), 6, { life: R(12, 24) }); } }
  /** R: quỳ một gối tụ lực rồi bắn một phát xuyên cả dãy phố. Bị ngắt trước khi đạn rời nòng thì không mất lượt. */
  snipe(D = this.kit.slam) {
    if (!D.link) { if (this.qte || this.cd.r > 0 || this.atk === 'skill') return; if (this.busy()) return this.wait('slam'); } this.halt(); this.dodge = this.brk = null; this.atk = 'skill'; this.C = D; this.safe = Math.max(this.safe, D.safe ?? 0); this.sound.play('khoa', .9); this.after.push([(D.gather - 1) * F / D.rate, () => { if (this.C === D && this.atk === 'skill') this.sound.play('nap', 1); }]);
    this.stance(D, 'Snipe', [D.hit], (C, b) => { if (!D.link) this.cd.r = D.cd; const co = b.m?.hp > 0; this.lance(C, b); if (co) this.gain({ vang: D.vang }); this.recoil(D); });
  }
  /** Con quái nằm gần hướng d nhất kể từ p, trong tầm `reach` và lệch không quá góc có cos là `wide`. */
  along(p, d, reach, wide) { let b = null, bs = wide; for (const m of this.mobs.alive) { if (m.K.boss && !(m.mad > 0) && m !== this.bead?.m) continue; const e = this.heart(m).sub(p), L = e.length() || 1, c = e.dot(d) / L; if (L - m.K.r * m.s < reach && c > bs) { bs = c; b = m; } } return b; }
  /** Q: vũ khúc súng. Xoay người nã quanh đủ một vòng, nòng quay tới đâu đạn bay tới đó, đáp xuống tụ lực rồi kết bằng một phát xuyên phố và nổi cuồng. Viên nào cũng bay theo đúng hướng nòng đang chĩa (từ điểm `U.rear` tới `U.gun`). */
  kata(U) {
    if (!this.ground) this.hover(this.fwd()); const b = this.train(U), live = () => this.bead === b && this.state === 'roar', H = U.hail, A = this.kit.ammo, on = (f, go) => [f * F, () => { if (live()) { this.sight(b); go(); } }], marks = [on(3, () => this.sound.play('khoa', 1)), on(U.leap, () => { this.sound.play('swing', 1); if (this.ground) this.fx.dust(this.pos.clone(), 7, 6, { up: 1.4, life: 2 }); }), on(U.land, () => { if (!this.ground) return; this.sound.play('land', .5); this.fx.dust(this.pos.clone(), 7, 7, { up: 1, life: 2.2 }); this.shake(.2); })];
    for (let f = H.from; f <= H.to; f += H.every) marks.push(on(f, () => { const p = this.robot.muzzle(U.gun, 'R'), d = p.clone().sub(this.robot.muzzle(U.rear, 'R')).normalize(); this.fire(H, A[H.ammo], U.gun, 'R', this.along(p, d, U.reach, H.wide), p.clone().addScaledVector(d, 90)); this.shake(.12); }));
    marks.push(on(U.gather, () => this.sound.play('charge', 1)), on(U.hit, () => { this.lance(U, b); this.recoil(U); this.rage = U.rage.time; this.note?.(U.rage.name, 'do'); }), on(U.hit + 6, () => { if (this.sky) this.kick(); }), on(U.next, () => { this.state = this.bead = null; if (this.robot.act) this.robot.act.twist = true; this.next(); }));
    this.robot.play(this.pose('Kata'), { rate: U.rate, full: true, marks: marks.sort((x, y) => x[0] - y[0]), end: () => { if (this.state === 'roar') this.state = null; } });
  }

  // ---------------------------------------------------------------- Q: xả hết súng
  /** Bung mọi khẩu, xả gatling, tên lửa, bazooka vào mục tiêu, rồi kết bằng một phát súng trường xuyên cả phố. Xong thì nổi cuồng ít giây. */
  salvo(U) {
    if (!this.ground) this.hover(this.fwd()); const b = this.train(U), live = () => this.bead === b && this.state === 'roar', K = this.kit.ammo, aim = () => b.m?.hp > 0 ? b.m : b.hot, on = (f, go) => [f * F, () => { if (live()) { this.sight(b); go(); } }], marks = [on(3, () => this.sound.play('khoa', 1)), on(U.open, () => { this.sound.play('ex', 1); this.fx.ring(this.pos, 46, .5, U.rage.glow.map(x => x * 1.6)); })];
    const H = U.hail; let n = 0; for (let f = U.open; f < U.close; f += H.every) { const g = H.guns[n++ % H.guns.length]; marks.push(on(f, () => { this.fire(H, K[H.ammo], g.slice(0, -1), g.at(-1), aim(), b.to.clone().add(V().randomDirection().multiplyScalar(5))); if (Math.random() < .3) this.shake(.15); })); }
    U.pods.at.forEach((f, i) => marks.push(on(f, () => this.volley(U.pods, i, this.flock(b.m), true)))); for (const [f, s] of U.baz.at) marks.push(on(f, () => { this.fire(U.baz, K[U.baz.ammo ?? 'baz'], U.baz.gun ?? 'baz', s, aim(), b.to); this.recoil(U.baz); this.shake(.4); }));
    marks.push(on(U.close, () => this.sound.play('charge', 1)), on(U.hit, () => { this.lance(U, b); this.recoil(U); this.rage = U.rage.time; this.note?.(U.rage.name, 'do'); }), on(U.hit + 6, () => { if (this.sky) this.kick(); }), on(U.next, () => { this.state = this.bead = null; if (this.robot.act) this.robot.act.twist = true; this.next(); }));
    this.robot.play(this.pose('Salvo'), { rate: U.rate, full: true, marks: marks.sort((x, y) => x[0] - y[0]), end: () => { if (this.state === 'roar') this.state = null; } });
  }
  /** Phát xuyên phố: một tia thẳng dài U.far mét, trúng mọi con trên đường, thủng mọi toà nhà. Dưới đất tia đi là là dọc phố (skim) chứ không cắm xuống chân; đang nhắm một con thì được chúc xuống tới `dip`. Boss đang yên mà không nhắm vào thì không dính. */
  lance(U, b) {
    const A = this.kit.ammo[U.ammo ?? U.gun], p = this.robot.muzzle(U.gun, 'R'), m = b.m?.hp > 0 ? b.m : b.hot, to = b.to.clone(); if (m && U.dip) to.y = Math.max(to.y, Math.min(p.y, to.y + m.K.r * m.s * .6)); /* nhắm vào nửa trên thân để tia còn đi tiếp dọc phố, không cắm xuống đất ngay sau lưng nó */ const d = to.sub(p).normalize(); d.y = Math.max(d.y, -(p.y - 3) / (m ? U.dip ?? U.skim : U.skim)); d.normalize(); const set = new Set(this.mobs.alive.filter(o => o.K.boss && !(o.mad > 0) && o !== m)), o = { ...this.blow(U, d, set) }; if (m) { set.add(m); this.mobs.damage(m, U.dmg, d, U.push, U); this.loud(0); }
    this.blaze(A, U.gun, 'R', p, d, 2.4); this.ray = { U, t: 0, a: p, d, who: this.robot, b: p.clone().addScaledVector(d, U.far) }; this.tint(U.col, U.core); this.hit = U.stop; this.shake(U.shake ?? 1); this.post.final.flash.value = .1; this.sound.play('phat', 1); this.sound.play('boom', 1);
    for (let t = 8; t < U.far; t += 13) { const q = p.clone().addScaledVector(d, t), g = this.city.base(q.x, q.z); if (q.y < g + 1) q.y = g + 1; this.after.push([t / 1100, () => { if (U.r < 8) this.mobs.line(q.clone().addScaledVector(d, -6.5), q.clone().addScaledVector(d, 6.5), U.r, U.dmg, o); else this.mobs.hit(q, U.r, U.dmg, o); const k = this.dest.blast(q, U.hole, { dir: d, force: 34, debris: 5, burn: 1, dust: .5, props: false }); this.charge(k * .1); if (k) { this.sound.play('crash', .8); this.fx.sparks(q, 5, 46, A.col); } if (q.y < g + 14) { this.props.blast(q, U.r, 30); if (t % 3 < 1) this.fx.dust(q.clone().setY(Math.max(g + 1, q.y - 6)), 7, 2, { up: 3, life: 2.6 }); } }]); }
  }
  lanceStep(dt) { const r = this.ray; if (!r) return; r.t += dt; const u = this.fx.beam.material.uniforms, W = r.U, k = 1 - r.t / (W.stay ?? .5); if (k <= 0 || this.state === 'beam') { this.ray = null; this.fx.beam.renderOrder = 0; if (this.state !== 'beam') this.fx.beam.visible = false; return; } this.fx.beam.visible = true; this.fx.beam.renderOrder = 3; /* vẽ đè lên khói lửa của loạt xả trước đó */ if (r.who === this.robot) r.s = Math.min(0, this.robot.muzzle(W.gun, 'R').sub(r.a).dot(r.d)); u.A.value.copy(r.a).addScaledVector(r.d, r.s ?? 0); /* súng giật lùi thì gốc tia lùi theo nòng */ u.B.value.copy(r.b); u.w.value = (W.w ?? 8) * Math.min(1, .5 + r.t * 24) * k ** .6; }
  /** Đang nổi cuồng: đốm sáng bốc lên từ các khớp. */
  aura(dt) { const A = this.rage > 0 && this.kit.ult.rage.aura, c = this.kit.ult.rage?.glow; if (!A || Math.random() > dt * 30) return; const p = this.robot.at(A[Math.random() * A.length | 0]).add(V(R(-1.5, 1.5), R(-1, 2), R(-1.5, 1.5))); this.fx.add(3, p, this.vel, .28, 2.6, .8, c); this.fx.add(2, p, V(R(-3, 3), R(7, 18), R(-3, 3)).add(this.vel), R(.4, .8), .15, .04, c.map(x => x * 3), { g: 5, a: 0 }); }
}
