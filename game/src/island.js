// Đảo khủng long: bản đồ thứ hai. Đất dựng từ bản đồ độ cao data/dao_cao.bin; nước, thác, dung nham, đá, cây lấy từ dao.bin và dao_cay.bin.
// Lớp này trả lời cùng những câu hỏi như City (floor, ray, around, cellAt...) nên robot, chiêu, khói bụi chạy được trên cả hai bản đồ. Đảo không có nhà; đá thì đập vỡ được (smash).
import * as THREE from 'three';
import { G, HALF, SKYH, NOISE, FBM, VIS, HILL, GLOW, hillLit, worldLit, thru, layers, loadNoise } from './material.js';
import { mapKey } from './map.js';
import { openSky } from './city.js';
import { SUN } from './sky.js';
import { glb } from './load.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, NONE = new Set(), SPAN = (2 * HALF).toFixed(1);
const SAO = mapKey === 'sao', THANH = mapKey === 'thanh', VUONG = mapKey === 'vuong', LAYERS = VUONG ? ['v_lat', 'v_rung', 'v_co', 'v_dat', 'v_da', 'v_gach'] : SAO ? ['bui', 'reu', 'mach', 'bun', 'da', 'tinh'] : THANH ? ['t_lat', 'd_co', 'd_rung', 'd_dat', 't_tuong', 't_gach'] : ['cat', 'co', 'rung', 'dat', 'da', 'nham'], TILE = 12;   // thứ tự lớp đất trong shader; một ô ảnh trải mấy mét
const CHUNKS = 16, LODS = [1, 2, 4, 8], NEAR = [150, 330, 620];          // đất chia 16 x 16 mảng, xa dần thì lưới thưa dần
export const STEEP = .64;                                                // pháp tuyến đứng dưới mức này (dốc hơn 50 độ) thì không đi lên được
export const ROCK = { da_a: [1, 1], da_b: [1, 1], da_c: [1, 1], cot_da_a: [.8, 4], cot_da_b: [.8, 4], bazan: [.85, 3], tree_cothu: [0, 0, 2.6], tree_bachtan: [0, 0, 1.7] };   // vật chắn đường: [phần bán kính hộp, chịu mấy cú mới vỡ, bán kính thân cây]

// ---------------------------------------------------------------- ảnh sóng: r, g độ dốc, b độ cao, a mạng bọt; lặp liền mạch
const waveTex = () => {
  const S = 256, W = [], d = new Uint8Array(S * S * 4), sx = new Float32Array(S * S), sz = new Float32Array(S * S), h = new Float32Array(S * S); let sd = 5; const rnd = () => { sd = Math.imul(sd ^ sd >>> 15, 2246822519) + 1 | 0; return (sd >>> 0) / 4294967296; };
  while (W.length < 34) { const a = Math.round(rnd() * 22 - 11), b = Math.round(rnd() * 22 - 11), k = Math.hypot(a, b); if (k > 1 && k < 11.5) W.push([a * 6.2832, b * 6.2832, 1 / k ** 1.55, rnd() * 6.283]); }
  let ms = 0, mh = 0; for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o++) { const x = i / S, z = j / S; for (const [a, b, m, p] of W) { const t = a * x + b * z + p, c = Math.cos(t) * m; h[o] += Math.sin(t) * m; sx[o] += c * a; sz[o] += c * b; } ms = Math.max(ms, Math.abs(sx[o]), Math.abs(sz[o])); mh = Math.max(mh, Math.abs(h[o])); }
  const C = 11, px = Array.from({ length: C * C }, () => [rnd(), rnd()]); for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o++) { const x = i / S * C, z = j / S * C, ci = Math.floor(x), cj = Math.floor(z); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const p = px[(ci + q + C) % C + C * ((cj + r + C) % C)], e = Math.hypot(ci + q + p[0] - x, cj + r + p[1] - z); if (e < a) { b = a; a = e; } else if (e < b) b = e; } d[o * 4] = 127.5 + sx[o] / ms * 127; d[o * 4 + 1] = 127.5 + sz[o] / ms * 127; d[o * 4 + 2] = 127.5 + h[o] / mh * 127; d[o * 4 + 3] = 255 * clamp(1 - (b - a) * 2.6, 0, 1); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};
const U = { tGc: { value: null }, tGn: { value: null }, tA: { value: null }, tB: { value: null }, tWave: { value: null }, mean: { value: LAYERS.map(() => V(.3, .3, .3)) } };
const world = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec2 vF;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp = cameraPosition + mvPosition.xyz * mat3(viewMatrix); vF = uv;'); };
const LUV = `vec2 lu = vWp.xz / ${SPAN} + .5; bool inside = max(abs(lu.x - .5), abs(lu.y - .5)) < .4995;`;
// Ảnh đá phủ theo ba hướng: mặt nào quay về đâu thì chiếu từ hướng đó.
const TRI = /* glsl */`
  void tri(float l, vec3 w, vec3 gx, vec3 gy, vec3 n, float k, out vec3 c, out vec3 nw, out float r){ vec3 b = pow(abs(n), vec3(5.)); b /= b.x + b.y + b.z; c = vec3(0.); vec3 add = vec3(0.); r = 0.; vec3 dx = gx * k, dy = gy * k; w *= k; float s = 0.;
    if (b.y > .08){ vec2 u = vec2(w.x, -w.z); vec3 t = textureGrad(tGn, vec3(u, l), vec2(dx.x, -dx.z), vec2(dy.x, -dy.z)).rgb; c += b.y * textureGrad(tGc, vec3(u, l), vec2(dx.x, -dx.z), vec2(dy.x, -dy.z)).rgb; r += b.y * t.b; add += b.y * vec3(t.x * 2. - 1., 0., 1. - t.y * 2.); s += b.y; }
    if (b.x > .08){ vec2 u = w.zy; vec3 t = textureGrad(tGn, vec3(u, l), dx.zy, dy.zy).rgb; c += b.x * textureGrad(tGc, vec3(u, l), dx.zy, dy.zy).rgb; r += b.x * t.b; add += b.x * vec3(0., t.y * 2. - 1., t.x * 2. - 1.); s += b.x; }
    if (b.z > .08){ vec2 u = w.xy; vec3 t = textureGrad(tGn, vec3(u, l), dx.xy, dy.xy).rgb; c += b.z * textureGrad(tGc, vec3(u, l), dx.xy, dy.xy).rgb; r += b.z * t.b; add += b.z * vec3(t.x * 2. - 1., t.y * 2. - 1., 0.); s += b.z; }
    c /= s; r /= s; nw = add / s; }`;

// Hành tinh: gân sáng chạy trong thảm tơ nấm và khe đá thuỷ tinh, nhịp sáng lan chậm như máu chảy. Lớp rêu ánh tím, chỗ trũng ngả lục.
const VEIN = /* glsl */`col *= mix(vec3(1.), mix(vec3(1.16, .86, 1.22), vec3(.74, 1.08, 1.10), smoothstep(.34, .64, fbm2(vWp.xz * .0068 + 3.))), .35 + .65 * green);
        gE = vec3(0.); float vm = w[2], vt = w[5]; if (vm + vt > .03){ vec2 vq = vWp.xz + (vec2(mid, fbm2(vWp.zx * .09 + 21.)) - .5) * 9.; float a1 = texture(tWave, vq / 74.).a, a2 = texture(tWave, vq.yx / 29. + .3).a, pool = smoothstep(.40, .66, fbm2(vWp.xz * .017 + 50.)), beat = .5 + .5 * sin(time * .8 - length(vWp.xz) * .045 + big * 14.); vec3 hue = mix(vec3(.05, 1., .70), vec3(.62, .14, 1.), smoothstep(.40, .62, fbm2(vWp.xz * .0052 + 12.)));
          float silk = smoothstep(.64, .42, vr), crack = smoothstep(.62, .84, tr); gE = hue * vm * (silk * (.10 + .55 * pool) * (.35 + .9 * beat * beat) + pool * (pow(a1, 7.) * 1.5 + pow(a2, 10.) * .5 * fine) * (.22 + .9 * beat * beat)); vec3 cw = vec3(vWp.x + vWp.y * .8, vWp.z - vWp.y * .6, 0.); float c1 = texture(tWave, cw.xy / 41. + .17).a; gE += mix(vec3(.58, .20, 1.), vec3(.10, .85, 1.), pool) * vt * (crack * (.25 + .5 * beat) + pow(c1, 10.) * 1.1 * (.35 + .8 * beat) + .012); }`;
// Ruộng ngoài thành: từng thửa một màu, luống chạy theo hướng riêng của thửa.
const FIELD = /* glsl */`if (w[2] > .02){ vec2 fp = floor(vWp.xz / vec2(74., 58.)), fq = h22(fp); float fa = fq.x * 3.1416, fl = sin(dot(vWp.xz, vec2(cos(fa), sin(fa))) * 2.1) * .5 + .5; vec3 fc = mix(vec3(.30, .235, .075), mix(vec3(.13, .17, .045), vec3(.17, .115, .06), step(.66, fq.y)), step(.4, fq.y)); col = mix(col, fc * mix(.72, 1.15, fl * fine + .5 * (1. - fine)) * mix(.8, 1.15, mid), w[2] * .82); }`;
// Hồ trên hành tinh: nước đen phẳng như gương soi cả hành tinh trên trời, dưới mặt nước là những dòng sinh vật phát sáng uốn lượn, viền bờ sáng theo nhịp vỗ.
const BRINE = /* glsl */`{ vec2 q = w * .017 + vec2(time * .006, -time * .004), q1 = q + 1.9 * vec2(fbm2(q * .9 + 3.), fbm2(q * .9 + 31.)); float r1 = 1. - abs(fbm2(q1) * 2. - 1.), r2 = 1. - abs(fbm2(q1 * 3.1 + time * .01 + 9.) * 2. - 1.), pool = smoothstep(.36, .66, fbm2(q * .7 + 60.)); vec3 hue = mix(vec3(.03, 1., .72), vec3(.46, .18, 1.), smoothstep(.44, .64, fbm2(w * .009 + 5.))); float dots = smoothstep(.80, .96, n2(w * 1.9 + sl * .6 + time * .05)) * nearK;
  gE = hue * (pow(r1, 9.) * .30 * (.25 + pool) + pow(r2, 12.) * .20 * pool + dots * .5 * pool * pow(r1, 3.) + foam * .42 + .012) * smoothstep(.0, .5, dep + .4); diffuseColor.rgb = mix(vec3(.004, .036, .042), vec3(.002, .008, .020), 1. - exp(-dep * .35)); clear = max(clear, .72); }`;

/** Đất: sáu lớp bề mặt trộn theo hai ảnh phân vùng, lớp nào không có mặt ở điểm đó thì không đọc ảnh. */
function soil() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'dat';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uVis: G.vis, tNoise: G.noise, tScar: G.scar, time: G.time }); hillLit(s); world(s); s.vertexShader = s.vertexShader.replace('vF = uv;', 'vF = vec2(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tGc, tGn; uniform sampler2D tA, tB, tScar, tWave; uniform vec3 mean[6]; uniform float time; varying vec3 vWp; varying vec2 vF; ${NOISE} ${FBM} ${VIS} ${HILL} ${GLOW} ${TRI} float gR, gS; vec3 gN, gE;`)
      .replace('#include <map_fragment>', `${LUV} vec4 L = texture(tLand, lu), A = texture(tA, lu), B = texture(tB, lu); float dist = length(vViewPosition); vec3 N0 = normalize(vec3(L.x, sqrt(max(.03, 1. - L.x * L.x - L.y * L.y)), L.y));
        float big = fbm2(vWp.xz * .019), mid = fbm2(vWp.xz * .11 + 7.), w[6]; w[0] = A.r; w[2] = A.g; w[3] = A.b; w[4] = B.r; w[5] = B.g; w[1] = max(0., 1. - A.r - A.g - A.b - B.r - B.g);
        vec2 u = vec2(vWp.x, -vWp.z) / ${TILE.toFixed(1)}, dx = dFdx(u), dy = dFdy(u), u2 = mat2(.8, .6, -.6, .8) * u * .29 + .37; vec3 gx = dFdx(vWp), gy = dFdy(vWp), col = vec3(0.), nn = vec3(0.); float sum = 0., rough = 0., ${SAO ? 'vr = 1., tr = 0.,' : ''} farK = smoothstep(25., 220., dist), fine = 1. - smoothstep(90., 420., dist);
        for (int i = 0; i < 6; i++){ float k = w[i]; if (k < .02) continue; float l = float(i); vec3 c, n; float r;
          if (i > 3) ${SAO ? '{' : ''} tri(l, vWp, gx, gy, N0, ${(1 / TILE).toFixed(6)}, c, n, r); ${SAO ? 'if (i == 5) tr = r; }' : ''} else { c = textureGrad(tGc, vec3(u, l), dx, dy).rgb; vec3 t = textureGrad(tGn, vec3(u, l), dx, dy).rgb; r = t.b; n = vec3(t.x * 2. - 1., 0., 1. - t.y * 2.); ${SAO ? 'if (i == 2) vr = r;' : ''} c = mix(c, textureGrad(tGc, vec3(u2, l), dx * .29, dy * .29).rgb, .28 + .34 * farK); }
          /* lớp nào nổi cao hơn (chỗ sáng của ảnh) thì lấn lên trên: mép giữa hai lớp lởm chởm như thật */ float up = dot(c, vec3(.33)) / max(dot(mean[i], vec3(.33)), .02); k *= .12 + pow(clamp(k * 1.25 + (up - 1.) * .55 + (mid - .5) * .5, 0., 1.6), 3.); col += c * k; nn += n * k; rough += r * k; sum += k; }
        sum = max(sum, 1e-4); col /= sum; nn /= sum; rough /= sum; ${VUONG ? 'rough = max(rough, .8);' : ''} float green = clamp(w[1] + w[2] * .6, 0., 1.); col *= mix(.72, 1.24, big) * mix(.88, 1.1, mid); ${SAO ? VEIN : (THANH ? FIELD : '') + `col *= mix(vec3(1.), mix(${VUONG ? 'vec3(1.06, .98, .86), vec3(.84, .94, .96)' : 'vec3(1.18, 1.04, .72), vec3(.82, 1.04, .86)'}, smoothstep(.34, .64, fbm2(vWp.xz * .0068 + 3.))), green);`}
        float sc = texture(tScar, lu).r; if (sc > .01){ float nz = fbm2(vWp.xz * .55) * .7 + n2(vWp.xz * 2.7) * .3, k = smoothstep(nz - .1, nz + .14, sc * 1.15); vec3 a = textureGrad(tGc, vec3(u * 2.3, 3.), dx * 2.3, dy * 2.3).rgb; col = mix(col * (1. - .4 * smoothstep(0., .4, sc)), a * mix(.8, .28, smoothstep(.7, 1., sc)), k); nn *= 1. - .3 * k; rough = mix(rough, .95, k); }
        float wl = 1.1 + .5 * sin(time * .6 + vWp.x * .03) , wet = max(B.b * .85, smoothstep(wl + .5, wl - .9, vWp.y)); col *= mix(1., .5, wet); rough = mix(rough, .34, wet * .75);
        if (vWp.y < 0.){ float d = -vWp.y; vec2 c1 = vWp.xz / 15. + time * vec2(.02, .013), c2 = vWp.zx / 11. - time * vec2(.017, .011); float ca = texture(tWave, c1).a * texture(tWave, c2).a; col *= 1. + 2.4 * ca * exp(-d * .35) * smoothstep(0., .6, d) * fine; }
        ${SAO ? 'gE *= 1. - smoothstep(.15, .5, sc);' : ''} gN = normalize(N0 + nn * mix(.35, .95, fine)); gR = clamp(rough, .05, 1.); gS = mix(.035, .05, wet); diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * gN);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = material.specularColorBlended = vec3(gS);')
      .replace('#include <aomap_fragment>', 'float sv = skyVis(vWp + N0 * 4.); reflectedLight.indirectDiffuse *= mix(.3, 1., sv) * mix(vec3(1.06, 1.02, .9), vec3(1.), sv); reflectedLight.indirectSpecular *= mix(.2, 1., sv) * (1. - .7 * gR);' + (GLOW && ' reflectedLight.indirectDiffuse += diffuseColor.rgb * glowAt(vWp);') + (SAO ? ' totalEmissiveRadiance += gE;' : '')); if (GLOW) s.uniforms.tGlow = G.glow;
  }; m.customProgramCacheKey = () => 'dat'; return m;
}

/** Nước: nhìn thấu chỗ nông, sẫm dần theo độ sâu thật của đáy, bọt viền bờ. flow: nước chảy theo uv.y của lưới (sông). calm: sóng nhỏ bớt. */
function water({ flow = false, calm = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .1, metalness: 0, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.name = 'nuoc'; if (flow) m.defines = { ...m.defines, FLOW: 1 }; m.forceSinglePass = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uVis: G.vis, tNoise: G.noise, tWave: U.tWave, time: G.time, tSky: G.sky }); hillLit(s); world(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vWp; varying vec2 vF; uniform sampler2D tWave, tSky; uniform float time; ${NOISE} ${FBM} ${VIS} ${HILL} ${GLOW} float foam, clear; vec3 gN, gE;`)
      .replace('#include <map_fragment>', `${LUV} float dist = length(vViewPosition), bed = inside ? mix(texture(tLand, lu).b, -40., smoothstep(.945, .998, 2. * max(abs(lu.x - .5), abs(lu.y - .5)))) : -40., dep = vWp.y - bed; vec2 w = vWp.xz; float nearK = 1. - smoothstep(60., 420., dist);
        #ifdef FLOW
        vec2 f = vec2(vF.x * 20., vF.y); vec3 a = texture(tWave, f / vec2(17., 26.) - vec2(0., time * .30)).xyz, b = texture(tWave, f.yx / vec2(13., 9.) - vec2(time * .52, 0.)).xyz; vec2 sl = (a.xy * 2. - 1.) * .9 + (b.yx * 2. - 1.) * .6 * nearK; float lace = texture(tWave, f / vec2(12., 30.) - vec2(0., time * .26)).a, edge = min(vF.x, 1. - vF.x);
        #else
        vec3 a = texture(tWave, w / 31. + time * vec2(.021, .013)).xyz, b = texture(tWave, w.yx / 11.3 + time * vec2(-.04, .031)).xyz, c = texture(tWave, w / 97. - time * vec2(.008, .004)).xyz; vec2 sl = (a.xy * 2. - 1.) * .6 + (b.yx * 2. - 1.) * .45 * nearK + (c.xy * 2. - 1.) * .7; float lace = max(texture(tWave, w / 15. + sl * .03 + time * .006).a, texture(tWave, w.yx / 8.3 - time * .009).a * .8);
        #endif
        sl *= ${calm.toFixed(2)}; gN = normalize(vec3(-sl.x * ${SAO ? '.07' : '.24'}, 1., -sl.y * ${SAO ? '.07' : '.24'})); float wob = fbm2(w * .05 + time * .02);
        #ifdef FLOW
        foam = smoothstep(.16, .0, edge + (wob - .5) * .12) * .8 + smoothstep(1.3, .1, dep) * .5;
        #else
        float shore = smoothstep(1.5, .0, dep + (wob - .5) * 1.5), band = smoothstep(.55, 1., sin(dep * 1.75 + time * .85 + wob * 10.)) * smoothstep(3.4, 1., dep) * smoothstep(.38, .7, wob) * ${(calm > .8 ? .55 : .1).toFixed(2)}; foam = max(shore * .95, band);
        #endif
        foam = clamp(foam * (.35 + 1.1 * lace), 0., 1.); foam = smoothstep(.22, .72, foam) * .92; vec3 Vw = normalize(cameraPosition - vWp); float path = dep / max(abs(Vw.y), .32); vec3 body = mix(${VUONG ? 'vec3(.014, .026, .024), vec3(.0025, .0055, .008)' : 'vec3(.045, .31, .29), vec3(.006, .062, .095)'}, 1. - exp(-dep * .13)); body *= .85 + .3 * wob;
        clear = clamp(1. - exp(-path * .34), 0., 1.); clear = max(clear, foam); ${VUONG ? 'clear = max(clear, .86); foam *= .06;' : ''} diffuseColor.rgb = mix(body, vec3(${VUONG ? '.30, .33, .35' : '.82, .87, .88'}), foam); ${SAO ? BRINE : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.07, .2, smoothstep(40., 900., dist)), .9, foam);').replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * gN);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = material.specularColorBlended = vec3(.021 * (1. - foam));')
      .replace('#include <aomap_fragment>', 'float sv = skyVis(vWp + vec3(0., 3., 0.)); reflectedLight.indirectDiffuse *= mix(.35, 1., sv); reflectedLight.indirectSpecular *= mix(.35, 1., sv)' + (SAO ? ' * 1.9' : '') + ';')
      .replace('#include <opaque_fragment>', 'vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float al = clamp(clear + max(sp.r, sp.b) * .15, 0., 1.); gl_FragColor = vec4(totalDiffuse * clear + sp' + (SAO ? ' + gE' : '') + ', al);')
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n vec3 f0 = aerial(vec3(0.), vFogRay); gl_FragColor.rgb = gl_FragColor.rgb * (aerial(vec3(1.), vFogRay) - f0) + f0 * al; float melt = smoothstep(1800., 6200., length(vFogRay.xz)); if (melt > 0.) gl_FragColor = mix(gl_FragColor, vec4(textureLod(tSky, vec2(atan(vFogRay.z, vFogRay.x) / 6.2831853, .05), 2.).rgb, 1.), melt); /* mép biển tan vào màu chân trời */\n#endif');
  }; m.customProgramCacheKey = () => 'nuoc' + flow + calm; return m;
}

/** Thác: dải nước trắng rơi nhanh dần, hai bên mép tơi ra. */
function falls() {
  const m = new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0, transparent: true, side: THREE.DoubleSide }); m.name = 'thac'; m.forceSinglePass = true;
  return worldLit(m, s => { Object.assign(s.uniforms, { tWave: U.tWave, time: G.time }); s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vF;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vF = uv;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vF; uniform sampler2D tWave; uniform float time;')
    .replace('#include <map_fragment>', 'float v = vF.y - time * 21.; float q = texture(tWave, vec2(vF.x * 1.7, v / 46.)).b * .55 + texture(tWave, vec2(vF.x * 4.1 + .3, v / 23.)).b * .45, e = min(vF.x, 1. - vF.x); float thick = smoothstep(.34, .62, q); diffuseColor = vec4(mix(vec3(.30, .47, .50), vec3(.92, .96, .97), thick), smoothstep(.0, .13, e + (q - .5) * .22) * mix(.62, .97, thick));'); });
}

/** Dung nham: vỏ đen nứt, khe đỏ rực trôi chậm. */
function lava() {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, emissive: 0xffffff }); m.name = 'dung_nham';
  return worldLit(m, s => { Object.assign(s.uniforms, { tWave: U.tWave, time: G.time }); s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vF;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vF = uv;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vF; uniform sampler2D tWave; uniform float time;')
    .replace('#include <map_fragment>', 'vec2 lw = vWp.xz + vec2(0., vWp.y); float e = min(vF.x, 1. - vF.x) * 2., l1 = texture(tWave, lw / 46. + vec2(0., time * .010)).a, l2 = texture(tWave, lw / 17. + vec2(0., time * .016)).a, pool = fbm2(lw * .05 + time * .03); float crack = pow(l1, 3.) * 1.1 + pow(l2, 4.) * .55, heat = smoothstep(.40, .72, pool) * smoothstep(.1, .8, e), hot = clamp(crack * (.45 + .9 * heat) + heat * .22 * (.5 + l2), 0., 1.3); diffuseColor.rgb = vec3(.030, .024, .022) * (.7 + .6 * pool);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = mix(vec3(1.5, .10, .008), vec3(15., 4.2, .5), smoothstep(.15, .95, hot)) * smoothstep(.03, .45, hot);'); });
}

/** Đá đặt lẻ: màu đỉnh nhân với ảnh đá phủ ba hướng. l: lớp ảnh (4 đá vách, 5 đá núi lửa). */
export const rockMat = l => { const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, vertexColors: true }); m.name = SAO ? l === 5 ? 'da_tinh' : 'da_vach' : l === 5 ? 'da_nham' : 'da_vach'; return worldLit(m, s => {
  thru(s); Object.assign(s.uniforms, { tGc: U.tGc, tGn: U.tGn, mean: U.mean }); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', `varying vec3 vWp; precision highp sampler2DArray; uniform sampler2DArray tGc, tGn; uniform vec3 mean[6]; ${TRI} vec3 rC, rN; float rR;`)
    .replace('#include <color_fragment>', `vec3 rw = inverseTransformDirection(normalize(vNormal), viewMatrix); tri(${l}., vWp, dFdx(vWp), dFdy(vWp), rw, ${(1 / 9).toFixed(5)}, rC, rN, rR); float rt = smoothstep(.55, .95, rw.y) * smoothstep(.42, .6, fbm2(vWp.xz * .21));\n#include <color_fragment>\n diffuseColor.rgb *= rC / max(dot(mean[${l}], vec3(.33)), .03) * ${SAO ? l === 5 ? '.62' : '.3' : VUONG ? l === 5 ? '.22' : '.22' : THANH ? '.56' : l === 5 ? '.14' : '.56'} * mix(.8, 1.15, fbm2(vWp.xz * .09)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SAO ? '.045, .075, .085' : VUONG ? '.045, .058, .038' : '.07, .11, .03'}) * (.6 + rC.g), rt * ${SAO ? '.55' : VUONG ? '.4' : THANH ? '.12' : l === 5 ? '.15' : '.7'});`)
    .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix) * rN * .8);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rR, .4, 1.);'); }); };

export class Island {
  static files = { map: 'dao', tex: 'd' };
  /** Tải mọi thứ cần trước khi vào đảo. tick: gọi mỗi khi xong một phần. */
  static async load(tick = () => {}, sharp = 8) {
    const F = this.files;
    const raw = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return r; }, im = (f, c) => layers(LAYERS.map(n => `data/tex/${n.includes('_') ? n : F.tex + '_' + n}_${f}.webp`), 1024, sharp, c).then(t => { tick(); return t; }), map = n => layers([`data/${F.map}_phan_${n}.webp`], 1024, 4, false, false).then(a => { const t = new THREE.DataTexture(a.image.data, 1024, 1024); a.dispose(); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; tick(); return t; });
    loadNoise(); const [info, high, gc, gn, a, b, g] = await Promise.all([raw(`data/${F.map}.json`).then(r => r.json()), raw(`data/${F.map}_cao.bin`).then(async r => { const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); return new Uint16Array(h[0] === 0x1f && h[1] === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b); }), im('c', true), im('n', false), map('a'), map('b'), glb(`data/${F.map}.bin`)]);
    U.tGc.value = gc; U.tGn.value = gn; U.tA.value = a; U.tB.value = b; U.tWave.value = waveTex(); const lin = v => (v /= 255) < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, d = gc.image.data, q = 1024 * 1024 * 4; U.mean.value = LAYERS.map((_, i) => { const c = [0, 0, 0]; let n = 0; for (let o = i * q; o < (i + 1) * q; o += 4 * 97) { for (let j = 0; j < 3; j++) c[j] += lin(d[o + j]); n++; } return V(...c.map(x => x / n)); });
    return { info, high, g };
  }
  constructor(scene, { info, high, g }) {
    Object.assign(this, { scene, info, kind: 'dao', hilly: true /* đất dốc, không có nhà */, buildings: [], blocks: [], lanes: [], hurt: [], moving: [], X: { roads: [], blocks: [] }, Z: { roads: [], blocks: [] }, spots: { tree: [], lamp: [], park: [], street: [], roof: [], wall: [], bush: [], light: [] } });
    const c = info.cao, n = this.n = c.n, k = (c.max - c.min) / 65535; this.cs = 2 * HALF / (n - 1); this.H = new Float32Array(n * n); for (let i = 0; i < n * n; i++) this.H[i] = c.min + high[i] * k;
    this.home = info.ra_san; this.lakes = info.ho ?? []; this.river = info.song ?? []; this.fire = info.nui_lua; this.stones = []; this.sg = Array.from({ length: 32 * 32 }, () => []); this.land(); this.bakeVis(); this.ground(); this.waters(g); this.things = g; this.t = 0; this.smokeT = 0; this.mistT = 0;
  }
  // ---------------------------------------------------------------- độ cao
  /** Độ cao mặt đất, đúng bằng lưới tam giác đang vẽ. */
  high(x, z) { const n = this.n, u = clamp((x + HALF) / this.cs, 0, n - 1.001), v = clamp((z + HALF) / this.cs, 0, n - 1.001), i = u | 0, k = v | 0, a = u - i, b = v - k, o = i + k * n, H = this.H; return a + b < 1 ? H[o] + (H[o + 1] - H[o]) * a + (H[o + n] - H[o]) * b : H[o + n + 1] + (H[o + n] - H[o + n + 1]) * (1 - a) + (H[o + 1] - H[o + n + 1]) * (1 - b); }
  base(x, z) { return this.high(x, z); }
  /** Pháp tuyến mặt đất, làm mượt trên chừng e mét. */
  slope(x, z, e = 3, o = V()) { return o.set(this.high(x - e, z) - this.high(x + e, z), 2 * e, this.high(x, z - e) - this.high(x, z + e)).normalize(); }
  /** Mặt nước ở chỗ này, hoặc null nếu là đất khô. */
  water(x, z) { const h = this.high(x, z); if (h < 0) return 0; if (this.wet) { const n = this.wn, i = clamp(Math.floor((x + HALF) / (2 * HALF) * n), 0, n - 1), k = clamp(Math.floor((z + HALF) / (2 * HALF) * n), 0, n - 1), w = this.wet[i + k * n]; if (w > h) return w; } return null; }
  /** Mặt trên cùng: đất hoặc nước. */
  top(x, z) { return Math.max(this.high(x, z), this.water(x, z) ?? -99); }
  floor(x, y, z) { let h = this.high(x, z); for (const s of this.near(x, z)) { if (s.r0 || s.it?.gone) continue; const d = Math.hypot(x - s.x, z - s.z); if (d < s.r) { const t = s.y + s.h * Math.sqrt(1 - (d / s.r) ** 2); if (t <= y && t > h) h = t; } } return h; }
  onWalk() { return false; }
  around() { return NONE; }
  /** Điểm này có nằm trong tảng đá không. */
  cellAt(x, y, z) { for (const s of this.near(x, z)) if (!s.r0 && !s.it.gone && ((x - s.x) / s.r) ** 2 + ((z - s.z) / s.r) ** 2 + (Math.max(0, y - s.y) / s.h) ** 2 < 1) return { stone: s }; return null; }
  /** Chỗ đặt chân: đất ngay dưới người, hơi nghiêng về phía chân đứng cao hơn. */
  stand(x, y, z) { const f = this.floor(x, y, z); let a = 0; for (const [i, k] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) a = Math.max(a, this.floor(x + i, y, z + k) - f); return f + Math.min(a, 3) * .3; }
  ray(o, d, max) { // dò dọc tia: càng cao hơn mặt đất thì bước càng dài, chạm rồi thì chia đôi cho sát
    let t = 0, was = 0, hit = null; while (t < max) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y > 240 && d.y >= 0) break; const g = y - Math.max(this.high(x, z), d.y < 0 ? 0 : -99); if (g < 0) { let a = was, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2, h = Math.max(this.high(o.x + d.x * m, o.z + d.z * m), d.y < 0 ? 0 : -99); if (o.y + d.y * m < h) b = m; else a = m; } hit = { ground: true, t: b }; break; } was = t; t += Math.max(1.2, g * .55); }
    let bt = hit ? hit.t : max; const seen = this.seen ??= new Set(); seen.clear(); for (let q = 0; q <= bt + 20; q += 20) for (const s of this.near(o.x + d.x * q, o.z + d.z * q)) { if (seen.has(s) || s.it?.gone || s.r0) continue; seen.add(s); const ex = (o.x - s.x) / s.r, ey = (o.y - s.y) / s.h, ez = (o.z - s.z) / s.r, dx = d.x / s.r, dy = d.y / s.h, dz = d.z / s.r, a = dx * dx + dy * dy + dz * dz, b = ex * dx + ey * dy + ez * dz, c = ex * ex + ey * ey + ez * ez - 1, D = b * b - a * c; if (D < 0 || c < 0) continue; const u = (-b - Math.sqrt(D)) / a; if (u > 0 && u < bt) { bt = u; hit = { stone: s, t: u }; } } return hit;
  }
  // ---------------------------------------------------------------- đi lại
  /** Chặn người đi: vách dốc thì đẩy ra, đá và thân cây to cũng vậy. P: robot hay thú, có pos và vel. */
  block(P, rad, smash) {
    const p = P.pos, v = P.vel, push = (nx, nz, d) => { p.x += nx * d; p.z += nz * d; const c = v.x * nx + v.z * nz; if (c < 0) { v.x -= c * nx; v.z -= c * nz; } };
    for (const [a, b, up] of [[0, 0, 0], [rad * .8, 0, 5], [-rad * .8, 0, 5], [0, rad * .8, 5], [0, -rad * .8, 5]]) { const x = p.x + a, z = p.z + b, h = this.high(x, z); if (h <= p.y + up + .05) continue; const n = this.slope(x, z, 2); if (n.y > STEEP) continue; const l = Math.hypot(n.x, n.z) || 1; push(n.x / l, n.z / l, Math.min(5, (h - p.y - up) * n.y / l)); }
    for (const s of this.near(p.x, p.z)) { if (s.it?.gone) continue; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || .01; if (s.r0) { if (p.y > s.y + s.h || d > s.r0 + rad * .6) continue; } else { const t = p.y + 2.6 - s.y; if (t > s.h) continue; if (d > s.r * Math.sqrt(1 - Math.max(0, t / s.h) ** 2) + rad * .55) continue; } if (smash?.(s)) continue; push(dx / d, dz / d, Math.min(4, (s.r0 || s.r) + rad * .55 - d)); }
  }
  /** Thú đi được chỗ này không: không dốc quá, không lội quá `deep` mét, không vào miệng núi lửa. */
  walk(x, z, deep = 2.5) { if (Math.abs(x) > HALF - 30 || Math.abs(z) > HALF - 30) return false; const h = this.high(x, z), w = this.water(x, z); return !(w !== null && w - h > deep) && this.slope(x, z, 5).y > .8 && !(this.fire && Math.hypot(x - this.fire.x, z - this.fire.z) < this.fire.r + 25); }
  /** Chỗ trống đủ rộng cho con thú bán kính r: đi được, không vướng đá tảng hay thân cây to. */
  open(x, z, r, deep) { if (!this.walk(x, z, deep)) return false; for (const s of this.near(x, z)) if (!s.it.gone && Math.hypot(x - s.x, z - s.z) < (s.r0 || s.r) + r) return false; return true; }
  // ---------------------------------------------------------------- đá và cây to
  si(v) { return clamp(Math.floor((v + HALF) / (2 * HALF) * 32), 0, 31); }
  near(x, z) { return this.sg[this.si(x) + 32 * this.si(z)]; }
  /** Ghi một vật chắn đường. */
  stone(it, box) { const K = ROCK[it.name]; if (!K) return; const r0 = (K[2] ?? 0) * it.s, r = r0 || Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 * it.s * K[0], h = box.max.y * it.s, s = { it, x: it.x, z: it.z, y: it.y, r, r0, h, hp: K[1] }; if (!r0 && h < 2.2) return; this.stones.push(s); for (let i = this.si(s.x - r - 6); i <= this.si(s.x + r + 6); i++) for (let k = this.si(s.z - r - 6); k <= this.si(s.z + r + 6); k++) this.sg[i + 32 * k].push(s); }
  /** Đòn đánh trúng đá: đá vỡ tung. Trả về số mảnh, tính điểm như ô nhà. */
  smash(p, r, { dir = null, force = 16 } = {}) {
    let n = 0; const { props, fx } = this, seen = new Set(); if (!props) return 0; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const s of this.near(p.x + a, p.z + b)) { if (s.r0 || s.it.gone || seen.has(s)) continue; seen.add(s); if (Math.hypot(p.x - s.x, clamp(p.y, s.y, s.y + s.h) - p.y, p.z - s.z) > r + s.r * .8) continue; s.hp -= clamp(r / 9, .5, 1.6); const c = V(s.x, s.y + s.h * .45, s.z), q = V(), v = V(), big = s.hp <= 0; fx.dust(c, s.r * (big ? 1 : .5), big ? 7 : 3, { up: 3, life: 3.4, col: this.grit(s) }); n += big ? 8 + Math.round(s.r) : 2;
      for (let i = big ? 7 + Math.min(9, s.r | 0) : 3; i > 0; i--) { q.set(R(-.7, .7) * s.r, R(.1, .9) * s.h, R(-.7, .7) * s.r).add(V(s.x, s.y, s.z)); v.copy(q).sub(p).normalize().multiplyScalar(force * R(.3, .9)); if (dir) v.addScaledVector(dir, force * R(.2, .8)); v.y += R(3, 12); const [name, k] = this.shard(s); props.body(name, q, v, null, k * R(.5, 1.1) * (big ? clamp(s.r * .42, .9, 3.4) : 1), 5, { life: R(16, 40) }); }
      if (big) props.remove(s.it); this.cracked(s, c, big); } return n;
  }
  /** Màu bụi, mảnh văng ra, và việc làm thêm lúc đá vỡ. Hành tinh đổi cho tinh thể và trứng. */
  grit() { return [.36, .34, .31]; }
  shard() { return ['chunk_' + (1 + Math.random() * 6 | 0), 1]; }
  cracked() {}
  // ---------------------------------------------------------------- dựng hình
  /** Ảnh gộp cho shader: pháp tuyến x, z; độ cao; độ cao bóng núi. */
  land(W = this.H) {   // W: độ cao chỉ dùng để tính bóng, thành có tường thì đưa bản đã chèn tường vào
    const { n, H, cs } = this, half = THREE.DataUtils.toHalfFloat, d = new Uint16Array(n * n * 4), S = new Float32Array(n * n).fill(-60), ax = Math.abs(SUN.x) > Math.abs(SUN.z), m = ax ? SUN.x : SUN.z, side = (ax ? SUN.z : SUN.x) / Math.abs(m), dir = Math.sign(m), drop = cs / Math.abs(m) * SUN.y, at = (a, b) => ax ? a + b * n : b + a * n;
    for (let q = 1; q < n; q++) { const a = dir > 0 ? n - 1 - q : q, p = a + dir; for (let b = 0; b < n; b++) { const t = clamp(b + side, 0, n - 1.001), j = t | 0, f = t - j, h = W[at(p, j)] * (1 - f) + W[at(p, j + 1)] * f, s = S[at(p, j)] * (1 - f) + S[at(p, j + 1)] * f; S[at(a, b)] = Math.max(-60, Math.max(h, s) - drop); } }
    for (let k = 0, o = 0; k < n; k++) for (let i = 0; i < n; i++, o++) { const dx = H[k * n + Math.max(0, i - 1)] - H[k * n + Math.min(n - 1, i + 1)], dz = H[Math.max(0, k - 1) * n + i] - H[Math.min(n - 1, k + 1) * n + i], l = Math.hypot(dx, 2 * cs, dz); d[o * 4] = half(dx / l); d[o * 4 + 1] = half(dz / l); d[o * 4 + 2] = half(H[o]); d[o * 4 + 3] = half(S[o]); }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.land.value = t;
  }
  bakeVis() {
    const N = this.vN = 104, H = this.vH = 26, c = 2 * HALF / N; this.hm = new Float32Array(N * N); for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { let s = 0; for (const a of [.25, .75]) for (const b of [.25, .75]) s += this.high((i + a) * c - HALF, (k + b) * c - HALF); this.hm[i + k * N] = Math.max(0, s / 4); } this.visData = new Uint8Array(N * N * H); openSky(this, 0, N - 1, 0, N - 1, true); this.visTex();
  }
  visTex() {
    const t = new THREE.Data3DTexture(this.visData, this.vN, this.vH, this.vN); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; G.vis.value = t;
  }
  ground() { // mỗi mảng một bộ đỉnh, bốn bộ tam giác thưa dần; viền ngoài có váy buông xuống che khe hở giữa hai mức
    const { n, H, cs } = this, q = (n - 1) / CHUNKS, W = q + 3, mat = this.mat = soil(), ix = LODS.map(s => { const c = [0]; for (let i = 0; i <= q; i += s) c.push(i + 1); c.push(q + 2); const a = []; for (let k = 0; k < c.length - 1; k++) for (let i = 0; i < c.length - 1; i++) { const p = c[i] + c[k] * W, r = c[i + 1] + c[k] * W, u = c[i] + c[k + 1] * W, v = c[i + 1] + c[k + 1] * W; a.push(p, u, r, r, u, v); } return new THREE.BufferAttribute(new Uint16Array(a), 1); });
    this.chunks = []; for (let ck = 0; ck < CHUNKS; ck++) for (let ci = 0; ci < CHUNKS; ci++) { const pos = new Float32Array(W * W * 3); let lo = 1e9, hi = -1e9; for (let k = 0, o = 0; k < W; k++) for (let i = 0; i < W; i++, o += 3) { const a = ci * q + clamp(i - 1, 0, q), b = ck * q + clamp(k - 1, 0, q), h = H[a + b * n], skirt = i === 0 || k === 0 || i === W - 1 || k === W - 1; pos[o] = a * cs - HALF; pos[o + 1] = skirt ? h - 7 : h; pos[o + 2] = b * cs - HALF; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const at = new THREE.BufferAttribute(pos, 3), nor = new THREE.BufferAttribute(new Int8Array(W * W * 4).fill(0), 4, true); for (let i = 1; i < nor.array.length; i += 4) nor.array[i] = 127; const c = q * cs, sph = new THREE.Sphere(V((ci + .5) * c - HALF, (lo + hi) / 2, (ck + .5) * c - HALF), Math.hypot(c / 2, c / 2, (hi - lo) / 2 + 4)), geos = ix.map(x => { const g = new THREE.BufferGeometry(); g.setAttribute('position', at); g.setAttribute('normal', nor); g.setIndex(x); g.boundingSphere = sph; return g; });
      const m = new THREE.Mesh(geos[3], mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); this.chunks.push({ m, geos, c: sph.center, r: c * .6 }); }
  }
  waters(g) {
    if (!SAO && !THANH && !VUONG) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(13000, 13000, 24, 24).rotateX(-Math.PI / 2), water()); sea.receiveShadow = true; sea.renderOrder = 2; this.scene.add(sea); this.sea = sea; } const mats = { nuoc_ho: water({ calm: .55 }), nuoc_song: water({ flow: true, calm: .8 }), nuoc_thac: falls(), dung_nham: lava() }; g.scene.updateMatrixWorld(true);
    this.pools = {}; g.scene.traverse(o => { if (!o.isMesh) return; let k = o; while (k && !(k.name in mats) && k.name !== 'xa') k = k.parent; if (!k) return; const m = new THREE.Mesh(o.geometry, k.name === 'xa' ? worldLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, name: 'xa' })) : mats[k.name]); m.receiveShadow = k.name !== 'xa'; m.renderOrder = k.name === 'nuoc_thac' ? 4 : 3; if (k.name === 'dung_nham' || k.name === 'xa') m.renderOrder = 0; this.scene.add(m); this.pools[k.name] = m; });
    // bản đồ mặt nước ngọt, để biết chỗ nào đang lội
    const n = this.wn = 310, w = this.wet = new Float32Array(n * n).fill(-99), c = 2 * HALF / n, put = (x, z, y) => { const i = Math.floor((x + HALF) / c), k = Math.floor((z + HALF) / c); if (i >= 0 && k >= 0 && i < n && k < n) w[i + k * n] = Math.max(w[i + k * n], y); };
    for (const L of this.lakes) { const e = L.vien ?? []; if (!e.length) continue; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const x = (i + .5) * c - HALF, z = (k + .5) * c - HALF; let on = false; for (let a = 0, b = e.length - 1; a < e.length; b = a++) if (e[a][1] > z !== e[b][1] > z && x < (e[b][0] - e[a][0]) * (z - e[a][1]) / (e[b][1] - e[a][1]) + e[a][0]) on = !on; if (on) w[i + k * n] = L.y; } }
    for (let i = 1; i < this.river.length; i++) { const a = this.river[i - 1], b = this.river[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / (L || 1), dz = (b[1] - a[1]) / (L || 1); for (let t = 0; t <= L; t += c * .5) { const f = t / (L || 1), hw = a[2] + (b[2] - a[2]) * f, y = a[3] + (b[3] - a[3]) * f; for (let s = -hw; s <= hw; s += c * .5) put(a[0] + dx * t - dz * s, a[1] + dz * t + dx * s, y); } }
  }
  /** Đặt đá, cây, xương ra đảo. Props gọi khi mô hình cây đã tải. */
  scatter(props) { for (const n in this.info.cho) for (const [x, z, a, s] of this.info.cho[n]) { const k = props.kinds[n]; if (!k) continue; const big = /^(tree|palm|cay_)/.test(n), it = props.add(n, x, this.high(x, z) - (big ? .25 : .1) * s, z, a, s); if (it) this.stone(it, k.box); } }
  // ---------------------------------------------------------------- mỗi khung
  /** Chọn độ mịn của đất theo khoảng cách tới máy quay. */
  view(cam, far = 1) { const p = cam.position; this.sea?.position.set(Math.round(p.x / 100) * 100, 0, Math.round(p.z / 100) * 100); for (const { m, geos, c, r } of this.chunks) { const d = Math.hypot(p.x - c.x, (p.y - c.y) * .7, p.z - c.z) - r; m.geometry = geos[d < NEAR[0] * far ? 0 : d < NEAR[1] * far ? 1 : d < NEAR[2] * far ? 2 : 3]; } }
  /** Núi lửa nhả khói, thác tung bụi nước. */
  live(dt, fx, cam) {
    const F = this.fire; if (F && (this.smokeT -= dt) < 0) { this.smokeT = .55; const p = V(F.x + R(-.5, .5) * F.r, F.y + 6, F.z + R(-.5, .5) * F.r), c = R(.10, .2); fx.add(0, p, V(R(1, 4), R(9, 14), R(0, 3)), R(17, 24), 15, R(58, 84), [c, c * .93, c * .88], { g: R(4, 7), drag: .25, spin: R(-.06, .06), a: .8 }); if (Math.random() < .35) for (let i = 0; i < 5; i++) fx.add(2, p, V(R(-14, 14), R(26, 52), R(-14, 14)), R(1.8, 3.2), .7, .25, [46, 14, 2.5], { g: -24, a: 0 }); }
    if ((this.mistT -= dt) < 0) { this.mistT = .16; for (const t of this.info.thac ?? []) { if (cam.position.distanceToSquared(P0.set(t.x, t.y, t.z)) > 420 ** 2) continue; const y = this.top(t.x, t.z) + 2; fx.add(0, V(t.x + R(-.5, .5) * t.rong, y, t.z + R(-.5, .5) * t.rong), V(R(-5, 5), R(3, 8), R(-5, 5)), R(2.4, 4), 4, R(11, 19), [.8, .85, .88], { g: R(-.5, 1.5), drag: .8, spin: R(-.2, .2), a: .42 }); } }
  }
  seeThrough() {} take() {} rebuild() {} refreshVis() {} work() {}
}
const P0 = V();
