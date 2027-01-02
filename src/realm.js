// Vương Quốc Hắc Ám: bản đồ thứ năm. Lâu đài cổ trên mỏm đá, phố và làng trung cổ dưới chân, mây đen sét đánh.
// Nhà cửa, sập đổ, đứng lên mái, va chạm dùng lại của Thành Tường (town.js); đất, sông dùng của đảo (island.js). Ở đây là những thứ chỉ vương quốc có: lửa trong chậu và đuốc, ma trơi, ánh lửa hắt xuống đất, sương thấp, sét.
import * as THREE from 'three';
import { G, HALF } from './material.js';
import { ROCK } from './island.js';
import { Town } from './town.js';
import { Planet } from './planet.js';
import { Storm, NOISE3 } from './storm.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, pick = a => a[Math.random() * a.length | 0], P0 = V(), P1 = V(), GN = 512;
// vật chắn đường: [phần bán kính hộp, chịu mấy cú mới vỡ, bán kính thân cây]
Object.assign(ROCK, { da_dung: [.82, 5], tuong_da: [.7, 3], gieng: [.85, 2], cay_kho_a: [0, 0, 1.1], cay_kho_b: [0, 0, 1.2], cay_kho_c: [0, 0, 1.4], cay_thong: [0, 0, 1], cay_ma: [0, 0, 3.4] });
// sắc tường và mái: lạnh, bẩn, lệch nhau đủ để hai nhà cạnh nhau không giống nhau
const TINT = [[1, 1, 1], [.86, .90, 1.02], [1.08, .98, .86], [.78, .80, .84], [1, .88, .80], [.90, .98, .90]].map(c => new THREE.Color(...c)), WARM = [1, .46, .13], COLD = [.10, .62, .52];

/** Lửa chậu, đuốc và đốm ma trơi: một lượt vẽ cho cả bản đồ, chuyển động tính hết trên card đồ hoạ. p: chỗ và cỡ; k: loại (0 ngọn lửa, 1 quầng quanh nó, 2 ma trơi) và số ngẫu nhiên riêng. */
class Lights {
  constructor(fx, n) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.p = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.k = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('p', this.p); g.setAttribute('k', this.k); g.instanceCount = 0; this.i = 0; this.max = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...fx.uni, tick: G.time },
      vertexShader: `attribute vec4 p; attribute vec2 k; uniform float tick; varying vec2 u, c; varying float z; void main(){ u = position.xy; c = k; vec3 o = p.xyz; float s = p.w; if (s <= 0.){ gl_Position = vec4(2., 2., 2., 1.); return; }
        if (k.x > 1.5){ float q = k.y * 97.; o += vec3(sin(tick * .31 + q) * 7. + sin(tick * .83 + q * 2.) * 2., sin(tick * .57 + q * 3.) * 2.4, cos(tick * .27 + q * 1.7) * 7.); s *= .55 + .45 * sin(tick * .7 + q * 5.); }
        vec4 m; if (k.x < .5){ vec3 d = normalize(vec3(o.z - cameraPosition.z, 0., cameraPosition.x - o.x) + 1e-4); m = viewMatrix * vec4(o + d * u.x * s * .95 + vec3(0., (u.y * .5 + .46) * s * 2.6, 0.), 1.); } else { m = viewMatrix * vec4(o + vec3(0., k.x < 1.5 ? s * .8 : 0., 0.), 1.); m.xy += u * max(s, -m.z * .006) * (k.x < 1.5 ? 4.6 : 3.2); }
        z = -m.z; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform sampler2D uD; uniform mat4 uPi; uniform vec2 uRes; uniform float tick; varying vec2 u, c; varying float z; ${NOISE3} void main(){ float s = texture2D(uD, gl_FragCoord.xy / uRes).r, gap = -uPi[3].z / (uPi[2].w * (s * 2. - 1.) + uPi[3].w) - z; if (gap < -1.5) discard; float air = exp(-z * .0013), t = tick + c.y * 31.; vec3 q;
        if (c.x < .5){ float v = u.y * .5 + .5, n = vn(vec3(u.x * 1.9 + c.y * 50., v * 2.7 - t * 2.9, t * .9)) * .65 + vn(vec3(u.x * 4.6, v * 6. - t * 5.2, c.y * 20.)) * .35, x = abs(u.x + (n - .5) * .75 * v), w = mix(.60, .04, pow(v, .75)) * (.72 + .6 * n), b = smoothstep(w, w * .2, x) * smoothstep(1., .25, v + (n - .5) * .7) * smoothstep(0., .07, v); q = mix(vec3(4.2, .62, .04), vec3(25., 10.5, 2.1), b * smoothstep(.95, .1, v)) * b; }
        else { float r = length(u), f = .82 + .18 * sin(t * 7.3 + 2. * sin(t * 3.1)); if (c.x < 1.5) q = vec3(1.05, .37, .07) * (exp(-r * r * 5.) - .0067) * f; else q = (vec3(.10, 1.05, .82) * (exp(-r * r * 6.) - .0025) + vec3(3.4, 8., 7.) * exp(-r * r * 90.)) * f; q = max(q, 0.) * clamp((gap + 1.5) * .4, 0., 1.); }
        gl_FragColor = vec4(q * air, 0.); }` })); this.mesh.frustumCulled = false; fx.fxScene.add(this.mesh);
  }
  add(x, y, z, s, kind) { const i = this.i; if (i >= this.max) return -1; this.p.setXYZW(i, x, y, z, s); this.k.setXY(i, kind, Math.random()); this.mesh.geometry.instanceCount = ++this.i; return i; }
  off(i) { if (i < 0) return; this.p.setW(i, 0); this.p.needsUpdate = true; }
}

export class Realm extends Town {
  static files = { map: 'vuong', tex: 'v' };
  constructor(scene, data) { super(scene, data); this.kind = 'vuong'; this.tint = TINT; this.storm = new Storm(scene); this.lamps = []; this.staleT = 0; this.hazeT = 0; this.emberT = 0; }
  waters(g) { this.field = new Float32Array(GN * GN * 4); const t = this.glowT = new THREE.DataTexture(new Uint8Array(GN * GN * 4), GN, GN); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.glow.value = t; super.waters(g); }
  /** Không có tường chia trong ngoài như Thành Tường: cả bản đồ là một vùng. */
  side() { return 0; }
  /** Lâu đài, tường bao, tháp không phá được: quái phải đi vòng, húc vào thì choáng. Bậc thềm thấp thì bước qua. */
  walled(x, z, pad) { for (const o of this.boxes(x, z)) { if (o.deck || o.it.gone || !(o.hp > 1e8)) continue; const [u, v] = this.local(o, x, z); if (o.tiers ? o.tiers.some(g => (g.hi || g.lo) > 3.5 && Math.abs(u - g.u) < g.hx + pad && Math.abs(v - g.v) < g.hz + pad) : Math.abs(u) < o.hx + pad && Math.abs(v) < o.hz + pad) return true; } return false; }
  via() { return null; }

  // ---------------------------------------------------------------- lửa và ánh sáng hắt
  scatter(props) {
    super.scatter(props); const C = this.info.cho ?? {}; for (const k of ['den_pho']) for (const [x, z] of C[k] ?? []) this.lamp(x, null, z, 0, 15, .42);
    this.bakeGlow();
  }
  /** Một chỗ sáng: y null là chỉ có ánh hắt (đèn đã có bóng sáng trong mô hình). r: rọi rộng bao nhiêu mét; k: sáng cỡ nào. */
  lamp(x, y, z, s, r, k, col = WARM) { const L = { x, y, z, r, k, col, on: true, ids: [] }; if (s > 0 && this.lit) L.ids.push(this.lit.add(x, y, z, s, 0), this.lit.add(x, y, z, s, 1)); this.shine(x, z, r, col, k); this.lamps.push(L); return L; }
  /** fx có sau khi dựng xong nhà, nên lửa nhóm ở khung đầu tiên. */
  kindle(fx) {
    const I = this.info, W = I.ma_troi ?? []; this.lit = new Lights(fx, (I.lua?.length ?? 0) * 2 + W.length * 16 + 4); for (const [x, y, z, s] of I.lua ?? []) this.lamp(x, y, z, s * 1.15, 13 + s * 8, .95);
    for (const [x, z, r] of W) for (let i = 0; i < 16; i++) { const a = R(0, 6.283), q = Math.sqrt(Math.random()) * r, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; this.lit.add(X, this.top(X, Z) + R(4, 15), Z, R(.55, 1.15), 2); if (i % 5 === 0) this.shine(X, Z, 20, COLD, .34); } this.bakeGlow();
  }
  /** Chậu lửa bị hất, nhà có đuốc bị sập: tắt lửa chỗ đó. */
  dim(it) { const b = this.props?.kinds[it.name]?.box, r = b ? Math.max(3, Math.max(b.max.x, b.max.z) * it.s * 1.15) : 3; for (const L of this.lamps) if (L.on && Math.hypot(L.x - it.x, L.z - it.z) < r && (L.y === null || L.y > it.y - 2)) this.douse(L); }

  /** Nhà sập thì đuốc và đèn treo quanh nhà tắt theo. */
  fellHouse(h, d, force) { const was = h.it.gone, n = super.fellHouse(h, d, force); if (!was && this.lamps.length) { const r = Math.max(h.hx, h.hz) + 2; for (const L of this.lamps) if (L.on && L.y !== null && Math.hypot(L.x - h.x, L.z - h.z) < r) this.douse(L); } return n; }
  douse(L) { L.on = false; for (const i of L.ids) this.lit?.off(i); this.shine(L.x, L.z, L.r, L.col, -L.k); }

  // ---------------------------------------------------------------- sét
  /** Đỉnh các tháp, chỗ sét hay đánh. */
  get spires() { return this.peaks ??= this.houses.filter(h => h.tiers && h.h > 60).map(h => { const g = h.tiers.reduce((a, b) => (b.hi ?? b.lo) > (a.hi ?? a.lo) ? b : a); return { h, p: V(h.x + g.u * h.c + g.v * h.s, h.y + (g.hi ?? g.lo), h.z - g.u * h.s + g.v * h.c) }; }); }
  /** Chỗ cho tia sét sắp tới: đỉnh tháp còn đứng, hoặc một chỗ trước mặt người chơi, không dưới 150 m. */
  target(cam) {
    const f = cam.getWorldDirection(P1), c = cam.position, top = this.spires.filter(s => !s.h.it.gone && s.p.distanceTo(c) > 130 && (s.p.x - c.x) * f.x + (s.p.z - c.z) * f.z > 0); if (top.length && Math.random() < .42) return pick(top).p.clone();
    for (let i = 0; i < 9; i++) { const a = Math.atan2(f.x, f.z) + R(-.75, .75), d = R(170, 520), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 20) continue; return V(x, this.floor(x, 400, z), z); } return null;
  }

  // ---------------------------------------------------------------- mỗi khung
  live(dt, fx, cam) {
    if (!this.lit && this.props) this.kindle(fx); super.live(dt, fx, cam); if (dt > 0) this.storm.tick(dt, fx, cam, () => this.target(cam), this.ping);
    if (this.stale && (this.staleT -= dt) < 0) { this.staleT = 1.6; this.bakeGlow(); }
    if ((this.emberT -= dt) < 0) { this.emberT = .12; const L = this.lamps.length && pick(this.lamps); if (L && L.on && L.ids.length && cam.position.distanceToSquared(P0.set(L.x, L.y, L.z)) < 62500) fx.add(2, P0.setY(L.y + 2), V(R(-1.5, 1.5), R(4, 9), R(-1.5, 1.5)), R(1, 2.2), .22, .05, [30, 10, 2], { g: 1.5, a: 0 }); }   // tàn lửa bay lên
    if ((this.hazeT -= dt) < 0) { this.hazeT = .55; const f = cam.getWorldDirection(P1), a = Math.atan2(f.x, f.z) + R(-.9, .9), d = R(60, 240), x = cam.position.x + Math.sin(a) * d, z = cam.position.z + Math.cos(a) * d, y = this.top(x, z); if (cam.position.y - y < 130) fx.add(0, P0.set(x, y + R(2, 6), z), V(R(-1, 2.5), R(-.1, .3), R(-1, 1.5)), R(8, 13), 15, R(26, 40), [.20, .22, .27], { g: 0, drag: .1, sun: .5, spin: R(-.03, .03), a: .26 }); }   // dải sương bò sát đất
  }
  grit() { return [.24, .24, .26]; }
}
// quầng sáng hắt xuống đất: cùng cách làm với hành tinh
for (const k of ['shine', 'bakeGlow']) Realm.prototype[k] = Planet.prototype[k];
