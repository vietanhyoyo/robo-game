// Robot: nạp mô hình theo bộ chiêu (kits/), trộn động tác (nửa dưới và nửa trên chạy riêng để vừa bay vừa ra đòn), kiếm, lửa phản lực.
import * as THREE from 'three';
import { glb } from './load.js';
import { worldLit, nearShade } from './material.js';
export const S = 9.4;      // phóng to 9,4 lần: lân cao gần 17 m, Thiên Lang gần 20 m
const LOWER = /^(root|hips|thigh|shin|foot|toe|ankle|tail_|lion_tail|cloth|skirt|tassel_front)/, V = () => new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), M4 = new THREE.Matrix4(), ONE = V(), RED = new THREE.Color(1, .05, .03);
export class Robot {
  constructor(kit) { this.kit = kit; }
  async load() {
    const [g, sb] = await Promise.all([glb(this.kit.model), this.kit.blade ? glb(this.kit.blade) : { scene: new THREE.Group() }]); this.outer = new THREE.Group(); this.tilt = new THREE.Group(); this.outer.add(this.tilt); const m = g.scene; m.scale.setScalar(S); m.position.y = -this.kit.body.mid; this.tilt.add(m); this.model = m; this.bones = {}; this.eyes = []; const seen = new Map();
    const fix = x => { if (seen.has(x)) return seen.get(x); const c = x.clone(); if (/Eye|Gem|Glint/.test(c.name)) c.emissiveIntensity = 5; if (/Eye/.test(c.name)) this.eyes.push([c, c.emissive.clone()]); if (/Beam/.test(c.name)) { c.emissive.setRGB(1, .42, .10); c.emissiveIntensity = c.name.includes('Core') ? 60 : 22; } if (/Gold|Bronze/.test(c.name)) { c.roughness = Math.min(c.roughness, .3); } c.envMapIntensity = 1.2; worldLit(c); seen.set(x, c); return c; };
    m.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.material = fix(o.material); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; nearShade(o); } }); this.saber = sb.scene; this.saber.traverse(o => { if (o.isMesh) { o.material = fix(o.material); o.castShadow = !!this.kit.carry; nearShade(o); } }); this.saber.rotation.x = Math.PI / 2; /* lưỡi kiếm trong tệp chĩa theo -Z, xương weapon_R chĩa theo +Y */ this.bones.weapon_R.add(this.saber); this.rest = this.saber.quaternion.clone(); this.glow = this.rageT = 0; if (this.kit.carry) this.bones.saber_R.add(this.saber); else this.saber.visible = false; this.saberK = 0;
    this.mixer = new THREE.AnimationMixer(m); this.clips = {}; for (const c of g.animations) { const lo = [], up = [], hip = c.tracks.find(t => t.name === 'hips.quaternion'); for (const t of c.tracks) (LOWER.test(t.name) ? lo : up).push(t); const mk = (tr, s) => { const a = this.mixer.clipAction(new THREE.AnimationClip(c.name + s, c.duration, tr)); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); a.setEffectiveWeight(0); a.enabled = false; return a; }; this.clips[c.name.slice(3)] = { d: c.duration, lo: mk(lo, '_lo'), up: mk(up, '_up'), hip: hip?.createInterpolant(), oneshot: /_(Air)?(Dodge|Skid|Brake)/.test(c.name), t: 0, w: 0 }; }
    let sk; m.traverse(o => { sk ??= o.skeleton; }); this.vents = {}; for (const k in this.kit.vents) for (const s of 'LR') { const [b, x, y, z] = this.kit.vents[k], bone = this.bones[b + '_' + s], i = sk.bones.indexOf(bone); this.vents[k + s] = [bone, new THREE.Vector3(s === 'L' ? x : -x, y, z).applyMatrix4(sk.boneInverses[i])]; }
    this.base = 'Idle'; this.act = null; this.old = null; return this;
  }
  /** Động tác nền (đi, chạy, bay, lướt). rate: nhịp phát; from: phát lại từ giây này. */
  loco(name, rate = 1, fade = 9, from) { if (from !== undefined) this.clips[name].t = from; else if (this.base !== name && this.clips[name].w < .02) this.clips[name].t = 0; this.base = name; this.rate = rate; this.fade = fade; }
  /** Ra đòn: full = cả người, ngược lại chỉ nửa trên. marks: [[giây, việc]] tính theo giây của động tác. twist: khi chỉ chạy nửa trên thì thắt lưng xoay bù phần hông của đòn. */
  play(name, { rate = 1, full = true, marks = [], loop = false, end = null, from = 0, tail = .22, twist = false } = {}) { if (this.act) this.old = { c: this.act.c, w: this.act.w, lw: this.act.lw, twist: this.act.twist, t: this.act.t }; this.act = { name, c: this.clips[name], t: from, rate, full, marks: marks.slice(), loop, end, w: 0, lw: 0, tail, twist }; return this.act; }
  stop() { if (this.act) { this.act.loop = false; this.act.t = Math.max(this.act.t, this.act.c.d - this.act.tail); this.act.out = true; } }
  update(dt) {
    const cl = this.clips; for (const n in cl) { const c = cl[n], k = n === this.base ? 1 : 0; c.w += (k - c.w) * (1 - Math.exp(-this.fade * dt)); if (c.w < .004 && !k) c.w = 0; if (c.w > 0 && c !== this.act?.c) { const L = c.d; c.t += dt * (n === this.base || n === 'Walk' || n === 'Run' ? this.rate ?? 1 : 1); if (c.oneshot) c.t = Math.min(c.t, L); else c.t %= L; } }
    let o = this.act; if (o) { o.t += dt * o.rate; while (o.marks.length && o.t >= o.marks[0][0]) o.marks.shift()[1](); if (this.act === o) { const L = o.c.d; if (o.loop) o.t %= L; else if (o.t >= L) { this.act = null; const e = o.end; this.old = { c: o.c, w: o.w, lw: o.lw, t: L, twist: o.twist }; o.dead = true; e?.(); } } if (!o.dead) { const near = !o.loop && o.t > o.c.d - o.tail, tg = near ? 0 : 1; o.w += (tg - o.w) * (1 - Math.exp(-(near ? 12 : 22) * dt)); o.lw += ((o.full ? tg : 0) - o.lw) * (1 - Math.exp(-(near ? 12 : 20) * dt)); } }
    o = this.act; if (this.old) { const k = Math.exp(-16 * dt); this.old.w *= k; this.old.lw *= k; if (this.old.w < .02) this.old = null; } let sum = 0; for (const n in cl) sum += cl[n].w; const ow = (o?.w ?? 0), ol = (o?.lw ?? 0), pw = (this.old?.w ?? 0) * (1 - ow), pl = (this.old?.lw ?? 0) * (1 - ol);
    for (const n in cl) { const c = cl[n], b = c.w / Math.max(sum, 1e-4); let lo = b * (1 - ol) * (1 - pl), up = b * (1 - ow) * (1 - pw), t = c.t; if (o?.c === c) { t = o.t; lo += ol; up += ow; } else if (this.old?.c === c) { t = this.old.t ?? c.t; lo += pl; up += pw; } for (const [a, w] of [[c.lo, lo], [c.up, up]]) { a.enabled = w > .001; a.setEffectiveWeight(w); a.time = Math.min(t, c.d - 1e-3); a.paused = true; } if (o?.c === c) c.t = o.t % c.d; }
    this.mixer.update(1e-6); if (o?.twist) this.waist(o.c, o.t, ow - ol); if (this.old?.twist) this.waist(this.old.c, this.old.t ?? this.old.c.t, pw - pl); this.glare(dt); if (this.kit.carry) return this.wield(dt); const k = this.saberK, h = this.saber; h.visible = k > .02; if (h.visible) h.scale.set(1.35, 1.35, .1 + 1.75 * k); this.bones.saber_R.scale.setScalar(k > .3 ? .001 : 1);
  }
  /** Đao đặc: nằm trong tay hay sau lưng tuỳ khung hình của động tác. Bị ngắt đòn giữa chừng thì đao bay về chỗ trong khoảng 0,1 giây chứ không nhảy cóc. */
  wield(dt) {
    const o = this.act, r = o && this.kit.carry[o.name], f = o ? o.t * 30 : 0, h = this.saber, to = this.bones[r && f >= r[0] && f < r[1] ? 'weapon_R' : 'saber_R'];
    if (h.parent !== to) { this.outer.updateMatrixWorld(true); M4.copy(to.matrixWorld).invert().multiply(h.matrixWorld).decompose(h.position, h.quaternion, ONE); to.add(h); }
    const k = 1 - Math.exp(-26 * dt); h.position.multiplyScalar(1 - k); h.quaternion.slerp(this.rest, k);
  }
  /** Mắt đỏ dần khi nổi cuồng (rageT: 0 hoặc 1). */
  glare(dt) { const k = this.glow + (this.rageT - this.glow) * (1 - Math.exp(-6 * dt)); if (Math.abs(k - this.glow) < 1e-4) return; this.glow = k; for (const [m, c] of this.eyes) { m.emissive.copy(c).lerp(RED, k); m.emissiveIntensity = 5 + 14 * k; } }
  /** Điểm trên lưỡi, cách chuôi k mét trong mô hình. */
  edge(k, out = V()) { return this.saber.localToWorld(out.set(0, 0, -k)); }
  /** Giây trong động tác `loop` mà hông quay giống khung `f` của động tác `name` nhất: chỗ để rời vòng xoay mà không giật người. */
  meet(loop, name, f) { const a = this.clips[loop], b = this.clips[name]; QA.fromArray(b.hip.evaluate(f / 30)); let t = 0, best = -1; for (let i = 0; i < 64; i++) { const x = a.d * i / 64, d = Math.abs(QB.fromArray(a.hip.evaluate(x)).dot(QA)); if (d > best) { best = d; t = x; } } return t; }
  /** Chân đang chạy hay bay nên hông không theo đòn: dồn phần xoay của hông vào thắt lưng để nửa trên quay đúng như lúc đánh cả người. */
  waist(c, t, k) { if (k < .01 || !c.hip) return; const h = this.bones.hips.quaternion; QA.fromArray(c.hip.evaluate(Math.min(t, c.d - 1e-3))).premultiply(QB.copy(h).invert()); this.bones.spine.quaternion.premultiply(QB.identity().slerp(QA, k)); }
  /** Chỗ miệng phụt đang ở: ngoai, trong (hai mặt bắp chân), de (đế giày); s: L hay R. */
  vent(k, s, out = V()) { const [b, p] = this.vents[k + s]; return b.localToWorld(out.copy(p)); }
  at(bone, x = 0, y = 0, z = 0, out = V()) { return this.bones[bone].localToWorld(out.set(x, y, z)); }
}
