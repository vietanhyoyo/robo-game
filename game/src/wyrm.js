// Hắc Long: boss của Vương Quốc Hắc Ám. Cùng thân với Ma Long ở đảo khủng long nhưng đen, lửa tím xanh, và sống trên trời.
// Có mặt ngay từ đầu trận: lượn quanh lâu đài, rồi phố, rồi các làng. Robot lọt vào tầm mắt thì nó sà lại đánh từ trên không. Đánh một hồi thì bay đi lượn một vòng, lâu lâu mới đáp xuống bãi trống vài đòn.
// Đòn đánh, cách nắn cổ, đuôi, chân đều của dragon.js; ở đây chỉ có chỗ khác.
import * as THREE from 'three';
import { KINDS } from './mobs.js';
import { RONG, Dragon, hide } from './dragon.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const P1 = V(), P2 = V(), HALF = 620, CELL = 20, N = Math.ceil(2 * HALF / CELL);

KINDS.ma_rong = { ...RONG, name: 'Hắc Long', hp: 30000, see: 185, keep: 235, show: 900, ich: [.16, .13, .22], glow: [15, 9, 36] };
// ground, sky: mỗi lượt mấy đòn. roam: cất cánh thì bay tuần chứ không nhảy sang bãi khác. calm: đứng yên dưới đất bao lâu thì bay lên. stay: đang đánh mà ở dưới đất quá ngần này giây thì cũng bay lên
const LAIR = { ground: [2, 2], sky: [6, 8], roam: true, calm: [3, 5], stay: 10 };
// Chỗ đáp trong phố: [điểm trừ, x, z]. Bãi trống ngoài đồng được ưu tiên; ở đây nó đè sập vài căn nhà quanh quảng trường
const SQUARES = [[4, 0, 30], [7, 0, 212], [9, 150, -72], [9, -128, -62], [9, 150, 88], [9, -158, 66], [7, 60, 500], [9, -400, 80], [9, 412, 2], [9, 312, 412], [9, -190, 420]];
const CRUISE = 50, TURN = .4, ABOVE = 92;   // bay tuần: nhanh bao nhiêu m/s, xoay tối đa bao nhiêu rad/s, cao hơn mái nhà bao nhiêu
// Da đen ánh tím, vân nứt sáng mờ. Trời tối nên không để đen hẳn, và có viền sáng mảnh cho nổi trên nền mây
const COAT = { glow: 'vec3(.30, .15, .95)', skin: '{ float gl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(gl), diffuseColor.rgb, .12) * vec3(.46, .46, .56); }', shine: '{ float vd = length(vViewPosition), ri = 1. - abs(dot(normal, vViewPosition / vd)); ri *= ri; totalEmissiveRadiance += vec3(.10, .11, .20) * ri * ri * (1. - .8 * uFx.z) + vec3(.16, .06, .55) * smoothstep(.66, .80, na) * smoothstep(.45, .62, nb) * (.10 + .24 * uFx.y) * (1. - uFx.z); }' };

export class Wyrm extends Dragon {
  constructor(mobs) { super(mobs); this.kind = 'ma_rong'; this.F = 1.25; this.lair = LAIR; this.due = 0; this.pile = []; }
  hue([r, g, b]) { return [r * .10, g * .13 + r * .012, r * .32 + b * .5]; }
  skin(m) { return hide(m, this.fx, this.mo, COAT); }
  /** Lâu đài có tháp cao: không bay vào giữa, không đáp gần. */
  get keep() { const r = this.M.city.info.lau ?? [0, -340, 190]; return this.hold ??= { x: r[0], y: 0, z: r[1], r: r[2] }; }
  get yards() { return this.lots ??= [...(this.M.city.info.bai ?? []).map(b => [0, b[0], b[1]]), ...SQUARES]; }
  /** Những vòng bay tuần: [x, z, bán kính]. Vòng đầu quanh lâu đài. */
  get laps() { const k = this.keep; return this.rings ??= this.M.city.info.tuan ?? [[k.x, k.z, 245], [0, -20, 185], [-310, 130, 165], [320, 70, 165], [0, 340, 190]]; }
  /** Robot chưa đánh nó thì mỗi lần một đòn, cách nhau thưa; đã giao chiến thì giữ nhịp dồn hai đòn một cặp của rồng. */
  rest(m, t) { super.rest(m, t); if (this.M.time - m.hurt > 8) { m.duo = false; m.rt = t; m.cd = R(2, 2.9); this.M.breathe(m.cd); } }
  /** Mặt trên cao nhất quanh đây, kể cả mái nhà, để nó không quệt bụng vào phố. */
  lie(x, z) {
    const g = super.lie(x, z); if (!this.roof) { const C = this.M.city; if (!C.houses?.length) return g; this.roof = new Float32Array(N * N).fill(-99); for (const h of C.houses) { const r = Math.max(h.hx, h.hz) + 8, y = h.y + h.h; for (let i = Math.floor((h.x - r + HALF) / CELL); i <= (h.x + r + HALF) / CELL; i++) for (let k = Math.floor((h.z - r + HALF) / CELL); k <= (h.z + r + HALF) / CELL; k++) if (i >= 0 && k >= 0 && i < N && k < N) this.roof[i + k * N] = Math.max(this.roof[i + k * N], y); } }
    const i = clamp(Math.floor((x + HALF) / CELL), 0, N - 1), k = clamp(Math.floor((z + HALF) / CELL), 0, N - 1); return Math.max(g, this.roof[i + k * N]);
  }

  // ---------------------------------------------------------------- xuất hiện
  /** Lần đầu: đang bay ngang trước lâu đài. Lần sau: từ sau lâu đài bay tới. */
  make() {
    const k = this.keep, first = !this.level, x = first ? k.x - 190 : k.x + R(-60, 60), z = first ? k.z + 170 : -560, m = this.body0(x, z, first ? 1.25 : 0); this.M.list.push(m); m.air = true; m.o.y = m.y = this.lie(x, z) + 120; m.want = { Fly: 1 }; m.vx = Math.sin(m.yaw) * CRUISE; m.vz = Math.cos(m.yaw) * CRUISE; m.lap = first ? 0 : 1; m.lapT = R(20, 26); m.side = -1; m.away = 0; m.round = 0; this.shift(m, LAIR.sky); m.calm = R(...LAIR.calm); m.intro = 0; this.pose(m, 1); if (!first) this.M.say?.('Hắc Long lại bay tới từ sau lâu đài!', 3); return m;
  }
  /** Vừa bấm vào trận: đặt lại ngay trước mắt người chơi cho thấy nó bay ngang lâu đài. */
  enter() { const m = this.m; if (!m || m.hp <= 0) return; this.M.list.splice(this.M.list.indexOf(m), 1); this.make(); }
  think(m, dt, P) {
    if (!m.met && m.hp > 0 && !this.M.title) { const was = m.intro; m.intro += dt; const on = t => was < t && m.intro >= t; if (on(1)) { this.M.thunder?.(P1.set(this.keep.x + 30, this.lie(this.keep.x, this.keep.z), this.keep.z).clone(), 2.6); } if (on(1.5)) { this.cryout(m, 1.3); if (!this.level) this.M.say?.('HẮC LONG canh giữ lâu đài!', 3); } if (on(6)) m.met = true; }
    super.think(m, dt, P); this.press(m, dt);
  }
  cryout(m, v = 1) { this.M.sound('gam_rong', m.mouth, v); this.M.fx.add(4, P1.copy(m.mouth), V(), .8, 14, 110, [1.2, 1, 2.6]); }

  // ---------------------------------------------------------------- bay tuần và đánh trên trời
  /** Vừa bay đi sau một hồi đánh thì mặc kệ robot một lúc, trừ khi bị bắn. */
  mood(m, dt, P) { if (m.away > 0) { m.away = this.M.time - m.hurt < 1 ? 0 : m.away - dt; if (m.away > 0) { m.mad = Math.max(0, m.mad - dt * 6); return; } } super.mood(m, dt, P); }
  cruise(m, dt, P, D, be, alt, live) {
    if (!(m.mad > 0)) { this.patrol(m, dt, P); return .25; } m.lapT = Math.min(m.lapT ?? 0, 6); m.pace = null; this.soar(m, dt, P);
    if (m.turns >= m.quota || m.gt > 60) { if (live) this.leave(m, P); } else if (live && this.M.duty === m && m.cd <= 0) this.choose(m, P, D, be, alt); return .85;
  }
  /** Hết một hồi: phần lớn là bay đi lượn một vòng, cứ hai hồi thì đáp xuống một lần. */
  leave(m, P) { if (++m.round >= 2 || Math.random() < .25) { m.round = 0; this.descend(m, P); return; } m.away = R(13, 20); m.mad = 0; this.shift(m, LAIR.sky); m.lap = this.next(m, P); m.lapT = R(14, 20); this.cryout(m, .7); }
  /** Vòng bay kế tiếp: nửa số lần là vòng gần robot nhất, còn lại bất kỳ. */
  next(m, P) { const L = this.laps, o = L.map((q, i) => [i, Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z)]).filter(q => q[0] !== m.lap); return (Math.random() < .5 ? o.reduce((a, b) => b[1] < a[1] ? b : a) : o[Math.random() * o.length | 0])[0]; }
  /** Sải cánh bay vòng lớn: nghiêng người vào phía trong vòng, lúc vỗ lúc dang cánh lượn. */
  patrol(m, dt, P) {
    if ((m.lapT = (m.lapT ?? 20) - dt) < 0) { m.lap = this.next(m, P); m.lapT = R(18, 28); if (Math.random() < .5) m.side = -m.side; } if ((m.cry -= dt) < 0) { m.cry = R(15, 26); this.cryout(m, 1); }
    const q = this.laps[m.lap ?? 0], F = this.keep, a = Math.atan2(m.o.x - q[0], m.o.z - q[1]) + m.side * .6, tx = clamp(q[0] + Math.sin(a) * q[2], -540, 540), tz = clamp(q[1] + Math.cos(a) * q[2], -540, 540); let aim = Math.atan2(tx - m.o.x, tz - m.o.z);
    const fx = m.o.x - F.x, fz = m.o.z - F.z, fd = Math.hypot(fx, fz); if (fd < 285) { const out = Math.atan2(fx, fz), rel = wrap(aim - out), lim = Math.PI / 2 - .5 * clamp((235 - fd) / 60, 0, 1); if (Math.abs(rel) > lim) aim = out + (Math.sign(rel) || 1) * lim; }   // đường đi cắt qua lâu đài thì vòng ra ngoài
    m.pace = damp(m.pace ?? Math.hypot(m.vx, m.vz), CRUISE, .8, dt); m.w = damp(m.w, clamp(wrap(aim - m.yaw) * .9, -TURN, TURN), 1.3, dt); m.yaw = wrap(m.yaw + m.w * dt); m.vx = Math.sin(m.yaw) * m.pace; m.vz = Math.cos(m.yaw) * m.pace; const top = this.deck(m, 110) + ABOVE + 10 * Math.sin(m.gt * .35);
    m.vy = damp(m.vy, clamp((top - m.o.y) * .4, -15, 19), 1.1, dt); m.o.x = clamp(m.o.x + m.vx * dt, -600, 600); m.o.z = clamp(m.o.z + m.vz * dt, -600, 600); m.o.y = m.y = m.o.y + m.vy * dt; m.rol = damp(m.rol, clamp(-m.w * m.pace * .024, -.6, .6), 2, dt); m.pit = damp(m.pit, clamp(-Math.atan2(m.vy, m.pace) * .8, -.4, .4), 2, dt);
    m.flap = damp(m.flap ?? 1, m.vy > 2.5 || Math.sin(m.gt * .55) > -.1 ? 1 : 0, 1.6, dt); m.k = 3; m.want = { Fly: m.flap, Glide: 1 - m.flap }; const A = this.act.Fly, ph = A.t / A.d; if (A.w > .5 && (m.ph ?? 0) < .35 && ph >= .35) this.M.sound('dapcanh', m.p, .9); m.ph = ph;
  }
  /** Có tháp hay tường lâu đài chắn giữa thì không lao người qua, chỉ nhả cầu lửa. */
  moves(m, P, D, be, alt) { const o = super.moves(m, P, D, be, alt); if (!m.air) return o; const F = this.keep, x = P.pos.x - m.o.x, z = P.pos.z - m.o.z, k = clamp(((F.x - m.o.x) * x + (F.z - m.o.z) * z) / (D * D || 1), 0, 1), shut = Math.hypot(m.o.x + x * k - F.x, m.o.z + z * k - F.z) < 135; return shut ? o.filter(q => q[0] === 'orbs') : o.map(q => q[0] === 'swoop' ? [q[0], q[1] * 1.3] : q); }

  // ---------------------------------------------------------------- nhà dưới thân
  /** Thân rồng đè tới đâu nhà sập tới đó, vài căn mỗi khung cho khỏi khựng. */
  press(m, dt) {
    const C = this.M.city; if (!C.trample) return; const low = m.state === 'lift' ? m.leg === 'land' : !m.air; if (!low) return; if ((m.prT = (m.prT ?? 0) - dt) > 0) return; m.prT = .05;
    for (let i = 0; i < 3; i++) { const g = m.vol[Math.random() * m.vol.length | 0]; if (g[4] === 'wing' || g[1] - g[3] - C.base(g[0], g[2]) > 24) continue; P2.set(g[0] - m.o.x, 0, g[2] - m.o.z).normalize(); C.trample(g[0], g[2], g[3] + 3, P2.clone(), 26); }
  }
}
