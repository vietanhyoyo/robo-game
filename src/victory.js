// Cảnh chiến thắng khi hạ boss, dùng chung cho mọi bản đồ. Ba đoạn:
//   ha    boss vừa gục: cả thế giới chậm lại một nhịp rồi trở về bình thường, người chơi vẫn điều khiển được, không ai đánh được robot nữa
//   khen  boss đã nằm xuống: màn hình lật sang cảnh cả đội ba con đứng ăn mừng, xác boss ở phía sau, pháo hoa, chữ Chiến thắng, thành tích
//   ve    bấm Chơi tiếp: lật về chỗ robot đang đứng, chơi tiếp
// Không rung màn hình ở đoạn nào.
import * as THREE from 'three';
import { G, HALF } from './material.js';
import { SUN } from './sky.js';
const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random(), { clamp, lerp, smoothstep } = THREE.MathUtils;
const HOLD = .75, EASE = .6, SLOW = .2;      // giây đứng hình lúc boss gục, giây trở lại bình thường, chậm còn mấy phần
const LIE = 1, LATE = 11, SWEEP = .24;       // boss nằm xuống bao lâu thì lật cảnh; lâu nhất chờ chừng này giây; nửa thời gian của cú lật
const EYE = 46, DIM = .84;                    // máy quay cách hàng robot mấy mét; trời tối đi còn mấy phần cho pháo hoa nổi lên
const HUE = [[46, 27, 6], [46, 8, 5], [7, 27, 46], [44, 40, 34]];

export class Victory {
  /** world(dt): chạy thành phố, đồ vật và quái một nhịp. tally(): [[tên, số, chữ sau số]...] thành tích. go(on): bật tắt phần điều khiển của người chơi. */
  constructor({ P, mobs, city, props, camera, fx, post, sound, row, world, tally, go }) {
    Object.assign(this, { P, mobs, city, props, camera, fx, post, sound, row, world, tally, go }); this.stage = null; this.t = 0; this.armed = true; this.day = post.final.exposure.value; $('#phao-giay').innerHTML = Array.from({ length: 64 }, (_, i) => `<i style="left:${R(0, 100).toFixed(1)}%;--l:${R(-60, 60) | 0}px;--d:${R(0, 2.2).toFixed(2)}s;--s:${R(3.2, 5.6).toFixed(2)}s;--m:${i % 4}"></i>`).join('');
    $('#thang-chu').innerHTML = ['Chiến', 'thắng'].map((w, k) => `<span>${[...w].map((c, i) => `<i style="--i:${k * 5 + i}">${c}</i>`).join('')}</span>`).join(' ');
    $('#tiep').onclick = () => this.resume(); $('#ve').onclick = () => location.reload();
  }
  /** Đang ở cảnh ăn mừng, tức là người chơi không điều khiển robot. */
  get on() { return this.stage === 'khen' || this.stage === 've'; }
  /** Boss m vừa hết máu. */
  fire(m) { if (!this.armed || this.stage) return; this.stage = 'ha'; this.t = this.fellT = 0; this.m = m; this.post.final.flash.value = .55; this.sound.play('ha', 1); const c = m.p.clone(); this.fx.add(3, c, V(), .7, 30, 90, [20, 15, 8]); this.fx.ring(m.o ?? m.p, 130, 1.1, [16, 12, 5]); this.rout = this.mobs.list.filter(o => !o.K.boss && !o.K.heft && o.hp > 0).map((o, i) => [1 + i * .22, o]); }
  /** Giờ thật trôi dt giây lúc đang chơi. Trả về tốc độ của mọi thứ trong khung này. */
  pace(dt) {
    if (this.stage !== 'ha') return 1; this.t += dt; const { P, mobs, m } = this; P.safe = Math.max(P.safe, 2); this.hush();
    while (this.rout.length && this.t > this.rout[0][0]) { const o = this.rout.shift()[1]; if (o.hp > 0) mobs.damage(o, 1e5, V(o.p.x - m.p.x, 12, o.p.z - m.p.z).normalize(), 40); }   // bọn quái nhỏ nổ theo boss
    if (m.fell) this.fellT += dt; if (this.fellT > LIE - SWEEP && !this.wiped) { this.wiped = true; this.wipe(); } if (this.fellT > LIE || this.t > LATE) this.cut(); return this.stage === 'ha' ? lerp(SLOW, 1, smoothstep(this.t, HOLD, HOLD + EASE)) : 1;
  }
  /** Không cho con nào ra đòn hay trồi lên. */
  hush() { const M = this.mobs; M.rest = Math.max(M.rest, 3); M.next = Math.max(M.next, 6); M.duty = null; }
  wipe() { const q = $('#quet'); q.hidden = false; q.className = ''; void q.offsetWidth; q.className = 'chay'; clearTimeout(this.qt); this.qt = setTimeout(() => { q.hidden = true; }, 900); this.sound.play('quet', .8); }
  /** Lật sang cảnh ăn mừng. */
  cut() {
    const { P, m, row, camera } = this; this.stage = 'khen'; this.t = 0; this.away = new Set(); this.wiped = false; this.boom = .5; this.shown = false; P.halt(); P.clean(); P.gone = null; P.key = {}; P.down = 0; P.vital = P.hit = 0; P.qte = null; P.vel.set(0, 0, 0); for (const k of ['blur', 'gray', 'hurt']) this.post.final[k].value = 0; this.fx.shake = 0; this.sound.beam(false); this.sound.thrust(0, 0); this.fx.jets.visible = P.trail.mesh.visible = false;
    for (const b of P.team) { b.hp = 100; b.robot.outer.visible = false; } P.hp = 100;   // thắng rồi thì cả đội được sửa lành
    const [c, yaw] = this.scout(m); row.clear(); row.put(c, yaw); this.unveil = this.props.veil(row.between(this.reach() + 8));   /* cây, đèn đứng giữa ống kính và đội hình thì cất đi, lúc chơi tiếp bày lại */ row.onLand = p => this.props.blast(p, 13, 16, it => !it.veiled); const L = [P.team[P.turn], ...P.team.filter((_, i) => i !== P.turn)]; L.forEach((b, i) => row.enter(i, b, { wait: i ? .25 + i * .22 : 0, pose: 'Win' }));
    this.go(false); if (document.pointerLockElement) document.exitPointerLock(); $('#thang-ten').textContent = m.K.name; $('#thanh-tich').innerHTML = this.tally().map(([k, v, u = '']) => `<div><dt>${k}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`).join(''); this.aim(0); camera.updateMatrixWorld();
  }
  /** Chỗ đứng của cả đội: bãi trống gần robot, xác boss nằm phía sau, trước mặt không có gì chắn ống kính. Không có chỗ nào thì về điểm xuất phát. */
  scout(m) {
    const { city, P } = this, isle = !!city.hilly, lim = HALF - 40, C = V(), q = V(), ground = (x, z) => isle ? city.stand(x, 400, z) : city.floor(x, 400, z), free = (x, z, r) => Math.abs(x) < lim && Math.abs(z) < lim && (isle ? city.open(x, z, r) : [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => city.floor(x + a, 400, z + b) < 1.5)); const row = this.row, L = [], sun = Math.hypot(SUN.x, SUN.z), xac = this.carcass(), far = this.reach() + 6, rows = [[0, 22, 44, 66, 90], [120, 155, 195, 240]];
    for (const vong of rows) { for (const r of vong) for (let i = 0; i < (r ? 12 : 1); i++) {
      const x = P.pos.x + Math.sin(i * .5236) * r, z = P.pos.z + Math.cos(i * .5236) * r; if (!free(x, z, 4)) continue; const bx = m.o.x - x, bz = m.o.z - z, D = Math.hypot(bx, bz); if (D < 48) continue; C.set(x, ground(x, z), z);
      for (let k = 0; k < 24; k++) {
        const w = k * Math.PI / 12, s = Math.sin(w), c = Math.cos(w), back = -(s * bx + c * bz) / D, sc = back * 1.4 + (s * SUN.x + c * SUN.z) / sun * .45 - r / 110 - Math.abs(D - 80) / 160 + Math.random() * .05; row.put(C, w);   // xác boss ở sau lưng, nắng rọi vào mặt
        if ([1, 2].some(j => { const p = row.spot(j, q); return !free(p.x, p.z, 4) || Math.abs(ground(p.x, p.z) - C.y) > 3; })) continue; let ok = true; for (let d = 10; d <= EYE + 4 && ok; d += 6) ok = free(x + s * d, z + c * d, 3) && ground(x + s * d, z + c * d) < C.y + 3.5; if (ok && !xac.some(([bx, by, bz]) => { bx -= x; bz -= z; const u = Math.abs(c * bx - s * bz), v = s * bx + c * bz; return u < 32 && v > -14 && v < far && by < C.y + 46; })) L.push([sc, C.clone(), w]);
      }
    }
    L.sort((a, b) => b[0] - a[0]); for (const [, c, w] of L.slice(0, 60)) if (this.clear(c, w)) return [c, w]; L.length = 0; } const H = city.home, p = H ? V(H.x, ground(H.x, H.z), H.z) : (p => V((p.x0 + p.x1) / 2, .2, (p.z0 + p.z1) / 2 + 8))(city.blocks.find(b => b.kind === 'plaza')); return [p, H ? H.yaw + Math.PI + .35 : 2.75];
  }
  /** Xác boss đang choán những chỗ nào: mọi khớp xương và điểm giữa hai khớp, cánh và đuôi đều tính. */
  carcass() { const B = this.m?.b?.outer ? this.m.b : this.mobs.boss, root = B?.outer ?? B?.rig?.outer, L = []; if (!root) return L; root.updateWorldMatrix(true, true); root.traverse(o => { if (!o.isBone) return; const p = V().setFromMatrixPosition(o.matrixWorld); L.push([p.x, p.y, p.z]); if (o.parent?.isBone) { const q = V().setFromMatrixPosition(o.parent.matrixWorld); for (const k of [.33, .67]) L.push([lerp(p.x, q.x, k), lerp(p.y, q.y, k), lerp(p.z, q.z, k)]); } }); return L; }
  /** Máy quay lùi xa nhất bao nhiêu mét: cửa sổ hẹp thì phải lùi thêm mới thấy đủ ba con. */
  reach() { return (innerWidth > 900 ? EYE : 58) * clamp(1.6 * innerHeight / innerWidth, 1, 1.35); }
  /** Từ ống kính nhìn tới ngực từng con có bị nhà hay vách đá che không. */
  clear(c, yaw) { const { row, city } = this, o = V(), d = V(), D = this.reach(); row.put(c, yaw); return [.42, -.06].every((a, k) => { const r = k ? D : 25; o.set(c.x + Math.sin(yaw + a) * r, c.y + 5, c.z + Math.cos(yaw + a) * r); return [0, 1, 2].every(i => { row.spot(i, d); d.y += 11; d.sub(o); const n = d.length(); return !city.ray(o, d.divideScalar(n), n - 4); }); }); }
  /** Máy quay: bắt đầu sát con ra đòn cuối, lùi ra thấy cả đội rồi trôi rất chậm quanh hàng. */
  aim(t) {
    const cam = this.camera, c = this.row.c, k = smoothstep(t, .1, 2.1), wide = innerWidth > 900, a = this.row.yaw + lerp(.42, -.06, k) - Math.max(0, t - 2) * .012, D = lerp(25, this.reach(), k), x = c.x + Math.sin(a) * D, z = c.z + Math.cos(a) * D; if (cam.fov !== 50) cam.fov = 50;
    cam.position.set(x, Math.max(c.y + lerp(3.4, 5, k), this.city.base(x, z) + 2.4), z); cam.lookAt(c.x, c.y + lerp(12.5, 13.5, k), c.z); cam.setViewOffset(innerWidth, innerHeight, wide ? -innerWidth * .17 * k : 0, 0, innerWidth, innerHeight);
  }
  /** Khủng long thơ thẩn đi vào giữa ống kính và đội hình thì giấu đi cho tới khi hết cảnh. */
  tidy() { const { row: { c, yaw }, mobs } = this, s = Math.sin(yaw), k = Math.cos(yaw), far = this.reach() + 8; for (const m of mobs.list) { if (m.K.boss || !m.b) continue; const x = m.o.x - c.x, z = m.o.z - c.z, r = m.K.size * 1.3, u = Math.abs(k * x - s * z), w = s * x + k * z; if (u - r < 24 && w + r > -4 && w - r < far) this.away.add(m); if (this.away.has(m)) m.b.outer.visible = false; } }
  /** Một quả pháo hoa nổ trên trời, sau lưng cả đội. */
  burst() {
    const p = this.row.at(R(-95, 75), -R(70, 130)); p.y = this.row.c.y + R(52, 100); const c = HUE[Math.random() * HUE.length | 0], d = HUE[Math.random() * HUE.length | 0], v = V(), n = Math.round(54 * Math.max(.5, this.fx.k)), sp = R(34, 50), two = Math.random() < .5; for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(sp * (two && i % 3 === 0 ? .5 : R(.92, 1.06))); this.fx.add(2, p, v, R(1.3, 2.1), .95, .2, two && i % 3 === 0 ? d : c, { g: -11, drag: 1.5, a: .5 }); }
    this.fx.add(3, p, V(), .5, 10, 46, c.map(x => x * .55)); this.sound.play('phao', R(.35, .6), R(-.5, .5));
  }
  /** Một khung của cảnh ăn mừng, giờ thật. */
  scene(dt) {
    const E = this.post.final; this.t += dt; G.eye.value.w = 0; this.P.safe = 3; this.hush(); this.world(dt); this.row.update(dt); E.flash.value *= Math.exp(-5 * dt); E.exposure.value = lerp(this.day, this.day * DIM, smoothstep(this.t, .2, 1.4));
    if (!this.shown && this.t > .62) { this.shown = true; const e = $('#thang'); e.hidden = false; e.className = 'hien'; E.flash.value = .3; this.sound.play('khai_hoan', 1); this.sound.heat = 1; } if (this.t > .9 && (this.boom -= dt) < 0) { this.boom = this.t < 7 ? R(.22, .55) : R(.7, 1.5); this.burst(); }
    if (this.shown && !this.ready && this.t > 1.9) { this.ready = true; $('#thang .nut').hidden = false; $('#tiep').focus({ preventScroll: true }); }   // nút hiện muộn một chút, kẻo đang bấm đánh liên tục thì bấm trúng
    if (this.stage === 've' && (this.out -= dt) < 0) return this.back(); this.aim(this.t);
  }
  /** Bấm Chơi tiếp. */
  resume() { if (this.stage !== 'khen' || !this.ready) return; this.stage = 've'; this.out = SWEEP; this.go(true, true); this.wipe(); }
  /** Trả robot về tay người chơi, ngay chỗ cả đội vừa đứng. */
  back() {
    const { P, row, camera, post } = this; this.stage = null; this.ready = this.shown = false; $('#thang').hidden = true; $('#thang').className = ''; $('#thang .nut').hidden = true; this.unveil?.(); row.clear(); row.onLand = null; P.pos.copy(row.c); P.yaw = row.yaw; P.cy = P.yaw + Math.PI; P.cp = -.06; P.focus.copy(P.pos); P.vel.set(0, 0, 0); P.ground = true; P.fly = P.off = false; P.sky = P.skid = null; P.run = P.fast = false; P.safe = 2.5; P.key = {}; P.robot.saberT = P.robot.saberK = 0; P.dress(); P.robot.loco('Idle', 1, 60);
    camera.clearViewOffset(); post.final.exposure.value = this.day; this.sound.heat = 0; this.go(true);
  }
}
