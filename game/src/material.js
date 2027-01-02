// Vật liệu dùng chung. cityMaterial vẽ mọi thứ tĩnh của thành phố trong một shader: mặt tiền, phòng ốc, bê tông vỡ, đường, vỉa hè.
import * as THREE from 'three';
import { SUN } from './sky.js';
import { mapKey } from './map.js';
export const HALF = mapKey === 'sao' ? 900 : 620, SKYH = 260;                         // nửa cạnh vùng chơi, độ cao tối đa của lưới che trời
export const G = { tC: { value: null }, tN: { value: null }, tD: { value: null }, sC: { value: null }, sN: { value: null }, rooms: { value: null }, scar: { value: null }, noise: { value: null }, vis: { value: null }, land: { value: null }, sky: { value: null }, time: { value: 0 }, eye: { value: new THREE.Vector4(0, 0, 0, 0) }, glow: { value: null }, relief: { value: new THREE.Vector4(30, 60, 6, 8) }, sunTint: { value: new THREE.Color() }, sun: null };
/** Bóng nắng có hai tầng: gần (tới chừng 150 m) và xa. Vật nhỏ hoặc luôn ở gần thì chỉ vẽ vào tầng gần, đỡ hẳn một lượt vẽ. */
export const nearShade = m => { let n = 0, off = false; m.onBeforeShadow = (r, o, c, cam, g) => { off = cam === G.sun?.shadow.getCamera(1); if (!off) return; if (o.isInstancedMesh) { n = o.count; o.count = 0; } else g.setDrawRange(0, 0); }; m.onAfterShadow = (r, o, c, cam, g) => { if (!off) return; if (o.isInstancedMesh) o.count = n; else g.setDrawRange(0, Infinity); }; return m; };
// loại mặt: 0..7 mặt tiền, 8..9 tầng trệt (phần lẻ x10 = hàng), 20 mái, 21 vách vỡ, 22 sàn vỡ, 23 trần vỡ, 24 tường lan can, 30 đường, 31 ngã tư, 32 vỉa hè, 33 bó vỉa, 34 cỏ, 35 quảng trường, 36 nền vùng xa (đường và cây vẽ thẳng trong shader)
export const K = { ROOF: 20, CUT: 21, FLOOR: 22, CEIL: 23, PARAPET: 24, ROAD: 30, CROSS: 31, WALK: 32, CURB: 33, GRASS: 34, PLAZA: 35, FAR: 36 };

/** Gộp nhiều ảnh thành một chồng. flip: lật dọc cho v hướng lên (ảnh bề mặt); ảnh mặt bằng của đảo thì giữ nguyên chiều. */
export async function layers(names, size, sharp, srgb, flip = true) {
  const n = names.length, data = new Uint8Array(size * size * 4 * n), cv = new OffscreenCanvas(size, size), cx = cv.getContext('2d', { willReadFrequently: true }); if (flip) cx.setTransform(1, 0, 0, -1, 0, size); else cx.globalCompositeOperation = 'copy';
  const im = await Promise.all(names.map(async f => createImageBitmap(await (await fetch(f)).blob(), { colorSpaceConversion: 'none' }))); im.forEach((b, i) => { cx.drawImage(b, 0, 0, size, size); data.set(cx.getImageData(0, 0, size, size).data, i * size * size * 4); b.close(); });
  const t = new THREE.DataArrayTexture(data, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export async function loadTextures(step = () => {}, sharp = 8) {   /* sharp: độ nét của ảnh khi nhìn xiên */
  loadNoise();
  const f = k => Array.from({ length: 10 }, (_, i) => `data/tex/${i}_${k}.webp`), s = ['asphalt', 'paving', 'concrete', 'rubble', 'roof', 'grass'], tick = async (key, p) => { G[key].value = await p; step(); };
  await Promise.all([tick('tC', layers(f('c'), 1024, sharp, true)), tick('tN', layers(f('n'), 1024, sharp)), tick('tD', layers(f('d'), 1024, sharp)), tick('sC', layers(s.map(x => `data/tex/s_${x}_c.webp`), 1024, sharp, true)), tick('sN', layers(s.map(x => `data/tex/s_${x}_n.webp`), 1024, sharp)),
    tick('rooms', new THREE.TextureLoader().loadAsync('data/tex/rooms.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }))]);
}

export const loadNoise = () => { G.noise.value ??= noiseTex(); };
export const NOISE = /* glsl */`
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h12(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
`;
// fbm2: nhiễu loang lổ bốn lớp. Tính thẳng trong shader thì mỗi lần gọi băm 16 lần, mặt đất nát gọi tới sáu lần, nên nướng sẵn một ảnh lặp 32 x 32 đơn vị rồi chỉ việc đọc.
export const FBM = 'uniform sampler2D tNoise; float fbm2(vec2 p){ return texture2D(tNoise, p / 32.).r; }', noiseTex = () => {
  const S = 1024, T = 32, sum = new Float32Array(S * S); let sd = 77; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (const [f, amp] of [[1, .5], [2, .27], [4.25, .15], [9, .08]]) { const n = T * f, g = Float32Array.from({ length: n * n }, rnd), i0 = new Int32Array(S), i1 = new Int32Array(S), w = new Float32Array(S); for (let x = 0; x < S; x++) { const p = (x + .5) / S * n, i = Math.floor(p), t = p - i; i0[x] = i; i1[x] = (i + 1) % n; w[x] = t * t * (3 - 2 * t); }
    for (let y = 0, o = 0; y < S; y++) { const a = i0[y] * n, b = i1[y] * n, v = w[y]; for (let x = 0; x < S; x++, o++) { const p = i0[x], q = i1[x], u = w[x], c = g[a + p] + (g[a + q] - g[a + p]) * u, d = g[b + p] + (g[b + q] - g[b + p]) * u; sum[o] += (c + (d - c) * v) * amp; } } }
  const t = new THREE.DataTexture(Uint8Array.from(sum, v => v * 255 + .5), S, S, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
};
export const VIS = /* glsl */`uniform mediump sampler3D uVis; float skyVis(vec3 w){ vec3 q = vec3(w.x / ${(2 * HALF).toFixed(1)} + .5, sqrt(clamp(w.y / ${SKYH.toFixed(1)}, 0., 1.)), w.z / ${(2 * HALF).toFixed(1)} + .5); float e = max(abs(q.x - .5), abs(q.z - .5)); return mix(texture(uVis, q).r, 1., smoothstep(.47, .5, e)); }`;

// Cây chắn giữa máy quay và robot thì thủng ra, như nhà.
export const thru = s => { s.uniforms.uEye = G.eye; s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp; uniform vec4 uEye;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (uEye.w > 0.) { vec3 ea = uEye.xyz - cameraPosition, ep = vWp - cameraPosition; float eh = dot(ep, ea) / dot(ea, ea); if (eh > -.3 && eh < .9 && length(ep - ea * eh) + (h12(floor(gl_FragCoord.xy)) - .5) * 3. < uEye.w * (.6 + .4 * eh)) discard; }'); };
// Bóng núi, chỉ có ở đảo. Kênh a của G.land là độ cao mà dưới đó không có nắng, tính một lần lúc nạp, nên núi không phải vẽ vào bóng nắng mà cây, robot, thú vào bóng núi vẫn tối.
export const HILL = /* glsl */`uniform highp sampler2D tLand; float hillSun(vec3 w){ vec2 q = w.xz / ${(2 * HALF).toFixed(1)} + .5; return max(smoothstep(-2.5, 3.5, w.y - texture(tLand, q).a), step(.499, max(abs(q.x - .5), abs(q.y - .5)))); }`;
// Ánh sáng hắt từ cây nấm phát sáng (hành tinh) hay từ chậu lửa, đèn, ma trơi (vương quốc) xuống đất và lên người: một ảnh màu nhìn từ trên xuống, nhạt dần theo độ cao.
export const GLOW = mapKey === 'sao' || mapKey === 'vuong' ? /* glsl */`uniform sampler2D tGlow; vec3 glowAt(vec3 w){ vec2 q = w.xz / ${(2 * HALF).toFixed(1)} + .5; vec3 g = texture(tGlow, q).rgb; return g * g * 1.6 * exp(-max(0., w.y - texture(tLand, q).b) * .055); }` : '';
export const hillLit = s => { if (!G.land.value) return ''; s.uniforms.tLand = G.land; s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getSunLightInfo( sunLight, directLight );', 'getSunLightInfo( sunLight, directLight ); directLight.color *= hillSun(vWp);')); return HILL; };

/** Thêm che trời của phố (hẻm sâu thì tối) và ánh sáng hắt cho mọi vật liệu thường: xe, cây, robot. */
export function worldLit(m, more) {
  m.onBeforeCompile = s => {
    s.uniforms.uVis = G.vis; s.uniforms.tNoise = G.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp = cameraPosition + mvPosition.xyz * mat3(viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n${NOISE}\n${FBM}\n${VIS}\n${hillLit(s)}\n${GLOW}`).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n float sv = skyVis(vWp + inverseTransformDirection(normal, viewMatrix) * 2.); reflectedLight.indirectDiffuse *= mix(.22, 1., sv) * mix(vec3(1.1, 1., .88), vec3(1.), sv); reflectedLight.indirectSpecular *= mix(.35, 1., sv);' + (GLOW && ' reflectedLight.indirectDiffuse += diffuseColor.rgb * glowAt(vWp);')); if (GLOW) s.uniforms.tGlow = G.glow; more?.(s);
  }; m.customProgramCacheKey = () => 'w' + (more ? more.toString().length + (m.name || '') : ''); return m;
}

/** cut: bản có khoét lỗ (nhà đã vỡ, nhà che robot). Bản thường không khoét để máy bỏ qua được phần bị che. */
export function cityMaterial(cut = false, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...opts }); m.name = 'thanh_pho'; if (cut) m.defines = { ...m.defines, CUT: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tC: G.tC, tN: G.tN, tD: G.tD, sC: G.sC, sN: G.sN, tRoom: G.rooms, tScar: G.scar, uVis: G.vis, uEye: G.eye, uRelief: G.relief, tNoise: G.noise });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aK; flat varying vec4 vK; varying vec2 vQ; varying vec3 vL, vWp, vTv, vBv; flat varying vec3 vLn;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vK = aK; vQ = uv; vL = position; vLn = normal; bool flatN = abs(normal.y) > .5; vec3 tl = flatN ? vec3(1., 0., 0.) : cross(vec3(0., 1., 0.), normal), bl = flatN ? vec3(0., 0., -1.) : vec3(0., 1., 0.); vTv = normalMatrix * tl; vBv = normalMatrix * bl;`)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp = cameraPosition + mvPosition.xyz * mat3(viewMatrix);').replace('#include <uv_vertex>', '#include <uv_vertex>\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tC, tN, tD, sC, sN; uniform sampler2D tRoom, tScar; uniform vec4 uEye, uRelief; flat varying vec4 vK; varying vec2 vQ; varying vec3 vL, vWp, vTv, vBv; flat varying vec3 vLn; ${NOISE} ${FBM} ${VIS}
      vec3 gN; float gR, gM, gAO, gGlass, gSpec; vec3 gE;
      // phòng ốc sau lớp kính: dò tia trong hộp phòng rồi đọc ảnh phòng dựng sẵn
      vec3 room(vec2 q, vec3 rd, float id, vec2 gx, vec2 gy, out float depth){ const float FAR = .449, DS = FAR / (1. - FAR); vec3 p = vec3(q * 2. - 1., -1.), d = vec3(rd.xy, -rd.z * DS); vec3 iv = 1. / d, k = abs(iv) - p * iv; float t = min(min(k.x, k.y), k.z); p += t * d; float z = p.z * .5 + .5; depth = z; float rz = clamp(z, 0., 1.) / DS + 1.; z = (1. - 1. / rz) * (DS + 1.); vec2 u = p.xy * mix(1., FAR, z) * .5 + .5; u = clamp(u, .004, .996); float c = mod(id, 4.), r = floor(id / 4.); return textureGrad(tRoom, vec2((u.x + c) * .25, (u.y + 1. - r) * .5), gx * vec2(.25, .5), gy * vec2(.25, .5)).rgb; }
      vec4 surfN(float l, vec2 u){ return texture(sN, vec3(u, l)); } vec3 surfC(float l, vec2 u){ return texture(sC, vec3(u, l)).rgb; }
      vec3 nrm(vec2 a, float k){ vec2 n = (a * 2. - 1.) * k; return normalize(vec3(n, 1.)); }`)
      .replace('#include <map_fragment>', `
      #ifdef CUT
      if (uEye.w > 0. && vK.x < 24.5){ vec3 ea = uEye.xyz - cameraPosition, ep = vWp - cameraPosition; float eh = dot(ep, ea) / dot(ea, ea); if (eh > -.1 && eh < .93){ float ed = length(ep - ea * eh) + (h12(floor(gl_FragCoord.xy)) - .5) * 1.2; if (ed < uEye.w * (.55 + .5 * eh)) discard; } }
      #endif
      float kind = floor(vK.x + .001), seed = vK.y, dist = length(vViewPosition); vec3 N0 = normalize(vNormal), Tv = normalize(vTv), Bv = normalize(vBv), Vv = normalize(vViewPosition); vec3 vt = vec3(dot(Vv, Tv), dot(Vv, Bv), max(dot(Vv, N0), .03)); gE = vec3(0.); gAO = 1.; gGlass = 0.; gM = 0.; gR = .9; gN = vec3(0., 0., 1.); gSpec = .04; vec3 col = vec3(.5); vec2 wq = abs(vLn.y) > .5 ? vL.xz : vec2(abs(vLn.x) > .5 ? vL.z : vL.x, vL.y);
      float burn = 0.;
      if (kind < 10.){
        bool base = kind > 7.5; float row = floor(fract(vK.x + .001) * 10. + .5); vec2 q = vQ; vec2 dx = dFdx(q) * .25, dy = dFdy(q) * .25; int br = int(vK.z + .5);
        if (br > 0){ vec2 f = fract(q); float e = 9.; if ((br & 1) > 0) e = min(e, f.x); if ((br & 2) > 0) e = min(e, 1. - f.x); if ((br & 4) > 0) e = min(e, f.y); if ((br & 8) > 0) e = min(e, 1. - f.y); float w = fbm2(q * 3.1 + seed * 91.) * .34 + n2(q * 19.) * .07 - .06; 
        #ifdef CUT
        if (e < w) discard;
        #endif
 burn = smoothstep(.75, .0, e - w) * .85; if (e < w + .025) burn = 1.4; }
        burn = max(burn, vK.w * smoothstep(.25, .8, fbm2(q * .9 + 5.)));
        // chiều sâu mặt tiền: dò tia trong bản đồ độ sâu
        float near = 1. - smoothstep(uRelief.x, uRelief.y, dist); vec2 u = q; if (near > 0.){ vec2 sl = vt.xy / max(vt.z, kind == 1. ? .55 : .34) * (kind == 1. ? .3 : .5) * near; int n = dist < 50. ? int(uRelief.z + uRelief.w * clamp(length(sl), 0., 1.)) : int(min(uRelief.z, 8.)); float dh = 1. / float(n), ph = 1.05, pt = 0.; vec2 lo = q + sl * .6; u = lo;
            for (int i = 0; i <= n; i++){ float h = 1. - float(i) * dh; vec2 c = q + sl * (h - .4), tu = c * .25; if (base) tu.y = (row + clamp(c.y - floor(q.y), .01, .99)) * .25; float dd = textureGrad(tD, vec3(tu, kind), dx, dy).r; u = c; if (dd >= h){ u = mix(c, lo, (dd - h) / max(dd - h + ph - pt, 1e-3)); break; } ph = h; pt = dd; lo = c; } }
        vec2 tu = u * .25; if (base) tu.y = (row + clamp(u.y - floor(q.y), .01, .99)) * .25; vec3 tc = textureGrad(tC, vec3(tu, kind), dx, dy).rgb, tn = textureGrad(tN, vec3(tu, kind), dx, dy).rgb, td = textureGrad(tD, vec3(tu, kind), dx, dy).rgb;
        float gl = smoothstep(.72, .92, td.b), sp = smoothstep(.45, .58, td.b) * (1. - gl); gM = (1. - gl - sp) * clamp(td.b / .39, 0., 1.); gR = td.g; gAO = mix(1., tn.b, .85); gN = normalize(vec3(tn.rg * 2. - 1. + vec2(1e-3), .001 + sqrt(max(0., 1. - dot(tn.rg * 2. - 1., tn.rg * 2. - 1.)))));
        // mỗi nhà một sắc riêng, vệt mưa chảy, bụi bám
        vec3 tint = mix(vec3(1.), vec3(.86 + .2 * h11(seed * 7.1), .88 + .14 * h11(seed * 13.7), .84 + .2 * h11(seed * 23.3)), .8) * mix(.62, .98, h11(seed * 31.7)); vec3 g = surfC(2., vL.y * vec2(0., .031) + vec2(wq.x * .11 + seed * 7., 0.)); float streak = mix(.72, 1.08, smoothstep(.12, .36, g.g)), dirt = mix(.7, 1.05, fbm2(wq * .16 + seed * 40.)); float foot = mix(.72, 1., smoothstep(0., 7., vL.y));
        col = tc * tint * mix(1., streak * dirt, .8) * foot; gR = clamp(gR + (1. - dirt) * .25, .05, 1.);
        if (gl + sp > .02){ gGlass = gl + sp; vec2 pane = floor(q * vec2(3., 2.) + .001), jr = h22(pane + seed * 57.) - .5; vec2 wob = vec2(n2(q * vec2(5.1, 3.7) + pane), n2(q * vec2(4.3, 6.1) - pane)) - .5; float old = kind == 5. || kind == 3. ? 1.6 : 1.; gN = mix(gN, normalize(vec3((jr * .005 + wob * .009) * old, 1.)), gGlass); gR = mix(gR, .05 + .1 * (1. - dirt), gGlass); col = mix(col, vec3(.008, .011, .013), gl);
          float mir = h11(seed * 3.3); gSpec = mix(.04, kind == 0. || kind == 1. || kind == 7. ? mix(.13, .34, mir) : .085, gGlass);
          if (gl > .02){ vec2 cell = floor(u), f = fract(u); float id = h12(cell + seed * 131.), home = kind == 3. || kind == 5. || kind == 4. && seed > .5 ? 1. : 0., on = step(.66, h12(cell * 1.7 + seed * 17.)); float r = home > .5 ? 2. + floor(id * 3.) : (id < .4 ? 0. : id < .55 ? 1. : id < .85 ? 6. : id < .93 ? 5. : 7.); if (base) { r = id < .5 ? 7. : 4.; on = 1.; } if (h11(id * 91.) > .5) { f.x = 1. - f.x; } float mx = h11(id * 91.) > .5 ? -1. : 1., dz; vec3 rc = room(f, vec3(-vt.x * mx, -vt.y, -vt.z), r, dx * 4., dy * 4., dz);
            vec3 inside = rc * mix(vec3(.10, .115, .14) + .3 * (1. - dz) * vec3(.8, .9, 1.), vec3(1.5, 1.38, 1.2) * (.6 + .8 * h11(id * 37.)), on) * 1.15;
            float bl = h12(cell * vec2(1., 3.1) + floor(f.x * 2.) * .37 + seed * 71.), cut = home > .5 ? .45 : .74, drop = bl < cut ? 0. : (bl - cut) * (home > .5 ? 1.3 : 2.6); if (!base && f.y > .84 - drop && drop > .02){ float slat = home > .5 ? .8 + .2 * sin(f.x * 95.) : .72 + .28 * smoothstep(.2, .5, fract(f.y * 34.)); inside = mix(vec3(.42, .39, .34), vec3(.5, .5, .49), h11(id * 5.)) * slat * (home > .5 ? .5 : .28 + .22 * on); }
            gE += inside * gl; } } }
      else if (kind < 20.5 || kind == 24.){ vec2 u = wq / 7.; float l = kind == 24. ? 2. : 4.; vec3 a = surfC(l, u), b = surfN(l, u).rgb; col = a * mix(.75, 1.25, fbm2(wq * .06 + seed * 9.)) * mix(vec3(1.), vec3(1.05, .96, .86), h11(seed * 5.1)) * 1.1; gR = b.b; gN = nrm(b.rg, .8); if (kind < 20.5 && h11(seed * 77.) > .72) { vec2 g = abs(fract(wq * .8) - .5); col = mix(col, vec3(.33, .15, .1) * (.8 + .4 * n2(wq * .5)), .8); } burn = vK.w * smoothstep(.3, .7, fbm2(wq * .3)); }
      else if (kind < 21.5){ vec2 f = fract(vQ), c = floor(vQ + .0001); float id = h12(c + seed * 19.), nz = fbm2(vQ * 4.3 + seed * 7.), nz2 = n2(vQ * 17.); float bot = .09 + (nz - .5) * .12, top = .90 + (nz - .5) * .1, side = min(f.x, 1. - f.x); bool slab = f.y < bot || f.y > top || (side < .05 + (nz2 - .5) * .05 && id > .35);
        if (slab){ vec2 u = wq / 3.; vec3 a = surfC(3., u), b = surfN(3., u).rgb; col = a * 1.05; gR = b.b; gN = nrm(b.rg, 1.); float bar = smoothstep(.10, .04, abs(fract(vQ.x * 9.) - .5)) * step(.5, h12(vec2(floor(vQ.x * 9.), c.y))) * step(f.y, .06); col = mix(col, vec3(.10, .045, .02), bar); }
        else if (id < .42 && nz < .62 + f.y * .1){ vec2 b = vQ * vec2(9., 26.); b.x += mod(floor(b.y), 2.) * .5; vec2 g = fract(b); float mortar = step(.06, g.x) * step(.12, g.y); vec3 brick = mix(vec3(.34, .31, .27), mix(vec3(.30, .11, .06), vec3(.42, .19, .1), h12(floor(b))), mortar), plaster = mix(vec3(.62, .59, .52), vec3(.46, .52, .5), h11(id * 9.)); float pk = smoothstep(.42, .46, fbm2(vQ * 1.9 + id * 30.)); col = mix(brick, plaster, pk); gR = .93; gAO = .8; gE += vec3(0.); }
        else { float dz; vec2 gx = dFdx(vQ), gy = dFdy(vQ); vec3 rc = room(f, vec3(-vt.xy, -vt.z), floor(h11(id * 47.) * 8.), gx, gy, dz); col = rc * .8 * (1. - .75 * dz); gR = .95; gE += rc * step(.8, h11(id * 71.)) * .25 * (1. - dz); gAO = 1. - .6 * dz; }
        burn = vK.w * smoothstep(.75, .25, nz) * .8; }
      else if (kind < 23.5){ vec2 u = wq / 3.; vec3 a = surfC(3., u), b = surfN(3., u).rgb; float k = kind < 22.5 ? smoothstep(.35, .6, fbm2(wq * .55 + seed)) : .55; vec3 fl = mix(vec3(.30, .25, .19), vec3(.27, .29, .31), step(.5, seed)); col = mix(fl, a, k); gR = .93; gN = nrm(b.rg, k); if (kind > 22.5) gAO = .6; burn = vK.w * .5; }
      else if (kind < 31.5){ vec2 w = vWp.xz; vec3 a = surfC(0., w / 5.), a2 = surfC(0., w.yx / 13.7 + .3); vec4 b = surfN(0., w / 5.); float wear = fbm2(w * .23), big = fbm2(w * .031); col = mix(a, a2, .4) * mix(.8, 1.35, big) * 1.18; gR = b.b; gN = nrm(b.rg, .9 * (1. - smoothstep(20., 70., dist)));
        float paint = 0., yel = 0.; vec2 q = vQ; float aa = max(fwidth(q.x), .004), ab = max(fwidth(q.y), .004);
        #define BAR(x, c, w, a) (1. - smoothstep(w - a, w + a, abs((x) - (c))))
        if (kind < 30.5){ float hw = vK.y, L = vK.w, ends = min(q.y, L - q.y), x = abs(q.x); bool ave = hw > 11.; float body = smoothstep(8.2 - ab, 8.2 + ab, ends); float dash = smoothstep(.5 + ab * .2, .5 - ab * .2, abs(fract(q.y / 8.) - .5) * 2.); 
          if (ave){ paint += body * dash * (BAR(x, 5., .08, aa) + BAR(x, 8.6, .08, aa)); yel += body * BAR(x, 1.5, .1, aa); } else { paint += body * dash * BAR(x, hw * .5, .07, aa); yel += body * (BAR(x, .16, .06, aa)); }
          paint += body * BAR(x, hw - .45, .07, aa); float cr = smoothstep(2.4 - ab, 2.4 + ab, ends) * (1. - smoothstep(6. - ab, 6. + ab, ends)); paint += cr * smoothstep(.5 + aa, .5 - aa, abs(fract(q.x / 1.1) - .5) * 2.) * step(x, hw - .5); paint += BAR(ends, 7.4, .22, ab) * step(x, hw - .3) * step(0., (q.y < L * .5 ? q.x : -q.x)) ;
          float lane = ave ? (x - 1.5) / 3.55 : x / (hw * .5); float tr = smoothstep(.35, 0., abs(abs(fract(lane) - .5) - .23)); col *= 1. - .16 * tr * step(x, hw - .8); gR -= .06 * tr; col *= mix(.62, 1., smoothstep(0., 1.3, hw - x)); }
        else { float x = length(q); yel += 0.; col *= .96; }
        vec2 mh = floor(w / 23.), mo = (h22(mh) * .6 + .2) * 23., md = w - mh * 23. - mo; float mr = length(md); if (h12(mh + 4.) > .55 && mr < .52){ col = vec3(.085, .08, .075) * (.7 + .6 * step(.5, fract(md.x * 7.)) * step(.5, fract(md.y * 7.))); gR = .55; gM = .6; paint = 0.; yel = 0.; if (mr > .46) col *= .4; }
        float worn = smoothstep(.22, .52, wear + (a.g - .15) * 1.6); col = mix(col, vec3(.62, .61, .57), clamp(paint, 0., 1.) * worn * .85); col = mix(col, vec3(.62, .40, .07), clamp(yel, 0., 1.) * worn * .85); gR = mix(gR, .6, clamp(paint + yel, 0., 1.) * .6); float oil = smoothstep(.62, .8, fbm2(w * .4 + 20.)); col *= 1. - .35 * oil; gR = mix(gR, .38, oil * .7); }
      else if (kind > 35.5){ vec2 w = vWp.xz, sz = vec2(98., 92.), g = (w - vec2(20., -10.)) / sz, e2 = abs(fract(g) - .5) * sz, e = e2; float e1 = min(e.x, e.y), ew = max(fwidth(w.x), fwidth(w.y)); bool nsRoad = e.x < e.y; float road = 1. - smoothstep(8. - ew, 8. + ew, e1);
        vec3 pv = surfC(1., w / 5.) * .8, as = surfC(0., w / 5.) * 1.15; col = mix(pv, as, road); gR = mix(.9, .82, road); float along = nsRoad ? w.y : w.x, cross = max(e.x, e.y); float yl = (1. - smoothstep(.12, .12 + ew, e1)) * road * step(12., cross) * clamp(.3 / max(ew, .3), 0., 1.); col = mix(col, vec3(.5, .33, .07), yl);
        // hàng cây ven đường và sân cỏ trong khu, nhìn từ xa
        vec2 tc = vec2(floor(along / 9.), floor(g.x + .5) * 7. + floor(g.y + .5) * 13.), tp = vec2((fract(along / 9.) - .5) * 9., e1 - 11.); float tr = step(.25, h12(tc)) * (1. - smoothstep(2.4, 3.6, length(tp) + (n2(w * 1.3) - .5) * 2.)) * step(13., cross); float yard = smoothstep(.56, .62, fbm2(w * .045)) * smoothstep(14., 17., e1); vec3 gr = surfC(5., w / 5.) * vec3(1., 1.1, .75) * .8; col = mix(col, gr, yard); col = mix(col, vec3(.045, .075, .025) * (.7 + .9 * n2(w * 2.1)), tr); gR = mix(gR, .95, max(tr, yard)); gN = vec3(0., 0., 1.); gSpec = .02; }
      else { vec2 w = vWp.xz; float l = kind == 34. ? 5. : kind == 33. ? 2. : 1.; vec2 u = abs(vLn.y) > .5 ? w / (kind == 35. ? 6. : 5.) : wq / 4.; vec3 a = surfC(l, u); vec4 b = surfN(l, u); col = a * mix(.82, 1.18, fbm2(w * .09)); gR = b.b; gN = nrm(b.rg, .9 * (1. - smoothstep(25., 80., dist))); if (kind == 35.){ vec2 g = abs(fract(w / 12.) - .5); col = mix(col, col * vec3(.62, .5, .45), step(.44, max(g.x, g.y))); } if (kind == 34.) { col *= vec3(1.15, 1.2, .8) * mix(.75, 1.15, n2(w * .7)); gSpec = .02; } }
      if (kind > 29.5){ vec2 su = vWp.xz / ${(2 * HALF).toFixed(1)} + .5; float sc = texture(tScar, su).r; if (sc > .01){ float nz = fbm2(vWp.xz * .55) * .7 + n2(vWp.xz * 2.7) * .3; float k = smoothstep(nz - .1, nz + .14, sc * 1.15); vec2 u = vWp.xz / 3.4; vec3 a = surfC(3., u), b = surfN(3., u).rgb; vec2 cp = vWp.xz * .35; float cr = smoothstep(.05, .0, abs(fbm2(cp * 1.3) - .5)) * smoothstep(.05, .3, sc); col = mix(col * (1. - .85 * cr) * (1. - .45 * smoothstep(0., .4, sc)), a * mix(.85, .3, smoothstep(.72, 1., sc)), k); gN = normalize(mix(gN, nrm(b.rg, 1.2), k)); gR = mix(gR, .95, k); gM *= 1. - k; } }
      if (burn > 0.){ col = mix(col, vec3(.018, .016, .014), clamp(burn, 0., 1.) * .9); gR = mix(gR, .95, clamp(burn, 0., 1.)); gGlass *= 1. - clamp(burn, 0., 1.); gE *= 1. - clamp(burn, 0., 1.); }
      if (!gl_FrontFacing){ col = vec3(.05, .047, .042); gE = vec3(0.); gM = 0.; gR = 1.; gGlass = 0.; gSpec = .02; gN = vec3(0., 0., 1.); }
      diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .04, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(gM, 0., 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(Tv * gN.x + Bv * gN.y + N0 * gN.z) * (gl_FrontFacing ? 1. : -1.);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n vec3 f0 = vec3(gSpec) * mix(vec3(1.), vec3(.86, .97, 1.08), gGlass); material.specularColor = f0; material.specularColorBlended = mix(f0, diffuseColor.rgb, metalnessFactor); if (gGlass > .5) material.roughness = max(roughnessFactor, .045);')
      .replace('#include <aomap_fragment>', `float sv = skyVis(vWp + inverseTransformDirection(N0, viewMatrix) * 5.); reflectedLight.indirectDiffuse *= gAO * (mix(.36, 1., sv) + .25 * (1. - sv) * sv * 4.) * mix(vec3(1.12, 1., .86), vec3(1.), sv); reflectedLight.indirectSpecular *= mix(.3, 1., sv) * mix(gAO, 1., gGlass); float fr = gGlass * (gSpec + (1. - gSpec) * pow(1. - saturate(dot(normal, Vv)), 5.)); totalEmissiveRadiance += gE * (1. - fr) * .9;`);
  }; m.customProgramCacheKey = () => cut ? 'city_cut' : 'city'; return m;
}
