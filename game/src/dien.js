// Chiêu điện: tia sét nhảy từ con này sang con kia (move 'jolt', bấm E), luồng sét giữ liên tục ('current', giữ E), gọi sét từ trời ('thunder', R trên không), và những nhánh sét đi kèm đòn khác (mục `volt` của đòn khiên, tia lớn). Lớp Fighter ở fight.js kế thừa lớp này.
// Hình tia sét mượn lớp Zap của storm.js. Không có con số nào của robot nào ở đây, xem kits/phuong.js.
//   links: nhảy qua mấy con; hop: con kế cách con trước tối đa mấy mét; fall: mỗi lần nhảy sát thương còn mấy phần
import * as THREE from 'three';
import { Blader } from './song.js';
import { Zap } from './storm.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, R = (a, b) => a + (b - a) * Math.random();
const F = 1 / 30, POOL = 9;   // POOL: bao nhiêu chùm sét cùng hiện một lúc
const SANG = [10, 20, 40], CHOP = [.45, .7, 1];   // màu đốm sáng và màu đèn chớp

export class Volter extends Blader {
  /** Gọi từ arm của Fighter mỗi lần đổi robot. */
  armVolt() { this.zaps ??= Array.from({ length: POOL }, () => new Zap(this.fx, { n: 130, col: [.34, .62, 1], hot: 46, T: .3 })); this.dai = []; this.arcT = 0; }

  // ---------------------------------------------------------------- vẽ
  /** Một chùm sét: L là những đoạn [từ, tới, nửa bề dày, số nhánh]. T: hiện mấy giây; flat: sáng đều rồi tắt, không chớp hai nhịp (dùng cho luồng giữ liên tục, đỡ loá mắt). */
  weave(L, T = .3, flat = false) {
    const z = this.zaps[this.zi = ((this.zi ?? 0) + 1) % POOL]; z.i = 0; z.T = T; z.flat = flat;
    for (const [a, b, w, arms = 0] of L) { const D = V().subVectors(b, a), len = D.length(); if (len < .5) continue; const P = z.path(a, b, len > 70 ? 5 : len > 16 ? 4 : 3, .15), n = P.length - 1; for (let i = 0; i < n; i++) z.put(P[i], P[i + 1], w * (1 - .35 * i / n), w * (1 - .35 * (i + 1) / n));
      for (let k = 0; k < arms; k++) { const p = P[1 + Math.random() * (n - 1) | 0], l = Math.min(len * R(.15, .3), 22), B = z.path(p, p.clone().addScaledVector(D, l / len * .7).add(V().randomDirection().multiplyScalar(l * .7)), 2, .2), m = B.length - 1; for (let j = 0; j < m; j++) z.put(B[j], B[j + 1], w * .5 * (1 - j / m), w * .5 * (1 - (j + 1) / m)); } }
    for (const q of z.at) q.needsUpdate = true; z.mesh.geometry.instanceCount = z.i; z.t = 0; this.glow(z, 0);
  }
  glow(z, dt) { if (z.t > z.T) { z.mesh.visible = false; return; } z.t += dt; const u = Math.min(1, z.t / z.T), k = z.flat ? 1 - u ** 3 : Zap.beat(u); z.mesh.material.uniforms.k.value = k; z.mesh.visible = k > .01 && z.i > 0; }
  /** Chỗ sét chạm vào thân con m khi tới từ p: sát mặt da, không chui vào giữa bụng con to. */
  skin(m, p) { const h = this.heart(m), d = V().subVectors(p, h), L = d.length() || 1; return h.addScaledVector(d, Math.min(m.K.r * m.s * .75, L * .6) / L); }
  /** Chỗ sét vừa đánh: quầng xanh và tia lửa điện. */
  burn(p, k = 1) { this.fx.add(3, p, V(), .14, 4 * k, 9 * k, SANG.map(x => x * .55)); this.fx.sparks(p, 7 * k | 0, 36, [26, 40, 62]); }

  // ---------------------------------------------------------------- nhảy từ con này sang con kia
  /** Con m rồi những con gần nhau kế tiếp. Boss đang yên mà không nhắm vào thì sét không tự nhảy sang. */
  chain(m, C) { const L = [m]; let c = m; while (L.length < C.links) { let b = null, bs = C.hop; for (const o of this.mobs.alive) { if (L.includes(o) || o.K.boss && !(o.mad > 0)) continue; const g = o.p.distanceTo(c.p) - o.K.r * o.s - c.K.r * c.s; if (g < bs) { bs = g; b = o; } } if (!b) break; L.push(c = b); } return L; }
  /** Phóng sét từ p vào con m (không có thì vào chỗ `to`). Trả về số con trúng. from: những nguồn phụ cùng phóng vào con đầu, chỉ để nhìn. */
  discharge(C, p, m, to, { T = .3, flat = false, from = [], w = C.w ?? .5 } = {}) {
    const e = (m ? this.heart(m) : to.clone()).sub(p), D = Math.min(e.length(), C.reach), d = e.normalize(), S = this.path(p, d, D, 16), seg = [];
    if (!m || S.stop !== null && S.stop < D - m.K.r * m.s - 3) { const q = p.clone().addScaledVector(d, S.stop ?? D); seg.push([p, q, w, 3]); for (const o of from) seg.push([o, q, w * .5, 0]); this.weave(seg, T, flat); if (S.stop !== null) { const k = this.dest.blast(q.clone().addScaledVector(d, 2), C.hole ?? 4, { dir: d, force: 22, debris: 4, burn: .6, dust: .4 }); this.charge(k * .12); this.burn(q); if (k) this.sound.play('crash', .6); } return 0; }
    const L = this.chain(m, C); let a = p, k = 1; L.forEach((o, i) => { const q = this.skin(o, a); seg.push([a, q, w * (i ? .75 : 1), i ? 1 : 2]); if (!i) for (const g of from) seg.push([g, q, w * .5, 0]); const h = V().subVectors(o.p, a).setY(0).normalize(); this.mobs.damage(o, C.dmg * k, h, C.push, { daze: C.daze, heavy: C.heavy && !i && !C.link }); this.burn(q, C.big ?? 1); k *= C.fall ?? 1; a = q; });
    this.weave(seg, T, flat); return L.length;
  }
  /** Bấm E: dang cánh gom sét vào khiên rồi vung mũi khiên phóng ra, mỗi khung trong C.at một lần. Có nhiều con thì mỗi lần mở đầu ở một con khác. */
  jolt(C) {
    this.sound.play('nap', .8); this.stance(C, C.clip ?? 'Zap', C.at, (D, b, i) => {
      const L = this.flock(b.m).filter(m => m === b.m || !(m.K.boss && !(m.mad > 0))), m = b.m?.hp > 0 && !i ? b.m : L.length ? L[i % L.length] : b.hot, p = this.robot.muzzle(C.gun, 'L'), n = this.discharge(D, p, m, b.to, { T: .34 }); this.gain(D, n);
      this.fx.flash(p, CHOP, 5200, .18); this.fx.add(3, p, this.vel, .1, 5, 9, SANG); this.recoil(D); this.shake(.25); if (D.stop && n) this.hit = D.stop; this.sound.play('dien', 1); this.sound.play('set', .45);
    });
  }
  /** Giữ E: luồng sét liên tục từ mũi khiên, hai phễu trên cũng phóng cùng. Vẫn đi lại được; buông E hoặc hết giờ thì dừng. Dùng chung trạng thái `gatling` nên né, đổi người, ngã đều cắt được như súng máy. */
  current(G = this.kit.hold) {
    if (!this.pay(G)) return; this.halt(); this.dodge = this.brk = null; this.H = G; this.state = 'gatling'; this.gunT = -G.spin; this.shotT = this.arcT = 0; if (!this.ground) this.hover(); this.train(G, G.link, !G.link); this.sound.play('nap', 1); this.robot.play(this.pose('Volt'), { rate: G.rate, full: true, loop: true, twist: true });
  }
  gatlingStep(dt, b) {
    const G = this.H; if (G.move !== 'current') return super.gatlingStep(dt, b); const rb = this.robot; this.stride('Volt');
    if ((this.gunT += dt) > 0) {
      const p = rb.muzzle(G.gun, 'L'), m = b.m?.hp > 0 ? b.m : b.hot, k = this.rage > 0 ? this.kit.ult.rage.dmg ?? 1 : 1, to = b.to.clone().sub(p).setLength(Math.min(G.free, b.to.distanceTo(p))).add(p).add(V(R(-5, 5), R(-3, 5), R(-5, 5)));
      if ((this.shotT -= dt) < 0) { this.shotT = Math.max(this.shotT + G.every, 0); const n = this.discharge({ ...G, dmg: G.dmg * k }, p, m, to, { T: G.every * 1.25, flat: true, from: ['L', 'R'].map(s => rb.muzzle('pheu1', s)) }); this.gain(G, n); this.sound.play('dien', .6); this.fx.flash(p, CHOP, 2600, .12); }
      this.fx.add(3, p, this.vel, .05, 3.2, 4.6, SANG.map(x => x * .7)); this.shake(.08); if (!this.ground) this.shove(G.back * dt);
    }
    if (this.gunT > G.time || !G.link && !this.key.KeyE && this.gunT > G.least) { this.state = null; this.bead = this.linkM = null; rb.stop(); this.lock = .08; }
  }

  // ---------------------------------------------------------------- R trên không: gọi sét
  /** Đâm khiên lên trời đón một tia sét (khung D.call), rồi sét giáng xuống từng con một (D.at), cú cuối là cú lớn. Bị ngắt trước khung `call` thì không mất lượt. */
  thunder(D) {
    if (!D.link) { if (this.qte || this.cd.r > 0 || this.atk === 'skill') return; if (this.busy()) return this.wait('slam'); } this.halt(); this.dodge = this.brk = null; this.atk = 'skill'; this.C = D; this.safe = Math.max(this.safe, D.safe ?? 0); this.sound.play('charge', .8);
    this.stance(D, D.clip, [D.call, ...D.at], (C, b, i) => {
      if (!i) { const p = this.robot.muzzle(D.gun, 'L'); if (!D.link) this.cd.r = D.cd; this.weave([[p.clone().add(V(R(-40, 40), 230, R(-40, 40))), p, 1.1, 4]], .36); this.fx.flash(p, CHOP, 9000, .3); this.burn(p, 1.6); this.fx.ring(this.chest(), 34, .4, [6, 11, 20]); this.shake(.3); this.sound.play('set', .9); if (this.sky) this.kick(); return; }
      const last = i === D.at.length, L = this.flock(b.m).filter(m => m === b.m || !(m.K.boss && !(m.mad > 0))), m = last ? (b.m?.hp > 0 ? b.m : L[0]) : L[(i - 1) % (L.length || 1)], a = i * 2.4, q = m ? m.p.clone() : b.to.clone().add(V(Math.sin(a) * 6 * i, 0, Math.cos(a) * 6 * i)); this.smite(q, last ? { ...C, ...D.last, dmg: D.last.dmg * (C.dmg / D.dmg) } : C, m);
    });
  }
  /** Một tia sét từ trời giáng xuống chỗ q: trúng con m và những con quanh đó trong C.r mét. */
  smite(q, C, m = null) {
    const g = this.city.floor(q.x, q.y + 2, q.z), hit = m ? this.heart(m).setY(m.p.y + m.K.r * m.s * .6) : V(q.x, g + .5, q.z), X = this.fx, big = C.big ?? 1, set = new Set(this.mobs.alive.filter(o => o.K.boss && !(o.mad > 0) && o !== m)); this.weave([[hit.clone().add(V(R(-45, 45), 240, R(-45, 45))), hit, 1 * big, 3], ...(m ? [[hit, V(q.x + R(-6, 6), g + .5, q.z + R(-6, 6)), .5 * big, 2]] : [])], .32 + .1 * big);
    let n = 0; if (m?.hp > 0) { set.add(m); this.mobs.damage(m, C.dmg, V().subVectors(m.p, this.pos).setY(0).normalize(), C.push, { daze: C.daze, heavy: C.heavy && !C.link }); n = 1; } n += this.mobs.hit(V(q.x, g + 4, q.z), C.r, C.dmg * .6, { falloff: true, push: C.push, daze: C.daze * .6, set }); this.gain(C, n);
    this.burn(hit, 1.3 * big); X.flash(V(hit.x, hit.y + 6, hit.z), CHOP, 7000 * big, .26); X.ring(V(q.x, g, q.z), C.r * 2, .4, [6, 11, 20]); X.dust(V(q.x, g + 1, q.z), 5, 4, { up: 4, life: 1.8 }); if (g < this.city.base(q.x, q.z) + 2) X.crater(q.x, q.z, C.r); this.props.blast(V(q.x, g + 2, q.z), C.r, 26); this.charge(this.dest.blast(V(q.x, g + 5, q.z), C.hole, { dir: V(0, -1, 0), force: 24, debris: 5, burn: .6 }) * .12); this.shake(.2 * big, q); this.sound.play('set', .55 + .25 * big); if (big > 1) { this.sound.play('boom', .8); if (C.stop) this.hit = C.stop; }
  }

  // ---------------------------------------------------------------- sét đi kèm đòn khác
  /** Tia lớn có mục `volt`: sét quấn dọc tia, rồi từ con bị trúng nhảy sang những con đứng gần; `sky`: thêm mấy tia giáng từ trời. */
  lance(U, b) {
    super.lance(U, b); const W = U.volt, r = this.ray; if (!W || !r) return; const at = t => r.a.clone().addScaledVector(r.d, t).add(V().randomDirection().multiplyScalar(R(2, 6))), L = Math.min(U.far, 190); for (let k = 0; k < 2; k++) { const s = []; let p = r.a.clone(); for (let t = 32; t <= L; t += 32) { const q = at(t); s.push([p, q, .5, 0]); p = q; } this.weave(s, .4 + .14 * k); } this.sound.play('set', .8);
    const m = b.m?.hp > 0 ? b.m : b.hot, rb = this.robot; if (m) this.after.push([.12, () => { if (this.robot !== rb || m.gone) return; this.spread(W, m); }]);
    if (W.sky) for (let i = 0; i < W.sky; i++) this.after.push([.25 + i * .11, () => { if (this.robot !== rb) return; const N = this.flock(m), o = N[i % (N.length || 1)], a = i * 2.2, c = o && !(o.K.boss && !(o.mad > 0)) ? o : null; this.smite(c ? c.p.clone() : r.a.clone().addScaledVector(r.d, 40 + 22 * i).add(V(Math.sin(a) * 16, 0, Math.cos(a) * 16)), { push: 30, hole: 5, r: 12, ...W }, c); }]);
  }
  /** Từ con m sét nhảy sang những con khác đứng gần; chính nó không ăn thêm. */
  spread(C, m) { const L = this.chain(m, { ...C, links: C.links + 1 }), seg = []; for (let i = 1, a = this.heart(m), k = 1; i < L.length; i++) { const o = L[i], q = this.skin(o, a); seg.push([a, q, .42, 1]); this.mobs.damage(o, C.dmg * k, V().subVectors(o.p, m.p).setY(0).normalize(), C.push ?? 10, { daze: C.daze }); this.burn(q); k *= C.fall ?? 1; a = q; } if (seg.length) { this.weave(seg, .28); this.sound.play('dien', .8); } return seg.length; }
  /** Đòn khiên: chạm xong thì điện trên khiên chạy vòng quanh thân con quái và nhảy sang con bên cạnh. */
  crackle(C, m) {
    if (C.type !== 'fist' || !C.volt) return; const p = this.robot.muzzle(C.tip, 'L'); if (!(m && this.mobs.gap(m, p) < C.r + 6)) return; const c = this.heart(m), r = Math.min(m.K.r * m.s, 12); this.weave([0, 1, 2].map(() => [p, c.clone().add(V().randomDirection().multiplyScalar(r)), .34, 1]), .22); this.fx.flash(p, CHOP, 2600, .14); this.sound.play('dien', .8); this.spread(C.volt, m);
  }

  // ---------------------------------------------------------------- mỗi khung
  flyGuns(dt) {
    const rb = this.robot, C = this.C, T = this.dai, X = this.fx;
    if (this.atk === 'strike' && C?.tip && rb.guns[C.tip + 'L']) { const f = (rb.act?.t ?? 0) / F; if (f > C.hit - 5 && f < C.hit + 4) T.push({ p: rb.muzzle(C.tip, 'L'), t: 0 }); } for (const q of T) q.t += dt; while (T.length && T[0].t > .15) T.shift();   // mũi khiên kéo một vệt sáng xanh
    for (let i = 1; i < T.length; i++) { const k = 1 - T[i].t / .15; if (T[i - 1].p.distanceToSquared(T[i].p) < 900) { X.bolts.put(T[i - 1].p, T[i].p, 1.1 * k, SANG, k); X.bolts.put(T[i].p, T[i - 1].p, 1.1 * k, SANG, k); } }
    const b = this.bead?.C; if (b?.nap && this.atk === 'skill') { const f = (rb.act?.t ?? 0) / F; if (f > 2 && f < b.hit - 1 && (this.arcT = (this.arcT ?? 0) - dt) < 0) { this.arcT = .075; const p = rb.muzzle(b.gun, 'L'); this.weave([1, 2, 3].map(i => [rb.muzzle('pheu' + i, Math.random() < .5 ? 'L' : 'R'), p, .2, 0]), .1, true); } }   // gom sét: điện chạy từ đầu phễu về mũi khiên
    super.flyGuns(dt); for (const z of this.zaps) this.glow(z, dt);
  }
}
