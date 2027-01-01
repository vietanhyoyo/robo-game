// Hành tinh U Minh: bản đồ thứ ba, rộng gấp đôi đảo, không có biển, cả vùng chơi nằm trong một miệng hố thiên thạch. Dùng lại cách dựng đất, đá, hồ của đảo (island.js); ở đây là những thứ chỉ hành tinh có:
// cây tự phát sáng, ánh sáng của chúng hắt xuống đất, đá bay, bào tử trôi, tổ quái.
import * as THREE from 'three';
import { G, HALF, worldLit, thru } from './material.js';
import { Island, ROCK } from './island.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, GN = 512, P0 = V();
// vật chắn đường: [phần bán kính hộp, chịu mấy cú mới vỡ, bán kính thân cây]. 1e9: không phá được
Object.assign(ROCK, { vach_a: [.8, 5], vach_b: [.8, 5], vach_c: [.8, 5], cot_a: [.62, 7], cot_b: [.62, 7], cot_c: [.62, 7], tinh_a: [.7, 1], tinh_b: [.62, 2], tinh_c: [.6, 4], to_quai: [.8, 1e9], to_me: [.74, 1e9], trung: [.8, 1], xuong_so: [.8, 4], cay_nam: [0, 0, 2], cay_xuctu: [0, 0, 2.2], cay_me: [0, 0, 3.4] });

const LEGS = [[18.77, -8.6, 2.4], [8.73, -21.12, 2.4], [-15.84, -12.98, 2.4], [-17.31, 8.72, 2.4], [-8.67, 18.51, 2.4], [16.06, 15.97, 2.4]];   // chân rễ cây mẹ: blender/scripts/cay_sao/chan_cay_me.json

/** Cây, tinh thể phát sáng: màu đỉnh là màu da, uv.x là chỗ đó sáng bao nhiêu, uv.y là pha nhịp thở. Ngọn cây đung đưa chậm như ở dưới nước. */
export function glowMat(m) {
  const gem = m.name === 'tinh_the', leaf = m.name === 'la_sao'; m = m.clone(); m.vertexColors = !leaf; m.side = leaf ? THREE.DoubleSide : THREE.FrontSide; m.metalness = 0; m.roughness = gem ? .16 : leaf ? .7 : .62; m.envMapIntensity = gem ? 1.6 : 1; if (leaf) { m.alphaTest = .42; m.transparent = false; m.emissive.set(0xffffff); m.emissiveIntensity = 1; } else { m.map = m.emissiveMap = null; m.emissive.set(0xffffff); }
  return worldLit(m, s => {
    thru(s); s.uniforms.time = G.time; const SWAY = gem ? '' : `{ float hh = max(0., transformed.y), ph = time * .55;
      #ifdef USE_INSTANCING
      ph += instanceMatrix[3].x * .021 + instanceMatrix[3].z * .027;
      #endif
      float am = min(hh * hh * .00042, .9) * ${leaf ? '1.5' : '1.'}; transformed.x += sin(ph + hh * .05) * am; transformed.z += cos(ph * .83 + hh * .04) * am; }`;
    s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vGw; uniform float time;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vGw = uv; ${SWAY}`);
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vGw; uniform float time;');
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance *= 2.6 * (.55 + .45 * sin(time * .9 + vWp.x * .05 + vWp.z * .04));`);
    else s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float gA = fbm2(vec2(vWp.x + vWp.z * .6, vWp.y * 1.1 - vWp.z * .4) * .9), gK = vGw.x; diffuseColor.rgb *= mix(.72, 1.22, gA);`)
      .replace('#include <emissivemap_fragment>', `float beat = .5 + .5 * sin(time * ${gem ? '.5' : '1.05'} + vGw.y * 6.2832 + vWp.x * .012 + vWp.z * .009); totalEmissiveRadiance = vColor.rgb * gK * ${gem ? '2.1' : '3.4'} * (.42 + .75 * beat * beat) * (.6 + .7 * gA);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(roughness + (gA - .5) * .5, .08, 1.);`);
  });
}

export class Planet extends Island {
  static files = { map: 'sao', tex: 'h' };
  constructor(scene, data) { super(scene, data); this.kind = 'sao'; this.nests = data.info.to ?? []; this.mother = data.info.to_me; this.hover = []; this.glowing = new Map(); this.motes(); }
  waters(g) { this.field = new Float32Array(GN * GN * 4); const t = this.glowT = new THREE.DataTexture(new Uint8Array(GN * GN * 4), GN, GN); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.glow.value = t; super.waters(g); for (const L of this.lakes) { const r = Math.sqrt(Math.abs((L.vien ?? []).reduce((s, p, i, a) => { const q = a[(i + 1) % a.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2) / Math.PI) || 60; this.shine(L.x, L.z, r * 1.25, [.05, .42, .34], .55); } }
  /** Đặt (k = 1) hoặc gỡ (k = -1) một quầng sáng bán kính r lên mặt đất. */
  shine(x, z, r, col, k = 1) {
    const c = 2 * HALF / GN, f = this.field, i0 = Math.floor((x - r + HALF) / c), i1 = Math.ceil((x + r + HALF) / c), k0 = Math.floor((z - r + HALF) / c), k1 = Math.ceil((z + r + HALF) / c); for (let b = Math.max(0, k0); b <= Math.min(GN - 1, k1); b++) for (let a = Math.max(0, i0); a <= Math.min(GN - 1, i1); a++) { const d = Math.hypot((a + .5) * c - HALF - x, (b + .5) * c - HALF - z) / r; if (d >= 1) continue; const w = (1 - d * d) ** 2 * k, o = (a + b * GN) * 4; f[o] += col[0] * w; f[o + 1] += col[1] * w; f[o + 2] += col[2] * w; } this.stale = true;
  }
  /** Chép quầng sáng lên ảnh: lưu căn bậc hai cho chỗ tối mịn, chỗ nhiều cây chồng nhau thì nén lại chứ không cháy trắng. */
  bakeGlow() { const f = this.field, d = this.glowT.image.data; for (let o = 0; o < f.length; o += 4) { const m = Math.max(f[o], f[o + 1], f[o + 2], 1e-6), k = (1 - Math.exp(-m * 1.1)) / m; for (let j = 0; j < 3; j++) d[o + j] = 255 * Math.sqrt(clamp(f[o + j] * k, 0, 1)); d[o + 3] = 255; } this.glowT.needsUpdate = true; this.stale = false; }
  /** Màu sáng trung bình của một loại cây, đọc từ chính lưới của nó. Trả [r, g, b] đã nhân với lượng sáng. */
  lampOf(kind) {
    if (this.glowing.has(kind.name)) return this.glowing.get(kind.name); let c = [0, 0, 0], area = 0; const src = kind.lods[1] ?? kind.lods[0]; for (const { geo } of src.parts) { const { color: q, uv, position: p } = geo.attributes, ix = geo.index, n = (ix ? ix.count : p.count) / 3; if (!q || !uv) continue; const a = V(), b = V(), d = V(); for (let t = 0; t < n; t++) { const [i, j, k] = [0, 1, 2].map(e => ix ? ix.getX(t * 3 + e) : t * 3 + e); a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j).sub(a); d.fromBufferAttribute(p, k).sub(a); const s = b.cross(d).length() / 2, g = (uv.getX(i) + uv.getX(j) + uv.getX(k)) / 3; area += s; c[0] += q.getX(i) * g * s; c[1] += q.getY(i) * g * s; c[2] += q.getZ(i) * g * s; } }
    const m = Math.max(...c), h = kind.box ? kind.box.max.y : 10, big = m > 0 ? { col: c.map(x => x / m), amt: clamp(m / Math.max(area, 1) * 9, 0, 1), r: 9 + h * .85 } : null; this.glowing.set(kind.name, big); return big;
  }
  /** Props gọi khi đã có mô hình cây: đặt mọi thứ, rồi rọi ánh sáng của từng cây xuống đất. */
  /** Cây mẹ đứng trên sáu chân rễ: mỗi chân chặn đường như một thân cây. */
  stone(it, box) {
    super.stone(it, box); if (it.name !== 'cay_me') return; const c = Math.cos(it.a), n = Math.sin(it.a);
    for (const [x, z, r] of LEGS) { const s = { it, x: it.x + (x * c + z * n) * it.s, z: it.z + (z * c - x * n) * it.s, y: it.y, r: r * it.s, r0: r * it.s, h: 17 * it.s, hp: 0 }; this.stones.push(s); for (let i = this.si(s.x - s.r - 6); i <= this.si(s.x + s.r + 6); i++) for (let k = this.si(s.z - s.r - 6); k <= this.si(s.z + s.r + 6); k++) this.sg[i + 32 * k].push(s); }
  }
  scatter(props) {
    const C = this.info.cho; for (const [x, z, a] of this.nests) (C.to_quai ??= []).push([x, z, a, 1]); const M = this.mother; if (M) (C.to_me ??= []).push([M.x, M.z, M.goc ?? 0, 1]); super.scatter(props);
    for (const n in C) { const k = props.kinds[n], l = k && /^(cay_|bui_|tinh_|trung)/.test(n) && this.lampOf(k); if (!l || l.amt < .02) continue; const big = /^(cay_|tinh_)/.test(n); for (const [x, z, , s] of C[n]) this.shine(x, z, l.r * s * (big ? 1 : 1.3), l.col, l.amt * (big ? .8 : .34)); }
    for (const [x, z] of this.nests) this.shine(x, z, 46, [1, .30, .06], 1.1); if (M) { const a = M.goc ?? 0; this.shine(M.x + Math.sin(a) * 40, M.z + Math.cos(a) * 40, 130, [1, .26, .05], 1.2); } this.bakeGlow();
    for (const [x, y, z, a, s, n] of this.info.bay ?? []) { if (!props.kinds[n]) continue; const it = props.add(n, x, y, z, a, s); if (it) this.hover.push({ it, y, t: Math.random() * 6.28, k: R(.10, .2), h: R(1.5, 4) }); }
  }
  /** Thứ gì vừa bị phá thì tắt ánh sáng của nó. Cây đổ gọi từ props. */
  dim(it) { const k = this.props?.kinds[it.name], l = k && this.glowing.get(it.name); if (!l || !this.glowT || it.dark) return; it.dark = true; const big = /^(cay_|tinh_)/.test(it.name); this.shine(it.x, it.z, l.r * it.s * (big ? 1 : 1.3), l.col, -l.amt * (big ? .8 : .34)); }
  grit(s) { return /^tinh_/.test(s.it.name) ? [.30, .34, .48] : s.it.name === 'trung' ? [.10, .30, .24] : [.17, .16, .25]; }
  shard(s) { return /^tinh_/.test(s.it.name) && Math.random() < .7 ? ['tinh_a', .22] : super.shard(s); }
  /** Tinh thể nứt thì loé sáng và reo như kính, trứng vỡ thì bắn dịch phát sáng. */
  cracked(s, c, big) { const gem = /^tinh_/.test(s.it.name), egg = s.it.name === 'trung'; if (!gem && !egg) return; const col = egg ? [30, 11, 2] : (this.glowing.get(s.it.name)?.col ?? [.3, .8, 1]).map(x => x * 30), fx = this.fx; fx.sparks(c, big ? 26 : 9, big ? 30 : 18, col); fx.add(3, c, V(), .22, s.r * (big ? 2.4 : 1.2), s.r * (big ? 4 : 2), col); this.ping?.(egg ? 'splat' : 'glass', c, big ? 1 : .6); }
  /** Bào tử trôi lơ lửng quanh máy quay: một đám điểm cố định, đi tới đâu thì cuộn theo tới đó. */
  motes() {
    const n = 620, S = 190, p = new Float32Array(n * 3), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * S; p[i * 3 + 1] = Math.random() * S * .5; p[i * 3 + 2] = Math.random() * S; q[i * 2] = Math.random(); q[i * 2 + 1] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: G.time, tLand: G.land, H: { value: 900 } }, vertexShader: `attribute vec2 q; uniform float time, H; uniform highp sampler2D tLand; varying vec3 vC; void main(){ vec3 S = vec3(${S}., ${S / 2}., ${S}.), c = cameraPosition - S * vec3(.5, .42, .5), w = position + vec3(sin(time * .21 + q.x * 40.) * 5. + time * .9, sin(time * .33 + q.y * 30.) * 3. + time * (.25 + q.x * .5), cos(time * .18 + q.y * 50.) * 5.); w = c + mod(w - c, S); vec4 v = viewMatrix * vec4(w, 1.); float z = -v.z, tw = .5 + .5 * sin(time * (1. + q.x * 2.5) + q.y * 60.), lo = w.y - texture(tLand, w.xz / ${(2 * HALF).toFixed(1)} + .5).b; vC = mix(vec3(.10, 1., .75), vec3(.75, .28, 1.), step(.62, q.y)) * (.25 + tw * 1.5) * smoothstep(3., 12., z) * smoothstep(${S / 2}., ${S * .3}., z) * smoothstep(0., 2., lo) * smoothstep(80., 30., lo); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.16 + .22 * q.x) * H / max(z, 1.), 1.2, 14.); }`, fragmentShader: 'varying vec3 vC; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float r = dot(u, u); gl_FragColor = vec4(vC * (exp(-r * 4.) - .018) * step(r, 1.), 1.); }' });
    const o = this.spores = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 900; this.scene.add(o);
  }
  /** Mỗi khung: đá bay nhấp nhô, sương bốc trên mặt hồ và trong rừng, tổ quái nhả khói đỏ. */
  live(dt, fx, cam) {
    if (this.stale) this.bakeGlow(); this.t += dt; for (const h of this.hover) { const y = h.y + Math.sin(this.t * h.k * 2 + h.t) * h.h; h.it.y = y; h.it.m[13] = y; }
    if ((this.mistT -= dt) < 0) { this.mistT = .34; const c = cam.position, a = R(0, 6.28), d = R(40, 190), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, w = this.water(x, z), wood = Math.hypot(x + 500, z - 60) < 290 || Math.hypot(x + 420, z - 500) < 220; if (w !== null || wood || Math.random() < .25) { const t = w !== null ? [.10, .42, .40] : wood ? [.16, .22, .42] : [.20, .16, .32]; fx.add(0, P0.set(x, this.top(x, z) + 3, z), V(R(-2, 2), R(0, .6), R(-2, 2)), R(6, 10), 10, R(26, 44), t, { g: .06, drag: .3, spin: R(-.05, .05), a: .26 }); }
      for (const [nx, nz] of this.nests) { const e = Math.hypot(nx - c.x, nz - c.z); if (e > 300 || Math.random() > .55) continue; const y = this.high(nx, nz) + 3; fx.add(0, P0.set(nx + R(-3, 3), y, nz + R(-3, 3)), V(R(-1, 1), R(5, 9), R(-1, 1)), R(3, 5), 3, R(9, 16), [.34, .12, .07], { g: 1, drag: .5, spin: R(-.2, .2), a: .5 }); if (Math.random() < .5) fx.add(2, P0.set(nx + R(-4, 4), y, nz + R(-4, 4)), V(R(-4, 4), R(8, 18), R(-4, 4)), R(1, 2), .28, .1, [16, 5, 1], { g: -9, a: 0 }); } }
  }
}
