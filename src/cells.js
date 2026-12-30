// Nhà = lưới ô 4 x 4 x 4 m. Mỗi ô: 0 trống theo thiết kế, 1 còn nguyên, 2 đã bị phá. Dựng lưới tam giác từ các ô: chỗ nguyên gộp thành mảng lớn, chỗ vỡ thì gồ ghề.
import * as THREE from 'three';
import { K } from './material.js';
export const C = 4;

export class Geo {
  constructor(cap = 256) { this.cap = 0; this.n = 0; this.grow(cap); }
  grow(cap) { const o = this.p && { p: this.p, m: this.m, u: this.u, k: this.k }; this.p = new Float32Array(cap * 12); this.m = new Int8Array(cap * 16); this.u = new Float32Array(cap * 8); this.k = new Float32Array(cap * 16); if (o) for (const a of ['p', 'm', 'u', 'k']) this[a].set(o[a]); this.cap = cap; }
  /** Bốn đỉnh ngược chiều kim đồng hồ nhìn từ phía ngoài. */
  quad(a, b, c, d, nx, ny, nz, ua, ub, uc, ud, k0, k1 = 0, k2 = 0, k3 = 0) {
    if (this.n === this.cap) this.grow(this.cap * 2); let i = this.n * 12; const p = this.p; for (const v of [a, b, c, d]) { p[i++] = v[0]; p[i++] = v[1]; p[i++] = v[2]; } i = this.n * 16; for (let j = 0; j < 4; j++) { this.m[i++] = nx * 127; this.m[i++] = ny * 127; this.m[i++] = nz * 127; i++; }
    i = this.n * 8; for (const v of [ua, ub, uc, ud]) { this.u[i++] = v[0]; this.u[i++] = v[1]; } i = this.n * 16; for (let j = 0; j < 4; j++) { this.k[i++] = k0; this.k[i++] = k1; this.k[i++] = k2; this.k[i++] = k3; } this.n++;
  }
  box(x0, x1, y0, y1, z0, z1, k0, k1 = 0) {
    const q = (a, b, c, d, n) => this.quad(a, b, c, d, ...n, [0, 0], [1, 0], [1, 1], [0, 1], k0, k1); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  }
  add(o) { while (this.n + o.n > this.cap) this.grow(this.cap * 2); this.p.set(o.p.subarray(0, o.n * 12), this.n * 12); this.m.set(o.m.subarray(0, o.n * 16), this.n * 16); this.u.set(o.u.subarray(0, o.n * 8), this.n * 8); this.k.set(o.k.subarray(0, o.n * 16), this.n * 16); this.n += o.n; }
  build(old) {
    const g = new THREE.BufferGeometry(), n = this.n; g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.m.slice(0, n * 16), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, n * 8), 2)); g.setAttribute('aK', new THREE.BufferAttribute(this.k.slice(0, n * 16), 4));
    const ix = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); for (let i = 0, j = 0; i < n; i++) { const v = i * 4; ix[j++] = v; ix[j++] = v + 1; ix[j++] = v + 2; ix[j++] = v; ix[j++] = v + 2; ix[j++] = v + 3; } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); old?.dispose(); return g;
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
  /** Dựng lưới. pick: chỉ dựng các ô này (mảnh nhà đang đổ), ô ngoài coi như đã vỡ. */
  mesh(geo = new Geo(512), pick = null) {
    const { nx, ny, nz, x, y, z, seed, type, base } = this, at = pick ? (i, j, k) => { const v = this.at(i, j, k); return v === 0 ? 0 : pick.has(this.id(i, j, k)) ? 1 : 2; } : (i, j, k) => this.at(i, j, k), hurt = pick || this.alive < this.total, sc = this.scorch;
    // nút lưới kề ô vỡ thì xê dịch cho gồ ghề; nút nằm trên mặt ngoài chỉ được trượt trong mặt đó
    const node = (i, j, k) => { const p = [x + i * C, y + j * C, z + k * C]; if (!hurt) return p; let bad = false, ox = false, oz = false, oy = false; for (let a = 0; a < 8; a++) { const di = a & 1, dj = a >> 1 & 1, dk = a >> 2 & 1, v = at(i - di, j - dj, k - dk); if (v === 2) bad = true; if (v === 0) { if (at(i - 1 + di, j - dj, k - dk) !== 0) ox = true; if (at(i - di, j - dj, k - 1 + dk) !== 0) oz = true; if (at(i - di, j - 1 + dj, k - dk) !== 0) oy = true; } } if (!bad) return p; if (!ox) p[0] += (hash(i, j, k, 1) - .5) * 1.7; if (!oz) p[2] += (hash(i, j, k, 2) - .5) * 1.7; if (!oy && j > 0) p[1] += (hash(i, j, k, 3) - .5) * 1.3; return p; };
    const near = (i, j, k) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (at(i + a, j + b, k + c) === 2) return true; return false; };
    for (let s = 0; s < 4; s++) {
      const { n, r } = SIDE[s], ax = n[0] !== 0, W = ax ? nz : nx, D = ax ? nx : nz, flip = ax ? r[2] < 0 : r[0] < 0; const cell = (d, w, j) => { const t = flip ? W - 1 - w : w; return ax ? [d, j, t] : [t, j, d]; }, dn = n[0] + n[2];
      const corner = (d, w, j) => { const t = flip ? W - w : w, e = dn > 0 ? d + 1 : d; return ax ? [e, j, t] : [t, j, e]; };
      for (let d = 0; d < D; d++) {
        const mask = new Uint8Array(W * ny); let any = false;
        for (let j = 0; j < ny; j++) for (let w = 0; w < W; w++) { const c = cell(d, w, j); if (at(...c) !== 1) continue; const v = at(c[0] + n[0], j, c[2] + n[2]); if (v === 1) continue; any = true; mask[j * W + w] = v === 2 ? 3 : hurt && (near(...c) || sc && sc[this.id(...c)]) ? 2 : j < this.bh ? 4 : 1; }
        if (!any) continue;
        for (let j = 0; j < ny; j++) for (let w = 0; w < W; w++) {
          const m = mask[j * W + w]; if (!m) continue; let a = 1, b = 1; if (m === 1 || m === 4) { while (w + a < W && mask[j * W + w + a] === m) a++; if (m === 1) grow: while (j + b < ny) { for (let q = 0; q < a; q++) if (mask[(j + b) * W + w + q] !== m) break grow; b++; } for (let q = 0; q < b; q++) mask.fill(0, (j + q) * W + w, (j + q) * W + w + a); }
          const c = cell(d, w, j), P = [corner(d, w, j), corner(d, w + a, j), corner(d, w + a, j + b), corner(d, w, j + b)].map(q => node(...q)), scv = sc ? sc[this.id(...c)] / 255 : pick ? .15 : 0;
          const o = [corner(d, w, j), corner(d, w + a, j), corner(d, w + a, j + b), corner(d, w, j + b)], uv = P.map((p, i) => [(w + (i === 1 || i === 2 ? a : 0)) + ((p[0] - x - o[i][0] * C) * r[0] + (p[2] - z - o[i][2] * C) * r[2]) / C, (p[1] - y) / C]);
          if (m === 3) { const u = [[w, j], [w + 1, j], [w + 1, j + 1], [w, j + 1]]; geo.quad(...P, ...n, ...u, K.CUT, seed, d, Math.max(scv, .25)); }
          else { let br = 0; if (m === 2) { const e = (dw, dj) => { const q = cell(d, w + dw, j + dj); return at(...q) === 2 ? 1 : 0; }; br = e(-1, 0) | e(1, 0) << 1 | e(0, -1) << 2 | e(0, 1) << 3; } const isB = j < this.bh; geo.quad(...P, ...n, ...uv, isB ? base[0] + (base[1] + (j ? 1 : 0)) % 4 * .1 : type, seed, br, scv); if (m === 2 || true) mask[j * W + w] = 0; }
          if (m === 3) mask[j * W + w] = 0;
        }
      }
    }
    // mặt trên (mái hoặc sàn vỡ), mặt dưới (trần vỡ), lan can mái
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      if (at(i, j, k) !== 1) continue; const up = at(i, j + 1, k), dn = j ? at(i, j - 1, k) : pick ? 2 : 1, wx = x + i * C, wz = z + k * C;
      if (up !== 1) { let a = 1; if (up === 0 && !hurt) { if (i && at(i - 1, j, k) === 1 && at(i - 1, j + 1, k) === 0) a = 0; else while (at(i + a, j, k) === 1 && at(i + a, j + 1, k) === 0) a++; } if (a) geo.quad(node(i, j + 1, k + 1), node(i + a, j + 1, k + 1), node(i + a, j + 1, k), node(i, j + 1, k), 0, 1, 0, [wx, wz + C], [wx + C * a, wz + C], [wx + C * a, wz], [wx, wz], up === 0 ? K.ROOF : K.FLOOR, seed, 0, sc ? sc[this.id(i, j, k)] / 255 : 0);
        if (up === 0) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(i + dx, j, k + dz) === 0) { const t = .32, h = 1.1, y0 = y + (j + 1) * C, x0 = dx > 0 ? wx + C - t : wx, x1 = dx < 0 ? wx + t : wx + C, z0 = dz > 0 ? wz + C - t : wz, z1 = dz < 0 ? wz + t : wz + C; geo.box(x0, x1, y0, y0 + h, z0, z1, K.PARAPET, seed); } }
      if (dn === 2) geo.quad(node(i, j, k), node(i + 1, j, k), node(i + 1, j, k + 1), node(i, j, k + 1), 0, -1, 0, [wx, wz], [wx + C, wz], [wx + C, wz + C], [wx, wz + C], K.CEIL, seed, 0, .2);
    }
    return geo;
  }
}
