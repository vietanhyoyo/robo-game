// Titan của thành tường cao: Tiến Công đấm đá như võ sĩ, Hàm nhỏ mà nhanh, phi bốn chi tới ngoạm, Búa Chiến quét búa và gọi gai, Thiết Giáp đấm đá nặng và húc vai, trùm cuối là Titan Đại Hình đỏ cao hơn cả tường thành.
// Luật chung (lượt đánh, chớp báo, choáng, nhảy vồ, trận chia đợt) dùng lại của aliens.js và dinos.js. Ở đây là thứ chỉ titan có: hoá hình trong sét và hơi nước, phá cổng, xéo nhà mà đi, giáp, chỗ yếu sau gáy, và các đòn to của Đại Hình.
// Mốc khung, tốc độ bước đọc từ data/titan.json (blender/scripts/titan/gop_so.py gộp lại), nên sửa động tác xong không phải chép số sang đây.
import * as THREE from 'three';
import { KINDS, SOON } from './mobs.js';
import { Dinos } from './dinos.js';
import { Aliens } from './aliens.js';
import { glb } from './load.js';
import { LIMB, tipOf, pull, release } from './strike.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = a => a[Math.random() * a.length | 0], FPS = 30;
const P1 = V(), P2 = V(), P3 = V(), M4 = new THREE.Matrix4(), FR = new THREE.Frustum(), SPH = new THREE.Sphere(), HOI = [.86, .86, .87], SET = [34, 27, 9];   // HOI: màu hơi nước; SET: màu sét

// tall: cao mấy mét. size: nửa thân. Đòn: clip; high: robot cao hơn thì với không tới; t: lấy đà mấy giây; then: nhát nối, nhiều tên thì bốc thăm; w: hay dùng cỡ nào khi chọn đòn mở màn; gait: lao tới bằng động tác nào. reach chỉ dùng khi tệp số chưa ghi tầm với. Khung up, hit, end lấy từ data/titan.json
// open: đòn tay hay hàm được mở màn từ xa, vừa lao tới vừa lấy đà. zip: lấy trớn nhanh gấp mấy lần
const BODY = { r: 6, s: [1, 1], h: 0, ich: [.60, .24, .20], glow: [30, 9, 5], deep: 7, steps: {}, legs: 2, call: 'gam_titan', down: 40, paw: 14 };
const A0 = (clip, o) => ({ clip, up: 14, hit: 20, end: 42, reach: 18, high: 24, t: .85, ...o });
export const TITAN = {
  tt_tiencong: { ...BODY, name: 'Titan Tiến Công', tall: 30, hp: 3300, daze: 290, brk: 6, links: 2, dmg: 12, pt: 6500, walk: 11, run: 38, turn: 1.9, zip: 1.6, heft: 10, size: 9, moves: ['leap', 'slam', 'claw5', 'claw'],
    claw5: A0('Claw5', { t: .6, w: 3, gait: 'Run', then: 'claw' }), claw: A0('Claw', { t: .66, w: 4, then: ['claw2', 'claw4'] }), claw2: A0('Claw2', { t: .6, then: 'claw3' }), claw3: A0('Claw3', { t: .6 }), claw4: A0('Claw4', { t: .6 }), slam: A0('Slam', { high: 8, t: .8, w: .5, quake: 32, red: true }), leap: A0('Leap', { w: .7,  roi: 20, cham: 38, end: 54, min: 40, max: 104, high: 46, t: .72, red: true }) },
  tt_ham: { ...BODY, name: 'Titan Hàm', tall: 22, hp: 1700, daze: 170, brk: 4.5, links: 1, dmg: 9, pt: 3400, walk: 13, run: 66, turn: 3.6, zip: 3, open: 'bite', heft: 5, size: 7, legs: 4, call: 'rit_titan', down: 30, moves: ['leap', 'bite', 'claw'],
    bite: A0('Bite', { t: .62, w: 5, high: 16, then: 'bite2' }), bite2: A0('Bite2', { t: .6, high: 16, then: 'bite3' }), bite3: A0('Bite3', { t: .62, high: 18 }), claw: A0('Claw', { t: .62, w: .9, high: 16, then: 'bite' }), leap: A0('Leap', { w: 2,  roi: 19, cham: 37, end: 54, min: 30, max: 96, high: 58, t: .66, red: true }) },
  tt_bua: { ...BODY, name: 'Titan Búa Chiến', tall: 32, hp: 5200, daze: 360, brk: 6, links: 2, dmg: 14, pt: 9000, walk: 10, run: 30, turn: 1.5, zip: 1.5, heft: 13, size: 10, ich: [.72, .72, .76], glow: [14, 20, 32], moves: ['spike', 'slam', 'claw'],
    claw: A0('Claw', { t: .78, high: 22, then: 'claw2', reach: 30 }), claw2: A0('Claw2', { t: .66, high: 22, then: 'slam', reach: 30 }), slam: A0('Slam', { high: 9, t: .86, quake: 38, red: true }), spike: A0('Spike', { min: 36, max: 135, high: 130, t: .78, red: true }) },
  tt_giap: { ...BODY, name: 'Titan Thiết Giáp', tall: 34, hp: 5600, daze: 400, brk: 7, links: 3, dmg: 15, pt: 10500, walk: 9, run: 28, rush: 46, turn: 1.5, zip: 2.2, heft: 18, size: 11, armor: .55, ich: [.55, .44, .30], glow: [32, 20, 7], moves: ['charge', 'slam', 'claw'],
    claw: A0('Claw', { t: .76, w: 4, high: 24, then: ['claw2', 'claw2', 'claw4'] }), claw2: A0('Claw2', { t: .64, high: 24, then: ['claw3', 'claw3', 'slam'] }), claw3: A0('Claw3', { t: .64, high: 20 }), claw4: A0('Claw4', { t: .64, high: 20 }), slam: A0('Slam', { high: 9, t: .86, w: .4, quake: 36, red: true }), charge: A0('Gear', { w: 2,  min: 42, max: 165, high: 17, t: .85, red: true }) },
  tt_daihinh: { ...BODY, name: 'Titan Đại Hình', chief: true, big: 3, tall: 140, hp: 30000, daze: 1300, brk: 9, links: 3, dmg: 20, pt: 80000, show: 460, walk: 16, run: 16, turn: .46, heft: 400, size: 22, call: 'gam_daihinh', down: 90, glow: [40, 9, 3], ich: [.66, .22, .16], moves: ['steam', 'stomp', 'sweep', 'slam', 'kick'],
    kick: A0('Kick', { reach: 62, high: 44, t: 1, rad: 24 }), sweep: A0('Sweep', { reach: 66, high: 28, t: 1.05 }), slam: A0('Slam', { reach: 50, high: 26, t: 1.1, quake: 46, red: true }), stomp: A0('Stomp', { reach: 20, high: 26, t: .95, quake: 52, red: true }), steam: A0('Steam', { high: 135, t: 1.4, rad: 86, tat: 80, red: true }) },
};
Object.assign(KINDS, TITAN);

export const TWAVES = [
  ['Cổng thành đã vỡ', { tt_tiencong: 2 }], ['Bầy titan hàm', { tt_ham: 4 }], ['Búa kết tinh', { tt_bua: 1, tt_tiencong: 2 }], ['Bức tường thép', { tt_giap: 1, tt_ham: 3 }], ['Titan tràn vào thành', { tt_giap: 1, tt_bua: 1, tt_tiencong: 2, tt_ham: 2 }], ['Titan Đại Hình', { tt_daihinh: 1, tt_tiencong: 2 }],
];
const PAUSE = 7, HARDER = .1, ORDER = ['tt_daihinh', 'tt_tiencong', 'tt_ham', 'tt_bua', 'tt_giap'], HUGE = /^(kick|sweep|slam|stomp|steam)$/;
const FOOT = [38, 15]; // chỗ bàn chân trái Đại Hình giậm xuống: trước mặt, lệch trái (đo từ động tác Stomp)
const BUSY = /^(wind|bite\d?|claw\d?|slam|tail|leap|spit|dive|charge|spike|kick|sweep|stomp|steam|gate)$/;
// Nhịp của đòn: co người xong trong COIL giây rồi ghìm căng, hết giờ lấy đà thì bung. Đại Hình nặng hơn nên động tác được tua nhanh: lúc vung, lúc thu về
const COIL = .25, MELEE = /^(claw|bite)\d?$/, HEAVE = 1.6, BACK = 1.35, ease = u => 1 - (1 - clamp(u, 0, 1)) ** 3, soft = u => (u = clamp(u, 0, 1)) * u * (3 - 2 * u);

// Nhịp của cả đàn, mỗi cặp số là từ mấy tới mấy giây. rest: con khác chờ bao lâu sau một cú lấy đà; chief: trùm cũng vậy; stun, combo: đánh xong một nhát hay cả chuỗi thì hở bao lâu; after: cả đàn nghỉ sau đó; cd: con vừa đánh chờ bao lâu; cd2: chờ bao lâu mới nhảy vồ, giậm, húc tiếp;
// huge: Đại Hình hở bao lâu; first, link: bao nhiêu phần lần thì nối nhát thứ hai, các nhát sau; grow: mỗi đợt nối thêm; hurt: robot vừa trúng đòn thì cả đàn chờ nhiều nhất bao lâu; far: robot văng ra ngoài vòng nện mấy mét vẫn nện nối; balk: với không tới thì bỏ đòn tay bao lâu. HOT của titan; CALM cho ma quái ở vương quốc (fiends.js), bản đồ đó phải thưa hơn.
const HOT = { rest: [.1, .3], chief: [.2, .5], stun: [.3, .5], combo: [.55, .8], after: [.1, .3], cd: [.08, .3], cd2: [3, 5.5], huge: [.6, .9], first: .95, link: .78, grow: .03, hurt: .75, far: 6, balk: 5 };
export const CALM = { rest: [.35, .75], chief: [1, 1.6], stun: [.5, .75], combo: [.8, 1.05], after: [.4, .75], cd: [.25, .7], cd2: [2.5, 5], huge: [1.1, 1.5], first: .85, link: .5, grow: .04, hurt: 9, far: -6, balk: 0 };

/** Sét vàng đánh xuống chỗ titan hoá hình: mấy khúc gấp khúc nối nhau, chớp tắt vài lần rồi mất. */
class Bolt {
  constructor(fx, n = 9) { this.L = Array.from({ length: n }, () => fx.ray([1, .62, .12], [80, 66, 34], [.6, .2])); this.t = 9; this.T = .5; this.a = V(); this.h = 300; }
  strike(p, h = 300, w = 3) { this.a.copy(p); this.h = h; this.w = w; this.t = 0; this.jag(); }
  jag() { const n = this.L.length; let x = this.a.x + R(-30, 30), z = this.a.z + R(-30, 30), y = this.a.y + this.h; this.L.forEach((m, i) => { const u = (i + 1) / n, nx = this.a.x + R(-15, 15) * (1 - u), nz = this.a.z + R(-15, 15) * (1 - u), ny = this.a.y + this.h * (1 - u); m.material.uniforms.A.value.set(x, y, z); m.material.uniforms.B.value.set(nx, ny, nz); x = nx; y = ny; z = nz; }); }
  tick(dt) { if (this.t > this.T) return; const k = Math.floor(this.t / .09); this.t += dt; if (Math.floor(this.t / .09) !== k) this.jag(); const on = this.t < this.T, q = on ? (1 - this.t / this.T) * (Math.floor(this.t / .05) % 3 ? 1 : .35) : 0; for (const m of this.L) { m.visible = on; m.material.uniforms.w.value = this.w * q; } }
}

export class Titans extends Aliens {
  constructor(g) { super(g); this.beat = HOT; this.waves = TWAVES; this.sum = TWAVES.map(w => Object.values(w[1]).reduce((a, b) => a + b)); this.calls = [[.66, { tt_tiencong: 1, tt_ham: 2 }], [.33, { tt_giap: 1, tt_ham: 1 }]].map(c => ({ at: c[0], who: c[1], used: false })); this.intro = null; this.begun = false; this.bolts = [new Bolt(this.fx), new Bolt(this.fx)]; this.spikes = []; this.ahead = .85; this.gust = this.fx.trail(40, [.5, .47, .43]); }
  get alive() { return this.list.filter(m => m.hp > 0 && !m.ghost); }
  get done() { return Math.min(1, super.done); }
  /** Tải Đại Hình trước vì nó mở màn, rồi tới bốn loài kia và bộ gai. */
  async fetch(warm) {
    const num = await fetch('data/titan.json').then(r => r.json()).catch(e => { console.warn('Không nạp được số đo titan', e); return {}; }); glb('data/tt_phu.bin', 'low').then(async g => { this.props.adopt(g); await warm(); }).catch(e => console.warn('Không nạp được gai', e));
    for (const k of ORDER) try { this.learn(k, await glb(`data/${k}.bin`, 'low')); this.fit(KINDS[k], num[k] ?? {}, this.models[k]); this.span0(k); await warm(); const lack = ['Idle', 'Walk', 'Roar', 'Rise', 'Hurt', 'Stun', 'Die'].filter(c => !this.models[k].clips[c]); if (lack.length) console.warn(k + ' thiếu động tác ' + lack.join(', ')); if (lack.includes('Idle') || lack.includes('Walk') || lack.includes('Die')) throw new Error('chưa đủ động tác để ra trận'); this.models[k].ready = true; } catch (e) { console.warn('Không nạp được ' + k, e); } this.full = true;
  }
  /** Chép số đo của động tác vào bảng đòn; đòn nào chưa có động tác thì bỏ khỏi danh sách. */
  fit(K, J, M) {
    if (J.cao) K.tall = J.cao; if (J.Walk) K.walk = J.Walk.v ?? K.walk; if (J.Run) K.run = J.Run.v ?? K.run; else if (J.Walk) K.run = K.walk; if (J.Charge?.v) K.rush = J.Charge.v; K.steps = {}; for (const n of ['Walk', 'Run', 'Charge', 'Dash']) if (J[n]?.buoc) K.steps[n] = J[n].buoc; if (J.Die?.cham) K.down = J.Die.cham; K.peek = J.Peek; K.roarAt = J.Roar?.ha;
    for (const n of ['claw', 'claw2', 'claw3', 'claw4', 'claw5', 'slam', 'bite', 'bite2', 'bite3', 'leap', 'charge', 'spike', 'kick', 'sweep', 'stomp', 'steam']) { const A = K[n], j = A && J[A.clip]; if (!j) continue; A.up = j.up ?? j.het; A.hit = j.hit ?? j.cham ?? j.het; A.end = j.het; if (j.tam && !A.own) A.reach = j.tam; if (j.roi) A.roi = j.roi; if (j.cham) A.cham = j.cham; if (j.tat) A.tat = j.tat; }
    K.moves = K.moves.filter(n => M.clips[K[n].clip] && (n !== 'charge' || M.clips.Charge)); K.dash = J.Dash?.v ?? K.run; K.gait = M.clips.Dash ? 'Dash' : 'Run'; for (const n in K) if (MELEE.test(n) && K[n]?.then) K[n].then = [].concat(K[n].then).filter(q => M.clips[K[q].clip]); K.near = Math.min(...K.moves.filter(n => /claw|bite|kick/.test(n)).map(n => K[n].reach), 60);
  }
  /** Đo một lần: lúc chạm thì nắm đấm (bàn chân, hàm, đầu búa) cách gốc bao xa, lệch trái phải bao nhiêu. Nhờ vậy titan biết phải đứng đâu, xoay bao nhiêu cho trúng. */
  span0(k) { const K = KINDS[k], b = this.stock[k][0]; for (const n in LIMB[k] ?? {}) { const A = K[n], a = A && b.act[A.clip]; if (!a) continue; a.a.enabled = true; a.a.paused = false; a.a.time = A.hit / FPS; a.a.setEffectiveWeight(1); b.mixer.update(0); b.outer.position.set(0, 0, 0); b.outer.rotation.set(0, 0, 0); b.outer.updateMatrixWorld(true); const p = tipOf(b, k, n, P1); if (p) { A.go = Math.hypot(p.x, p.z); A.off = Math.atan2(p.x, p.z); A.ty = p.y; } a.a.enabled = false; a.a.setEffectiveWeight(0); } }
  /** Ban ngày nên không cần viền sáng như quái hành tinh. Chân Đại Hình tính là thân để robot đứng dưới đất ngắm và đánh được. */
  body0(kind) { if (kind === 'tt_daihinh') for (const q of this.models[kind].balls) if (/^(thigh|shin|meta|toe|hand|fore)/.test(q.b)) q.tag = 'body'; const b = Dinos.prototype.body0.call(this, kind); b.lit = []; b.outer.traverse(q => { if (q.isMesh && q.material.emissiveMap) b.lit.push([q.material, q.material.emissiveIntensity]); }); return b; }

  // ---------------------------------------------------------------- mở màn và sáu đợt
  /** Sét đánh, hơi nước phun: titan hiện ra ở p. k: to cỡ nào. */
  spark(p, k = 1) { const b = this.bolts.find(q => q.t > q.T) ?? this.bolts[0], fx = this.fx; b.strike(p, 320, 2.2 + k); fx.add(3, P1.copy(p).setY(p.y + 12 * k), V(), .35, 26 * k, 60 * k, SET); fx.flash(P1.copy(p).setY(p.y + 20 * k), [1, .78, .35], 9e4 * k, .5); fx.ring(p, 44 * k, .6, [16, 12, 4]); this.steam(p, 10 * k, 8 + 6 * k | 0, 16 * k); this.sound('set', p, 1); this.sound('hoi', p, .5); }
  /** Cụm hơi nước trắng quanh p. */
  steam(p, r, n, up = 14, a = .55, life = 1) { const fx = this.fx, q = V(); n = fx.thin(n); for (let i = 0; i < n; i++) { const u = R(0, 6.28), d = Math.sqrt(Math.random()) * r, c = R(.9, 1.06); q.set(p.x + Math.cos(u) * d, p.y + R(0, r * .6), p.z + Math.sin(u) * d); fx.add(0, q, V(Math.cos(u) * r * .35, up * R(.5, 1.2), Math.sin(u) * r * .35), R(2.4, 4.6) * life, r * .55, r * R(1.5, 2.5), HOI.map(x => x * c), { g: R(1, 4), drag: .9, spin: R(-.2, .2), a: fx.thick(a) }); } }
  director(dt, P) {
    this.time += dt; this.back.length = 0; if (!this.begun) return this.opening(dt, P); if (this.won || P.down > 0 && !this.list.length) return; const W = this.waves;
    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.begin(this.wave + 1, P); return; }
    const C = this.chief; if (C && C.hp <= 0 && this.wave >= W.length) { this.queue.length = 0; if ((this.routT = (this.routT ?? 1.4) - dt) < 0) { const o = this.list.find(m => m.hp > 0); if (o) { this.routT = .3; this.damage(o, 1e5, V(o.p.x - C.p.x, 8, o.p.z - C.p.z).normalize(), 30); } } }   // Đại Hình gục thì titan khác gục theo
    if (C?.hp > 0) for (const c of this.calls) if (!c.used && C.hp < C.hp0 * c.at) { c.used = true; for (const k in c.who) for (let i = 0; i < c.who[k]; i++) this.queue.push(k); if (!HUGE.test(C.state)) this.set(C, 'roar'); this.say?.('Titan Đại Hình gọi đồng loại!', 2.6); }
    const live = this.list.filter(m => m.hp > 0); if (!this.queue.length && !live.length) { this.clear(P); return; } if ((this.spawnT -= dt) > 0 || !this.queue.length || live.length >= Math.max(3, this.max - 1)) return;
    const i = this.queue.findIndex(k => this.models[k]?.ready); if (i < 0) { if (this.full) this.swap(); return; } const k = this.queue.splice(i, 1)[0]; this.spawnT = live.length < 2 ? .9 : R(1.6, 3); this.emerge(k, P);
  }
  /** Loài nào không nạp được thì loài khác ra thay, để không đợt nào bị trống. */
  swap() { const has = ORDER.slice(1).filter(k => this.models[k]?.ready); this.queue = has.length ? this.queue.map((_, i) => has[i % has.length]).slice(0, 3) : []; }
  begin(n, P) { this.wave = n; const W = this.waves[n - 1], q = []; for (const k in W[1]) for (let i = 0; i < W[1][k]; i++) q.push([k, (i + R(.2, .8)) / W[1][k] + (KINDS[k].chief ? -2 : 0)]); this.queue = q.sort((a, b) => a[1] - b[1]).map(x => x[0]); this.spawnT = .4; this.onWave?.(n, this.full && !this.queue.some(k => this.models[k]?.ready) ? 'Titan tràn vào phố' : W[0]); this.sound('coi', P.pos, 1); }
  clear(P) { this.chief = null; for (const c of this.calls) c.used = false; if (this.wave >= this.waves.length) { this.won = true; this.onWin?.(); return; } this.pause = PAUSE; this.onClear?.(this.wave); P.hp = Math.min(100, P.hp + 30); for (const m of P.team) m.hp = Math.min(100, m.hp + 30); }
  /** Mở màn: sét đánh ngoài cổng, đầu Đại Hình nhô lên khỏi mặt tường, nhìn xuống thị trấn rồi sút thủng cổng và tan vào hơi nước. */
  opening(dt, P) {
    const g = this.city.gates?.[0], M = this.models.tt_daihinh, S = this.intro; if (!g) { this.begun = true; return; }
    if (!S) { if ((this.openT = (this.openT ?? 1.6) - dt) > 0) return; if (!(M?.ready && M.clips.Peek && KINDS.tt_daihinh.peek) && !(this.full || this.openT < -14)) return; const K = KINDS.tt_daihinh, show = !!(M?.ready && M.clips.Peek && K.peek); this.intro = { t: 0, m: null, hit: show ? K.peek.hit / FPS : 1.6, tay: show ? K.peek.tay / FPS : 9e9, thup: show ? K.peek.thup / FPS : 9e9, end: show ? K.peek.het / FPS : 4, show }; const at = V(g.x + g.s * 44, 0, g.z + g.c * 44); at.y = this.city.base(at.x, at.z); this.intro.at = at; this.spark(at, 3); this.sign?.('Ngoài tường thành', 'Có thứ gì đó cao hơn cả bức tường'); this.sound('coi', P.pos, 1); return; }
    const was = S.t; S.t += dt; this.cine = S.show && S.t < S.hit + 1.3 ? 1 : 0; (this.gaze ??= V()).set(g.x, S.at.y + 66, g.z); const on = t => was < t && S.t >= t; if (S.show && !S.m && S.t > .25) { const m = S.m = this.raise('tt_daihinh', S.at.x, S.at.z); m.ghost = true; m.yaw = g.a + Math.PI; m.met = false; m.mouth = m.head; this.chief = m; this.set(m, 'peek'); m.clip = 'Peek'; m.at = 0; this.pose(m, .01, true); m.mouth = m.head; }
    if (on(S.tay)) { const p = S.m?.b.bone('hand_L')?.getWorldPosition(P2) ?? S.at; this.fx.dust(p.clone(), 12, 8, { up: 1, life: 4, col: [.5, .48, .45] }); this.sound('buoc', p, 1.6); this.sound('crack', p, .9); }
    if (on(S.tay + 1.1)) this.sound('gam_daihinh', S.m?.head ?? S.at, 1.2); if (on(S.hit)) { this.city.breach(1); this.say?.('Cổng thành vỡ rồi!', 3); } if (on(S.thup)) { this.steam(P1.copy(S.at).setY(S.at.y + 40), 46, 44, 26, .8); this.steam(P1.copy(S.at).setY(S.at.y + 96), 34, 30, 20, .8); this.sound('hoi', S.at, 1.2); }
    if (S.t >= S.end) { if (S.m) { S.m.hp = 0; S.m.gone = true; } this.chief = null; this.cine = 0; this.begun = true; this.pause = .6; }
  }
  /** Đợt đầu chạy vào từ cổng vỡ; về sau lúc thì qua cổng, lúc thì hoá hình ngay trong phố. */
  emerge(k, P) {
    if (KINDS[k].chief) return this.enthrone(k, P); const C = this.city, g = C.gates?.[0], far = g ? Math.hypot(P.pos.x - g.x, P.pos.z - g.z) : 1e9, gate = g && (this.wave === 1 || far < 330 && Math.random() < .4); let x, z;
    if (gate) { const u = R(-46, 46), t = R(64, 104); x = g.x + g.c * u + g.s * t; z = g.z - g.s * u + g.c * t; } else [x, z] = this.ring(P, 105) ?? [P.pos.x + 90, P.pos.z]; const m = this.spawn(k, x, z); m.yaw = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); this.erupt(m); return m;
  }
  /** Chỗ trống cách robot chừng d mét: quảng trường, sân, ngã tư; không có thì giữa phố, nhà ở đó sập. */
  ring(P, d) { const C = this.city, s = C.side(P.pos.x, P.pos.z), L = (C.info.trong ?? []).map(([x, z, r]) => { const a = R(0, 6.28), q = R(0, r * .6); return [x + Math.sin(a) * q, z + Math.cos(a) * q]; }).filter(([x, z]) => C.side(x, z) === s && !this.list.some(m => Math.hypot(m.o.x - x, m.o.z - z) < 24)).map(p => [p, Math.hypot(p[0] - P.pos.x, p[1] - P.pos.z)]).filter(q => q[1] > 46 && q[1] < 210).sort((a, b) => Math.abs(a[1] - d) - Math.abs(b[1] - d)); if (L.length) return L[Math.min(L.length - 1, Math.random() * 2.4 | 0)][0]; const h = C.heavy; C.heavy = true; let b = null; for (let i = 0; i < 24 && !b; i++) { const a = R(0, 6.28), q = d * R(.7, 1.3), x = P.pos.x + Math.sin(a) * q, z = P.pos.z + Math.cos(a) * q; if (C.side(x, z) === s && C.open(x, z, 9, 4)) b = [x, z]; } C.heavy = h; return b; }
  enthrone(k, P) { const g = this.city.gates?.[0], [x, z] = g ? [g.x + g.s * 66, g.z + g.c * 66] : this.ring(P, 160) ?? [0, 0], m = this.spawn(k, x, z); this.chief = m; m.yaw = g ? g.a + Math.PI : 0; m.met = false; m.mouth = m.head; this.erupt(m); this.say?.('Titan Đại Hình đã trở lại!', 4); return m; }
  erupt(m) { this.set(m, 'rise'); m.clip = 'Rise'; m.at = 0; m.burst0 = true; const k = m.K.big ?? 1; this.spark(m.o, k); this.city.trample(m.o.x, m.o.z, 12 * k, V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), 26); this.props.blast(P1.copy(m.o), 15 * k, 22); this.sound(m.K.call, m.o, .8); this.pose(m, .01, true); }
  spawn(kind, x, z) { const m = this.raise(kind, x, z); m.hp = m.hp0 = m.K.hp * (m.K.chief ? 1 : 1 + HARDER * Math.max(0, this.wave - 1)); m.mad = 9; m.cd = R(.2, .8); m.cd2 = R(.5, 2.5); m.lost = 0; m.bare = false; m.ghost = false; m.pep = m.K.chief ? 1 : R(.84, 1.06); return m; }

  // ---------------------------------------------------------------- mỗi khung
  update(dt, P, on) {
    this.P = P; super.update(dt, P, on); for (const b of this.bolts) b.tick(dt); this.thorns(dt, P); const C = this.chief; if (C?.ghost || C?.state === 'rise' || C?.state === 'gate') C.met = false; if (C && !C.ghost) this.city.onGiant?.(C);
  }
  turn(dt, P) {
    this.rest -= dt; const d = this.duty; if (d) { if (d.hp <= 0 || d.gone || d.state !== 'hunt' || P.down > 0) this.duty = null; else if ((this.dutyT -= dt) < 0) { d.cd = R(.6, 1.2); this.duty = null; } }
    if (this.duty || this.rest > 0 || P.down > 0 || this.list.some(m => m.hp > 0 && BUSY.test(m.state) && !(m.state === 'leap' && m.act === 'hop'))) return; const l = P.look(P3), h = Math.hypot(l.x, l.z) || 1; let b = null, bs = 1e9;
    for (const m of this.list) { if (m.hp <= 0 || m.ghost || m.state !== 'hunt' || m.cd > 0 || !this.can(m, P.pos.y - m.y)) continue; const x = m.p.x - P.pos.x, z = m.p.z - P.pos.z, q = Math.hypot(x, z); if (q > (m.K.chief ? 260 : 190)) continue; const s = q + ((x * l.x + z * l.z) / (h * (q || 1)) < .35 ? 45 : 0) + Math.random() * 25 - (m.K.chief ? 60 : 0) + (this.last === m ? 30 : 0); if (s < bs) { bs = s; b = m; } } if (b) { this.duty = this.last = b; this.dutyT = b.K.chief ? 9 : 6; }
  }
  can(m, alt) { return !m.ghost && m.K.moves.length > 0 && alt < Math.max(...m.K.moves.map(n => m.K[n].high)); }
  /** Chỗ hiện chớp: bộ phận sắp đánh, nhưng không cao quá tầm mắt người đang đứng dưới chân titan. */
  from(m) { const n = { kick: 'meta_R', stomp: 'meta_L', sweep: 'hand_R', slam: 'hand_R', claw: 'hand_R', claw2: m.kind === 'tt_bua' ? 'hand_R' : 'hand_L', claw3: 'meta_L', claw4: 'meta_R', claw5: 'hand_L', spike: 'hand_L', charge: 'clav_R', steam: 'spine1' }[m.act], b = n && m.b.bone(n), q = (m.cueAt ??= V()); if (b) b.getWorldPosition(q); else q.copy(m.head ?? m.p); const P = this.P.pos, d = Math.hypot(q.x - P.x, q.z - P.z); q.y = Math.min(q.y, P.y + 12 + d * .34); return q; }

  // ---------------------------------------------------------------- bị đánh
  /** Giáp còn nguyên thì đòn nào cũng giảm phân nửa. Đánh từ sau lưng, ngang tầm gáy thì đau gấp rưỡi. */
  damage(m, dmg, dir, push, o = {}) {
    if (m.ghost) return; const K = m.K, P = this.P; if (K.armor && !m.bare && dmg < 1e4) { dmg *= K.armor; if (this.time - (m.clang ?? -9) > .12) { m.clang = this.time; this.sound('keng', m.p, .6); this.fx.sparks(m.p, 6, 26, [30, 22, 10]); } }
    const x = P.pos.x - m.o.x, z = P.pos.z - m.o.z, d = Math.hypot(x, z) || 1; if (dmg < 1e4 && (x * Math.sin(m.yaw) + z * Math.cos(m.yaw)) / d < -.35 && P.pos.y - m.y > K.tall * .42 && d < 70 + K.size) { dmg *= 1.5; if (this.time - (this.nape ?? -9) > 2.2) { this.nape = this.time; P.note?.('Trúng gáy', 'vang'); } } super.damage(m, dmg, dir, push, o);
  }
  gauge(m, dt, P) { if (m.ghost) return; const was = m.brk > 0; super.gauge(m, dt, P); if (!was && m.brk > 0 && m.K.armor && !m.bare) this.strip(m); }
  /** Choáng lần đầu thì giáp vỡ, từ đó nó chịu đủ đòn. */
  strip(m) { m.bare = true; this.say?.('Giáp của nó vỡ rồi!', 2.2); for (let i = 0; i < 9; i++) { const g = pick(m.vol), n = pick(['manh_giap_a', 'manh_giap_b']); this.props.body(n, P1.set(g[0], g[1], g[2]), V(R(-24, 24), R(8, 26), R(-24, 24)), null, R(.7, 1.3), 6, { life: R(10, 20) }); } this.fx.sparks(m.p, 30, 46, [36, 24, 8]); this.steam(m.p, 9, 8); this.sound('crack', m.p, 1); }
  fall(m) { super.fall(m); const k = m.K.big ?? 1; this.steam(P1.copy(m.p), 9 * k, 6 * k | 0, 9); }
  repel(m, d, daze) { if (m.K.chief) daze *= .8; super.repel(m, d, daze); }

  // ---------------------------------------------------------------- còn mấy giây thì trúng
  /** Vùng đòn lớn của Đại Hình có trùm robot không. */
  struck(m, act, P) {
    const A = m.K[act], dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, s = Math.sin(m.yaw), c = Math.cos(m.yaw), go = dx * s + dz * c, left = dx * c - dz * s, d = Math.hypot(dx, dz), alt = P.pos.y - m.y; if (act === 'steam') return d < A.rad && alt < A.high; if (alt > A.high) return false;
    if (act === 'kick') return go > -4 && go < A.reach + 10 && left > -A.rad - 8 && left < A.rad - 6; if (act === 'sweep') return d > 14 && d < A.reach + 8 && Math.abs(Math.atan2(left, go)) < 1.35; const e = act === 'stomp' ? Math.hypot(go - FOOT[0], left - FOOT[1]) : Math.hypot(go - A.reach * .85, left); return e < (alt < 9 ? A.quake : A.quake * .4);
  }
  eta(m, P) {
    if (m.hp <= 0 || m.ghost || m.act === 'hop') return 9; const wind = m.state === 'wind', a = wind ? m.act : m.state, K = m.K, A = K[a], w = wind ? Math.max(0, m.wt - m.t) : 0, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y;
    if (a === 'spike' || this.spikes.some(s => s.m === m && !s.out)) { let t = 9; for (const s of this.spikes) if (s.m === m && !s.out && !s.v.hit && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < s.r + 6 && P.pos.y - s.y < s.h) t = Math.min(t, s.t); for (const s of this.shots) if (s.m === m) t = Math.min(t, this.incoming(s, P)); if (t < 9 || a !== 'spike' || !wind && m.hitS) return t; return w + Math.max(0, (A.hit - A.up) / FPS - (wind ? 0 : m.t)) + (alt > 20 ? clamp(d / 95, .25, 1.6) : .3 + d / 150); }
    if (!A || !wind && m.done) return 9; if (a === 'charge') { if (alt > A.high) return 9; if (wind) return w + Math.max(0, d - 16) / (K.rush * .85); const s = Math.sin(m.yaw), c = Math.cos(m.yaw), go = dx * s + dz * c, off = Math.abs(dx * c - dz * s), near = Math.max(0, -(P.vel.x * s + P.vel.z * c)); return go < 2 || off > 14 + go * .2 ? 9 : Math.max(0, go - 15) / Math.max(20, m.v + near); }
    if (K.chief && HUGE.test(a)) return this.struck(m, a, P) ? w + Math.max(0, (A.hit - A.up) / FPS / HEAVE - (wind ? 0 : m.t)) : 9; if (wind && m.dash) return alt > A.high + 3 ? 9 : w + (A.hit - A.up) / FPS; return super.eta(m, P);
  }
  /** Chọn đòn: gom mọi đòn dùng được lúc này rồi bốc thăm có trọng số, đòn vừa đánh xong thì ít khi lặp lại. */
  choose(m, d, ang, alt) {
    const K = m.K, q = Math.abs(ang), L = []; if (K.chief) return this.fancy(m, d, q, alt); let sum = 0; const open = K.open ?? 'claw', add = (n, w) => { w = K[n].w ?? w; if (n === m.past) w *= .35; L.push([n, w]); sum += w; };
    for (const n of K.moves) { const A = K[n], balk = m.balk > this.time, ready = m.cd2 <= 0 || balk, mid = d > (balk && n === 'leap' ? 14 : A.min) && d < A.max; if (alt > A.high + (n === 'slam' ? 4 : 0) || balk && MELEE.test(n) && d > A.go + 4) continue;
      if (n === 'charge') { if (ready && mid && q < .5 && this.sees(m)) add(n, 3); } else if (n === 'spike') { if (ready && d > (alt > 20 ? 20 : A.min) && d < A.max && q < .7) add(n, alt > 20 ? 4 : 1.3); } else if (n === 'leap') { if (ready && mid && q < .6) add(n, alt > 18 ? 4 : 1.5); }
      else if (n === 'slam') { if (ready && d < A.quake - 9) add(n, .8); } else if (q < .8 && (d < A.go + 9 || n === open && d < 92 && q < .6 && this.sees(m))) add(n, n === 'bite' ? 1.4 : 3); }
    let r = Math.random() * sum; for (const [n, w] of L) if ((r -= w) <= 0) return n; return null;
  }
  /** Giữa nó và robot không có tường lớn. */
  sees(m) { const C = this.city, P = this.P.pos, d = Math.hypot(P.x - m.o.x, P.z - m.o.z); for (let t = 12; t < d; t += 14) if (C.walled(m.o.x + (P.x - m.o.x) * t / d, m.o.z + (P.z - m.o.z) * t / d, 6)) return false; return true; }
  /** Đại Hình chọn đòn theo chỗ robot đứng: dưới chân thì giậm hoặc xả hơi, trước mặt thì sút, quét, nện. */
  fancy(m, d, q, alt) {
    const K = m.K, L = []; for (const n of K.moves) { const A = K[n]; if (n === m.past && Math.random() < .75 || alt > A.high) continue; if (n === 'steam') { if (this.time - (m.puff ?? -99) > (alt > 30 ? 8 : 17) && d < A.rad - 12) L.push(n, ...(alt > 30 || d < 24 ? [n, n] : [])); continue; } if (n === 'stomp') { if (d < 30 || d < 74 && q < .9) L.push(n); continue; } if (q > (n === 'sweep' ? .9 : .5)) continue; if (n === 'slam' ? d > 22 && d < A.reach + 26 : n === 'kick' ? d < A.reach + 2 : d > 20 && d < A.reach + 2) L.push(n); } return L.length ? pick(L) : null;
  }
  /** Bắt đầu lấy đà. calm = 0: đòn nối trong chuỗi. Robot còn xa thì đòn tay lấy đà ngay trong lúc lao tới. */
  windup(m, act, t, calm = 1) {
    const K = m.K, A = K[act], x = m.o.x - this.P.pos.x, z = m.o.z - this.P.pos.z, d = Math.hypot(x, z), l = this.P.look(P1); if (act === 'steam') m.puff = this.time; m.past = act; if (calm && x * l.x + z * l.z < .3 * d) t += K.chief ? .35 : .28;
    this.duty = null; this.breathe(t + (K.chief ? R(...this.beat.chief) : R(...this.beat.rest) - .03 * this.wave)); this.set(m, 'wind'); m.act = act; m.wt = t; m.done = m.hitS = m.linked = false; m.lunge = 0; if (!calm) m.combo = (m.combo ?? 0) + 1; else m.combo = 0; m.dash = !K.chief && MELEE.test(act) && d > A.go + 9; if (m.dash) m.wt = Math.max(.4, this.trip(m, d - this.span(m, this.P, A))); this.sound(K.chief ? 'gam_daihinh' : K.heft > 8 ? 'gru' : 'rit_nho', m.p, K.chief ? .5 : .9);
  }

  // ---------------------------------------------------------------- áp sát, ngắm, ra đòn
  /** Robot sẽ ở đâu sau t giây, và titan phải quay về hướng nào để nắm đấm vào đúng chỗ đó. */
  lead(m, P, A, t) { const k = P.dodge?.real ? 0 : Math.min(t, .36), x = P.pos.x + P.vel.x * k, z = P.pos.z + P.vel.z * k, L = m.aim ??= { x: 0, z: 0, yaw: 0, d: 0, to: 0 }; L.x = x; L.z = z; L.to = Math.atan2(x - m.o.x, z - m.o.z); L.d = Math.hypot(x - m.o.x, z - m.o.z); L.yaw = L.to - (A.off ?? 0); return L; }
  /** Lao hết quãng gap mất mấy giây, tính cả lúc lấy trớn, để đã chớp là tới nơi đúng lúc. */
  trip(m, gap) { const v = m.K.dash; return clamp((gap - 4) / (v * (m.pep ?? 1)) + Math.max(0, v - m.v) / (150 * (m.K.zip ?? 1)), .02, 2.6); }
  /** Đứng cách robot bao xa thì vừa đòn; robot bay cao thì phải áp sát hơn vì tay với lên. */
  span(m, P, A) { if (A.quake) return A.reach * .9; const low = P.pos.y - m.y + 3; return A.go * (1 - .4 * clamp((low - A.ty) / 12, 0, 1)); }
  /** Đang săn: tới lượt thì áp sát và ra đòn ngay khi có đòn hợp; chưa tới lượt thì đứng thủ hoặc lượn vòng ngoài. */
  prowl(m, dt, P) {
    const K = m.K, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y, to = Math.atan2(dx, dz), ang = wrap(to - m.yaw), live = P.hp > 0 && !(P.down > 0), my = this.duty === m && live; m.clip = null; if (this.unstick(m, dt, d, P)) return;
    const stand = () => { m.lost = 0; /* đứng chờ chứ không phải kẹt */ this.halt(m, dt); if (Math.abs(ang) > .22 || my) this.face(m, to, dt, 1.8); if (m.v < 2.5 && Math.abs(m.w ?? 0) < .35 && live && this.models[m.kind].clips.Guard) m.clip = 'Guard'; };
    if (my) { if (m.cd <= 0) { const n = this.choose(m, d, ang, alt); if (n) { this.windup(m, n, K[n].t); return; } } const near = alt > 14 && K.leap ? 46 : K[K.open ?? 'claw'].go; if (d > near + 3) this.walk(m, P.pos.x, P.pos.z, dt, d > near + 8 ? K.run : K.walk * 1.6, 1.8); else if (alt > 14 && K.leap && d < 32) this.walk(m, m.o.x - dx, m.o.z - dz, dt, K.walk * 2, 1.4); else stand(); return; }
    const r = (live ? 28 : 74) + K.size * 1.5 + m.lag * 5, a = Math.atan2(-dx, -dz) + m.side * (d > r + 40 ? .25 : .62); if (d > r + 24) { this.walk(m, P.pos.x + Math.sin(a) * r, P.pos.z + Math.cos(a) * r, dt, K.run * (d > 110 ? 1 : .85), 1.4); return; }
    if ((m.turnT = (m.turnT ?? 0) - dt) < 0) { m.still = !m.still; m.turnT = m.still ? R(1.4, 3) / (K.zip ?? 1) : R(1, 2.2); if (Math.random() < .4) m.side = -m.side; if (Math.random() < .1 && d > 34) { this.set(m, 'roar'); return; } } if (m.still && d > r - 20) stand(); else this.walk(m, P.pos.x + Math.sin(a) * r, P.pos.z + Math.cos(a) * r, dt, K.zip > 2 ? K.run * .5 : K.walk * (K.legs === 4 ? 1.9 : 1.4), 1.2);
  }
  /** Lấy đà: co người thật nhanh rồi ghìm căng, mắt và vai khoá theo robot. Còn xa thì vừa lao tới vừa co tay, tới nơi là bung luôn. */
  coil(m, dt, P) {
    if (m.spent) { m.dash = false; m.wt = Math.min(m.wt, m.t + .1); }   // robot đã né đúng lúc: vung hụt luôn, không đuổi theo để chớp lại
    const K = m.K, A = K[m.act], hit = (A.hit - A.up) / FPS, alt = P.pos.y - m.y, d0 = Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z), melee = MELEE.test(m.act); if (melee && !m.dash && !m.spent && d0 > A.go + 13 && alt < A.high + 3) m.dash = true;   // robot chạy ra xa thì đuổi theo
    if (m.dash) {
      const gap = d0 - this.span(m, P, A); if (!m.cue) m.wt = m.t + this.trip(m, gap); const left = m.wt - m.t + hit, L = this.lead(m, P, A, left), v = clamp((L.d - this.span(m, P, A)) / Math.max(left, .1), 0, K.dash * 1.3); m.v += clamp(v - m.v, -80 * dt, 75 * (K.zip ?? 1) * dt); this.walk(m, L.x, L.z, dt, v, 2.6); const near = m.wt - m.t < (K.gait === 'Dash' ? .05 : .16); m.clip = near ? A.clip : A.gait ?? K.gait; m.at = near ? A.up / FPS : undefined; m.rate = clamp(m.v / K.dash, .5, 1.35);
      if (m.t > m.wt && gap > 15 && m.t < 2.8 && P.hp > 0 && alt < A.high + 3) { m.cue = false; m.warnT = 0; return; }   // chưa đuổi kịp: chạy tiếp, sắp tới thì chớp lại
    } else {
      this.halt(m, dt); const L = this.lead(m, P, A, m.wt - m.t + hit); this.face(m, L.yaw, dt, Math.max(1.8, 3.2 / K.turn)); const k = clamp((m.t - COIL) / Math.max(.05, m.wt - COIL), 0, 1); m.clip = A.clip; m.at = A.up / FPS * (m.act === 'charge' ? clamp(m.t / m.wt, 0, 1) : .6 * ease(m.t / COIL) + .4 * k);
    }
    if (m.t <= m.wt) return; const n = m.act, far = m.combo; this.set(m, n); m.act = n; m.combo = far; m.dash = false; m.cd = R(...this.beat.cd); if (n === 'leap') this.launch(m, P, A, false); else this.sound(melee ? 'dao' : 'gru', m.p, .9); if (n === 'leap' || n === 'slam') m.cd2 = R(...this.beat.cd2);
  }
  /** Vung: bước dồn tới đúng tầm, thân xoay theo robot tới tận lúc chạm. Trúng hay hụt đều có thể nối nhát sau. */
  swing(m, dt, P) {
    const K = m.K, A = K[m.state], act = m.state, f = A.up + m.t * FPS, left = (A.hit - f) / FPS, alt = P.pos.y - m.y; m.clip = A.clip; m.at = f / FPS; m.v = damp(m.v, 0, 9, dt);
    if (left > 0 && !m.spent) { const L = this.lead(m, P, A, left); this.face(m, L.yaw, dt, 6.5 / K.turn); const gap = L.d - this.span(m, P, A), q = Math.abs(wrap(L.yaw - m.yaw)); if (q < 1 && (gap > 0 || !A.quake)) { const s = clamp(gap / Math.max(left, .034), A.quake ? 0 : -24, A.quake ? 46 : 80) * dt, x = m.o.x + Math.sin(L.to) * s, z = m.o.z + Math.cos(L.to) * s; if (this.city.walk(x, z, K.deep)) { m.o.x = x; m.o.z = z; } else if (gap > 5) m.balk = this.time + this.beat.balk; /* robot ở dưới sông sâu, không lội tới được */ } }
    const d = Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z), to = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); if (!A.quake && !m.done && !m.spent && f >= A.hit - .5 && f < A.hit + 2.5 && P.hp > 0 && alt < A.high && d < this.span(m, P, A) + 5 && (d < 8 || Math.abs(wrap(to - (A.off ?? 0) - m.yaw)) < .5)) { m.done = true; this.sound(/^bite/.test(act) ? 'bite' : 'chat', m.head ?? m.p, 1); this.fx.add(4, P1.set(P.pos.x, P.pos.y + 9, P.pos.z), V(), .16, 3, 15, [15, 12, 7]); P.hurt(K.dmg, m.p, m); }
    if (!m.hitS && f >= A.hit) { m.hitS = true; const p = P1.set(m.o.x + Math.sin(m.yaw) * (A.go ?? A.reach) * .9, m.y + 1, m.o.z + Math.cos(m.yaw) * (A.go ?? A.reach) * .9).clone(); if (A.quake) this.stamp(m, P, A, d, alt); else { if (!m.done) this.sound(/^bite/.test(act) ? 'bite' : 'swing', m.p, .8); this.fx.dust(p, 5, 3, { up: 1.5, life: 1.6, a: .5 }); } this.props.blast(p, 9, 22); }
    if (m.state === 'daze') return; if (m.done) this.rest = Math.min(this.rest, this.beat.hurt); if (!m.linked && f >= A.hit + 4) { m.linked = true; const n = A.then?.length > 1 ? pick(A.then) : A.then?.[0], B = K[n]; if (B && m.chain !== false && P.hp > 0 && !(P.down > 0) && d < (B.quake ? B.quake + this.beat.far : B.go + 28) && alt < B.high + 3 && Math.random() < (act === 'claw' || !(m.combo > 0) ? this.beat.first : this.beat.link + this.beat.grow * this.wave)) { this.windup(m, n, B.t, 0); return; } }
    if (f >= A.end) { this.stun(m, R(...m.combo > 1 ? this.beat.combo : this.beat.stun)); this.breathe(R(...this.beat.after)); }
  }
  /** Nhảy vồ nhanh gắt hơn quái hành tinh. */
  arc(m, P, A) { const L = super.arc(m, P, A); L.T = clamp(.4 + L.d / 125, .6, 1.2); L.h *= .9; return L; }
  /** Nắn đòn vào đúng người robot, và vệt gió theo nắm đấm. */
  guide(m, dt) {
    const A = m.K[m.state], G = this.gust, P = this.P; if (!MELEE.test(m.state) || !A || m.hp <= 0) { if (m.sway) { m.sway = null; G.clear(); G.k = 0; } return; } const f = m.at * FPS, b = m.b, p = tipOf(b, m.kind, m.state, P1); if (!p) return; const aim = m.fix ??= V(); let w;
    if (f <= A.hit + .5) { if (!m.sway || !P.dodge?.real && !m.spent) aim.set(P.pos.x, clamp(p.y, P.pos.y + 4, P.pos.y + 13), P.pos.z); m.sway ??= V(); P2.set(aim.x - m.o.x, 0, aim.z - m.o.z); const d = P2.length() || 1; P3.copy(aim).addScaledVector(P2, -2.6 / d).sub(p); const far = P3.length(); if (far > 13) P3.multiplyScalar(f < A.hit - 1 ? 13 / far : Math.max(0, 1 - (far - 13) / 9) * 13 / far); m.sway.copy(P3); w = soft((f - A.up) / (A.hit - A.up)) ** 2; } else w = 1 - soft((f - A.hit) / 9);
    if (w > .01 && m.sway) pull(b, m.kind, m.state, P2.copy(p).addScaledVector(m.sway, w).clone()); if (f < A.hit + 5) { const t = tipOf(b, m.kind, m.state, P1), k = m.K.arc ?? (m.kind === 'tt_bua' ? 2.6 : 1.5); G.k = clamp((f - A.up) / 2, 0, 1) * clamp((A.hit + 5 - f) / 4, 0, 1); G.push(P2.copy(t).setY(t.y + k), P3.copy(t).setY(t.y - k)); } else if (G.k > 0) { G.k = 0; G.push(p, p); G.clear(); }
  }

  // ---------------------------------------------------------------- đi đứng
  /** Ưu tiên đường phố; phố bí thì xéo nhà mà qua. Muốn sang bên kia tường thì đi vòng qua cổng vỡ. */
  walk(m, x, z, dt, v, turn = 1) {
    v *= m.pep ?? 1; const K = m.K, C = this.city, go = C.via?.(m.o.x, m.o.z, x, z); if (go) { [x, z] = go; v = Math.max(v, K.run * .8 * (m.pep ?? 1)); const g = C.gates[0], k = K.chief ? 0 : m.lane ??= (this.lane = -(this.lane ?? 9)); x += g.c * k; z -= g.s * k; } /* qua cổng thì đi hai hàng */ if (!K.chief) for (const o of this.list) { if (o === m || o.hp <= 0 || o.ghost || o.air) continue; const ex = o.o.x - m.o.x, ez = o.o.z - m.o.z, e = Math.hypot(ex, ez) || .1, r = (K.size + Math.min(o.K.size, 12)) * 1.05; if (e < r && (ex * Math.sin(m.yaw) + ez * Math.cos(m.yaw)) / e > .35) v *= clamp((e / r - .4) / .5, .12, 1); } /* có con đi trước mặt thì chậm lại, đừng giẫm vào nhau */ const aim = Math.atan2(x - m.o.x, z - m.o.z), D = Math.hypot(x - m.o.x, z - m.o.z);
    if ((m.wantT -= dt) < 0) { m.wantT = .22; const L = Math.min(K.size * .9 + 9, D + 4), H = K.chief ? 0 : .7; let b = 1e9; m.shut = true; C.heavy = true; for (const q of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3]) { const a = aim + q * m.side, s = Math.sin(a), c = Math.cos(a), p = Math.abs(q) + Math.abs(wrap(a - m.yaw)) * .12; if (p > b) continue; if (!C.open(m.o.x + s * L, m.o.z + c * L, K.size * .4, K.deep) || !C.open(m.o.x + s * L * 2, m.o.z + c * L * 2, K.size * .4, K.deep)) continue; const e = p + (H && C.housed(m.o.x + s * L, m.o.z + c * L, K.size * .5) ? H : 0) + (H && C.housed(m.o.x + s * L * 2, m.o.z + c * L * 2, K.size * .4) ? H * .6 : 0); if (e < b) { b = e; m.want = a; m.shut = false; } } C.heavy = false; }
    const dy = wrap(m.want - m.yaw), tr = K.turn * turn * dt * (.45 + .55 * Math.min(1, m.v / 6 + .3)), dq = clamp(dy, -tr, tr); m.yaw = wrap(m.yaw + dq); m.w = damp(m.w ?? 0, dq / Math.max(dt, 1e-3), 6, dt); const go1 = m.shut ? 0 : v * clamp(Math.cos(dy) * 1.3, .2, 1); m.v = damp(m.v, go1, go1 > m.v ? 1.5 * (K.zip ?? 1) : 2.6, dt); const nx = m.o.x + Math.sin(m.yaw) * m.v * dt, nz = m.o.z + Math.cos(m.yaw) * m.v * dt; if (C.walk(nx, nz, K.deep + 1)) { m.o.x = nx; m.o.z = nz; m.stuck = Math.max(0, m.stuck - dt); } else { m.v *= .5; m.stuck += dt; if (m.stuck > .8) { m.side = -m.side; m.stuck = 0; } }
  }
  /** Khác phía tường thì cứ đi vòng qua cổng, đừng nhảy; lạc quá lâu thì tan thành hơi rồi hoá hình ở gần. */
  unstick(m, dt, d, P) { const C = this.city, a = C.side(m.o.x, m.o.z), b = C.side(P.pos.x, P.pos.z); if (m.K.chief) return false; if (a !== b) { m.apart = (m.apart ?? 0) + dt; if (m.apart > 11) { m.apart = 0; this.set(m, 'sink'); return true; } return false; } m.apart = 0; const A = m.K.leap; if (A && !this.models[m.kind].clips.Leap) { m.K.leap = null; return false; } return super.unstick(m, dt, d, P); }
  hop(m, x, z) { if (this.city.side(x, z) !== this.city.side(m.o.x, m.o.z)) { m.cd2 = .6; return; } if (this.list.some(o => o !== m && o.hp > 0 && (o.state === 'leap' || o.state === 'wind' && o.act === 'hop'))) { m.cd2 = R(.5, 1.1); return; } /* mỗi lúc một con nhảy, đừng nhảy đôi như soi gương */ super.hop(m, x, z); }

  think(m, dt, P) {
    const K = m.K, C = this.city, was = m.state, x0 = m.o.x, z0 = m.o.z; C.heavy = true; if (m.state === 'peek') { m.clip = 'Peek'; m.at = m.t; m.v = 0; } else if (K.chief) this.giant(m, dt, P); else if (m.state === 'charge') this.ramming(m, dt, P); else if (m.state === 'spike') this.plant(m, dt, P); else if (m.state === 'hunt') this.prowl(m, dt, P); else if (m.state === 'wind' && m.act !== 'hop') this.coil(m, dt, P); else if (MELEE.test(m.state) || m.state === 'slam') this.swing(m, dt, P); else super.think(m, dt, P); C.heavy = false;
    if (m.ghost) return; if (m.state === 'die') { if (m.fell && !m.slam) { m.slam = true; this.crush(m); } return this.vapour(m, dt); } if (m.state === 'wind' && Math.random() < dt * 5) this.steam(P1.copy(m.head ?? m.p), 2.4 * (K.big ?? 1), 1, 5, .3); if (was === 'sink' && m.state === 'sink' && Math.random() < dt * 16) this.steam(P1.copy(m.o), 8, 1, 12);
    if (K.chief) return this.tread(m, dt); const mv = Math.hypot(m.o.x - x0, m.o.z - z0), air = m.state === 'leap' && m.fly !== undefined && m.fly > m.y + 15; if (mv > .01 && !air && (m.crT = (m.crT ?? 0) - dt) < 0) { m.crT = .08; P2.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)); const n = C.trample(m.o.x + P2.x * 4, m.o.z + P2.z * 4, K.size * .5, P2, 16 + m.v * .5); if (n && m.state !== 'charge') m.v *= .62; }
    if (was === 'leap' && m.land && !m.crush) { m.crush = true; C.trample(m.o.x, m.o.z, 11, P2.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)), 26); } if (m.state !== 'leap') m.crush = false;
  }
  /** Xác đổ xuống: bụi dồn ra hai bên suốt chiều dài thân, nhà nằm dưới thì bẹp. */
  crush(m) {
    const k = m.K.big ?? 1, fx = this.fx, C = this.city, big = k > 1, s = Math.sin(m.yaw), c = Math.cos(m.yaw), L = m.vol.filter((g, i) => g[3] > (big ? 4 : 1.6)); let n = 0; C.heavy = true;
    for (const g of L) { const left = (g[0] - m.o.x) * c - (g[2] - m.o.z) * s, e = left < 0 ? -1 : 1; C.trample(g[0], g[2], g[3] * (big ? 1.1 : .8), P2.set(c * e, 0, -s * e).clone(), big ? 34 : 18); if (n++ % (big ? 2 : 3) === 0) { P1.set(g[0], C.base(g[0], g[2]) + 1, g[2]); fx.dust(P1.clone(), big ? 15 : 6, big ? 5 : 3, { up: big ? 5 : 2.5, life: big ? 4.6 : 3, sp: big ? 2.4 : 1.6 }); } }
    C.heavy = false; if (!big) return; P1.set(m.o.x + s * 45, 0, m.o.z + c * 45); P1.y = C.base(P1.x, P1.z); const p = P1.clone(); fx.surge(p, 46, 34, 1.5); fx.ring(p, 120, 1.1, [14, 10, 6]); this.props.blast(p, 80, 34); this.sound('collapse', p, 1); this.sound('boom', p, 1.1); if (p.distanceTo(this.P.pos) < 150) this.P.shake?.(.3);
  }
  /** Xác titan bốc hơi: khói trắng càng lúc càng dày rồi thân chìm mất. */
  vapour(m, dt) { const k = m.K.big ?? 1, T = k > 1 ? 12 : 5.5; if (m.t > 1.2 && Math.random() < dt * (k > 1 ? 9 : 5)) { const g = pick(m.vol); this.steam(P1.set(g[0], Math.max(m.y + 1, g[1]), g[2]), g[3] * 1.2, 1, 9, .5); } if (m.t > T) { m.sunk = (m.sunk ?? m.o.y) - dt * 2.6 * k; m.o.y = m.sunk; if (m.t > T + 7) m.gone = true; } }
  /** Chân Đại Hình đạp tới đâu nhà sập tới đó. */
  tread(m, dt) { if ((m.crT = (m.crT ?? 0) - dt) > 0) return; m.crT = .1; for (const n of ['meta_L', 'meta_R', 'hand_L', 'hand_R']) { const b = m.b.bone(n); if (!b) continue; b.getWorldPosition(P1); if (P1.y - m.y > (n[0] === 'm' ? 20 : 16)) continue; P2.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)); this.city.trample(P1.x + P2.x * 6, P1.z + P2.z * 6, n[0] === 'm' ? 13 : 9, P2, 30); } }
  step(m, s, n) { if (!m.K.chief) return super.step(m, s, n); const b = m.b.bone(s); if (!b) return; b.getWorldPosition(P1); P1.y = this.city.base(P1.x, P1.z); const p = P1.clone(), d = p.distanceTo(this.P.pos); this.fx.dust(p.setY(p.y + 2), 16, 8, { up: 2, life: 3.4, sp: 1.8 }); this.fx.crater(p.x, p.z, 15, .6); this.props.blast(p, 20, 16); this.sound('buoc', p, 1.8); this.sound('thud', p, 1); if (d < 110 && this.P.ground) this.P.shake?.(.1); }

  // ---------------------------------------------------------------- Thiết Giáp húc, Búa Chiến gọi gai
  set(m, s) { super.set(m, s); if (s === 'hunt' || s === 'daze' || s === 'die') { m.dash = false; m.combo = 0; m.linked = false; } if (s === 'charge') { const P = this.P.pos; m.ran = 0; m.to = clamp(Math.hypot(P.x - m.o.x, P.z - m.o.z) * 1.25 + 36, 66, 200); m.cd2 = R(5, 8); } }
  ramming(m, dt, P) {
    const K = m.K, C = this.city, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), ang = wrap(Math.atan2(dx, dz) - m.yaw); m.clip = 'Charge'; m.rate = Math.max(.5, m.v / K.rush); m.v = Math.min(K.rush, m.v + 70 * dt); this.face(m, m.yaw + ang, dt, d > 26 && Math.abs(ang) < .8 ? .38 : 0); const s = m.v * dt, x = m.o.x + Math.sin(m.yaw) * s, z = m.o.z + Math.cos(m.yaw) * s, hx = x + Math.sin(m.yaw) * 14, hz = z + Math.cos(m.yaw) * 14; m.ran += s;
    if (C.walled(hx, hz, 2) || !C.walk(x, z, K.deep + 1)) { const c = V(hx, C.base(hx, hz) + 14, hz); this.fx.dust(c, 14, 9, { up: 3, life: 4, col: [.5, .48, .45] }); this.sound('crash', c, 1.2); this.sound('boom', c, .7); m.v = 0; m.dz = Math.min(K.daze, m.dz + 90); this.stun(m, 2.8, true); return; } m.o.x = x; m.o.z = z;   // húc trúng tường lớn: tự choáng
    if ((m.tk = (m.tk ?? 0) - dt) < 0) { m.tk = .1; this.props.blast(P1.set(hx, m.y + 2, hz), 12, 26); this.fx.dust(P1.set(m.o.x, m.y + 1, m.o.z).clone(), 5, 1, { up: 1.5, life: 2.2, a: .6 }); } if (!m.done && m.cue && m.warnT < SOON - .5 && this.brush(m, P)) { m.done = true; this.sound('chat', m.p, 1); P.hurt(K.dmg * 1.25, m.p, m, true); } if (m.ran > m.to || d > 60 && Math.abs(ang) > 2 && m.ran > 40) this.stun(m, 1.5);
  }
  plant(m, dt, P) {
    const A = m.K.spike, f = A.up + m.t * FPS; m.clip = A.clip; m.at = f / FPS; this.halt(m, dt); if (!m.hitS && f >= A.hit) { m.hitS = true; m.done = true; const h = m.b.bone(m.K.root ?? 'hand_L')?.getWorldPosition(P2) ?? P2.copy(m.o), alt = P.pos.y - m.y; this.fx.ring(P1.copy(h).setY(m.y), 20, .5, m.K.glow.map(x => x * .8)); this.sound('kettinh', h, 1); m.cd2 = R(5, 8); if (alt > 20) { const o = m.head; m.head = V(h.x, m.y + 6, h.z); this.spew(m, P, 5); m.head = o; } else this.sow(m, P, h); } if (f >= A.end) { m.hitS = false; this.stun(m, R(1, 1.3)); }
  }
  /** Một hàng gai chạy từ tay titan tới chỗ robot sắp đứng; chỗ nào sắp trồi thì mặt đất loé trước. */
  sow(m, P, h) { const tx = P.pos.x + P.vel.x * .45, tz = P.pos.z + P.vel.z * .45, d = Math.hypot(tx - h.x, tz - h.z) || 1, L = Math.min(d + 20, 150), n = Math.ceil(L / 10.5), v = { hit: false }; for (let i = 1; i <= n; i++) { const t = i / n * L, x = h.x + (tx - h.x) / d * t + R(-2, 2), z = h.z + (tz - h.z) / d * t + R(-2, 2), near = Math.abs(t - d) < 14; if (this.city.walled(x, z, 2)) break; this.spikes.push({ m, v, x, z, y: this.city.base(x, z), t: .32 + t / 135, a: Math.atan2(tx - h.x, tz - h.z) + R(-.4, .4), r: near ? 8 : 6, h: near ? 20 : 12, n: near ? 'gai_c' : pick(['gai_a', 'gai_b']), s: R(.85, 1.1), lit: false, out: false, age: 0, it: null }); } }
  thorns(dt, P) {
    for (let i = this.spikes.length - 1; i >= 0; i--) { const s = this.spikes[i]; if (!s.out) { s.t -= dt; if (!s.lit && s.t < .34) { s.lit = true; this.fx.ring(P1.set(s.x, s.y, s.z), s.r * 1.7, .36, s.m.K.glow.map(x => x * .85)); } if (s.t > 0) continue; s.out = true; this.city.trample(s.x, s.z, 4, P2.set(Math.sin(s.a), 0, Math.cos(s.a)), 22); s.it = this.props.kinds[s.n] ? this.props.add(s.n, s.x, s.y - .4, s.z, s.a, s.s, { fixed: true }) : null; this.fx.dust(P1.set(s.x, s.y + 1, s.z).clone(), 5, 2, { up: 7, life: 2, col: [.6, .6, .62] }); this.props.blast(P1, 8, 20); if (i % 2) this.sound('kettinh', P1, .6); if (!s.v.hit && P.hp > 0 && !(P.down > 0) && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < s.r + 2.5 && P.pos.y - s.y < s.h) { s.v.hit = true; P.hurt(s.m.K.dmg * 1.1, P1.clone(), s.m, true); } }
      s.age += dt; const u = Math.min(1, s.age / .14), k = s.s * (1 - (1 - u) ** 3); if (s.it && s.age < .4) M4.makeRotationY(s.a).scale(P2.set(k, k * (1 + .18 * Math.sin(u * Math.PI)), k)).setPosition(s.x, s.y - .4, s.z).toArray(s.it.m); if (s.age > 3.4) { if (s.it) { this.props.remove(s.it); for (let j = 0; j < 3; j++) this.props.body(this.shard ?? 'manh_bua', P1.set(s.x + R(-2, 2), s.y + R(2, 9), s.z + R(-2, 2)), V(R(-8, 8), R(2, 12), R(-8, 8)), null, R(.5, 1.2), 6, { life: R(3, 7) }); this.sound('glass', P1, .3); } this.spikes.splice(i, 1); } }
  }

  // ---------------------------------------------------------------- Titan Đại Hình
  giant(m, dt, P) {
    const K = m.K, C = this.city, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y, to = Math.atan2(dx, dz), ang = wrap(to - m.yaw), live = P.hp > 0 && !(P.down > 0), A = K[m.act], g = C.gates?.[0];
    if (HUGE.test(m.state) && A) { this.smite(m, dt, P, A, to); this.ember(m, m.state === 'steam' ? 1 : .35, dt); return; } this.ember(m, m.state === 'wind' && m.act === 'steam' ? Math.min(1, m.t / m.wt) : .15, dt);
    switch (m.state) {
      case 'gate': { const x = g.x + g.s * 50, z = g.z + g.c * 50, n = Math.hypot(x - m.o.x, z - m.o.z), a = g.a + Math.PI; if (!m.boot) { if (n > 8 && m.t < 9) { this.walk(m, x, z, dt, K.walk, 1); m.clip = null; break; } this.halt(m, dt); this.face(m, a, dt, 1); if (Math.abs(wrap(a - m.yaw)) < .08 || m.t > 12) { m.boot = true; m.t = 0; m.hitS = false; } break; } const B = K.kick; m.v = 0; m.clip = 'Kick'; m.at = m.t * .85; if (!m.hitS && m.at * FPS >= B.hit) { m.hitS = true; C.breach(2); this.say?.('Cả cánh cổng sập rồi!', 3); } if (m.at * FPS >= B.end) { m.hitS = false; this.set(m, 'roar'); } break; }
      case 'hunt': { m.clip = null; if (g && C.stage < 2 && C.side(m.o.x, m.o.z) === 1 && C.side(P.pos.x, P.pos.z) === 0 && this.models[m.kind].clips.Kick) { this.set(m, 'gate'); m.boot = false; break; } const my = this.duty === m && live; if (my && m.cd <= 0) { const n = this.choose(m, d, ang, alt); if (n) { this.windup(m, n, K[n].t); break; } } const near = alt > 30 ? 36 : 44; if (d > near + 6 || C.via?.(m.o.x, m.o.z, P.pos.x, P.pos.z)) this.walk(m, P.pos.x, P.pos.z, dt, K.walk, 1); else { this.halt(m, dt); this.face(m, to, dt, 1); } break; }
      case 'wind': { super.think(m, dt, P); if (m.state !== 'wind') break; if ((m.tel = (m.tel ?? 0) - dt) < 0) { m.tel = .34; this.mark(m); } if (m.act === 'steam' && Math.random() < dt * 14) { const q = pick(m.vol); this.steam(P1.set(q[0], q[1], q[2]), q[3] * .9, 1, 5, .45); } break; }
      case 'rise': { super.think(m, dt, P); if (m.state !== 'rise') { this.set(m, 'roar'); } break; }
      default: super.think(m, dt, P);
    }
  }
  /** Vòng sáng trên mặt đất báo trước chỗ đòn sẽ giáng xuống. */
  mark(m) { const A = m.K[m.act], s = Math.sin(m.yaw), c = Math.cos(m.yaw), at = (go, left) => P1.set(m.o.x + s * go + c * left, 0, m.o.z + c * go - s * left), col = A.red ? [15, 2, 1] : [15, 10, 2]; const r = m.act === 'steam' ? A.rad : m.act === 'kick' ? A.rad : m.act === 'sweep' ? A.reach : A.quake; if (m.act === 'kick') at(A.reach * .7, -6); else if (m.act === 'slam') at(A.reach * .85, 0); else if (m.act === 'stomp') at(...FOOT); else at(0, 0); P1.y = this.city.base(P1.x, P1.z); this.fx.ring(P1, r, .6, col); }
  ember(m, k, dt) { m.hotK = damp(m.hotK ?? 0, k, 3, dt); for (const [q, i] of m.b.lit ?? []) q.emissiveIntensity = i * (.5 + 5 * m.hotK); }
  smite(m, dt, P, A, to) {
    const K = m.K, C = this.city, act = m.state, t1 = (A.hit - A.up) / FPS / HEAVE, f = m.t < t1 ? A.up + m.t * FPS * HEAVE : A.hit + Math.max(0, m.t - t1 - .07) * FPS * BACK, s = Math.sin(m.yaw), c = Math.cos(m.yaw), at = (go, left, y = 0) => V(m.o.x + s * go + c * left, m.y + y, m.o.z + c * go - s * left), fwd = P2.set(s, 0, c); m.clip = A.clip; m.at = f / FPS; m.v = 0; if (f < A.hit - 3) this.face(m, to, dt, 1.2);
    if (!m.hitS && f >= A.hit) {
      m.hitS = true; const got = !m.done && this.struck(m, act, P) && P.hp > 0 && !(P.down > 0), fx = this.fx; let p;
      if (act === 'kick') { for (const g of [18, 34, 50, A.reach]) C.trample(m.o.x + s * g - c * 8, m.o.z + c * g + s * 8, 13, fwd.clone(), 46); p = at(A.reach * .7, -8, 6); fx.dust(p, 18, 10, { up: 4, life: 4, sp: 2.2 }); this.props.blast(p, 30, 44); this.sound('dao', p, 1.3); this.sound('crash', p, .8); }
      else if (act === 'sweep') { for (let a = -1.2; a <= 1.2; a += .3) for (const g of [.55, .9]) { const x = Math.sin(m.yaw + a), z = Math.cos(m.yaw + a); C.trample(m.o.x + x * A.reach * g, m.o.z + z * A.reach * g, 9, P2.set(Math.sin(m.yaw + a + 1.3), 0, Math.cos(m.yaw + a + 1.3)).clone(), 40); } p = at(A.reach * .8, 0, 4); fx.dust(p, 24, 12, { up: 3, life: 4.4, sp: 2.4 }); this.props.blast(at(A.reach * .6, 0, 3), A.reach * .7, 36); this.sound('dao', p, 1.3); this.sound('thud', p, 1.2); }
      else if (act === 'steam') { p = at(0, 0, 2); this.steam(at(0, 0, 50), 40, 30, 16, .8, .5); this.steam(at(0, 0, 8), A.rad * .7, 30, 12, .75, .5); fx.surge(p, 40, 20, 1.4); fx.ring(p, A.rad * 1.15, .8, [26, 9, 4]); this.sound('hoi', p, 1.4); this.sound('ha', p, .6); for (let a = 0; a < 6.28; a += .6) C.trample(p.x + Math.cos(a) * 30, p.z + Math.sin(a) * 30, 9, V(Math.cos(a), 0, Math.sin(a)), 34); this.props.blast(p, A.rad * .8, 30); }
      else { p = act === 'stomp' ? at(...FOOT) : at(A.reach * .85, 0); p.y = C.base(p.x, p.z); fx.ring(p, A.quake * 1.15, .8, [16, 10, 5]); fx.ring(p, A.quake * .6, .5, [20, 12, 6]); fx.surge(p, 18, 24, 1); fx.crater(p.x, p.z, 30); C.trample(p.x, p.z, 20, fwd.clone(), 30); this.props.blast(p.clone().setY(p.y + 2), A.quake * .8, 30); this.sound('land', p, 1.4); this.sound('boom', p, 1.1); }
      if (got) { m.done = true; P.hurt(K.dmg * (act === 'steam' ? .9 : 1.15), m.o, m, !!A.red); } if (act === 'steam' && Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z) < A.rad + 16) P.vel.add(P1.set(P.pos.x - m.o.x, 0, P.pos.z - m.o.z).normalize().multiplyScalar(got ? 70 : 34)); if (p.distanceTo(P.pos) < 130) P.shake?.(.3);
    }
    if (m.state !== act) return; if (act === 'steam' && f > A.hit && f < A.tat && Math.random() < dt * 22) { const q = pick(m.vol); this.steam(P1.set(q[0], q[1], q[2]), q[3] * 1.5, 2, 14, .6, .42); } if (f >= A.end) { m.hitS = false; this.stun(m, R(...this.beat.huge)); }
  }

  // ---------------------------------------------------------------- dáng
  pose(m, dt, now = false) { if (m.kind === 'tt_bua') { const w = m.b.bone('weapon_R'); if (w) { const k = m.state === 'rise' ? clamp(m.t / .25, .001, 1) : m.state === 'die' ? clamp(1 - m.t / 1.2, .001, 1) : 1; w.scale.setScalar(k); } } release(m.b); super.pose(m, dt, now); if (!now && !m.K.chief) this.guide(m, dt); }
  draw(cam) { super.draw(cam); const C = this.list.find(m => m.K.chief); if (!C || !this.pools) return; FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const see = C.seen0 = FR.intersectsSphere(SPH.set(P1.copy(C.o).setY(C.y + 60), 100)); C.b.outer.visible = see && !C.gone; C.far = Math.max(0, C.o.distanceTo(cam.position) - 60); const lod = C.far > 240 && C.b.lod; C.b.mesh.visible = !lod; if (C.b.lod) C.b.lod.visible = !!lod; }
}
