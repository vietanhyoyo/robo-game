// Quái vật bò dưới đất: rết khổng lồ (cắn, phóng mình), nhện (vồ), bọ cạp (kẹp, bắn độc). Thân và chân ghép từ các bộ phận dựng bằng Blender, mỗi bộ phận vẽ chung một lượt cho cả đàn.
import * as THREE from 'three';
import { worldLit, nearShade, HALF } from './material.js';
import { Boss, BOSS } from './boss.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t);
const W = 8, N = Math.ceil(HALF * 2 / W), FARD = 65535, GAP = .8, SEG = 2.55, NIL = new Float32Array(16); NIL[15] = 1;
// daze: độ choáng phải dồn để quái đứng khựng hẳn; brk: khựng mấy giây; links: mỗi lần khựng mở được mấy cú liên kích
// see: robot lại gần chừng này mét thì nó mới để ý (boss không có: luật riêng ở `near` trong boss.js)
// hp: máu; r: bán kính trúng đòn; v: tốc độ bò; h: độ cao thân; dmg: sát thương; ich: màu dịch; pt: điểm
export const KINDS = {
  nhen: { name: 'Nhện', hp: 160, daze: 60, brk: 4, links: 1, r: 5, v: 31, see: 32, turn: 5, h: 4.1, dmg: 7, pt: 1200, s: [.95, 1.2], ich: [.18, .55, .10], glow: [4, 14, 2], leg: new THREE.Color(.075, .045, .125) },
  ret: { name: 'Rết', hp: 700, daze: 100, brk: 5, links: 1, r: 4.4, v: 28, see: 30, turn: 2.6, h: 1.9, dmg: 10, pt: 2600, s: [1.1, 1.35], ich: [.55, .30, .08], glow: [16, 7, 1.2], leg: new THREE.Color(.52, .14, .025) },
  cap: { name: 'Bọ cạp', hp: 1500, daze: 200, brk: 6, links: 2, r: 7.5, v: 21, see: 38, turn: 2.2, h: 2.7, dmg: 13, pt: 5200, s: [1.3, 1.55], ich: [.08, .42, .50], glow: [1.5, 11, 14], leg: new THREE.Color(.045, .145, .15) },
  trum: BOSS,   // boss, xem boss.js
};
// Chớp báo trước khi đòn chạm bao nhiêu giây. Người thường mất chừng 0,4 giây để thấy, nhận ra màu và bấm, nên phải dư hẳn ra.
// SOON: từ lúc này bấm né hay đổi robot là ăn, rộng hơn chớp một chút cho người đoán trước. Luật với người chơi: thấy chớp là bấm.
export const CUE = .75, SOON = CUE + .1;
// Bị đánh trúng thì giận bao nhiêu giây, hết giận lại đi lang thang. AMBLE: lúc lang thang đi chậm bằng mấy phần tốc độ đuổi.
const ANGER = 8, BOSSANGER = 14, AMBLE = .34;
const PARTS = { ret_head: 24, ret_seg: 180, ret_tail: 24, nhen_body: 40, cap_body: 16, cap_claw: 32, cap_tail: 90, cap_sting: 16, leg_up: 760, leg_lo: 760 }, LUP = 5, LLO = 5.6;

/** Vỏ sừng: vân nổi, trầy xước, vệt phát sáng đập theo nhịp. aFx = (chớp khi trúng đòn, độ sáng, cháy sém, -) */
function shell(m) {
  m = m.clone(); m.name = 'quai'; m.metalness = 0; m.roughness = 1; m.envMapIntensity = 1.1; m.side = THREE.FrontSide;
  return worldLit(m, s => {
    s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp; attribute vec4 aFx; varying vec4 vFx; varying vec2 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp = position; vFx = aFx; vGl = vec2(uv.x, 1. - uv.y);');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp; varying vec4 vFx; varying vec2 vGl;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float qk = 1. - smoothstep(50., 130., length(vViewPosition)); vec2 qu = vec2(vLp.x + vLp.y * .7, vLp.z - vLp.y * .45); float qa = fbm2(qu * 1.7 + 9.), qb = n2(qu * vec2(9., 5.)), qc = n2(qu * 23.); vec3 qg = diffuseColor.rgb; float gl = smoothstep(.34, .52, vGl.x + (qa - .5) * .55);
        diffuseColor.rgb *= mix(.5, 1.45, qa); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + .012, smoothstep(.66, .82, qb) * .45 * qk); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), vFx.z * .85); diffuseColor.rgb *= 1. - gl * .8;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vGl.y + (qa - .5) * .4 + (qb - .5) * .16 + vFx.z * .5, .13, .95);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float h = (qa * .30 + qb * .07 + qc * .018) * qk; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g * .55); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (qg / max(max(qg.r, max(qg.g, qg.b)), .05)) * gl * vFx.y * (.55 + .9 * qa) + vec3(5., 2.6, 1.3) * vFx.x * (.4 + .6 * qa);');
  });
}

class Pool {
  constructor(scene, name, geos, mat, cap, big = false) { // big: thân to như toà nhà, bóng phải vào cả tầng xa
    this.cap = cap; this.lods = geos.map((geo, i) => { const g = geo.clone(), im = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16), ic = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); for (const a of [im, ic, fx]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aFx', fx);
      const m = new THREE.InstancedMesh(g, mat, 1); m.instanceMatrix = im; m.instanceColor = ic; m.frustumCulled = false; m.castShadow = !(i && name.startsWith('leg')); m.receiveShadow = true; if (!big) nearShade(m); m.name = name; m.visible = false; scene.add(m); return { m, im, ic, fx, n: 0 }; });
  }
  /** Chừa một chỗ, trả về [mảng ma trận, vị trí ghi]; hết chỗ thì null. */
  slot(lod, c, f0, f1, f2) { const l = this.lods[lod]; if (l.n >= this.cap) return -1; const i = l.n++; l.ic.array[i * 3] = c.r; l.ic.array[i * 3 + 1] = c.g; l.ic.array[i * 3 + 2] = c.b; l.fx.array[i * 4] = f0; l.fx.array[i * 4 + 1] = f1; l.fx.array[i * 4 + 2] = f2; return i * 16; }
  flush() { for (const l of this.lods) { l.m.count = l.n; l.m.visible = l.n > 0; if (l.n) for (const [a, k] of [[l.im, 16], [l.ic, 3], [l.fx, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * k); a.needsUpdate = true; } l.n = 0; } }
}
const WHITE = new THREE.Color(1, 1, 1), FR = new THREE.Frustum(), M4 = new THREE.Matrix4(), SPH = new THREE.Sphere(), Q1 = new THREE.Quaternion(), S1 = V(), P1 = V(), K1 = V();

export class Mobs {
  constructor({ scene, city, fx, dest, props, sound }) { Object.assign(this, { scene, city, fx, dest, props, sound }); this.list = []; this.gibs = []; this.shots = []; this.max = 6; this.time = 0; this.next = 5; this.duty = null; this.dutyT = 0; this.rest = 2; this.killed = 0; this.dist = new Uint16Array(N * N).fill(FARD); this.queue = new Int32Array(N * N); this.reach = 0; this.wall = new Int8Array(N * N).fill(-1); this.ft = 0; this.wt = 0; this.seen = dest.broken; this.pools = null; this.warm = true; this.boss = new Boss(this); }
  adopt(g) { const geo = {}; let mat; g.scene.traverse(o => { if (o.isMesh) { geo[o.name] = o.geometry; mat ??= shell(o.material); } }); this.pools = {}; for (const n in PARTS) this.pools[n] = new Pool(this.scene, n, [geo[n], geo[n + '_lod']], mat, PARTS[n]); return this; }
  /** Mô hình boss tải sau cùng. Dịch shader xong thì main.js mới đặt boss.ready. */
  adoptBoss(g) { this.boss.adopt(g); }

  // ---------------------------------------------------------------- tìm đường: loang từ chỗ robot ra các con phố
  ci(v) { return clamp(Math.floor((v + HALF) / W), 0, N - 1); }
  cc(i) { return (i + .5) * W - HALF; }
  solid(i, k) { const q = i + k * N; let w = this.wall[q]; if (w >= 0) return w; const x = this.cc(i), z = this.cc(k), c = this.city; w = c.cellAt(x, 3, z) || c.cellAt(x - 2.8, 3, z) || c.cellAt(x + 2.8, 3, z) || c.cellAt(x, 3, z - 2.8) || c.cellAt(x, 3, z + 2.8) ? 1 : 0; return this.wall[q] = w; }
  flow(p, dt) {
    if ((this.wt -= dt) < 0 || Math.abs(this.dest.broken - this.seen) > 40) { this.wt = 5; this.seen = this.dest.broken; this.wall.fill(-1); } if ((this.ft -= dt) > 0) return; this.ft = .3;
    const D = this.dist, Q = this.queue; D.fill(FARD); let a = 0, b = 0; const i0 = this.ci(p.x), k0 = this.ci(p.z);
    for (let r = 0; r < 9 && !b; r++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) for (let k = Math.max(0, k0 - r); k <= Math.min(N - 1, k0 + r); k++) if (Math.max(Math.abs(i - i0), Math.abs(k - k0)) === r && !this.solid(i, k)) { D[i + k * N] = r; Q[b++] = i + k * N; }
    while (a < b) { const q = Q[a++], i = q % N, k = (q - i) / N, d = D[q] + 1; if (d > 34) break; const L = i > 0 && !this.solid(i - 1, k), Rr = i < N - 1 && !this.solid(i + 1, k), U = k > 0 && !this.solid(i, k - 1), B = k < N - 1 && !this.solid(i, k + 1); const go = q2 => { if (D[q2] === FARD) { D[q2] = d; Q[b++] = q2; } }; if (L) go(q - 1); if (Rr) go(q + 1); if (U) go(q - N); if (B) go(q + N); if (L && U && !this.solid(i - 1, k - 1)) go(q - N - 1); if (Rr && U && !this.solid(i + 1, k - 1)) go(q - N + 1); if (L && B && !this.solid(i - 1, k + 1)) go(q + N - 1); if (Rr && B && !this.solid(i + 1, k + 1)) go(q + N + 1); }
    this.reach = b;
  }
  clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 5); for (let i = 1; i < n; i++) if (this.solid(this.ci(x0 + (x1 - x0) * i / n), this.ci(z0 + (z1 - z0) * i / n))) return false; return true; }
  /** Điểm nên bò tới tiếp theo để đến chỗ (x, z). */
  way(m, x, z) { if (Math.hypot(x - m.p.x, z - m.p.z) < 80 && this.clear(m.p.x, m.p.z, x, z)) return [x, z]; let i = this.ci(m.p.x), k = this.ci(m.p.z), D = this.dist; for (let s = 0; s < 2; s++) { let bi = i, bk = k, bd = D[i + k * N]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = i + a, w = k + b; if (u < 0 || w < 0 || u >= N || w >= N) continue; if (a && b && (this.solid(u, k) || this.solid(i, w))) continue; const d = D[u + w * N]; if (d < bd) { bd = d; bi = u; bk = w; } } i = bi; k = bk; } return D[i + k * N] === FARD ? [x, z] : [this.cc(i), this.cc(k)]; }

  // ---------------------------------------------------------------- gọi quái
  spawn(kind, x, z) {
    if (KINDS[kind].boss) return this.boss.make(x, z);
    const K = KINDS[kind], s = R(...K.s), hp = K.hp * s / K.s[0] * (1 + this.time / 500), m = { kind, K, s, hp, hp0: hp, dz: 0, brk: 0, links: 0, kb: null, cue: false, mad: 0, bore: 0, hurt: -99, go: null, goT: 0, wait: 0, p: V(x, -9, z), yaw: 0, v: 0, d: 0, y: 0, state: 'quake', t: 0, cd: R(.4, 1.4), cd2: R(2, 5), flash: 0, lift: 0, crouch: 0, seed: Math.random() * 9, side: Math.random() < .5 ? -1 : 1, stuck: 0, seg: [], ph: Math.random(), look: 0 }; if (kind === 'ret') { m.n = 11 + Math.floor(R(0, 4)); m.path = []; }
    this.list.push(m); this.sound('rumble', m.p, .9); this.fx.crater(x, z, 9 * s, .8); return m;
  }
  director(dt, P) {
    const B = this.boss; if (B.ready && !B.m && this.killed >= B.at && !(P.down > 0)) { this.spawn('trum', ...B.place(P)); this.next = 12; } const big = B.m?.hp > 0, war = big && B.m.mad > 0;
    this.time += dt; const alive = this.list.filter(m => m.hp > 0), want = war ? 3 : Math.min(this.max, 2 + Math.floor(this.time / 35)) + (big ? 1 : 0); /* đang đánh nhau với boss thì chỉ thêm đôi con nhện */ if ((this.next -= dt) > 0 || alive.length >= want || !this.reach) return; this.next = R(3.5, 6);
    const n = k => alive.filter(m => m.kind === k).length, r = Math.random(), kind = war ? 'nhen' : this.time > 45 && r < .2 && n('cap') < 1 + Math.floor(this.max / 7) ? 'cap' : this.time > 14 && r < .55 && n('ret') < Math.ceil(this.max / 3) ? 'ret' : 'nhen'; const s = this.place(P); if (!s) return; if (!this.met) { this.met = true; this.say?.('Quái vật trồi lên từ lòng đất!', 2.6); } this.spawn(kind, ...s); if (kind === 'nhen' && this.time > 60 && !war) for (let i = 0; i < 1 && alive.length + 1 + i < want; i++) { const q = this.place(P); if (q) this.spawn('nhen', ...q); }
  }
  /** Chỗ trống trên phố, cách robot chừng 70 tới 170 m: đủ xa để nó không để ý, đủ gần để người chơi thấy. */
  place(P) { let best = null, bs = -1e9; for (let t = 0; t < 24; t++) { const q = this.queue[Math.floor(Math.random() * this.reach)], d = this.dist[q]; if (d < 9 || d > 21) continue; const i = q % N, x = this.cc(i), z = this.cc((q - i) / N), l = P.look(P1), dx = x - P.pos.x, dz = z - P.pos.z, f = (dx * l.x + dz * l.z) / (Math.hypot(dx, dz) + 1); let sc = f * 1.5 + Math.random() * 1.4; for (const m of this.list) if (Math.hypot(m.p.x - x, m.p.z - z) < 22) sc -= 4; if (sc > bs) { bs = sc; best = [x, z]; } } return best; }

  // ---------------------------------------------------------------- mỗi khung
  update(dt, P, on) {
    if (!this.pools) return; this.P = P; if (on) { this.flow(P.pos, dt); this.director(dt, P); }
    this.turn(dt, P);
    for (let i = this.list.length - 1; i >= 0; i--) { const m = this.list[i]; m.t += dt; m.cd -= dt; m.cd2 -= dt; m.flash = Math.max(0, m.flash - dt * 7); if (m.gone) { this.list.splice(i, 1); continue; } if (m.hp > 0) { this.mood(m, dt, P); this.gauge(m, dt, P); } (m.K.boss ? this.boss : this).think(m, dt, P); } this.boss.idle();
    for (const m of this.list) for (const o of this.list) if (o !== m && m.hp > 0 && m.state === 'hunt' && !m.K.boss) { const dx = m.p.x - o.p.x, dz = m.p.z - o.p.z, d = Math.hypot(dx, dz), r = (m.K.r + o.K.r) * 1.1; if (d < r && d > .01) { m.p.x += dx / d * (r - d) * dt * 3; m.p.z += dz / d * (r - d) * dt * 3; } }
    this.fly(dt, P); this.scatter(dt);
  }
  // ---------------------------------------------------------------- tính khí: bình thường quái đi lang thang, mặc kệ robot
  /** Robot lại gần trong `see` mét thì quái nhỏ mới để ý, và chưa bị đánh thì nó chỉ ra một đòn rồi chán (bore) bỏ đi. Robot đi xa hoặc đang gục thì nó nguội nhanh. */
  mood(m, dt, P) { if (m.K.boss) this.boss.near(m, dt, P); m.bore = Math.max(0, m.bore - dt); const d = Math.hypot(P.pos.x - m.p.x, P.pos.z - m.p.z); if (m.K.see && !m.bore && d < m.K.see && P.pos.y - m.y < 26 && m.state === 'hunt' && !(P.down > 0)) this.rile(m, 3); else if (m.mad > 0) m.mad -= dt * (P.down > 0 || d > (m.K.boss ? 170 : 100) ? 4 : 1); }
  /** Chọc giận: ít nhất t giây tới nó sẽ đuổi và đánh robot. */
  rile(m, t) { if (!(m.mad > 0)) { m.go = null; m.wait = 0; m.cd = Math.max(m.cd, m.K.boss ? 1.4 : .7); if (m.K.boss) this.sound('gam', m.mouth, .9); } m.mad = Math.max(m.mad, t); }
  /** Lang thang dọc phố: đi một quãng, đứng lại một lúc, rồi đi tiếp, thường là tiếp tục hướng cũ. */
  stroll(m, dt) {
    if ((m.wait -= dt) > 0) { m.v = damp(m.v, 0, 5, dt); m.y = damp(m.y, this.floor(m), 9, dt); return; }
    if (!m.go || (m.goT -= dt) < 0 || Math.hypot(m.go[0] - m.p.x, m.go[1] - m.p.z) < 6 || m.stuck > .6 && m.goT < 11) { if (m.go && m.stuck < .6 && Math.random() < .5) m.wait = R(.8, 2.6); m.go = this.trail(m); m.goT = 12; return; }
    this.crawl(m, m.go[0], m.go[1], dt, m.K.v * AMBLE, .6);
  }
  /** Chọn chỗ đi tiếp: đường thông, hơi thẳng hướng cũ, không đâm vào chỗ robot. */
  trail(m) { const P = this.P.pos; let b = null, bs = -1e9; for (let i = 0; i < 14; i++) { const t = R(-1, 1) * (i < 8 ? 1.3 : 3.14), a = m.yaw + t, L = R(20, 64), x = m.p.x + Math.sin(a) * L, z = m.p.z + Math.cos(a) * L; if (Math.abs(x) > HALF - 20 || Math.abs(z) > HALF - 20 || this.solid(this.ci(x), this.ci(z)) || !this.clear(m.p.x, m.p.z, x, z)) continue; const u = clamp((P.x - m.p.x) * Math.sin(a) + (P.z - m.p.z) * Math.cos(a), 0, L), s = L * .5 - Math.abs(t) * 11 - (u > 0 && Math.hypot(m.p.x + Math.sin(a) * u - P.x, m.p.z + Math.cos(a) * u - P.z) < 48 ? 60 : 0); if (s > bs) { bs = s; b = [x, z]; } } return b ?? [m.p.x - Math.sin(m.yaw) * 14, m.p.z - Math.cos(m.yaw) * 14]; }

  // ---------------------------------------------------------------- lượt đánh: mỗi lúc chỉ một con được vào đánh, xong thì cả đàn nghỉ một nhịp cho người chơi phản công
  breathe(t) { this.rest = Math.max(this.rest, t); }
  can(m, alt) { return m.K.boss ? alt < 110 : m.kind === 'nhen' ? alt < 46 : m.kind === 'ret' ? alt < 72 : alt < 150; }
  turn(dt, P) {
    this.rest -= dt; const d = this.duty; if (d) { if (d.hp <= 0 || d.gone || d.state !== 'hunt' || !(d.mad > 0)) this.duty = null; else if ((this.dutyT -= dt) < 0) { d.cd = d.cd2 = R(1, 2); this.duty = null; this.breathe(.4); } }
    if (this.duty || this.rest > 0 || P.down > 0 || this.list.some(m => m.hp > 0 && /wind|leap|bite|pinch|spit|tail|stomp|beam|reel|roar|charge|dive|rush|blast|claw/.test(m.state))) return;
    const l = P.look(V()), h = Math.hypot(l.x, l.z) || 1; let b = null, bs = 1e9; for (const m of this.list) { if (m.hp <= 0 || !(m.mad > 0) || m.state !== 'hunt' || Math.min(m.cd, m.kind === 'nhen' || m.K.boss ? 99 : m.cd2) > 0) continue; const x = m.p.x - P.pos.x, z = m.p.z - P.pos.z, d = Math.hypot(x, z); if (d > (m.K.boss ? 360 : 130) || !this.can(m, P.pos.y - m.y)) continue; const sc = d - (m.K.boss ? 90 : 0) + ((x * l.x + z * l.z) / (h * (d || 1)) < .35 ? 70 : 0) + Math.random() * 25; if (sc < bs) { bs = sc; b = m; } } // ưu tiên con đang ở trước mặt người chơi
    if (b) { this.duty = b; this.dutyT = 5; }
  }
  /** Đứng khựng, hở sườn: sau khi ra đòn, hoặc khi bị đánh trúng. */
  stun(m, t) { if (m.brk > 0 || m.K.boss) return; m.rt = t; this.set(m, 'daze'); }
  /** Thanh choáng đầy thì khựng hẳn: đứng im, ăn đòn nặng gấp rưỡi, đòn nặng mở liên kích. Đang bay hay chui đất thì đợi chạm đất. Tiện thể báo chớp trước khi đòn chạm. */
  gauge(m, dt, P) {
    m.warnT = Math.max(0, (m.warnT ?? 0) - dt);
    if (m.brk > 0) { m.brk -= dt; m.dz = Math.max(0, m.K.daze * m.brk / m.K.brk); if (m.brk <= 0) { m.brk = m.dz = m.links = 0; m.cd = R(1, 1.8); m.cd2 = Math.max(m.cd2, 2); this.set(m, 'hunt'); } return; }
    if (m.dz >= m.K.daze && !/leap|rise|sink|quake|roar|charge|dive|lift/.test(m.state)) { m.brk = m.K.brk; m.links = m.K.links; m.rt = 99; this.set(m, 'daze'); this.breathe(1.2); const k = m.K.boss ? 4 : m.s; this.fx.ring(m.p, 22 * k, .5, [5, 9, 16]); this.fx.add(4, m.p, V(), .4, 4, 15 * k, [2.5, 4.5, 8]); this.sound('break', m.p, 1); this.onBreak?.(m); return; }
    const t = m.cue ? 9 : this.eta(m, P); if (t < CUE) { m.cue = true; m.warnT = SOON; if (m.state === 'wind') m.wt += Math.max(0, CUE - .05 - t);   // robot vừa sà vào tầm lúc quái sắp đánh: quái ghìm lại cho đủ thời gian báo
       const red = this.fierce(m), at = this.from(m); this.fx.add(4, P1.set(at.x, at.y + 3 * m.s, at.z), V(), .32, 3, m.K.boss ? 48 : 20 * m.s, red ? [34, 3, 1.5] : [34, 24, 5]); this.sound(red ? 'canh' : 'ting', m.p, 1); this.onCue?.(m, red); }
  }
  /** Chỗ hiện chớp báo. */
  from(m) { return m.K.boss ? this.boss.from(m) : m.p; }
  /** Còn mấy giây nữa đòn của con này chạm robot. 9 = không có gì sắp chạm. */
  eta(m, P) {
    if (m.K.boss) return m.et;
    const wind = m.state === 'wind', a = wind ? m.act : m.state, w = wind ? Math.max(0, m.wt - m.t) : 0, dx = P.pos.x - m.p.x, dz = P.pos.z - m.p.z, d = Math.hypot(dx, dz), alt = Math.max(0, P.pos.y - m.y);
    if (m.kind === 'cap') { if (wind && a === 'spit') return w + clamp(d / 95, .25, 1.7); let t = 9; for (const s of this.shots) if (s.m === m) t = Math.min(t, this.incoming(s, P)); if (t < 9) return t; }
    if (!wind && m.done) return 9; if (a === 'bite') return d > 26 || alt > 13 ? 9 : w + Math.max(0, .11 - (wind ? 0 : m.t)); if (a === 'pinch') return d > 21 * m.s || alt > 14 ? 9 : w + Math.max(0, .13 - (wind ? 0 : m.t)); if (a !== 'leap') return 9;
    if (wind) return w + (.34 + d / 125 + alt / 150) * clamp(1 - 8.5 / (d + 1), .2, 1) / (m.kind === 'ret' ? 1.35 : 1.15); const bx = m.b.x - m.a.x, bz = m.b.z - m.a.z, L = Math.hypot(bx, bz) || 1, go = (dx * bx + dz * bz) / L, off = Math.abs(dx * bz - dz * bx) / L; return go < -4 || off > 13 ? 9 : Math.max(0, go - 8) / (L / m.T);
  }
  /** Đòn sắp chạm robot sớm nhất: { m, t, red }. red: đòn chớp đỏ, không gạt được. */
  threat(P) {
    let b = null; for (const m of this.list) { if (m.hp <= 0) continue; let t = this.eta(m, P); if (m.warnT > 0 && !m.done && m.state !== 'daze' && (m.state !== 'hunt' || this.shots.some(s => s.m === m))) t = Math.min(t, Math.max(.2, m.warnT)); /* đã chớp thì bấm là ăn, dù đòn sắp trượt */ if (t < 1.2 && (!b || t < b.t)) b = { m, t, red: this.fierce(m) }; }
    for (const s of this.shots) { const t = this.incoming(s, P); if (t < 1.2 && (!b || t < b.t)) b = { m: s.m, t, red: true }; } return b;
  }
  /** Viên độc này còn mấy giây thì tới robot. 9 = bay trượt. */
  incoming(s, P) { P1.set(P.pos.x, P.pos.y + 8, P.pos.z).sub(s.p); const d = P1.length(), v = P1.dot(s.v) / (d || 1); return v < 10 || d * Math.sqrt(Math.max(0, 1 - (v / s.v.length()) ** 2)) > 12 ? 9 : Math.max(0, d - 6) / v; }
  /** Đòn chớp đỏ: phun độc, hoặc rết phóng cả thân. Không gạt được. */
  fierce(m) { return m.act === 'spit' || m.act === 'leap' && m.kind === 'ret' || m.K.boss && m.act !== 'tail' && m.act !== 'bite'; }
  /** Bị gạt đòn: bật ngược ra sau, dồn thêm choáng. */
  repel(m, d, daze) {
    if (m.K.boss) { this.boss.repel(m, daze); this.breathe(2); this.onHit?.(m); return; }
    m.done = true; m.flash = 1; m.dz = m.brk > 0 ? m.dz : Math.min(m.K.daze, m.dz + daze); m.cd = Math.max(m.cd, 2.4); m.cd2 = Math.max(m.cd2, 3); this.breathe(2); this.onHit?.(m);
    if (m.state === 'leap') { m.a.copy(m.p); m.b.copy(m.p).addScaledVector(d, 24); m.b.y = this.city.floor(m.b.x, 4, m.b.z) + m.K.h * m.s; m.t = 0; m.T = .5; m.hgt = 7; } else { m.kb = d.clone().multiplyScalar(m.kind === 'cap' ? 26 : 52); this.stun(m, 1.7); }
  }
  set(m, s) { m.state = s; m.t = 0; if (s === 'wind') m.cue = m.spent = false; }
  floor(m) { return this.city.floor(m.p.x, m.y + 5, m.p.z); }
  crawl(m, x, z, dt, v, turn = 1) {
    const dx = x - m.p.x, dz = z - m.p.z, dy = wrap(Math.atan2(dx, dz) - m.yaw), tr = m.K.turn * turn * dt; m.yaw = wrap(m.yaw + clamp(dy, -tr, tr)); m.v = damp(m.v, v * clamp(Math.cos(dy) * 1.2, .22, 1), 6, dt); const st = m.v * dt, r = m.K.r * .75, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), nx = m.p.x + sx * st, nz = m.p.z + sz * st, hit = (a, b) => this.city.cellAt(a + sx * r, m.y + 2.5, b + sz * r) || this.city.cellAt(a, m.y + 2.5, b); let ok = true;
    if (!hit(nx, nz)) { m.p.x = nx; m.p.z = nz; } else if (!hit(nx, m.p.z)) m.p.x = nx; else if (!hit(m.p.x, nz)) m.p.z = nz; else ok = false; m.d += st; m.stuck = ok ? Math.max(0, m.stuck - dt * .5) : m.stuck + dt; m.p.x = clamp(m.p.x, -HALF + 6, HALF - 6); m.p.z = clamp(m.p.z, -HALF + 6, HALF - 6); m.y = damp(m.y, this.floor(m), 9, dt);
  }
  think(m, dt, P) {
    const K = m.K, dx = P.pos.x - m.p.x, dz = P.pos.z - m.p.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y, live = P.hp > 0 && !P.down;
    switch (m.state) {
      case 'quake': // đất rung, nứt trước khi chui lên
        m.p.y = -9; if (Math.random() < dt * 22) this.fx.dust(P1.set(m.p.x + R(-4, 4), .6, m.p.z + R(-4, 4)), 3.2, 1, { up: 3, life: 1.6, a: .7 }); if (m.t > .85) { m.yaw = m.mad > 0 ? Math.atan2(dx, dz) : R(-3.14, 3.14); m.y = this.city.floor(m.p.x, 4, m.p.z); this.burst(m); this.set(m, 'rise'); m.x0 = m.p.x; m.z0 = m.p.z; } break;
      case 'rise': if (m.kind === 'ret') { // đầu vọt lên thành vòng cung rồi cắm xuống bò đi, thân kéo theo
          const T = 1.15, u = Math.min(1, m.t / T), f = u * 15 * m.s; m.p.set(m.x0 + Math.sin(m.yaw) * f, m.y - 6 * (1 - u) + Math.sin(Math.min(1, u * 1.04) * Math.PI) * 13 + K.h * m.s * u, m.z0 + Math.cos(m.yaw) * f); if (this.city.cellAt(m.p.x, 3, m.p.z)) { m.p.x = m.x0; m.p.z = m.z0; } m.air = 1; if (u >= 1) this.landed(m); } else { const u = Math.min(1, m.t / .7), e = 1 - (1 - u) ** 3; m.p.y = m.y - 9 * (1 - e) + K.h * m.s * e + Math.sin(u * Math.PI) * 4; m.air = 1 - u; if (u >= 1) this.landed(m); } break;
      case 'hunt': {
        m.air = 0; if (!(m.mad > 0)) { this.stroll(m, dt); m.p.y = m.y + K.h * m.s; if (m.stuck > 1.6 || d > 320) { this.set(m, 'sink'); break; } this.trample(m, dt); if (Math.random() < dt * m.v * .05) this.sound('skit', m.p, .5); break; }
        let tx = P.pos.x, tz = P.pos.z, v = K.v; const swing = Math.sin(m.t * .7 + m.seed) * .9, my = this.duty === m;
        if (!my) { if (d < 85) { const a = Math.atan2(-dx, -dz) + m.side * (.55 + .2 * swing), r = { nhen: 30, ret: 34, cap: 42 }[m.kind]; tx += Math.sin(a) * r; tz += Math.cos(a) * r; v *= .75; } } /* chưa tới lượt: lượn vòng ngoài */ else if (m.kind === 'nhen') { if (d < 40) { const a = Math.atan2(-dx, -dz) + m.side * (.7 + .3 * swing), r = m.cd > 0 ? 26 : 18; tx += Math.sin(a) * r; tz += Math.cos(a) * r; v *= .85; } } else if (m.kind === 'cap' && (alt > 16 || m.cd2 < 1) && d < 60) { const a = Math.atan2(-dx, -dz) + m.side * .5, r = 48; tx += Math.sin(a) * r; tz += Math.cos(a) * r; v *= .7; }
        const near = Math.hypot(tx - m.p.x, tz - m.p.z), w = d < 40 && near < 60 ? [tx, tz] : this.way(m, tx, tz); if (near > 5 || my && m.kind === 'ret' && alt > 14) { if (my && m.kind === 'ret' && alt > 14 && d < 22) { const a = m.t * 1.1 * m.side; w[0] = P.pos.x + Math.sin(a) * 24; w[1] = P.pos.z + Math.cos(a) * 24; } this.crawl(m, w[0], w[1], dt, v * (d > 90 ? 1.35 : 1)); } else { m.v = damp(m.v, 0, 8, dt); m.yaw = wrap(m.yaw + clamp(wrap(Math.atan2(dx, dz) - m.yaw), -K.turn * dt, K.turn * dt)); }
        m.p.y = m.y + K.h * m.s; if (m.stuck > 1.6 || d > 290) { this.set(m, 'sink'); break; } this.trample(m, dt);
        if (Math.random() < dt * m.v * .05) this.sound('skit', m.p, .5); if (!live || !my) break; const facing = Math.abs(wrap(Math.atan2(dx, dz) - m.yaw)) < .9;
        if (m.kind === 'nhen' && m.cd <= 0 && d > 9 && d < 52 && alt < 46) this.windup(m, 'leap', .8); else if (m.kind === 'ret') { if (m.cd <= 0 && d < 16 && alt < 13 && facing) this.windup(m, 'bite', .8); else if (m.cd2 <= 0 && d > 20 && d < 78 && alt < 72 && facing) this.windup(m, 'leap', .9); } else if (m.kind === 'cap') { if (m.cd <= 0 && d < 19 * m.s && alt < 13 && facing) this.windup(m, 'pinch', .85); else if (m.cd2 <= 0 && d > 20 && d < 150 && alt < 150) this.windup(m, 'spit', .9); } break; }
      case 'wind': m.v = damp(m.v, 0, 10, dt); m.yaw = wrap(m.yaw + clamp(wrap(Math.atan2(dx, dz) - m.yaw), -K.turn * 1.6 * dt, K.turn * 1.6 * dt)); m.crouch = damp(m.crouch, 1, 14, dt); m.lift = damp(m.lift, m.act === 'bite' || m.act === 'leap' ? 1 : 0, 9, dt); m.p.y = m.y + K.h * m.s; if (m.t > m.wt) { this.set(m, m.act); this.strike(m, P, dx, dz, d, alt); } break;
      case 'leap': { const u = Math.min(1, m.t / m.T); m.v = 0; m.p.lerpVectors(m.a, m.b, u); m.p.y += Math.sin(u * Math.PI) * m.hgt; m.air = 1; m.d += dt * 30; if (!m.done && this.touch(m, P, m.kind === 'ret' ? 9 : 8.5)) { m.done = true; if (P.hurt(K.dmg * (m.kind === 'ret' ? 1.1 : 1), m.p, m, m.kind === 'ret') && m.kind === 'nhen') { m.b.copy(m.p).add(V(-dx, 0, -dz).normalize().multiplyScalar(18)).setY(m.p.y); m.a.copy(m.p); m.t = 0; m.T = .45; m.hgt = 5; m.b.y = this.city.floor(m.b.x, 4, m.b.z) + K.h * m.s; } }
        if (this.city.cellAt(m.p.x, m.p.y, m.p.z)) { if (m.kind === 'ret') this.dest.blast(m.p, 7, { force: 18, debris: 5, props: false, dust: .6 }); else { m.a.copy(m.p); m.T = Math.min(m.T, .35); m.t = 0; m.hgt = 0; m.b.set(m.x0, this.city.floor(m.x0, 4, m.z0) + K.h * m.s, m.z0); } }
        if (u >= 1) { m.y = this.city.floor(m.p.x, 4, m.p.z); this.landed(m); this.fx.dust(P1.set(m.p.x, m.y + 1, m.p.z), 5 * m.s, 5, { up: 2, life: 2.2 }); this.props.blast(P1, 8, 14); this.sound('thud', m.p, 1); if (m.state === 'hunt') this.stun(m, 1.2); } break; }
      case 'bite': { const u = m.t / .16; if (u < 1) { const f = Math.min(d - 5, 80 * dt); if (f > 0) { m.p.x += Math.sin(m.yaw) * f; m.p.z += Math.cos(m.yaw) * f; } } m.lift = damp(m.lift, 0, 22, dt); m.p.y = m.y + K.h * m.s; if (!m.done && u > .7) { m.done = true; this.sound('bite', m.p, 1); if (d < 13 && alt < 13) P.hurt(K.dmg, m.p, m); } if (m.state === 'bite' && m.t > .45) this.stun(m, 1.1); break; }
      case 'pinch': { m.p.y = m.y + K.h * m.s; if (!m.done && m.t > .13) { m.done = true; this.sound('bite', m.p, 1); if (d < 19 * m.s && alt < 14) P.hurt(K.dmg, m.p, m); } if (m.state === 'pinch' && m.t > .5) this.stun(m, 1.1); break; }
      case 'spit': { m.p.y = m.y + K.h * m.s; while (m.n2 < 3 && m.t > m.n2 * .17) { m.n2++; const o = m.tip ? V().copy(m.tip) : m.p.clone().setY(m.p.y + 8), T = clamp(o.distanceTo(P.pos) / 95, .25, 1.7), to = V(P.pos.x, P.pos.y + 8, P.pos.z).addScaledVector(P.vel, T * R(.45, .95)).add(V(R(-3, 3), R(-2, 3), R(-3, 3))), v = to.sub(o).divideScalar(T); v.y += 9 * T; this.shots.push({ m, p: o, v, t: 0 }); this.fx.add(3, o, V(), .16, 5, 9, K.glow); this.sound('spit', o, 1); } if (m.t > .75) this.set(m, 'hunt'); break; }
      case 'daze': m.air = 0; m.v = damp(m.v, 0, 9, dt); m.crouch = damp(m.crouch, .9, 12, dt); m.lift = damp(m.lift, 0, 12, dt); m.y = damp(m.y, this.floor(m), 9, dt); m.p.y = m.y + K.h * m.s; if (m.kb) { const x = m.p.x + m.kb.x * dt, z = m.p.z + m.kb.z * dt; if (this.city.cellAt(x, m.y + 2.5, z)) m.kb = null; else { m.p.x = clamp(x, -HALF + 6, HALF - 6); m.p.z = clamp(z, -HALF + 6, HALF - 6); m.kb.multiplyScalar(Math.exp(-6 * dt)); if (m.kb.lengthSq() < 4) m.kb = null; } } if (m.t > m.rt) this.set(m, 'hunt'); break;
      case 'sink': m.p.y -= dt * 9; m.v = 0; if (Math.random() < dt * 26) this.fx.dust(P1.set(m.p.x, m.y + .6, m.p.z), 4, 1, { up: 2, life: 1.8, a: .7 }); if (m.t > 1.2 + (m.n ?? 0) * .06) { const s = this.place(P); if (s) { m.p.set(s[0], -9, s[1]); m.path && (m.path.length = 0); m.stuck = 0; this.sound('rumble', m.p, .8); this.fx.crater(s[0], s[1], 9, .8); this.set(m, 'quake'); } } break;
    }
    if (m.state === 'hunt' || m.state === 'rise') { m.crouch = damp(m.crouch, 0, 8, dt); m.lift = damp(m.lift, 0, 6, dt); }
    if (m.path) { const h = m.path, l = h[0]; if (!l || Math.hypot(m.p.x - l[0], m.p.y - l[1], m.p.z - l[2]) > GAP) { h.unshift([m.p.x, m.p.y, m.p.z]); const mx = Math.ceil((m.n + 2) * SEG * m.s / GAP) + 6; if (h.length > mx) h.length = mx; } }
  }
  /** Con to đi tới đâu thì xe cộ, bụi cây ở đó văng ra. */
  trample(m, dt) { if (m.kind !== 'nhen' && (m.tk = (m.tk ?? 0) - dt) < 0) { m.tk = .3; this.props.blast(P1.set(m.p.x, m.y, m.p.z), 5.5 * m.s, 13, it => /^(car|van|moto|bush|trash|bollard|hydrant)/.test(it.name)); } }
  windup(m, act, t) { const x = m.p.x - this.P.pos.x, z = m.p.z - this.P.pos.z, l = this.P.look(P1); if (x * l.x + z * l.z < .3 * Math.hypot(x, z)) t += .35; /* ở ngoài tầm mắt thì lấy đà lâu hơn */ this.duty = null; if (!m.K.boss && this.time - m.hurt > ANGER) { m.bore = t + R(9, 15); m.mad = Math.min(m.mad, t + 2); } this.breathe(t + (this.time > 150 ? R(.8, 1.3) : R(1, 1.7))); m.act = act; m.wt = t; m.done = false; this.set(m, 'wind'); if (!m.K.boss) this.sound(act === 'spit' ? 'hiss' : 'screech', m.p, act === 'bite' ? .5 : .9); }
  strike(m, P, dx, dz, d, alt) {
    m.x0 = m.p.x; m.z0 = m.p.z; m.cd = R(1.5, 2.6); if (m.act === 'spit') { m.n2 = 0; m.cd2 = R(2.6, 4.2); return; } if (m.act !== 'leap') return; m.cd2 = R(4, 7); m.cd = m.kind === 'nhen' ? R(1.7, 3.2) : 1;
    m.T = .34 + d / 125 + Math.max(0, alt) / 150; m.a = m.p.clone(); const up = Math.max(0, alt), b = V(P.pos.x, 0, P.pos.z).addScaledVector(V(P.vel.x, 0, P.vel.z), m.T * .6), over = m.kind === 'ret' ? 1.35 : 1.15; b.x = m.p.x + (b.x - m.p.x) * over; b.z = m.p.z + (b.z - m.p.z) * over; b.x = clamp(b.x, -HALF + 8, HALF - 8); b.z = clamp(b.z, -HALF + 8, HALF - 8); b.y = this.city.floor(b.x, 4, b.z) + m.K.h * m.s; m.b = b; m.hgt = Math.max(9, up * 1.12 + 7); m.yaw = Math.atan2(b.x - m.p.x, b.z - m.p.z); this.fx.dust(P1.set(m.p.x, m.y + 1, m.p.z), 4.5 * m.s, 4, { up: 2, life: 1.8 });
  }
  touch(m, P, r) { return Math.hypot(P.pos.x - m.p.x, clamp(m.p.y, P.pos.y + 2, P.pos.y + 15) - m.p.y, P.pos.z - m.p.z) < r; }
  landed(m) { m.air = 0; m.v = m.K.v * .5; m.p.y = m.y + m.K.h * m.s; if (this.city.cellAt(m.p.x, m.y + 2.5, m.p.z)) this.set(m, 'sink'); else this.set(m, 'hunt'); }
  burst(m) { const p = P1.set(m.p.x, m.y + 1, m.p.z).clone(); this.fx.dust(p, 7 * m.s, 9, { up: 9, life: 2.6, sp: 1.6 }); this.fx.ring(p, 20, .5, [3, 2.6, 2]); this.props.blast(p, 9 * m.s, 20); for (let i = 0; i < 5; i++) this.props.body('chunk_' + (1 + i), p, V(R(-14, 14), R(14, 32), R(-14, 14)), null, R(.8, 2.2), 7, { life: R(6, 12) }); this.sound('burst', p, 1); this.sound('screech', p, .8); }

  // ---------------------------------------------------------------- đạn độc
  fly(dt, P) {
    const c = KINDS.cap; for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; s.t += dt; s.v.y -= 18 * dt; s.p.addScaledVector(s.v, dt); this.fx.add(3, s.p, V(), .09, 4.4, 3, c.glow); if (Math.random() < dt * 60) this.fx.add(2, s.p, V(R(-5, 5), R(-5, 5), R(-5, 5)), .5, .16, .05, c.glow, { g: -12, a: 0 }); const hit = P.hp > 0 && Math.hypot(P.pos.x - s.p.x, clamp(s.p.y, P.pos.y + 2, P.pos.y + 15) - s.p.y, P.pos.z - s.p.z) < 6;
      if (hit) P.hurt(5, s.p, s.m, true); if (hit || s.t > 4 || s.p.y < .4 || this.city.cellAt(s.p.x, s.p.y, s.p.z)) { this.fx.add(3, s.p, V(), .22, 9, 13, c.glow); this.fx.sparks(s.p, 10, 20, c.glow); this.fx.dust(s.p, 4, 3, { col: c.ich, life: 1.8, up: 1, a: .6 }); this.sound('splat', s.p, .8); this.shots.splice(i, 1); } }
  }

  // ---------------------------------------------------------------- bị robot đánh
  /** Khoảng cách từ điểm tới thân con quái (rết tính cả các đốt). Theo chiều đứng rộng tay hơn vì quái ở thấp. */
  gap(m, p) { if (m.vol) return Math.min(...m.vol.map(g => Math.hypot(g[0] - p.x, Math.max(0, Math.abs(g[1] - p.y) - 7), g[2] - p.z) - g[3])); let b = Math.hypot(m.p.x - p.x, Math.max(0, Math.abs(m.p.y - p.y) - 7), m.p.z - p.z) - m.K.r * m.s; if (m.path) for (const g of m.seg) b = Math.min(b, Math.hypot(g[0] - p.x, Math.max(0, Math.abs(g[1] - p.y) - 7), g[2] - p.z) - 2.4 * m.s); return b; }
  get alive() { return this.list.filter(m => m.hp > 0 && m.state !== 'quake'); }
  /** Đòn hình cầu. falloff: càng xa tâm càng nhẹ. set: danh sách đã trúng, để một đòn không ăn hai lần. */
  hit(p, r, dmg, { dir = null, push = 20, falloff = false, set = null, daze = 0, heavy = false } = {}) { let n = 0; for (const m of this.alive) { if (set?.has(m)) continue; const g = this.gap(m, p); if (g > r) continue; set?.add(m); n++; const d = dir ?? K1.set(m.p.x - p.x, 0, m.p.z - p.z).normalize(); const k = falloff ? 1.1 - .7 * clamp(g / r, 0, 1) : 1; this.damage(m, dmg * k, d, push, { daze: daze * k, heavy }); } return n; }
  line(a, b, r, dmg, o = {}) { const n = Math.max(1, Math.ceil(a.distanceTo(b) / 6)), set = o.set ?? new Set(), q = V(); let h = 0; for (let i = 0; i <= n; i++) h += this.hit(q.lerpVectors(a, b, i / n), r, dmg, { ...o, set }); return h; }
  /** daze: dồn vào thanh choáng. heavy: đòn nặng, trúng quái đang khựng thì mở liên kích. Đòn nhẹ làm nhện, rết khựng lại; đang lấy đà thì con nào cũng chỉ khựng vì đòn nặng. */
  damage(m, dmg, dir, push, { daze = 0, heavy = false } = {}) {
    const K = m.K, need = K.boss ? 1e9 : K.heft ? K.air ? 110 : 1e9 : m.kind === 'cap' ? 90 : m.state === 'wind' ? 85 : 40, firm = dmg >= need, brk = m.brk > 0; if (brk) dmg *= 1.5; else m.dz = Math.min(K.daze, m.dz + daze); m.hp -= dmg; if (m.hp > 0) { this.rile(m, K.boss ? BOSSANGER : ANGER); m.hurt = this.time; m.bore = 0; } m.flash = K.boss ? .04 : 1; if (firm) { if (m.state === 'leap') m.done = true; else if (m.state === 'wind' || m.state === 'hunt' || m.state === 'bite' || m.state === 'daze') this.stun(m, m.kind === 'cap' ? .7 : 1, true); } if ((m.state === 'hunt' || m.state === 'daze') && push && !K.boss && !K.heft) { const f = push * .06 / m.s, x = m.p.x + dir.x * f, z = m.p.z + dir.z * f; if (!this.city.cellAt(x, m.y + 2.5, z)) { m.p.x = x; m.p.z = z; } if (m.kind === 'nhen') m.cd = Math.max(m.cd, .5); } if (!m.ht || this.time - m.ht > .07) { m.ht = this.time; P1.copy(m.p); if (K.boss) P1.addScaledVector(K1.copy(this.P.pos).setY(m.p.y).sub(m.p).normalize(), K.r + 1); /* toé ra ở mặt đá chứ không phải trong ruột */ this.fx.sparks(P1, K.boss ? 14 : 7, K.boss ? 34 : 24, K.glow); this.fx.dust(P1, K.boss ? 4 : 2.6, 2, { col: K.ich, life: 1.2, up: 2, a: .75 }); this.sound(K.boss || K.heft ? 'thud' : 'squish', m.p, .8); } this.onHit?.(m, dmg, brk || heavy); if (brk && heavy && m.hp > 0) this.P?.openLink(m);
    if (m.hp <= 0 && K.boss) { this.killed++; this.boss.die(m); this.onKill?.(m); return; }
    if (m.hp <= 0 && K.heft) { this.killed++; this.fall(m); this.onKill?.(m); return; }
    if (m.hp <= 0) { this.killed++; m.burst = dir.clone().multiplyScalar(push * .5); this.fx.dust(m.p.clone(), 6 * m.s, 9, { col: K.ich, life: 2.8, up: 5, sp: 1.8, a: .8 }); this.fx.add(3, m.p, V(), .3, 12 * m.s, 18 * m.s, K.glow); this.fx.ring(m.p, 24 * m.s, .45, K.glow); this.sound('burst', m.p, .9); this.sound('die', m.p, 1); this.onKill?.(m); }
  }
  /** Con quái gần hướng nhìn nhất trong tầm: dùng để đòn đánh tự nắn về phía nó. */
  pick(o, d, range, cos) { let b = null, bs = -1e9; for (const m of this.alive) { P1.copy(m.p).sub(o); const L = P1.length(); if (L - m.K.r > range) continue; const c = P1.dot(d) / (L || 1); if (c < cos) continue; const s = c * 1.5 - L / range; if (s > bs) { bs = s; b = m; } } return b; }
  ray(o, d, max) { let b = null, bt = max; for (const m of this.alive) { const f = (x, y, z, r) => { const ex = x - o.x, ey = y - o.y, ez = z - o.z, t = ex * d.x + ey * d.y + ez * d.z; if (t < 0 || t - r > bt) return; const q = ex * ex + ey * ey + ez * ez - t * t; if (q < r * r) { bt = Math.max(0, t - Math.sqrt(r * r - q)); b = m; } }; if (m.vol) { for (const g of m.vol) f(g[0], g[1], g[2], g[3]); continue; } f(m.p.x, m.p.y, m.p.z, m.K.r * m.s * 1.1); if (m.path) for (const g of m.seg) f(g[0], g[1], g[2], 2.8 * m.s); } return b && { m: b, t: bt }; }

  // ---------------------------------------------------------------- xác nổ tung
  scatter(dt) { for (let i = this.gibs.length - 1; i >= 0; i--) { const g = this.gibs[i]; g.t += dt; if (g.t > 6.5) { this.gibs.splice(i, 1); continue; } if (g.t > 5) { g.p.y -= dt * 2.4; continue; } if (g.rest) continue; g.v.y -= 40 * dt; g.p.addScaledVector(g.v, dt); g.q.premultiply(Q1.setFromAxisAngle(g.ax, g.w * dt)); if (g.p.y < g.fl) { g.p.y = g.fl; if (Math.abs(g.v.y) < 5) g.rest = true; g.v.y *= -.28; g.v.x *= .55; g.v.z *= .55; g.w *= .4; } } if (this.gibs.length > 420) this.gibs.splice(0, this.gibs.length - 420); }

  // ---------------------------------------------------------------- dựng dáng và ghi ra card đồ hoạ
  /** Đặt bộ phận: gốc (x, y, z), trục dọc theo (dx, dy, dz), hướng lên gần (ux, uy, uz), cỡ dày w, cỡ dài l. */
  part(name, m, x, y, z, dx, dy, dz, ux, uy, uz, w, l, col = WHITE) {
    let k = Math.hypot(dx, dy, dz) || 1; dx /= k; dy /= k; dz /= k; let ax = uy * dz - uz * dy, ay = uz * dx - ux * dz, az = ux * dy - uy * dx; k = Math.hypot(ax, ay, az) || 1; ax /= k; ay /= k; az /= k; const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax; let a, o;
    if (m.burst) { if (name[0] === 'l' && Math.random() < .45) return; a = new Float32Array(16); o = 0; } else { const pl = this.pools[name]; o = pl.slot(m.lod, col, m.flash, m.gl, m.burn ?? 0); if (o < 0) return; a = pl.lods[m.lod].im.array; }
    a[o] = ax * w; a[o + 1] = ay * w; a[o + 2] = az * w; a[o + 3] = 0; a[o + 4] = bx * w; a[o + 5] = by * w; a[o + 6] = bz * w; a[o + 7] = 0; a[o + 8] = dx * l; a[o + 9] = dy * l; a[o + 10] = dz * l; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    if (m.burst) { const p = V(), q = new THREE.Quaternion(), s = V(); M4.fromArray(a).decompose(p, q, s); this.gibs.push({ name, p, q, s, col, t: R(0, .6), v: V(x - m.p.x, 0, z - m.p.z).multiplyScalar(1.6).add(m.burst).add(V(R(-13, 13), R(12, 34), R(-13, 13))), ax: V().randomDirection(), w: R(3, 11), fl: m.y + (name[0] === 'l' ? .35 : 1.1) }); }
  }
  /** Một chân hai đốt: gối tự gập lên trên để bàn chân chạm đúng điểm (fx, fy, fz). */
  leg(m, hx, hy, hz, fx, fy, fz, a, b, w) {
    let nx = fx - hx, ny = fy - hy, nz = fz - hz, d = Math.hypot(nx, ny, nz) || 1; nx /= d; ny /= d; nz /= d; d = Math.min(d, a + b - .02); const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), s = Math.sqrt(1 - c * c); let ux = -nx * ny, uy = 1 - ny * ny, uz = -nz * ny, k = Math.hypot(ux, uy, uz) || 1; ux /= k; uy /= k; uz /= k; const kx = hx + nx * a * c + ux * a * s, ky = hy + ny * a * c + uy * a * s, kz = hz + nz * a * c + uz * a * s, C = m.K.leg;
    this.part('leg_up', m, hx, hy, hz, kx - hx, ky - hy, kz - hz, ux, uy, uz, w, a / LUP, C); this.part('leg_lo', m, kx, ky, kz, hx + nx * d - kx, hy + ny * d - ky, hz + nz * d - kz, ux, uy, uz, w, b / LLO, C);
  }
  /** Nhịp chân: 60% thời gian bám đất trôi ngược về sau đúng bằng quãng thân đi tới, 40% nhấc lên đưa ra trước. Trả [dọc, nhấc]. */
  gait(ph, stride) { ph -= Math.floor(ph); return ph < .6 ? [stride * (.5 - ph / .6), 0] : [stride * (ease((ph - .6) / .4) - .5), Math.sin((ph - .6) / .4 * Math.PI)]; }
  draw(cam) {
    if (!this.pools) return; if (this.warm) { this.warm = false; for (const n in this.pools) for (const i of [0, 1]) { const o = this.pools[n].slot(i, WHITE, 0, 0, 0); this.pools[n].lods[i].im.array.set(NIL, o); } }
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const now = performance.now() / 1000; let big = null;
    for (const m of this.list) { if (m.state === 'quake' || m.gone) continue; if (m.K.boss) { big = m; continue; } const d = m.p.distanceTo(cam.position); m.lod = d > 95 ? 1 : 0; const see = FR.intersectsSphere(SPH.set(m.p, m.path ? 44 : 20)); m.gl = (m.state === 'wind' ? 14 : m.brk > 0 ? .25 : m.state === 'daze' ? 1 : 3.4) * (.8 + .3 * Math.sin(now * 5 + m.seed * 7)); if (!see && d > 70 && !m.burst) { if (m.path) this.body(m, true); continue; } this[m.kind](m, now); if (m.burst) m.gone = true; }
    const lod = { lod: 0 }; for (const g of this.gibs) { const l = g.p.distanceTo(cam.position) > 80 ? 1 : 0, o = this.pools[g.name].slot(l, g.col, 0, Math.max(0, 2 - g.t), Math.min(.8, g.t * .5)); if (o < 0) continue; M4.compose(g.p, g.q, g.s).toArray(this.pools[g.name].lods[l].im.array, o); }
    for (const n in this.pools) this.pools[n].flush(); if (this.boss.rig) this.boss.draw(big, big && FR.intersectsSphere(SPH.set(P1.copy(big.o).setY(50), 200)));
  }
  /** Vị trí các đốt rết dọc theo vệt đầu đã đi qua. */
  body(m) {
    const h = m.path, L = SEG * m.s, off = h.length ? Math.hypot(m.p.x - h[0][0], m.p.y - h[0][1], m.p.z - h[0][2]) : 0, at = s => { const u = (s - off) / GAP; if (u <= 0 || !h.length) { const k = h.length ? s / Math.max(off, 1e-3) : 0; return h.length ? [m.p.x + (h[0][0] - m.p.x) * k, m.p.y + (h[0][1] - m.p.y) * k, m.p.z + (h[0][2] - m.p.z) * k] : [m.p.x, m.p.y - s, m.p.z]; } const i = Math.min(h.length - 1, Math.floor(u)), j = Math.min(h.length - 1, i + 1), f = Math.min(1, u - i), e = Math.max(0, u - h.length + 1) * GAP; return [h[i][0] + (h[j][0] - h[i][0]) * f, h[i][1] + (h[j][1] - h[i][1]) * f - e, h[i][2] + (h[j][2] - h[i][2]) * f]; };
    m.seg.length = 0; for (let i = 0; i <= m.n; i++) { const p = at(i * L); if (m.lift > .01 && i < 5) p[1] += m.lift * 7.5 * m.s * (1 - i / 5) ** 1.4; m.seg.push(p); } return m.seg;
  }
  ret(m, now) {
    const s = m.s, g = this.body(m), n = g.length, w = (i) => { // uốn lượn sang hai bên
      const a = g[Math.max(0, i - 1)], b = g[Math.min(n - 1, i + 1)], fx = a[0] - b[0], fz = a[2] - b[2], k = Math.hypot(fx, fz) || 1, o = Math.sin(i * .75 - m.d * .22) * .75 * s * Math.min(1, i / 3) * (m.air ? .4 : 1); return [g[i][0] + fz / k * o, g[i][1], g[i][2] - fx / k * o]; }, q = g.map((_, i) => w(i));
    for (let i = 0; i < n; i++) { const p = q[i], a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)]; let fx = a[0] - b[0], fy = a[1] - b[1], fz = a[2] - b[2], k = Math.hypot(fx, fy, fz); if (k < .05) { fx = Math.sin(m.yaw); fy = 0; fz = Math.cos(m.yaw); k = 1; } fx /= k; fy /= k; fz /= k; if (i === 0) { fy -= m.lift * .55; if (m.state !== 'leap' && m.state !== 'rise') { const u = .5; fx = fx * (1 - u) + Math.sin(m.yaw) * u; fz = fz * (1 - u) + Math.cos(m.yaw) * u; } }
      const sc = s * (i === 0 ? 1.12 : i === n - 1 ? .85 : 1.04 - .32 * (i / n) ** 2); if (p[1] < m.y - 5 && m.state !== 'hunt') continue; this.part(i === 0 ? 'ret_head' : i === n - 1 ? 'ret_tail' : 'ret_seg', m, p[0], p[1], p[2], fx, fy, fz, 0, Math.abs(fy) > .95 ? .3 : 1, Math.abs(fy) > .95 ? 1 : 0, sc, sc); if (i === 0 || i === n - 1) continue;
      const hl = Math.hypot(fx, fz) || 1, gx = fx / hl, gz = fz / hl, rx = gz, rz = -gx, up = p[1] - m.y - m.K.h * s, free = m.air || up > 1.2; for (const e of [-1, 1]) { const [al, li] = this.gait(m.d / 6.5 + i * .16 + (e > 0 ? .5 : 0), 4.2 * s), r = (4.3 + (free ? -.6 : 0)) * sc * e, fw = free ? Math.sin(now * 17 + i * 1.1 + e) * 1.4 * s : al - .5 * s, y = free ? p[1] - 1.9 * s + Math.sin(now * 17 + i * 1.1 + e + 1.5) * .9 * s : p[1] - m.K.h * s + li * 1.1 * s; this.leg(m, p[0] + rx * 1.65 * sc * e, p[1] - .45 * sc, p[2] + rz * 1.65 * sc * e, p[0] + rx * r + gx * fw, y, p[2] + rz * r + gz * fw, 2.1 * sc, 2.7 * sc, .62 * sc); } }
  }
  /** Hệ trục thân nhện, bọ cạp: đổi toạ độ riêng (phải, lên, trước) ra toạ độ thành phố. */
  frame(m, pitch) { const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), s = m.s, p = m.p; return { f: [sy * cp, sp, cy * cp], u: [-sy * sp, cp, -cy * sp], to: (x, y, z) => [p.x + s * (cy * x - sy * sp * y + sy * cp * z), p.y + s * (cp * y + sp * z) + (m.dy ?? 0), p.z + s * (-sy * x - cy * sp * y + cy * cp * z)], flat: (x, z) => [p.x + s * (cy * x + sy * z), p.z + s * (-sy * x + cy * z)] }; }
  nhen(m, now) {
    const s = m.s, air = m.air || 0, jump = m.state === 'leap', u = jump ? m.t / m.T : 0; m.dy = -m.crouch * 2 * s * (jump ? 0 : 1) + (air ? 0 : Math.sin(m.d * .55) * .22); const F = this.frame(m, jump ? .55 - u * 1.1 : m.crouch * .22 + Math.sin(now * 2 + m.seed) * .03), c = F.to(0, 0, 0); this.part('nhen_body', m, c[0], c[1], c[2], ...F.f, ...F.u, s, s);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const h = F.to(1.8 * e, -.1, 2.7 - i * 1.1), a = [.62, 1.2, 1.85, 2.5][i], rr = [9.4, 8.2, 8.2, 9.6][i]; let x = Math.sin(a) * rr * e, z = Math.cos(a) * rr, y; if (jump || air > .05) { const k = jump ? 1 : air, t = F.to(x * (jump ? .8 : 1), -2.4 + (i === 0 ? 4.5 * k : 0) + Math.sin(now * 14 + i * 2 + e) * .5, z * (i === 0 ? 1.05 : .85)); this.leg(m, ...h, t[0], t[1], t[2], 5.4 * s, 6.6 * s, .82 * s); continue; }
      const [al, li] = this.gait(m.d / (7.2 * s) + ((i + (e > 0 ? 1 : 0)) % 2) * .5 + i * .06, Math.min(1, m.v / 8) * 4.6); const g = F.flat(x, z + al); y = m.y + li * 2.1 * Math.min(1, m.v / 8) * s; if (i === 0 && m.state === 'wind') y += 3 * m.crouch * s; this.leg(m, ...h, g[0], y, g[1], 5.4 * s, 6.6 * s, .82 * s); }
  }
  cap(m, now) {
    const s = m.s, k = m.state === 'pinch' ? Math.sin(Math.min(1, m.t / .42) * Math.PI) : 0, w = m.state === 'wind' ? m.crouch : 0, spit = m.state === 'spit' ? Math.abs(Math.sin(m.t / .17 * Math.PI)) : 0; m.dy = Math.sin(m.d * .5) * .18; const F = this.frame(m, k * -.08 + w * .06), c = F.to(0, 0, 0); this.part('cap_body', m, ...c, ...F.f, ...F.u, s, s);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const h = F.to(2.35 * e, -.35, 2.6 - i * 1.25), a = [.95, 1.35, 1.8, 2.3][i], rr = [6.8, 6.4, 6.6, 7.6][i], [al, li] = this.gait(m.d / (5.6 * s) + ((i + (e > 0 ? 1 : 0)) % 2) * .5 + i * .08, Math.min(1, m.v / 6) * 3.4), g = F.flat(Math.sin(a) * rr * e, Math.cos(a) * rr + al + .4), y = m.air > .05 ? c[1] - 2 * s : m.y + li * 1.4 * Math.min(1, m.v / 6) * s; this.leg(m, ...h, g[0], y, g[1], 3.6 * s, 4.6 * s, .78 * s); }
    for (const e of [-1, 1]) { const b = Math.sin(now * 2.2 + e + m.seed) * .3, sh = F.to(1.9 * e, .1, 4), el = F.to((4.9 + w * .8 - k * 1.8) * e, 1.6 + b + w * 1.6, 5.6 + k * 2.2 - w), wr = F.to((3.9 + w * 1.6 - k * 2.6) * e, 1.5 + b + w * 2.4 - k * .8, 9.2 + k * 4 - w * 1.6), tp = F.to((1.9 + w * 2.6 - k * 1.7) * e, .9 + b + w * 3 - k * 1.2, 15 + k * 4 - w); const S = (p, q, z, L) => this.part(z ? 'leg_lo' : 'leg_up', m, p[0], p[1], p[2], q[0] - p[0], q[1] - p[1], q[2] - p[2], ...F.u, 1.7 * s, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / L, m.K.leg); S(sh, el, 0, LUP); S(el, wr, 0, LUP); this.part('cap_claw', m, wr[0], wr[1], wr[2], tp[0] - wr[0], tp[1] - wr[1], tp[2] - wr[2], ...F.u, 1.12 * s, 1.0 * s); }
    // đuôi cong vòng qua lưng, đầu là ngòi độc
    let y = .7, z = -6.3, a = 2.75 - w * .25; const sw = Math.sin(now * 1.7 + m.seed) * .25; let px = 0; for (let i = 0; i < 6; i++) { const sc = 1.3 - i * .08, l = 1.95 * sc, dy = Math.sin(a), dz = Math.cos(a), o = F.to(px, y, z), t = F.to(px + sw * .5, y + dy * l, z + dz * l); this.part('cap_tail', m, ...o, o[0] - t[0], o[1] - t[1], o[2] - t[2], ...F.f.map((v, j) => v * dy - F.u[j] * dz), sc * s, sc * s); px += sw * .5; y += dy * l; z += dz * l; a -= .37 + w * -.07 + spit * .10 + (i > 3 ? .1 : 0); }
    const o = F.to(px, y, z), t = F.to(px, y + Math.sin(a) * 4, z + Math.cos(a) * 4), e = [o[0] - t[0], o[1] - t[1], o[2] - t[2]]; this.part('cap_sting', m, ...o, ...e, ...F.f.map((v, j) => F.u[j] * Math.cos(a) - v * Math.sin(a)), 1.15 * s, 1.15 * s); (m.tip ??= V()).set(t[0], t[1], t[2]);
  }
}
