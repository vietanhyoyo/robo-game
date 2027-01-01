// Ma Long: boss của đảo khủng long. Mới vào đảo thì nó phóng từ miệng núi lửa lên, lượn một vòng rồi đáp xuống bãi trống. Khác boss ở thành phố: robot lại gần là nó tự đánh.
// Ba đòn: cắn (chớp vàng, gạt được), phun lửa quét ngang và đập cánh hất robot văng xa (chớp đỏ, phải né).
// Động tác nền dựng bằng Blender (blender/scripts/monsters/rong.py). Mỗi khung, sau khi chạy động tác thì ở đây nắn lại: cổ ngắm robot, bốn chân bám đất, đuôi nằm theo mặt đất.
import * as THREE from 'three';
import { worldLit, thru, HALF } from './material.js';
import { KINDS } from './mobs.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), QQ = () => new THREE.Quaternion(), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t), soft = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
const UP = V(0, 1, 0), T1 = V(), T2 = V(), T3 = V(), A1 = V(), A2 = V(), A3 = V(), B1 = V(), B2 = V(), C1 = V(), N1 = V(), N2 = V(), Q1 = QQ(), Q2 = QQ(), Q3 = QQ(), Q4 = QQ(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), SPH = new THREE.Sphere();

const SIZE = 6.6, MID = 6 * SIZE;      // một đơn vị mô hình là mấy mét (đứng cao chừng 105 m, gấp 6 lần robot); hông cao bao nhiêu
// Mốc trong động tác (giây). up: hết lấy đà; hit: chạm
const BITE = { up: 1.1, hit: 1.34, end: 2.9 }, FIRE = { up: 1.35, on: .25, off: 2.8, end: 5.5 }, GUST = { up: 1.25, one: .28, two: 1.36, end: 4.3 }, LAND = { foot: .55, hand: 1.05 }, OFF = { go: .8 };
const WIDE = [.5, .98], SPIT = 205, NECK = 92;   // phun lửa: quét sang mỗi bên bao nhiêu radian (robot càng gần miệng thì quét càng rộng, để lửa luôn bắt đầu cách nó chừng 40 m), lửa tới xa bao nhiêu mét; lúc phun miệng vươn ra trước bao xa
const GALE = 118, WIND = 260;          // đập cánh: tầm gió, gió lan nhanh bao nhiêu m/s
const FEET = [{ c: 'l_hand', b: 'l_forearm', a: 'l_shoulder', h: [8.167, 4.203], tol: 9 }, { c: 'r_ankle', b: 'r_knee', a: 'r_hip', h: [-2.365, -.159], tol: 5 }, { c: 'r_hand', b: 'r_forearm', a: 'r_shoulder', h: [-6.976, 11.038], tol: 9 }, { c: 'l_ankle', b: 'l_knee', a: 'l_hip', h: [2.273, 2.736], tol: 5 }];   // chân chéo nhau bước cùng lúc: 0 với 1, 2 với 3
const LOOP = /^(Idle|Stun|Fly|Glide|Hover|Tuck)$/;

export const RONG = { name: 'Ma Long', boss: true, hp: 32000, daze: 1500, brk: 8, links: 3, r: 8, v: 0, turn: .36, h: 0, dmg: 20, pt: 60000, s: [1, 1], see: 172, show: 900, size: 40, heft: 900, ich: [.34, .16, .12], glow: [34, 12, 3] };
KINDS.rong = RONG;

/** Da: chớp khi trúng đòn, họng sáng lên lúc lấy lửa, rỗ ra khi chắn giữa máy quay và robot. uFx = (chớp, lửa trong họng, xác nguội, -) */
function hide(m, fx, mo) {
  m = m.clone(); m.name = 'rong'; m.metalness = 0; m.metalnessMap = m.aoMap = null; m.envMapIntensity = .85;
  return worldLit(m, s => {
    thru(s); s.uniforms.uFx = fx; s.uniforms.uMo = mo; s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp = position;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp; uniform vec4 uFx, uMo;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n float nk = 1. - smoothstep(60., 260., length(vViewPosition)); vec2 nu = vec2(vLp.x + vLp.y * .7, vLp.z - vLp.y * .45); float na = n2(nu * 7.), nb = n2(nu * 23.); diffuseColor.rgb *= mix(1., mix(.78, 1.18, na) * mix(.88, 1.1, nb), nk) * (1. - .55 * uFx.z); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.3, 1.42, 1.42)) * .92;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n vec3 mo = vLp - uMo.xyz; totalEmissiveRadiance += vec3(5., 2.4, 1.1) * uFx.x * (.35 + .65 * na) + vec3(1., .24, .035) * uFx.y * exp(-dot(mo, mo) / (uMo.w * uMo.w)) * (.5 + .5 * nb);');
  });
}
const tagOf = n => /^(head|jaw|tongue)/.test(n) ? 'head' : /^tail/.test(n) ? 'tail' : /^neck/.test(n) ? 'neck' : /finger[D-G]|wingFlap/.test(n) ? 'wing' : /^[lr]_(shoulder|forearm|hand|finger)/.test(n) ? 'arm' : /^[lr]_(hip|knee|ankle|ball)$/.test(n) ? 'leg' : 'body';
const wq = (o, q) => q.setFromRotationMatrix(M1.extractRotation(o.matrixWorld)), wp = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
/** Hệ trục: x theo d, z theo n. */
const frame = (q, d, n) => { A1.copy(d).normalize(); A3.copy(n).addScaledVector(A1, -A1.dot(n)).normalize(); A2.crossVectors(A3, A1); return q.setFromRotationMatrix(M2.makeBasis(A1, A2, A3)); };

export class Dragon {
  constructor(mobs) { this.M = mobs; this.ready = false; this.level = 0; this.due = .8; /* trận chạy được bấy nhiêu giây thì nó ra */ this.fx = { value: new THREE.Vector4() }; this.mo = { value: new THREE.Vector4(0, 0, 0, 1) }; }
  get m() { return this.M.list.find(m => m.K.boss); }
  /** Lúc đáng chú ý: đang bay lên lần đầu, đang đánh nhau, hoặc robot đứng gần. Khi đó thanh máu lớn mới hiện, máy quay mới ngước lên và lùi ra. */
  get star() { const m = this.m, P = this.M.P; return m && P && m.hp > 0 && m.state !== 'quake' && (m.mad > 0 || !m.met || Math.hypot(m.o.x - P.pos.x, m.o.z - P.pos.z) < 120) ? m : null; }

  // ---------------------------------------------------------------- mô hình
  adopt(g) {
    const o = g.scene, outer = this.outer = new THREE.Group(); outer.rotation.order = 'YXZ'; outer.scale.setScalar(SIZE); outer.add(o); o.updateMatrixWorld(true); const bone = this.bone = {};
    o.traverse(q => { if (q.isBone) bone[q.name] = q; if (!q.isSkinnedMesh) return; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; if (q.name.endsWith('_lod')) this.lod = q; else this.mesh = q; });
    // đo khối thân và miệng theo từng xương
    const { skeleton: sk, geometry: { attributes: at }, bindMatrix } = this.lod, pts = sk.bones.map(() => []), v = V(), ids = Object.fromEntries(sk.bones.map((b, i) => [b.name, i]));
    for (let i = 0; i < at.position.count; i++) { let b = 0, w = 0; for (let k = 0; k < 4; k++) { const q = at.skinWeight.getComponent(i, k); if (q > w) { w = q; b = at.skinIndex.getComponent(i, k); } } v.fromBufferAttribute(at.position, i).applyMatrix4(bindMatrix).applyMatrix4(sk.boneInverses[b]); pts[b].push([v.x, v.y, v.z, i]); }
    const balls = this.balls = []; sk.bones.forEach((b, i) => {
      const a = pts[i], n = a.length, tag = tagOf(b.name); if (n < 8) return; const mid = [0, 1, 2].map(k => a.reduce((s, p) => s + p[k], 0) / n), ax = [0, 1, 2].map(k => { const s = a.map(p => p[k]).sort((x, y) => x - y); return [s[n * .06 | 0], s[n * .94 | 0]]; }), long = ax.reduce((b, q, k) => q[1] - q[0] > ax[b][1] - ax[b][0] ? k : b, 0), rs = a.map(p => Math.hypot(...[0, 1, 2].filter(k => k !== long).map(k => p[k] - mid[k]))).sort((x, y) => x - y), r = Math.min(rs[n * .7 | 0], tag === 'wing' ? .55 : tag === 'body' ? 2.4 : 1.7); if (r < .22) return;
      const L = ax[long][1] - ax[long][0], c = clamp(Math.round(L / (r * 1.8)), 1, 4); for (let q = 0; q < c; q++) { const p = V(...mid); if (c > 1) p.setComponent(long, ax[long][0] + L * (q + .5) / c); balls.push({ o: b, tag, r: r * SIZE, p }); }
    });
    // xương đầu có y chĩa ra mõm, z chĩa lên trán: miệng ở đầu lưỡi, họng sáng lên ở giữa hai hàm
    const head = bone.head; this.tip = V(0, 2.5, -.7); this.ahead = V(0, 1, -.1).normalize(); const mo = V(0, 1.5, -.6).applyMatrix4(M1.copy(sk.boneInverses[ids.head]).invert()).applyMatrix4(M2.copy(bindMatrix).invert()); this.mo.value.set(mo.x, mo.y, mo.z, .95);
    for (const q of [this.mesh, this.lod]) q.material = hide(q.material, this.fx, this.mo);
    this.mixer = new THREE.AnimationMixer(o); this.act = {}; for (const c of g.animations) { c.tracks = c.tracks.filter(t => { const n = t.getValueSize(), a = t.values, [b, k] = t.name.split('.'); if (k === 'quaternion') return true; const rest = bone[b]?.[k]?.toArray(); return !rest || a.some((x, i) => Math.abs(x - rest[i % n]) > 1e-3); }); const a = this.mixer.clipAction(c); a.play(); a.enabled = false; a.setEffectiveWeight(0); this.act[c.name] = { a, w: 0, t: 0, d: c.duration }; }
    const seq = (p, n) => Array.from({ length: n }, (_, i) => bone[p + String(i + 1).padStart(2, '0')]); this.nk = [...seq('neck_', 11), head]; this.tl = seq('tail_', 30); this.limbs = FEET.map(f => ({ ...f, A: bone[f.a], B: bone[f.b], C: bone[f.c] })); const n = Math.max(this.nk.length, this.tl.length) + 1; this.W = Array.from({ length: n }, QQ); this.Q = Array.from({ length: n }, QQ); this.P0 = Array.from({ length: n }, () => V()); this.P1 = Array.from({ length: n }, () => V());
    this.raw = new Map([...this.nk, ...this.tl, ...this.limbs.flatMap(l => [l.A, l.B, l.C])].map(b => [b, b.quaternion.clone()]));   // động tác gốc của những xương bị nắn: phải trả lại trước khi chạy khung sau, không thì góc cộng dồn mãi
    this.M.scene.add(outer); outer.position.set(0, -900, 0);
  }
  /** Các bãi bằng, rộng, khô ráo trên đảo: chỗ nó đáp xuống được. */
  get yards() {
    if (this.lots) return this.lots; const C = this.M.city, F = C.fire, L = []; for (let x = -500; x <= 500; x += 20) for (let z = -500; z <= 500; z += 20) { const h = C.base(x, z); if (h < 2.5 || C.water(x, z) !== null || Math.hypot(x - F.x, z - F.z) < 190) continue; let s = 0, q = 0, n = 0, ok = true; for (const r of [22, 45, 68]) for (let a = 0; a < 6.28; a += .524) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, y = C.base(X, Z); if (r < 50 && C.water(X, Z) !== null) ok = false; s += y; q += y * y; n++; } const e = Math.sqrt(Math.max(0, q / n - (s / n) ** 2)); if (ok && e < 2.8) L.push([e, x, z]); }
    L.sort((a, b) => a[0] - b[0]); this.lots = []; for (const q of L) if (this.lots.every(o => Math.hypot(o[1] - q[1], o[2] - q[2]) > 110)) this.lots.push(q); return this.lots;
  }

  // ---------------------------------------------------------------- xuất hiện
  body0(x, z, yaw) {
    const K = RONG, hp = K.hp * (1 + .25 * this.level), m = { kind: 'rong', K, s: 1, hp, hp0: hp, mad: 0, bore: 0, hurt: -99, go: null, goT: 0, wait: 0, dz: 0, brk: 0, links: 0, kb: null, cue: false, spent: false, done: false, p: V(x, 30, z), o: V(x, 0, z), yaw, y: 0, w: 0, v: 0, vy: 0, pit: 0, rol: 0, state: 'hunt', t: 0, cd: 2, cd2: 0, cdF: 2, cdG: 3, flash: 0, heat: 0, cold: 0, side: 1, stuck: 0, seg: [], vol: this.balls.map(b => [0, 0, 0, b.r, b.tag]), et: 9, fi: 0, mouth: V(x, 60, z), face: V(0, 0, 1), hy: 0, hp_: 0, lk: 0, bk: 0, bt: V(), sh: 0, low: 0, want: { Idle: 1 }, at: {}, k: 5, rate: 1, leg: null, calm: R(40, 70), cry: R(14, 26), air: false, met: false, both: 0, ty: new Float32Array(this.tl.length), feet: FEET.map(f => ({ ...f, x: 0, z: 0, y: 0, u: -1, yaw, on: 0 })) };
    for (const n in this.act) { const a = this.act[n]; a.w = a.t = 0; } return m;
  }
  /** Nằm sẵn dưới lòng núi lửa, đợi phun lên. */
  make() { const F = this.M.city.fire, P = this.M.P, m = this.body0(F.x, F.z, P ? Math.atan2(P.pos.x - F.x, P.pos.z - F.z) : 0); m.state = 'quake'; m.air = true; m.want = { Tuck: 1 }; m.pit = -1.5; m.o.y = F.y - 190; this.M.list.push(m); this.pose(m, 1e-3); return m; }
  /** Đặt đứng sẵn trên mặt đất (để thử). */
  stand(x, z, yaw) { const m = this.body0(x, z, yaw); m.met = true; m.o.y = m.y = this.M.city.base(x, z); this.plant(m); for (const f of m.feet) f.on = 1; this.M.list.push(m); this.pose(m, 1); return m; }
  set(m, s) { m.state = s; m.t = 0; if (s === 'wind') m.cue = m.spent = m.done = false; }

  // ---------------------------------------------------------------- bốn chân
  home(m, f, yaw = m.yaw) { const s = Math.sin(yaw), c = Math.cos(yaw), x = f.h[0] * SIZE, z = f.h[1] * SIZE; return [m.o.x + c * x + s * z, m.o.z - s * x + c * z]; }
  plant(m, which = null) { for (const f of m.feet) { if (which && !f.c.endsWith(which)) continue; const h = this.home(m, f); Object.assign(f, { x: h[0], z: h[1], y: 0, u: -1, yaw: m.yaw }); } }
  /** Xoay người thì hai chân chéo nhau cùng nhấc, đặt xuống rồi mới tới hai chân kia. Đặt trước một quãng theo hướng đang xoay, nên chân đã chạm đất thì không trượt. */
  steps(m, dt) {
    const T = .55; let busy = false; for (const f of m.feet) { if (f.u < 0) continue; busy = true; f.u += dt / T; const u = Math.min(1, f.u), k = ease(u); f.x = lerp(f.x0, f.x1, k); f.z = lerp(f.z0, f.z1, k); f.yaw = f.a0 + wrap(f.a1 - f.a0) * k; f.y = f.hi * Math.sin(Math.PI * u ** .85); if (u >= 1) { f.u = -1; f.y = 0; m.both = .1; this.tread(f); } }
    if (busy || (m.both -= dt) > 0 || !/hunt|rest|roar/.test(m.state)) return; let b = -1, be = 1; for (const i of [0, 2]) { let e = 0; for (const f of [m.feet[i], m.feet[i + 1]]) { const h = this.home(m, f); e = Math.max(e, Math.hypot(h[0] - f.x, h[1] - f.z) / f.tol); } if (e > be) { be = e; b = i; } } if (b < 0) return;
    for (const f of [m.feet[b], m.feet[b + 1]]) { const yw = m.yaw + m.w * T * 1.4, h = this.home(m, f, yw), d = Math.hypot(h[0] - f.x, h[1] - f.z); if (d > 2) Object.assign(f, { u: 0, x0: f.x, z0: f.z, x1: h[0], z1: h[1], a0: f.yaw, a1: yw, hi: clamp(d * .35, 3, 9) }); }
  }
  tread(f, big = 1) { const { fx, props, city } = this.M, y = city.base(f.x, f.z), p = V(f.x, y + 1.5, f.z); fx.dust(p, 8 * big, Math.round(4 * big), { up: 1, life: 2, sp: 1.8, a: .5 }); fx.crater(f.x, f.z, 13 * big, .8); props.blast(p, 13 * big, 24 * big); this.M.sound('buoc', p, .8 * big); }

  // ---------------------------------------------------------------- mỗi khung
  think(m, dt, P) {
    const { fx, city, props } = this.M, now = fx.time.value, K = m.K, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, D = Math.hypot(dx, dz), to = Math.atan2(dx, dz), be = wrap(to - m.yaw), alt = P.pos.y - m.o.y, live = P.hp > 0 && !(P.down > 0), snd = (n, p, v) => this.M.sound(n, p, v), hot = m.hp < m.hp0 * .45;
    let turn = 0, heat = 0, lk = 0, bk = 0, sh = 0, hy = clamp(be, -1.25, 1.25), hp = clamp(Math.atan2(P.pos.y + 9 - m.mouth.y, Math.max(24, Math.hypot(P.pos.x - m.mouth.x, P.pos.z - m.mouth.z))), -.95, .6), kh = 3; m.cdF -= dt; m.cdG -= dt; m.et = 9; m.rate = 1; m.k = 5;
    const clip = (n, at) => { m.want = { [n]: 1 }; if (at !== undefined) m.at[n] = at; };
    switch (m.state) {
      case 'quake': this.erupt(m, dt, P); break;
      case 'rise': this.emerge(m, dt, P); break;
      case 'lift': this.fly(m, dt, P, D); break;
      case 'roar': clip('Roar', m.t); if (!m.cried && m.t > .9) { m.cried = true; snd('gam_rong', m.mouth, 1.3); fx.ring(T1.copy(m.o).setY(m.o.y + 2), 120, 1, [2.4, 2, 1.6]); } heat = 1.2 * soft(.8, 1.3, m.t) * soft(3.2, 2.6, m.t); turn = m.mad > 0 ? clamp(be, -1, 1) * K.turn * .6 : 0; if (m.t > this.act.Roar.d - .25) { m.cried = false; m.met = true; this.set(m, 'hunt'); } break;
      case 'hunt': clip('Idle');
        if (!(m.mad > 0)) { lk = D < 320 ? .55 : .25; if (D > 320) { hy = .5 * Math.sin(now * .31); hp = -.05 + .12 * Math.sin(now * .23); } kh = 1.1; if ((m.cry -= dt) < 0) { m.cry = R(24, 44); this.set(m, 'roar'); break; } if ((m.calm -= dt) < 0 && live && D > 200 && !m.feet.some(f => f.u >= 0)) { m.calm = R(50, 90); this.takeoff(m); } break; }   // chưa có ai lại gần: đứng ngó theo, thỉnh thoảng rống, lâu lâu bay sang bãi khác
        if (hot && !m.gian) { m.gian = true; this.set(m, 'roar'); this.M.say?.('Ma Long nổi giận!', 2); break; }
        m.calm = Math.max(m.calm, 20); lk = .85; turn = Math.abs(be) > .1 ? clamp(be * 1.2, -K.turn, K.turn) : 0; if (live && this.M.duty === m && m.cd <= 0 && !m.feet.some(f => f.u >= 0)) this.choose(m, P, D, be, alt); break;
      case 'wind': { const u = clamp(m.t / (m.wt * .9), 0, 1), k = Math.sin(u * Math.PI / 2); m.k = 8; lk = .8; kh = 5;
        if (m.act === 'bite') { clip('Bite', BITE.up * k); sh = -3 * k; m.bt.set(P.pos.x, P.pos.y + 7, P.pos.z); heat = .5 * k; }
        else if (m.act === 'fire') { clip('Fire', FIRE.up * k); heat = 20 * k ** 2; this.aim(m, P, D); hy = clamp(wrap(m.aimY - m.yaw) - m.side * m.wide * k, -1.35, 1.35); this.gather(m, k); }
        else { clip('Gust', GUST.up * k); lk = .5; if (Math.random() < dt * 20) fx.add(0, T1.set(m.o.x + R(-70, 70), m.o.y + 2, m.o.z + R(-50, 60)), V(R(-4, 4), R(8, 20), R(-4, 4)), 1.3, 3, 9, [.38, .34, .28], { drag: 1, a: .4 }); }
        m.et = this.reckon(m, P, Math.max(0, m.wt - m.t), 0); if (m.t > m.wt) { if (m.act === 'fire') { this.aim(m, P, D); snd('phun', m.mouth, 1.3); } if (m.act === 'bite') snd('gam_rex', m.mouth, .7); if (m.act === 'gust') snd('dapcanh', m.p, 1.3); this.set(m, m.act); m.hitT = 0; m.n = 0; } break; }
      case 'bite': { const t = m.t; clip('Bite', BITE.up + t); m.k = 16; lk = .4 * soft(.3, 1, t); if (t < .07) m.bt.set(P.pos.x + P.vel.x * .1, P.pos.y + 7, P.pos.z + P.vel.z * .1); bk = soft(0, .2, t) * soft(1, .5, t); const bd = Math.hypot(m.bt.x - m.o.x, m.bt.z - m.o.z); sh = clamp(bd - 118, -8, 12) * bk; m.et = m.done ? 9 : this.reckon(m, P, 0, t); heat = .5;
        if (!m.done && t > .21 && t < .4 && Math.hypot(P.pos.x - m.mouth.x, clamp(m.mouth.y, P.pos.y + 2, P.pos.y + 15) - m.mouth.y, P.pos.z - m.mouth.z) < 14) { m.done = true; P.hurt(K.dmg, m.mouth.clone(), m); if (m.state !== 'bite') break; }
        if (!m.n && t > .24) { m.n = 1; snd('ngoam', m.mouth, 1.2); snd('bite', m.mouth, 1); const g = city.base(m.mouth.x, m.mouth.z); if (m.mouth.y < g + 16) { const p = T1.copy(m.mouth).setY(g + 1).clone(); fx.dust(p, 12, 10, { up: 4, life: 2.6 }); fx.crater(p.x, p.z, 18); props.blast(p, 20, 34); this.M.dest.blast(p.setY(g + 4), 12, { force: 26, debris: 6, burn: 0, props: false }); } }
        if (t > BITE.end - BITE.up - .2) this.rest(m, 1); break; }
      case 'fire': { const t = m.t; clip('Fire', FIRE.up + t); m.k = 9; lk = t < FIRE.off + .1 ? 1 : .5; kh = 16; const gx = P.pos.x - m.ax, gz = P.pos.z - m.az, gl = Math.hypot(gx, gz); if (!m.done && gl > .1) { const g = Math.min(gl, .13 * dt * m.aimD) / gl; m.ax += gx * g; m.az += gz * g; } this.sight(m); const a = m.side * this.arc(m, t); hy = clamp(wrap(m.aimY + a - m.yaw), -1.45, 1.45); hp = Math.atan2(m.aimH - m.mouth.y, m.aimD); heat = t < FIRE.off ? 26 : 14 * Math.exp(-(t - FIRE.off) * 3); m.et = m.done ? 9 : this.reckon(m, P, 0, t); if (t > FIRE.on && t < FIRE.off) this.flame(m, dt, P, m.aimY + a); if (t > FIRE.off) m.done = true; if (t > FIRE.end - FIRE.up - .6) this.rest(m, 1.3); break; }
      case 'gust': { const t = m.t; clip('Gust', GUST.up + t); m.k = 12; lk = .3; m.et = m.done ? 9 : this.reckon(m, P, 0, t); this.gale(m, dt, P, t - GUST.one, D, alt, 0); this.gale(m, dt, P, t - GUST.two, D, alt, 1); if (t > GUST.end - GUST.up - .15) this.rest(m, 1.5); break; }
      case 'rest': clip('Idle'); lk = .9; hp = -.55; kh = 1.6; hy *= .6; if (m.t > m.rt) this.set(m, 'hunt'); break;
      case 'reel': clip('Hurt', m.t); m.k = 14; if (m.t > this.act.Hurt.d - .1) this.rest(m, 1.1); break;
      case 'daze': clip('Stun'); m.k = 4; if (Math.random() < dt * 5) { const g = m.vol[Math.random() * m.vol.length | 0]; fx.dust(T1.set(g[0], g[1], g[2]), 7, 1, { up: 5, life: 2.6, a: .6 }); } break;
      case 'die': this.dying(m, dt); break;
    }
    if (m.hp > 0 && hot && Math.random() < dt * 9) { const g = m.vol[Math.random() * m.vol.length | 0]; fx.add(2, T1.set(g[0], g[1] + g[3] * .7, g[2]), V(R(-6, 6), R(8, 22), R(-6, 6)), R(1, 2), .6, .1, [46, 18, 4], { g: -7, a: 0 }); }   // sắp chết thì tàn lửa bay lên từ thân
    m.heat = damp(m.heat, heat, 7, dt); m.lk = damp(m.lk, lk, 4, dt); m.hy = damp(m.hy, hy, kh, dt); m.hp_ = damp(m.hp_, hp, kh, dt); m.bk = bk; m.sh = damp(m.sh, sh, m.state === 'bite' ? 12 : 3, dt);
    const y0 = m.yaw; if (!m.air && m.state !== 'die') { const s = Math.max(...m.feet.map(f => { const h = this.home(m, f); return f.u >= 0 ? 0 : Math.hypot(h[0] - f.x, h[1] - f.z) / f.tol; })); m.w = damp(m.w, turn * clamp(2.3 - s, .1, 1), 2, dt); m.yaw = wrap(m.yaw + m.w * dt); this.steps(m, dt); this.ground(m, dt); } for (let i = 0; i < m.ty.length; i++) { const q = i / m.ty.length; m.ty[i] = clamp(m.ty[i] - wrap(m.yaw - y0) * Math.min(1, q * 2.2), -1.5, 1.5) * Math.exp(-(4.6 - 3.4 * q) * dt); }   // đuôi kéo theo sau khi thân xoay
    this.pose(m, dt); if (!m.air && m.state !== 'die') { this.shove(m, P); if ((m.crT = (m.crT ?? 0) - dt) < 0 && Math.abs(m.w) > .05) { m.crT = .18; const g = m.vol[this.tails[Math.random() * this.tails.length | 0]]; props.blast(T1.set(g[0], g[1], g[2]), g[3] + 7, 26); } }
  }
  /** Thân đứng theo mặt đất dưới bốn chân. */
  ground(m, dt) { const C = this.M.city, h = m.feet.map(f => C.base(f.x, f.z)), y = (h[0] + h[1] + h[2] + h[3]) / 4; m.o.y = m.y = damp(m.o.y, y, 6, dt); m.pit = damp(m.pit, clamp(-Math.atan2((h[0] + h[2] - h[1] - h[3]) / 2, 42) * .6, -.2, .2), 3, dt); m.rol = damp(m.rol, clamp(Math.atan2((h[0] + h[3] - h[1] - h[2]) / 2, 65) * .5, -.15, .15), 3, dt); m.v = m.vy = 0; }

  // ---------------------------------------------------------------- chọn đòn
  /** Robot lại gần là nó đánh, khỏi cần ai chọc. Đi xa thì nguội. */
  mood(m, dt, P) { const d = Math.hypot(P.pos.x - m.o.x, Math.max(0, P.pos.y - m.o.y - 60), P.pos.z - m.o.z); if (d < m.K.see && m.state === 'hunt' && m.met && !(P.down > 0)) { if (!(m.mad > 0)) { m.cd = Math.max(m.cd, .9); this.M.sound('gam_rong', m.mouth, .8); } m.mad = Math.max(m.mad, 4); } else if (m.mad > 0) m.mad -= dt * (P.down > 0 || d > 260 ? 4 : 1); }
  choose(m, P, D, be, alt) {
    const o = [], add = (n, w) => o.push([n, w * (m.last === n ? .35 : 1)]), a = Math.abs(be), near = D < 62; if (D < GALE - 6 && alt < 90 && m.cdG <= 0) add('gust', near || a > 1.1 ? 4 : 1); if (a < (near ? 1.05 : .85) && D > 38 && D < 134 && alt < 50) add('bite', 1.7); if (a < .8 && D > 112 && D < SPIT - 6 && alt < 140 && m.cdF <= 0) add('fire', 1.4);
    if (!o.length) { m.cd = .35; this.M.duty = null; return; } let r = Math.random() * o.reduce((s, q) => s + q[1], 0), act = o[0][0]; for (const [n, w] of o) if ((r -= w) <= 0) { act = n; break; } this.attack(m, P, act);
  }
  attack(m, P, act) { m.last = act; m.side = Math.random() < .5 ? -1 : 1; if (act === 'fire') { m.cdF = R(6, 9); this.aim(m, P, Math.hypot(P.pos.x - m.o.x, P.pos.z - m.o.z)); } if (act === 'gust') m.cdG = R(11, 15); this.windup(m, P, act, act === 'bite' ? BITE.up : act === 'fire' ? FIRE.up : GUST.up); this.M.sound(act === 'bite' ? 'gru' : 'gam_rong', m.mouth, act === 'bite' ? 1 : .55); }
  windup(m, P, act, t) { const x = m.p.x - P.pos.x, z = m.p.z - P.pos.z, l = P.look(T1); if (x * l.x + z * l.z < .3 * Math.hypot(x, z)) t += .35; /* ngoài tầm mắt thì lấy đà lâu hơn */ this.M.duty = null; this.M.breathe(t + R(1.2, 1.9)); m.act = act; m.wt = t; this.set(m, 'wind'); }
  rest(m, t) { const k = m.hp < m.hp0 * .45 ? .7 : 1; m.rt = t * k; m.cd = R(1.1, 2) * k; this.set(m, 'rest'); this.M.breathe(R(1, 1.8) * k); }
  /** Chỗ hiện chớp báo: chỗ đòn phát ra. */
  from(m) { return m.act === 'gust' && /wind|gust/.test(m.state) ? T3.copy(m.o).setY(m.o.y + 62) : m.mouth; }
  /** Còn mấy giây thì đòn chạm robot nếu robot đứng yên. w: phần lấy đà còn lại; t: đòn chạy được bao lâu. 9 = không chạm. */
  reckon(m, P, w, t) {
    const X = P.pos.x - m.o.x, Z = P.pos.z - m.o.z, D = Math.hypot(X, Z), alt = P.pos.y - m.o.y;
    if (m.act === 'bite') return D > 145 || alt > 60 || t > .3 ? 9 : w + Math.max(0, BITE.hit - BITE.up - t);
    if (m.act === 'gust') { const e = GUST.one + Math.max(0, D - 25) / WIND; return D > GALE || alt > 95 || t > e + .1 ? 9 : w + Math.max(0, e - t); }
    const x = P.pos.x - m.mouth.x, z = P.pos.z - m.mouth.z, on = m.state === 'fire', d = on ? Math.hypot(x, z) : D - NECK, e = (on ? wrap(Math.atan2(x, z) - m.aimY) * m.side : 0) - 2 * Math.asin(Math.min(1, 6.5 / Math.max(20, d))), at = FIRE.on + (e + m.wide) / (2 * m.wide) * (FIRE.off - .2 - FIRE.on); return D > SPIT + 10 || Math.abs(e) > m.wide + .1 || t > at + .35 ? 9 : w + Math.max(0, Math.max(at, FIRE.on + d / 230) - t);
  }

  // ---------------------------------------------------------------- phun lửa
  arc(m, t) { return lerp(-m.wide, m.wide, clamp((t - FIRE.on) / (FIRE.off - .2 - FIRE.on), 0, 1)); }
  aim(m, P, D) { m.wide = clamp(42 / Math.max(20, D - NECK), ...WIDE); m.ax = P.pos.x; m.az = P.pos.z; m.aimH = P.pos.y + (P.pos.y - this.M.city.base(P.pos.x, P.pos.z) > 8 ? 8 : 3); this.sight(m); }
  sight(m) { const x = m.ax - m.mouth.x, z = m.az - m.mouth.z; m.aimY = Math.atan2(x, z); m.aimD = Math.max(26, Math.hypot(x, z)); }
  /** Lửa tụ trong họng: tàn lửa bị hút vào miệng, khói xì ra. */
  gather(m, k) { const { fx } = this.M, p = m.mouth; fx.add(3, p, V(), .09, 3 + 7 * k, 5 + 8 * k, [24 * k + 2, 7 * k + .6, .8 * k + .1]); if (Math.random() < .8) { const o = V().randomDirection().multiplyScalar(R(12, 26)); fx.add(2, p.clone().add(o), o.multiplyScalar(-3.4), .28, .5, .12, [44, 18, 4], { g: 0, drag: .1, a: 0 }); } }
  /** Luồng lửa từ miệng quét qua mặt đất: cháy cây, để lại vệt đen và những đám lửa nhỏ. */
  flame(m, dt, P, yaw) {
    const { fx, city, props } = this.M, o = m.mouth, d = V(Math.sin(yaw) * m.aimD, m.aimH - o.y, Math.cos(yaw) * m.aimD).normalize(), on = m.t - FIRE.on, hit = city.ray(o, d, SPIT + 40), L = Math.min(hit ? hit.t : SPIT + 30, 12 + on * 250), full = hit && L >= hit.t - 1, drag = 1.5, v0 = Math.max(70, L) * 1.55, out = clamp((FIRE.off - m.t) / .25, 0, 1), side = V(d.z, 0, -d.x).normalize();
    m.fl = (m.fl ?? 0) + dt * 150 * Math.max(.3, out); while (m.fl > 1) { m.fl--; const j = V().randomDirection().multiplyScalar(R(0, 11)), v = d.clone().multiplyScalar(v0 * R(.75, 1.12)).add(j), life = R(.7, 1.05); fx.add(1, T1.copy(o).addScaledVector(d, R(0, 6)), v, life, 2.6, R(12, 19), [.07, .05, .04], { g: R(3, 9), drag, spin: R(-2, 2) }); if (Math.random() < .3) fx.add(3, T1, v, life * .5, 3, R(7, 11), [9, 2.6, .4], { drag }); if (Math.random() < .3) fx.add(2, T1, v.clone().multiplyScalar(1.1).add(V().randomDirection().multiplyScalar(22)), R(.8, 1.5), .5, .12, [46, 18, 4], { g: -14, drag: 1.2, a: 0 }); }
    fx.add(3, o, V(), .06, 5, 7, [16, 5, .9]); fx.flash(T1.copy(o).addScaledVector(d, L * .7).setY(T1.y + 8), [1, .44, .12], 7000, .14);
    if (full && (m.hitT -= dt) < 0) { m.hitT = .05; const e = o.clone().addScaledVector(d, L); for (let i = 0; i < 3; i++) { const s = V(d.x, 0, d.z).multiplyScalar(R(10, 46)).addScaledVector(side, R(-26, 26)); s.y = R(3, 14); fx.add(1, T1.copy(e).setY(e.y + 2), s, R(.8, 1.3), 5, R(12, 19), [.06, .05, .04], { g: R(5, 11), drag: 1.7, spin: R(-1.5, 1.5) }); } if (Math.random() < .5) fx.add(3, T1, V(), .2, 14, 20, [4.5, 1.3, .2]); if ((m.n++) % 3 === 0) { fx.crater(e.x, e.z, 17, .85); props.blast(e, 14, 22); this.M.dest.blast(e, 8, { dir: d, force: 16, debris: 2, burn: .4, dust: .1, props: false }); } if (m.n % 7 === 0) fx.fire(e, R(7, 13), 6); }
    if (!m.done && !m.spent) { const c = T2.set(P.pos.x, P.pos.y + 8, P.pos.z), k = clamp(T3.copy(c).sub(o).dot(d), 0, L + 8); if (T1.copy(o).addScaledVector(d, k).distanceTo(c) < 9 + k * .045) { m.done = true; P.hurt(m.K.dmg, T1.clone(), m, true); } }
  }

  // ---------------------------------------------------------------- đập cánh
  /** Một nhịp đập cánh: bức tường gió lan ra từ ngực, bụi cuốn theo, cây bật gốc, robot bay đi. t: giây từ lúc gió bắt đầu lan; n: nhịp thứ mấy. */
  gale(m, dt, P, t, D, alt, n) {
    if (t < 0 || t > .62) return; const { fx, city, props } = this.M, r = 25 + WIND * t, was = r - WIND * dt, k = 1 - t / .62; if (m.beat !== n) { m.beat = n; const p = T1.copy(m.o).setY(m.o.y + 2); fx.ring(p, 150, .62, [3.2, 2.9, 2.4]); fx.surge(p, 34, 18, 1); if (n) this.M.sound('dapcanh', m.p, 1.2); this.M.sound('burst', m.p, .8); }
    for (let i = Math.ceil(dt * 260); i > 0; i--) { const a = m.yaw + R(-1, 1) * (Math.random() < .7 ? 1.3 : 3.14), s = Math.sin(a), c = Math.cos(a), x = m.o.x + s * r, z = m.o.z + c * r, y = city.top(x, z); fx.add(0, T1.set(x, y + R(1, 7), z), V(s * 105 * k, R(3, 15), c * 105 * k), R(1.1, 2), 4, R(11, 18), [.42, .375, .31], { g: 2, drag: 1.7, spin: R(-.7, .7), a: .5 * k + .12 }); if (Math.random() < .6) fx.add(2, T1.set(x, y + R(4, 46), z), V(s * 190, R(-4, 10), c * 190), R(.25, .45), .3, .1, [2.2, 2.1, 1.9], { g: 0, drag: .4, a: .35 }); }
    if ((m.hitT -= dt) < 0) { m.hitT = .045; const a = m.yaw + R(-1.5, 1.5), x = m.o.x + Math.sin(a) * r, z = m.o.z + Math.cos(a) * r; props.blast(T1.set(x, city.base(x, z) + 2, z), 24, 30 * k + 12); }
    if (D > was - 6 && D < r + 2 && D < GALE && alt < 95 && !m.spent && (n ? !(P.safe > 0) : !m.done)) { const d = V(P.pos.x - m.o.x, 0, P.pos.z - m.o.z).normalize(); m.done = true; if (n || P.hurt(10, T1.copy(P.pos).addScaledVector(d, -8).clone(), m, true)) P.toss(d, n ? 62 : 112, n ? 22 : 44); }
  }
  /** Bị gạt: đầu văng ngược lại, lảo đảo. */
  repel(m, daze) { m.done = true; m.et = 9; m.dz = m.brk > 0 ? m.dz : Math.min(m.K.daze, m.dz + daze * 3); m.flash = .1; m.cd = Math.max(m.cd, 2.4); if (m.brk <= 0 && !m.air) this.set(m, 'reel'); this.M.sound('gam_rong', m.mouth, .7); }
  /** Thân là vật cứng: robot đứng chỗ đó thì bị đẩy ra. */
  shove(m, P) { if (P.state === 'dive') return; for (const g of m.vol) { if (g[4] === 'wing' || g[1] - g[3] > P.pos.y + 14 || g[1] + g[3] < P.pos.y + 2) continue; const x = P.pos.x - g[0], z = P.pos.z - g[2], d = Math.hypot(x, z) || 1, r = g[3] + 3; if (d < r) { const f = (r - d) * .6; P.pos.x += x / d * f; P.pos.z += z / d * f; } } }

  // ---------------------------------------------------------------- từ núi lửa bay lên
  /** Núi lửa gầm, dung nham phụt lên từng đợt. */
  erupt(m, dt, P) {
    const { fx, props } = this.M, F = this.M.city.fire, c = T1.set(F.x, F.y + 4, F.z); m.air = true; m.want = { Tuck: 1 }; if (!m.said) { m.said = true; this.M.sound('rumble', P.pos, 1.2); this.M.sound('collapse', c, 1.2); this.M.say?.('Núi lửa rung chuyển…', 2.2); } const k = clamp(m.t / 2.6, .15, 1);
    if (Math.random() < dt * 60 * k) fx.add(2, V(F.x + R(-12, 12), F.y + 5, F.z + R(-12, 12)), V(R(-26, 26), R(40, 105) * (.5 + .5 * k), R(-26, 26)), R(2, 3.6), 1.5, .5, [50, 15, 2.6], { g: -30, a: 0 }); if (Math.random() < dt * 9) { const q = R(.12, .22); fx.add(0, V(F.x + R(-14, 14), F.y + 8, F.z + R(-14, 14)), V(R(-5, 9), R(24, 44), R(-6, 6)), R(4, 6), 12, R(40, 62), [q, q * .93, q * .86], { g: R(4, 8), drag: .4, spin: R(-.2, .2), a: .8 }); } if ((m.hitT = (m.hitT ?? 0) - dt) < 0) { m.hitT = .5; this.M.sound('rumble', c, 1); fx.add(3, c, V(0, 10, 0), .8, 30, 62, [16, 4.5, .8]); }
    if (m.t > 2.6) { this.set(m, 'rise'); m.leg = 'tuck'; m.vy = 62; m.hitT = 0; fx.boom(c.clone().setY(F.y + 14), 26, { smoke: 1.4 }); this.M.sound('burst', c, 1.3); this.M.sound('boom', c, 1.3); for (let i = 0; i < 90; i++) fx.add(2, c, V(R(-52, 52), R(50, 150), R(-52, 52)), R(2.4, 4.6), 2, .6, [54, 17, 3], { g: -34, drag: .1, a: 0 }); for (let i = 0; i < 12; i++) props.body('chunk_' + (1 + i % 6), V(F.x + R(-10, 10), F.y + 8, F.z + R(-10, 10)), V(R(-44, 44), R(60, 110), R(-44, 44)), null, R(2.4, 6), 6, { life: R(12, 22) }); }
  }
  /** Phóng thẳng đứng ra khỏi miệng núi, cánh khép sát vì miệng hẹp; qua khỏi miệng mới bung cánh và rống. */
  emerge(m, dt, P) {
    const { fx } = this.M, F = this.M.city.fire, hips = m.o.y + MID; m.air = true; m.yaw = damp(m.yaw, m.yaw + wrap(Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z) - m.yaw), 2, dt); m.k = 6;
    if (m.leg === 'tuck') { m.want = { Tuck: 1 }; m.pit = -1.5; m.vy = Math.min(128, m.vy + 75 * dt); m.o.y += m.vy * dt; for (let i = 0; i < 3; i++) fx.add(2, V(F.x + R(-16, 16), Math.min(hips - 20, F.y + 90), F.z + R(-16, 16)), V(R(-30, 30), R(10, 90), R(-30, 30)), R(1.4, 2.8), 1.3, .4, [50, 15, 2.6], { g: -32, a: 0 }); if (Math.random() < .5) fx.add(1, V(F.x + R(-14, 14), F.y + R(4, 26), F.z + R(-14, 14)), V(R(-8, 8), R(40, 80), R(-8, 8)), R(.9, 1.5), 8, 24, [.1, .07, .06], { g: 4, drag: 1, spin: R(-1, 1) }); if (hips > F.y + 66) { m.leg = 'open'; m.t = 0; m.cried = false; this.M.say?.('MA LONG bay lên từ miệng núi lửa!', 3); this.M.sound('dapcanh', m.p, 1.3); } return; }
    m.want = { Open: 1 }; m.at.Open = m.t; const u = clamp(m.t / 1.5, 0, 1); m.pit = lerp(-1.5, -.28, ease(u)); m.vy = damp(m.vy, 9, 2.9, dt); m.v = damp(m.v, 44 * u, 2, dt); m.o.y += m.vy * dt; m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; m.heat = 2 * u; if (!m.cried && m.t > .7) { m.cried = true; this.M.sound('gam_rong', P.pos, 1.3); fx.add(4, T1.copy(m.o).setY(hips), V(), .8, 20, 150, [3, 1.6, .8]); }
    if (m.t > this.act.Open.d - .1) { const y = this.yard(P, m, 185); this.set(m, 'lift'); this.route(m, P, y, true); }
  }
  /** Bãi đáp hợp nhất: cách robot chừng `want` mét, nằm phía trước mặt người chơi, không phải chỗ đang đứng. */
  yard(P, m, want) { const l = P.look(T1), h = Math.hypot(l.x, l.z) || 1; let b = this.yards[0], bs = 1e9; for (const q of this.yards) { const x = q[1] - P.pos.x, z = q[2] - P.pos.z, d = Math.hypot(x, z); if (d < 130 || Math.hypot(q[1] - m.o.x, q[2] - m.o.z) < 150) continue; const s = Math.abs(d - want) + (1 - (x * l.x + z * l.z) / (h * d)) * 70 + q[0] * 8; if (s < bs) { bs = s; b = q; } } return b ?? [0, -40, -20]; }

  // ---------------------------------------------------------------- bay
  /** Đường bay tới bãi đáp: bay thẳng theo đà, lượn một vòng, rồi vào bãi với mặt quay về phía robot. */
  route(m, P, y, first = false) {
    const C = this.M.city, bx = y[1], bz = y[2], g = C.base(bx, bz), dx = P.pos.x - bx, dz = P.pos.z - bz, a = Math.atan2(dx, dz), s = Math.sin(a), c = Math.cos(a), f = V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), p = m.o, q = [p.clone(), p.clone().addScaledVector(f, 90)], low = p.y - g;
    const side = Math.sign((bx - p.x) * c - (bz - p.z) * s) || 1, at = (fw, sd, up) => V(bx - s * fw + c * sd * side, g + up, bz - c * fw - s * sd * side);   // fw: lùi ra sau bãi đáp, sd: lệch sang bên
    if (first) q.push(at(75, -20, lerp(low, 175, .75)), at(95, 165, 168), at(240, 225, 155), at(330, 110, 135)); else { q[1].y += 50; q.push(at(150, 190, 190), at(330, 150, 175)); } q.push(at(240, 5, 105), at(110, 0, 60), at(26, 0, 34)); for (let i = 1; i < q.length; i++) { q[i].x = clamp(q[i].x, -600, 600); q[i].z = clamp(q[i].z, -600, 600); q[i].y = Math.max(q[i].y, C.top(q[i].x, q[i].z) + (i > q.length - 3 ? 30 : 95)); }
    m.curve = new THREE.CatmullRomCurve3(q, false, 'centripetal'); m.curve.arcLengthDivisions = 160; m.cl = m.curve.getLength(); m.cs = 0; m.leg = 'path'; m.b = V(bx, g, bz); m.ba = a; m.v = Math.max(m.v, 20); m.air = true;
  }
  takeoff(m) { const P = this.M.P, y = this.yard(P, m, 230); m.yd = y; this.set(m, 'lift'); m.leg = 'off'; m.n = 0; this.M.sound('gam_rong', m.mouth, .8); }
  fly(m, dt, P, D) {
    const { fx, props, city } = this.M; m.k = 3.2; const wash = (p, r, n = 16) => { fx.surge(T1.copy(p).setY(city.base(p.x, p.z) + 1), r, n, .8); this.M.sound('dapcanh', m.p, 1); };
    if (m.leg === 'off') { const t = m.t; m.want = { Off: 1 }; m.at.Off = t; m.k = 8; if (t < OFF.go) return this.ground(m, dt); m.air = true; if (!m.n) { m.n = 1; m.vy = 26; wash(m.o, 46, 26); for (const f of m.feet) this.tread(f, 1.3); } if (m.n === 1 && t > 1.5) { m.n = 2; wash(m.o, 52, 20); } m.vy = damp(m.vy, 24, 1, dt); m.v = damp(m.v, 12, .8, dt); m.pit = damp(m.pit, -.18, 2, dt); m.o.y += m.vy * dt; m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; if (t > this.act.Off.d - .1) this.route(m, P, m.yd); return; }
    if (m.leg === 'path') {
      const left = m.cl - m.cs; m.v = damp(m.v, clamp(left * .4 + 9, 12, 104), left < 260 ? 2.2 : 1.1, dt); m.cs = Math.min(m.cl, m.cs + m.v * dt); const u = m.cs / m.cl, p = m.curve.getPointAt(u, T1), vy = (p.y - m.o.y) / Math.max(dt, 1e-3); m.o.copy(p); const d = m.curve.getTangentAt(u, T2), a = Math.atan2(d.x, d.z), y0 = m.yaw; m.yaw = wrap(m.yaw + wrap(a - m.yaw) * (1 - Math.exp(-5 * dt))); m.w = damp(m.w, wrap(m.yaw - y0) / Math.max(dt, 1e-3), 3, dt); const slow = soft(150, 30, left);
      m.pit = damp(m.pit, clamp(-Math.atan2(vy, Math.max(m.v, 20)) * .8, -.6, .5) * (1 - slow) - .12 * slow, 2.5, dt); m.rol = damp(m.rol, clamp(-m.w * m.v * .022, -.75, .75) * (1 - slow), 2.2, dt); const clear = m.o.y - city.top(m.o.x, m.o.z), flap = vy > 2 || m.v < 50 || Math.sin(m.t * .55) > .2, f = (flap ? 1 : .12) * clamp((clear - 40) / 190, .25, 1) * (1 - slow); m.want = { Fly: f, Glide: (1 - f) * (1 - slow), Hover: slow };   // càng sát đất thì vỗ càng nông cho cánh khỏi chạm đất
      const ph = this.act.Fly.t / this.act.Fly.d; if (f > .3 && (m.ph ?? 0) < .35 && ph >= .35) this.M.sound('dapcanh', m.p, 1.1 * f); m.ph = ph; if (m.cs >= m.cl - .5) { m.leg = 'hover'; m.t = 0; m.a = m.o.clone(); m.n = 0; } return;
    }
    if (m.leg === 'hover') { const T = 2.1, u = clamp(m.t / T, 0, 1), k = 1 - (1 - u) ** 2; m.want = { Hover: 1 }; m.k = 6; m.o.lerpVectors(m.a, T1.copy(m.b).setY(m.b.y + 11), k); m.yaw = wrap(m.yaw + wrap(m.ba - m.yaw) * (1 - Math.exp(-3 * dt))); m.pit = damp(m.pit, -.12, 3, dt); m.rol = damp(m.rol, 0, 3, dt); m.w = 0; if (m.t > m.n * .75) { m.n++; wash(m.b, 40, 14); props.blast(T1.copy(m.b).setY(m.b.y + 3), 30 + m.n * 14, 46); } if (D < 75 && m.n > 1 && !m.blew) { m.blew = true; P.toss(V(P.pos.x - m.o.x, 0, P.pos.z - m.o.z).normalize(), 70, 26); } if (u >= 1) { m.leg = 'land'; m.t = 0; m.n = 0; } return; }   // gió từ cánh đẩy robot ra khỏi bãi đáp
    // đáp: chân sau chạm trước, tay chống xuống sau
    m.want = { Land: 1 }; m.at.Land = m.t; m.k = 10; const q = clamp(m.t / LAND.foot, 0, 1); m.o.set(m.b.x, m.b.y + 11 * (1 - q * q), m.b.z); m.pit = damp(m.pit, 0, 6, dt); m.blew = false;
    if (!m.n && m.t >= LAND.foot) { m.n = 1; this.plant(m); for (const f of m.feet) if (f.c.endsWith('ankle')) this.tread(f, 1.8); fx.ring(T1.copy(m.b).setY(m.b.y + 1), 90, .8, [6, 4.6, 3]); fx.surge(T1, 40, 26, 1); props.blast(T1, 62, 50); this.M.sound('land', m.b, 1.2); } if (m.n === 1 && m.t >= LAND.hand) { m.n = 2; for (const f of m.feet) if (f.c.endsWith('hand')) this.tread(f, 1.5); }
    if (m.t > this.act.Land.d - .15) { m.air = false; m.leg = null; m.cd = 1.2; this.set(m, m.met ? 'hunt' : 'roar'); }
  }

  // ---------------------------------------------------------------- chết
  die(m) { this.set(m, 'die'); m.hitT = m.brk = m.mad = 0; m.fell = false; m.t0 = m.air ? null : 0; m.at.Die = 0; if (this.M.duty === m) this.M.duty = null; this.level++; this.due = this.M.time + 170; this.M.sound('gam_rong', m.mouth, 1.3); }
  dying(m, dt) {
    const { fx, props, city } = this.M, g = city.base(m.o.x, m.o.z); m.k = 8;
    if (m.t0 === null) { m.want = { Hurt: 1 }; m.at.Hurt = .5; m.vy = Math.max(-120, m.vy - 62 * dt); m.v = damp(m.v, 0, .5, dt); m.o.y += m.vy * dt; m.o.x = clamp(m.o.x + Math.sin(m.yaw) * m.v * dt, -560, 560); m.o.z = clamp(m.o.z + Math.cos(m.yaw) * m.v * dt, -560, 560); m.pit = damp(m.pit, .35, 1, dt); m.rol = damp(m.rol, .3, 1, dt); if (m.o.y <= g) { m.o.y = g; m.t0 = m.t - 1.6; } return; }   // chết giữa trời: rơi xuống rồi mới gục
    const t = m.t - m.t0; m.air = false; m.want = { Die: 1 }; m.at.Die = Math.min(t, this.act.Die.d - .02); m.w = 0; m.pit = damp(m.pit, 0, 3, dt); m.rol = damp(m.rol, 0, 3, dt); m.cold = soft(3, 8, t); if (t < 8) m.o.y = damp(m.o.y, g, 6, dt); if (!m.fell && t > 2.5) { m.fell = true; fx.surge(T1.copy(m.o).setY(g + 1), 46, 34, 1.3); fx.ring(T1, 110, 1, [9, 6, 3.6]); fx.crater(m.o.x, m.o.z, 55); props.blast(T1, 70, 44); this.M.sound('collapse', m.o, 1.2); this.M.sound('land', m.o, 1.3); }
    if (t < 6 && Math.random() < dt * 14) { const q = m.vol[Math.random() * m.vol.length | 0]; fx.add(2, T1.set(q[0], q[1] + q[3], q[2]), V(R(-8, 8), R(10, 30), R(-8, 8)), R(1, 2.4), .7, .1, [46, 18, 4], { g: -7, a: 0 }); } if (t > 10) { m.o.y -= dt * (3 + (t - 10) * 2); if (Math.random() < dt * 12) fx.dust(T1.set(m.o.x + R(-50, 50), g + 1, m.o.z + R(-60, 80)), 10, 1, { up: 3, life: 3, a: .6 }); } if (t > 17) m.gone = true;
  }

  // ---------------------------------------------------------------- dựng dáng
  /** Chạy động tác rồi nắn cổ, đuôi, bốn chân; sau cùng ghi lại các khối thân để xét trúng đòn. Chạy đúng cả khi không vẽ. */
  pose(m, dt) {
    const A = this.act, W = m.want, o = this.outer; let sum = 0; for (const n in A) { const a = A[n]; a.w = damp(a.w, W[n] ?? 0, m.k, dt); if (a.w < .004) a.w = 0; sum += a.w; }
    for (const n in A) { const a = A[n]; if (!a.w) { if (a.a.enabled) { a.a.enabled = false; a.a.setEffectiveWeight(0); } continue; } if (m.at[n] !== undefined && W[n] && !LOOP.test(n)) a.t = clamp(m.at[n], 0, a.d - 1e-3); else { a.t += dt * m.rate; a.t = LOOP.test(n) ? a.t % a.d : Math.min(a.t, a.d - 1e-3); } a.a.enabled = true; a.a.paused = false; a.a.time = a.t; a.a.setEffectiveWeight(a.w / (sum || 1)); }
    for (const [b, q] of this.raw) b.quaternion.copy(q); this.mixer.update(0); for (const [b, q] of this.raw) q.copy(b.quaternion);
    o.rotation.set(m.pit, m.yaw, m.rol); T1.set(0, MID, 0).applyQuaternion(o.quaternion); o.position.set(m.o.x - T1.x + Math.sin(m.yaw) * m.sh, m.o.y + MID - T1.y - m.low, m.o.z - T1.z + Math.cos(m.yaw) * m.sh); o.updateMatrixWorld(true); this.inv = (this.inv ?? new THREE.Matrix4()).copy(o.matrixWorld).invert();
    this.neck(m); this.tail(m); let over = 0; m.feet.forEach((f, i) => { const hand = i % 2 === 0, want = m.state === 'die' ? 0 : !m.air ? 1 : m.state === 'lift' && m.leg === 'land' && m.t > (hand ? LAND.hand : LAND.foot) ? 1 : 0; f.on = damp(f.on, want, 12, dt); if (f.on > .01) over = Math.max(over, this.limb(m, f, this.limbs[i])); }); m.low = over > 0 ? Math.min(14, m.low + over * .4) : m.low * Math.exp(-1.2 * dt);   // chân duỗi hết cỡ thì hạ thân xuống, không kéo chân khỏi mặt đất
    const hd = this.nk.at(-1); m.mouth.copy(this.tip).applyMatrix4(hd.matrixWorld); m.face.copy(this.ahead).applyQuaternion(wq(hd, Q1)); (m.head ??= V()).copy(wp(hd, T1)); this.tails ??= this.balls.map((b, i) => b.tag === 'tail' ? i : -1).filter(i => i >= 0); this.balls.forEach((b, i) => { const g = m.vol[i]; T1.copy(b.p).applyMatrix4(b.o.matrixWorld); g[0] = T1.x; g[1] = T1.y; g[2] = T1.z; }); this.focus(m, this.M.P, dt); this.fx.value.set(m.flash, m.heat, m.cold, 0);
  }
  /** Cổ và đầu: mặt hướng theo (hy, hp_), chia đều cho các đốt. Lúc cắn thì kéo miệng tới đúng chỗ m.bt. */
  neck(m) {
    const { nk, W, Q, P0, P1 } = this, n = nk.length, par = wq(nk[0].parent, Q4).clone(); for (let i = 0; i < n; i++) { wq(nk[i], W[i]); wp(nk[i], P0[i]); } const tip = T3.copy(this.tip).applyMatrix4(nk[n - 1].matrixWorld), f = T2.copy(this.ahead).applyQuaternion(W[n - 1]), fy = Math.hypot(f.x, f.z) > .2 ? Math.atan2(f.x, f.z) : m.yaw, fp = Math.asin(clamp(f.y, -1, 1)), dy = clamp(wrap(m.yaw + m.hy - fy), -1.5, 1.5) * m.lk, dp = clamp(m.hp_ - fp, -1.1, 1.1) * m.lk, left = T1.set(Math.cos(fy), 0, -Math.sin(fy));
    for (let i = 0; i < n; i++) { const s = i === n - 1 ? 1 : (i + 1) * .8 / (n - 1); Q[i].setFromAxisAngle(UP, dy * s).multiply(Q1.setFromAxisAngle(left, -dp * s)); } P1[0].copy(P0[0]); for (let i = 1; i < n; i++) P1[i].copy(P0[i]).sub(P0[i - 1]).applyQuaternion(Q[i - 1]).add(P1[i - 1]); const e = C1.copy(tip).sub(P0[n - 1]).applyQuaternion(Q[n - 1]).add(P1[n - 1]);
    if (m.bk > .001) { const goal = B1.copy(e).lerp(m.bt, m.bk); for (let k = 0; k < 7; k++) for (let j = n - 2; j >= 0; j--) { N1.copy(e).sub(P1[j]).normalize(); N2.copy(goal).sub(P1[j]).normalize(); const a = N1.angleTo(N2); if (a < .002) continue; Q1.setFromAxisAngle(B2.crossVectors(N1, N2).normalize(), Math.min(a, .11)); for (let i = j; i < n; i++) { Q[i].premultiply(Q1); if (i > j) P1[i].sub(P1[j]).applyQuaternion(Q1).add(P1[j]); } e.sub(P1[j]).applyQuaternion(Q1).add(P1[j]); } }
    for (let i = 0; i < n; i++) { Q2.copy(Q[i]).multiply(W[i]); nk[i].quaternion.copy(Q3.copy(i ? Q1.copy(Q[i - 1]).multiply(W[i - 1]) : par).invert().multiply(Q2)); } nk[0].updateMatrixWorld(true);
  }
  /** Đuôi: kéo theo khi thân xoay, nằm theo mặt đất chứ không đâm xuống. */
  tail(m) {
    if (m.state === 'quake' || m.state === 'rise') return; const { tl, W, Q, P0 } = this, n = tl.length, C = this.M.city, par = wq(tl[0].parent, Q4).clone(), p = C1; for (let i = 0; i < n; i++) { wq(tl[i], W[i]); wp(tl[i], P0[i]); } p.copy(P0[0]);
    for (let i = 0; i < n - 1; i++) {
      const d = N1.copy(P0[i + 1]).sub(P0[i]), L = d.length() || 1e-3, r = lerp(1.15, .16, i / n) * SIZE; d.applyAxisAngle(UP, m.ty[i]); const h = Math.hypot(d.x, d.z) || 1e-3, x = p.x + d.x, z = p.z + d.z, g = C.top(x, z); let y = p.y + d.y; if (!m.air) { const k = Math.min(1, i / 6), own = T1.copy(P0[i + 1]).applyMatrix4(this.inv).y * SIZE; y = m.o.y + own + (g - m.o.y) * k; } y = Math.max(y, g + r * .75); const e = clamp(y - p.y, -.8 * L, .8 * L), w = Math.sqrt(L * L - e * e) / h; N2.set(d.x * w, e, d.z * w); Q[i].setFromUnitVectors(d.normalize(), B1.copy(N2).normalize()).multiply(Q1.setFromAxisAngle(UP, m.ty[i])); p.add(N2);
    }
    Q[n - 1].copy(Q[n - 2]); for (let i = 0; i < n; i++) { Q2.copy(Q[i]).multiply(W[i]); tl[i].quaternion.copy(Q3.copy(i ? Q1.copy(Q[i - 1]).multiply(W[i - 1]) : par).invert().multiply(Q2)); } tl[0].updateMatrixWorld(true);
  }
  /** Một chi: bẻ hai khớp cho bàn chân đứng đúng chỗ đã đặt. Động tác nhấc chân lên thì thả ra. Trả về phần với không tới (mét). */
  limb(m, f, L) {
    const a = wp(L.A, V()), b = wp(L.B, V()), c = wp(L.C, V()), C = this.M.city, h = T1.copy(c).applyMatrix4(this.inv).y * SIZE, rest = f.c.endsWith('hand') ? 5 : 9, k = f.on * (1 - soft(4, 14, h - rest)); if (k < .01) return 0; const t = V(f.x, C.base(f.x, f.z) + h + f.y, f.z); t.lerpVectors(c, t, k);
    const la = a.distanceTo(b), lb = b.distanceTo(c), u = T1.copy(c).sub(a).normalize(), v = T2.copy(t).sub(a), far = v.length(), d = clamp(far, Math.abs(la - lb) * 1.05 + .1, (la + lb) * .997); v.normalize(); const nn = N1.crossVectors(B1.copy(b).sub(a), u); if (nn.lengthSq() < 1e-4) nn.set(Math.cos(m.yaw), 0, -Math.sin(m.yaw)); nn.normalize(); const n2 = N2.copy(nn).applyQuaternion(Q1.setFromUnitVectors(u, v)), cs = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), b2 = B2.crossVectors(v, n2).normalize().multiplyScalar(la * Math.sqrt(1 - cs * cs)).addScaledVector(v, la * cs).add(a), c2 = T3.copy(a).addScaledVector(v, d);
    const wa = wq(L.A, QQ()), wb = wq(L.B, QQ()), wc = wq(L.C, QQ()), qa = frame(QQ(), C1.copy(b2).sub(a), n2).multiply(frame(Q2, C1.copy(b).sub(a), nn).invert()).multiply(wa), qb = frame(QQ(), C1.copy(c2).sub(b2), n2).multiply(frame(Q2, C1.copy(c).sub(b), nn).invert()).multiply(wb);
    const flat = Q1.setFromUnitVectors(UP, C.slope(f.x, f.z, 7, C1)).multiply(Q2.setFromAxisAngle(UP, f.yaw)).multiply(Q3.copy(this.outer.quaternion).invert()), qc = flat.multiply(wc); wc.slerp(qc, k);
    L.A.quaternion.copy(wq(L.A.parent, Q2).invert().multiply(qa)); L.B.quaternion.copy(Q2.copy(qa).invert().multiply(qb)); L.C.quaternion.copy(Q2.copy(qb).invert().multiply(wc)); L.A.updateMatrixWorld(true); return Math.max(0, far - (la + lb) * .997) * f.on;
  }
  /** Chỗ người chơi nhắm vào: bộ phận gần robot nhất, không tính màng cánh. Lúc nó gục thì ưu tiên cái đầu. */
  focus(m, P, dt) {
    if (!P) return; const x = P.pos.x, y = P.pos.y + 9, z = P.pos.z, far = g => g[4] === 'wing' ? 1e9 : Math.hypot(g[0] - x, (g[1] - y) * 1.15, g[2] - z) - g[3] - (m.brk > 0 && g[4] === 'head' ? 30 : 0) + (g[4] === 'tail' ? 8 : 0); let b = m.fi, bd = far(m.vol[b] ?? m.vol[0]) - 5; m.vol.forEach((g, i) => { const d = far(g); if (d < bd) { bd = d; b = i; } }); m.fi = b;
    const g = m.vol[b], dx = x - g[0], dz = z - g[2], d = Math.hypot(dx, dz) || 1, k = Math.max(0, g[3] - m.K.r); T1.set(g[0] + dx / d * k, clamp(y, g[1] - g[3] * .6, g[1] + g[3] * .6), g[2] + dz / d * k); m.p.lerp(T1, 1 - Math.exp(-(m.p.distanceTo(T1) > 60 ? 60 : 16) * dt)); m.y = m.o.y;
  }
  draw(cam, FR) { const o = this.outer; if (!o) return; const m = this.m; if (!m) { o.visible = !this.ready; if (o.visible) o.position.set(0, -900, 0); return; } const d = cam.position.distanceTo(T1.copy(m.o).setY(m.o.y + 40)); o.visible = m.state !== 'quake' && (d < 260 || FR.intersectsSphere(SPH.set(T1, 270))); const low = d > 250; this.mesh.visible = !low; this.lod.visible = low; }
}
