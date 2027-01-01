// Bầu trời của hành tinh U Minh: đêm vĩnh cửu, tinh vân tím lục, hành tinh khí khổng lồ có vành, hai mặt trăng, một mặt trời xanh lạnh và mờ. Vẽ một lần lúc nạp như bầu trời chiều, cùng dạng kết quả với makeSky.
import { SUN, bake, horizon, domeOf } from './sky.js';
const v3 = a => `vec3(${a.map(x => x.toFixed(6)).join(',')})`, unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, sph = (az, el) => { az *= Math.PI / 180; el *= Math.PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; };   // az: độ lệch sang phải so với hướng bắc (-Z), là hướng robot nhìn lúc ra sân
const GIANT = sph(17, 21), AXIS = unit(.34, .9, .26), RED = sph(-58, 38), PALE = sph(64, 52), MILK = unit(.55, .62, .56);
const SKY = /* glsl */`
const vec3 SUN = ${v3(SUN.toArray())};
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
const mat3 ROT = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 7; i++){ s += a * vn(p); p = ROT * p * 2.07 + 1.7; a *= .5; } return s; }
float band(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h31(vec3(i, 3., 7.)), h31(vec3(i + 1., 3., 7.)), f); }
/* sao: mỗi ô lưới trên mặt cầu một ngôi, to nhỏ và nóng lạnh khác nhau */
vec3 stars(vec3 d, float S, float keep, float r){ vec3 p = d * S, i = floor(p), h = h33(i); if (h.x > keep) return vec3(0.); vec3 c = normalize(i + .5 + (h33(i + 7.) - .5) * .5); float a = length(cross(c, d)), m = pow(h33(i + 3.).x, 9.); return mix(vec3(1., .72, .5), vec3(.62, .8, 1.), h.y) * exp(-a * a / (r * r) * 2.5) * (.25 + 7. * m); }
/* quả cầu ở rất xa, c là hướng tới tâm, r là sin của nửa góc nhìn. Trả pháp tuyến, w là phần phủ ở mép */
vec4 orb(vec3 d, vec3 c, float r){ float b = dot(d, c), h = b * b - 1. + r * r, e = acos(clamp(b, -1., 1.)) - asin(r), k = 1. - smoothstep(-.0011, .0011, e); return vec4((d * (b - sqrt(max(h, 0.))) - c) / r, k); }
vec3 space(vec3 d){
  vec3 q = d * 2.1, w = vec3(fbm(q + 3.1), fbm(q + 17.7), fbm(q + 29.3)); float n = fbm(q + 2.3 * w), m = fbm(q * 1.7 - 1.6 * w.yzx + 40.), g = dot(d, ${v3(MILK)}), milk = exp(-g * g * 9.);
  vec3 c = vec3(.0045, .0055, .016); float cloud = smoothstep(.42, .86, n) * (.22 + milk); c += mix(vec3(.10, .020, .21), vec3(.34, .040, .25), smoothstep(.42, .72, m)) * cloud * 1.15; c += vec3(.010, .17, .17) * smoothstep(.47, .8, m) * smoothstep(.3, .62, w.y) * (.25 + milk) * .9; c += vec3(.5, .32, .42) * pow(cloud, 3.) * .55;
  float dust = smoothstep(.5, .74, fbm(q * 2.3 + 1.8 * w.zxy + 9.)) * (.35 + .65 * milk); c *= 1. - .82 * dust; float veil = 1. - .7 * dust;
  c += (stars(d, 190., .045, .0012) * .8 + stars(d, 96., .035, .0016) * 1.3 + stars(d, 41., .035, .0024) * 2. + stars(d, 320., .05 + .28 * milk, .0011) * .4) * veil * .5;
  return c; }
vec4 giant(vec3 d){
  const vec3 C = ${v3(GIANT)}, A = ${v3(AXIS)}; const float r = ${Math.sin(12.5 * Math.PI / 180).toFixed(6)}; vec4 o = orb(d, C, r); vec3 col = vec3(0.); float al = 0., dn = dot(d, A), t = dot(C, A) / dn, tb = 9.; vec3 rp = d * t - C; float rr = length(rp) / r;
  if (o.w > 0.){ vec3 n = normalize(o.xyz); float b = dot(d, C); tb = b - sqrt(max(b * b - 1. + r * r, 0.)); float lat = dot(n, A), sw = fbm(vec3(n.xz * 2.6, lat * 9.)) - .5, l2 = lat + sw * .09 + (fbm(n * 7. + sw * 2.) - .5) * .03, s1 = band(l2 * 11. + 20.), s2 = band(l2 * 31. + 50.); vec3 a = mix(vec3(.16, .07, .27), vec3(.62, .33, .47), s1); a = mix(a, vec3(.10, .33, .38), smoothstep(.55, .95, s2) * .6); a *= .72 + .5 * s2; float eye = length(vec2(lat + .28, atan(dot(n, normalize(cross(A, C))), -dot(n, C)) * .55 - .18)); a = mix(a, vec3(.95, .42, .30), smoothstep(.13, .05, eye + sw * .05) * .8);
    float l = dot(n, SUN), day = smoothstep(-.10, .55, l); /* vành đổ bóng lên mặt hành tinh */ float ts = -dot(n, A) / dot(SUN, A); float rs = length(n + SUN * ts); if (ts > 0. && rs > 1.32 && rs < 2.3) day *= .35 + .3 * band(rs * 26.); float rim = pow(1. - max(dot(n, -d), 0.), 3.); col = a * day * 1.25 + vec3(.20, .55, .75) * rim * (.05 + .9 * day) + a * vec3(.03, .035, .07); al = o.w; }
  if (t > 0. && rr > 1.28 && rr < 2.36){ float de = band(rr * 24.) * .55 + band(rr * 83.) * .45; de *= smoothstep(1.28, 1.36, rr) * smoothstep(2.36, 2.28, rr) * (1. - .92 * smoothstep(.03, .0, abs(rr - 1.95))) * (.45 + .55 * smoothstep(1.3, 1.6, rr)); float sb = dot(rp, SUN), sh = sb < 0. ? smoothstep(r * .97, r * 1.03, length(rp - SUN * sb)) : 1.; vec3 rc = mix(vec3(.60, .44, .62), vec3(.50, .62, .72), band(rr * 9.)) * (.05 + .95 * sh) * .95; bool front = t < tb || al < .5; if (front){ float k = clamp(de, 0., .92); col = mix(col * al, rc, k) / max(mix(al, 1., k), 1e-3); al = mix(al, 1., k); } }
  return vec4(col, al); }
vec3 moon(vec3 d, vec3 C, float r, vec3 tint, vec3 c){ vec4 o = orb(d, C, r); if (o.w <= 0.) return c; vec3 n = normalize(o.xyz); float p = fbm(n * 3.7 + C * 9.), k = smoothstep(.56, .62, fbm(n * 6. + 4.)); return mix(c, tint * (.45 + .9 * p) * (1. - .35 * k) * (smoothstep(-.04, .5, dot(n, SUN)) * .95 + .035), o.w); }`;

export async function makeSpace(renderer, step = () => {}) {
  const rt = await bake(renderer, `varying vec2 vUv; ${SKY}
    void main(){ float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); vec3 c = space(d); c = moon(d, ${v3(RED)}, .034, vec3(.85, .36, .24), c); c = moon(d, ${v3(PALE)}, .019, vec3(.55, .75, .85), c); vec4 g = giant(d); c = mix(c, g.rgb, g.a);
      /* khí quyển mỏng: sáng lên sát chân trời, lục ở phía bắc và đông, tím ở phía nam */ float h = exp(-max(d.y, 0.) * 8.5), side = .5 + .5 * sin(az * 2. + 1.1 + fbm(d * 2.) * 2.), wisp = fbm(vec3(d.xz * 3., d.y * 16.)); vec3 air = mix(vec3(.085, .034, .165), vec3(.018, .115, .135), side) * (.75 + .6 * wisp); float s = max(dot(d, SUN), 0.); air += vec3(.10, .16, .24) * pow(s, 6.) * .8; c = mix(c, air, clamp(h * 1.06, 0., 1.)); c += vec3(.16, .26, .40) * (pow(s, 60.) * .7 + pow(s, 9.) * .10); gl_FragColor = vec4(c, 1.); }`, step), { away, toward } = await horizon(renderer, rt);
  return { dome: domeOf(rt, '.62, .82, 1.', '11.'), texture: rt.texture, away, toward, sun: [1.9, 3.1, 4.9], low: .010, ext: [.95, 1, 1.06], fog: .00150, exposure: 1.25, env: 1.9 };
}
