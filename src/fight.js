// Chiến đấu: chuỗi đòn, né hoàn hảo, gạt đòn, choáng, liên kích, chiêu, tuyệt kỹ, máu.
// Số liệu của từng đòn nằm ở kits/<nhân vật>.js; đổi robot ở team.js; di chuyển và máy quay ở player.js; phản ứng của quái ở mobs.js.
import * as THREE from 'three';
import { HALF } from './material.js';
import { SOON } from './mobs.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), R = (a, b) => a + (b - a) * Math.random(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const F = 1 / 30;   // một khung hình của động tác
const WHOLE = new Set(['beam', 'whirl', 'dive', 'roar']);   // chiêu chiếm cả người: trong lúc đó không ra đòn khác được
const FW = [[1, .16, .08], [1, .62, .12], [.25, 1, .35], [.75, .25, 1], [.2, .75, 1], [1, .3, .6]];

export class Fighter {
  /** Nhận bộ chiêu và đặt lại từ đầu. */
  arm(kit) { this.kit = kit; this.energy = kit.energy.start; this.vang = 0; this.cd = { e: 0, r: 0, guard: 0 }; this.rage = 0; this.lockM = null; this.vital = 0; this.slow = 1; this.pair = 0; this.pairT = 0; for (const w of this.waves ?? []) this.fxScene.remove(w.m); this.missiles = []; this.waves = []; this.clean(); }
  /** Bỏ mọi thứ đang dở của người vừa đánh; thứ đã bay đi (pháo, lưỡi khí) thì vẫn bay tiếp. */
  clean() {
    this.atk = this.queue = this.state = this.C = this.stab = this.lunge = null;       // atk: đang ra đòn gì; queue: đòn bấm sớm, chờ tới lượt; state: chiêu chiếm cả người (WHOLE); stab: đang lao đâm
    this.queueT = 0; this.ci = 0; this.chainT = 0; this.held = 0; this.eT = null;
    this.evT = this.counterT = this.riposteT = this.dashT = this.guardT = 0;   // các khoảng thời gian đang mở: né hoàn hảo, phản kích, đánh trả, đòn lướt, gạt
    this.foeM = this.linkM = this.qte = null; this.beamMax = 0; this.H = this.kit.hold; this.D = this.kit.slam;
  }

  // ---------------------------------------------------------------- thời gian
  /** Chạy theo giờ thật, trước mọi thứ khác. Trả về tốc độ của cả phố: 1 là thường, nhỏ hơn là đang quay chậm. */
  clock(dt) {
    const q = this.qte; let k = 1; if (q) { if ((q.t -= dt) <= 0 || q.m.hp <= 0 || this.down > 0) this.qte = null; else k = .05; }
    if (this.vital > 0) { this.vital -= dt; k = Math.min(k, .16); } return this.slow = k < this.slow ? k : damp(this.slow, k, 10, dt);
  }
  /** Mỗi khung, theo giờ của robot. */
  tick(dt, on) {
    const K = this.kit; for (const c in this.cd) this.cd[c] = Math.max(0, this.cd[c] - dt); for (const t of ['evT', 'counterT', 'riposteT', 'dashT', 'guardT', 'pairT', 'queueT', 'rage']) this[t] = Math.max(0, this[t] - dt);
    this.energy = Math.min(K.energy.max, this.energy + K.energy.regen * dt); this.loud(K.vang.regen * dt); if (!this.atk && (this.chainT -= dt) < 0) this.ci = 0;
    if (this.lockM && (this.lockM.hp <= 0 || this.lockM.gone || this.lockM.p.distanceTo(this.pos) > 260)) this.lockM = this.mobs.pick(this.pos, this.level(), 90, -1);
    if (this.eT !== null) { if (!on || this.busy()) this.eT = null; else if (!this.key.KeyE) { this.eT = null; this.cast(true); } else if ((this.eT += dt) > K.hold.wait) { this.eT = null; this[K.hold.move](); } }
    if (this.atk === 'guard' && !this.guardT && this.robot.act?.name === this.kit.parry.clip) this.robot.act.rate = this.kit.parry.rate;   // chờ gạt mà đòn không tới: thu tay về ngay
    if (this.queue && !this.queueT) this.queue = null; if (this.queue && on && !this.atk && !this.busy() && !(this.dodge && this.dodge.t < .16)) this.next();
    if (this.key.M0 && on && (this.held += dt) > .22 && !this.qte && !this.queue && !this.atk) this.attack();   // giữ chuột thì đánh liên tục
  }
  busy() { return this.lock > 0 || this.down > 0 || WHOLE.has(this.state); }
  wait(what) { this.queue = what; this.queueT = .5; }
  next() { const q = this.queue; this.queue = null; if (q) this[q](); }
  /** Bỏ dở chiêu đang giữ (pháo, xoay) để né hoặc đổi người. */
  drop() { if (this.state === 'beam') { this.fx.beam.visible = false; this.sound.beam(false); } else if (this.state !== 'whirl') return; this.state = this.linkM = null; this.halt(); if (this.robot.act) this.robot.act.end = null; this.robot.stop(); }
  /** Bỏ đòn đang đánh. */
  halt() { this.atk = this.queue = this.lunge = this.stab = null; this.robot.saberT = 0; this.trail.want = 0; }

  // ---------------------------------------------------------------- thưởng
  loud(n) { this.vang = Math.min(this.kit.vang.max, this.vang + n); }
  charge(n) { this.loud(n * this.kit.vang.max / 300); }       // thưởng khi phá nhà, hạ quái
  gain(C, mk = 1) { if (!mk) return; this.energy = Math.min(this.kit.energy.max, this.energy + (C.energy ?? 0)); this.loud(C.vang ?? 0); }
  blow(C, dir, set) { return { dir, push: C.push, daze: C.daze, heavy: C.heavy, set }; }

  // ---------------------------------------------------------------- mục tiêu
  /** Con quái mà máy quay đang bám: do người chơi khoá, hoặc đang liên kích. */
  get focusOn() { const m = this.linkM ?? this.lockM; return m && m.hp > 0 ? m : null; }
  level() { const l = this.look(); l.y = Math.min(l.y, 0) * .4; return l.normalize(); }
  /** Chọn quái cho đòn đánh: con đang khoá, rồi con ở hướng đang bấm, rồi con đang đánh dở, rồi con trước mặt, cuối cùng là bất cứ con nào trong tầm, kể cả sau lưng. */
  target(range) { const near = m => m && m.hp > 0 && m.p.distanceTo(this.pos) - m.K.r < range, L = this.focusOn; if (near(L)) return L; const M = this.mobs, l = this.level(); return this.moving && M.pick(this.pos, this.wish, range, .5) || !(this.mouseT > 0) && near(this.soft) && this.soft || M.pick(this.pos, l, range, .4) || M.pick(this.pos, l, range, -1); }
  /** Nhớ con đang đánh nhau: máy quay giữ nó trong màn hình, đòn sau nhắm lại nó. */
  mark(m) { if (!m || m.hp <= 0) return; this.soft = m; this.softT = 4; }
  /** Chuột giữa hoặc Tab: khoá hay bỏ khoá. */
  lockOn() { this.lockM = this.lockM ? null : this.mobs.pick(this.pos, this.level(), 200, .3) ?? this.mobs.pick(this.pos, this.level(), 120, -1); this.sound.play('lock', .6); }

  // ---------------------------------------------------------------- đòn đánh
  /** Chuột trái. Cùng một nút, ra đòn gì là tuỳ lúc: phản kích, đánh trả, đòn lướt, hoặc nhịp kế của chuỗi. */
  attack() {
    const K = this.kit; if (this.qte) return this.pick(0); if (this.busy() || this.atk === 'skill') return this.wait('attack');
    if (this.counterT > 0) { this.counterT = 0; this.vital = Math.min(this.vital, .1); this.halt(); this.dodge = null; return this.strike(K.counter, this.foeM); }
    if (this.riposteT > 0) { this.riposteT = 0; this.halt(); return this.strike(K.riposte, this.foeM); }
    if (this.atk || this.dodge && this.dodge.t < .15) return this.wait('attack');
    if (this.dodge || this.dashT > 0 || this.fast && this.vel.length() > 50) { this.dodge = null; this.dashT = 0; this.ci = 0; return this.strike(K.dash); }
    const C = K.chain.hits[this.ci]; if (!this.target(C.reach) && this.target(K.dash.reach)) return this.strike(K.dash);   // quái đứng hơi xa: đòn lao tới, khỏi phải tự chạy lại gần
    this.ci = (this.ci + 1) % K.chain.hits.length; this.strike(C);
  }
  /** Ra một đòn theo số liệu C. foe: con phải đánh trúng; không có thì tự chọn. */
  strike(C, foe = null) {
    const G = this.rage > 0 && this.kit.ult.rage; if (G) C = { ...C, rate: C.rate * G.speed, dmg: C.dmg * G.dmg };
    const A = this.kit.arc, rb = this.robot, m = foe && foe.hp > 0 ? foe : this.target(C.reach), cut = C.type === 'cut', d = m ? m.p.clone().sub(this.pos) : this.look(), far = m ? Math.max(0, (this.ground ? Math.hypot(d.x, d.z) : d.length()) - m.K.r * m.s - (cut ? A.stand + (C.pierce ? 3 : 0) : 5)) : 0; this.mark(m);   // đang bay thì lao chéo xuống tận con quái, đánh xong rơi xuống đất đánh tiếp
    if (!this.ground && m && m.p.y < this.pos.y) this.fly = this.off = false;
    if (this.ground) d.y = 0; d.normalize(); this.face(d); this.atk = 'strike'; this.C = C; rb.saberT = cut ? 1 : 0; this.brk = null; if (C.safe) this.safe = Math.max(this.safe, C.safe);
    const lead = clamp((C.hit - C.from) * F / C.rate - .03, .07, .22); if (far > 1) this.lunge = { d: d.clone(), t: lead, v: Math.min(340, far / lead) };   // lao tới vừa kịp trước khung chạm
    else if (!m && !cut) { const h = this.city.ray(this.chest(), d, 34); this.lunge = { d: d.clone(), t: lead, v: h && !h.ground ? Math.max(0, (h.t - 7) / lead) : C.step }; }
    const marks = [[C.hit * F, () => this.impact(C, m, d)], [C.next * F, () => { this.atk = null; this.chainT = this.kit.chain.rest; this.next(); }]];
    if (cut) marks.push([C.on * F, () => { this.trail.clear(); this.trail.want = 1; this.sound.play(C.sound, 1); if (!m && this.ground) this.lunge = { d: this.fwd(), t: .1, v: C.step }; }], [C.off * F, () => { this.trail.want = 0; }]); else this.sound.play(C.sound, .8);
    rb.play(C.clip, { rate: C.rate, full: this.ground || !this.moving, twist: true, from: C.from * F, marks: marks.sort((a, b) => a[0] - b[0]), end: () => { if (this.C === C) this.atk = null; rb.saberT = 0; this.trail.want = 0; } });
  }
  /** Khung chạm của đòn. */
  impact(C, m, d) {
    const set = new Set(), live = m && m.hp > 0, A = this.kit.arc; let mk = 0, k = 0;
    if (C.type === 'cut') {
      const a = (live ? m.p.clone().setY(m.p.y + 1) : this.aim().p).sub(this.chest()).normalize(); this.face(a); mk = C.round ? this.mobs.hit(this.chest(), C.round, C.dmg, this.blow(C, null, set)) : this.mobs.hit(this.chest().addScaledVector(a, A.at), A.r, C.dmg, this.blow(C, a, set)); mk += this.sure(C, m, a, set);
      if (C.pierce) mk += this.skewer(C, a, set); if (C.round) k += this.mow(C.round); else if (C.wave !== false) this.launch(a, C, set); this.shake(C.slam ? .6 : .35); if (mk || k) { this.hit = C.stop ?? (C.heavy ? .09 : .045); this.sound.play(this.kit.thud, .7); } if (C.quake && this.ground) this.quake(this.pos.clone().addScaledVector(this.fwd(), 17), C, set);
      if (C.slam && this.ground) { const p = this.pos.clone().addScaledVector(this.fwd(), 15).setY(this.pos.y + 1); this.fx.ring(p, 20, .4, [12, 6, 2]); this.fx.dust(p, 6, 5, { up: 1.4, life: 2 }); this.sound.play('land', .6); }
    } else {
      const p = this.robot.at(C.bone).addScaledVector(d, 3.5); mk = this.mobs.hit(p, C.r + 1.5, C.dmg, this.blow(C, d, set)); mk += this.sure(C, m, d, set); k = this.dest.blast(p, C.r, { dir: d, force: 30, debris: 16, burn: .1 });
      this.fx.add(3, p, V(), .12, 5, 8, [13, 10, 6]); this.fx.sparks(p, 14, 42, [40, 22, 8]); this.fx.ring(V(p.x, this.pos.y, p.z), 22, .4, [1.2, 1.1, .9]);
      if (k || mk) { this.fx.add(4, p, V(), .3, 3, 20, [5, 4, 3]); this.hit = .06; this.shake(C.push > 60 ? .7 : .5); this.sound.play('punch', 1); if (k) { this.sound.play('crash', .9); this.sound.play('glass', .8); } this.charge(k * .22); } else { this.shake(.12); this.sound.play('punch', .4); this.props.blast(p, 13, 26); }
    }
    this.gain(C, mk);
  }
  /** Đã nhắm vào con nào và đứng sát thì chắc chắn trúng con đó. */
  sure(C, m, d, set) { if (!m || m.hp <= 0 || set.has(m) || this.mobs.gap(m, this.chest()) > this.kit.arc.sure) return 0; set.add(m); this.mobs.damage(m, C.dmg, d, C.push, C); return 1; }
  /** Lưỡi khí bay thẳng, cắt nhà và quái. set: những con đã trúng nhát chém gần, không ăn thêm lần nữa. o: đè lên số liệu lưỡi khí của robot (e: cắt được bao nhiêu ô nhà; w: nửa bề ngang; life: giây; rift: rạch nứt mặt đất). */
  launch(d, C, set, o = {}) { const W = { ...this.kit.wave, ...o }, m = this.fx.wave(W.col), p = this.chest().addScaledVector(d, 8); const right = V().crossVectors(d, UP).normalize(), up = V().crossVectors(right, d); const side = right.clone().applyAxisAngle(d, C.roll), nrm = V().crossVectors(side, d); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, nrm)).premultiply(new THREE.Quaternion().setFromAxisAngle(side, .62)); m.position.copy(p); this.waves.push({ ...W, m, p, d, side, right, t: 0, C, set, rd: 0 }); this.props.blast(p, 16, 14); }
  /** Mũi đao đâm xuyên thêm C.pierce mét trước mặt: trúng mọi con trên đường, thủng nhà. */
  skewer(C, d, set) { const a = this.chest().addScaledVector(d, 10), b = a.clone().addScaledVector(d, C.pierce), n = this.mobs.line(a, b, 5 + C.r, C.dmg, this.blow(C, d, set)); this.dest.slice(a.clone().setY(a.y - 5), a.clone().setY(a.y + 5), d, C.pierce, 4); this.fx.add(4, a, V(), .22, 3, 17, [4, 7, 12]); this.fx.add(3, a, V(), .1, 6, 9, [7, 11, 18]); this.fx.sparks(b, 12, 46, [22, 30, 44]); return n; }
  /** Lưỡi đao quét tròn quanh người: cắt mọi thứ trong bán kính r. Trả về số ô nhà bị cắt. */
  mow(r) { const c = this.chest(), a = V(), b = V(), d = V(); let n = 0; for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283, x = Math.sin(t), z = Math.cos(t); a.set(c.x + x * 6, c.y - 1, c.z + z * 6); b.set(c.x + x * r, c.y - 2.5, c.z + z * r); d.set(z, 0, -x); n += this.dest.slice(a, b, d, r * .5); } this.charge(n * .12); this.fx.ring(this.pos, r * 1.2, .35, [2.4, 3.4, 5]); if (this.ground) this.fx.dust(this.pos.clone(), r * .6, 7, { up: 1.2, life: 2.2, sp: 2, a: .6 }); this.props.blast(this.pos.clone().setY(this.pos.y + 2), r, 26); return n; }
  /** Đao nện xuống đất: nứt, đất đá bắn lên, quái đứng gần cũng lãnh một nửa. */
  quake(p, C, set) {
    const r = C.quake, y = this.pos.y; p.y = y + 1; this.fx.ring(p, r * 1.2, .5, [9, 8, 6]); this.fx.ring(p, r * .7, .3, [18, 15, 10]); this.fx.dust(p, r * .5, 10, { up: 4, life: 3.4, sp: 1.6 }); this.fx.sparks(p, 18, 40, [46, 26, 9]); if (y < 1) { this.fx.crater(p.x, p.z, r * .62); for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283; this.props.body('chunk_' + (1 + i % 6), V(p.x + Math.cos(a) * R(2, 7), y + 1.5, p.z + Math.sin(a) * R(2, 7)), V(Math.cos(a) * R(5, 18), R(12, 32), Math.sin(a) * R(5, 18)), null, R(.8, 2.4), 6, { life: R(12, 26) }); } }
    this.props.blast(p, r, 26); this.charge(this.dest.blast(p.clone().setY(y + 5), 9, { dir: this.fwd(), force: 26, debris: 8, props: false }) * .15); this.after.push([.3, () => this.mobs.hit(p, r, C.dmg * .5, { falloff: true, push: 60, daze: C.daze * .5, set })]); /* đất rung lan sau lưỡi chẻ một nhịp: con nào đã ăn trọn nhát chém thì thôi */ this.shake(.75); this.sound.play('land', .9); this.sound.play('boom', .55);
  }

  // ---------------------------------------------------------------- né hoàn hảo, gạt đòn
  /** Né sát lúc quái đánh tới: cả phố chậm lại, chuột trái để phản kích. */
  perfect(m, eta = 0) {
    if (this.vital > 0) return; const D = this.kit.dodge; this.evT = 0; this.vital = D.vital; this.counterT = D.counter; this.foeM = m ?? this.target(120); this.mark(this.foeM); if (m) m.warnT = 0; this.safe = Math.max(this.safe, D.vital + eta + .5); this.gain(D); this.mobs.breathe(1.6);
    this.sound.play('perfect', 1); this.fx.ring(this.pos, 26, .5, [3, 7, 16]); this.note?.('Né hoàn hảo', 'xanh');
  }
  /** Giơ vũ khí chờ gạt. Quái còn đang lấy đà thì thế giơ kéo dài vừa tới lúc đòn chạm. Chớp vàng thì gạt được, chớp đỏ thì phải né. */
  guard() {
    if (this.qte || this.cd.guard > 0) return; if (this.busy()) return this.wait('guard'); const K = this.kit.parry, th = this.mobs.threat(this); this.halt(); this.dodge = this.brk = null; this.cd.guard = K.cd; this.atk = 'guard'; if (th && !th.red && th.t < .16) return this.parried(th.m);
    const wait = th && !th.red && th.t < SOON ? th.t : 0; this.guardT = wait ? wait + .2 : K.window; if (wait) this.mark(th.m); this.sound.play('swing', .7); this.robot.play(K.clip, { rate: wait ? Math.min(K.rate, (K.hit - 2) * F / wait) : K.rate, full: this.ground || !this.moving, twist: true, from: F, marks: [[14 * F, () => { this.atk = null; this.next(); }]] });
  }
  parried(m) {
    const K = this.kit.parry, d = m.p.clone().sub(this.pos).setY(0), far = Math.max(0, d.length() - m.K.r * m.s - 7); d.normalize(); this.face(d); this.atk = 'guard'; this.guardT = 0; this.safe = Math.max(this.safe, .9); this.mobs.repel(m, d, K.daze); if (far > 2) this.lunge = { d: d.clone(), t: .07, v: Math.min(260, far / .07) };
    const now = this.robot.act?.name === K.clip ? this.robot.act.t / F : 0; this.mark(m); this.robot.play(K.clip, { rate: K.rate, full: this.ground || !this.moving, twist: true, from: clamp(now, K.hit - 2, K.hit - .7) * F, marks: [[K.hit * F, () => {
      const p = K.spark === 'blade' ? this.robot.edge(1).addScaledVector(d, 1.5) : this.robot.at(K.spark).addScaledVector(d, 3); this.fx.add(3, p, V(), .12, 4, 7, [18, 13, 5]); this.fx.add(4, p, V(), .3, 3, 15, [7, 5, 2]); this.fx.sparks(p, 34, 62, [50, 34, 10]); this.fx.flash(p, [1, .75, .3], 1500, .16); this.sound.play('parry', 1); this.hit = .1; this.shake(.6); this.gain(K); if (K.spark === 'blade') this.sound.play('chat', .6); this.riposteT = 1.3; this.foeM = m; this.note?.('Gạt đòn', 'vang'); this.atk = null; this.next();
    }]] });
  }

  // ---------------------------------------------------------------- liên kích
  /** Đòn nặng trúng quái đang choáng: cả phố khựng lại chờ chọn chiêu. */
  openLink(m) { if (this.qte || this.state || this.down > 0 || m.links <= 0) return; m.links--; this.qte = { m, t: this.kit.link.time }; this.sound.play('link', 1); }
  pick(i) {
    const q = this.qte, K = this.kit.link, p = K.picks[i]; if (!q || !p || q.t > K.time - .2) return; this.qte = null; this.halt(); this.dodge = null; this.gain(K); this.safe = Math.max(this.safe, 2.6); this.linkM = q.m; this.face(q.m.p.clone().sub(this.pos)); this.note?.('Liên kích: ' + p.name, 'vang');
    this[p.move]({ ...(p.move === 'slam' ? this.kit.slam : this.kit.hold), ...p, link: q.m });
  }

  // ---------------------------------------------------------------- chiêu
  /** E: đủ năng lượng thì chờ xem là bấm hay giữ, không đủ thì ra bản thường ngay. */
  special() { if (this.qte) return; if (this.busy()) return this.wait('special'); if (this.energy >= this.kit.energy.ex) this.eT = 0; else this.cast(false); }
  /** Bấm E. ex: bản cường hoá. Cách ra chiêu do C.move chọn. */
  cast(ex) {
    if (this.busy() || this.atk === 'skill' || !ex && this.cd.e > 0) return; const C = ex ? this.kit.ex : this.kit.special; this.safe = Math.max(this.safe, C.safe ?? 0); if (ex) { this.energy -= this.kit.energy.ex; this.sound.play('ex', 1); this.fx.ring(this.pos, 30, .5, [16, 8, 2]); } else this.cd.e = C.cd;
    this.halt(); this.atk = 'skill'; this[C.move](C, ex);
  }
  /** Trả tiền cho chiêu giữ E. Liên kích gọi thì miễn phí. */
  pay(o) { if (o.link) return true; if (this.busy() || this.energy < this.kit.energy.ex) return false; this.energy -= this.kit.energy.ex; return true; }
  /** Pháo hoa bay lên rồi tự tìm quái. */
  rockets(C, ex) {
    this.face(this.look()); const l = this.look(), lock = this.focusOn, near = this.mobs.alive.filter(m => { const d = m.p.clone().sub(this.pos), L = d.length(); return m === lock || L < 170 && d.dot(l) > L * .1; }).sort((a, b) => (b === lock) - (a === lock) || a.p.distanceTo(this.pos) - b.p.distanceTo(this.pos));
    const shot = i => () => { for (let k = 0; k < 4; k++) { const mob = near.length && (k < 3 || near.length > 3 || !ex) ? near[(i * 4 + k) % near.length] : null, a = this.aim(560, .012 + .035 * (k + i * .7)), p = this.robot.at('backpack', 0, 0, 0).add(V(R(-3, 3), 4, R(-3, 3))), r = V().crossVectors(this.fwd(), UP); this.missiles.push({ C, p, v: V(0, 62, 0).addScaledVector(r, (k - 1.5) * 26 + R(-6, 6)).addScaledVector(this.fwd(), R(-12, 14)), to: a.p, mob, t: 0, col: FW[(i * 4 + k) % 6] }); this.fx.add(1, p, V(R(-6, 6), -8, R(-6, 6)), .5, 1.5, 5, [.5, .48, .45], { drag: 2 }); } this.sound.play('missile', .8); this.shake(.2); };
    const marks = []; for (let i = 0; i < C.volleys; i++) marks.push([.33 + i * .135, shot(i)]); marks.push([.33 + C.volleys * .135 + .08, () => { this.atk = null; this.next(); }]);
    this.robot.play('Missile', { rate: ex ? 1.25 : 1.6, full: this.ground || !this.moving, twist: true, marks });
  }
  /** Lao đâm: phóng cả người theo mũi đao. C.times cú nối nhau, mỗi cú nhắm con chưa trúng gần nhất; C.through thì xuyên qua luôn rồi quay lại. */
  rush(C, ex, left = C.times, seen = new Set()) {
    const l = this.look(), G = this.rage > 0 && this.kit.ult.rage, dmg = C.dmg * (G ? G.dmg : 1), L = m => m.p.distanceTo(this.pos), near = this.mobs.alive.filter(m => L(m) - m.K.r * m.s < C.far + 14 && (left < C.times || m === this.focusOn || m.p.clone().sub(this.pos).dot(l) > L(m) * .35)).sort((a, b) => seen.has(a) - seen.has(b) || (b === this.focusOn) - (a === this.focusOn) || L(a) - L(b)), m = near[0], d = m ? m.p.clone().sub(this.pos) : l; if (this.ground) d.y = 0; const far = m ? Math.max(4, Math.hypot(d.x, d.z) + (C.through ? m.K.r * m.s + 13 : -m.K.r * m.s - this.kit.arc.stand - 2)) : C.far * .85; d.normalize(); if (m) seen.add(m);
    const t = 8 * F / C.rate, set = new Set(), o = { ...C, dmg }; this.face(d); this.brk = null;
    this.robot.play('Thrust', { rate: C.rate, full: true, from: (left < C.times ? 3 : 1) * F, marks: [
      [7 * F, () => { this.lunge = { d: d.clone(), t, v: Math.min(420, far / t) }; this.stab = { C: o, d, set, a: this.chest(), n: 0 }; this.trail.clear(); this.trail.want = 1; this.sound.play('dao', 1); this.sound.play('jet', .7); this.burst({ d, s: 0, air: !this.ground }); }],
      [15 * F, () => { const mk = this.stab ? this.stab.n : 0; this.stab = null; this.trail.want = 0; const n = (C.pierce ? this.skewer(o, d, set) : 0) + this.sure(o, m, d, set) + mk; this.shake(.45); if (n) { this.hit = left > 1 ? .05 : .1; this.sound.play('chat', .9); this.gain(C); } if (this.ground) this.fx.dust(this.pos.clone(), 7, 6, { up: 1.2, life: 2 }); }],
      [(left > 1 ? 17 : 24) * F, () => { if (left > 1 && !(this.down > 0)) this.rush(C, ex, left - 1, seen); else { this.atk = null; this.next(); } }]], end: () => { if (this.atk === 'skill') this.atk = null; this.trail.want = 0; } });
  }
  /** Mỗi khung trong lúc lao: đâm thủng nhà và quái dọc đường. */
  stabStep() { const o = this.stab, b = this.chest().addScaledVector(o.d, 9); o.n += this.mobs.line(o.a, b, 8 + o.C.r, o.C.dmg, this.blow(o.C, o.d, o.set)); const k = this.dest.blast(b, 11, { dir: o.d, force: 32, debris: 5, burn: 0, dust: .5 }); if (k) { this.sound.play('crash', .8); this.charge(k * .15); this.shake(.12); } o.a.copy(b); for (const p of [this.robot.vent('de', 'L'), this.robot.vent('de', 'R')]) this.fx.add(3, p, this.vel.clone().multiplyScalar(.3), .09, 2, .8, [8, 14, 32]); }
  /** Cuồng phong: giữ E, người và đao xoay tít, vừa xoay vừa đi. Buông E, hoặc hết giờ, thì theo đà mà đứng lại. */
  whirl(W = this.kit.hold) {
    if (!this.pay(W)) return; this.halt(); this.dodge = this.brk = null; this.H = W; this.state = 'whirl'; this.whirlT = this.cutT = this.spinT = 0; this.meetT = this.robot.meet('Whirl', W.end.clip, W.end.from); this.trail.clear(); this.trail.want = 1; this.sound.play('charge', .6); this.fx.ring(this.pos, 30, .5, [3, 6, 12]); this.robot.play('Whirl', { rate: W.rate, full: true, loop: true });
  }
  whirlStep(dt) {
    const W = this.H, G = this.rage > 0 ? this.kit.ult.rage.dmg : 1, p = this.robot.edge(1.35), act = this.robot.act; this.whirlT += dt; if (this.ground) { if (Math.random() < dt * 40) { const a = Math.random() * 6.283; this.fx.dust(V(this.pos.x + Math.cos(a) * 9, this.pos.y + 1, this.pos.z + Math.sin(a) * 9), 5, 1, { up: 3, life: 2, a: .5 }); } } for (const s of 'LR') this.fx.add(3, this.robot.vent('de', s), V(0, -30, 0), .1, 2.6, 1, [8, 14, 32]);
    if ((this.spinT -= dt) < 0) { this.spinT = act.c.d / W.rate; this.sound.play('dao', .8); this.shake(.12); }
    if ((this.cutT -= dt) < 0) { this.cutT = W.every; const c = this.chest(), mk = this.mobs.hit(c, W.r, W.dmg * G, { push: W.push, daze: W.daze, heavy: W.heavy && !W.link }), k = this.dest.blast(p, 7.5, { force: 26, debris: 4, burn: 0, dust: .4 }); if (mk) { this.loud(7); this.sound.play('chat', .4); this.fx.sparks(p, 7, 44, [30, 34, 44]); this.hit = Math.max(this.hit, .02); } if (k) { this.charge(k * .12); this.sound.play('crash', .6); } this.props.blast(c.setY(this.pos.y + 3), W.r * .8, 22); }
    const done = this.whirlT > W.time || !W.link && !this.key.KeyE && this.whirlT > W.least; if (done && Math.abs(act.t - this.meetT) < dt * W.rate * .75 || this.whirlT > W.time + .6) this.unwind(W);
  }
  /** Rời vòng xoay đúng lúc hông khớp với khung quét tới cùng của nhát chém xoay, để người chậm dần rồi đứng lại chứ không khựng. */
  unwind(W) { const E = W.end; this.state = null; this.linkM = null; this.atk = 'strike'; this.C = W; this.robot.play(E.clip, { rate: E.rate, full: true, twist: true, from: E.from * F, marks: [[E.off * F, () => { this.trail.want = 0; }], [E.next * F, () => { this.atk = null; this.next(); }]], end: () => { if (this.C === W) this.atk = null; } }); }
  /** Pháo: giữ E, hoặc do liên kích gọi (B.link). */
  beam(B = this.kit.hold) {
    if (!this.pay(B)) return; this.halt(); this.dodge = null; this.H = B; this.tint([1, .32, .06], [90, 62, 34]); this.state = 'beam'; this.beamT = -.62; this.beamMax = B.time; this.sound.play('charge', 1); this.robot.play('Charge', { rate: B.link ? 1.9 : 1.3, full: true, tail: .02, end: () => { this.robot.play('Beam', { rate: 1, full: true, loop: true }); this.beamT = 0; this.sound.beam(true); this.shake(.7); } }); }
  beamStep(dt) {
    const d = this.look(), a = this.aim(650); this.yaw += wrap(Math.atan2(d.x, d.z) - this.yaw) * (1 - Math.exp(-14 * dt)); const f = this.fwd(), B = this.fx.beam.material.uniforms; if (this.beamT < 0) { const c = this.robot.at('hand_R').lerp(this.robot.at('hand_L'), .5); this.fx.add(3, c, V(), .1, 3, 5, [30, 13, 3]); if (Math.random() < .8) { const o = V().randomDirection().multiplyScalar(12); this.fx.add(2, c.clone().add(o), o.multiplyScalar(-4.5), .22, .16, .05, [40, 20, 6], { g: 0, drag: .1, a: 0 }); } return; }
    this.beamT += dt; const o = this.robot.at('hand_R').lerp(this.robot.at('hand_L'), .5).addScaledVector(f, 2.6), dir = a.p.clone().sub(o), L = dir.length(); dir.normalize(); const reach = Math.min(L, this.beamT * 900), end = o.clone().addScaledVector(dir, reach); this.fx.beam.visible = true; B.A.value.copy(o); B.B.value.copy(end); const out = clamp((this.beamMax - this.beamT) / .2, 0, 1); B.w.value = 9 * Math.min(1, this.beamT * 9) * out * (1 + .07 * Math.sin(this.beamT * 90)); this.fx.add(3, o, V(), .06, 8, 9, [14, 6, 1.6]); this.vel.addScaledVector(dir, -20 * dt); this.fx.shake = Math.max(this.fx.shake, .3);
    this.fx.flash(o.clone().addScaledVector(dir, 6), [1, .45, .15], 7000, .1); if ((this.mt = (this.mt ?? 0) - dt) < 0) { this.mt = .08; const mk = this.mobs.line(o, end, 6, this.H.dmg, { dir, push: 12, daze: this.H.daze, heavy: this.H.heavy && !this.H.link }); if (mk) { this.loud(5); this.fx.sparks(end, 6, 44, [48, 22, 6]); } } this.beamN = (this.beamN ?? 0) - dt; if (this.beamN < 0 && reach >= L - 1 && a.hit) { this.beamN = .05; const p = end.clone().addScaledVector(dir, 2), k = this.dest.blast(p, 9, { dir, force: 24, debris: 5, burn: 1, dust: .35 }); this.charge(k * .12); this.fx.add(1, end, dir.clone().multiplyScalar(-9).add(V(R(-9, 9), R(2, 12), R(-9, 9))), .8, 4, 11, [.08, .07, .06], { g: 5, drag: 2, spin: R(-1, 1) }); this.fx.sparks(end, 7, 48, [48, 22, 6]); this.fx.add(3, end, V(), .12, 16, 20, [18, 7, 2]); this.sound.play('hitbeam', .5); if (k) this.sound.play('crash', .7); if (Math.random() < .035) this.fx.fire(end, R(14, 30), 4); }
    if (this.beamT > this.beamMax || !this.H.link && !this.key.KeyE && this.beamT > .9 && this.beamMax > this.beamT + .2) { if (this.beamT <= this.beamMax) { this.beamMax = this.beamT + .2; return; } this.fx.beam.visible = false; this.state = null; this.sound.beam(false); this.robot.act?.name === 'Beam' && this.robot.stop(); this.lock = .15; this.linkM = null; } }
  /** Giáng thế: R, hoặc do liên kích gọi (D.link). */
  slam(D = this.kit.slam) {
    if (!D.link) { if (this.qte || this.cd.r > 0) return; if (this.busy()) return this.wait('slam'); } if (!D.link) this.cd.r = D.cd; this.halt(); this.dodge = this.brk = null; this.D = D; this.state = 'dive'; this.diveT = this.pos.y - this.city.floor(this.pos.x, this.pos.y, this.pos.z) > 24 ? 0 : -.42; if (this.diveT < 0) { this.vel.set(0, 92, 0); this.robot.play('Jump', { rate: 1.6, full: true, from: .2 }); this.fx.dust(this.pos.clone(), 9, 9, { up: 2, life: 3 }); this.sound.play('jet', 1); } this.ground = false; this.fly = false;
    const h = (D.link ? D.link.p.clone() : this.aim(420).p).sub(this.pos); h.y = 0; const m = Math.max(D.link ? 80 : 30, this.pos.y) * 1.25; if (h.length() > m) h.setLength(m); this.diveTo = this.pos.clone().add(h).setY(0); this.diveTo.x = clamp(this.diveTo.x, -HALF + 14, HALF - 14); this.diveTo.z = clamp(this.diveTo.z, -HALF + 14, HALF - 14); }
  diveStep(dt) {
    this.diveT += dt; if (this.diveT < 0) { this.vel.y -= 150 * dt; return; } if (this.robot.act?.name !== 'Dive') { this.robot.play('Dive', { full: true, loop: true }); this.sound.play('dive', 1); } const d = this.diveTo.clone().sub(this.pos); if (d.lengthSq() > 1) this.face(d, .3); d.y = Math.min(d.y, -6); d.normalize(); this.vel.copy(d).multiplyScalar(175); const p = this.pos.clone().addScaledVector(d, 5); p.y += 3; const k = this.dest.blast(p, 8.5, { dir: V(d.x, 0, d.z), force: 20, debris: 5, props: false, dust: .5 }); if (k) { this.sound.play('crash', 1); this.shake(.4); this.charge(k * .1); } for (let i = 0; i < 3; i++) this.fx.add(1, this.chest().add(V(R(-3, 3), R(-3, 6), R(-3, 3))), V(), .45, 4, 7, [.1, .08, .06], { drag: 1 });
    if (this.pos.y < 1.6) { this.pos.y = this.city.onWalk(this.pos.x, this.pos.z) ? .2 : 0; this.vel.set(0, 0, 0); this.ground = true; this.state = null; this.lock = .5; this.robot.play('Slam', { rate: 1.15, full: true }); this.shock(this.pos.clone(), 78); this.linkM = null; } }
  shock(p, r) { const c = p.clone().setY(2), f = this.fx; f.boom(c.clone().setY(4), 13, { smoke: .6 }); f.surge(p, 14, 40, 1.1); f.ring(p, r * 1.25, .9, [16, 9, 4]); f.ring(p, r * .8, .6, [30, 18, 8]); f.crater(p.x, p.z, 30); this.dest.block(p.x, p.z, 10); this.shake(1.5); this.sound.play('land', 1.2); this.sound.play('boom', 1.2); this.hit = .1; for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, q = V(p.x + Math.cos(a) * R(3, 12), 1.5, p.z + Math.sin(a) * R(3, 12)); this.props.body('chunk_' + (1 + i % 6), q, V(Math.cos(a) * R(6, 26), R(14, 44), Math.sin(a) * R(6, 26)), null, R(1, 3.4), 7, { life: R(18, 40) }); } this.props.blast(c, r * .62, 34); if (this.mobs.hit(p, r * .62, this.D.dmg, { falloff: true, push: 110, daze: this.D.daze, heavy: this.D.heavy && !this.D.link })) this.loud(70);
    for (const b of this.city.around(p.x, p.z, r)) { const q = V(clamp(p.x, b.x, b.x + b.sx), 4, clamp(p.z, b.z, b.z + b.sz)), d = Math.hypot(q.x - p.x, q.z - p.z); if (d > r) continue; this.after.push([d / 150, () => { const dir = V(b.x + b.sx / 2 - p.x, 0, b.z + b.sz / 2 - p.z).normalize(), k = this.dest.blast(q.addScaledVector(dir, 3), 6 + 10 * (1 - d / r), { dir: dir.clone().negate(), force: 22, debris: 8, props: false, hint: dir }); this.charge(k * .12); if (k) this.sound.play('crash', .8); }]); } }
  /** Q: tuyệt kỹ, cần đầy độ vang. */
  ultimate() {
    const U = this.kit.ult; if (this.qte || this.vang < this.kit.vang.max) return; if (this.busy()) return this.wait('ultimate'); this.vang = 0; this.halt(); this.dodge = this.brk = null; this.state = 'roar'; this.safe = Math.max(this.safe, U.safe); this.face(this.look()); this.sound.play('charge', 1); this[U.move](U);
  }
  /** Gầm: sóng âm lan ra bốn phía, càng xa càng nhẹ. */
  howl(U) {
    this.robot.play('Roar', { rate: 1, full: true, marks: [[.5, () => { this.sound.play('roar', 1.2); this.shake(1.3); const p = this.pos.clone(), r = 190; for (let i = 0; i < 4; i++) this.after.push([i * .16, () => { this.fx.ring(p, r * 1.3, 1.5, [14, 6, 1.8]); this.fx.add(3, this.robot.at('head'), V(), .3, 16, 28, [3.2, 1.4, .4]); }]); this.fx.surge(p, 12, 30, 1.6); this.post.final.flash.value = .2;
      for (const b of this.city.around(p.x, p.z, r)) { const q = V(clamp(p.x, b.x, b.x + b.sx), 0, clamp(p.z, b.z, b.z + b.sz)), d = Math.hypot(q.x - p.x, q.z - p.z), dir = V(b.x + b.sx / 2 - p.x, 0, b.z + b.sz / 2 - p.z).normalize(); if (d < r) this.after.push([.05 + d / 130, () => { const top = b.h, n = 1 + Math.min(2, Math.floor(top / 50)); for (let i = 0; i < n; i++) this.dest.blast(V(q.x + dir.x * 2 + R(-6, 6), i ? top * (.2 + .3 * i) * R(.8, 1.1) : R(5, 9), q.z + dir.z * 2 + R(-6, 6)), (i ? 9 : 15) * (1.15 - .5 * d / r), { dir, force: 30, debris: 5, props: false, dust: .6 }); this.sound.play('crash', .8); }]); } this.after.push([.3, () => this.props.blast(p.clone().setY(2), 90, 36)]); for (const q of [35, 80, 130]) this.after.push([.05 + q / 130, () => this.mobs.hit(p, q, U.dmg, { falloff: true, push: 80, daze: U.daze })]); }]], end: () => { this.state = null; } }); }

  /** Khai thiên: giơ đao gom lửa rồi bổ xuống, một lưỡi khí khổng lồ chẻ dọc con phố. Xong thì nổi cuồng ít giây. */
  cleave(U) {
    const foe = this.target(U.reach), turn = () => { if (foe?.hp > 0) { const d = foe.p.clone().sub(this.pos); if (this.ground) d.y = 0; this.face(d.normalize()); return d; } return this.ground ? this.fwd() : this.look(); }; turn();   // ngắm con đang khoá hoặc con trước mặt, ngắm lại lúc bổ xuống
    this.robot.play('Cleave', { rate: U.rate, full: true, marks: [[9 * F, () => { this.sound.play('dao', 1); this.shake(.3); this.fx.ring(this.pos, 40, .6, [3, 6, 12]); }], [15 * F, () => { this.gather = 1; }], [(U.hit - 7) * F, () => { turn(); this.sound.play('dao', 1.3); this.trail.clear(); this.trail.want = 1; this.trailK = 2.6; }],
      [U.hit * F, () => {
        const d = turn(), set = new Set(), p = this.pos.clone().addScaledVector(d, 18); this.launch(d, U, set, { w: U.w, e: 4000, life: 1.7, rift: this.ground, col: [.6, .8, 1] }); this.mobs.hit(p.clone().setY(p.y + 6), 26, U.dmg, this.blow(U, d, set)); if (this.ground) this.quake(p, { quake: 46, dmg: U.dmg * .4, daze: 20 }, set); this.post.final.flash.value = .28; this.hit = U.stop; this.shake(1.5); this.sound.play('boom', 1.2); this.sound.play('chat', 1); this.sound.play('crack', 1);
        this.rage = U.rage.time; this.note?.(U.rage.name, 'do');
      }], [(U.hit + 6) * F, () => { this.trail.want = 0; this.gather = 0; this.fx.beam.visible = false; }], [U.next * F, () => { this.trailK = 1; this.state = null; if (this.robot.act) this.robot.act.twist = true; this.next(); }]], end: () => { this.trailK = 1; if (this.state === 'roar') this.state = null; } });
  }
  /** Đang giơ đao: khí tụ dần thành một lưỡi sáng bọc ngoài đao; lúc bổ thì lưỡi sáng dài vọt ra. */
  gatherStep(dt) {
    this.gather += dt * 2.2; const g = Math.min(3, this.gather), big = this.trailK > 1, B = this.tint([.45, .75, 1.3], [60, 74, 96]); this.gatherW = big ? damp(this.gatherW, 6, 14, dt) : 1 + g; this.gatherL = big ? damp(this.gatherL, this.trailK, 20, dt) : 1.1 + g * .12; this.fx.beam.visible = true; B.A.value.copy(this.robot.edge(.35)); B.B.value.copy(this.robot.edge(1.62 * this.gatherL)); B.w.value = this.gatherW;
    this.fx.shake = Math.max(this.fx.shake, .1 * g); if (!big) for (let i = 0; i < 4; i++) { const p = this.robot.edge(R(.4, 1.62)), o = V().randomDirection().multiplyScalar(R(12, 24)); this.fx.add(2, p.clone().add(o), o.multiplyScalar(-4), .24, .24, .05, [16, 26, 44], { g: 0, drag: .1, a: 0 }); } if (this.ground && Math.random() < dt * 24) this.fx.dust(this.pos.clone(), 10, 1, { up: 5, life: 2, a: .5 });
  }
  /** Màu của tia sáng (quầng, lõi). */
  tint(col, core) { const u = this.fx.beam.material.uniforms; u.col.value.set(...col); u.core.value.set(...core); return u; }

  // ---------------------------------------------------------------- máu
  /** Quái đánh trúng. from: chỗ đòn tới; m: con quái; red: đòn chớp đỏ, không gạt được. Trả về true nếu đòn có chạm (trúng hoặc bị gạt), không thì là đã né. */
  hurt(n, from, m = null, red = false) {
    if (this.down > 0 || this.hp <= 0 || this.state === 'dive' || this.state === 'roar') return;   // đang bổ xuống hay tung tuyệt kỹ thì không né được, nên cũng không mất máu
    if (this.evT > 0) return this.perfect(m); if (this.guardT > 0 && !red && m) { this.parried(m); return true; } if (this.safe > 0) return;
    if (this.state === 'whirl') n *= .25; if (this.guardT > 0) n *= .5; this.hp -= n; this.safe = 1.1; this.calm = 0; this.mobs.breathe(1.8); this.post.final.hurt.value = Math.min(1, this.post.final.hurt.value + .35 + n * .025); this.shake(.35 + n * .02); const d = V(this.pos.x - from.x, 0, this.pos.z - from.z).normalize(); if (!this.lunge && this.state !== 'whirl') { this.vel.x += d.x * (8 + n * .6); this.vel.z += d.z * (8 + n * .6); } const p = this.chest().addScaledVector(d, -4); this.fx.sparks(p, 16, 34, [40, 20, 6]); this.fx.add(3, p, V(), .12, 5, 9, [14, 6, 2]); this.sound.play('hurt', .9); if (this.hp <= 0) this.fall(); return true; }
  /** Hết máu: gục 2,6 giây rồi đứng dậy, sóng chấn động hất quái ra. */
  fall() { this.hp = 0; this.down = 2.6; this.halt(); this.rage = this.gather = 0; this.trailK = 1; this.fx.beam.visible = false; this.qte = this.eT = this.linkM = null; this.vital = 0; if (this.state === 'beam') this.sound.beam(false); this.state = null; this.fly = false; this.off = !this.ground; this.tap = null; this.robot.play('Slam', { rate: .45, full: true, from: .3, tail: .05 }); this.fx.boom(this.chest(), 7, { smoke: 1 }); this.shake(1); this.sound.play('cut', 1); this.sound.play('boom', .8); this.onDown?.(); }
  rise() { this.down = 0; this.mobs.breathe(3.5); this.hp = 100; this.safe = 2; this.calm = 9; this.robot.stop(); this.fx.ring(this.pos, 70, .7, [16, 9, 3]); this.fx.surge(this.pos, 10, 14, .8); this.mobs.hit(this.pos, 45, 90, { falloff: true, push: 120 }); this.shake(.7); this.sound.play('charge', .8); this.sound.play('land', 1); this.onRise?.(); }

  // ---------------------------------------------------------------- thứ đang bay
  fly2(dt) { // lưỡi chém và pháo hoa đang bay
    for (let i = this.waves.length - 1; i >= 0; i--) { const w = this.waves[i], L = 205 * dt; w.t += dt; const wd = w.w * Math.min(1, .35 + w.t * 5); const a = w.p.clone().addScaledVector(w.side, -wd), b = w.p.clone().addScaledVector(w.side, wd), cut = o => this.dest.slice(o ? a.clone().addScaledVector(w.right, o) : a, o ? b.clone().addScaledVector(w.right, o) : b, w.d, L + 2), n = cut(0) + (w.rift ? cut(-4) + cut(4) : 0), mk = this.mobs.line(a, b, L * .5 + w.C.r, w.C.dmg, this.blow(w.C, w.d, w.set)); this.gain(w.C, mk); w.e -= n; this.charge(n * .16); if (n) { this.sound.play('crash', .8); this.sound.play('glass', .7); this.shake(.1, w.p); } w.p.addScaledVector(w.d, L); w.m.scale.setScalar(wd * 1.5); w.m.position.copy(w.p).addScaledVector(V(0, 1, 0).applyQuaternion(w.m.quaternion), -wd * 1.1); for (let q = 0; q < 3; q++) this.fx.add(2, w.p.clone().addScaledVector(w.side, R(-wd, wd)), w.d.clone().multiplyScalar(R(20, 90)).add(V(R(-8, 8), R(-4, 12), R(-8, 8))), R(.4, .9), .22, .06, w.col.map(x => x * 34), { g: -14, a: 0 }); if (w.rift && (w.rd -= L) < 0) { w.rd = 13; const q = w.p.clone().setY(1.5); this.fx.crater(q.x, q.z, 17); this.fx.dust(q, 8, 4, { up: 7, life: 3 }); this.fx.sparks(q, 8, 44, [46, 26, 9]); this.props.blast(q, 17, 34); this.shake(.25, q); this.sound.play('crash', .6); for (let q2 = 0; q2 < 2; q2++) this.props.body('chunk_' + (1 + (Math.random() * 6 | 0)), q.clone(), V(R(-14, 14), R(16, 40), R(-14, 14)), null, R(1, 3), 6, { life: R(12, 26) }); } const out = clamp((w.life - w.t) / .25, 0, 1) * clamp(w.e / 40, 0, 1); w.m.material.uniforms.k.value = out; this.fx.add(3, w.p, V(), .1, 9, 12, w.col.map(x => x * 9)); if (out <= 0 || w.p.y < 0) { this.fxScene.remove(w.m); w.m.material.dispose(); this.waves.splice(i, 1); } }
    for (let i = this.missiles.length - 1; i >= 0; i--) { const m = this.missiles[i]; m.t += dt; if (m.mob) { if (m.mob.hp > 0) m.to.copy(m.mob.p); else m.mob = null; } const d = m.to.clone().sub(m.p), L = d.length(); if (m.t > .32) { d.normalize(); const s = 70 + m.t * 150; m.v.lerp(d.multiplyScalar(s), 1 - Math.exp(-(2.5 + m.t * 9) * dt)); } m.p.addScaledVector(m.v, dt); const c = m.col; this.fx.add(3, m.p, V(), .1, 3.4, 2, c.map(x => x * 13 + 1)); m.s = (m.s ?? 0) + dt; if (m.s > .022) { m.s = 0; this.fx.add(0, m.p, V(R(-1, 1), R(-1, 1), R(-1, 1)), R(1.2, 2), .7, 2.8, [.6, .58, .55], { drag: 1, a: .5 }); this.fx.add(2, m.p, V().randomDirection().multiplyScalar(9), .5, .12, .04, c.map(x => x * 30 + 3), { g: -9, a: 0 }); }
      if (L < 7 || m.t > .5 && this.city.cellAt(m.p.x, m.p.y, m.p.z) || m.p.y < .5 || m.t > 5) { this.missiles.splice(i, 1); const p = m.p.clone(); p.y = Math.max(1, p.y); if (this.mobs.hit(p, 11, m.C.dmg, { falloff: true, push: 30, daze: m.C.daze, heavy: m.C.heavy })) this.loud(8); const k = this.dest.blast(p, 8.6, { dir: m.v.clone().normalize(), force: 24, debris: 7, burn: .8 }); this.fx.boom(p, 7, { smoke: .7 }); const v = V(); for (let q = 0; q < 46; q++) { v.randomDirection().multiplyScalar(R(30, 46)); const cc = q % 5 ? c : [1, .8, .4]; this.fx.add(2, p, v, R(.9, 1.7), .3, .1, cc.map(x => x * 34 + 1.5), { g: -13, drag: 1.7, a: 0 }); } this.sound.play('boom', .7 * clamp(1.3 - p.distanceTo(this.pos) / 500, .1, 1)); this.sound.play('firework', .8); this.shake(.35, p); this.charge(k * .1); if (Math.random() < .25) this.fx.fire(p, R(12, 26), 4); } } }
}
