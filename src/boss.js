// Boss Cự Thú: bò sát khổng lồ đứng hai chân, cao 114 m. Đi chậm: dồn người sang chân trụ rồi mới nhấc chân kia, chân đã đặt thì đứng yên một chỗ. Sáu đòn: quật đuôi và cắn (chớp vàng), phóng tia xanh từ miệng, giậm chân, lao húc và gầm hất văng (chớp đỏ). Robot lại gần là nó rống rồi chủ động đánh: tự bước tới, hai đòn liền nhau rồi mới hở một nhịp.
// Mô hình do người dùng đưa, chuẩn bị bằng blender/scripts/monsters/prep_boss.py; xương và dáng ở boss_rig.js. mobs.js gọi vào đây ở những chỗ boss khác quái thường; lượt đánh, chớp báo, thanh choáng vẫn dùng chung luật của mobs.js.
// Mọi độ dài ở đây tính bằng mét.
import * as THREE from 'three';
import { HALF } from './material.js';
import { Rig } from './boss_rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t);

const DEEP = 136;         // lúc còn dưới đất thì chìm sâu bao nhiêu
const STAND = 64.3;       // hông cao bao nhiêu lúc đứng
const PACE = [2.1, 1.5], BRISK = 1.15, LIFT = 9, BOTH = .45, SHIFT = .2;   // một bước mất mấy giây (đi dạo, đi nhanh; BRISK: lúc đang đánh nhau), nhấc chân cao bao nhiêu, hai chân cùng chạm đất bao lâu, phần đầu của bước chỉ để dồn người sang chân trụ
const RAISE = 24, FOOT = 13;   // giậm chân: nhấc cao bao nhiêu, với xa bao nhiêu
const SWING = 1.5, LAG = .05;  // đuôi quét mấy giây; mỗi khúc trễ hơn khúc trước bao nhiêu
const SWEEP = 2.3, CROSS = 1.15, WIDE = .55, NEAR = 20, OVER = 55;   // tia quét mấy giây, lúc nào thì qua chỗ robot, lệch mỗi bên bao nhiêu radian, robot gần miệng hơn ngần này mét thì không phun được, lúc phun nó chồm tới nên miệng ở trước tâm thân bao nhiêu
const CHARGE = 2.2;   // gồng mình mấy giây trước khi phun: gai sáng dần từ chót đuôi lên gáy
const NIP = .5, GAPE = 12, MAW = [[78, 64, 0, -.3, 64], [58, 63, -.3, -.45, 68], [38, 58, -.5, -.6, 66], [25, 52, -.6, -.75, 63], [14, 48, -.7, -.85, 60], [5, 45, -.76, -.92, 57]];   // cắn: bổ đầu xuống mất mấy giây, miệng cách robot bao xa thì dính; bảng [miệng cao bao nhiêu, hông cao, thân gập, đầu chúc, miệng trước hông bao xa], đo từ bộ xương
const CLOSE = 82, HOLD = 135;   // robot cách thân (kể cả đầu, đuôi) gần hơn CLOSE mét thì boss để ý, ra xa quá HOLD thì nó thôi dần
const RUSH = [72, 175], DASH = 46, RUN = .62, BUMP = 27;   // lao húc: robot cách tâm từ đâu tới đâu thì lao, chạy nhanh bao nhiêu m/s, một bước mất mấy giây, thân quẹt rộng bao nhiêu
const BLOW = 78, GUSH = 190, ROARUP = .22;   // gầm hất văng: với xa bao nhiêu mét, sóng lan bao nhiêu m/s, há miệng bao lâu thì sóng phát ra
const SLAM = .26, QUAKE = 42;   // chân giáng xuống mất mấy giây, sóng đất lan bao xa
export const BOSS = { name: 'Cự Thú', boss: true, hp: 32000, daze: 1500, brk: 8, links: 3, r: 8, v: 10, turn: .24, h: 0, dmg: 18, pt: 60000, s: [1, 1], ich: [.30, .17, .10], glow: [2, 12, 32], leg: new THREE.Color(1, 1, 1) };
const LEGS = [{ e: -1, hx: -15, hz: -2 }, { e: 1, hx: 15, hz: 2 }];   // phải, trái (theo mô hình): bên nào, chỗ đặt chân khi đứng
// đuôi chia 12 khúc để tính, rồi trải ra 37 đốt xương: dài mỗi khúc, bán kính, phần góc quật mỗi khúc gánh
const TN = 12, TL = 12.75, TR = [15, 14, 14, 13, 11.5, 10, 9, 8, 7, 6, 5, 4], BEND = TR.map((_, i) => Math.sin(Math.min(1, (i + 1) / 7) * Math.PI / 2)), LONG = 92;
// đoạn động tác nền trong mô hình (giây): đứng thở, rống, rướn thẳng người, chồm tới, cúi đầu
const IDLE = [8.5, 11.1], ROAR = [1.1, 4.2], REAR = 6.8, LEAN = 2.7, BOW = 8.35;
const T1 = V(), T2 = V(), T3 = V();

export class Boss {
  constructor(mobs) { this.M = mobs; this.ready = false; this.level = 0; this.at = 0; /* hạ đủ ngần này quái thì boss ra; 0 là có mặt từ đầu game */ this.ray = mobs.fx.ray([.015, .20, .78], [7, 30, 62]); }
  /** Mô hình tải xong thì gắn vào cảnh. */
  adopt(g) { this.rig = new Rig(g, this.M.scene); }
  /** Con boss đang ở trên sân, kể cả lúc đang đổ gục. */
  get m() { return this.M.list.find(m => m.K.boss); }
  /** Boss lúc đáng chú ý: mới trồi lên, đang đánh nhau, hoặc robot đứng ngay dưới chân. Chỉ khi đó thanh máu lớn mới hiện, máy quay mới ngước lên và lùi ra. */
  get star() { const m = this.m, P = this.M.P; return m && P && m.hp > 0 && (m.mad > 0 || m.state === 'rise' || !m.met && m.state === 'roar' || m.state !== 'quake' && Math.hypot(m.o.x - P.pos.x, m.o.z - P.pos.z) < 95) ? m : null; }

  // ---------------------------------------------------------------- xuất hiện
  /** Chỗ rộng trên phố, cách robot chừng 125 tới 200 m (xa hơn tầm nó để ý), ưu tiên trước mặt, ít nhà và không bị cao ốc che: lúc nó trồi lên người chơi phải thấy trọn. */
  place(P) {
    const c = this.M.city, l = P.look(V()), a0 = Math.atan2(l.x, l.z); let b = null, bs = -1e9;
    const probe = (a, d) => { const x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d; if (Math.abs(x) > HALF - 90 || Math.abs(z) > HALF - 90) return; let n = 0; for (const q of c.around(x, z, 34)) n += q.ny; const s = Math.cos(a - a0) * 95 - n * .4 + Math.min(d, 135) + R(0, 6) + this.seen(P, x, z) * 12; if (s > bs) { bs = s; b = [x, z]; } };
    for (let k = -4; k <= 4; k++) for (let d = 125; d <= 205; d += 8) probe(a0 + k * .11, d); for (let i = 0; i < 40; i++) probe(R(0, 6.283), R(125, 200)); return b ?? [0, 0];
  }
  /** Từ chỗ robot nhìn ra thấy mấy phần thân (chân, lưng, đầu; bên trái, giữa, bên phải) nếu boss đứng ở (x, z): 0 tới 9. */
  seen(P, x, z) { const o = T1.set(P.pos.x, P.pos.y + 18, P.pos.z), D = Math.hypot(x - o.x, z - o.z) || 1, sx = (o.z - z) / D, sz = (x - o.x) / D; let n = 0; for (const q of [-26, 0, 26]) for (const y of [30, 62, 95]) { const d = T2.set(x + sx * q, y, z + sz * q).sub(o), L = d.length() - 10, h = this.M.city.ray(o, d.normalize(), L); if (!h || h.ground) n++; } return n; }
  make(x, z) {
    const K = BOSS, hp = K.hp * (1 + .25 * this.level), P = this.M.P, m = { kind: 'trum', K, s: 1, hp, hp0: hp, mad: 0, bore: 0, hurt: -99, go: null, goT: 0, wait: 0, dz: 0, brk: 0, links: 0, kb: null, cue: false, p: V(x, 8, z), o: V(x, 0, z), yaw: P ? Math.atan2(P.pos.x - x, P.pos.z - z) : 0, w: 0, v: 0, d: 0, y: 0, state: 'quake', t: 0, cd: 1, cd2: 0, cdB: 2, cdR: 1, cdG: 2, duo: false, flash: 0, heat: 3, cold: 0, seed: Math.random() * 9, side: 1, stuck: 0, seg: [], vol: [], et: 9, fi: 0, H: STAND, bob: 0, vb: 0, pit: 0, rol: 0, sway: 0, sx: 0, sz: 0, hy: 0, hp_: -.2, tw: 0, gf: 0, gp: 0, gn: 0, cry: -99, sniff: 0, cdN: 0, arch: 0, arm: 0, claw: 0, look: 1, jaw: .05, ct: IDLE[0], cw: 1, ck: 4, depth: DEEP, ty: [], dir: [], tipY: 4, rch: LONG, hitR: LONG, gi: 0, both: 0, feet: LEGS.map(l => ({ l, x: 0, y: 0, z: 0, u: -1, tip: 0, yaw: 0, hold: false })), mouth: V(), face: V(0, 0, 1), base: V(), tip: V(), crT: 0, cr: 0 };
    this.rig.reset(); if (P) m.yaw = this.face(P, x, z); this.plant(m); this.M.list.push(m); return m;
  }
  /** Lúc trồi lên thì đứng nghiêng, đầu hướng vào giữa khung hình: thấy trọn đầu, lưng và đuôi. Quay thẳng mặt lại thì đầu chồm tới sát máy quay, lọt ra ngoài khung. */
  face(P, x, z) { const l = P.look(V()), a = Math.atan2(P.pos.x - x, P.pos.z - z), off = y => Math.abs((x + Math.sin(y) * 50 - P.pos.x) * l.z - (z + Math.cos(y) * 50 - P.pos.z) * l.x); return off(a + 1.15) < off(a - 1.15) ? a + 1.15 : a - 1.15; }
  /** Đặt hai chân và đuôi về đúng chỗ theo vị trí, hướng hiện tại. */
  plant(m) { for (const f of m.feet) { const h = this.home(m, f.l); Object.assign(f, { x: h[0], z: h[1], y: 0, u: -1, tip: 0, yaw: m.yaw, hold: false }); } for (let i = 0; i < TN; i++) m.ty[i] = m.yaw + Math.PI; this.build(m, 0, 9); }
  home(m, l, yaw = m.yaw, x = m.o.x, z = m.o.z) { const s = Math.sin(yaw), c = Math.cos(yaw); return [x + c * l.hx + s * l.hz, z - s * l.hx + c * l.hz]; }
  set(m, s) { m.state = s; m.t = 0; if (s === 'wind') m.cue = m.spent = false; }

  // ---------------------------------------------------------------- mỗi khung
  idle() { if (!this.m) this.ray.visible = false; }
  /** Đứng thở: chạy tới rồi chạy lui trong đoạn nền, chậm vì thân rất nặng. */
  breath(m, now) { return lerp(IDLE[0], IDLE[1], .5 - .5 * Math.cos(now * .42 + m.seed)); }
  think(m, dt, P) {
    const { fx, dest, props } = this.M, now = fx.time.value, K = m.K, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, D = Math.hypot(dx, dz), be = wrap(Math.atan2(dx, dz) - m.yaw), alt = P.pos.y, live = P.hp > 0 && !(P.down > 0), snd = (n, p, v) => this.M.sound(n, p, v);
    let v = 0, turn = 0, H = STAND, pit = 0, rol = 0, sz = 0, hy = clamp(be, -.95, .95), hp = clamp(Math.atan2(P.pos.y + 8 - m.mouth.y, Math.max(20, Math.hypot(P.pos.x - m.mouth.x, P.pos.z - m.mouth.z) + 18)), -.95, .5), jaw = .05 + .04 * Math.sin(now * 1.1), heat = 2.6 + .6 * Math.sin(now * 1.3), tipY = 4 + 3 * Math.max(0, Math.sin(now * .5 + m.seed)), kHead = 1.8, beam = false, ct = this.breath(m, now), cw = lerp(.75, .35, clamp(m.v / 6, 0, 1)), ck = 2.5, look = 1, tw = 0, arch = 0, claw = 0, kJaw = 8, gp = 0, brace = 0; m.cdB -= dt; m.cdN -= dt; m.cdR -= dt; m.cdG -= dt; m.et = 9;
    switch (m.state) {
      case 'quake': // đất phồng lên, nứt ra
        m.depth = DEEP; if (!m.said) { m.said = true; snd('rumble', P.pos, 1); this.M.say?.('Mặt đất rung chuyển…', 2); } if (Math.random() < dt * 26) { const a = R(0, 6.28), r = R(6, 40); fx.dust(T1.set(m.o.x + Math.cos(a) * r, 1, m.o.z + Math.sin(a) * r), 8, 1, { up: 8, life: 2.6, a: .7 }); } if (m.t > m.cr * .18 && m.cr < 9) { const a = m.cr * 2.4, r = 8 + m.cr * 3.6; fx.crater(m.o.x + Math.cos(a) * r, m.o.z + Math.sin(a) * r, 26, .95); m.cr++; } if (m.t > 1.9) { m.cr = 0; this.set(m, 'rise'); fx.surge(m.o, 26, 30, 1); snd('burst', m.o, 1.2); snd('collapse', m.o, 1); } break;
      case 'rise': { const u = Math.min(1, m.t / 4.2); m.depth = DEEP * (1 - ease(u)); hp = .35 * Math.sin(u * 3.1); heat = 9; ct = lerp(5.6, 4.6, u); cw = .8; claw = .5 * Math.sin(u * 3.1); jaw = .1 + .3 * u; if (m.t > m.cr * .22 && m.cr < 12) { const a = m.cr * 2.4, r = m.cr ? 12 + (m.cr % 3) * 13 : 0; dest.blast(V(m.o.x + Math.cos(a) * r, 8 + m.cr * 6, m.o.z + Math.sin(a) * r), 19, { force: 26, debris: 7, burn: .2, props: m.cr < 2, dust: .6 }); m.cr++; } if (Math.random() < dt * 20) { const a = R(0, 6.28); fx.dust(T1.set(m.o.x + Math.cos(a) * 34, 2, m.o.z + Math.sin(a) * 34), 11, 1, { up: 9, life: 3.4, a: .7 }); } if (u >= 1) { m.depth = 0; for (const f of m.feet) this.land(m, f); this.set(m, 'roar'); snd('gam', m.mouth, 1.3); this.M.say?.('CỰ THÚ trồi lên từ lòng đất!', 3); } break; }
      case 'roar': { const T = m.mad > 0 ? 2.4 : 3.2, u = Math.min(1, m.t / T), k = Math.sin(Math.min(1, u * 1.08) * Math.PI) ** .7; ct = lerp(ROAR[0], ROAR[1], u); cw = 1; ck = 7; look = .55; hp = -.1 + .5 * k; jaw = .05 + .7 * k * (u > .1 ? 1 : 0); heat = 3 + 8 * k; if (!(m.mad > 0)) hy = 0; else turn = clamp(be, -K.turn * 1.4, K.turn * 1.4); kHead = 4; claw = .35 * k; tipY = 5 + 16 * k; if (m.t > T) { if (!m.met) m.sniff = -5; m.met = true; this.set(m, 'hunt'); } break; }
      case 'hunt':
        if (!(m.mad > 0)) { m.plan = false; [v, turn] = this.roam(m, dt, P); hy = clamp(turn * 2.4, -.5, .5) + (v ? .22 : .6) * Math.sin(now * .37 + m.seed); hp = -.12 + .14 * Math.sin(now * .29 + m.seed * 2); kHead = .9; look = .7; break; }   // chưa ai chọc thì cứ đi dạo
        if (m.plan && (D > 115 || !live || (m.planT -= dt) < 0)) m.plan = false; if (m.plan) { const e = wrap(be - 2 * (Math.sign(be) || 1)); turn = clamp(e * 1.6, -K.turn * 2.3, K.turn * 2.3); } /* sắp quật đuôi: xoay sườn về phía robot */ else turn = Math.abs(be) > .08 ? clamp(be * 1.5, -K.turn * 2.3, K.turn * 2.3) : 0; if (!m.plan && D > 62 && Math.abs(be) < 1) v = K.v * clamp((D - 52) / 30, .35, 1.5);   // tự bước lại gần
        if (D < 42 && alt > 12) { v = K.v; turn = 0; m.plan = true; m.planT = 5; } /* robot bay dưới bụng: bước tới cho nó tuột ra sau rồi quật đuôi */
        if (live && this.M.duty === m && m.cd <= 0 && (!m.plan || m.cdG <= 0 && D < 60 && alt > 12 || D < 40 && m.planT < 3.5 || this.tail(m, P, true))) { if (m.feet.some(f => f.u >= 0)) { v = turn = 0; m.stay = .25; } else this.choose(m, P, D, be, alt); } break;   // đợi chân đang nhấc chạm đất rồi mới ra đòn
      case 'wind': {
        const u = clamp(m.t / m.wt, 0, 1), k = ease(u); heat = 5 + 12 * k;
        if (m.act === 'tail') { const q = Math.sign(m.A1 - m.A0); this.coil(m, m.A0, dt, 3.6); tipY = lerp(14, m.hitY, k); m.rch = damp(m.rch, m.hitR, 2.5, dt); rol = .05 * q * k; sz = 2 * k; tw = -.35 * q * k; ct = REAR; cw = .5; claw = .3 * k; }
        else if (m.act === 'stomp') { const f = m.sf, h = ease(clamp((u - .22) / .6, 0, 1)); f.hold = true; f.x = lerp(f.x0, m.sp.x, h * .85); f.z = lerp(f.z0, m.sp.z, h * .85); f.y = RAISE * h; f.tip = .35 * h; pit = .10 * h; sz = -3 * h; rol = .07 * f.l.e * h; m.sx = damp(m.sx, -13 * f.l.e, 4.5, dt); ct = REAR; cw = .8; claw = .45 * h; hp = Math.max(hp, -.7); tipY = 3; } // dồn hết người sang chân trụ rồi mới giơ chân kia
        else if (m.act === 'bite') { this.mark(m, P); const g = this.reach(m), b = ease(clamp(u / .45, 0, 1)), f = ease(clamp((u - .72) / .28, 0, 1)); pit = -.54 * b - .03 * f; sz = -15 * b + 4 * f; H = STAND - 19 * b; arch = .2 * b - .1 * f; tw = hy = g.a * b; hp = lerp(hp, -.5, b); jaw = .06 + .35 * b + .35 * f; claw = -.1 * b; tipY = 18 * b; heat = 4 + 5 * k; ct = LEAN; cw = .8; ck = 4; kHead = 5; }   // khuỵu xuống, hạ đầu rình cho người chơi thấy, rụt cổ ra sau lấy đà, há dần miệng
        else if (m.act === 'rush') { const a = ease(clamp(u / .55, 0, 1)), z = ease(clamp((u - .8) / .2, 0, 1)); H = STAND - 13 * a; pit = -.30 * a - .16 * z; sz = -13 * a + 9 * z; arch = .12 * a; hp = lerp(hp, -.22, a); jaw = .06 + .3 * a; claw = .35 * a; tipY = 8 + 16 * a; ct = LEAN; cw = .8; ck = 4; kHead = 4; turn = clamp(be * 1.6, -K.turn * 2, K.turn * 2) * (1 - z); heat = 5 + 6 * k; if (Math.random() < dt * 16) fx.dust(T1.set(m.o.x + R(-22, 22), 2, m.o.z + R(-22, 22)), 7, 1, { up: 3, life: 1.8, a: .6 }); }   // hạ thấp người, dồn sức về hai chân sau, đầu chúc nhắm thẳng robot
        else if (m.act === 'blast') { const a = ease(clamp(u / .75, 0, 1)); H = STAND + 1 * a; pit = .12 * a; sz = -5 * a; arch = .42 * a; hp = lerp(hp, .42, a); jaw = .04 + .12 * a; claw = -.25 * a; tipY = 6 + 12 * a; ct = REAR; cw = 1; ck = 4; look = .7; kHead = 4; brace = .5 * a; heat = 5 + 7 * k; this.inhale(m, a); }   // hít một hơi dài: ngực ưỡn, đầu ngửa, bụi bị hút vào miệng
        else { // gồng mình: khuỵu gối ghì chân, gập người chúi đầu cho hàng gai dựng lên sau gáy, siết vuốt, run cả thân trong lúc gai sáng dần; rồi ưỡn ngực ngửa đầu há miệng, và chúi tới phun
          const a = ease(clamp(u / .25, 0, 1)), r = ease(clamp((u - .68) / .17, 0, 1)), z = ease(clamp((u - .9) / .1, 0, 1)); hy = lerp(hy, clamp(wrap(Math.atan2(P.pos.x - m.mouth.x, P.pos.z - m.mouth.z) - m.yaw) - m.side * WIDE, -1.25, 1.25), ease(clamp((u - .5) / .5, 0, 1))); m.aimY = Math.atan2(P.pos.x - m.mouth.x, P.pos.z - m.mouth.z);
          H = STAND - 14 * a + 7 * r - 2 * z; sz = -4 * a - 5 * r + 9 * z; pit = -.38 * a + .38 * r - .06 * z; arch = -.15 * a + .5 * r - .3 * z; hp = lerp(lerp(hp, -.62, a), .25, r) * (1 - z) + hp * z; jaw = .04 + .08 * r + .5 * ease(clamp((u - .76) / .18, 0, 1)); claw = .75 * a - .15 * r; tipY = 8 + 14 * a; ct = r > .3 ? REAR : LEAN; cw = lerp(.8, 1, r); ck = 4.5; look = lerp(1, .8, a); kHead = 5.5; brace = a * (.55 + .45 * k); heat = 3 + 7 * k; gp = .5 + .5 * k; m.gf = clamp(u / .66, 0, 1); this.kindle(m); this.gather(m, clamp((u - .62) / .38, 0, 1)); } 
        m.et = this.reckon(m, P, Math.max(0, m.wt - m.t), 0); if (m.t > m.wt) { if (m.act === 'beam') this.aim(m, P); this.set(m, m.act); m.hitT = 0; if (m.act === 'tail') { snd('dao', m.p, 1.2); snd('dive', m.p, .9); } if (m.act === 'beam') snd('tia', m.mouth, 1.2); if (m.act === 'rush') { snd('gam', m.mouth, 1.1); m.ran = 0; m.run = clamp(Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z) + 12, 70, 190); m.gi = 0; } if (m.act === 'blast') snd('gam', m.mouth, 1.4); } break; }
      case 'tail': {
        const q = Math.sign(m.A1 - m.A0), t = m.t, back = m.yaw + Math.PI; for (let i = 0; i < TN; i++) m.ty[i] = back + this.swing(m, t, i); tipY = m.tipY = m.hitY; m.rch = m.hitR; { const w = Math.sin(Math.min(1, t / SWING) * Math.PI); rol = -.06 * q * w; tw = lerp(-.35, .4, ease(Math.min(1, t / SWING))) * q; claw = .3; ct = LEAN; cw = .45; } heat = 7; m.et = m.done ? 9 : this.reckon(m, P, 0, t);
        if (!m.done && this.touch(m, P, t)) { m.done = true; const p = m.tip.clone(); if (P.hurt(K.dmg, p, m) && m.state === 'tail') { fx.sparks(p, 24, 50, [46, 24, 7]); snd('thud', p, 1); } if (m.state !== 'tail') break; }
        if ((m.hitT -= dt) < 0) { m.hitT = .075; const i = (m.n9 = (m.n9 ?? 0) + 1) % 2 ? 11 : 7, g = m.vol[m.tv + i - 2], d = V(Math.cos(m.ty[i]) * q, .1, -Math.sin(m.ty[i]) * q), p = V(g[0], g[1], g[2]), n = dest.blast(p, i === 11 ? 13 : 9, { dir: d, force: 34, debris: 8, burn: .2, dust: .3 }); if (n) { snd('crash', p, .9); if (Math.random() < .4) snd('glass', p, .8); } if (g[1] < 16) { fx.dust(p.setY(2), 7, 2, { up: 2, life: 2.4, a: .6 }); props.blast(p, 14, 30); } }
        if (t > SWING + 11 * LAG) this.rest(m, 1.6); break; }
      case 'stomp': {
        const f = m.sf, u = Math.min(1, m.t / SLAM); if (!m.done) { m.et = this.reckon(m, P, 0, m.t); f.y = RAISE * (1 - u * u); f.x = lerp(f.x, m.sp.x, u); f.z = lerp(f.z, m.sp.z, u); f.tip = .35 * (1 - u); pit = lerp(.10, -.14, u); sz = lerp(-3, 5, u); ct = LEAN; cw = .8; ck = 9; if (u >= 1) { m.done = true; f.y = f.tip = 0; f.hold = false; this.shock(m, f, P); } } else { pit = -.12; sz = 4; H = STAND - 5; ct = LEAN; cw = .8; m.sx = damp(m.sx, 5 * f.l.e, 6, dt); }
        if (m.t > .7) this.rest(m, 1.5); break; }
      case 'beam': {
        const t = m.t, a = m.side * lerp(-WIDE, WIDE, clamp(t / SWEEP, 0, 1)), gx = P.pos.x - m.ax, gz = P.pos.z - m.az, gl = Math.hypot(gx, gz); if (t < CROSS && gl > .1) { const g = Math.min(gl, .14 * dt * m.aimD) / gl; m.ax += gx * g; m.az += gz * g; } this.sight(m); hy = clamp(wrap(m.aimY + a - m.yaw), -1.35, 1.35); hp = Math.atan2(m.aimH - m.mouth.y, m.aimD); jaw = .62 + .04 * Math.sin(now * 50); heat = 10; kHead = 30; ct = LEAN; cw = .8; ck = 5; { const s = 1 - Math.exp(-t * 2.2); pit = -.09 + .07 * s; sz = 5 - 7 * s; H = STAND - 7; } /* tia phụt ra thì cả thân bị đẩy lùi dần, hai chân ghì lại */ claw = .65; tipY = 20; beam = t < SWEEP; if (beam) { gp = 1.5 + .25 * Math.sin(now * 37); m.gf = 1; brace = 1; this.kindle(m); } m.et = m.done ? 9 : this.reckon(m, P, 0, t); if (beam) this.fire(m, dt, P, m.aimY + a); if (t > CROSS + .6) m.done = true; if (t > SWEEP + .15) this.rest(m, 2); break; }
      case 'bite': {
        const t = m.t, g = this.reach(m), e = Math.min(1, t / NIP) ** 2, hold = clamp((t - NIP - .4) / .6, 0, 1); H = lerp(lerp(STAND - 19, g.H, e), 54, ease(hold)); pit = lerp(lerp(-.57, g.pit, e), -.5, ease(hold)); sz = lerp(-11, g.sz, e) * (1 - .6 * hold); tw = hy = g.a; hp = lerp(-.5, g.hp, e); arch = lerp(.1, -.15, e); kHead = 16; ct = LEAN; cw = .8; ck = 7; claw = -.1; tipY = 26; heat = 7; kJaw = 34; jaw = .82;
        if (!m.done) { m.et = this.reckon(m, P, 0, t); const near = Math.hypot(P.pos.x - m.mouth.x, clamp(m.mouth.y, P.pos.y + 2, P.pos.y + 15) - m.mouth.y, P.pos.z - m.mouth.z) < GAPE; if (near && t > NIP * .84 || t > NIP + .12) this.snap(m, P, near); if (m.state !== 'bite') break; }
        if (m.done) { jaw = 0; const s = Math.max(0, 1 - Math.max(0, t - NIP) / .5); tw += .07 * s * Math.sin(t * 24); hy = tw; } // ngậm lại, lắc đầu một cái
        if (t > NIP + 1) this.rest(m, 1.5); break; }
      case 'rush': { // chạy thẳng tới, người chúi hẳn, vai và đầu đi trước; đã lao thì không bẻ lái nên bước ngang là thoát
        const t = m.t, out = m.ran > m.run || Math.abs(m.o.x) > HALF - 50 || Math.abs(m.o.z) > HALF - 50; if (!out) { v = DASH; H = STAND - 9; pit = -.46; sz = 6; hp = -.16; jaw = .5; claw = .3; } else { H = STAND - 11; pit = -.02; sz = -9; hp = -.3; jaw = .3; claw = -.1; } hy = 0; tipY = 24; ct = LEAN; cw = .7; ck = 5; kHead = 6; heat = 8; m.ran += m.v * dt; m.et = m.done ? 9 : this.reckon(m, P, 0, t);
        if (!m.done && m.v > 16) { const s = Math.sin(m.yaw), c = Math.cos(m.yaw), x = P.pos.x - m.o.x, z = P.pos.z - m.o.z, go = x * s + z * c, off = Math.abs(x * c - z * s); if (go > -14 && go < 40 && off < BUMP && alt < 62) { m.done = true; const p = V(P.pos.x, P.pos.y + 8, P.pos.z), h = P.hp; P.hurt(18, p, m, true); if (P.hp < h) { P.toss(V(s, 0, c), 74, 30); snd('thud', p, 1.2); fx.sparks(p, 20, 46, [46, 24, 7]); } } }
        if (out && m.v < 9) this.rest(m, 1.7); break; }
      case 'blast': { const t = m.t, k = clamp(t / ROARUP, 0, 1) * clamp((1.5 - t) / .35, 0, 1); ct = lerp(ROAR[0] + .9, ROAR[1], clamp(t / 1.6, 0, 1)); cw = 1; ck = 9; look = .7; pit = -.16 * k; sz = 7 * k; arch = -.1 * k; hp = .42 - .55 * k; hy *= .5; jaw = .85 * k; kJaw = 26; claw = .6 * k; kHead = 9; tipY = 20; heat = 12 * k; brace = k; m.et = m.done ? 9 : this.reckon(m, P, 0, t); this.blow(m, dt, P, t - ROARUP); if (t > 1.5) this.rest(m, 1.3); break; }
      case 'rest': if (m.mad > 0 && !m.duo && Math.abs(be) > .5 && m.t > .3) turn = clamp(be * 1.2, -K.turn * 1.8, K.turn * 1.8); /* vừa thở vừa xoay lại phía robot */ heat = 1.6; hp = -.6; jaw = .22 + .08 * Math.sin(now * 5); H = STAND - 4; ct = BOW; cw = .9; if (m.act === 'bite' && m.t < m.rt - .4) { H = 54; pit = -.5; } /* cắn xong thì đầu còn gục thấp một lúc: chỗ để đánh trả */ if (m.t > m.rt) this.set(m, 'hunt'); break;
      case 'reel': { const u = Math.min(1, m.t / 1.9), k = Math.sin(u * Math.PI); this.coil(m, m.A0, dt, 5); tipY = 30 * (1 - u) + 5; pit = .12 * k; rol = .11 * k * Math.sign(m.A0 || 1); m.sx = damp(m.sx, 7 * Math.sign(m.A0 || 1), 4, dt); hp = .3 * k; jaw = .05 + .5 * k; heat = 2; ct = REAR; cw = 1; ck = 6; claw = .6 * k; if (u >= 1) this.rest(m, .8); break; }
      case 'daze': H = 45; pit = -.20; hp = -.75 + .05 * Math.sin(now * 2.2); hy = .25 * Math.sin(now * 1.1); jaw = .35; heat = .5; tipY = 3; sz = 3; ct = BOW; cw = 1; if (Math.random() < dt * 5) { const g = m.vol[Math.random() * 12 | 0]; fx.dust(T1.set(g[0], g[1], g[2]), 7, 1, { up: 5, life: 2.6, a: .6 }); } break;
      case 'die': { // khuỵu chân, đổ sập, nguội thành đá rồi chìm xuống
        const u = clamp(m.t / 3, 0, 1), a = ease(clamp(u / .5, 0, 1)), k = clamp((u - .38) / .62, 0, 1) ** 2; H = lerp(lerp(m.h0, 42, a), 23, k); pit = .10 * Math.sin(Math.min(1, u * 2.4) * Math.PI) - .22 * a - .66 * k; sz = lerp(0, 16, k); rol = .05 * k; hp = lerp(.3, -.28, a) + .18 * k; hy = .35 * k; jaw = lerp(.6, .3, k); heat = lerp(7, 0, u); m.cold = clamp((m.t - 2) / 3.5, 0, 1); tipY = 3; kHead = 3; ct = lerp(LEAN, BOW, 1); cw = .8 * (1 - .6 * k); claw = -.5 * k; // quỵ gối trước, rồi cả thân đổ sấp xuống
        if (k > 0) for (const f of m.feet) { if (f.px === undefined) { f.px = f.x; f.pz = f.z; } const q = 30 * k; f.x = f.px - Math.sin(m.yaw) * q; f.z = f.pz - Math.cos(m.yaw) * q; f.tip = 1.15 * k; f.y = 3 * k; }
        if (m.t < 3.2 && (m.hitT = (m.hitT ?? 0) - dt) < 0) { m.hitT = .34; const g = m.vol[Math.random() * m.vol.length | 0]; fx.boom(V(g[0], Math.max(4, g[1]), g[2]), 9, { smoke: .7 }); snd('boom', T1.set(g[0], g[1], g[2]), .9); }
        if (m.t > 2.9 && !m.fell) { m.fell = true; const q = this.rig.P('spineJE'); fx.surge(m.o, 40, 34, 1.3); fx.surge(q, 26, 24, 1.1); fx.ring(m.o, 95, 1, [14, 7, 3]); fx.crater(m.o.x, m.o.z, 60); fx.crater(q.x, q.z, 48); dest.blast(V(q.x, 12, q.z), 24, { force: 24, debris: 12, dust: 1 }); snd('collapse', m.o, 1.3); snd('land', m.o, 1.2); } if (m.t > 7) { m.depth += dt * (4 + (m.t - 7) * 5); if (Math.random() < dt * 14) { const a = R(0, 6.28); fx.dust(T1.set(m.o.x + Math.cos(a) * 26, 2, m.o.z + Math.sin(a) * 26), 10, 1, { up: 3, life: 3, a: .7 }); } } if (m.depth > 60) m.gone = true; break; }
    }
    if (gp) m.gp = damp(m.gp, gp, 6, dt); else if ((m.gp = damp(m.gp, 0, 1.3, dt)) < .02) m.gp = m.gf = m.gn = 0; /* phun xong, hoặc bị ngắt giữa chừng, thì gai tắt dần */ this.ray.visible = beam; if (m.hp > 0 && this.hot(m)) { heat = heat * 1.15 + 1; if (!m.gian) { m.gian = true; snd('gam', m.mouth, 1.2); this.M.say?.('Cự Thú nổi giận!', 2); } if (Math.random() < dt * 12) { const g = m.vol[Math.random() * m.tv | 0]; fx.add(2, T1.set(g[0], g[1] + g[3] * .8, g[2]), V(R(-6, 6), R(8, 22), R(-6, 6)), R(1, 2), .6, .1, [5, 20, 46], { g: -7, a: 0 }); } }
    // thân nặng: mọi thứ đổi từ từ
    const sw = m.feet.find(f => f.u >= 0), q = m.state === 'stomp' ? 13 : m.state === 'bite' ? 16 : m.state === 'die' ? 9 : m.state === 'tail' || m.state === 'reel' ? 6 : /beam|rush|blast/.test(m.state) || m.state === 'wind' && m.act !== 'tail' && m.act !== 'stomp' ? 5 : 2.4; m.w = damp(m.w, turn, 1.6, dt); m.yaw = wrap(m.yaw + m.w * dt); m.v = damp(m.v, v, m.state === 'rush' ? (v ? 3 : 2.6) : 1.1, dt); m.o.x = clamp(m.o.x + Math.sin(m.yaw) * m.v * dt, -HALF + 45, HALF - 45); m.o.z = clamp(m.o.z + Math.cos(m.yaw) * m.v * dt, -HALF + 45, HALF - 45); m.d += m.v * dt;
    if (sw) { rol += .045 * sw.l.e * Math.sin(Math.PI * Math.min(1, sw.u)); m.sway = damp(m.sway, -.05 * sw.l.e * clamp(m.v / 6, 0, 1), 2, dt); } else m.sway = damp(m.sway, 0, 1.5, dt); m.arm = damp(m.arm, sw ? .20 * sw.l.e * clamp(m.v / 6, 0, 1) : 0, 1.8, dt);   // nghiêng về chân trụ, tay vung ngược chân
    m.pit = damp(m.pit, pit, q, dt); m.rol = damp(m.rol, rol, q, dt); m.sz = damp(m.sz, sz, q, dt); m.H = damp(m.H, H, m.state === 'daze' ? 3.2 : m.state === 'bite' ? 16 : m.state === 'die' ? 12 : m.state === 'stomp' ? 6 : /reel|beam|wind|rush|blast/.test(m.state) ? 4.5 : 1.6, dt); m.hy = damp(m.hy, hy, kHead, dt); m.hp_ = damp(m.hp_, hp, kHead, dt); m.jaw = damp(m.jaw, jaw, kJaw, dt); m.heat = damp(m.heat, heat, 5, dt); m.tipY = damp(m.tipY, tipY, 2.5, dt); m.tw = damp(m.tw, tw, m.state === 'bite' ? 16 : m.state === 'tail' ? 9 : 3, dt); m.arch = damp(m.arch, arch, 4, dt); m.claw = damp(m.claw, claw, 3.5, dt); m.look = damp(m.look, look, 3, dt); m.ct = ct; m.cw = damp(m.cw, cw, 3, dt); m.ck = ck; if (brace) { m.rol += .003 * brace * Math.sin(now * 61); m.bob += .09 * brace * Math.sin(now * 47); m.claw += .02 * brace * Math.sin(now * 53); } /* cơ bắp căng tới run lên */ if (!(m.state === 'tail' || m.state === 'wind' && m.act === 'tail')) m.rch = damp(m.rch, LONG, 1, dt);
    m.vb += (-m.bob * 15 - m.vb * 4.6) * dt; m.bob += m.vb * dt; if (!/rise|quake|die/.test(m.state)) { for (const f of m.feet) if (f.hold && m.state !== 'stomp' && !(m.state === 'wind' && m.act === 'stomp')) { f.y = Math.max(0, f.y - 70 * dt); f.tip *= .8; if (!f.y) { f.hold = false; f.tip = 0; this.land(m, f); } } /* đang giơ chân mà bị choáng: chân rơi xuống */ this.steps(m, dt); } if (!(m.act === 'stomp' && (m.state === 'wind' || m.state === 'stomp')) && m.state !== 'reel') m.sx = damp(m.sx, sw ? -9 * sw.l.e : 0, 2.4, dt);   // dồn người sang chân trụ
    if (!(m.state === 'tail' || m.state === 'reel' || m.state === 'wind' && m.act === 'tail')) for (let i = 0; i < TN; i++) { const a = (i ? m.ty[i - 1] : m.yaw + Math.PI + m.sway * 2) + .075 * Math.sin(now * .7 - i * .45 + m.seed) * (m.state === 'die' ? 0 : 1); m.ty[i] += wrap(a - m.ty[i]) * (1 - Math.exp(-(6 - i * .3) * dt)); }
    this.build(m, now, dt); if (!/quake|rise|die/.test(m.state)) { if (m.v > .5 || Math.abs(m.w) > .04) this.crush(m, dt); this.shove(m, P); } this.focus(m, P, dt);
  }
  /** Đi dạo: chậm rãi tới một chỗ thoáng, đứng nghỉ, nhìn quanh, có lúc rống, rồi đi tiếp. Không nhắm vào robot, còn tránh đường đi qua chỗ robot. Trả [tốc độ, độ xoay]. */
  roam(m, dt, P) {
    if ((m.wait -= dt) > 0) return [0, 0]; const dx = (m.go?.[0] ?? 0) - m.o.x, dz = (m.go?.[1] ?? 0) - m.o.z;
    if (!m.go || Math.hypot(dx, dz) < 30 || (m.goT -= dt) < 0) { const was = m.go; m.go = this.goal(m, P); m.goT = 60; m.wait = was ? R(4, 9) : R(.5, 1.5); if (was && Math.random() < .5 && !m.feet.some(f => f.u >= 0)) { this.set(m, 'roar'); this.M.sound('gam', m.mouth, 1); } return [0, 0]; }
    const e = wrap(Math.atan2(dx, dz) - m.yaw); return [m.K.v * .62 * clamp(1.25 - Math.abs(e), .25, 1), clamp(e, -m.K.turn, m.K.turn) * .8];
  }
  goal(m, P) { const c = this.M.city, lots = (x, z) => { let n = 0; for (const q of c.around(x, z, 34)) n += q.ny; return n; }; let b = null, bs = -1e9; for (let i = 0; i < 26; i++) { const t = R(-1, 1) * (i < 16 ? 1.5 : 3.14), a = m.yaw + t, L = R(80, 220), sx = Math.sin(a), sz = Math.cos(a), x = m.o.x + sx * L, z = m.o.z + sz * L; if (Math.abs(x) > HALF - 110 || Math.abs(z) > HALF - 110) continue; const u = clamp((P.pos.x - m.o.x) * sx + (P.pos.z - m.o.z) * sz, 0, L), by = Math.hypot(m.o.x + sx * u - P.pos.x, m.o.z + sz * u - P.pos.z), s = R(0, 15) - Math.abs(t) * 9 - lots(x, z) * .5 - lots(m.o.x + sx * L / 2, m.o.z + sz * L / 2) * .5 - (u > 0 && by < 125 ? 90 + u * .3 : 0) /* đường này dẫn qua chỗ robot */ - Math.max(0, Math.hypot(x, z) - 230) * .25; /* quanh quẩn khu trung tâm */ if (s > bs) { bs = s; b = [x, z]; } } return b ?? [R(-150, 150), R(-150, 150)]; }
  /** Robot lại gần thì boss để ý: rống một tiếng báo trước rồi mới vào đánh. Còn quanh quẩn gần nó thì nó còn đánh, ra xa thì nó nguôi sau vài giây; nó không đuổi theo. */
  near(m, dt, P) {
    if (!m.met || !(P.hp > 0) || P.down > 0 || P.pos.y > 130 || /quake|rise|die/.test(m.state)) return; let d = 1e9; m.vol.forEach((g, i) => { d = Math.min(d, Math.hypot(P.pos.x - g[0], P.pos.z - g[2]) - g[3] + (i < m.tv ? 0 : 42)); }); /* đuôi quét ngang qua chỗ robot thì chưa tính: phải sát bên đuôi nó mới biết */
    if (m.mad > 0) { if (d < HOLD) m.mad = Math.max(m.mad, 5); else if (this.M.time - m.hurt > 14) m.mad = Math.min(m.mad, 1.5); /* chạy ra xa mà không đánh nó nữa thì nó thôi ngay, không phun với theo */ return; } if (d > CLOSE) { m.sniff = Math.min(0, m.sniff + dt); return; } if ((m.sniff += dt) < .2 || m.state !== 'hunt' || m.brk > 0 || m.feet.some(f => f.u >= 0)) return;
    m.sniff = 0; m.act = null; m.nx = 0; this.M.rile(m, 8); m.cdR = Math.min(m.cdR, .5); if (this.M.time - m.cry > 45) { m.cry = this.M.time; this.set(m, 'roar'); this.M.say?.('Cự Thú đã thấy bạn!', 2); }
  }
  /** Đòn thứ nhất xong thì chỉ khựng một chút rồi ra tiếp đòn thứ hai; đòn thứ hai xong mới thở dốc thật, đó là lúc để người chơi đánh trả. */
  rest(m, t) {
    const k = this.hot(m) ? .7 : 1, P = this.M.P, D = Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z); m.duo = !m.duo && m.mad > 0 && D < 175; if (m.duo) { m.rt = .5; m.cd = .1; this.M.rest = .45; m.stay = .95; /* giữ chân để ra đòn tiếp ngay */ } else { m.rt = t * k; m.cd = R(.5, 1) * k; this.M.breathe((t + R(.2, .7)) * k); } this.set(m, 'rest'); m.nx = 0;
    m.plan = m.act !== 'tail' && (D > 75 ? Math.min(m.cdB, m.cdR) : m.cdN) > 2 /* sắp cắn, phun hay lao được thì quay mặt về phía robot chứ đừng xoay sườn */ && Math.random() < (m.act === 'stomp' ? .6 : .35); m.planT = 6;
  }
  /** Còn dưới 45% máu thì nổi nóng: nghỉ ít hơn, dung nham rực hơn. */
  hot(m) { return m.hp < m.hp0 * .45; }
  /** Chỗ hiện chớp báo: chỗ đòn phát ra, chứ không phải chỗ robot đang nhắm. */
  from(m) { if (m.act === 'blast') return T3.copy(m.o).setY(46); /* robot đứng sát thì không thấy cái đầu: chớp ở ngang bụng */ return m.act === 'beam' || m.act === 'bite' || m.act === 'rush' ? m.mouth : m.act === 'stomp' ? m.sp : m.tip; }

  // ---------------------------------------------------------------- chân
  /** Hai chân thay phiên: dồn người sang chân trụ, nhấc chân kia, đặt xuống, cả hai chân cùng chạm đất một nhịp rồi mới tới bước sau. Điểm đặt tính trước cho quãng đường tới giữa nhịp sau, nên chân đã chạm đất thì không trượt. */
  steps(m, dt) {
    const fast = clamp((m.v - 14) / 22, 0, 1), T = lerp(m.mad > 0 ? BRISK : lerp(PACE[0], PACE[1], clamp(m.v / m.K.v, 0, 1)), RUN, fast), gap = lerp(m.mad > 0 ? .2 : BOTH, .04, fast), f = m.feet.find(f => f.u >= 0);
    if (f) { f.u += dt / T; const u = Math.min(1, f.u), a = clamp((u - SHIFT) / (1 - SHIFT), 0, 1), k = ease(a); f.x = lerp(f.x0, f.x1, k); f.z = lerp(f.z0, f.z1, k); f.yaw = f.a0 + wrap(f.a1 - f.a0) * k; f.y = lerp(LIFT, 15, fast) * Math.sin(Math.PI * a ** .85); f.tip = a < .5 ? .5 * Math.sin(Math.PI * a * 2) : -.16 * Math.sin(Math.PI * (a - .5) * 2); if (u >= 1) { f.u = -1; f.y = f.tip = 0; m.both = gap; this.land(m, f); } return; }   // gót rời đất trước, lúc đặt thì gót chạm trước
    if ((m.stay = (m.stay ?? 0) - dt) > 0 || (m.both -= dt) > 0 || m.feet.some(f => f.hold) || /wind|stomp|tail|beam|bite|blast/.test(m.state)) return; const L = T * 1.5 + gap, yw = m.yaw + m.w * L, mid = m.yaw + m.w * L / 2, px = m.o.x + Math.sin(mid) * m.v * L, pz = m.o.z + Math.cos(mid) * m.v * L;
    for (let i = 0; i < 2; i++) { const n = (m.gi + i) % 2, g = m.feet[n], h = this.home(m, g.l, yw, px, pz); if (Math.hypot(h[0] - g.x, h[1] - g.z) < (i ? 9 : 4.5)) continue; Object.assign(g, { u: 0, x0: g.x, z0: g.z, x1: h[0], z1: h[1], a0: g.yaw, a1: yw }); m.gi = (n + 1) % 2; break; }
  }
  /** Bàn chân chạm đất: nhà dưới chân bẹp, bụi toả, thân nhún theo. Không rung màn hình. */
  land(m, f) { const { fx, dest, props } = this.M, p = V(f.x, 5, f.z); dest.blast(p, 13, { force: 18, debris: 5, burn: 0, props: false, dust: .2 }); fx.crater(f.x, f.z, 15, .9); fx.dust(p.clone().setY(1.5), 9, 5, { up: 1, life: 1.9, sp: 2.2, a: .5 }); props.blast(p.setY(2), 17, 16); this.M.sound('buoc', p, 1); m.vb -= 7; }
  /** Thân đi tới đâu, nhà chắn ở đó vỡ tới đó. Mỗi lần chỉ thử vài chỗ để khỏi khựng. */
  crush(m, dt) { if ((m.crT -= dt) > 0) return; m.crT = m.state === 'rush' ? .08 : .16; const { dest, city } = this.M; for (let i = 0; i < 4; i++) { const g = m.vol[m.cr = (m.cr + 1) % m.tv], r = g[3] * .95; let hit = false; for (const b of city.around(g[0], g[2], r)) if (b.y + b.ny * 4 > g[1] - r) { hit = true; break; } if (hit && dest.blast(V(g[0], g[1], g[2]), r + 2, { dir: V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), force: 14, debris: 5, burn: 0, props: false, dust: .2 })) { this.M.sound('crash', T1.set(g[0], g[1], g[2]), .8); return; } } }
  /** Chân và đuôi là vật cứng: robot đứng chỗ đó thì bị đẩy ra. */
  shove(m, P) { if (P.state === 'dive') return; for (let i = 0; i < m.vol.length; i++) { const g = m.vol[i]; if (g[1] - g[3] > P.pos.y + 14 || g[1] + g[3] < P.pos.y + 2) continue; const x = P.pos.x - g[0], z = P.pos.z - g[2], d = Math.hypot(x, z) || 1, r = g[3] + 3.4; if (d < r) { if (m.state === 'bite' && (i < 4 || i > 11 && i < m.tv)) continue; /* đang cắn thì đầu không đẩy robot văng ra trước khi kịp ngoạm */ P.pos.x += x / d * (r - d); P.pos.z += z / d * (r - d); } } }

  // ---------------------------------------------------------------- chọn đòn
  choose(m, P, D, be, alt) {
    if (m.act !== 'blast' && m.cdG <= 0 && D < 60 && alt < 95 && (alt > 12 || Math.random() < .4)) return this.blast(m);   // robot bám sát thân, nhất là đang bay: gầm cho văng ra
    if (m.plan && this.tail(m, P)) return; if (m.cdR <= 0 && D > RUSH[0] && D < RUSH[1] && Math.abs(be) < .6 && alt < 45 && (D > 105 || m.act === 'beam' || Math.random() < .5)) return this.rush(m); const far = D - OVER, fire = Math.abs(be) < .9 && far > NEAR, foot = alt < 12 && D < (Math.abs(be) < 1.25 ? 62 : 52);
    if (fire && m.cdB <= 0 && !(foot && m.act === 'beam')) return this.beam(m, P); if (m.cdN <= 0 && m.act !== 'bite' && this.bite(m, P)) return;
    if (m.act !== 'bite' && m.act !== 'beam' && Math.abs(be) < 1.6 && (far > NEAR ? m.cdB <= 0 : m.cdN <= 0 && D > 42 && alt < 70) && (m.nx = (m.nx ?? 0) + 1) < 4) { m.cd = .35; return; }   // mới để ý robot, hoặc vừa dùng chân hay đuôi: chờ quay mặt lại rồi cắn hay phun, cho đòn đổi luân phiên. Robot ở sau lưng thì quật đuôi luôn
    if (foot && !(m.act === 'stomp' && this.tail(m, P, true))) return this.stomp(m, P);
    if (this.tail(m, P)) return; if (fire) return this.beam(m, P); if (this.bite(m, P)) return; m.cd = .3; this.M.duty = null;
  }
  /** Nhắm vào một điểm dưới phố chứ không giữ nguyên góc: lúc phun nó chồm tới, miệng dời đi mà tia vẫn phải qua đúng chỗ đó. */
  aim(m, P) { m.ax = P.pos.x; m.az = P.pos.z; m.aimH = P.pos.y + (P.pos.y > 6 ? 8 : 3); this.sight(m); }
  sight(m) { const x = m.ax - m.mouth.x, z = m.az - m.mouth.z; m.aimY = Math.atan2(x, z); m.aimD = Math.max(NEAR, Math.hypot(x, z)); }
  beam(m, P) { this.aim(m, P); m.side = Math.random() < .5 ? -1 : 1; m.cdB = R(6, 8.5); m.gn = 0; this.M.windup(m, 'beam', CHARGE); this.M.sound('gong', m.mouth, 1.2); }
  /** Lao húc: rút ngắn khoảng cách với con robot đứng xa mà bắn. */
  rush(m) { m.cdR = R(7, 10); this.M.windup(m, 'rush', 1.25); this.M.sound('gru', m.mouth, 1.3); }
  /** Gầm hất văng: sóng âm toả ra khắp chung quanh, đẩy con robot đang bám sát thân ra xa. Mất ít máu. */
  blast(m) { m.cdG = this.M.P.pos.y > 12 ? R(6, 9) : R(9, 13); m.plan = false; m.blew = false; this.M.windup(m, 'blast', 1.2); this.M.sound('gru', m.mouth, 1.2); }
  inhale(m, k) { const { fx } = this.M, p = m.mouth; for (let i = 0; i < 2 * k; i++) { const o = V().randomDirection().multiplyScalar(R(26, 52)); o.y *= .5; fx.add(2, p.clone().add(o), o.multiplyScalar(-2.6), .36, .4, .12, [3, 4, 5], { g: 0, drag: .1, a: 0 }); } }
  blow(m, dt, P, t) {
    if (t < 0) return; const { fx, props } = this.M, r = 16 + GUSH * t, was = r - GUSH * dt; if (!m.blew) { m.blew = true; const p = T1.copy(m.o).setY(2); fx.ring(p, BLOW * 1.2, .55, [5, 7, 9]); fx.ring(T2.copy(m.mouth), 46, .4, [4, 7, 11]); fx.surge(p, 30, 20, 1); props.blast(p, BLOW, 34); this.M.sound('burst', m.o, 1); }
    if (r < BLOW + 20) for (let i = Math.ceil(dt * 200); i > 0; i--) { const a = R(0, 6.283), s = Math.sin(a), c = Math.cos(a), k = 1 - r / (BLOW + 24); fx.add(0, T1.set(m.o.x + s * r, R(1, 9), m.o.z + c * r), V(s * 90 * k, R(3, 13), c * 90 * k), R(.9, 1.6), 4, R(9, 15), [.36, .35, .34], { g: 2, drag: 1.8, spin: R(-.7, .7), a: .45 * k + .1 }); }
    const X = P.pos.x - m.o.x, Z = P.pos.z - m.o.z, D = Math.hypot(X, Z); if (!m.done && D < BLOW && D < r + 2 && (D > was - 8 || t < dt * 1.5) && P.pos.y < 110) { m.done = true; const d = V(X, 0, Z).normalize(), h = P.hp; P.hurt(10, T1.copy(P.pos).addScaledVector(d, -8).clone(), m, true); if (P.hp < h) P.toss(d, 84, 26); }
  }
  /** Cắn: chồm cả thân xuống ngoạm. Với không tới thì trả false. */
  bite(m, P) { if (P.pos.y > 72) return false; this.mark(m, P); if (this.reach(m).miss > 7) return false; m.cdN = R(3.5, 5.5); this.M.windup(m, 'bite', 1.5); this.M.sound('gru', m.mouth, 1.3); return true; }
  /** Nhớ chỗ robot đang đứng. Lúc bắt đầu bổ xuống thì thôi nhắm, nên chạy khỏi chỗ đó là thoát. */
  mark(m, P) { (m.bt ??= V()).set(P.pos.x, P.pos.y + 7, P.pos.z); }
  /** Dáng để miệng tới đúng chỗ m.bt: hông cao H, gập pit, hông đưa tới sz, xoay a, đầu chúc hp. miss: miệng còn hụt bao nhiêu mét. */
  reach(m) {
    const x0 = m.bt.x - m.o.x, z0 = m.bt.z - m.o.z, s = Math.sin(m.yaw), c = Math.cos(m.yaw), x = x0 * c - z0 * s, z = x0 * s + z0 * c, y = clamp(m.bt.y, 5, 78); let i = 0; while (i < MAW.length - 2 && MAW[i + 1][0] > y) i++; const A = MAW[i], B = MAW[i + 1], k = (A[0] - y) / (A[0] - B[0]), q = n => lerp(A[n], B[n], k), L = q(4), f = Math.sqrt(Math.max(1, L * L - x * x));
    const sz = clamp(z - f, -9, 16), a0 = Math.atan2(x, z - sz), a = clamp(a0, -.72, .72); return { H: q(1), pit: q(2), hp: q(3), sz, a, miss: Math.hypot(sz + L * Math.cos(a) - z, L * Math.sin(a) - x) };
  }
  /** Hai hàm đập vào nhau. Chỗ miệng cắm xuống thì vỡ nhà, tung bụi. */
  snap(m, P, near) { const { fx, dest, props } = this.M, p = m.mouth.clone(); m.done = true; this.M.sound('ngoam', p, 1.3); dest.blast(p, 13, { force: 26, debris: 9, burn: 0, dust: .4 }); fx.sparks(p, 14, 40, [44, 34, 20]); if (p.y < 22) { const q = p.clone().setY(2); fx.crater(q.x, q.z, 22); fx.dust(q, 9, 7, { up: 4, life: 2.4, a: .7 }); props.blast(q, 18, 30); this.M.sound('land', q, .8); } P.shake(.18, p); if (near) P.hurt(22, p, m); }
  /** Giậm bằng chân gần robot nhất, chân với tới đâu thì giáng xuống đó. */
  stomp(m, P) { const f = m.feet.reduce((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < Math.hypot(b.x - P.pos.x, b.z - P.pos.z) ? a : b), h = this.home(m, f.l), x = P.pos.x - h[0], z = P.pos.z - h[1], k = Math.min(1, FOOT / (Math.hypot(x, z) || 1)); m.sf = f; m.sp = V(h[0] + x * k, 0, h[1] + z * k); f.x0 = f.x; f.z0 = f.z; this.M.windup(m, 'stomp', 1.45); }
  /** Quật đuôi từ bên kia sang phía robot. Với không tới thì trả false. thu: chỉ hỏi xem với tới không. */
  tail(m, P, thu = false) {
    const b = m.base, f = wrap(Math.atan2(P.pos.x - b.x, P.pos.z - b.z) - m.yaw - Math.PI), q = f < 0 ? -1 : 1; if (Math.abs(f) > 2.5) return false; m.A0 = clamp(f - q * 2.2, -1.9, 1.9); m.A1 = clamp(f + q * .9, -2.9, 2.9); m.hitY = clamp(P.pos.y + 8, 8, 85); m.hitR = clamp(Math.hypot(P.pos.x - b.x, P.pos.z - b.z), 44, 125); const was = m.act; m.act = 'tail';
    if (this.reckon(m, P, 0, 0, 5) > 8 || thu) { const ok = this.reckon(m, P, 0, 0, 5) < 9; m.act = was; return thu && ok; } m.plan = false; this.M.windup(m, 'tail', 1.5); return true;
  }
  /** Góc của đốt thứ i so với hướng thẳng ra sau, t giây sau khi bắt đầu quét. Gốc đi trước, ngọn theo sau. */
  swing(m, t, i) { return lerp(m.A0, m.A1, ease(clamp((t - i * LAG) / SWING, 0, 1))) * BEND[i]; }
  coil(m, a, dt, k) { const back = m.yaw + Math.PI; for (let i = 0; i < TN; i++) m.ty[i] += wrap(back + a * BEND[i] - m.ty[i]) * (1 - Math.exp(-k * dt)); }
  /** Duyệt các khúc đuôi từ gốc: fn(i, x, y, z, dx, dy, dz, dài). fn trả true thì dừng. Đuôi chúc xuống từ hông, ra cách gốc `reach` mét thì tới độ cao tipY rồi duỗi thẳng; không gập quá gắt và không lún xuống đất (mặt đất ở độ cao g). */
  chain(m, yaw, tipY, reach, fn, g = 0) { let { x, y, z } = m.base, a = -1 - m.pit, run = 0; for (let i = 0; i < TN; i++) { const low = g + Math.max(tipY, TR[i] * .8), aim = clamp(Math.atan2(low - y, Math.max(10, reach - run)), -1.15, .9); a += clamp((aim - a) * .75, -.34, .34); a = Math.max(a, Math.asin(clamp((g + TR[i] * .7 - y) / TL, -1, 1))); run += TL * Math.cos(a); const w = yaw(i), c = Math.cos(a), dx = Math.sin(w) * c, dy = Math.sin(a), dz = Math.cos(w) * c; if (fn(i, x, y, z, dx, dy, dz, TL)) return true; x += dx * TL; y += dy * TL; z += dz * TL; } return false; }
  /** Đuôi có chạm robot ở giây thứ t của cú quật không. */
  touch(m, P, t, slack = 0) { const back = m.yaw + Math.PI, p = P.pos; return this.chain(m, i => back + this.swing(m, t, i), m.hitY, m.hitR, (i, x, y, z, dx, dy, dz, l) => { if (i < 3) return false; const cx = x + dx * l * .5, cy = y + dy * l * .5, cz = z + dz * l * .5; return Math.hypot(p.x - cx, clamp(cy, p.y + 2, p.y + 16) - cy, p.z - cz) < TR[i] + l * .5 + 2 - slack; }); }
  /** Còn mấy giây thì đòn chạm robot, nếu robot đứng yên. w: phần lấy đà còn lại, t: đòn đã chạy bao lâu. 9 = không chạm. */
  reckon(m, P, w, t, slack = 0) {
    if (m.act === 'stomp') return Math.hypot(P.pos.x - m.sp.x, P.pos.z - m.sp.z) < QUAKE && P.pos.y < 12 ? w + Math.max(0, SLAM - t) : 9;
    if (m.act === 'blast') { const D = Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z), e = ROARUP + Math.max(0, D - 18) / GUSH; return D > BLOW || P.pos.y > 110 || t > e + .1 ? 9 : w + Math.max(0, e - t); }
    if (m.act === 'rush') { const s = Math.sin(m.yaw), c = Math.cos(m.yaw), x = P.pos.x - m.o.x, z = P.pos.z - m.o.z, go = x * s + z * c, off = Math.abs(x * c - z * s), on = m.state === 'rush'; if (P.pos.y > 62 || go < -6 || (on ? off > BUMP + 2 || go - 38 > m.run - m.ran : go > RUSH[1] + 20 || off > BUMP + 22)) return 9; const g = Math.max(0, go - 38); return on ? g / Math.max(20, m.v + 8) : w + g / (DASH * .86) + .3; }   // .3 giây đầu còn đang lấy tốc độ
    if (m.act === 'beam') { const on = m.state === 'beam', o = on ? m.mouth : m.o, X = P.pos.x - o.x, Z = P.pos.z - o.z, e = on ? wrap(Math.atan2(X, Z) - m.aimY) * m.side : 0, x = CROSS + (e - 11 / Math.max(NEAR, Math.hypot(X, Z) - (on ? 0 : OVER))) * SWEEP / (2 * WIDE); return Math.abs(e) > WIDE || t > x + .25 ? 9 : w + Math.max(0, x - t); }
    if (m.act === 'bite') { if (m.state !== 'bite') return m.bt && P.pos.y < 78 && this.reach(m).miss < 10 ? w + NIP * .88 : 9; return Math.hypot(P.pos.x - m.bt.x, P.pos.y + 7 - m.bt.y, P.pos.z - m.bt.z) < GAPE + 6 ? Math.max(0, NIP * .88 - t) : 9; }
    for (let q = t; q < SWING + .4; q += .04) if (this.touch(m, P, q, slack)) return w + q - t; return 9;
  }

  // ---------------------------------------------------------------- ra đòn
  /** Chân giáng xuống: sóng đất lan ra, ai đứng trên mặt đất trong tầm thì trúng. */
  shock(m, f, P) { const { fx, dest, props } = this.M, p = V(f.x, 1, f.z); this.land(m, f); m.vb -= 16; fx.ring(p, QUAKE * 1.15, .7, [22, 10, 3]); fx.ring(p, QUAKE * .7, .45, [34, 18, 6]); fx.surge(p, 12, 8, .6); fx.sparks(p, 26, 46, [46, 22, 6]); fx.crater(p.x, p.z, 34); dest.blast(p.clone().setY(6), 17, { force: 28, debris: 10, burn: .3, props: false }); props.blast(p, QUAKE, 30); this.M.sound('land', p, 1.3); this.M.sound('boom', p, 1); P.shake(.35, p); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283; props.body('chunk_' + (1 + i % 6), V(p.x + Math.cos(a) * R(6, 16), 2, p.z + Math.sin(a) * R(6, 16)), V(Math.cos(a) * R(6, 22), R(14, 38), Math.sin(a) * R(6, 22)), null, R(1.2, 3.4), 7, { life: R(10, 22) }); } if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < QUAKE && P.pos.y < 12) P.hurt(15, p, m, true); }
  /** Điểm thứ i trên hàng gai, từ chót đuôi (0) lên gáy (16). */
  fin(m, i) { if (i < 12) { const j = 11 - i; let { x, y, z } = m.base; for (let n = 0; n <= j; n++) { const d = m.dir[n], k = n === j ? .5 : 1; x += d[0] * TL * k; y += d[1] * TL * k; z += d[2] * TL * k; } return V(x, y + TR[j] * 1.1, z); } const p = this.rig.P(['spineJA', 'spineJC', 'spineJE', 'spineJF', 'neckJA'][i - 12]), b = [20, 22, 20, 15, 11][i - 12]; return V(p.x - Math.sin(m.yaw) * b, p.y + [10, 11, 13, 12, 11][i - 12], p.z - Math.cos(m.yaw) * b); }
  /** Gai sáng lên từng chiếc: quầng xanh loé ở chiếc vừa bắt sáng, cả hàng đã sáng thì lập loè, hắt xanh ra nhà cửa chung quanh. */
  kindle(m) {
    const { fx } = this.M; while (m.gn < 17 && m.gn <= m.gf * 16.5) { const p = this.fin(m, m.gn), s = m.gn < 12 ? 5 + m.gn * .7 : 15; fx.add(3, p, V(), .4, s, s * 1.5, [.8, 4, 10.5]); fx.sparks(p, 5, 22, [8, 26, 50]); m.gn++; }
    if (Math.random() < .35 && m.gn) { const i = Math.random() * m.gn | 0, p = this.fin(m, i); fx.add(3, p, V(), .16, i < 12 ? 7 : 15, i < 12 ? 9 : 18, [.3 * m.gp, 1.7 * m.gp, 4.6 * m.gp]); } if (m.state === 'wind' && (m.gl2 = (m.gl2 ?? 0) + 1) % 5 === 0) fx.flash(this.fin(m, Math.min(16, m.gn)), [.12, .45, 1], 7000 * m.gp, .2);
  }
  /** Năng lượng xanh tụ trong họng trước khi phun. */
  gather(m, k) { const { fx } = this.M, p = m.mouth; fx.add(3, p, V(), .09, 3 + 7 * k, 4 + 8 * k, [1.6 * k, 8 * k, 21 * k]); for (let i = 0; i < 3 * k; i++) { const o = V().randomDirection().multiplyScalar(R(16, 34)); fx.add(2, p.clone().add(o), o.multiplyScalar(-3.4), .28, .5, .12, [6, 22, 48], { g: 0, drag: .1, a: 0 }); } }
  /** Tia xanh: từ miệng tới chỗ nó chạm, khoan thủng nhà chắn đường, để lại vệt cháy trên phố. */
  fire(m, dt, P, yaw) {
    const { fx, dest, city } = this.M, o = m.mouth, d = V(Math.sin(yaw) * m.aimD, m.aimH - o.y, Math.cos(yaw) * m.aimD).normalize(), out = clamp((SWEEP - m.t) / .2, 0, 1), h = city.ray(o, d, 640), L = Math.min(h ? h.t : 640, m.t * 1400), e = o.clone().addScaledVector(d, L), u = this.ray.material.uniforms; u.A.value.copy(o); u.B.value.copy(e); u.w.value = 12 * Math.min(1, m.t * 8) * out * (1 + .07 * Math.sin(m.t * 90));
    fx.add(3, o, V(), .06, 12, 14, [1.2, 6, 17]); fx.flash(e.clone().addScaledVector(d, -9), [.16, .5, 1], 9000, .12);
    if ((m.hitT -= dt) < 0) { m.hitT = .06; if (L > 20) { const p = e.clone().addScaledVector(d, 2), n = dest.blast(p, 11, { dir: d, force: 24, debris: 4, burn: .5, dust: .15 }); if (n) this.M.sound('crash', p, .8); this.M.sound('hitbeam', p, .8); fx.sparks(e, 9, 52, [8, 26, 52]); fx.add(3, e, V(), .14, 20, 26, [1, 5, 15]); fx.add(3, e.clone().setY(e.y + 1), V(), 1.5, 9, 5, [.8, 5, 18]); if (Math.random() < .4) fx.add(1, e, V(R(-9, 9), R(8, 20), R(-9, 9)), .9, 6, 15, [.09, .07, .06], { g: 5, drag: 2, spin: R(-1, 1) }); if (Math.random() < .05) fx.fire(e, R(10, 20), 5); } }
    if (!m.done) { const c = T2.set(P.pos.x, P.pos.y + 8, P.pos.z), k = clamp(c.clone().sub(o).dot(d), 0, L); if (T1.copy(o).addScaledVector(d, k).distanceTo(c) < 11) { m.done = true; P.hurt(20, e, m, true); } }
  }
  /** Bị gạt đòn: đuôi văng ngược (hoặc đầu bật lên), cả thân lảo đảo. */
  repel(m, daze) { m.done = true; m.et = 9; m.dz = m.brk > 0 ? m.dz : Math.min(m.K.daze, m.dz + daze * 3); m.flash = .1; m.cd = Math.max(m.cd, 2.4); m.A0 = -Math.sign(m.A1 || 1) * .6; if (m.brk <= 0) this.set(m, 'reel'); this.M.sound('gam', m.mouth, .6); }
  die(m) { this.set(m, 'die'); m.h0 = m.H;   // đang quỵ thì gục luôn từ đó, không bật dậy
    m.hitT = m.brk = 0; this.level++; this.at = this.M.killed + 40; for (const f of m.feet) { f.hold = false; f.u = -1; f.y = f.tip = 0; } this.M.sound('gam', m.mouth, 1.2); }

  // ---------------------------------------------------------------- dựng dáng
  /** Tính dáng của cả bộ xương và các khối cầu để xét trúng đòn. Vẽ thì để draw lo, nên logic chạy đúng cả khi không vẽ. */
  build(m, now, dt) {
    const g = this.rig, G = m.vol, ball = (p, r) => G.push([p.x, p.y, p.z, r]), mid = (a, b, r, t = .5) => ball(T3.lerpVectors(a, b, t), r), p = n => g.P(n);
    g.pose(m, dt, base => { m.base.copy(base); m.dir.length = 0; const w = m.ty; this.chain(m, i => w[i], m.tipY, m.rch, (i, x, y, z, dx, dy, dz) => { m.dir.push([dx, dy, dz]); if (i === TN - 1) m.tip.set(x + dx * TL, y + dy * TL, z + dz * TL); }, -m.depth); return m.dir; });
    G.length = 0; ball(p('spineJA'), 22); ball(p('spineJC'), 20); mid(p('spineJD'), p('spineJE'), 18); ball(p('spineJF'), 14);
    for (const L of g.legs) { ball(L.f.p, 9); mid(L.knee, L.f.p, 9); ball(L.knee, 10.5); mid(L.h.p, L.knee, 14); }
    for (const s of ['l', 'r']) { mid(p(s + '_armJA'), p(s + '_armJB'), 7); ball(p(s + '_handJA'), 6); }
    const hd = g.head; m.face.copy(g.fl).applyQuaternion(hd.q); T1.copy(g.ul).applyQuaternion(hd.q); m.mouth.copy(hd.p).addScaledVector(m.face, 13).addScaledVector(T1, -1.5 - m.jaw * 5); ball(p('neckJB'), 9); m.hv = G.length; ball(T3.copy(hd.p).addScaledVector(m.face, 6), 9.5);
    m.tv = G.length; let { x, y, z } = m.base; m.dir.forEach((d, i) => { if (i > 1) G.push([x + d[0] * TL / 2, y + d[1] * TL / 2, z + d[2] * TL / 2, TR[i]]); x += d[0] * TL; y += d[1] * TL; z += d[2] * TL; });
  }
  /** Chỗ người chơi nhắm vào: bộ phận gần robot nhất. Lúc boss gục thì ưu tiên cái đầu đang rũ xuống. */
  focus(m, P, dt) {
    const x = P.pos.x, y = P.pos.y + 9, z = P.pos.z, far = (g, i) => Math.hypot(g[0] - x, (g[1] - y) * 1.15, g[2] - z) - g[3] - (m.brk > 0 && i === m.hv ? 22 : 0); let b = m.fi, bd = far(m.vol[b] ?? m.vol[0], b) - 5; m.vol.forEach((g, i) => { const d = far(g, i); if (d < bd) { bd = d; b = i; } }); m.fi = b;
    const g = m.vol[b], dx = x - g[0], dz = z - g[2], d = Math.hypot(dx, dz) || 1, k = Math.max(0, g[3] - m.K.r); T1.set(g[0] + dx / d * k, clamp(y, g[1] - g[3] * .6, g[1] + g[3] * .6), g[2] + dz / d * k); m.p.lerp(T1, 1 - Math.exp(-(m.p.distanceTo(T1) > 60 ? 60 : 16) * dt)); m.y = 0;
  }
  /** see: có lọt vào khung hình không. */
  draw(m, see) { if (m && see) this.rig.show(m); else this.rig.hide(); }
}
