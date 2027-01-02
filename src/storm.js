// Bầu trời của Vương Quốc Hắc Ám: mây đen che kín, xoáy quanh một con mắt bão tím lạnh trên lâu đài, chân trời phía bắc hửng nhạt để bóng lâu đài nổi lên. Vẽ một lần lúc nạp, cùng dạng kết quả với makeSky.
// Mây xoáy chậm thật (vòm trời đọc ảnh hai lần, lệch nhau nửa nhịp), chớp loé trong lòng mây, và tia sét đánh xuống đất hay xuống đỉnh tháp. Sét chỉ để nhìn: không làm robot mất máu, không rung màn hình.
import * as THREE from 'three';
import { SUN, bake, horizon, domeOf } from './sky.js';
import { G } from './material.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp;
const v3 = a => `vec3(${a.map(x => x.toFixed(6)).join(',')})`, sph = (az, el) => { az *= Math.PI / 180; el *= Math.PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; };   // az: lệch sang phải so với hướng bắc, là hướng robot nhìn lúc ra sân
const EYE = sph(-9, 37); export const NOISE3 = /* glsl */`
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
const mat3 ROT = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++){ s += a * vn(p); p = ROT * p * 2.07 + 1.7; a *= .5; } return s; }`;
const SPIN = /* glsl */`const vec3 EYE = ${v3(EYE)}; vec3 spin(vec3 d, float a){ float c = cos(a), s = sin(a); return d * c + cross(EYE, d) * s + EYE * dot(EYE, d) * (1. - c); }`;
const SKY = /* glsl */`const vec3 SUN = ${v3(SUN.toArray())}; ${NOISE3} ${SPIN}
/* trả màu; a là chỗ mây mỏng, chớp trong lòng mây sáng qua chỗ đó */
vec4 storm(vec3 d){
  float r = acos(clamp(dot(d, EYE), -1., 1.)); vec3 s = spin(d, 1.7 * exp(-r * 1.5) * smoothstep(.0, .34, d.y)); float y = max(s.y, 0.) + .16; vec3 q = vec3(s.x / y, 1.6 * y, s.z / y) * .95;   /* chiếu lên một tầng mây phẳng: gần chân trời thì mây dẹt lại như nhìn từ dưới lên */
  vec3 w = vec3(fbm(q + 3.1), fbm(q + 17.7), fbm(q + 29.3)) - .5, e = normalize(EYE / (EYE.y + .16) - d / (max(d.y, 0.) + .16) + 1e-3) * .14; float n = fbm(q + 1.1 * w), m = fbm(q * 3.1 + 1.5 * w.yzx + 11.), n2 = fbm(q + 1.1 * w + e), m2 = fbm(q * 3.1 + 1.5 * w.yzx + 11. + e * 1.6);
  /* bụng mây cuồn cuộn: mỗi múi tròn sáng ở mép hướng về mắt bão, tối ở bụng */
  float puff = 1. - abs(fbm(q * 2.1 + 1.2 * w.zxy + 40.) * 2. - 1.), thick = smoothstep(.34, .62, n * .66 + m * .34), relief = clamp((n - n2) * 4. + (m - m2) * 3.2 + .44, 0., 1.);
  vec3 c = mix(vec3(.118, .134, .162), vec3(.0100, .0118, .0172), thick) * (.30 + 1.35 * relief * relief) * (.62 + .75 * m); c *= mix(1., .58, smoothstep(.60, .97, puff));
  /* mắt bão: khe mây mở ra, ánh tím nhạt hắt lên vòng mây quanh nó */
  float hole = smoothstep(.17, .03, r + (n - .5) * .34 + (m - .5) * .16), halo = exp(-r * r * 7.); c += mix(vec3(.150, .092, .25), vec3(.085, .12, .19), m) * halo * (1. - .72 * thick) * (.15 + 1.5 * relief); c = mix(c, vec3(.50, .45, .70) * (.45 + .9 * m), hole * .8);
  /* phía sau lưng người chơi có một vầng trăng mờ sau mây: nguồn của ánh sáng lạnh trên mặt đất */
  float g = max(dot(d, SUN), 0.); c += vec3(.20, .26, .36) * (pow(g, 40.) * .7 + pow(g, 7.) * .12) * (1. - .75 * thick);
  return vec4(c, (1. - .82 * thick) * (.4 + .9 * relief) + .10); }`;
/** Chớp trong mây: xyz là hướng, w là độ sáng. Vòm trời và bộ sét dùng chung. */
const FLASH = { value: new THREE.Vector4(0, 1, 0, 0) };

export async function makeStorm(renderer, step = () => {}) {
  const rt = await bake(renderer, `varying vec2 vUv; ${SKY}
    void main(){ float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); vec4 c = storm(d);
      /* chân trời: dải trời nhợt dưới tầng mây, rõ nhất ở phía bắc sau lưng lâu đài */ float h = exp(-max(d.y, 0.) * 6.2), north = smoothstep(-.35, .95, -normalize(d.xz + 1e-5).y), veil = fbm(vec3(d.xz * 2.6, d.y * 13.) + 5.); vec3 air = mix(vec3(.060, .070, .088), vec3(.215, .225, .262), north * (.55 + .6 * veil)); c.rgb = mix(c.rgb, air, clamp(h * (.72 + .5 * veil), 0., .96)); gl_FragColor = c; }`, step), { away, toward } = await horizon(renderer, rt), dome = domeOf(rt, '.62, .74, 1.', '.0'), m = dome.material;
  m.uniforms.disc.value = 0; m.uniforms.flash = FLASH; m.uniforms.time = G.time;
  // mây quay quanh mắt bão: càng gần mắt càng nhanh, gần chân trời thì đứng yên. Hai lớp lệch nửa nhịp thay nhau hiện nên không thấy chỗ nối
  m.fragmentShader = m.fragmentShader.replace('varying vec3 d;', `varying vec3 d; uniform vec4 flash; uniform float time; ${SPIN}\nvec4 skyAt(sampler2D t, vec3 n){ float el = max(asin(clamp(n.y, -1., 1.)), .0006), az = atan(n.z, n.x) / 6.2831853; vec2 uv = vec2(az, sqrt(el / 1.5707963)), dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5); return textureGrad(t, vec2(fract(az), uv.y), dx, dy); }`)
    .replace('vec3 c = textureGrad(t, a, dx, dy).rgb;', `float ra = acos(clamp(dot(n, EYE), -1., 1.)), sw = .52 * exp(-ra * 2.3) * smoothstep(.06, .38, n.y), p0 = fract(time * .016), p1 = fract(p0 + .5), mixk = abs(p0 * 2. - 1.); vec4 c0 = skyAt(t, spin(n, sw * (p0 - .5))), c1 = skyAt(t, spin(n, sw * (p1 - .5))); vec4 tc = mix(c0, c1, mixk); vec3 c = tc.rgb; float fd = max(dot(n, flash.xyz), 0.); c += vec3(.62, .68, 1.) * flash.w * tc.a * (pow(fd, 22.) * 1.5 + pow(fd, 3.) * .22);`);
  if (!m.fragmentShader.includes('skyAt(t, spin')) console.warn('Vòm trời bão không gắn được mây xoáy'); m.needsUpdate = true;
  return { dome, texture: rt.texture, away, toward, sun: [2.5, 3.05, 4.1], low: .016, ext: [1, 1, 1.05], fog: .00115, exposure: 1.3, env: 2.1 };
}

/** Một tia sét: cả thân lẫn nhánh vẽ trong một lượt. strike(a, b): từ a tới b, w nửa bề dày mét. */
export class Zap {
  constructor(fx, { n = 110, col = [.56, .60, 1], hot = 64, T = .5 } = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['a', 'b'].map(k => { const q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; }); g.instanceCount = 1;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...fx.uni, k: { value: 0 }, col: { value: V(...col) }, hot: { value: hot } },
      vertexShader: 'attribute vec4 a, b; varying vec2 u; varying float z; void main(){ u = vec2(position.x, position.y * 6.); vec3 p = mix(a.xyz, b.xyz, position.x), d = normalize(b.xyz - a.xyz + 1e-4), e = cross(d, normalize(cameraPosition - p)); float far = -(viewMatrix * vec4(p, 1.)).z, w = max(mix(a.w, b.w, position.x), max(far, 0.) * .0011); p += e / max(length(e), .2) * position.y * 6. * w + d * (position.x * 2. - 1.) * w * .5; vec4 m = viewMatrix * vec4(p, 1.); z = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform sampler2D uD; uniform mat4 uPi; uniform vec2 uRes; uniform vec3 col; uniform float k, hot; varying vec2 u; varying float z; void main(){ float s = texture2D(uD, gl_FragCoord.xy / uRes).r; if (-uPi[3].z / (uPi[2].w * (s * 2. - 1.) + uPi[3].w) < z - 3.) discard; float r = abs(u.y), core = smoothstep(1.25, .35, r), halo = exp(-r * r * .22) - .0004, air = exp(-z * .0011); vec3 c = (mix(col, vec3(1.), .72) * core + col * .10 * max(halo, 0.)) * hot * k * air; gl_FragColor = vec4(c, core * .5 * k * air); }' }));
    this.mesh.frustumCulled = this.mesh.visible = false; fx.fxScene.add(this.mesh); this.n = n; this.i = 0; this.T = T; this.t = 9;
  }
  put(a, b, w0, w1) { if (this.i >= this.n) return; this.at[0].setXYZW(this.i, a.x, a.y, a.z, w0); this.at[1].setXYZW(this.i++, b.x, b.y, b.z, w1); }
  /** Đường gãy khúc từ a tới b: cứ chẻ đôi rồi kéo lệch điểm giữa. */
  path(a, b, lv, jag) { let L = [a.clone(), b.clone()]; for (let k = 0; k < lv; k++) { const N = [L[0]]; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], d = p.distanceTo(q) * jag; N.push(V((p.x + q.x) / 2 + R(-d, d), (p.y + q.y) / 2 + R(-d, d) * .45, (p.z + q.z) / 2 + R(-d, d)), q); } L = N; } return L; }
  strike(a, b, w = 1.5, arms = 5) {
    this.i = 0; const L = this.path(a, b, 5, .17), n = L.length - 1, D = V().subVectors(b, a), len = D.length(); for (let i = 0; i < n; i++) this.put(L[i], L[i + 1], w * (.75 + .25 * i / n), w * (.75 + .25 * (i + 1) / n));
    for (let k = 0; k < arms; k++) { const i = 3 + Math.random() * (n - 9) | 0, p = L[i], l = len * R(.14, .34) * (1 - i / n * .5), e = p.clone().addScaledVector(D, l / len * R(.45, .9)).add(V(R(-1, 1), R(-.15, .15), R(-1, 1)).multiplyScalar(l * .75)), B = this.path(p, e, 3, .2); for (let j = 0; j < B.length - 1; j++) { const u = j / (B.length - 1), v = (j + 1) / (B.length - 1); this.put(B[j], B[j + 1], w * .5 * (1 - u), w * .5 * (1 - v)); } }
    for (const q of this.at) q.needsUpdate = true; this.mesh.geometry.instanceCount = this.i; this.t = 0; this.tick(0);
  }
  /** Độ sáng theo thời gian: loé, tắt hẳn một nhịp, loé lại rồi tàn. */
  static beat(u) { return u >= 1 ? 0 : u < .16 ? 1 : u < .26 ? .12 : u < .42 ? .85 : .85 * (1 - (u - .42) / .58) ** 2; }
  tick(dt) { if (this.t > this.T) { this.mesh.visible = false; return; } this.t += dt; const k = Zap.beat(this.t / this.T); this.mesh.material.uniforms.k.value = k; this.mesh.visible = k > .01; }
}

/** Nhịp sấm sét của cả bản đồ. Chớp thưa và êm: mỗi lần chỉ loé hai nhịp, hai lần cách nhau ít nhất hai giây rưỡi. */
export class Storm {
  constructor(scene) { this.scene = scene; this.next = 2.4; this.big = 3.5; this.glow = 0; this.t = 9; this.T = .6; this.k = 0; this.roar = []; this.calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /** Loé sáng theo hướng d, mạnh k. */
  light(d, k) { FLASH.value.set(d.x, d.y, d.z, 0); this.k = k * (this.calm ? .3 : 1); this.t = 0; }
  /** Sét đánh từ mây xuống p. near: tiếng nổ ngay, không đợi. */
  bolt(p, fx, cam, w = 1.7) {
    this.zap ??= [new Zap(fx), new Zap(fx)]; const z = this.zap[this.zi = ((this.zi ?? 0) + 1) % 2], a = V(p.x + R(-130, 130), p.y + R(330, 430), p.z + R(-130, 130)), d = cam.position.distanceTo(p); z.strike(a, p, w); this.light(V().subVectors(a, cam.position).normalize(), clamp(1.25 - d / 900, .4, 1));
    this.roar.push({ t: Math.min(2.2, d / 340), p: p.clone(), near: d < 260 }); if (d < 700) { fx.add(3, p, V(), .3, 18, 30, [22, 24, 46]); fx.sparks(p, 16, 46, [26, 28, 52]); if (d < 320) fx.flash(V(p.x, p.y + 9, p.z), [.62, .70, 1], 9000, .4); }
  }
  tick(dt, fx, cam, aim, ping) {
    if (!this.base) this.base = { env: this.scene.environmentIntensity, sun: G.sun?.intensity ?? 1 }; if ((this.next -= dt) < 0) { this.next = R(2.6, 6.5); const a = R(0, 6.283), e = R(.25, .9); this.light(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), R(.3, .7)); if (Math.random() < .55) this.roar.push({ t: R(1, 3), p: cam.position.clone().add(V(Math.sin(a) * 420, 90, Math.cos(a) * 420)), near: false }); }
    if ((this.big -= dt) < 0) { const p = aim?.(); if (p) { this.big = R(7, 13); this.next = Math.max(this.next, 2.6); this.bolt(p, fx, cam); } else this.big = 1; }
    for (const z of this.zap ?? []) z.tick(dt); for (let i = this.roar.length - 1; i >= 0; i--) { const s = this.roar[i]; if ((s.t -= dt) > 0) continue; this.roar.splice(i, 1); ping?.(s.near ? 'set' : 'sam', s.p, s.near ? 1 : .8); if (s.near) ping?.('sam', s.p, .9); }
    this.t += dt; const g = this.k * Zap.beat(this.t / this.T); this.glow = g; FLASH.value.w = g * 1.5; if (G.sun) G.sun.intensity = this.base.sun * (1 + .55 * g); this.scene.environmentIntensity = this.base.env * (1 + .45 * g);
  }
}
