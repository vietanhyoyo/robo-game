// Thành Tường Titan: bản đồ thứ tư. Một thị trấn nhà khung gỗ mái ngói nằm trong vòng tường cao 100 m, có sông chảy qua.
// Đất, sông, cỏ dùng lại cách dựng của đảo (island.js). Ở đây là những thứ chỉ thành mới có: nhà là khối hộp mái dốc (đứng lên được, đánh vài cú là sập thành từng mảng), tường lớn chặn đường, cổng vỡ ba nấc.
import * as THREE from 'three';
import { HALF, worldLit } from './material.js';
import { Island, ROCK, rockMat } from './island.js';
import { openSky } from './city.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, pick = a => a[Math.random() * a.length | 0];
const CELL = 20, N = Math.ceil(2 * HALF / CELL), FAR = 1e9, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), UP = V(0, 1, 0), P0 = V(), S0 = V(), L0 = [0, 0];
Object.assign(ROCK, { cay_soi: [0, 0, 1.3], cay_phong: [0, 0, 1.1], cay_khonglo: [0, 0, 5] });
// sắc vôi và ngói: nhân vào ảnh, nên chỉ lệch nhẹ
const TINT = [[1, 1, 1], [1.08, .98, .88], [.9, .93, 1], [1.05, .9, .84], [.86, .86, .84], [1.1, 1.05, .96]].map(c => new THREE.Color(...c));
const TOUGH = { nha_tho: 7, phao_dai: 14, cau: FAR }, HOLE = { w: 22, h: 48 }, RING = { x: 0, z: -400, r: 560 };   // chịu mấy cú mới sập; lỗ thủng ở cổng: nửa rộng, cao; vòng tường bán nguyệt

/** Hai công trình lớn có nhiều tầng, đo từ hình: [giữa ngang, giữa dọc, nửa ngang, nửa dọc, mặt trên, đỉnh dốc, độ dốc, dốc theo trục]. Mỗi tầng robot đứng lên được. */
const TIERS = {
  nha_tho: [[0, -2, 9.4, 23.5, 18.5, 33, 1.6, 'u'], [0, -9.5, 14.2, 5.8, 17, 27, 1.8, 'v'], [0, 20, 6.6, 7.6, 39, 62, 4.6]],
  phao_dai: [[0, 0, 27.2, 18, 12], [-25.3, -19, 4.2, 4.2, 19.5], [25, -19, 4.2, 4.2, 19.5], [-25.3, 17, 4.2, 4.2, 19.5], [25, 17, 4.2, 4.2, 19.5], [0, -2.8, 18, 12, 22], [-12, -4.5, 6.2, 7.5, 25, 28.5, .6, 'u'], [0, -4.5, 6.3, 7.8, 41], [1.5, -4.5, 4.4, 4.4, 45.5]],
};
export class Town extends Island {
  static files = { map: 'thanh', tex: 't' };
  constructor(scene, data) { super(scene, data); this.kind = 'thanh'; this.nests = []; this.houses = []; this.falling = []; this.stage = 0; this.heavy = false; this.fell = 0; this.hot = []; }

  // ---------------------------------------------------------------- tường
  /** Dựng bảng tra tường. Gọi sớm vì bóng nắng và độ tối của hẻm tính ngay lúc nạp đất. */
  lots() {
    if (this.hg) return; this.hg = Array.from({ length: N * N }, () => []); const K = this.TW = { dai: 50, day: 13.5, dinh: 10, cao: 100, lan: 2, ...this.info.tuong_khoi }, L = this.info.tuong ?? []; this.walls = []; this.gates = [];
    for (const [x, z, a, name] of L) { const gate = name === 'cong', w = { wall: true, name, x, z, a, c: Math.cos(a), s: Math.sin(a), hx: K.dai / 2 * (gate ? 2 : 1), hz: K.day, y: K.y ?? this.high(x, z) /* lòng sông thấp hơn chân tường nên không lấy theo đất */, h: K.cao, it: { name, gone: false }, r: 0, gate: gate ? this.gates.length + 1 : 0 }; this.walls.push(w); if (gate) this.gates.push(w); this.lay(w); }
  }
  gi(v) { return clamp(Math.floor((v + HALF) / CELL), 0, N - 1); }
  /** Ghi khối o vào mọi ô lưới mà nó chạm tới. */
  lay(o) { const ex = Math.abs(o.c) * o.hx + Math.abs(o.s) * o.hz + 8, ez = Math.abs(o.s) * o.hx + Math.abs(o.c) * o.hz + 8; for (let i = this.gi(o.x - ex); i <= this.gi(o.x + ex); i++) for (let k = this.gi(o.z - ez); k <= this.gi(o.z + ez); k++) this.hg[i + N * k].push(o); }
  boxes(x, z) { return Math.abs(x) > HALF || Math.abs(z) > HALF ? [] : this.hg[this.gi(x) + N * this.gi(z)]; }
  /** Toạ độ trong khung của khối: [dọc, ngang]. */
  local(o, x, z) { const dx = x - o.x, dz = z - o.z; L0[0] = dx * o.c - dz * o.s; L0[1] = dx * o.s + dz * o.c; return L0; }
  /** Nửa bề dày tường ở độ cao t (0 chân, 1 đỉnh). */
  thick(t) { return lerp(this.TW.day, this.TW.dinh, clamp(t, 0, 1)); }
  /** Cổng ngoài đã vỡ: chỗ này của nó có trống không. u: lệch dọc tường, h: cao hơn chân tường bao nhiêu, pad: chừa hai bên. */
  hole(o, u, h, pad = 0) { if (o.gate !== 1 || !this.stage) return false; u = Math.abs(u); return this.stage === 1 ? u < HOLE.w - pad && h < HOLE.h : u < this.gap(h) - pad; }
  /** Khe chữ V khi cổng sập hẳn: nửa bề rộng ở độ cao h. */
  gap(h) { const K = this.info.khe ?? { chan: 30, dinh: 46 }; return lerp(K.chan, K.dinh, clamp(h / this.TW.cao, 0, 1)); }
  /** Mặt trên của khối o tại toạ độ khung (u, v); null nếu ngoài khối. */
  lid(o, u, v) {
    if (Math.abs(u) > o.hx || Math.abs(v) > o.hz) return null; if (o.wall) return Math.abs(v) > this.TW.dinh || this.stage > 1 && this.hole(o, u, o.h) ? null : o.y + o.h;
    if (o.tiers) { let t = null; for (const g of o.tiers) { const a = u - g.u, b = v - g.v; if (Math.abs(a) <= g.hx && Math.abs(b) <= g.hz) t = Math.max(t ?? -1e9, o.y + this.tier(g, a, b)); } return t; }
    return o.flat ? o.y + o.h : o.y + o.eave + (o.h - o.eave) * (1 - Math.abs(o.along ? v / o.hz : u / o.hx));
  }
  /** Mặt trên của một tầng trong nhà nhiều tầng: phẳng ở lo, hoặc dốc lên tới hi (ax: dốc theo trục nào, không ghi là chóp nhọn). */
  tier(g, a, b) { return g.hi ? g.lo + Math.max(0, g.hi - g.lo - g.k * (g.ax === 'u' ? Math.abs(a) : g.ax === 'v' ? Math.abs(b) : Math.max(Math.abs(a), Math.abs(b)))) : g.lo; }
  /** Điểm (u, v) ở độ cao y có nằm trong khối không. */
  inside(o, u, v, y) { if (y > o.y + o.h || Math.abs(u) > o.hx || Math.abs(v) > o.hz) return false; if (o.wall) { const h = y - o.y; return Math.abs(v) < this.thick(h / o.h) && !this.hole(o, u, h); } if (o.deck) return y > o.y + o.h - 4; return y < this.lid(o, u, v); }
  /** Trong thành 0, ngoài cổng 1, sau tường bắc 2. */
  side(x, z) { return z < RING.z ? 2 : Math.hypot(x - RING.x, z - RING.z) < RING.r ? 0 : 1; }
  /** Hai chỗ có đi thẳng sang nhau được không; không thì trả về chỗ phải đi qua trước: đầu cổng phía mình, rồi đầu bên kia. */
  via(x, z, tx, tz) { const a = this.side(x, z), b = this.side(tx, tz), g = this.gates[0]; if (a === b || !g || !this.stage || a === 2 || b === 2) return null; const out = a === 1 ? 1 : -1, near = Math.abs(x - g.x) < 12 && Math.abs(z - g.z) < 46; return near ? [g.x, g.z - out * 52] : [g.x, g.z + out * 40]; }

  // ---------------------------------------------------------------- hỏi đáp: sàn, tia, chặn đường
  /** Đống đá ở khe cổng sập: thấp ở lối giữa, dồn cao sát hai chân tường (đo từ hình cong_sap). */
  rubble(x, z) { if (this.stage < 2) return 0; const g = this.gates[0]; if (Math.abs(x - g.x) > 40 || Math.abs(z - g.z) > 30) return 0; const [u, v] = this.local(g, x, z), a = clamp((Math.abs(u) - 12) / 14, 0, 1), b = clamp((30 - Math.abs(v)) / 10, 0, 1); return Math.abs(u) > 38 ? 0 : (.8 + 3 * a * a * (3 - 2 * a)) * b * b * (3 - 2 * b); }
  base(x, z) { return super.base(x, z) + this.rubble(x, z); }
  floor(x, y, z) { let h = super.floor(x, y, z) + this.rubble(x, z); for (const o of this.boxes(x, z)) { if (o.it.gone) continue; const [u, v] = this.local(o, x, z), t = this.lid(o, u, v); if (t !== null && t <= y && t > h) h = t; } return h; }
  cellAt(x, y, z) { for (const o of this.boxes(x, z)) { if (o.it.gone || y > o.y + o.h) continue; const [u, v] = this.local(o, x, z); if (this.inside(o, u, v, y)) return { stone: o }; } return super.cellAt(x, y, z); }
  ray(o, d, max) {
    let hit = super.ray(o, d, max), bt = hit ? hit.t : max; const seen = this.seenB ??= new Set(); seen.clear();
    for (let q = 0; q <= bt + 12; q += 12) { const L = this.boxes(o.x + d.x * q, o.z + d.z * q); for (let j = 0; j < L.length; j++) { const b = L[j]; if (b.it.gone || seen.has(b)) continue; seen.add(b); const t = this.pierce(b, o, d, bt); if (t !== null && t < bt) { bt = t; hit = { stone: b, t }; } } } return hit;
  }
  /** Tia chạm khối b ở đâu: cắt hộp bao trước, rồi dò từng mét cho đúng mái dốc và lỗ cổng. */
  pierce(b, o, d, max) {
    const [ou, ov] = this.local(b, o.x, o.z), du = d.x * b.c - d.z * b.s, dv = d.x * b.s + d.z * b.c; let t0 = 0, t1 = max; for (const [p, q, lo, hi] of [[ou, du, -b.hx, b.hx], [ov, dv, -b.hz, b.hz], [o.y, d.y, b.y - 3, b.y + b.h]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) return null; continue; } const a = (lo - p) / q, c = (hi - p) / q; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if (t0 > t1) return null; }
    const st = b.wall ? 1.5 : 1, out = t0 > .01; for (let t = t0 + .05, i = 0; t <= t1 && i < 90; t += st, i++) if (this.inside(b, ou + du * t, ov + dv * t, o.y + d.y * t)) { if (!out && i === 0) return null; /* đứng sẵn trong khối thì bỏ qua nó */ return t; } return null;
  }
  block(P, rad, smash) {
    super.block(P, rad, smash); const p = P.pos, v = P.vel; for (const o of this.boxes(p.x, p.z)) {
      if (o.it.gone || o.deck) continue; const h = p.y - o.y; if (p.y + 2.6 > o.y + o.h) continue; const [u, w] = this.local(o, p.x, p.z), r = rad * .7, hz = o.wall ? this.thick(h / o.h) : o.hz; if (Math.abs(u) > o.hx + r || Math.abs(w) > hz + r) continue;
      let nu = 0, nw = 0, dep; if (o.wall) { if (o.gate === 1 && this.stage) { const g = this.stage === 1 ? HOLE.w : this.gap(h), au = Math.abs(u); if (this.stage === 1 && h < HOLE.h && au < g) { const top = o.y + HOLE.h - 17; if (p.y > top) { p.y = top; if (v.y > 0) v.y = 0; } } if (au < g && (this.stage > 1 || h < HOLE.h)) { if (au < g - r) continue; nu = -Math.sign(u); dep = au - (g - r); } else { nw = Math.sign(w) || 1; dep = hz + r - Math.abs(w); } } else { nw = Math.sign(w) || 1; dep = hz + r - Math.abs(w); } }
      else if (o.tiers) { dep = 0; for (const g of o.tiers) { const gu = u - g.u, gw = w - g.v, cu = clamp(gu, -g.hx, g.hx), cw = clamp(gw, -g.hz, g.hz); if (p.y + 2.6 > o.y + this.tier(g, cu, cw)) continue; const du = gu - cu, dw = gw - cw, d = Math.hypot(du, dw); let a1 = 0, b1 = 0, c1; if (d > 1e-3) { if (d > r) continue; a1 = du / d; b1 = dw / d; c1 = r - d; } else { const a = g.hx - Math.abs(gu), b = g.hz - Math.abs(gw); if (a < b) { a1 = Math.sign(gu) || 1; c1 = a + r; } else { b1 = Math.sign(gw) || 1; c1 = b + r; } } if (c1 > dep) { dep = c1; nu = a1; nw = b1; } } if (!dep || smash?.(o)) continue; }
      else { const cu = clamp(u, -o.hx, o.hx), cw = clamp(w, -o.hz, o.hz); if (p.y + 2.6 > this.lid(o, cu, cw)) continue; if (smash?.(o)) continue; const du = u - cu, dw = w - cw, d = Math.hypot(du, dw); if (d > 1e-3) { if (d > r) continue; nu = du / d; nw = dw / d; dep = r - d; } else { const a = o.hx - Math.abs(u), b = o.hz - Math.abs(w); if (a < b) { nu = Math.sign(u) || 1; dep = a + r; } else { nw = Math.sign(w) || 1; dep = b + r; } } }
      dep = Math.min(dep, 4); const nx = nu * o.c + nw * o.s, nz = -nu * o.s + nw * o.c; p.x += nx * dep; p.z += nz * dep; const c = v.x * nx + v.z * nz; if (c < 0) { v.x -= c * nx; v.z -= c * nz; }
    }
  }
  /** Tường chắn chỗ này không. pad: chừa quanh thân. */
  walled(x, z, pad) { for (const o of this.boxes(x, z)) { if (!o.wall) continue; const [u, v] = this.local(o, x, z); if (Math.abs(u) < o.hx + 1 && Math.abs(v) < o.hz + pad && !this.hole(o, u, 5, Math.min(pad, 7))) return true; } return false; }
  walk(x, z, deep) { return super.walk(x, z, deep) && !this.walled(x, z, 5); }
  /** heavy: đang hỏi cho titan, nhà không cản được chúng. */
  open(x, z, r, deep) { return super.open(x, z, r, deep) && !this.walled(x, z, r) && (this.heavy || !this.housed(x, z, r)); }
  housed(x, z, r) { for (const o of this.boxes(x, z)) { if (o.wall || o.deck || o.it.gone) continue; const [u, v] = this.local(o, x, z); if (Math.hypot(Math.max(0, Math.abs(u) - o.hx), Math.max(0, Math.abs(v) - o.hz)) < r) return o; } return null; }

  // ---------------------------------------------------------------- nhà sập
  smash(p, r, o = {}) {
    let n = super.smash(p, r, o); if (!this.props) return n; const seen = new Set(), dir = o.dir ?? null, force = o.force ?? 16; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const h of this.boxes(p.x + a, p.z + b)) {
      if (h.it.gone || seen.has(h)) continue; seen.add(h); const [u, v] = this.local(h, p.x, p.z), cu = clamp(u, -h.hx, h.hx), cv = clamp(v, -h.hz, h.hz), top = this.lid(h, cu, cv) ?? h.y + h.h, dy = Math.max(0, p.y - top, h.y - p.y); if (Math.hypot(u - cu, v - cv, dy) > r) continue;
      const q = V(h.x + cu * h.c + cv * h.s, clamp(p.y, h.y + 2, top), h.z - cu * h.s + cv * h.c); if (h.wall || h.hp > 1e8) { if (Math.random() < .5) { this.fx.dust(q, 3, 2, { up: 1, life: 1.8, col: [.42, .41, .39], a: .5 }); this.chip(q, p, 2, force); } continue; }
      h.hp -= clamp(r / 8, .45, 1.8) * (o.power ?? 1); const d = dir ? V(dir.x, 0, dir.z) : V(h.x - p.x, 0, h.z - p.z); if (d.lengthSq() < 1e-4) d.set(1, 0, 0); d.normalize(); if (h.hp <= 0) { n += this.fellHouse(h, d, force); continue; } n += 3; this.scathe(h, q, d, force);
    } return n;
  }
  /** Trúng mà chưa sập: văng mấy mảng ở chỗ trúng, nhà xô nghiêng theo hướng đòn. */
  scathe(h, q, d, force) { this.fx.dust(q, 4.5, 4, { up: 2, life: 3, col: [.46, .41, .34] }); this.bits(h, q, d, force, 3, 3.5); h.lean += .035; h.tip.lerp(d, .6).normalize(); this.pose(h, h.lean, 0); }
  chip(q, from, n, force) { const v = V(); for (let i = 0; i < n; i++) { v.copy(q).sub(from).setY(0).normalize().multiplyScalar(-force * R(.2, .5)); v.y = R(2, 9); this.props.body('vo_da', q, v, null, R(.3, .7), 6, { life: R(5, 12) }); } }
  /** n mảng văng ra quanh q. */
  bits(h, q, d, force, n, spread) { const v = V(), o = V(), K = this.props.kinds; for (let i = 0; i < n; i++) { const hi = q.y > h.y + h.eave * .7, name = pick(hi ? ['vo_mai_a', 'vo_mai_b', 'vo_go', 'vo_mai_a'] : ['vo_tuong_a', 'vo_tuong_b', 'vo_go', 'vo_da']); if (!K[name]) continue; o.copy(q).add(V(R(-1, 1) * spread, R(-.4, .8) * spread, R(-1, 1) * spread)); v.copy(d).multiplyScalar(force * R(.25, .95)).add(V(R(-7, 7), R(4, 15), R(-7, 7))); const e = this.props.body(name, o, v, null, name === 'vo_da' ? R(.5, 1.1) : R(.55, .95), 3.2, { life: R(14, 30) }); if (e) e.col = h.prop?.col; } }
  /** Nhà đổ: mái và vách bung ra từng mảng, phần còn lại khuỵu xuống theo hướng đòn rồi chìm vào đống gạch. Trả về số điểm. */
  fellHouse(h, d, force) {
    if (h.it.gone) return 0; h.it.gone = true; this.fell++; const big = h.h > 34, few = this.falling.length > 4, c = V(h.x, h.y + h.eave, h.z), K = big ? 2.2 : 1; h.tip.copy(d); this.falling.push({ h, t: 0, T: big ? 2.3 : 1.15, d: d.clone(), force, puff: 0 });
    for (const [y, k] of [[h.eave, few ? 3 : 5], [h.eave * .5, few ? 2 : 4]]) this.bits(h, V(h.x, h.y + y, h.z), d, force * .9, Math.round(k * K), Math.min(h.hx, h.hz) * .8); this.fx.dust(c, 9 * K, 6, { up: 3, life: 3.6, col: [.47, .42, .35] }); this.ping?.(big ? 'collapse' : 'crash', c, big ? 1 : .8); if (big) this.ping?.('crash', c, 1); this.onFell?.(h); return big ? 40 : 14;
  }
  /** Đặt dáng nhà: nghiêng `a` radian về phía h.tip quanh chân tường, chìm xuống `down` mét. */
  pose(h, a, down) { const it = h.prop; if (!it?.m) return; const e = Math.min(h.hx, h.hz) * .8; Q1.setFromAxisAngle(P0.set(h.tip.z, 0, -h.tip.x), a); Q.setFromAxisAngle(UP, it.a).premultiply(Q1); P0.set(-h.tip.x * e, 0, -h.tip.z * e).applyQuaternion(Q1); M4.compose(P0.set(it.x + h.tip.x * e + P0.x, it.y - down + P0.y, it.z + h.tip.z * e + P0.z), Q, S0.setScalar(it.s)).toArray(it.m); }
  /** Dọn đường cho titan: nhà nào chạm vòng tròn này thì sập. Trả về số nhà. */
  trample(x, z, r, d, force = 20) { let n = 0; for (const h of this.boxes(x, z)) { if (h.wall || h.deck || h.it.gone || h.hp > 1e8) continue; const [u, v] = this.local(h, x, z); if (Math.hypot(Math.max(0, Math.abs(u) - h.hx), Math.max(0, Math.abs(v) - h.hz)) > r) continue; if (h.h > 34 && (h.hp -= 2) > 0) { this.scathe(h, V(x, h.y + 9, z), d, force); continue; } this.fellHouse(h, d, force); n++; } return n; }
  settleHouses(dt) {
    for (let i = this.falling.length - 1; i >= 0; i--) { const f = this.falling[i], h = f.h, u = Math.min(1, (f.t += dt) / f.T), e = u * u; this.pose(h, h.lean + e * .42, e * (h.h + 2)); if ((f.puff -= dt) < 0) { f.puff = .22; this.fx.dust(P0.set(h.x + f.d.x * 4 + R(-1, 1) * h.hx, h.y + 2, h.z + f.d.z * 4 + R(-1, 1) * h.hz).clone(), 8, 2, { up: 2.5, life: 4, col: [.45, .40, .33], sp: 1.5 }); }
      if (u < 1) continue; this.falling.splice(i, 1); this.props.remove(h.prop); const n = this.props.kinds.dong_b && Math.random() < .5 ? 'dong_b' : 'dong_a', s = Math.max(.7, Math.min(h.hx * 2, h.hz * 2.4) / 11); if (this.props.kinds[n]) this.props.add(n, h.x, h.y - .3, h.z, h.prop.a, s, { col: h.prop.col }); this.fx.surge(P0.set(h.x, h.y, h.z).clone(), 9, 6, .35); this.ping?.('thud', P0, 1); this.hot.push([h.x, h.z, h.y + 2, R(10, 22)]); if (this.hot.length > 9) this.hot.shift(); }
  }
  // ---------------------------------------------------------------- cổng
  /** Cổng ngoài vỡ thêm một nấc: 1 thủng chân cổng, 2 sập hẳn thành khe lớn. from: lực đá tới từ phía nào (mặc định từ ngoài vào). */
  breach(stage) {
    const g = this.gates[0]; if (!g || stage <= this.stage) return; this.stage = stage; const P = this.props, name = stage === 1 ? 'cong_thung' : 'cong_sap', fx = this.fx, out = V(g.s, 0, g.c), at = V(g.x, g.y, g.z); if (g.prop && P.kinds[name]) { P.remove(g.prop); g.prop = P.add(name, g.x, g.y, g.z, g.a, 1); }
    const big = stage > 1, n = big ? 26 : 15, v = V(), q = V(), rocks = ['tang_a', 'tang_b', 'tang_c'].filter(k => P.kinds[k]); for (let i = 0; i < n; i++) { const u = R(-1, 1) * (big ? 42 : 20), h = R(4, big ? 92 : 44); q.copy(at).add(V(g.c * u - out.x * 14, h, -g.s * u - out.z * 14)); v.copy(out).multiplyScalar(-R(34, 92) * (big ? .8 : 1)).add(V(g.c * u * R(.3, .9), R(4, 30), -g.s * u * R(.3, .9))); P.body(i % 3 && rocks.length ? pick(rocks) : 'vo_da', q, v, null, i % 3 ? R(.45, 1) : R(1, 2.4), 2.6, { life: R(40, 90) }); }
    for (let i = 0; i < (big ? 9 : 6); i++) fx.dust(q.copy(at).add(V(g.c * R(-1, 1) * 34, R(4, big ? 80 : 46), -g.s * R(-1, 1) * 34)).addScaledVector(out, -R(8, 40)), big ? 26 : 18, 5, { up: 4, life: 7, sp: 2.6, col: [.50, .48, .44] }); fx.surge(q.copy(at).addScaledVector(out, -24), 34, 26, 1.3); fx.ring(q, 120, 1, [3, 2.8, 2.4]); this.ping?.('boom', at, 1.4); this.ping?.('collapse', at, 1.3); this.ping?.('crack', at, 1.2);
    for (let t = 20; t < (big ? 120 : 76); t += 9) for (const u of big ? [-26, 0, 26] : [-10, 10]) this.trample(g.x - out.x * t + g.c * u, g.z - out.z * t - g.s * u, 9, out.clone().negate(), 34);   // đá văng quét sạch nhà sau cổng
  }

  // ---------------------------------------------------------------- dựng hình
  /** Ngoài bóng núi còn có bóng tường: chèn một sống tường mỏng vào bản đồ độ cao chỉ để tính bóng. */
  land() {
    this.lots(); const { n, cs } = this, W = new Float32Array(this.H); for (const o of this.walls) { const r = Math.hypot(o.hx, 6), i0 = Math.max(0, Math.floor((o.x - r + HALF) / cs)), i1 = Math.min(n - 1, Math.ceil((o.x + r + HALF) / cs)), k0 = Math.max(0, Math.floor((o.z - r + HALF) / cs)), k1 = Math.min(n - 1, Math.ceil((o.z + r + HALF) / cs)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const [u, v] = this.local(o, i * cs - HALF, k * cs - HALF); if (Math.abs(u) <= o.hx + 1 && Math.abs(v) < 3.2) W[i + k * n] = Math.max(W[i + k * n], o.y + o.h - 3); } } super.land(W);
  }
  /** Độ tối của hẻm: nhà và tường cũng che trời. */
  bakeVis() {
    const M = this.vN = 104, H = this.vH = 26, c = 2 * HALF / M, h = this.hm = new Float32Array(M * M); for (let k = 0; k < M; k++) for (let i = 0; i < M; i++) h[i + k * M] = Math.max(0, this.high((i + .5) * c - HALF, (k + .5) * c - HALF)); const g0 = h.slice(), put = (x, z, top, w) => { const i = Math.floor((x + HALF) / c), k = Math.floor((z + HALF) / c); if (i < 0 || k < 0 || i >= M || k >= M) return; const o = i + k * M; h[o] = Math.max(h[o], g0[o] + (top - g0[o]) * w); };
    for (const o of this.walls) for (let u = -o.hx; u <= o.hx; u += 6) put(o.x + o.c * u, o.z - o.s * u, o.y + o.h, 1); const K = this.info.khoi ?? {}; for (const [n, x, z, , s] of this.info.nha ?? []) { const b = K[n]; if (b) put(x, z, this.high(x, z) + b.mai * s, .62); }
    this.visData = new Uint8Array(M * M * H); openSky(this, 0, M - 1, 0, M - 1, true); this.visTex();
  }
  waters(g) { super.waters(g); g.scene.traverse(o => { if (!o.isMesh) return; let k = o; while (k && k.name !== 'ke') k = k.parent; if (!k) return; const m = new THREE.Mesh(o.geometry, rockMat(4)); m.receiveShadow = true; m.applyMatrix4(o.matrixWorld); this.scene.add(m); }); }
  /** Dựng tường, nhà, cầu ngay lúc nạp, không đợi mô hình cây. */
  build(props) {
    props.measure(); const I = this.info, K = I.khoi ?? {}; for (const w of this.walls) w.prop = props.add(w.name, w.x, w.y, w.z, w.a, 1);
    for (const [n, x, z, a, s, t] of I.nha ?? []) this.house(props, n, x, z, a, s, K[n], t); for (const [x, z, a, hx, hz, y] of I.cau ?? []) { props.add('cau', x, y, z, a, 1); const o = { deck: true, x, z, a, c: Math.cos(a), s: Math.sin(a), hx, hz, y: y - 30, h: 30, flat: true, hp: FAR, it: { name: 'cau', gone: false } }; this.lay(o); }
  }
  /** Props gọi khi đã có mô hình cây. */
  scatter(props) {
    super.scatter(props); for (const [k, L] of Object.entries(this.info.cho ?? {})) for (const [x, z, a, s, y] of L) if (y !== undefined) { const c = props.cell(x, z)[k], it = c?.find(q => Math.hypot(q.x - x, q.z - z) < .1); if (it) { it.y = y; it.m[13] = y; } }
  }
  house(props, n, x, z, a, s, k, t = 0) { if (!k || !props.kinds[n]) return; const y = Math.min(this.high(x, z), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => this.high(x + i * k.x * s * .7, z + j * k.z * s * .7))), prop = props.add(n, x, y, z, a, s, { col: (this.tint ?? TINT)[t % TINT.length] }), h = { house: true, name: n, x, z, a, c: Math.cos(a), s: Math.sin(a), hx: k.x * s, hz: k.z * s, y, eave: k.mai * s, h: k.noc * s, along: k.truc === 'x', hp: k.chiu !== undefined ? k.chiu || FAR : TOUGH[n] ?? 1.7, lean: 0, tip: V(0, 0, 1), prop, it: { name: n, gone: false } }, G = k.tang ?? TIERS[n]; if (G) { h.tiers = G.map(([u, v, hx, hz, lo, hi, k, ax]) => ({ u: u * s, v: v * s, hx: hx * s, hz: hz * s, lo: lo * s, hi: hi && hi * s, k, ax })); h.hx = Math.max(...h.tiers.map(g => Math.abs(g.u) + g.hx)); h.hz = Math.max(...h.tiers.map(g => Math.abs(g.v) + g.hz)); h.h = Math.max(...h.tiers.map(g => g.hi ?? g.lo)); } this.houses.push(h); this.lay(h); return h; }
  /** Còn đứng mấy phần thị trấn. */
  get standing() { return this.houses.length ? 1 - this.fell / this.houses.length : 1; }
  live(dt, fx, cam) {
    super.live(dt, fx, cam); this.settleHouses(dt); if ((this.hotT = (this.hotT ?? 0) - dt) < 0) { this.hotT = .5; for (const s of this.hot) if (s[3] > 0) { s[3] -= .5; if (cam.position.distanceToSquared(P0.set(s[0], s[2], s[1])) < 90000) fx.add(0, P0, V(R(-1, 1), R(3, 6), R(-1, 1)), R(4, 6), 4, R(12, 18), [.30, .28, .25], { g: 1.2, drag: .4, spin: R(-.1, .1), a: .35 }); } }
    if ((this.chimT = (this.chimT ?? 0) - dt) < 0 && this.houses.length) { this.chimT = .55; for (let i = 0; i < 3; i++) { const h = pick(this.houses); if (h.it.gone || h.h > 34) continue; P0.set(h.x, h.y + h.h, h.z); const d = cam.position.distanceTo(P0); if (d > 320 || d < 30) continue; fx.add(0, P0, V(R(.5, 1.6), R(2.5, 4), R(-.4, .4)), R(5, 8), 1.2, R(6, 10), [.72, .72, .74], { g: .5, drag: .25, spin: R(-.1, .1), a: .22 }); break; } }   // ống khói nhà ai đó
  }
}
