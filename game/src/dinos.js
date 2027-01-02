// Khủng long trên đảo: bạo chúa, gai, ba sừng, cổ dài, bay. Luật chung (lượt đánh, chớp báo, thanh choáng, giận rồi nguôi) dùng lại của mobs.js; ở đây chỉ có cách đi đứng và đòn riêng của từng loài.
// Mô hình có xương và động tác dựng bằng Blender (blender/scripts/thu). Chỗ trúng đòn và chỗ cắn lấy từ chính vị trí xương, nên hình chạm tới đâu thì ăn tới đó.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { worldLit, thru, HALF } from './material.js';
import { KINDS, Mobs, SOON } from './mobs.js';
import { Dragon } from './dragon.js';
import { glb } from './load.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), FPS = 30;
const P1 = V(), P2 = V(), M4 = new THREE.Matrix4(), FR = new THREE.Frustum(), SPH = new THREE.Sphere();

// walk, run: tốc độ m/s đúng với động tác, để chân không trượt. see: robot lại gần ngần này mét thì nó khó chịu (không có thì chỉ đánh khi bị đánh). heft: nặng bao nhiêu, đòn đánh đẩy lùi được ít hay nhiều. deep: lội sâu tới đâu. size: nửa thân, để hai con không đi xuyên nhau. n: số con theo mức đồ hoạ thấp, vừa, cao
// Đòn: clip; up, hit, end là khung hết lấy đà, khung chạm, khung thu xong; reach: miệng (đuôi, chân) với tới cách gốc bao xa; high: robot bay cao hơn ngần này thì với không tới; t: lấy đà tối thiểu mấy giây; part: bộ phận gây đòn
const BODY = { r: 5, s: [1, 1], h: 0, ich: [.46, .38, .29], glow: [30, 17, 7] };
export const DINO = {
  kl_rex: { ...BODY, name: 'Khủng long bạo chúa', hp: 4200, daze: 320, brk: 6, links: 2, dmg: 16, pt: 8000, see: 42, walk: 8, run: 32, turn: 1.25, heft: 9, deep: 5, size: 11, legs: 2, n: [1, 1, 2], call: 'gam_rex', down: 56, steps: { Walk: [[0, 'toe_L'], [27, 'toe_R']], Run: [[0, 'toe_L'], [14, 'toe_R']] },
    bite: { clip: 'Bite', up: 16, hit: 22, end: 44, reach: 16.5, high: 19, t: .85, part: 'head' }, tail: { clip: 'Tail', up: 20, hit: 26, end: 48, reach: 17.5, high: 14, t: .85, part: 'tail' } },
  kl_gai: { ...BODY, name: 'Khủng long gai', hp: 3800, daze: 300, brk: 6, links: 2, dmg: 15, pt: 7600, see: 40, walk: 8, run: 28, turn: 1.15, heft: 9, deep: 7, size: 12, legs: 2, n: [1, 1, 2], call: 'gam_rex', down: 56, steps: { Walk: [[0, 'toe_L'], [24, 'toe_R']], Run: [[0, 'toe_L'], [13, 'toe_R']] },
    bite: { clip: 'Bite', up: 16, hit: 22, end: 46, reach: 19, high: 17, t: .85, part: 'head' }, tail: { clip: 'Tail', up: 20, hit: 26, end: 49, reach: 20.5, high: 14, t: .85, part: 'tail' } },
  kl_basung: { ...BODY, name: 'Khủng long ba sừng', hp: 2600, daze: 240, brk: 5, links: 1, dmg: 14, pt: 5600, see: 30, walk: 7, run: 34, rush: 40, turn: 1.2, heft: 7, deep: 4, size: 9, legs: 4, n: [2, 3, 3], call: 'gam_ba', down: 56, steps: { Walk: [[0, 'toe_L'], [9, 'hand_L'], [19, 'toe_R'], [28, 'hand_R']], Run: [[0, 'toe_L'], [3, 'toe_R'], [8, 'hand_L'], [11, 'hand_R']], Charge: [[0, 'toe_L'], [2, 'toe_R'], [7, 'hand_L'], [9, 'hand_R']] },
    bite: { clip: 'Bite', up: 16, hit: 22, end: 43, reach: 14.5, high: 13, t: .8, part: 'head' } },
  kl_codai: { ...BODY, r: 7, name: 'Khủng long cổ dài', hp: 6500, daze: 420, brk: 7, links: 3, dmg: 18, pt: 9500, walk: 7, run: 15, turn: .5, heft: 30, deep: 6, size: 17, legs: 4, n: [1, 2, 2], call: 'gam_codai', down: 88, paw: 7.6, steps: { Walk: [[0, 'toe_L'], [12, 'hand_L'], [27, 'toe_R'], [39, 'hand_R']], Run: [[0, 'toe_L'], [8, 'hand_L'], [17, 'toe_R'], [25, 'hand_R']] },
    bite: { clip: 'Bite', up: 40, hit: 47, end: 72, reach: 34, high: 7, t: 1.2, quake: 38, red: true }, tail: { clip: 'Tail', up: 26, hit: 34, end: 60, reach: 29, high: 16, t: 1, part: 'tail' } },
  kl_bay: { ...BODY, r: 4, name: 'Khủng long bay', hp: 750, daze: 110, brk: 4, links: 1, dmg: 9, pt: 2600, see: 34, walk: 26, run: 38, turn: .95, heft: 2, deep: 0, size: 9, legs: 0, air: true, n: [2, 3, 4], call: 'screech' },
};
Object.assign(KINDS, DINO);
export const SPECIES = Object.keys(DINO);

/** Da: thêm vân vảy nhỏ cho lúc đứng sát, chớp sáng khi trúng đòn, và rỗ ra khi chắn giữa máy quay và robot. */
function hide(m, fx) {
  m = m.clone(); m.name = 'thu'; m.metalness = 0; m.metalnessMap = m.aoMap = null; m.envMapIntensity = .8; m.side = THREE.FrontSide;
  return worldLit(m, s => {
    thru(s); s.uniforms.uFx = fx; s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp = position;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp; uniform vec4 uFx;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n float nk = 1. - smoothstep(25., 90., length(vViewPosition)); vec2 nu = vec2(vLp.x + vLp.y * .7, vLp.z - vLp.y * .45); float na = n2(nu * 5.5), nb = n2(nu * 14.); diffuseColor.rgb *= mix(1., mix(.8, 1.16, na) * mix(.9, 1.08, nb), nk);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float h = (na * .05 + nb * .02) * nk; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g * .8); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.5, .8, .4) * uFx.x * (.35 + .65 * na); { float vd = length(vViewPosition), ri = 1. - abs(dot(normal, vViewPosition / vd)); totalEmissiveRadiance += uFx.yzw * ri * ri * ri * mix(.55, 1.15, smoothstep(30., 130., vd)); } /* uFx.yzw: màu viền sáng, chỉ quái hành tinh có */');
  });
}
const tagOf = n => /^(head|jaw)/.test(n) ? 'head' : /^tail/.test(n) ? 'tail' : /^wing/.test(n) ? 'wing' : /^(thigh|shin|meta|toe|arm|fore|hand)/.test(n) ? 'leg' : /^neck/.test(n) ? 'neck' : 'body';

export class Dinos extends Mobs {
  constructor(g) { super(g); this.boss = new Dragon(this); this.models = {}; this.stock = {}; this.back = []; this.full = false; this.tick = 0; }
  /** Những loài sống ở bản đồ này, và chỗ đứng của chúng ở màn hình mở đầu: lệch hướng nhìn, cách bao xa, quay mặt lệch bao nhiêu. */
  get breeds() { return SPECIES; }
  get stage() { return { kl_codai: [[-.3, 125, 1.2]], kl_rex: [[.02, 175, .5]], kl_basung: [[.34, 92, -1.1], [.44, 122, -.8]], kl_bay: [[.1, 190, 1.5]] }; }
  /** Tải con rồng trước vì vừa bấm chơi là nó bay lên, rồi tới năm loài; con nào xong thì ra đảo con đó. warm: dịch shader sẵn. */
  async fetch(warm) { const big = glb('data/rong.bin', 'low'); big.catch(() => {}); for (const k of ['kl_codai', 'kl_rex', 'rong', 'kl_basung', 'kl_bay', 'kl_gai']) try { if (k === 'rong') { this.boss.adopt(await big); await warm(); this.boss.ready = true; continue; } this.learn(k, await glb(`data/${k}.bin`, 'low')); await warm(); this.models[k].ready = true; } catch (e) { console.warn('Không nạp được ' + k, e); } this.full = true; }
  /** Nhận một mô hình: đo các khối thân theo xương, bỏ những đường động tác không đổi cho nhẹ. */
  learn(kind, g) {
    g.scene.updateMatrixWorld(true); const mesh = g.scene.getObjectByName(kind + '_lod') ?? g.scene.getObjectByName(kind), { skeleton: sk, geometry: { attributes: at } } = mesh, pts = sk.bones.map(() => []), v = V();
    for (let i = 0; i < at.position.count; i++) { let b = 0, w = 0; for (let k = 0; k < 4; k++) { const q = at.skinWeight.getComponent(i, k); if (q > w) { w = q; b = at.skinIndex.getComponent(i, k); } } v.fromBufferAttribute(at.position, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(sk.boneInverses[b]); pts[b].push([v.x, v.y, v.z]); }
    const balls = []; sk.bones.forEach((b, i) => { const a = pts[i], n = a.length; if (n < 8) return; const tag = tagOf(b.name), lo = [0, 1, 2].map(k => a.reduce((s, p) => s + p[k], 0) / n), ys = a.map(p => p[1]).sort((x, y) => x - y), y0 = ys[n * .08 | 0], y1 = ys[n * .92 | 0], rs = a.map(p => Math.hypot(p[0] - lo[0], p[2] - lo[2])).sort((x, y) => x - y), r = rs[n * (tag === 'wing' ? .5 : .72) | 0] * 1.02, c = clamp(Math.round((y1 - y0) / (r * 1.7)), 1, 4); if (r < .45) return; for (let q = 0; q < c; q++) balls.push({ b: b.name, tag, r, p: V(lo[0], c === 1 ? lo[1] : y0 + (y1 - y0) * (q + .5) / c, lo[2]) }); });
    const clips = {}; for (const c of g.animations) { const name = c.name.replace(kind + '_', ''); c.tracks = c.tracks.filter(t => { const n = t.getValueSize(), a = t.values; if (t.name.endsWith('.quaternion')) return true; const o = g.scene.getObjectByName(t.name.split('.')[0]), rest = t.name.endsWith('.scale') ? o?.scale.toArray() : o?.position.toArray(); return !rest || a.some((x, i) => Math.abs(x - rest[i % n]) > 1e-3); }); clips[name] = c; }
    this.models[kind] = { g, balls, clips, ready: false }; this.stock[kind] = []; this.pools = this.models; this.stock[kind].push(this.body0(kind)); this.scene.add(this.stock[kind][0].outer); return this;
  }
  /** Một thân xác: mô hình, xương, bộ chạy động tác. Con chết rồi thì dùng lại cho con sau. */
  body0(kind) {
    const M = this.models[kind], o = clone(M.g.scene), fx = { value: new THREE.Vector4(0, 0, 0, 0) /* không ghi thì w = 1, thành viền xanh */ }, outer = new THREE.Group(), b = { kind, outer, fx, mesh: null, lod: null, act: {}, balls: [] }; outer.add(o); outer.rotation.order = 'YXZ'; o.traverse(q => { if (!q.isSkinnedMesh) return; q.material = hide(q.material, fx); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; if (q.name.endsWith('_lod')) { b.lod = q; q.visible = false; } else b.mesh = q; });
    b.mixer = new THREE.AnimationMixer(o); for (const n in M.clips) { const a = b.mixer.clipAction(M.clips[n]); a.play(); a.enabled = false; a.setEffectiveWeight(0); b.act[n] = { a, w: 0, t: 0, d: M.clips[n].duration }; } b.bone = n => o.getObjectByName(n); b.balls = M.balls.map(q => ({ ...q, o: o.getObjectByName(q.b) })); return b;
  }

  // ---------------------------------------------------------------- sinh ra và chỗ ở
  spawn(kind, x, z) { return this.raise(kind, x, z); }
  raise(kind, x, z) {
    const K = KINDS[kind], hp = K.hp * (1 + this.time / 900), b = this.stock[kind].pop() ?? this.body0(kind), y = this.city.base(x, z), m = { kind, K, s: 1, b, hp, hp0: hp, dz: 0, brk: 0, links: 0, kb: null, cue: false, mad: 0, bore: 0, hurt: -99, go: null, goT: 0, wait: R(0, 2), o: V(x, K.air ? y + 60 : y, z), p: V(x, y + 8, z), yaw: R(-3, 3), v: 0, y, state: 'hunt', t: 0, cd: 1, cd2: 2, flash: 0, side: Math.random() < .5 ? -1 : 1, stuck: 0, seg: [], vol: b.balls.map(q => [0, 0, 0, q.r, q.tag]), want: 0, wantT: 0, pit: 0, rol: 0, vy: 0, clip: null, ct: 0, ph: 0, gone: false, calmT: R(8, 30), foot: 0, lag: Math.random() * 4 | 0 };
    if (!b.outer.parent) this.scene.add(b.outer); b.outer.visible = true; for (const n in b.act) { b.act[n].w = 0; b.act[n].t = R(0, b.act[n].d); } this.list.push(m); this.move(m, 1e-3); this.pose(m, .01, true); return m;
  }
  /** Cảnh mở màn: mỗi loài vài con đứng sẵn trước mặt chỗ ra sân, đợi tới lúc bấm chơi mới đi. Mỗi chỗ: lệch hướng nhìn bao nhiêu, cách bao xa, quay mặt lệch bao nhiêu. */
  greet(k) {
    const H = this.city.home, q = (this.show ??= this.stage)[k]?.shift(); if (!H || !q) return null; const a = H.yaw + q[0];
    for (let i = 0; i < 14; i++) { const x = H.x + Math.sin(a) * q[1] + R(-1, 1) * i * 1.6, z = H.z + Math.cos(a) * q[1] + R(-1, 1) * i * 1.6; if (!KINDS[k].air && !this.city.open(x, z, KINDS[k].size * .8, KINDS[k].deep)) continue; const m = this.spawn(k, x, z); m.yaw = wrap(a + Math.PI + q[2]); m.calmT = R(5, 12); m.held = !m.K.air; if (m.K.air) m.home = [x, z, m.y + 72, 100]; return m; } return null;
  }
  /** Đủ số con của mỗi loài; con nào chết thì một lúc sau có con khác ở vùng của loài đó đi ra, ngoài tầm mắt người chơi. */
  director(dt, P, first = false) {
    this.time += dt; const q = this.max <= 4 ? 0 : this.max <= 6 ? 1 : 2; for (let i = this.back.length - 1; i >= 0; i--) if ((this.back[i].t -= dt) < 0) this.back.splice(i, 1);
    const B = this.boss; if (!this.title && B.ready && !B.m && this.time > B.due && !(P.down > 0)) { B.due = Math.max(B.due, this.time); B.make(); }
    for (const k of this.breeds) { if (!this.models[k]?.ready) continue; const n = this.list.filter(m => m.kind === k && m.hp > 0).length + this.back.filter(b => b.kind === k).length; if (n >= KINDS[k].n[q]) continue; if (this.title && this.greet(k)) return; const s = this.lair(k, P, this.had?.has(k) ? 210 : 0); if (s) { this.spawn(k, ...s); if (n + 1 >= KINDS[k].n[q]) (this.had ??= new Set()).add(k); } return; }
  }
  /** Chỗ ở của loài k, cách robot ít nhất `far` mét. Lần đầu thì chọn chỗ gần chỗ ra sân cho người chơi thấy ngay. */
  lair(k, P, far) {
    const Z = this.city.info.vung?.[k] ?? [[0, 100, 200]]; let b = null, bs = 1e9; for (let i = 0; i < 26; i++) { const z = Z[Math.random() * Z.length | 0], r = z.at(-1), a = R(0, 6.28), q = Math.sqrt(Math.random()) * r, x = z[0] + Math.sin(a) * q, w = z[1] + Math.cos(a) * q; if (!KINDS[k].air && !this.city.open(x, w, KINDS[k].size, KINDS[k].deep)) continue; const d = Math.hypot(x - P.pos.x, w - P.pos.z); if (d < Math.max(far, 75)) continue; if (this.list.some(m => Math.hypot(m.o.x - x, m.o.z - w) < m.K.size + KINDS[k].size + 8)) continue; const s = d + R(0, far ? 300 : 90); if (s < bs) { bs = s; b = [x, w]; } } return b;
  }
  /** Ở màn hình mở đầu: khủng long đi lại nhưng không để ý tới robot. */
  tour(dt, P) { this.P = P; if (!this.pools) return; this.title = true; this.director(dt, P); for (const m of this.list) { m.t += dt; this.think(m, dt, P); this.pose(m, dt); } }

  // ---------------------------------------------------------------- mỗi khung
  update(dt, P, on) {
    if (!this.pools) return; this.P = P; this.tick++; if (this.title) { this.title = false; for (const m of this.list) if (m.held) { m.held = false; m.wait = R(.5, 5); } } if (on) this.director(dt, P); this.turn(dt, P); this.warnCity(P);
    for (let i = this.list.length - 1; i >= 0; i--) { const m = this.list[i]; m.t += dt; m.cd -= dt; m.cd2 -= dt; m.flash = Math.max(0, m.flash - dt * 7); if (m.gone) { if (m.K.boss) { this.list.splice(i, 1); continue; } m.b.outer.visible = false; m.b.outer.removeFromParent(); this.stock[m.kind].push(m.b); this.back.push({ kind: m.kind, t: R(30, 55) }); this.list.splice(i, 1); continue; } if (m.hp > 0) { this.mood(m, dt, P); this.gauge(m, dt, P); } if (m.K.boss) { this.boss.think(m, dt, P); continue; } this.think(m, dt, P); this.pose(m, dt); if (m.hp > 0 && m.state !== 'dive') this.shove(m, P); }
    for (const m of this.list) if (m.hp > 0 && !m.K.air && !m.K.boss) for (const o of this.list) { if (o === m || o.K.air || o.hp <= 0 || o.air) continue; const dx = m.o.x - o.o.x, dz = m.o.z - o.o.z, d = Math.hypot(dx, dz) || .1, r = (m.K.size + o.K.size) * .8; if (d < r) { const f = (r - d) * dt * 1.2 * o.K.heft / (m.K.heft + o.K.heft), x = m.o.x + dx / d * f, z = m.o.z + dz / d * f; if (this.city.walk(x, z, m.K.deep)) { m.o.x = x; m.o.z = z; } } }
  }
  /** Lần đầu tới gần mỗi loài thì hiện tên nó. */
  warnCity(P) { if (this.tick % 20) return; for (const m of this.list) if (m.hp > 0 && !m.K.boss && !(this.known ??= new Set()).has(m.kind) && m.p.distanceTo(P.pos) < 110 && P1.copy(m.p).sub(P.pos).normalize().dot(P.look(P2)) > .55) { this.known.add(m.kind); this.say?.(m.K.name, 2); return; } }
  /** Đang đánh nhau với rồng thì những con khác tránh ra, trừ khi bị đánh. */
  mood(m, dt, P) { if (m.K.boss) return this.boss.mood(m, dt, P); if (this.boss.m?.mad > 0 && this.time - m.hurt > 8) m.bore = Math.max(m.bore, 1); const was = m.mad > 0; super.mood(m, dt, P); if (!was && m.mad > 0 && m.state === 'hunt' && !m.K.air && m.t > .5 && this.time - (m.cry ?? -99) > 22) { m.cry = this.time; this.set(m, 'roar'); m.mad = Math.max(m.mad, 7); } }
  /** Robot không đi xuyên qua thân chúng. */
  shove(m, P) { if (P.state === 'dive' || P.dodge?.real || m.p.distanceToSquared(P.pos) > 4900) return; for (const g of m.vol) { if (g[4] === 'wing' || g[4] === 'tail' && g[3] < 1.2 || g[1] - g[3] > P.pos.y + 14 || g[1] + g[3] < P.pos.y + 2) continue; const x = P.pos.x - g[0], z = P.pos.z - g[2], d = Math.hypot(x, z) || 1, r = g[3] + 2.6; if (d < r) { const f = (r - d) * .5; P.pos.x += x / d * f; P.pos.z += z / d * f; } } }

  // ---------------------------------------------------------------- luật riêng
  can(m, alt) { const K = m.K; return K.boss ? alt < 150 : K.air ? alt < 170 : alt < Math.max(K.bite.high, K.rush ? 13 : 0) + 5; }
  from(m) { return m.K.boss ? this.boss.from(m) : m.head ?? m.p; }
  /** Rồng đang phun lửa hay đập cánh thì chưa con nào được vào đánh. */
  turn(dt, P) { const B = this.boss.m; if (B?.hp > 0 && /fire|gust|orbs|strafe|swoop/.test(B.state)) { this.rest -= dt; this.duty = null; return; } super.turn(dt, P); }
  fierce(m) { return m.K.boss ? !/bite|claw|tail|swoop/.test(m.act) : m.act === 'charge' || m.act === 'dive' || !!m.K[m.act]?.red; }
  stun(m, t, hurt = false) { if (m.brk > 0 || m.hp <= 0 || m.K.boss) return; if (m.K.air && !hurt) return; m.rt = t; m.sick = hurt; this.set(m, 'daze'); }
  repel(m, d, daze) { if (m.K.boss) { this.boss.repel(m, daze); this.breathe(2); this.onHit?.(m); return; } m.done = true; m.flash = 1; if (!(m.brk > 0)) m.dz = Math.min(m.K.daze, m.dz + daze); m.cd = Math.max(m.cd, 2.4); m.cd2 = Math.max(m.cd2, 3); this.breathe(2); this.onHit?.(m); m.kb = d.clone().setY(0).multiplyScalar(m.K.air ? 40 : 150 / m.K.heft); this.sound(m.K.call, m.p, .7); this.stun(m, m.K.air ? 1.6 : 1.8, true); }
  /** Còn mấy giây nữa đòn chạm robot; 9 là không có gì sắp chạm. */
  eta(m, P) {
    if (m.hp <= 0) return 9; if (m.K.boss) return m.et; const wind = m.state === 'wind', a = wind ? m.act : m.state, A = m.K[a]; if (!wind && m.done || a === 'hunt') return 9; const w = wind ? Math.max(0, m.wt - m.t) : 0, dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y;
    if (a === 'dive') return wind ? w + this.fall0(m, P).T * .5 : Math.max(0, m.T * .5 - m.t) + (m.t > m.T * .62 ? 9 : 0);
    if (a === 'charge') { if (alt > 15) return 9; if (wind) return w + Math.max(0, d - 15) / 34; const s = Math.sin(m.yaw), c = Math.cos(m.yaw), go = dx * s + dz * c, off = Math.abs(dx * c - dz * s); const near = Math.max(0, -(P.vel.x * s + P.vel.z * c)); return go < 2 || off > 12 + go * .22 ? 9 : Math.max(0, go - 14) / Math.max(18, m.v + near); }
    if (!A || alt > A.high || d > A.reach + 16) return 9; return w + Math.max(0, (A.hit - A.up) / FPS - (wind ? 0 : m.t));
  }
  windup(m, act, t) { const A = m.K[act], x = m.o.x - this.P.pos.x, z = m.o.z - this.P.pos.z, l = this.P.look(P1); t = Math.max(t, A ? A.up / FPS : 0); if (x * l.x + z * l.z < .3 * Math.hypot(x, z)) t += .35; this.duty = null; if (this.time - m.hurt > 8) { m.bore = t + R(12, 20); m.mad = Math.min(m.mad, t + 2); } this.breathe(t + R(1, 1.7)); m.act = act; m.wt = t; m.done = false; this.set(m, 'wind'); this.sound(m.K.air ? 'screech' : act === 'charge' ? 'gam_ba' : 'gru', m.p, .9); }

  // ---------------------------------------------------------------- đi đứng
  /** Đi về phía (x, z) với tốc độ v: thân nặng nên lấy đà và quay người từ từ, gặp vách, nước sâu, đá to thì vòng tránh. */
  walk(m, x, z, dt, v, turn = 1) {
    const K = m.K, C = this.city, aim = Math.atan2(x - m.o.x, z - m.o.z); if ((m.wantT -= dt) < 0) { m.wantT = .2; m.want = aim; const L = K.size * .8 + 5; let ok = false; for (const q of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.4, -2.4]) { const a = aim + q * m.side, s = Math.sin(a), c = Math.cos(a); if (C.open(m.o.x + s * L, m.o.z + c * L, K.size * .45, K.deep) && C.open(m.o.x + s * L * 2, m.o.z + c * L * 2, K.size * .45, K.deep)) { m.want = a; ok = true; break; } } m.shut = !ok; }
    const dy = wrap(m.want - m.yaw), tr = K.turn * turn * dt * (.45 + .55 * Math.min(1, m.v / 6 + .3)), dq = clamp(dy, -tr, tr); m.yaw = wrap(m.yaw + dq); m.w = damp(m.w ?? 0, dq / Math.max(dt, 1e-3), 6, dt); const go = m.shut ? 0 : v * clamp(Math.cos(dy) * 1.3, .2, 1); m.v = damp(m.v, go, go > m.v ? 1.5 : 2.6, dt); const nx = m.o.x + Math.sin(m.yaw) * m.v * dt, nz = m.o.z + Math.cos(m.yaw) * m.v * dt; if (C.walk(nx, nz, K.deep + 1)) { m.o.x = nx; m.o.z = nz; m.stuck = Math.max(0, m.stuck - dt); } else { m.v *= .5; m.stuck += dt; if (m.stuck > .8) { m.side = -m.side; m.stuck = 0; m.go = null; } }
  }
  halt(m, dt) { m.v = damp(m.v, 0, 3.2, dt); m.w = damp(m.w ?? 0, 0, 6, dt); const nx = m.o.x + Math.sin(m.yaw) * m.v * dt, nz = m.o.z + Math.cos(m.yaw) * m.v * dt; if (this.city.walk(nx, nz, m.K.deep + 1)) { m.o.x = nx; m.o.z = nz; } }
  /** Xoay tại chỗ về phía robot. */
  face(m, a, dt, k = 1) { const tr = m.K.turn * k * dt, dq = clamp(wrap(a - m.yaw), -tr, tr); m.yaw = wrap(m.yaw + dq); m.w = damp(m.w ?? 0, dq / Math.max(dt, 1e-3), 8, dt); }
  /** Thong thả trong vùng của mình: đi một quãng, đứng ngó nghiêng, thỉnh thoảng kêu. */
  stroll(m, dt) {
    if ((m.calmT -= dt) < 0) { m.calmT = R(26, 60); if (m.p.distanceTo(this.P.pos) < 420) { this.set(m, 'roar'); m.v = 0; return; } }
    if (m.held || (m.wait -= dt) > 0) return this.halt(m, dt);
    if (!m.go || (m.goT -= dt) < 0 || Math.hypot(m.go[0] - m.o.x, m.go[1] - m.o.z) < 12) { if (m.go) m.wait = R(2.5, 7); const Z = this.city.info.vung?.[m.kind] ?? [[0, 100, 200]], P = this.P.pos; let z = Z[0], bd = 1e9; for (const q of Z) { const d = Math.hypot(q[0] - m.o.x, q[1] - m.o.z) - q.at(-1); if (d < bd) { bd = d; z = q; } } m.go = null; for (let i = 0; i < 12 && !m.go; i++) { const a = R(0, 6.28), r = Math.sqrt(Math.random()) * z.at(-1), x = z[0] + Math.sin(a) * r, w = z[1] + Math.cos(a) * r, d = Math.hypot(x - m.o.x, w - m.o.z); if (d > 30 && Math.hypot(x - P.x, w - P.z) > 50 && this.city.open(x, w, m.K.size * .6, m.K.deep)) m.go = [x, w]; } m.goT = 24; if (!m.go) { m.wait = 2; return; } }
    this.walk(m, m.go[0], m.go[1], dt, m.K.walk, .6);
  }
  think(m, dt, P) {
    const K = m.K; if (K.air) return this.soar(m, dt, P); const dx = P.pos.x - m.o.x, dz = P.pos.z - m.o.z, d = Math.hypot(dx, dz), alt = P.pos.y - m.y, to = Math.atan2(dx, dz), ang = wrap(to - m.yaw), live = P.hp > 0 && !(P.down > 0), A = K[m.act];
    switch (m.state) {
      case 'hunt': { m.clip = null; if (!(m.mad > 0)) { this.stroll(m, dt); break; } const my = this.duty === m; if (!my) { // chưa tới lượt: giữ khoảng cách, đi vòng quanh, luôn để mắt tới robot
            const r = K.size * 2 + 24; if (d > r + 16) this.walk(m, P.pos.x, P.pos.z, dt, d > 90 ? K.run : K.walk * 1.5); else if (d < r - 12 && K.legs === 2) this.walk(m, m.o.x - dx, m.o.z - dz, dt, K.walk); else { this.halt(m, dt); if (Math.abs(ang) > .35) this.face(m, to, dt, .8); } break; }
          const B = K.bite, T = K.tail; if (live && m.cd <= 0) {
            if (T && Math.abs(ang) > 1.7 && d < T.reach + 2 && alt < T.high) { this.windup(m, 'tail', T.t); break; } if (B.quake ? d < B.quake - 6 && alt < B.high + 6 : Math.abs(ang) < .5 && d < B.reach + 7 && alt < B.high) { this.windup(m, 'bite', B.t); break; } if (K.rush && m.cd2 <= 0 && d > 34 && d < 140 && Math.abs(ang) < .3 && alt < 15) { this.windup(m, 'charge', 1); break; } }
          const near = B.quake ? B.quake * .5 : B.reach - 2; if (d > near + 3) this.walk(m, P.pos.x, P.pos.z, dt, d > near + 14 ? K.run : K.walk, 1.2); else { this.halt(m, dt); this.face(m, to, dt, 1.1); } break; }
      case 'roar': { this.halt(m, dt); if (m.mad > 0) this.face(m, to, dt, .5); m.clip = 'Roar'; const C = m.b.act.Roar; if (!m.cried && m.t > .55) { m.cried = true; const near = m.p.distanceTo(P.pos); this.sound(K.call, m.head ?? m.p, 1.2); if (near < 160) this.fx.ring(P1.copy(m.head ?? m.p), 46, .9, [1.5, 1.4, 1.2]); } if (!C || m.t > C.d) { m.cried = false; this.set(m, 'hunt'); } break; }
      case 'wind': this.halt(m, dt); if (m.act === 'tail') this.face(m, to + Math.PI, dt, .5); else this.face(m, to, dt, 1.5); if (m.act === 'charge') { m.clip = 'Charge'; m.rate = .42; if (Math.random() < dt * 9) this.fx.dust(P1.set(m.o.x, m.y + 1, m.o.z), 4, 1, { up: 1.5, life: 1.6, a: .6 }); } else { m.clip = A.clip; m.at = A.up / FPS * Math.sin(Math.min(1, m.t / (m.wt * .82)) * Math.PI / 2); } if (m.t > m.wt) { this.set(m, m.act); m.cd = R(1.6, 2.8); m.cd2 = R(5, 8); if (m.act === 'charge') { m.to = clamp(d * 1.25 + 34, 60, 190); m.ran = 0; } else this.sound(m.act === 'tail' ? 'dao' : 'gru', m.p, .9); } break;
      case 'bite': case 'tail': { const f = A.up + m.t * FPS, left = (A.hit - f) / FPS; m.clip = A.clip; m.at = f / FPS; if (left > 0 && m.state === 'bite' && !A.quake) { const gap = d - A.reach; this.face(m, to, dt, .9); if (gap > 0) { const s = Math.min(gap / Math.max(left, .04), 55) * dt, x = m.o.x + Math.sin(m.yaw) * s, z = m.o.z + Math.cos(m.yaw) * s; if (this.city.walk(x, z, K.deep)) { m.o.x = x; m.o.z = z; } } }
        if (A.quake) { if (!m.done && f >= A.hit) this.stamp(m, P, A, d, alt); } else if (!m.done && f > A.hit - 3 && f < A.hit + 4 && this.touch(m, P, A.part, 1.6)) { m.done = true; if (m.state === 'bite') this.sound('bite', m.head, 1); P.hurt(K.dmg, m.p, m); } if (!m.hitS && f >= A.hit) { m.hitS = true; if (!m.done && m.state === 'bite' && !A.quake) this.sound('bite', m.head, .8); if (m.state === 'tail') this.props.blast(P1.copy(m.tip ?? m.p), 13, 22); }
        if (m.state !== 'daze' && f >= A.end) { m.hitS = false; this.stun(m, R(1, 1.3)); } break; }
      case 'charge': { m.clip = 'Charge'; m.rate = m.v / K.rush; m.v = Math.min(K.rush, m.v + 95 * dt); this.face(m, to, dt, d > 22 && Math.abs(ang) < .8 ? .4 : 0); const s = m.v * dt, x = m.o.x + Math.sin(m.yaw) * s, z = m.o.z + Math.cos(m.yaw) * s, hx = x + Math.sin(m.yaw) * 11, hz = z + Math.cos(m.yaw) * 11; m.ran += s; const wall = !this.city.walk(hx, hz, K.deep + 1) || !this.city.open(hx, hz, 2, K.deep + 1); if (wall) { const c = V(hx, this.city.base(hx, hz) + 5, hz); this.dest.blast(c, 9, { dir: V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), force: 24, props: false }); this.fx.dust(c, 9, 8, { up: 3, life: 3 }); this.sound('crash', c, 1); this.sound('thud', c, 1); m.v = 0; m.dz = Math.min(K.daze, m.dz + 60); this.stun(m, 2.6, true); break; } m.o.x = x; m.o.z = z;
        if ((m.tk = (m.tk ?? 0) - dt) < 0) { m.tk = .1; this.props.blast(P1.set(hx, m.y + 2, hz), 8, 22); } if (!m.done && m.cue && m.warnT < SOON - .5 && alt < 15 && this.touch(m, P, 'head', 2.4)) { // chưa báo đủ nửa giây thì chỉ sượt qua, không mất máu
           m.done = true; P.hurt(K.dmg * 1.15, m.p, m, true); } if (m.ran > m.to) { this.stun(m, 1.3); } break; }
      case 'daze': { m.clip = m.brk > 0 || m.sick && m.t < m.rt - .25 ? m.sick && m.t < .45 && !(m.brk > 0) ? 'Hurt' : 'Stun' : null; m.v = damp(m.v, 0, 4, dt); m.w = 0; if (m.kb) { const x = m.o.x + m.kb.x * dt, z = m.o.z + m.kb.z * dt; if (this.city.walk(x, z, K.deep + 1)) { m.o.x = x; m.o.z = z; } m.kb.multiplyScalar(Math.exp(-5 * dt)); if (m.kb.lengthSq() < 1) m.kb = null; } if (m.t > m.rt) this.set(m, 'hunt'); break; }
      case 'die': { m.clip = 'Die'; m.at = Math.min(m.b.act.Die.d - .001, m.t); m.v = 0; const c = (K.down ?? 30) / FPS; if (!m.fell && m.t > c) { m.fell = true; for (let i = 0; i < 5; i++) { const g = m.vol[Math.random() * m.vol.length | 0]; this.fx.dust(P1.set(g[0], m.y + 1, g[2]), 7, 3, { up: 1.5, life: 3.4 }); } this.sound('land', m.p, 1); this.sound('buoc', m.p, 1.2); this.props.blast(P1.copy(m.p), K.size, 12); } if (m.t > 15) m.o.y = m.sunk = (m.sunk ?? m.o.y) - dt * 2.4; if (m.t > 22) m.gone = true; break; }
    }
  }
  /** Khủng long cổ dài giậm hai chân trước: sóng đất lan ra, robot đứng dưới đất trong vùng thì dính, nhảy lên là thoát. */
  stamp(m, P, A, d, alt) { m.done = true; const p = V(m.o.x + Math.sin(m.yaw) * m.K.paw, 0, m.o.z + Math.cos(m.yaw) * m.K.paw); p.y = this.city.base(p.x, p.z); const e = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); this.fx.ring(p, A.quake * 1.2, .7, [10, 8, 5]); this.fx.ring(p, A.quake * .7, .45, [14, 10, 6]); this.fx.surge(p, 10, 16, .6); this.fx.crater(p.x, p.z, 17); this.sound('land', p, 1.2); this.sound('boom', p, .8); this.props.blast(p.clone().setY(p.y + 2), 22, 22); if (e < A.quake && alt < A.high) P.hurt(m.K.dmg * (1.1 - .5 * e / A.quake), p, m, true); }
  /** Bộ phận đang đánh có chạm người robot không. */
  touch(m, P, part, pad) { const x = P.pos.x, y = P.pos.y, z = P.pos.z; for (const g of m.vol) if (g[4] === part && Math.hypot(g[0] - x, clamp(g[1], y + 2, y + 15) - g[1], g[2] - z) < g[3] + 3 + pad) return true; return false; }

  // ---------------------------------------------------------------- khủng long bay
  /** Đường bổ nhào: từ chỗ đang bay, qua ngực robot đúng nửa đường, rồi vút lên phía bên kia. */
  fall0(m, P) { const t = P1.set(P.pos.x, P.pos.y + 9, P.pos.z), a = m.o, L = a.distanceTo(t), T = Math.max(1, 2 * L / 92); return { T, L }; }
  soar(m, dt, P) {
    const K = m.K, C = this.city, ground = C.top(m.o.x, m.o.z), live = P.hp > 0 && !(P.down > 0), d = m.o.distanceTo(P.pos);
    const fly = (x, y, z, v, k = 1) => { const a = Math.atan2(x - m.o.x, z - m.o.z), dy = clamp(wrap(a - m.yaw), -1, 1) * K.turn * k, h = Math.hypot(x - m.o.x, z - m.o.z); m.w = damp(m.w ?? 0, dy, 2.2, dt); m.yaw = wrap(m.yaw + m.w * dt); m.v = damp(m.v, v, 1.2, dt); m.vy = damp(m.vy, clamp((Math.max(y, ground + 26) - m.o.y) / Math.max(2, h / m.v), -16, 15), 1.6, dt); m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; m.o.y = Math.max(ground + 8, m.o.y + m.vy * dt); m.rol = damp(m.rol, clamp(-m.w * 1.05, -.95, .95), 4, dt); m.pit = damp(m.pit, clamp(-Math.atan2(m.vy, m.v), -.5, .6), 4, dt); };
    switch (m.state) {
      case 'hunt': { const my = this.duty === m, Z = C.info.vung?.[m.kind] ?? [[0, 0, 90, 150]]; m.home ??= Z.reduce((b, z) => Math.hypot(z[0] - m.o.x, z[1] - m.o.z) < Math.hypot(b[0] - m.o.x, b[1] - m.o.z) ? z : b); let [cx, cz, cy, cr] = m.home; cr = clamp(cr * .7, 55, 170); if (m.mad > 0) { cx = P.pos.x; cz = P.pos.z; cy = P.pos.y + 48; cr = 78; }
          const a = Math.atan2(m.o.x - cx, m.o.z - cz) + m.side * .7, flap = m.vy > 1.5 || m.v < 20 || Math.sin(m.t * .5 + m.lag) > .25; m.clip = flap ? 'Fly' : 'Glide'; if (my && live && m.cd <= 0 && m.mad > 0) { fly(P.pos.x, P.pos.y + 42, P.pos.z, K.run, 1.6); const ang = Math.abs(wrap(Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z) - m.yaw)); if (d > 42 && d < 130 && ang < .5) this.windup(m, 'dive', .9); } else fly(cx + Math.sin(a) * cr, cy + Math.sin(m.t * .3 + m.lag) * 8, cz + Math.cos(a) * cr, m.mad > 0 ? K.run * .85 : K.walk); if ((m.calmT -= dt) < 0) { m.calmT = R(14, 40); this.sound('screech', m.p, .7); } break; }
      case 'wind': fly(P.pos.x, Math.max(m.o.y, P.pos.y + 38), P.pos.z, 15, 2); m.clip = 'Fly'; m.rate = 1.5; if (m.t > m.wt) { const { T } = this.fall0(m, P); m.T = T; m.a = m.o.clone(); m.c = V(P.pos.x + P.vel.x * T * .25, P.pos.y + 8, P.pos.z + P.vel.z * T * .25); const f = V(m.c.x - m.a.x, 0, m.c.z - m.a.z).normalize(); m.e = m.c.clone().addScaledVector(f, 74); m.e.y = Math.max(m.c.y + 26, C.top(m.e.x, m.e.z) + 30); this.set(m, 'dive'); m.cd = R(4, 7); this.sound('dive', m.p, .9); this.sound('screech', m.p, 1); } break;
      case 'dive': { const u = Math.min(1, m.t / m.T); if (u < .3) m.c.lerp(P1.set(P.pos.x, P.pos.y + 8, P.pos.z), 1 - Math.exp(-7 * dt)); const b = P2.copy(m.c).multiplyScalar(2).addScaledVector(m.a, -.5).addScaledVector(m.e, -.5), q = P1.copy(m.a).multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(m.e, u * u); q.y = Math.max(q.y, C.top(q.x, q.z) + 5); const vx = q.x - m.o.x, vy = q.y - m.o.y, vz = q.z - m.o.z, h = Math.hypot(vx, vz); if (h > .01) m.yaw = Math.atan2(vx, vz); m.pit = damp(m.pit, clamp(-Math.atan2(vy, h), -.9, 1.1), 12, dt); m.rol = damp(m.rol, 0, 5, dt); m.v = Math.hypot(h, vy) / Math.max(dt, 1e-3); m.o.copy(q); m.clip = u < .36 ? 'Dive' : u < .62 ? 'Bite' : 'Fly'; m.rate = 1; if (m.clip === 'Bite') m.at = (u - .36) / .26 * m.b.act.Bite.d; if (!m.done && u > .36 && u < .66 && Math.hypot(P.pos.x - m.p.x, clamp(m.p.y, P.pos.y + 2, P.pos.y + 15) - m.p.y, P.pos.z - m.p.z) < 9.5) { m.done = true; P.hurt(K.dmg, m.p, m, true); } if (u >= 1) { m.v = K.run; m.vy = 9; this.set(m, 'hunt'); m.cd = R(4, 7); } break; }
      case 'daze': case 'die': { const die = m.state === 'die', f = ground; if (m.o.y > f + .1 && !m.land) { m.vy -= 42 * dt; m.o.y += m.vy * dt; m.v = damp(m.v, 0, 1, dt); m.o.x += Math.sin(m.yaw) * m.v * dt * .5; m.o.z += Math.cos(m.yaw) * m.v * dt * .5; m.rol = damp(m.rol, 0, 2, dt); m.pit = damp(m.pit, .35, 2, dt); m.clip = 'Hurt'; m.at = .25; m.rt = Math.max(m.rt ?? 0, m.t + 1.5); m.fallT = m.t; } else { if (!m.land) { m.land = true; m.o.y = f; this.fx.dust(P1.set(m.o.x, f + 1, m.o.z), 8, 9, { up: 3, life: 3 }); this.sound('thud', m.p, 1); this.sound('land', m.p, .6); m.vy = 0; m.v = 0; m.t0 = m.t; } m.pit = damp(m.pit, 0, 9, dt); m.rol = damp(m.rol, 0, 9, dt); m.clip = die ? 'Die' : 'Stun'; if (die) { m.at = Math.min(m.b.act.Die.d - .001, m.t - m.t0); if (m.t - m.t0 > 12) m.o.y -= dt * 1.6 * (m.t - m.t0 - 12); if (m.t - m.t0 > 17) m.gone = true; } } if (!die && m.land && m.t > m.rt) { m.land = false; this.set(m, 'lift'); m.v = 4; } break; }
      case 'lift': m.clip = 'Fly'; m.rate = 1.6; m.vy = damp(m.vy, 17, 1.6, dt); m.v = damp(m.v, 22, .9, dt); m.w = 0; m.o.y += m.vy * dt; m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; m.pit = damp(m.pit, -.35, 3, dt); if (m.o.y > ground + 34) this.set(m, 'hunt'); break;
    }
  }
  set(m, s) { if (m.K.boss) return this.boss.set(m, s); super.set(m, s); m.rate = 1; m.at = undefined; if (s === 'hunt') m.act = null; if (s !== 'bite' && s !== 'tail') m.hitS = false; if (s === 'hunt') m.chain = undefined; }
  /** Hết máu: đổ xuống, nằm đó một lúc rồi chìm vào đất. */
  fall(m) { m.brk = 0; m.mad = 0; m.kb = null; m.t0 = 0; m.land = m.K.air ? m.land : false; if (this.duty === m) this.duty = null; this.set(m, 'die'); this.sound(m.K.call, m.p, 1.1); this.fx.dust(m.p.clone(), 6, 5, { col: m.K.ich, life: 2, up: 3, a: .6 }); }

  // ---------------------------------------------------------------- dáng
  /** Đặt thân lên mặt đất: bốn chân thì nằm theo sườn dốc, hai chân thì chỉ ngả một phần. */
  move(m, dt) {
    const K = m.K, C = this.city; if (K.air) { m.y = C.base(m.o.x, m.o.z); return; } const s = Math.sin(m.yaw), c = Math.cos(m.yaw), L = K.size * .62, W = 3.4, h = (a, b) => C.base(m.o.x + s * a + c * b, m.o.z + c * a - s * b), f = h(L, 0), b = h(-L, 0), l = h(0, W), r = h(0, -W), k = K.legs === 4 ? 1 : .45, y = K.legs === 4 ? (f + b) / 2 * .5 + h(0, 0) * .5 : Math.min(h(0, 0), (l + r) / 2 + .2);
    m.y = dt > .5 ? y : damp(m.y, y, 14, dt); m.pit = damp(m.pit, clamp(-Math.atan2(f - b, 2 * L) * k, -.5, .5), 5, dt); m.rol = damp(m.rol, clamp(Math.atan2(l - r, 2 * W) * k * .6, -.25, .25) - clamp((m.w ?? 0) * m.v * .006, -.16, .16), 5, dt); m.o.y = m.sunk ?? m.y;
  }
  /** Một khung động tác. Con ở xa hoặc khuất thì vài khung mới tính một lần. */
  pose(m, dt, now = false) {
    const K = m.K, b = m.b, near = m.seen0 !== false; m.acc = (m.acc ?? 0) + dt; const gap = m.far > 420 ? 4 : !near && m.far > 110 ? 5 : m.far > 220 ? 2 : 1; if (!now && (this.tick + m.lag) % gap) return; dt = m.acc; m.acc = 0; this.move(m, dt);
    // chọn động tác nền theo tốc độ: đứng, đi, chạy
    const A = b.act, want = {}, v = m.v; if (m.clip && A[m.clip]) want[m.clip] = 1; else if (K.air) want.Fly = 1; else { const w = clamp(v / (K.walk * .35), 0, 1), r = clamp((v - K.walk * 1.5) / (K.walk * 1.1), 0, 1); want.Idle = 1 - w; want.Walk = w * (1 - r); want.Run = w * r; if (v < 1 && Math.abs(m.w ?? 0) > .12) { want.Idle = .3; want.Walk = .7; } }
    const quick = m.clip && /^(Bite\d?|Tail|Hurt|Die|Claw\d?|Slam|Leap|Spit|Rise|Cast|Wake)$/.test(m.clip) ? 16 : m.clip ? 8 : 6; let sum = 0; for (const n in A) { const a = A[n]; a.w = now ? want[n] ?? 0 : damp(a.w, want[n] ?? 0, quick, dt); if (a.w < .004) a.w = 0; sum += a.w; }
    for (const n in A) { const a = A[n]; if (!a.w) { if (a.a.enabled) { a.a.enabled = false; a.a.setEffectiveWeight(0); } if (!want[n]) a.fresh = true; continue; } const on = n === m.clip; if (on && a.fresh && !/^(Fly|Glide|Dive|Stun|Charge|Dash|Guard)$/.test(n)) a.t = 0; a.fresh = false; const was = a.t; if (on && m.at !== undefined) a.t = clamp(m.at, 0, a.d - 1e-3); else { const rate = on ? m.rate ?? 1 : n === 'Walk' ? clamp(v < 1 ? .55 : v / K.walk, .3, 2.2) : n === 'Run' ? clamp(v / K.run, .45, 1.3) : 1; a.t += dt * rate * (K.pace ?? 1); if (/^(Bite\d?|Tail|Roar|Hurt|Die|Claw\d?|Slam|Leap|Spit|Rise|Cast|Wake)$/.test(n)) a.t = Math.min(a.t, a.d - 1e-3); else a.t %= a.d; } a.a.enabled = true; a.a.paused = false; a.a.time = a.t; a.a.setEffectiveWeight(a.w / sum); if (a.w > .5 && K.steps?.[n]) for (const [f, s] of K.steps[n]) { const q = f / FPS % a.d; if (was <= a.t ? was < q && q <= a.t : q > was || q <= a.t) this.step(m, s, n); } }
    b.mixer.update(0); b.outer.position.copy(m.o); b.outer.rotation.set(m.pit, m.yaw, m.rol); b.outer.updateMatrixWorld(true); b.fx.value.x = m.flash;
    let bd = 1e9; const P = this.P?.pos; b.balls.forEach((q, i) => { const g = m.vol[i]; P2.copy(q.p).applyMatrix4(q.o.matrixWorld); g[0] = P2.x; g[1] = P2.y; g[2] = P2.z; if (q.tag === 'leg' || q.tag === 'wing' || q.r < 1.1) return; const d = P ? Math.hypot(P.x - g[0], (P.y + 9 - g[1]) * .8, P.z - g[2]) - g[3] + (q.tag === 'tail' ? 5 : 0) : i; if (d < bd) { bd = d; m.near = i; } });
    // điểm ngắm là phần thân gần robot nhất, trượt dần sang chỗ mới chứ không nhảy
    const g = m.vol[m.near ?? 0]; if (now) m.p.set(g[0], g[1], g[2]); else m.p.lerp(P2.set(g[0], g[1], g[2]), 1 - Math.exp(-14 * dt)); const hb = b.head ??= b.bone('head'); if (hb) hb.getWorldPosition(m.head ??= V()); const tb = b.tipB ??= b.balls.filter(q => q.tag === 'tail').at(-1)?.o; if (tb) tb.getWorldPosition(m.tip ??= V());
  }
  /** Bàn chân s vừa chạm đất. */
  step(m, s, n) { const d = m.p.distanceTo(this.P.pos); if (d > 260) return; const b = m.b.bone(s); if (!b) return; b.getWorldPosition(P1); const y = this.city.base(P1.x, P1.z), w = this.city.water(P1.x, P1.z), run = n !== 'Walk', big = m.K.heft > 20 ? 1.5 : 1; if (w !== null) this.P.splash?.(P1.setY(w + .4), run ? 1.1 : .7); else { this.fx.dust(P1.setY(y + .6), (run ? 3.6 : 2.4) * big, run ? 3 : 2, { up: 1, life: 1.9, a: .5 }); this.props.blast(P1, 4.5 * big, 9); } this.sound('buoc', P1, (run ? .55 : .32) * big); }
  draw(cam) {
    if (!this.pools) return; FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.boss.draw(cam, FR); for (const m of this.list) { if (m.K.boss) continue; const d = m.far = Math.max(0, m.p.distanceTo(cam.position) - m.K.size), see = m.seen0 = d < 60 || FR.intersectsSphere(SPH.set(m.p, m.K.size * 3.2)), b = m.b; b.outer.visible = see && !m.gone; const lod = d > 120 && b.lod; b.mesh.visible = !lod; if (b.lod) b.lod.visible = !!lod; }
    for (const k in this.stock) for (const b of this.stock[k]) if (b.outer.parent) { if (this.models[k].ready) { b.outer.removeFromParent(); b.mesh.visible = true; } else b.outer.position.set(0, -400, 0); }
  }
}
