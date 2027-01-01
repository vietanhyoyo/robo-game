// Bầu trời chiều: tán xạ khí quyển + mây khối, vẽ MỘT lần lúc nạp vào ảnh nửa vòm trời, sau đó chỉ việc đọc lại.
import * as THREE from 'three';
export const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 32), THREE.MathUtils.degToRad(52));   // hướng về mặt trời, cao 32 độ
const SKY_W = 4096, SKY_H = 1024;
const v3 = v => `vec3(${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)})`;
export const ATMO = /* glsl */`
const vec3 SUN = ${v3(SUN)}; const float E0 = 22.;
const float RE = 6360e3, RA = 6440e3, HR = 8000., HM = 1250.; const vec3 BR = vec3(5.8e-6, 13.6e-6, 33.1e-6), BO = vec3(2.0e-6, 4.6e-6, .2e-6); const float BM = 7e-6;
vec2 ball(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; if (h < 0.) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
vec3 depthTo(vec3 p, vec3 d){ float t = ball(p, d, RA).y, s = t / 8.; vec3 o = vec3(0); for (int i = 0; i < 8; i++){ float h = length(p + d * s * (float(i) + .5)) - RE; o += vec3(exp(-h / HR), exp(-h / HM), max(0., 1. - abs(h - 25e3) / 15e3)) * s; } return o; }
vec3 trans(vec3 o){ return exp(-(BR * o.x + BM * 1.1 * o.y + BO * o.z)); }
vec3 sunAt(float h){ return trans(depthTo(vec3(0, RE + h, 0), SUN)) * E0; }
vec3 sky(vec3 d, out vec3 tr){
  vec3 p = vec3(0, RE + 60., 0); float t = ball(p, d, RA).y, m = dot(d, SUN), g = .78; vec2 gr = ball(p, d, RE); if (gr.x > 0.) t = min(t, gr.x); float s = t / 24.; vec3 o = vec3(0), R = vec3(0), M = vec3(0);
  for (int i = 0; i < 24; i++){ vec3 q = p + d * s * (float(i) + .5); float h = length(q) - RE; vec3 e = vec3(exp(-h / HR), exp(-h / HM), max(0., 1. - abs(h - 25e3) / 15e3)) * s; o += e; vec3 a = trans(o + depthTo(q, SUN)); vec3 ms = trans(o) * .16; R += e.x * (a + ms); M += e.y * (a + ms * .6); }
  tr = trans(o); float pr = .0597 * (1. + m * m), pm = .1194 * (1. - g * g) * (1. + m * m) / ((2. + g * g) * pow(1. + g * g - 2. * g * m, 1.5)); vec3 c = E0 * (R * BR * pr + M * BM * pm); float hz = smoothstep(.34, 0., d.y), l = dot(c, vec3(.3, .5, .2)); return mix(c, l * mix(vec3(.90, 1.02, 1.17), vec3(1.10, 1.0, .88), pow(max(m, 0.), 3.)), hz * .85); }`;
const CLOUD = /* glsl */`
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
const mat3 ROT = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float dens(vec3 p, int oct){
  float h = (p.y - 1500.) / 1500.; if (h < 0. || h > 1.) return 0.; vec3 q = p * .00042 + vec3(7.3, 0., 2.1); float cover = vn(vec3(p.xz * .00016, 3.) + 11.) * .62 + vn(vec3(p.xz * .0004, 9.)) * .38;
  float a = .5, s = 0.; for (int i = 0; i < 6; i++){ if (i >= oct) break; s += a * vn(q); q = ROT * q * 2.13 + 1.7; a *= .5; }
  float shape = smoothstep(0., .12, h) * smoothstep(1., .25, h); return clamp((s * 1.05 - (1. - cover) * .92 - .19) * shape * 4.2 - h * .12, 0., 1.); }
vec4 clouds(vec3 d, vec3 behind, vec3 tr, float jit){
  if (d.y < .015) return vec4(behind, 1.); float t0 = 1500. / d.y, t1 = min(3000. / d.y, t0 + 14000.); if (t0 > 60000.) return vec4(behind, 1.); float n = 56., s = (t1 - t0) / n, T = 1., m = dot(d, SUN); vec3 L = vec3(0), sunC = sunAt(2200.), amb = vec3(.62, .78, 1.05) * 1.9;
  float ph = mix(.0796 * (1. - .64 * .64) / pow(1. + .64 * .64 - 1.28 * m, 1.5), .0796 * (1. - .09) / pow(1.09 + .6 * m, 1.5), .45) * 1.0;
  for (float i = 0.; i < n; i++){ vec3 p = d * (t0 + s * (i + jit)); float k = dens(p, 6); if (k > .002){ float o = 0., ls = 70.; vec3 q = p; for (int j = 0; j < 6; j++){ q += SUN * ls; o += dens(q, 4) * ls; ls *= 1.55; }
      float e = k * .010 * s, bt = exp(-o * .010) * .75 + exp(-o * .0024) * .25, h = clamp((p.y - 1500.) / 1500., 0., 1.); vec3 c = sunC * bt * ph * 6.5 * (1. - .55 * exp(-k * 9.)) + amb * (.32 + .68 * h) * .5; float a = exp(-e); L += T * c * (1. - a); T *= a; if (T < .01) break; } }
  float far = exp(-t0 * .000045); return vec4(mix(behind, L + behind * T, far), T); }`;
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Vẽ một bầu trời vào ảnh nửa vòm, chia làm nhiều dải để màn hình chờ không đứng. u = phương vị, v = (góc cao / 90)^.5 để dồn nét về chân trời. */
export async function bake(renderer, fragmentShader, step = () => {}) {
  const rt = new THREE.WebGLRenderTarget(SKY_W, SKY_H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: false, wrapS: THREE.RepeatWrapping }); rt.texture.anisotropy = 4;
  const mat = new THREE.ShaderMaterial({ vertexShader: QUAD, depthTest: false, fragmentShader });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad); rt.scissorTest = true; const n = 16;
  for (let i = 0; i < n; i++) { rt.scissor.set(i * SKY_W / n, 0, SKY_W / n, SKY_H); renderer.setRenderTarget(rt); renderer.render(scene, cam); step((i + 1) / n); await new Promise(r => setTimeout(r)); }
  rt.scissorTest = false; rt.texture.generateMipmaps = true; const gl = renderer.getContext(); renderer.initTexture?.(rt.texture); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(rt.texture).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); renderer.state.unbindTexture();
  renderer.setRenderTarget(null); return rt;
}
/** Màu chân trời ở phía ngược nắng và phía có nắng, để sương mù hoà đúng vào trời. */
export async function horizon(renderer, rt) {
  const px = new Uint16Array(64 * 4), row = [], half = THREE.DataUtils.fromHalfFloat; for (let k = 0; k < 24; k++) { await renderer.readRenderTargetPixelsAsync(rt, Math.floor(k / 24 * SKY_W), 150, 16, 4, px.subarray(0, 256)); const c = [0, 0, 0]; for (let i = 0; i < 64; i++) for (let j = 0; j < 3; j++) c[j] += half(px[i * 4 + j]) / 64; const az = (k + .1) / 24 * Math.PI * 2; row.push([Math.cos(az) * SUN.x + Math.sin(az) * SUN.z, c]); }
  row.sort((a, b) => a[0] - b[0]); const avg = a => [0, 1, 2].map(j => a.reduce((s, r) => s + r[1][j], 0) / a.length); const away = avg(row.slice(0, 10)), toward = avg(row.slice(-4)); renderer.setRenderTarget(null); return { away, toward };
}
/** Vòm trời đọc lại ảnh đã vẽ. tint: màu mặt trời; glare: quầng quanh nó mạnh bao nhiêu. */
export function domeOf(rt, tint = '1., .82, .6', glare = '6.') {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { t: { value: rt.texture }, disc: { value: 1 }, dim: { value: 1 }, nen: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform float disc, dim, nen; const vec3 SUN = ${v3(SUN)}; void main(){ vec3 n = normalize(d); float el = max(asin(clamp(n.y, -1., 1.)), .0006), az = atan(n.z, n.x) / 6.2831853; vec2 uv = vec2(az, sqrt(el / 1.5707963)); vec2 a = vec2(fract(az), uv.y); vec2 dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5);
      vec3 c = textureGrad(t, a, dx, dy).rgb; float m = dot(n, SUN); c += disc * vec3(${tint}) * (smoothstep(.99994, .99998, m) * 900. + pow(max(m, 0.), 2200.) * ${glare}); if (n.y < 0.) c = mix(c, c * vec3(.55, .52, .5), smoothstep(0., -.12, n.y) * nen); gl_FragColor = vec4(c * dim, 1.); }` })); dome.frustumCulled = false; dome.renderOrder = 1000; dome.name = 'troi'; return dome;
}
export async function makeSky(renderer, step = () => {}) {
  const rt = await bake(renderer, `varying vec2 vUv; ${ATMO} ${CLOUD}
    void main(){ float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), tr; vec3 c = sky(d, tr); float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); gl_FragColor = vec4(clouds(d, c, tr, j).rgb, 1.); }`, step), { away, toward } = await horizon(renderer, rt), dome = domeOf(rt);
  // cường độ nắng tới mặt đất, tính lại bằng JS cho khớp với shader
  const dep = () => { const RE = 6360e3, RA = 6440e3, p = new THREE.Vector3(0, RE + 60, 0), b = p.dot(SUN), t = -b + Math.sqrt(b * b - p.lengthSq() + RA * RA), s = t / 24, o = [0, 0, 0]; for (let i = 0; i < 24; i++) { const h = p.clone().addScaledVector(SUN, s * (i + .5)).length() - RE; o[0] += Math.exp(-h / 8000) * s; o[1] += Math.exp(-h / 1250) * s; o[2] += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * s; } return o; }, o = dep();
  const BR = [5.8e-6, 13.6e-6, 33.1e-6], BO = [2e-6, 4.6e-6, .2e-6], sunC = BR.map((r, i) => Math.exp(-(r * o[0] + 7.7e-6 * o[1] + BO[i] * o[2])) * 22);
  return { dome, texture: rt.texture, away, toward, sun: sunC };
}

/** Sương mù khí quyển: thay đoạn sương mù mặc định của three, màu lấy theo hướng nhìn so với mặt trời, loãng dần theo độ cao. */
export function installFog({ away, toward, low = .0035, ext = [.82, 1, 1.32] }) {   // low: sương đọng thấp bao nhiêu; ext: màu nào bị sương nuốt nhanh
  const c = a => `vec3(${a.map(x => x.toFixed(5)).join(',')})`;
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif'; THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
    varying vec3 vFogRay; uniform float fogDensity;
    vec3 aerial(vec3 col, vec3 ray){ float L = length(ray); vec3 d = ray / max(L, 1e-3); float k = ${low.toFixed(5)}, h0 = max(cameraPosition.y, 0.), dy = d.y * k; float od = fogDensity * exp(-h0 * k) * (abs(dy) > 1e-5 ? (1. - exp(-dy * L)) / dy : L); float s = max(dot(d, ${v3(SUN)}), 0.);
      vec3 f = mix(${c(away)}, ${c(toward)}, .15 * s + .85 * pow(s, 5.)); vec3 ext = exp(-od * ${c(ext)}); return col * ext + f * (1. - ext); }
    #endif`;
  THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = aerial(gl_FragColor.rgb, vFogRay);\n#endif';
}
