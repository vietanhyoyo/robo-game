// Quái của hành tinh U Minh, tràn ra năm đợt: Thú Rình đi bầy, Thằn Lằn Đá nện đất, Quỷ Cánh bổ nhào và khạc độc, Xích Quỷ cào đâm nhảy, đợt cuối là Chúa Bò Sát.
// Khác khủng long: chúng luôn săn robot dù ở xa, nghỉ ngắn hơn, đánh liền hai nhát, kẹt đường thì nhảy qua hoặc chui xuống tổ rồi trồi lên chỗ khác. Vẫn giữ luật công bằng: mỗi lúc một con đánh, lấy đà từ 0,8 giây, vàng thì gạt, đỏ thì né.
// Xương, dáng, khối trúng đòn, thanh choáng dùng chung với dinos.js. Mô hình và động tác: blender/scripts/quai_sao.
import * as THREE from 'three';
import { HALF } from './material.js';
import { KINDS } from './mobs.js';
import { Dinos } from './dinos.js';
import { glb } from './load.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), FPS = 30;
const P1 = V(), P2 = V(), P3 = V();

// walk, run: tốc độ đúng với động tác. heft: nặng nhẹ. size: nửa thân. moves: các đòn, thử lần lượt. Đòn: up, hit, end là khung hết lấy đà, chạm, thu xong; reach: với tới cách gốc bao xa; high: robot cao hơn thì với không tới; t: lấy đà mấy giây; then: đánh trúng hay hụt cũng nối luôn đòn này; combo: một lượt nối được mấy lần; round: quét trọn một vòng quanh mình; zeal: nhân vào mọi quãng nghỉ, nhỏ là đánh dồn; nose: lúc nhảy vồ thì mõm vươn trước gốc bao xa, để chớp báo cho kịp; acid: máu mất mỗi bãi axit
const BODY = { r: 5, s: [1, 1], h: 0, ich: [.08, .34, .28], glow: [3, 24, 17], deep: 6 };
export const ALIEN = {
  qv_ran: { ...BODY, name: 'Thú Rình', hp: 1500, daze: 150, brk: 4.5, links: 1, dmg: 8, pt: 2600, walk: 10, run: 46, turn: 2.3, heft: 3.2, size: 8, legs: 4, call: 'rit', down: 27, moves: ['leap', 'bite', 'claw'],
    steps: { Walk: [[0, 'toe_L'], [11, 'hand_L'], [20, 'toe_R'], [31, 'hand_R']], Run: [[0, 'toe_L'], [2, 'toe_R'], [8, 'hand_L'], [10, 'hand_R']] },
    bite: { clip: 'Bite', up: 14, hit: 20, end: 42, reach: 13, high: 12, t: .8, part: 'head' }, claw: { clip: 'Claw', up: 14, hit: 19, end: 38, reach: 14, high: 14, t: .8, then: 'claw2' }, claw2: { clip: 'Claw2', up: 12, hit: 17, end: 37, reach: 14, high: 14, t: .78 }, leap: { clip: 'Leap', up: 14, roi: 19, cham: 37, end: 54, min: 30, max: 88, high: 40, t: .85, red: true } },
  qv_than: { ...BODY, name: 'Thằn Lằn Đá', hp: 4200, daze: 330, brk: 6, links: 2, dmg: 13, pt: 7000, walk: 8, run: 30, turn: 1.5, heft: 11, size: 11, legs: 2, call: 'gam_than', down: 50, paw: 15, ich: [.22, .14, .40], glow: [14, 5, 26], moves: ['slam', 'claw'],
    steps: { Walk: [[0, 'toe_L'], [22, 'toe_R']], Run: [[0, 'toe_L'], [10, 'toe_R']] },
    claw: { clip: 'Claw', up: 16, hit: 22, end: 46, reach: 17, high: 20, t: .85, then: 'claw2' }, claw2: { clip: 'Claw2', up: 10, hit: 16, end: 44, reach: 17, high: 20, t: .8 }, slam: { clip: 'Slam', up: 21, hit: 28, end: 57, reach: 26, high: 7, t: 1, quake: 34, red: true } },
  qv_canh: { ...BODY, r: 4.5, name: 'Quỷ Cánh', hp: 1250, daze: 140, brk: 4, links: 1, dmg: 9, pt: 3000, walk: 30, run: 44, turn: 1.1, heft: 2.2, size: 10, legs: 0, deep: 0, air: true, call: 'rit', ich: [.36, .10, .34], glow: [26, 5, 20], spit: { clip: 'Spit', up: 10, hit: 14, end: 26, n: 3, t: .85, red: true } },
  qv_do: { ...BODY, name: 'Xích Quỷ', hp: 6200, daze: 380, brk: 6, links: 2, dmg: 13, pt: 9500, walk: 9, run: 40, turn: 1.9, heft: 9, size: 10, legs: 2, call: 'gam_quy', down: 36, ich: [.42, .10, .05], glow: [32, 8, 2], moves: ['leap', 'tail', 'spit', 'claw'],
    steps: { Walk: [[0, 'toe_L'], [23, 'toe_R']], Run: [[0, 'toe_L'], [11, 'toe_R']] },
    claw: { clip: 'Claw', up: 13, hit: 18, end: 36, reach: 18, high: 18, t: .8, then: 'claw2' }, claw2: { clip: 'Claw2', up: 8, hit: 13, end: 34, reach: 19, high: 18, t: .78 }, tail: { clip: 'Tail', up: 16, hit: 21, end: 42, reach: 20, high: 15, t: .9, far: 12 }, leap: { clip: 'Leap', up: 13, roi: 16, cham: 32, end: 48, min: 36, max: 96, high: 42, t: .9, red: true }, spit: { clip: 'Spit', up: 14, hit: 18, end: 34, n: 2, t: .9, min: 30, max: 120, red: true } },
  // trùm cuối: dựng cao 25 m, phóng 1,52 lần thành chừng 38 m, gấp đôi robot. Không có `pace` nên cử động nhanh như con nhỏ
  qv_vua: { ...BODY, name: 'Chúa Bò Sát', chief: true, big: 1.52, hp: 30000, daze: 1200, brk: 7, links: 3, dmg: 26, pt: 60000, show: 420, walk: 18, run: 64, turn: 2.3, zeal: .55, combo: 2, acid: 15, nose: 16, heft: 30, size: 15, legs: 2, paw: 25, call: 'gam_chua', down: 35, ich: [.16, .38, .06], glow: [9, 30, 3], moves: ['leap', 'slam', 'tail', 'spit', 'bite', 'claw'],
    steps: { Walk: [[1, 'toe_L'], [20, 'toe_R']], Run: [[0, 'toe_L'], [10, 'toe_R']] },
    claw: { clip: 'Claw', up: 10, hit: 15, end: 30, reach: 30, high: 30, t: .78, then: 'claw2' }, claw2: { clip: 'Claw2', up: 7, hit: 12, end: 31, reach: 33, high: 30, t: .78, then: 'bite' }, bite: { clip: 'Bite', up: 11, hit: 16, end: 32, reach: 33, high: 24, t: .78, part: 'head' }, tail: { clip: 'Tail', up: 12, hit: 20, end: 34, reach: 30, high: 10, t: .8, round: true, red: true },
    slam: { clip: 'Slam', up: 15, hit: 21, end: 42, reach: 28, high: 9, t: .85, quake: 42, red: true }, leap: { clip: 'Leap', up: 11, roi: 14, cham: 30, end: 44, min: 44, max: 140, high: 50, t: .82, quake: 30, red: true }, spit: { clip: 'Spit', up: 13, hit: 17, end: 32, n: 5, t: .82, min: 34, max: 150, red: true } },
};
Object.assign(KINDS, ALIEN);

// Năm đợt. Mỗi đợt: tên báo lên màn hình, và ai ra trận theo thứ tự nào
export const WAVES = [
  ['Bầy rình mồi', { qv_ran: 5 }], ['Bóng đen trên trời', { qv_ran: 4, qv_canh: 3 }], ['Đá biết đi', { qv_than: 2, qv_ran: 3, qv_canh: 2 }], ['Xích Quỷ thức giấc', { qv_do: 2, qv_than: 1, qv_ran: 3, qv_canh: 2 }], ['Chúa Bò Sát', { qv_vua: 1, qv_ran: 2 }],
];
const HARDER = .11, PAUSE = 7, CALLS = [[.66, { qv_ran: 2, qv_canh: 1 }], [.33, { qv_canh: 1, qv_ran: 2 }]];   // mỗi đợt quái khoẻ thêm bao nhiêu; nghỉ giữa hai đợt mấy giây; lúc nào đầu đàn gọi thêm quân
const RIM = .42;   // viền sáng quanh thân quái mạnh cỡ nào
const BUSY = /^(wind|bite|claw2?|slam|tail|leap|spit|dive)$/;

export class Aliens extends Dinos {
  constructor(g) { super(g); const me = this; this.boss = { ready: false, due: 1e9, get m() { return null; }, get star() { const m = me.chief; if (!(m && m.hp > 0 && m.head)) return null; m.mouth = m.head; return m; }, draw() {}, idle() {} }; this.wave = 0; this.queue = []; this.pause = 2.6; this.spawnT = 0; this.sum = WAVES.map(w => Object.values(w[1]).reduce((a, b) => a + b)); this.slain = 0; this.won = false; this.chief = null; this.shots = []; }
  async fetch(warm) { for (const k of ['qv_ran', 'qv_canh', 'qv_than', 'qv_do', 'qv_vua']) try { this.learn(k, await glb(`data/${k}.bin`, 'low')); await warm(); const K = KINDS[k], lack = [...(K.air ? ['Fly', 'Glide', 'Dive', 'Bite', 'Spit'] : ['Idle', 'Walk', 'Run', 'Rise', ...K.moves.flatMap(n => [K[n].clip, ...(K[n].then ? [K[K[n].then].clip] : [])])]), 'Roar', 'Hurt', 'Stun', 'Die'].filter(c => !this.models[k].clips[c]); if (lack.length) throw new Error('thiếu động tác ' + lack.join(', ')); /* thiếu động tác mà ra trận là lỗi giữa chừng */ this.models[k].ready = true; } catch (e) { console.warn('Không nạp được ' + k, e); } this.full = true; }
  /** Trời tối nên mỗi loài có viền sáng mảnh theo màu riêng, mắt và gân cũng sáng hơn: ở xa vẫn nhìn ra nó. */
  body0(kind) { const b = super.body0(kind), s = KINDS[kind].big ?? 1, c = KINDS[kind].glow, n = Math.max(...c); b.fx.value.set(0, ...c.map(x => (x / n + .12) * RIM)); b.outer.traverse(q => { if (q.isMesh && q.material.emissiveMap) q.material.emissiveIntensity *= 2.2; }); if (s !== 1) { b.outer.scale.setScalar(s); for (const q of b.balls) q.r *= s; } return b; }

  // ---------------------------------------------------------------- năm đợt
  /** Còn bao nhiêu con của đợt này: đang đánh và đang đợi trong tổ. */
  get left() { return this.queue.length + this.list.filter(m => m.hp > 0).length; }
  get done() { return this.slain / this.sum.reduce((a, b) => a + b); }
  director(dt, P) {
    this.time += dt; this.back.length = 0; if (this.won || P.down > 0 && !this.list.length) return;
    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.begin(this.wave + 1, P); return; }
    const C = this.chief; if (C && C.hp <= 0 && this.wave >= WAVES.length) { this.queue.length = 0; if ((this.routT = (this.routT ?? 1) - dt) < 0) { const o = this.list.find(m => m.hp > 0); if (o) { this.routT = .25; this.damage(o, 1e5, V(o.p.x - C.p.x, 8, o.p.z - C.p.z).normalize(), 30); } } }   // chúa gục thì cả đàn gục theo
    if (C?.hp > 0) for (const c of CALLS) if (!c.used && C.hp < C.hp0 * c[0]) { c.used = true; for (const k in c[1]) for (let i = 0; i < c[1][k]; i++) this.queue.push(k); this.set(C, 'roar'); this.say?.(C.K.name + ' gọi bầy!', 2.6); }
    const live = this.list.filter(m => m.hp > 0); if (!this.queue.length && !live.length) { this.clear(P); return; } if ((this.spawnT -= dt) > 0 || !this.queue.length || live.length >= Math.max(3, this.max - 1)) return;
    const i = this.queue.findIndex(k => this.models[k]?.ready); if (i < 0) { if (this.full) this.queue.length = 0; return; } const k = this.queue.splice(i, 1)[0]; this.spawnT = live.length < 2 ? .7 : R(1.2, 2.2); this.emerge(k, P);
  }
  begin(n, P) { this.wave = n; const W = WAVES[n - 1], q = []; for (const k in W[1]) for (let i = 0; i < W[1][k]; i++) q.push([k, (i + R(.2, .8)) / W[1][k] + (KINDS[k].chief ? -2 : 0)]); this.queue = q.sort((a, b) => a[1] - b[1]).map(x => x[0]); this.spawnT = .4; this.onWave?.(n, W[0]); this.sound('coi', P.pos, 1); }
  clear(P) { this.chief = null; for (const c of CALLS) c.used = false; if (this.wave >= WAVES.length) { this.won = true; this.onWin?.(); return; } this.pause = PAUSE; this.onClear?.(this.wave); P.hp = Math.min(100, P.hp + 30); for (const m of P.team) m.hp = Math.min(100, m.hp + 30); }
  /** Miệng tổ gần robot, ưu tiên trước mặt, tránh tổ vừa dùng. Quanh đây 280 m không có tổ thì trả về null: quái tự phá đất chui lên gần robot. */
  nest(P, lo = 70, hi = 240) { const N = this.city.nests ?? [], l = P.look(P1); let b = null, bs = -1e9; for (const n of N) { const x = n[0] - P.pos.x, z = n[1] - P.pos.z, d = Math.hypot(x, z); if (d < lo || d > 280) continue; let s = -Math.max(0, d - hi) * .05 - d * .006 + (x * l.x + z * l.z) / (d || 1) * .9 + R(0, .8) - (this.time - (n.used ?? -99) < 7 ? 2.5 : 0); if (this.list.some(m => m.state === 'rise' && Math.hypot(m.o.x - n[0], m.o.z - n[1]) < 20)) s -= 9; if (s > bs) { bs = s; b = n; } } if (b) b.used = this.time; return b; }
  emerge(k, P) {
    const K = KINDS[k]; if (K.air) { const l = P.look(P1), a = Math.atan2(l.x, l.z) + R(-.8, .8), d = R(170, 230), x = clamp(P.pos.x + Math.sin(a) * d, 60 - HALF, HALF - 60), z = clamp(P.pos.z + Math.cos(a) * d, 60 - HALF, HALF - 60), m = this.spawn(k, x, z); m.o.y = Math.max(m.y, P.pos.y) + R(80, 120); m.yaw = Math.atan2(P.pos.x - x, P.pos.z - z); this.sound('rit', m.o, .8); return m; }
    if (K.chief) return this.enthrone(k, P); const n = this.nest(P), m = n ? this.spawn(k, n[0], n[1]) : this.spawn(k, ...(this.ring(P, 110) ?? [P.pos.x + 90, P.pos.z])); m.yaw = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); this.erupt(m); return m;
  }
  /** Chỗ trống cách robot chừng d mét. */
  ring(P, d) { for (let i = 0; i < 24; i++) { const a = R(0, 6.28), q = d * R(.8, 1.25), x = P.pos.x + Math.sin(a) * q, z = P.pos.z + Math.cos(a) * q; if (this.city.open(x, z, 9, 4)) return [x, z]; } return null; }
  /** Đầu đàn ra khỏi tổ mẹ: gầm lên rồi phóng từng bước dài tới chỗ robot. */
  enthrone(k, P) { const M = this.city.mother ?? { x: 0, z: 0, goc: 0 }, a = M.goc ?? 0, m = this.spawn(k, M.x + Math.sin(a) * 62, M.z + Math.cos(a) * 62); this.chief = m; m.yaw = a; m.met = false; m.mouth = m.head; this.set(m, 'roar'); this.say?.(m.K.name + ' đã rời tổ mẹ!', 4); return m; }
  erupt(m) { this.set(m, 'rise'); m.clip = 'Rise'; m.at = 0; m.burst0 = false; const k = m.K.big ?? 1; this.sound('rumble', m.o, 1); this.fx.add(3, P1.copy(m.o).setY(m.o.y + 4), V(), .5, 12 * k, 26 * k, [26, 7, 1.4]); this.pose(m, .01, true); }
  spawn(kind, x, z) { const m = this.raise(kind, x, z); m.hp = m.hp0 = m.K.hp * (1 + HARDER * Math.max(0, this.wave - 1)) * (m.K.chief ? 1 / (1 + HARDER * (WAVES.length - 1)) : 1); m.mad = 9; m.cd = R(.2, .8); m.cd2 = R(.5, 2.5); m.lost = 0; if (m.K.air) m.home = [x, z, m.y + 70, 120]; return m; }
  greet() { return null; }
  tour(dt, P) { this.P = P; this.tick++; }   // màn hình mở đầu: chưa con nào ló ra
  fall(m) { super.fall(m); this.slain++; }

  // ---------------------------------------------------------------- mỗi khung
  update(dt, P, on) { super.update(dt, P, on); this.acid(dt, P); const C = this.chief; if (C && !C.met && C.hp > 0 && C.o.distanceTo(P.pos) < 260) C.met = true; if (C) C.mouth = C.head ?? C.p; }
  /** Luôn săn robot. Robot đang gục thì dạt ra vòng ngoài. */
  mood(m, dt, P) { m.mad = P.down > 0 ? 0 : 9; m.bore = 0; }
  turn(dt, P) {
    this.rest -= dt; const d = this.duty; if (d) { if (d.hp <= 0 || d.gone || d.state !== 'hunt' || P.down > 0) this.duty = null; else if ((this.dutyT -= dt) < 0) { d.cd = R(.6, 1.2); this.duty = null; } }
    if (this.duty || this.rest > 0 || P.down > 0 || this.list.some(m => m.hp > 0 && BUSY.test(m.state) && !(m.state === 'leap' && m.act === 'hop'))) return; const l = P.look(P3), h = Math.hypot(l.x, l.z) || 1; let b = null, bs = 1e9;
    for (const m of this.list) { if (m.hp <= 0 || m.state !== 'hunt' || m.cd > 0 || !this.can(m, P.pos.y - m.y)) continue; const x = m.p.x - P.pos.x, z = m.p.z - P.pos.z, q = Math.hypot(x, z); if (q > 190) continue; const s = q + ((x * l.x + z * l.z) / (h * (q || 1)) < .35 ? 45 : 0) + Math.random() * 40 - (m.K.chief ? 45 : 0) + (this.last === m ? 30 : 0); if (s < bs) { bs = s; b = m; } } if (b) { this.duty = this.last = b; this.dutyT = 6; }
  }
  can(m, alt) { const K = m.K; return K.air ? alt < 170 : alt < Math.max(...K.moves.map(n => n === 'spit' ? 120 : K[n].high)); }
  fierce(m) { return m.act === 'dive' || !!m.K[m.act]?.red; }
  /** Nghỉ ngắn hơn hai bản đồ kia, đợt sau ngắn hơn đợt trước một chút. */
  windup(m, act, t, calm = 1) { const A = m.K[act], x = m.o.x - this.P.pos.x, z = m.o.z - this.P.pos.z, l = this.P.look(P1); t = Math.max(t, .78, A?.up ? A.up / FPS / (m.K.pace ?? 1) : 0); if (calm && x * l.x + z * l.z < .3 * Math.hypot(x, z)) t += .35; this.duty = null; this.breathe(t + (R(.55, 1.05) - .04 * this.wave) * (m.K.zeal ?? 1)); m.act = act; m.wt = t; m.done = false; this.set(m, 'wind'); this.sound(act === 'spit' ? 'hiss' : m.K.heft > 8 ? 'gru' : 'rit_nho', m.p, .9); }
  eta(m, P) {
    if (m.hp <= 0 || m.act === 'hop') return 9; if (m.act === 'dive') { const t = super.eta(m, P); return t < 9 ? Math.max(0, t - .1) : t; }   // thân to hơn khủng long bay nên quệt trúng sớm hơn một chút
    const wind = m.state === 'wind', a = wind ? m.act : m.state, A = m.K[a], k = FPS * (m.K.pace ?? 1); if (a === 'spit' || this.shots.some(s => s.m === m)) { let t = 9; for (const s of this.shots) if (s.m === m) t = Math.min(t, this.incoming(s, P)); if (t < 9 || a !== 'spit') return t; const w = wind ? Math.max(0, m.wt - m.t) + (A.hit - A.up) / k : (A.hit - A.up) / k - m.t / (m.K.pace ? 1 : 1); return w < -.05 ? 9 : Math.max(0, w) + clamp((m.head ?? m.p).distanceTo(P.pos) / 95 - (m.K.nose ? .26 : .1), .15, 1.5); }
    if (!A || !wind && m.done) return 9; const w = wind ? Math.max(0, m.wt - m.t) : 0, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y;
    if (a === 'leap') { if (wind) { const L = this.arc(m, P, A); return w + L.T * L.u * (1 - 10 * (m.K.big ?? 1) / Math.max(24, L.d)); } const L = m.jump, bx = L.b.x - L.a.x, bz = L.b.z - L.a.z, n = Math.hypot(bx, bz) || 1, go = ((P.pos.x - m.o.x) * bx + (P.pos.z - m.o.z) * bz) / n, off = Math.abs((P.pos.x - L.a.x) * bz - (P.pos.z - L.a.z) * bx) / n, rest = L.T - m.t; if (rest < 0) return 9; const end = Math.hypot(P.pos.x - L.b.x, P.pos.z - L.b.z); if (A.quake && end < A.quake && alt < 9) return m.K.nose && off < 15 ? Math.max(0, Math.min(rest, (go - m.K.nose * 1.8) / (n / L.T))) : rest; return go < -3 || off > 10 * (m.K.big ?? 1) ? 9 : Math.max(0, go - (m.K.nose * 1.8 || 16 * Math.sqrt(m.K.big ?? 1))) / (n / L.T); }
    if (alt > A.high || d > (A.quake ?? A.reach) + 15) return 9; return w + Math.max(0, (A.hit - A.up) / k - (wind ? 0 : m.t / (m.K.pace ?? 1)));
  }

  // ---------------------------------------------------------------- đi đứng
  move(m, dt) { if (m.fly !== undefined && m.state === 'leap') { m.o.y = m.fly; return; } /* đang bay giữa cú nhảy: đặt độ cao trước khi tính chỗ trúng đòn */ super.move(m, dt); if (m.K.air || m.sunk !== undefined) return; for (const n of this.city.nests ?? []) { const d = Math.hypot(m.o.x - n[0], m.o.z - n[1]) / 14; if (d < 1) { const y = 5.5 * Math.sqrt(1 - d * d); m.o.y += y; break; } } }   // đứng trên gò tổ thì cao hơn mặt đất
  /** Kẹt vách đá, hẻm sâu thì nhảy vọt qua; con không biết nhảy, hoặc lạc quá xa, thì chui xuống rồi trồi lên ở tổ gần robot. */
  unstick(m, dt, d, P) {
    const K = m.K; m.lost = m.shut || m.v < 3 && d > 60 ? m.lost + dt : Math.max(0, m.lost - dt * 2); const far = K.chief ? 130 : 210; if (K.leap && (m.lost > .9 || d > far && m.cd2 <= 0)) { const to = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); for (let i = 0; i < 9; i++) { const a = to + [0, .25, -.25, .5, -.5, .8, -.8, 1.2, -1.2][i], L = Math.min(K.chief ? 150 : 86, Math.max(40, d - 40)) * (i % 3 ? .8 : 1), x = m.o.x + Math.sin(a) * L, z = m.o.z + Math.cos(a) * L; if (!this.city.open(x, z, K.size * .5, 6)) continue; this.hop(m, x, z); return true; } }
    if (!K.leap && m.lost > .6 && (m.bash ?? 0) < 5 && m.shut) { m.bash = (m.bash ?? 0) + 1; m.lost = -.3; const a = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z), dir = V(Math.sin(a), 0, Math.cos(a)), p = V(m.o.x + dir.x * 13, m.y + 5, m.o.z + dir.z * 13); this.city.smash?.(p, 11, { dir, force: 22 }); this.props.blast(p, 13, 28); this.sound('thud', p, .9); } else if (m.v > 6) m.bash = 0;   // con nặng thì húc vỡ đá, húc đổ cây mà đi
    if (!K.chief && (m.lost > 3.4 || d > 330 && m.t > 2.5)) { this.set(m, 'sink'); return true; } return false;
  }
  hop(m, x, z) { m.lost = 0; m.cd2 = R(.3, .8); m.act = 'hop'; m.wt = .42; m.done = true; this.set(m, 'wind'); m.cue = true; m.act = 'hop'; m.dest = [x, z]; }
  think(m, dt, P) {
    const K = m.K; if (K.pace && !/^(hunt|wind|leap)$/.test(m.state)) m.t -= dt * (1 - K.pace); if (K.air) return this.soar(m, dt, P);
    const dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y, to = Math.atan2(dx, dz), ang = wrap(to - m.yaw), live = P.hp > 0 && !(P.down > 0), A = K[m.act === 'hop' ? 'leap' : m.act];
    switch (m.state) {
      case 'rise': { m.clip = 'Rise'; const c = m.b.act.Rise, T = c ? c.d : 1.4; m.at = Math.min(T - .001, m.t); m.v = 0; if (!m.burst0 && m.t > .18) { m.burst0 = true; const k = K.big ?? 1; P1.copy(m.o); this.fx.dust(P1, 8 * k, 9, { up: 8, life: 2.6, sp: 1.5 }); this.fx.ring(m.o, 24 * k, .5, [14, 4, 1]); this.props.blast(P1, 14 * k, 20); this.sound('burst', m.o, 1); this.sound(K.call, m.o, .9); for (let i = 0; i < 4; i++) this.props.body('chunk_' + (1 + i), P2.copy(m.o), V(R(-14, 14), R(14, 30), R(-14, 14)), null, R(.8, 2), 7, { life: R(6, 12) }); } if (m.t >= T) { m.cd = Math.min(m.cd, .3); this.set(m, 'hunt'); if (Math.random() < .3 || K.heft > 8) this.set(m, 'roar'); } break; }
      case 'sink': { const c = m.b.act.Rise, T = c ? c.d : 1.4, u = m.t / (T * .7); m.clip = 'Rise'; m.at = clamp(T * (1 - u), 0, T - .001); m.v = 0; if (Math.random() < dt * 20) this.fx.dust(P1.copy(m.o), 5, 1, { up: 3, life: 1.8, a: .7 }); if (u >= 1) { m.dug = (m.dug ?? 0) + 1; const n = m.dug < 2 ? this.nest(P) : null; if (n) { m.o.x = n[0]; m.o.z = n[1]; } else { const q = this.ring(P, 46) ?? this.ring(P, 110); if (q) { m.o.x = q[0]; m.o.z = q[1]; } } m.y = this.city.base(m.o.x, m.o.z); m.o.y = m.y; m.yaw = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); m.lost = 0; this.erupt(m); } break; }
      case 'hunt': { m.clip = null; if (this.unstick(m, dt, d, P)) break; const my = this.duty === m && live;
        if (my && m.cd <= 0) { const n = this.choose(m, d, ang, alt); if (n) { this.windup(m, n, K[n].t); break; } }
        if (my) { const near = alt > 14 && K.leap ? 46 : (K.moves.at(-1) === 'claw' ? K.claw.reach : 12) * .82; if (d > near + 2) this.walk(m, P.pos.x, P.pos.z, dt, d > near + 9 ? K.run : K.walk * 1.4, 1.35); else if (alt > 14 && K.leap && d < 32) this.walk(m, m.o.x - dx, m.o.z - dz, dt, K.walk * 1.8, 1.2); else { this.halt(m, dt); this.face(m, to, dt, 1.3); } break; }
        // chưa tới lượt: lượn vòng quanh như bầy sói, mắt không rời con mồi
        const r = (live ? 30 : 74) + K.size * 1.5 + m.lag * 5, a = Math.atan2(-dx, -dz) + m.side * (d > r + 40 ? .25 : .62); if (d > r + 26) this.walk(m, P.pos.x + Math.sin(a) * r, P.pos.z + Math.cos(a) * r, dt, K.run * (d > 110 ? 1 : .8), 1.2); else { if ((m.turnT = (m.turnT ?? R(2, 5)) - dt) < 0) { m.turnT = R(2.5, 6); if (Math.random() < .45) m.side = -m.side; if (Math.random() < .25 && d > 34) { this.set(m, 'roar'); break; } } this.walk(m, P.pos.x + Math.sin(a) * r, P.pos.z + Math.cos(a) * r, dt, K.walk * (K.legs === 4 ? 1.9 : 1.25), 1); } break; }
      case 'wind': { this.halt(m, dt); if (m.act === 'hop') this.face(m, Math.atan2(m.dest[0] - m.o.x, m.dest[1] - m.o.z), dt, 2.6); else this.face(m, to, dt, 1.7); m.clip = A.clip; m.at = A.up / FPS * Math.sin(Math.min(1, m.t / (m.wt * .8)) * Math.PI / 2); if (m.t > m.wt) { const n = m.act; this.set(m, n === 'hop' ? 'leap' : n); m.act = n; m.cd = R(.5, 1.3) * (K.zeal ?? 1); if (n === 'leap' || n === 'hop') this.launch(m, P, A, n === 'hop'); else this.sound(n === 'tail' || n === 'claw' || n === 'claw2' ? 'dao' : 'gru', m.p, .8); if (n === 'leap' || n === 'spit' || n === 'slam') m.cd2 = R(3, 6) * (K.zeal ?? 1); } break; }
      case 'bite': case 'claw': case 'claw2': case 'tail': case 'slam': this.swing(m, dt, P, A, d, alt, to, ang); break;
      case 'spit': { const f = A.up + m.t * FPS; m.clip = A.clip; m.at = f / FPS; this.halt(m, dt); this.face(m, to, dt, .8); if (!m.hitS && f >= A.hit) { m.hitS = true; this.spew(m, P, A.n); } if (f >= A.end) { m.hitS = false; this.stun(m, R(.5, .8)); } break; }
      case 'leap': this.vault(m, dt, P, A, alt); break;
      case 'daze': super.think(m, dt, P); if (m.state === 'hunt') m.lost = 0; break;
      default: super.think(m, dt, P);
    }
    if (!(m.state === 'leap') && m.hp > 0 && m.v > 6 && (m.tk = (m.tk ?? 0) - dt) < 0) { m.tk = .25; this.props.blast(P1.set(m.o.x, m.y + 1, m.o.z), K.size * .7, K.chief ? 24 : 13); }
  }
  /** Đòn nào dùng được lúc này: mỗi con thử các đòn theo thứ tự của nó. */
  choose(m, d, ang, alt) {
    const K = m.K, q = Math.abs(ang); for (const n of K.moves) { const A = K[n]; if (n === 'leap') { if (m.cd2 <= 0 && d > A.min && d < A.max && q < .5 && alt < A.high) return n; continue; } if (n === 'spit') { if ((m.cd2 <= 0 || alt > K.leap?.high) && d > A.min && d < A.max && q < .6 && (alt > 16 || Math.random() < .03)) return n; continue; } if (n === 'slam') { if (m.cd2 <= 0 && d < A.quake - 8 && alt < A.high + 5) return n; continue; } if (A.round) { if (alt < A.high && d < A.reach && (q > .6 || Math.random() < .35)) return n; continue; }   // robot vòng ra sau lưng thì quét đuôi
      if (alt > A.high || q > .6) continue; if (A.far && d < A.far) continue; if (d < A.reach + 2 + m.v * .22 && (n !== 'bite' || Math.random() < .5) && (n !== 'tail' || Math.random() < .5)) return n; } return null;
  }
  /** Đòn cận chiến: lao tới cho vừa tầm rồi chạm. Nhát đầu xong thì nối nhát hai nếu robot còn trong tầm. */
  swing(m, dt, P, A, d, alt, to, ang) {
    const K = m.K, f = A.up + m.t * FPS, left = (A.hit - f) / FPS / (K.pace ?? 1); m.clip = A.clip; m.at = f / FPS; if (left > 0 && !A.quake) { const gap = d - A.reach * .86; this.face(m, to, dt, 1.2); if (gap > 0) { const s = Math.min(gap / Math.max(left, .04), 62) * dt, x = m.o.x + Math.sin(m.yaw) * s, z = m.o.z + Math.cos(m.yaw) * s; if (this.city.walk(x, z, K.deep)) { m.o.x = x; m.o.z = z; } } }
    if (!m.hitS && f >= A.hit) { m.hitS = true; const p = P1.set(m.o.x + Math.sin(m.yaw) * A.reach * .8, m.y + 1, m.o.z + Math.cos(m.yaw) * A.reach * .8); if (A.quake) { this.stamp(m, P, A, d, alt); this.fx.add(3, P2.copy(p).setY(m.y + 2), V(), .2, 5, 11, K.glow.map(x => x * .6)); } else { if (!m.done && alt < A.high && d < A.reach + 4 && (A.round || Math.abs(ang) < 1.05)) { m.done = true; this.sound(m.state === 'bite' ? 'bite' : 'chat', m.head ?? m.p, .9); P.hurt(K.dmg, m.p, m); } else this.sound(m.state === 'bite' ? 'bite' : 'swing', m.p, .7); this.props.blast(p, 7 * (K.big ?? 1), 18); if (m.state === 'tail') { const e = P2.copy(m.tip ?? p); this.fx.dust(e, 5 * (K.big ?? 1), 4, { up: 3, life: 2 }); this.sound('thud', e, 1); } } }
    if (m.state === 'daze') return; if (A.then && f >= A.hit + 5 && P.hp > 0 && !(P.down > 0) && d < K[A.then].reach + 12 && alt < A.high + 3 && m.chain !== false && (m.chain ?? 0) < (K.combo ?? 1)) { m.hitS = false; m.chain = (m.chain ?? 0) + 1; this.windup(m, A.then, K[A.then].t, 0); return; } if (f >= A.end) { m.hitS = false; m.chain = undefined; this.stun(m, R(.85, 1.15)); }
  }
  // ---------------------------------------------------------------- nhảy vồ
  /** Đường nhảy tới robot: rơi trúng chỗ nó sắp tới; robot đang bay thì vọt qua đúng tầm người nó. u: phần đường bay lúc tới nơi. */
  arc(m, P, A) { const a = m.o, alt = Math.max(0, P.pos.y - m.y), d = Math.hypot(P.pos.x - a.x, P.pos.z - a.z), up = alt > 12, T = clamp(.48 + d / 105, .7, 1.5) * (m.K.pace ? 1.25 : 1); return { T, u: up ? .62 : .93, d, up, h: up ? alt + 8 : 5 + d * .12 * (m.K.big ?? 1) }; }
  launch(m, P, A, hop) {
    const C = this.city, L = hop ? null : this.arc(m, P, A), a = V(m.o.x, m.y, m.o.z), b = V(); let T, h; if (hop) { b.set(m.dest[0], 0, m.dest[1]); const d = Math.hypot(b.x - a.x, b.z - a.z); T = (.5 + d / 92) * (m.K.pace ? 1.15 : 1); h = 8 + d * .2; } else { T = L.T; h = L.h; const k = (this.ahead ?? .45) * T * L.u; b.set(P.pos.x + P.vel.x * k, 0, P.pos.z + P.vel.z * k).sub(a).multiplyScalar(L.up ? 1 / L.u : 1.02); if (m.K.nose && !L.up) b.multiplyScalar(Math.max(.4, 1 - m.K.nose / (b.length() || 1))); b.add(a);   // thân dài thì đáp trước mặt robot cho vuốt bổ trúng, không bay qua đầu
      for (let i = 0; i < 6 && !C.walk(b.x, b.z, m.K.deep + 2); i++) b.lerp(a, .16); }
    b.y = C.base(b.x, b.z); for (let i = 1; i < 10; i++) { const u = i / 10, c = 4 * u * (1 - u); h = Math.max(h, (C.base(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u) - a.y - (b.y - a.y) * u) / c + 7); }   // vượt qua gò đất nằm giữa đường
     m.jump = { a, b, T, h: Math.min(h, 90) }; m.land = false; m.yaw = Math.atan2(b.x - a.x, b.z - a.z); this.fx.dust(P1.copy(a), 6 * (m.K.big ?? 1), 6, { up: 2, life: 2 }); this.sound(m.K.call, m.p, hop ? .4 : .9); this.sound('dive', m.p, .6);
  }
  vault(m, dt, P, A, alt) {
    const L = m.jump, K = m.K, u = m.t / L.T; m.clip = 'Leap'; m.v = 0; if (u < 1) { const s = clamp(u, 0, 1); m.o.x = L.a.x + (L.b.x - L.a.x) * s; m.o.z = L.a.z + (L.b.z - L.a.z) * s; m.fly = L.a.y + (L.b.y - L.a.y) * s + 4 * L.h * s * (1 - s); m.at = (A.up + (s < .1 ? s / .1 * (A.roi - A.up) : A.roi - A.up + (s - .1) / .9 * (A.cham - A.roi))) / FPS; m.pit = damp(m.pit, clamp(-(1 - 2 * s) * L.h * 2.2 / Math.max(20, Math.hypot(L.b.x - L.a.x, L.b.z - L.a.z)), -.5, .45), 9, dt);
      if (!m.done && m.warnOk !== false && s > .25 && this.brush(m, P)) { m.done = true; P.hurt(K.dmg * 1.15, m.p, m, true); } return; }
    if (!m.land) { m.land = true; m.fly = undefined; m.o.x = L.b.x; m.o.z = L.b.z; m.y = L.b.y; const k = K.big ?? 1, e = Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z); this.fx.dust(P1.copy(L.b).setY(L.b.y + 1), 8 * k, 8, { up: 2.5, life: 2.6 }); this.fx.ring(L.b, 22 * k, .5, K.glow.map(x => x * .5)); this.props.blast(P1, 9 * k, 20); this.sound('thud', L.b, 1); this.sound('buoc', L.b, k > 1 ? 1.4 : .8); if (A.quake && m.act !== 'hop') { this.fx.ring(L.b, A.quake * 1.15, .7, K.glow); this.fx.crater(L.b.x, L.b.z, 18); this.sound('land', L.b, 1.2); } if (!m.done && e < (A.quake ?? 11) && alt < (A.quake ? 9 : 13)) { m.done = true; P.hurt(K.dmg * (A.quake ? 1.15 - .4 * e / A.quake : 1), m.p, m, true); } }
    const f = A.cham + (m.t - L.T) * FPS * (K.pace ?? 1); m.at = f / FPS; if (f >= A.end - (m.act === 'hop' ? 8 : 0)) { const hop = m.act === 'hop'; m.land = false; if (hop) this.set(m, 'hunt'); else this.stun(m, R(.8, 1.1)); }
  }
  /** Thân đang bay có quệt trúng robot không. */
  brush(m, P) { const x = P.pos.x, y = P.pos.y, z = P.pos.z; for (const g of m.vol) if ((g[4] === 'head' || g[4] === 'body' || g[4] === 'leg') && Math.hypot(g[0] - x, clamp(g[1], y + 2, y + 15) - g[1], g[2] - z) < g[3] + 3.4) return true; return false; }

  // ---------------------------------------------------------------- khạc độc
  spew(m, P, n) { const o = (m.head ? P1.copy(m.head) : P1.copy(m.p)).clone(), T = clamp(o.distanceTo(P.pos) / 95, .25, 1.6), k = m.K.acid ? .75 : m.K.big ?? 1;   // nhiều bãi mà bãi nào cũng to thì loá màn hình
    for (let i = 0; i < n; i++) { const a = V(P.pos.x, P.pos.y + 8, P.pos.z).addScaledVector(P.vel, T * .55), side = (i - (n - 1) / 2) * 7.5; a.x += Math.cos(m.yaw) * side; a.z -= Math.sin(m.yaw) * side; const v = a.sub(o).divideScalar(T); v.y += 9 * T; this.shots.push({ m, p: o.clone(), v, t: 0, c: m.K, k }); } this.fx.add(3, o, V(), .18, 6 * k, 11 * k, m.K.glow); this.sound('khac', o, 1); }
  acid(dt, P) {
    for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i], g = s.c.glow; s.t += dt; s.v.y -= 18 * dt; s.p.addScaledVector(s.v, dt); this.fx.add(3, s.p, V(), .09, 4.2 * s.k, 2.6 * s.k, g.map(x => x * .3)); if (Math.random() < dt * 60) this.fx.add(2, s.p, V(R(-5, 5), R(-5, 5), R(-5, 5)), .5, .18, .05, g, { g: -12, a: 0 }); const hit = P.hp > 0 && !(P.down > 0) && Math.hypot(P.pos.x - s.p.x, clamp(s.p.y, P.pos.y + 2, P.pos.y + 15) - s.p.y, P.pos.z - s.p.z) < 6 + s.k;
      if (hit) P.hurt(s.c.acid ?? (s.c.chief ? 8 : 6), s.p, s.m, true); if (hit || s.t > 4 || s.p.y < this.city.base(s.p.x, s.p.z) + .5 || this.city.cellAt(s.p.x, s.p.y, s.p.z)) { this.fx.add(3, s.p, V(), .24, 10 * s.k, 15 * s.k, g); this.fx.sparks(s.p, 9, 20, g); this.fx.dust(s.p, 4 * s.k, 3, { col: s.c.ich, life: 1.8, up: 1, a: .6 }); this.sound('splat', s.p, .8); this.shots.splice(i, 1); } }
  }
  /** Quỷ Cánh: lượn trên đầu, tới lượt thì bổ nhào hoặc đứng lại giữa trời khạc độc. */
  soar(m, dt, P) {
    const K = m.K, S = K.spit; if (m.state === 'hunt' && this.duty === m && m.cd <= 0 && P.hp > 0) { const d = m.o.distanceTo(P.pos), q = Math.abs(wrap(Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z) - m.yaw)); m.pick ??= Math.random() < .45 ? 'spit' : 'dive'; if (m.pick === 'spit' && d > 45 && d < 125 && q < .7) { m.pick = undefined; this.windup(m, 'spit', S.t); return; } }
    if (m.state === 'wind' && m.act === 'spit' || m.state === 'spit') { const wind = m.state === 'wind', f = wind ? S.up * Math.sin(Math.min(1, m.t / (m.wt * .8)) * Math.PI / 2) : S.up + m.t * FPS, a = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z), lo = this.city.top(m.o.x, m.o.z); m.clip = 'Spit'; m.at = f / FPS; m.yaw = wrap(m.yaw + clamp(wrap(a - m.yaw), -2.2 * dt, 2.2 * dt)); m.v = damp(m.v, 0, 2.4, dt); m.w = 0; m.rol = damp(m.rol, 0, 5, dt); m.pit = damp(m.pit, -.12, 4, dt); m.vy = damp(m.vy, clamp(Math.max(lo + 24, P.pos.y + 30) - m.o.y, -10, 12), 2, dt); m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; m.o.y += m.vy * dt; if (wind) { if (m.t > m.wt) { this.set(m, 'spit'); m.act = 'spit'; m.hitS = false; } } else { if (!m.hitS && f >= S.hit) { m.hitS = true; this.spew(m, P, S.n); } if (f >= S.end) { m.hitS = false; m.cd = R(2, 4); m.v = 14; this.set(m, 'hunt'); } } return; }
    if (m.state === 'dive') m.pick = undefined; super.soar(m, dt, P); if (m.state === 'hunt' && m.cd > 4) m.cd = R(2, 4);
  }
}
