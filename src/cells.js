// Nhà = lưới ô 4 x 4 x 4 m. Mỗi ô: 0 trống theo thiết kế, 1 còn nguyên, 2 đã bị phá. Dựng lưới tam giác từ các ô: chỗ nguyên gộp thành mảng lớn, chỗ vỡ thì gồ ghề.
import * as THREE from 'three';
import { K } from './material.js';
export const C = 4;
// chỗ nháp dùng chung cho mọi lần dựng lưới
const V = new Float64Array(12), U = new Float64Array(8); let A = new Uint8Array(0), N = A, M = A, F = new Int32Array(0), PX = new Float64Array(0), PY = PX, PZ = PX, tag = 0;

export class Geo {
  constructor(cap = 256) { this.cap = 0; this.n = 0; this.grow(cap); }
  grow(cap) { const o = this.p && { p: this.p, m: this.m, u: this.u, k: this.k }; this.p = new Float32Array(cap * 12); this.m = new Int8Array(cap * 16); this.u = new Float32Array(cap * 8); this.k = new Float32Array(cap * 16); if (o) for (const a of ['p', 'm', 'u', 'k']) this[a].set(o[a]); this.cap = cap; }
  /** Bốn đỉnh ngược chiều kim đồng hồ nhìn từ phía ngoài. */
  quad(a, b, c, d, nx, ny, nz, ua, ub, uc, ud, k0, k1 = 0, k2 = 0, k3 = 0) {
    if (this.n === this.cap) this.grow(this.cap * 2); let i = this.n * 12; const p = this.p; for (const v of [a, b, c, d]) { p[i++] = v[0]; p[i++] = v[1]; p[i++] = v[2]; } i = this.n * 16; for (let j = 0; j < 4; j++) { this.m[i++] = nx * 127; this.m[i++] = ny * 127; this.m[i++] = nz * 127; i++; }
    i = this.n * 8; for (const v of [ua, ub, uc, ud]) { this.u[i++] = v[0]; this.u[i++] = v[1]; } i = this.n * 16; for (let j = 0; j < 4; j++) { this.k[i++] = k0; this.k[i++] = k1; this.k[i++] = k2; this.k[i++] = k3; } this.n++;
  }
  /** Như quad nhưng đọc bốn đỉnh từ V và toạ độ ảnh từ U. */
  raw(nx, ny, nz, k0, k1, k2, k3) { const n = this.n; if (n === this.cap) this.grow(this.cap * 2); const { p, m, u, k } = this; for (let i = 0, o = n * 12; i < 12; i++) p[o + i] = V[i]; for (let i = 0, o = n * 8; i < 8; i++) u[o + i] = U[i]; for (let i = 0, o = n * 16; i < 4; i++) { m[o] = nx * 127; m[o + 1] = ny * 127; m[o + 2] = nz * 127; k[o++] = k0; k[o++] = k1; k[o++] = k2; k[o++] = k3; } this.n++; }
  box(x0, x1, y0, y1, z0, z1, k0, k1 = 0) {
    const q = (a, b, c, d, n) => this.quad(a, b, c, d, ...n, [0, 0], [1, 0], [1, 1], [0, 1], k0, k1); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  }
  add(o) { while (this.n + o.n > this.cap) this.grow(this.cap * 2); this.p.set(o.p.subarray(0, o.n * 12), this.n * 12); this.m.set(o.m.subarray(0, o.n * 16), this.n * 16); this.u.set(o.u.subarray(0, o.n * 8), this.n * 8); this.k.set(o.k.subarray(0, o.n * 16), this.n * 16); this.n += o.n; }
  /** cut: phần có mép vỡ, phải dùng vật liệu khoét lỗ. Để riêng thành nhóm thứ hai, nhờ vậy phần nguyên vẫn dùng vật liệu thường và card bỏ qua được chỗ bị che. */
  build(old, cut = null) {
    const g = new THREE.BufferGeometry(), a = this.n, n = a + (cut?.n ?? 0), put = (T, k, w, name, size, norm) => { const d = new T(n * w); d.set(this[k].subarray(0, a * w)); if (cut?.n) d.set(cut[k].subarray(0, cut.n * w), a * w); g.setAttribute(name, new THREE.BufferAttribute(d, size, norm)); return d; };
    const p = put(Float32Array, 'p', 12, 'position', 3); put(Int8Array, 'm', 16, 'normal', 4, true); put(Float32Array, 'u', 8, 'uv', 2); put(Float32Array, 'k', 16, 'aK', 4);
    const ix = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); for (let i = 0, j = 0, v = 0; i < n; i++, v += 4) { ix[j++] = v; ix[j++] = v + 1; ix[j++] = v + 2; ix[j++] = v; ix[j++] = v + 2; ix[j++] = v + 3; } g.setIndex(new THREE.BufferAttribute(ix, 1));
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); g.boundingSphere = n ? g.boundingBox.getBoundingSphere(new THREE.Sphere()) : new THREE.Sphere(new THREE.Vector3(), 0); if (cut) { if (a) g.addGroup(0, a * 6, 0); if (cut.n) g.addGroup(a * 6, cut.n * 6, 1); } old?.dispose(); return g;
  }
}
const hash = (a, b, c, d) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + d * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// bốn hướng tường: pháp tuyến, trục ngang (nhìn từ ngoài sang phải)
const SIDE = [{ n: [0, 0, 1], r: [1, 0, 0] }, { n: [0, 0, -1], r: [-1, 0, 0] }, { n: [1, 0, 0], r: [0, 0, -1] }, { n: [-1, 0, 0], r: [0, 0, 1] }];

export class Building {
  /** x, z: góc nhỏ nhất; nx, ny, nz: số ô; type: kiểu mặt tiền; base: [lớp, hàng] tầng trệt; fill(i, j, k) -> có ô hay không */
  constructor(o) { Object.assign(this, { y: .2, seed: Math.random() }, o); const { nx, ny, nz } = this; this.cells = new Uint8Array(nx * ny * nz); this.scorch = null; let c = 0; for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (o.fill(i, j, k)) { this.cells[this.id(i, j, k)] = 1; c++; } this.total = this.alive = c; this.level0 = this.levels(); this.sx = nx * C; this.sz = nz * C; this.h = ny * C; this.dirty = false; this.props = []; }
  id(i, j, k) { return i + this.nx * (k + this.nz * j); }
  at(i, j, k) { return i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz ? 0 : this.cells[i + this.nx * (k + this.nz * j)]; }
  levels() { const a = new Int32Array(this.ny), s = this.nx * this.nz; for (let j = 0; j < this.ny; j++) { let c = 0; for (let q = j * s; q < (j + 1) * s; q++) if (this.cells[q] === 1) c++; a[j] = c; } return a; }
  /** Dựng lưới vào geo. pick: mặt nạ (1 = lấy), chỉ dựng các ô này (mảnh nhà đang đổ), ô ngoài coi như đã vỡ. cut: nơi nhận riêng các mảng tường có mép vỡ. Chạy ngay giữa trận nên không tạo đối tượng nào trong vòng lặp. */
  mesh(geo = new Geo(512), pick = null, cut = geo) {
    const { nx, ny, nz, x, y, z, seed, type, base, cells } = this, hurt = pick || this.alive < this.total, sc = this.scorch, bh = this.bh, X = nx + 2, S = X * (nz + 2), P = S * (ny + 2), LX = nx + 1, LS = LX * (nz + 1);
    // lưới ô có viền trống bao quanh, khỏi phải xét biên
    if (A.length < P) { A = new Uint8Array(P * 2); N = new Uint8Array(P * 2); M = new Uint8Array(P * 2); } const at = A, near = N; at.fill(0, 0, P); for (let j = 0, q = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0, p = 1 + X * (k + 1) + S * (j + 1); i < nx; i++, p++, q++) { const v = cells[q]; at[p] = v && pick ? pick[q] ? 1 : 2 : v; }
    if (hurt) {   // near: có ô vỡ trong 27 ô quanh nó
      for (let p = 0; p < P; p++) near[p] = at[p] === 2 ? 1 : 0; for (const d of [1, X, S]) { M.set(near.subarray(0, P)); for (let p = d; p < P - d; p++) near[p] = M[p - d] | M[p] | M[p + d]; }
      const L = LS * (ny + 1); if (F.length < L) { F = new Int32Array(L * 2); PX = new Float64Array(L * 2); PY = new Float64Array(L * 2); PZ = new Float64Array(L * 2); } if (++tag > 2e9) { F.fill(0); tag = 1; }
    }
    // nút lưới kề ô vỡ thì xê dịch cho gồ ghề; nút nằm trên mặt ngoài chỉ được trượt trong mặt đó. Mỗi nút tính một lần rồi nhớ lại
    const node = (o, i, j, k) => {
      if (!hurt) { V[o] = x + i * C; V[o + 1] = y + j * C; V[o + 2] = z + k * C; return; } const l = i + LX * k + LS * j; if (F[l] !== tag) { F[l] = tag; let a = x + i * C, b = y + j * C, c = z + k * C; const p = i + 1 + X * (k + 1) + S * (j + 1);
        const c0 = at[p], c1 = at[p - 1], c2 = at[p - S], c3 = at[p - S - 1], c4 = at[p - X], c5 = at[p - X - 1], c6 = at[p - X - S], c7 = at[p - X - S - 1];   // bit 0: lùi x, bit 1: lùi y, bit 2: lùi z
        if (c0 === 2 || c1 === 2 || c2 === 2 || c3 === 2 || c4 === 2 || c5 === 2 || c6 === 2 || c7 === 2) {
          if (!(!c0 !== !c1 || !c2 !== !c3 || !c4 !== !c5 || !c6 !== !c7)) a += (hash(i, j, k, 1) - .5) * 1.7; if (!(!c0 !== !c4 || !c1 !== !c5 || !c2 !== !c6 || !c3 !== !c7)) c += (hash(i, j, k, 2) - .5) * 1.7; if (j > 0 && !(!c0 !== !c2 || !c1 !== !c3 || !c4 !== !c6 || !c5 !== !c7)) b += (hash(i, j, k, 3) - .5) * 1.3; }
        PX[l] = a; PY[l] = b; PZ[l] = c; } V[o] = PX[l]; V[o + 1] = PY[l]; V[o + 2] = PZ[l]; };
    for (let s = 0; s < 4; s++) {
      const { n, r } = SIDE[s], ax = n[0] !== 0, W = ax ? nz : nx, D = ax ? nx : nz, flip = ax ? r[2] < 0 : r[0] < 0, dn = n[0] + n[2], dD = ax ? 1 : X, dW = (ax ? X : 1) * (flip ? -1 : 1), r0 = r[0], r2 = r[2], WN = W * ny; if (M.length < WN) M = new Uint8Array(WN * 2); const mask = M;
      for (let d = 0; d < D; d++) {
        const p0 = 1 + X + S + d * dD + (flip ? (W - 1) * -dW : 0), e = dn > 0 ? d + 1 : d; let any = false; mask.fill(0, 0, WN);
        for (let j = 0, q = 0; j < ny; j++) for (let w = 0, p = p0 + j * S; w < W; w++, p += dW, q++) { if (at[p] !== 1) continue; const v = at[p + dn * dD]; if (v === 1) continue; any = true; mask[q] = v === 2 ? 3 : hurt && (near[p] || sc && sc[id(p)]) ? 2 : j < bh ? 4 : 1; }
        if (!any) continue;
        for (let j = 0; j < ny; j++) for (let w = 0; w < W; w++) {
          const m = mask[j * W + w]; if (!m) continue; let a = 1, b = 1; if (m === 1 || m === 4) { while (w + a < W && mask[j * W + w + a] === m) a++; if (m === 1) grow: while (j + b < ny) { for (let q = 0; q < a; q++) if (mask[(j + b) * W + w + q] !== m) break grow; b++; } for (let q = 0; q < b; q++) mask.fill(0, (j + q) * W + w, (j + q) * W + w + a); } else mask[j * W + w] = 0;
          const p = p0 + j * S + w * dW, t0 = flip ? W - w : w, t1 = flip ? W - w - a : w + a; if (ax) { node(0, e, j, t0); node(3, e, j, t1); node(6, e, j + b, t1); node(9, e, j + b, t0); } else { node(0, t0, j, e); node(3, t1, j, e); node(6, t1, j + b, e); node(9, t0, j + b, e); } const scv = sc ? sc[id(p)] / 255 : pick ? .15 : 0;
          if (m === 3) { U[0] = U[6] = w; U[2] = U[4] = w + 1; U[1] = U[3] = j; U[5] = U[7] = j + 1; geo.raw(n[0], 0, n[2], K.CUT, seed, d, Math.max(scv, .25)); continue; }
          for (let i = 0; i < 4; i++) { const t = i === 1 || i === 2 ? t1 : t0; U[i * 2] = (i === 1 || i === 2 ? w + a : w) + ((V[i * 3] - x - (ax ? e : t) * C) * r0 + (V[i * 3 + 2] - z - (ax ? t : e) * C) * r2) / C; U[i * 2 + 1] = (V[i * 3 + 1] - y) / C; }
          const br = m === 2 ? (at[p - dW] === 2 ? 1 : 0) | (at[p + dW] === 2 ? 2 : 0) | (at[p - S] === 2 ? 4 : 0) | (at[p + S] === 2 ? 8 : 0) : 0; (br ? cut : geo).raw(n[0], 0, n[2], j < bh ? base[0] + (base[1] + (j ? 1 : 0)) % 4 * .1 : type, seed, br, scv);
        }
      }
    }
    // mặt trên (mái hoặc sàn vỡ), mặt dưới (trần vỡ), lan can mái
    for (let j = 0, c = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0, p = 1 + X * (k + 1) + S * (j + 1); i < nx; i++, p++, c++) {
      if (at[p] !== 1) continue; const up = at[p + S], dn = j ? at[p - S] : pick ? 2 : 1; if (up === 1 && dn !== 2) continue; const wx = x + i * C, wz = z + k * C;
      if (up !== 1) { let a = 1; if (up === 0 && !hurt) { if (at[p - 1] === 1 && at[p - 1 + S] === 0) a = 0; else while (at[p + a] === 1 && at[p + a + S] === 0) a++; } if (a) { node(0, i, j + 1, k + 1); node(3, i + a, j + 1, k + 1); node(6, i + a, j + 1, k); node(9, i, j + 1, k); U[0] = U[6] = wx; U[2] = U[4] = wx + C * a; U[1] = U[3] = wz + C; U[5] = U[7] = wz; geo.raw(0, 1, 0, up === 0 ? K.ROOF : K.FLOOR, seed, 0, sc ? sc[c] / 255 : 0); }
        if (up === 0) for (let q = 0; q < 4; q++) { const dx = q === 0 ? 1 : q === 1 ? -1 : 0, dz = q === 2 ? 1 : q === 3 ? -1 : 0; if (at[p + dx + dz * X] === 0) { const t = .32, h = 1.1, y0 = y + (j + 1) * C, x0 = dx > 0 ? wx + C - t : wx, x1 = dx < 0 ? wx + t : wx + C, z0 = dz > 0 ? wz + C - t : wz, z1 = dz < 0 ? wz + t : wz + C; geo.box(x0, x1, y0, y0 + h, z0, z1, K.PARAPET, seed); } } }
      if (dn === 2) { node(0, i, j, k); node(3, i + 1, j, k); node(6, i + 1, j, k + 1); node(9, i, j, k + 1); U[0] = U[6] = wx; U[2] = U[4] = wx + C; U[1] = U[3] = wz; U[5] = U[7] = wz + C; geo.raw(0, -1, 0, K.CEIL, seed, 0, .2); }
    }
    function id(p) { const j = Math.floor(p / S), q = p - j * S, k = Math.floor(q / X); return q - k * X - 1 + nx * (k - 1 + nz * (j - 1)); }
    return geo;
  }
}
