// Phòng chờ trước trận: chọn đúng ba robot, chưa đủ ba thì không vào trận được. Ba con đứng thành hàng trước ống kính (Row), cảnh chiến thắng cũng dùng hàng này.
import * as THREE from 'three';
import { KITS, HOME } from './kits/index.js';
const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, KEY = 'doi_hinh_2';   // chỗ nhớ đội lần trước; đổi số cuối mỗi khi đổi robot mặc định, không thì người đã chơi vẫn thấy đội cũ
/** Một đội có mấy con. */
export const SIZE = 3;
// Chỗ đứng trong hàng, mét: [sang phải theo mắt người xem, tới gần người xem]. Chỗ 1 ở giữa, nhô lên trước.
const SPOT = [[0, 4], [-14, -3], [14, -3]], FALL = .36, HIGH = 34;

/** Ba robot đứng thành hàng. Con nào vào hàng thì rơi từ trên xuống, chạm đất bằng chân rồi mới giữ dáng. */
export class Row {
  constructor({ city, fx, sound }) { Object.assign(this, { city, fx, sound }); this.seat = Array(SIZE).fill(null); this.c = V(); this.yaw = 0; this.onLand = null; }
  /** Đặt hàng ở điểm c (trên mặt đất), cả hàng quay mặt về hướng yaw. */
  put(c, yaw) { this.c.copy(c); this.yaw = yaw; }
  /** Điểm cách tâm hàng x mét sang phải (theo mắt người xem), z mét về phía người xem. */
  at(x, z, y = 0, out = V()) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return out.set(this.c.x + c * x + s * z, this.c.y + y, this.c.z - s * x + c * z); }
  spot(i, out) { const p = this.at(...SPOT[i], 0, out); p.y = this.city.hilly ? this.city.stand(p.x, p.y + 30, p.z) : this.c.y; return p; }
  /** Con m ({ kit, robot }) vào chỗ i sau `wait` giây. pose: dáng giữ khi đã đứng vững; still: đứng sẵn, khỏi rơi xuống. */
  enter(i, m, { wait = 0, pose = null, still = false } = {}) { const r = m.robot; r.act = r.old = null; r.legs = r.legsT = r.lean = 0; r.saberT = r.saberK = 0; r.tilt.rotation.set(0, 0, 0); r.outer.visible = false; r.loco(still ? 'Idle' : 'Fall', 1, 60); this.seat[i] = { m, t: still ? FALL : -wait, pose, down: still }; }
  leave(i) { const s = this.seat[i]; if (!s) return; const p = this.spot(i); p.y += s.m.kit.body.chest; s.m.robot.outer.visible = false; this.seat[i] = null; this.fx.add(3, p, V(), .22, 12, 4, [6, 11, 20]); }
  /** Hàm hỏi một vật ở (x, z), rộng r có chắn giữa đội hình và ống kính cách `far` mét không. */
  between(far) { const { c } = this, s = Math.sin(this.yaw), k = Math.cos(this.yaw); return (x, z, r) => { x -= c.x; z -= c.z; const u = Math.abs(k * x - s * z), w = s * x + k * z; return u - r < 20 && w + r > -5 && w - r < far; }; }
  clear() { for (const s of this.seat) if (s) s.m.robot.outer.visible = false; this.seat.fill(null); }
  update(dt) {
    this.seat.forEach((s, i) => {
      if (!s) return; const { robot: r, kit } = s.m, o = r.outer, p = this.spot(i); s.t += dt; if (s.t < 0) return; o.visible = true; const u = Math.min(1, s.t / FALL);
      if (u >= 1 && !s.down) { s.down = true; r.loco('Idle', 1, 9); r.play('Land', { rate: 1.3, full: true, snap: 60 }); this.fx.dust(p.clone().setY(p.y + 1), 9, 9, { up: 2, life: 2.6 }); this.fx.ring(p, 22, .4, [3, 2.7, 2.2]); this.sound.play('land', .55); this.onLand?.(p, i); }
      if (s.pose && s.down && s.t > FALL + .5 && !s.held) { s.held = true; if (r.clips[s.pose]) r.play(s.pose, { loop: true, tu: 1, full: true, snap: 9 }); } if (s.held && kit.blade && !kit.carry) r.saberK = damp(r.saberK, 1, 9, dt);
      o.position.set(p.x, p.y + kit.body.mid + (1 - u * u) * HIGH, p.z); o.rotation.set(0, this.yaw - SPOT[i][0] / 62, 0); o.updateMatrixWorld(true); r.update(dt); o.updateMatrixWorld(true);
    });
  }
}

export class Lobby {
  /** roster: mọi robot [{ kit, robot }] theo thứ tự của KITS. onPick(kit): vừa chọn con nào, để bảng hướng dẫn nói về con đó. auto: tự điền cho đủ đội (trang thử). */
  constructor({ row, roster, camera, city, props, home, yaw, onPick, auto = false }) {
    Object.assign(this, { row, roster, camera, city, props, yaw, onPick }); this.ids = Object.keys(KITS); this.t = 0; this.done = false; row.put(home, yaw); this.pick = this.recall(auto);
    $('#chon').innerHTML = roster.map((m, i) => `<button type="button" data-i="${i}"><img src="${m.kit.face}" alt=""><b>${m.kit.name}</b><small>${m.kit.about}</small><i></i></button>`).join(''); $('#chon').onclick = e => { const b = e.target.closest('button'); if (b) this.toggle(+b.dataset.i); };
    $('#cho').innerHTML = '<div><i></i><b></b></div>'.repeat(SIZE); this.tags = [...$('#cho').children]; this.pick.forEach((k, i) => { if (k !== null) row.enter(i, roster[k], { still: true }); }); this.show(); this.onPick?.(roster[this.pick.find(k => k !== null) ?? 0].kit);
  }
  /** Đội lần trước; lần đầu thì chỉ có sẵn HOME ở chỗ 1. ?robot=<tên> đặt con đó ra trước, ?doi=<tên>,<tên>,<tên> chọn cả đội. */
  recall(auto) {
    const q = new URLSearchParams(location.search), index = k => { const i = this.ids.indexOf(k); return i < 0 ? null : i; }; let L = null; if (q.get('doi')) L = q.get('doi').split(','); else try { L = JSON.parse(localStorage.getItem(KEY)); } catch { /* chưa lưu, hoặc trình duyệt chặn */ }
    const a = (Array.isArray(L) ? L : [HOME]).slice(0, SIZE).map(index), out = Array.from({ length: SIZE }, (_, i) => a[i] !== undefined && a.indexOf(a[i]) === i ? a[i] : null), lead = index(q.get('robot'));
    if (lead !== null) { const j = out.indexOf(lead); if (j >= 0) out[j] = out[0]; out[0] = lead; } if (auto) for (let i = 0; i < SIZE; i++) out[i] ??= this.ids.findIndex((_, k) => !out.includes(k)); return out;
  }
  get count() { return this.pick.filter(k => k !== null).length; }
  get full() { return this.count === SIZE; }
  /** Bấm một thẻ: chưa chọn thì vào chỗ trống đầu tiên, chọn rồi thì bỏ ra. Đủ đội mà bấm con khác thì nhắc bỏ bớt, không tự thay. */
  toggle(i) {
    if (this.done) return; const at = this.pick.indexOf(i); if (at >= 0) { this.pick[at] = null; this.row.leave(at); } else { const k = this.pick.indexOf(null); if (k < 0) return this.nag(`Đủ ${SIZE} robot rồi. Bấm vào một con đã chọn để bỏ ra trước.`, true); this.pick[k] = i; this.row.enter(k, this.roster[i]); this.onPick?.(this.roster[i].kit); }
    try { localStorage.setItem(KEY, JSON.stringify(this.pick.map(k => k === null ? null : this.ids[k]))); } catch { /* trình duyệt chặn lưu thì thôi */ } this.show();
  }
  show() {
    const n = this.count, need = SIZE - n, go = $('#go'); [...$('#chon').children].forEach((b, i) => { const k = this.pick.indexOf(i); b.setAttribute('aria-pressed', k >= 0); b.lastChild.textContent = k >= 0 ? k + 1 : ''; b.classList.toggle('thua', this.full && k < 0); });
    $('#dem').textContent = `${n}/${SIZE}`; $('#doi-hinh').classList.toggle('du', this.full); $('#thieu').textContent = need ? `Còn thiếu ${need} robot nữa mới vào trận được.` : `Đủ đội. ${this.roster[this.pick[0]].kit.name} ra sân trước, trong trận bấm F để đổi.`; $('#thieu').className = ''; go.textContent = need ? `Chọn thêm ${need} robot` : 'Vào trận'; go.setAttribute('aria-disabled', !!need);
    this.tags.forEach((e, i) => { const k = this.pick[i]; e.className = k === null ? 'trong' : ''; e.firstChild.textContent = i + 1; e.lastChild.textContent = k === null ? 'Còn trống' : this.roster[k].kit.name; });
  }
  nag(text, over = false) { const p = $('#thieu'); p.textContent = text ?? p.textContent; p.className = ''; void p.offsetWidth; p.className = 'nhac'; if (!over) for (const b of $('#chon').children) if (b.getAttribute('aria-pressed') !== 'true') b.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 420, easing: 'ease-out' }); }
  /** Bấm vào trận. Trả về đội đã chọn theo thứ tự ra sân, hoặc null nếu chưa đủ. */
  leave() { if (!this.full) { this.nag(); return null; } this.done = true; this.unveil?.(); this.row.clear(); $('#cho').hidden = true; return this.pick.map(k => this.roster[k]); }
  /** Máy quay phòng chờ: đung đưa nhẹ trước hàng robot. Bảng chọn nằm bên trái nên cả hàng dồn sang phải màn hình. */
  update(dt) {
    this.t += dt; this.row.update(dt); const cam = this.camera, wide = innerWidth > 900, part = wide ? .6 : 1, a = this.yaw + Math.sin(this.t * .28) * .16, c = this.row.c, D = clamp(43 / (2 * Math.tan(Math.PI * 55 / 360) * innerWidth / innerHeight * part), 37, 62), x = c.x + Math.sin(a) * D, z = c.z + Math.cos(a) * D;
    if (this.props.placed && !this.done && D !== this.cleared) { this.cleared = D; this.unveil?.(); this.unveil = this.props.veil(this.row.between(D + 9)); } /* cây đứng trước ống kính thì cất đi, vào trận bày lại */
    if (cam.fov !== 55) cam.fov = 55; cam.position.set(x, Math.max(c.y + 6.3, this.city.base(x, z) + 3), z); cam.lookAt(c.x, c.y + 10.6, c.z); cam.setViewOffset(innerWidth, innerHeight, wide ? -innerWidth * .2 : 0, 0, innerWidth, innerHeight); cam.updateMatrixWorld();
    const tag = wide && !this.done; $('#cho').hidden = !tag; if (tag) this.tags.forEach((e, i) => { const p = this.row.spot(i).project(cam); e.style.transform = `translate(${(p.x * .5 + .5) * innerWidth | 0}px, ${(.5 - p.y * .5) * innerHeight + 10 | 0}px)`; });
  }
}
