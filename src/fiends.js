// Quái của Vương Quốc Hắc Ám: Chiến Binh Orc húc sừng, Long Nhân chém liền ba nhát, Ma Tướng cầm đại kiếm gọi gai lửa, Quỷ Đá hoá tượng trên mái nhà, Tử Thần gọi hồn lửa. Boss là Hắc Long (wyrm.js).
// Cách ra đòn (áp sát, co người, vung đúng tầm, nối nhát) dùng chung với titans.js; sinh ra, nguôi giận, đi dạo trong vùng của mình thì như khủng long ở dinos.js.
// Chúng không tự tìm robot từ xa. Lọt vào tầm mắt thì cả nhóm vây lại, nhưng mỗi lúc chỉ một con đánh.
// Mốc khung và tốc độ bước đọc từ data/ma.json (blender/scripts/ma/gop_so.py gộp lại).
import * as THREE from 'three';
import { KINDS, Mobs } from './mobs.js';
import { Dinos } from './dinos.js';
import { Aliens } from './aliens.js';
import { Titans, CALM } from './titans.js';
import { Wyrm } from './wyrm.js';
import { glb } from './load.js';
import { LIMB, tipOf } from './strike.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = a => a[Math.random() * a.length | 0], FPS = 30;
const P1 = V(), P2 = V(), P3 = V(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), S1 = V(), M4 = new THREE.Matrix4(), UP = V(0, 1, 0);

// see: robot lại gần ngần này mét thì nó vào đánh. n: số con theo mức đồ hoạ thấp, vừa, cao. arc: vệt gió theo vũ khí rộng bao nhiêu. ghost: trôi xuyên qua nhà. Các số khác như ở titans.js
const BODY = { r: 5, s: [1, 1], h: 0, ich: [.20, .17, .16], glow: [26, 12, 5], deep: 6, steps: {}, legs: 2, call: 'gam_quy', down: 40, paw: 13, see: 82 };
const A0 = (clip, o) => ({ clip, up: 14, hit: 19, end: 40, reach: 18, high: 20, t: .78, ...o });
export const FIEND = {
  ma_orc: { ...BODY, name: 'Chiến Binh Orc', tall: 24, hp: 2600, daze: 250, brk: 5.5, links: 2, dmg: 11, pt: 5200, walk: 9, run: 30, rush: 46, turn: 1.7, heft: 9, size: 8, n: [2, 3, 3], call: 'gam_ba', moves: ['charge', 'slam', 'claw'],
    claw: A0('Claw', { then: 'claw2' }), claw2: A0('Claw2', { t: .64, then: 'slam' }), slam: A0('Slam', { high: 8, t: .82, quake: 30, red: true }), charge: A0('Gear', { min: 40, max: 130, high: 15, t: .85, red: true }) },
  ma_longnhan: { ...BODY, name: 'Long Nhân', tall: 24, hp: 1900, daze: 190, brk: 5, links: 1, dmg: 9, pt: 4200, walk: 11, run: 40, turn: 2.2, heft: 6, size: 8, arc: 2.2, n: [1, 2, 3], call: 'rit_titan', ich: [.22, .24, .17], glow: [30, 14, 4], moves: ['leap', 'claw'],
    claw: A0('Claw', { t: .72, then: 'claw2' }), claw2: A0('Claw2', { t: .62, then: 'claw3' }), claw3: A0('Claw3', { t: .64, high: 15 }), leap: A0('Leap', { roi: 19, cham: 36, end: 52, min: 34, max: 92, high: 50, t: .74, red: true }) },
  ma_tuong: { ...BODY, r: 6, name: 'Ma Tướng', tall: 36, hp: 7000, daze: 420, brk: 7, links: 3, dmg: 15, pt: 12000, see: 100, walk: 9, run: 28, turn: 1.35, heft: 18, size: 11, arc: 3.4, root: 'weapon_R', n: [1, 1, 2], call: 'gam_titan', ich: [.14, .13, .14], glow: [36, 20, 5], down: 48, moves: ['spike', 'slam', 'claw'],
    claw: A0('Claw', { t: .82, high: 24, then: 'claw2', reach: 28 }), claw2: A0('Claw2', { t: .68, high: 24, then: 'slam', reach: 28 }), slam: A0('Slam', { high: 9, t: .88, quake: 36, red: true }), spike: A0('Spike', { min: 34, max: 130, high: 130, t: .8, red: true }) },
  ma_quyda: { ...BODY, r: 4.5, name: 'Quỷ Đá', tall: 18, hp: 1100, daze: 130, brk: 4, links: 1, dmg: 9, pt: 3200, see: 78, walk: 28, run: 44, turn: 1.15, heft: 2.4, size: 10, legs: 0, deep: 0, air: true, n: [2, 3, 4], call: 'rit', ich: [.36, .35, .37], glow: [30, 13, 4], moves: [], spit: { clip: 'Spit', up: 10, hit: 14, end: 26, n: 3, t: .85, red: true } },
  ma_tuthan: { ...BODY, name: 'Tử Thần', tall: 32, hp: 2500, daze: 240, brk: 5, links: 2, dmg: 12, pt: 6500, see: 92, walk: 10, run: 32, turn: 1.9, heft: 5, size: 8, arc: 2.8, ghost: true, legs: 0, n: [1, 1, 2], call: 'gam_ma', ich: [.10, .15, .20], glow: [5, 24, 36], moves: ['cast', 'claw'],
    claw: A0('Claw', { t: .8, high: 24, then: 'claw2', reach: 24 }), claw2: A0('Claw2', { t: .66, high: 24, then: 'claw3', reach: 24 }), claw3: A0('Claw3', { t: .7, high: 22, reach: 24 }), cast: A0('Cast', { min: 34, max: 125, high: 120, t: .85, n: 3, red: true }) },
};
Object.assign(KINDS, FIEND);
export const BREEDS = Object.keys(FIEND);
const ORDER = ['ma_orc', 'ma_longnhan', 'ma_tuthan', 'ma_quyda', 'ma_tuong'];
const BUSY = /^(wind|bite|claw[23]?|slam|tail|leap|spit|dive|charge|spike|cast|fire|gust|orbs|strafe|swoop)$/, STORMY = /^(wind|fire|gust|orbs|strafe|swoop)$/, RIM = .30, LULL = 7, SOUL = 64, LAND = /thap|lau|tho|canh|coi|nha_k/;   // SOUL: hồn lửa bay nhanh bao nhiêu m/s; LAND: nóc nhà nào Quỷ Đá hay đậu

export class Fiends extends Titans {
  constructor(g) { super(g); this.beat = CALM; this.boss = new Wyrm(this); this.begun = true; this.waves = []; this.calls = []; this.sum = [1]; this.pools = this.models; this.shard = 'manh_da_a'; this.souls = []; this.gust.mesh.material.uniforms.col.value.set(.62, .60, .72); this.casts = {}; }
  get breeds() { return BREEDS; }
  get stage() { return { ma_orc: [[-.42, 118, 1.1], [.30, 126, -.9]], ma_longnhan: [[.16, 122, -1.2]], ma_tuthan: [[-.22, 150, .5]], ma_tuong: [[.03, 210, .2]] }; }
  get done() { return 0; }
  /** Rồng trước, vì vừa vào trận là nó đã ở trên trời; rồi từng loài, con nào xong thì ra con đó. */
  async fetch(warm) {
    const num = await fetch('data/ma.json').then(r => r.json()).catch(e => { console.warn('Không nạp được số đo quái', e); return {}; }); glb('data/ma_phu.bin', 'low').then(async g => { this.props.adopt(g); this.pieces(g); await warm(); }).catch(e => console.warn('Không nạp được đồ của quái', e));
    try { this.boss.adopt(await glb('data/rong.bin', 'low')); await warm(); this.boss.ready = true; } catch (e) { console.warn('Không nạp được rồng', e); }
    for (const k of ORDER) try {
      const K = KINDS[k], J = num[k] ?? {}; this.learn(k, await glb(`data/${k}.bin`, 'low')); const M = this.models[k], has = c => !!M.clips[c]; if (k === 'ma_longnhan') { const t = M.balls.filter(q => q.tag === 'tail').at(-1); LIMB[k].claw3 = t ? { tip: t.b, far: true, lean: .12 } : undefined; }
      this.fit(K, J, M); if (K.cast && J.Cast) Object.assign(K.cast, { up: J.Cast.up, hit: J.Cast.hit, end: J.Cast.het }); if (K.spit && J.Spit) Object.assign(K.spit, { up: J.Spit.up, hit: J.Spit.hit, end: J.Spit.het }); K.wake = J.Wake?.het; K.soar = J.Wake?.roi ? J.Wake.roi / J.Wake.het : .8; K.home = K.root; this.span0(k); for (const n of ['claw', 'claw2', 'claw3']) if (K[n]) { K[n].go ??= K[n].reach; K[n].off ??= 0; K[n].ty ??= 9; }
      await warm(); const need = K.air ? ['Fly', 'Dive', 'Bite', 'Spit', 'Hurt', 'Stun', 'Die'] : ['Idle', 'Walk', 'Die', 'Roar', 'Rise', 'Hurt', 'Stun'], lack = need.filter(c => !has(c)); if (lack.length) console.warn(k + ' thiếu động tác ' + lack.join(', ')); if (need.slice(0, K.air ? 7 : 3).some(c => !has(c))) throw new Error('chưa đủ động tác để ra trận'); M.ready = true;
    } catch (e) { console.warn('Không nạp được ' + k, e); } this.full = true;
  }
  /** Viền sáng mảnh theo màu riêng, mắt và khe nung sáng hơn: trời tối, đứng xa vẫn nhận ra con nào. */
  body0(kind) { const b = Dinos.prototype.body0.call(this, kind), c = KINDS[kind].glow, n = Math.max(...c); b.fx.value.set(0, ...c.map(x => (x / n + .15) * RIM)); b.outer.traverse(q => { if (q.isMesh && q.material.emissiveMap) { q.material.emissiveIntensity *= 2; (b.vein ??= []).push([q.material, q.material.emissiveIntensity]); } }); return b; }
  /** Đầu lâu lửa và tảng đá nung bay giữa trời: mỗi thứ một lượt vẽ cho mọi quả. */
  pieces(g) {
    for (const [n, k] of [['hon_lua', [2.2, 3.1, 4.6]], ['da_lua', [1.5, 1.2, 1]]]) { const q = g.scene.getObjectByName(n); if (!q?.geometry) continue; const m = new THREE.InstancedMesh(q.geometry, new THREE.MeshBasicMaterial({ vertexColors: !!q.geometry.attributes.color, color: new THREE.Color(...k) }), 16); m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); this.casts[n] = m; }
  }

  // ---------------------------------------------------------------- sinh ra, chỗ ở
  director(dt, P) { const B = this.boss; if (this.title && B.ready && !B.m) B.make(); Dinos.prototype.director.call(this, dt, P); }
  greet(k) { return Dinos.prototype.greet.call(this, k); }
  spawn(kind, x, z) { const m = this.raise(kind, x, z); Object.assign(m, { lost: 0, pep: R(.92, 1.06), ghost: false, bare: false, cd: R(.5, 1.4), cd2: R(1, 3) }); if (m.K.air) this.roost(m, x, z); return m; }
  lair(k, P, far) { if (!KINDS[k].air) return super.lair(k, P, far); const L = this.perches.filter(q => !q.h.it.gone && !this.list.some(m => m.spot === q) && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > Math.max(far, 95)).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z)); const q = L[Math.random() * Math.min(L.length, far ? 14 : 5) | 0]; return q ? [q.x, q.z] : null; }
  /** Những nóc nhà Quỷ Đá đậu được: tháp, nhà thờ, tường lâu đài; không đủ thì mái nhà cao. */
  get perches() {
    if (this.tops) return this.tops; const H = this.city.houses ?? [], L = H.filter(h => LAND.test(h.name)), use = L.length > 5 ? L : [...H].sort((a, b) => b.h - a.h).slice(0, 40); if (!use.length) return [];
    return this.tops = use.map(h => { let u = 0, v = 0, y = h.h; if (h.tiers) { const top = g => g.hi || g.lo, hid = g => h.tiers.some(t => t !== g && top(t) > top(g) && Math.abs(t.u - g.u) < t.hx && Math.abs(t.v - g.v) < t.hz), g = h.tiers.filter(g => !g.hi && g.lo > 12 && Math.min(g.hx, g.hz) > 3 && !hid(g)).sort((a, b) => b.lo - a.lo)[0] ?? h.tiers.reduce((a, b) => top(b) > top(a) ? b : a); u = g.u; v = g.v; y = g.hi ? g.hi - .9 : g.lo; /* sân phẳng trống trên đầu thì đậu ở đó; không có thì bám lên đỉnh chóp */ } return { h, x: h.x + u * h.c + v * h.s, z: h.z - u * h.s + v * h.c, y: h.y + y }; }).filter(q => q.y - this.city.base(q.x, q.z) < 92);   // đỉnh tháp cao quá thì người chơi không thấy nó
  }
  roost(m, x, z) { const q = this.perches.reduce((b, q) => !b || Math.hypot(q.x - x, q.z - z) < Math.hypot(b.x - x, b.z - z) ? q : b, null); m.spot = q; if (!q) { m.home = [x, z, m.y + 70, 120]; return; } m.o.set(q.x, q.y, q.z); m.home = [q.x, q.z, q.y + 30, 90]; this.set(m, 'perch'); this.pose(m, .01, true); }
  tour(dt, P) { this.P = P; this.tick++; this.title = true; this.director(dt, P); for (const m of this.list) { m.t += dt; if (m.K.boss) { this.boss.think(m, dt, P); continue; } this.think(m, dt, P); this.pose(m, dt); } }
  update(dt, P, on) { if (this.title) { this.boss.enter(); this.lull = LULL; } this.lull -= dt; super.update(dt, P, on); this.haunt(dt, P); }

  /** Gọi sét đánh xuống p. */
  thunder(p, w) { const c = this.P?.camera; if (c) this.city.storm?.bolt(p, this.fx, c, w); }

  // ---------------------------------------------------------------- để ý, chia lượt
  mood(m, dt, P) {
    if (m.K.boss) return this.boss.mood(m, dt, P); if (this.lull > 0 && this.time - m.hurt > 8) { m.mad = 0; m.bore = Math.max(m.bore, this.lull + 1 + m.lag); return; }   // vừa ra sân: quái để yên cho người chơi nhìn quanh, trừ con bị bắn trước
    const K = m.K, was = m.mad > 0, d = m.p.distanceTo(P.pos); if (this.boss.m?.mad > 0 && this.time - m.hurt > 8 && d > 46) m.bore = Math.max(m.bore, 1);   // rồng đang đánh thì chỉ những con đã ở sát robot mới đánh tiếp
    if (K.air) { m.bore = Math.max(0, m.bore - dt); if (!m.bore && d < K.see && /hunt|perch|home/.test(m.state) && !(P.down > 0)) this.rile(m, 4); else if (m.mad > 0) m.mad -= dt * (P.down > 0 || d > 150 ? 4 : 1); return; }
    Mobs.prototype.mood.call(this, m, dt, P); if (!was && m.mad > 0 && m.state === 'hunt' && m.t > .5 && this.time - (m.cry ?? -99) > 22 && this.time - (this.yell ?? -9) > 3) { m.cry = this.yell = this.time; this.set(m, 'roar'); m.mad = Math.max(m.mad, 6); }
  }
  turn(dt, P) {
    this.rest -= dt; const B = this.boss.m, d = this.duty; if (B?.hp > 0 && STORMY.test(B.state)) { this.duty = null; return; } if (d) { if (d.hp <= 0 || d.gone || d.state !== 'hunt' || !(d.mad > 0) || P.down > 0) this.duty = null; else if ((this.dutyT -= dt) < 0) { d.cd = R(.8, 1.6); this.duty = null; } }
    if (this.duty || this.rest > 0 || P.down > 0 || this.list.some(m => m.hp > 0 && BUSY.test(m.state) && !(m.state === 'leap' && m.act === 'hop'))) return; const l = P.look(P3), h = Math.hypot(l.x, l.z) || 1; let b = null, bs = 1e9;
    for (const m of this.list) { if (m.hp <= 0 || m.state !== 'hunt' || m.cd > 0 || !(m.mad > 0) || !this.can(m, P.pos.y - m.y)) continue; const x = m.p.x - P.pos.x, z = m.p.z - P.pos.z, q = Math.hypot(x, z); if (q > (m.K.boss ? 360 : 150)) continue; const s = q + ((x * l.x + z * l.z) / (h * (q || 1)) < .35 ? 45 : 0) + Math.random() * 30 - (m.K.boss ? 130 : 0) + (this.last === m ? 60 : 0); if (s < bs) { bs = s; b = m; } } if (b) { this.duty = this.last = b; this.dutyT = b.K.boss ? 4 : 6; }
  }
  can(m, alt) { return m.K.boss ? alt < 150 : m.K.air ? alt < 170 : super.can(m, alt); }
  fierce(m) { return m.K.boss ? Dinos.prototype.fierce.call(this, m) : super.fierce(m); }
  from(m) {
    if (m.K.boss) return this.boss.from(m); if (m.K.air) return m.head ?? m.p; const b = m.b.bone({ charge: 'head', cast: 'hand_L', slam: m.K.root ?? 'hand_R', spike: 'weapon_R', claw2: m.kind === 'ma_orc' ? 'hand_L' : 'hand_R' }[m.act] ?? 'hand_R'), q = (m.cueAt ??= V()); if (b) b.getWorldPosition(q); else q.copy(m.head ?? m.p); const P = this.P.pos, d = Math.hypot(q.x - P.x, q.z - P.z); q.y = Math.min(q.y, P.y + 12 + d * .34); return q;
  }
  eta(m, P) {
    if (m.hp <= 0) return 9; if (m.K.boss) return m.et; if (m.K.air) return Aliens.prototype.eta.call(this, m, P); const wind = m.state === 'wind', a = wind ? m.act : m.state; let t = 9; for (const s of this.souls) if (s.m === m && !s.v.hit) t = Math.min(t, Math.max(0, s.p.distanceTo(P1.set(P.pos.x, P.pos.y + 8, P.pos.z)) - 6) / SOUL); if (t < 9) return t;
    if (a !== 'cast') return super.eta(m, P); if (!wind && m.hitS) return 9; const A = m.K.cast; return (wind ? Math.max(0, m.wt - m.t) : 0) + Math.max(0, (A.hit - A.up) / FPS - (wind ? 0 : m.t)) + Math.max(0, m.p.distanceTo(P.pos) - 12) / SOUL;
  }
  /** Đánh xong một lượt thì hở ra hơn một giây, và cả đàn nghỉ đủ lâu để người chơi đánh trả. */
  stun(m, t, hurt = false) { if (!hurt && /^(claw[23]?|slam|spike|leap|charge|cast)$/.test(m.state)) { t = Math.max(t, R(1.1, 1.4)); super.stun(m, t, hurt); this.breathe(t + R(1.1, 1.9)); return; } super.stun(m, t, hurt); }
  damage(m, dmg, dir, push, o = {}) { Mobs.prototype.damage.call(this, m, dmg, dir, push, o); }
  windup(m, act, t, calm = 1) { super.windup(m, act, t, calm); if (calm) { this.breathe(t + R(.8, 1.3)); if (this.time - m.hurt > 8) { m.bore = t + R(10, 16); m.mad = Math.min(m.mad, t + 2.6); } /* chưa bị đánh thì ra một lượt đòn rồi bỏ đi */ } if (m.kind === 'ma_tuthan') this.sound('gam_ma', m.p, .5); }
  choose(m, d, ang, alt) { const A = m.K.cast; if (A && this.models[m.kind].clips.Cast && m.cd2 <= 0 && d > A.min && d < A.max && Math.abs(ang) < .7 && (alt > 18 || d > 60 || Math.random() < .4)) return 'cast'; return super.choose(m, d, ang, alt); }

  // ---------------------------------------------------------------- mỗi con
  think(m, dt, P) {
    const K = m.K; if (m.spent) m.chain = false; /* bị né đúng lúc thì đứt chuỗi đòn, hở ra cho người chơi phản kích */ if (K.air) return this.wing(m, dt, P); if (m.state === 'hunt' && !(m.mad > 0)) { m.clip = null; m.dash = false; this.stroll(m, dt); } else if (m.state === 'cast') this.cast(m, dt, P); else { if (K.ghost) m.crT = 9; /* hồn ma trôi xuyên qua nhà, không xéo đổ */ super.think(m, dt, P); }
    if (K.ghost && m.hp > 0 && (m.fogT = (m.fogT ?? 0) - dt) < 0) { m.fogT = m.v > 14 ? .07 : .22; this.fx.add(0, P1.set(m.o.x + R(-4, 4), m.y + R(.5, 3), m.o.z + R(-4, 4)), V(R(-2, 2), R(.5, 2), R(-2, 2)), R(1.4, 2.4), 3, R(7, 10), [.15, .20, .26], { g: .4, drag: 1, a: .42 }); }
  }
  /** Chưa giận thì thong thả tránh nhà mà đi; đang đánh thì đường nào gần là đi. */
  walk(m, x, z, dt, v, turn = 1) { if (m.mad > 0 || m.state !== 'hunt') super.walk(m, x, z, dt, v, turn); else Dinos.prototype.walk.call(this, m, x, z, dt, v, turn); }
  cast(m, dt, P) {
    const A = m.K.cast, f = A.up + m.t * FPS, to = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); m.clip = A.clip; m.at = f / FPS; this.halt(m, dt); this.face(m, to, dt, .7);
    if (!m.hitS && f >= A.hit) { m.hitS = true; const h = m.b.bone('hand_L')?.getWorldPosition(V()) ?? m.p.clone(), v = { hit: false }; h.y += 2; for (let i = 0; i < A.n; i++) { const a = to + (i - (A.n - 1) / 2) * .62; this.souls.push({ m, v, p: h.clone(), d: V(Math.sin(a), .22, Math.cos(a)).normalize(), t: 0, lag: i * .09, s: R(.9, 1.15) }); } this.fx.add(3, h, V(), .25, 8, 15, m.K.glow); this.fx.flash(h, [.3, .8, 1], 4000, .3); this.sound('gam_ma', h, .9); m.cd2 = R(5, 8); } if (f >= A.end) { m.hitS = false; this.stun(m, R(.7, 1)); }
  }
  /** Hồn lửa: bay chậm lại một nhịp rồi đuổi theo robot, sát người thì thôi bẻ hướng nên né ngang là thoát. */
  haunt(dt, P) {
    const M = this.casts.hon_lua; let n = 0; for (let i = this.souls.length - 1; i >= 0; i--) {
      const s = this.souls[i], g = s.m.K.glow; s.t += dt; if ((s.lag -= dt) > 0) continue; const to = P1.set(P.pos.x, P.pos.y + 8, P.pos.z).sub(s.p), L = to.length(); if (L > 17 && !s.v.hit && P.hp > 0) { to.divideScalar(L || 1); const k = Math.min(1, 2.6 * dt / Math.max(.05, s.d.angleTo(to))); s.d.lerp(to, k).normalize(); } s.p.addScaledVector(s.d, SOUL * dt);
      this.fx.add(3, s.p, V(), .08, 5.5, 4, g.map(x => x * .32)); if (Math.random() < dt * 45) this.fx.add(1.25, s.p, P2.copy(s.d).multiplyScalar(SOUL * .3).add(P3.set(R(-3, 3), R(0, 5), R(-3, 3))).clone(), R(.3, .55), 3.4, 1, [.05, .08, .1], { drag: 1.5, spin: R(-2, 2) });
      const hit = P.hp > 0 && !(P.down > 0) && !s.v.hit && Math.hypot(P.pos.x - s.p.x, clamp(s.p.y, P.pos.y + 2, P.pos.y + 15) - s.p.y, P.pos.z - s.p.z) < 6.2, end = hit || s.t > 3.6 || s.p.y < this.city.base(s.p.x, s.p.z) + .5 || this.city.cellAt(s.p.x, s.p.y, s.p.z); if (hit) { s.v.hit = true; P.hurt(s.m.K.dmg, s.p.clone(), s.m, true); }
      if (end) { this.fx.add(3, s.p, V(), .22, 10, 17, g); this.fx.sparks(s.p, 8, 22, g); this.sound('splat', s.p, .6); this.souls.splice(i, 1); continue; } if (M && n < 16) M.setMatrixAt(n++, M4.compose(s.p, Q1.setFromEuler(E1.set(-Math.asin(s.d.y), Math.atan2(s.d.x, s.d.z), Math.sin(s.t * 9) * .25, 'YXZ')), S1.setScalar(s.s * 2)));
    } if (M) { M.count = n; M.visible = n > 0; M.instanceMatrix.needsUpdate = true; } const D = this.casts.da_lua; if (D) { n = 0; for (const s of this.shots) if (s.m.K.air && n < 16) D.setMatrixAt(n++, M4.compose(s.p, Q1.setFromEuler(E1.set(s.t * 7, s.t * 5, 0)), S1.setScalar(1.5))); D.count = n; D.visible = n > 0; D.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- Quỷ Đá
  /** Ngồi hoá đá trên nóc; robot lại gần thì đá nứt ra, giũ cánh bay lên. Nguôi rồi thì bay về đậu lại. */
  wing(m, dt, P) {
    const q = m.spot, K = m.K, lit = m.state === 'perch' ? .03 : m.state === 'wake' ? THREE.MathUtils.smoothstep(m.t * FPS / (K.wake ?? 30), 0, 1) : 1; m.vein = damp(m.vein ?? lit, lit, 5, dt); for (const [o, i] of m.b.vein ?? []) o.emissiveIntensity = i * m.vein;   // đang hoá đá thì khe nứt tắt, tỉnh dậy mới cháy lên
    switch (m.state) {
      case 'perch': m.clip = this.models[m.kind].clips.Perch ? 'Perch' : 'Glide'; m.v = m.vy = m.w = 0; m.pit = m.rol = 0; if (q) m.o.set(q.x, q.y, q.z); if (q?.h.it.gone || m.mad > 0 && m.t > .4 + m.lag * .25) { this.set(m, 'wake'); m.hitS = false; this.sound('crack', m.o, 1); } return;
      case 'wake': { const c = m.b.act.Wake, T = c ? (K.wake ?? c.d * FPS) / FPS : .5; m.clip = c ? 'Wake' : 'Fly'; m.at = Math.min(m.t, T); if (!m.hitS && m.t > T * .3) { m.hitS = true; this.crumble(m, 7); this.sound(K.call, m.head ?? m.o, .9); } if (m.t > T * (K.soar ?? .8)) { m.vy = damp(m.vy, 16, 6, dt); m.o.y += m.vy * dt; } if (m.t >= T) { m.v = 14; m.cd = R(.6, 1.4); this.set(m, 'hunt'); } return; }
      case 'home': { if (!q || q.h.it.gone || m.mad > 0) { this.set(m, 'hunt'); return; } const dx = q.x - m.o.x, dz = q.z - m.o.z, h = Math.hypot(dx, dz), dy = q.y + Math.min(26, h * .35) - m.o.y; if (h < 5 && Math.abs(q.y - m.o.y) < 4) { this.set(m, 'perch'); m.yaw = Math.atan2(P.pos.x - m.o.x, P.pos.z - m.o.z); this.sound('thud', m.o, .6); this.crumble(m, 2); return; } m.v = damp(m.v, clamp(h * .6 + 4, 5, 30), 1.6, dt); const a = wrap(Math.atan2(dx, dz) - m.yaw); m.w = damp(m.w ?? 0, clamp(a * 1.6, -1.4, 1.4) * (h < 25 ? 1.8 : 1), 3, dt); m.yaw = wrap(m.yaw + m.w * dt); m.vy = damp(m.vy, clamp(dy * 1.2, -14, 14), 2.4, dt); const s = h < 18 ? Math.min(1, m.v * dt / (h || 1)) : 0; if (s) { m.o.x += dx * s; m.o.z += dz * s; } else { m.o.x += Math.sin(m.yaw) * m.v * dt; m.o.z += Math.cos(m.yaw) * m.v * dt; } m.o.y += m.vy * dt; m.rol = damp(m.rol, clamp(-m.w * .5, -.6, .6), 4, dt); m.pit = damp(m.pit, h < 25 ? -.3 : 0, 3, dt); m.clip = 'Fly'; m.rate = h < 40 ? 1.3 : 1; return; }
      case 'hunt': if (!(m.mad > 0) && m.t > 5 && q && !q.h.it.gone) { this.set(m, 'home'); return; }
    } Aliens.prototype.soar.call(this, m, dt, P);
  }
  /** Mảnh đá văng ra quanh thân. */
  crumble(m, n) { for (let i = 0; i < n; i++) { const g = pick(m.vol); this.props.body(pick(['manh_da_a', 'manh_da_b']), P1.set(g[0], g[1], g[2]), V(R(-12, 12), R(3, 16), R(-12, 12)), null, R(.6, 1.2), 6, { life: R(4, 9) }); } this.fx.dust(m.p.clone(), 5, 4, { up: 1, life: 2.2, col: [.38, .37, .39], a: .6 }); }

  // ---------------------------------------------------------------- chết, trồi lên
  fall(m) { super.fall(m); if (m.K.air) this.crumble(m, 9); m.mad = 0; }
  crush(m) { if (!m.K.ghost) super.crush(m); }
  /** Thay hơi nước trắng của titan bằng khói đen tím. */
  steam(p, r, n, up = 14, a = .55, life = 1) { const fx = this.fx, q = V(); n = fx.thin(n); for (let i = 0; i < n; i++) { const u = R(0, 6.28), d = Math.sqrt(Math.random()) * r, c = R(.8, 1.2); q.set(p.x + Math.cos(u) * d, p.y + R(0, r * .6), p.z + Math.sin(u) * d); fx.add(0, q, V(Math.cos(u) * r * .3, up * R(.35, .8), Math.sin(u) * r * .3), R(2, 3.8) * life, r * .5, r * R(1.3, 2.1), [.115 * c, .10 * c, .15 * c], { g: R(.5, 3), drag: 1, spin: R(-.2, .2), a: fx.thick(a * .9) }); } }
  /** Xác tan dần thành tro và đốm sáng theo màu của nó. */
  vapour(m, dt) { super.vapour(m, dt); if (m.t > .8 && m.t < 9 && Math.random() < dt * 16) { const g = pick(m.vol); this.fx.add(2, P1.set(g[0], g[1] + g[3] * .5, g[2]), V(R(-3, 3), R(4, 12), R(-3, 3)), R(.9, 1.8), .35, .08, m.K.glow, { g: -4, a: 0 }); } }
  erupt(m) { this.set(m, 'rise'); m.clip = 'Rise'; m.at = 0; m.burst0 = false; this.steam(m.o, 8, 8, 12); this.sound('rumble', m.o, .9); this.pose(m, .01, true); }
}
