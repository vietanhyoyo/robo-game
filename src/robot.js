// Robot lân: nạp mô hình, trộn động tác (nửa dưới và nửa trên chạy riêng để vừa bay vừa ra đòn), kiếm, lửa phản lực.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { worldLit } from './material.js';
export const S = 9.4, MID = 8.2;      // phóng to 9,4 lần: cao gần 17 m
const LOWER = /^(root|hips|thigh|shin|foot|toe|ankle|tail_|lion_tail|cloth|skirt|tassel_front)/, V = () => new THREE.Vector3();
export class Robot {
  async load() {
    const L = new GLTFLoader(), [g, sb] = await Promise.all([L.loadAsync('data/lan.glb'), L.loadAsync('data/lan_saber.glb')]); this.outer = new THREE.Group(); this.tilt = new THREE.Group(); this.outer.add(this.tilt); const m = g.scene; m.scale.setScalar(S); m.position.y = -MID; this.tilt.add(m); this.model = m; this.bones = {}; const seen = new Map();
    const fix = x => { if (seen.has(x)) return seen.get(x); const c = x.clone(); if (/Eye|Gem|Glint/.test(c.name)) c.emissiveIntensity = 5; if (/Beam/.test(c.name)) { c.emissive.setRGB(1, .42, .10); c.emissiveIntensity = c.name.includes('Core') ? 60 : 22; } if (/Gold|Bronze/.test(c.name)) { c.roughness = Math.min(c.roughness, .3); } c.envMapIntensity = 1.2; worldLit(c); seen.set(x, c); return c; };
    m.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.material = fix(o.material); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.saber = sb.scene; this.saber.traverse(o => { if (o.isMesh) { o.material = fix(o.material); o.castShadow = false; } }); this.bones.weapon_R.add(this.saber); this.saber.visible = false; this.saberK = 0;
    this.mixer = new THREE.AnimationMixer(m); this.clips = {}; for (const c of g.animations) { const lo = [], up = []; for (const t of c.tracks) (LOWER.test(t.name) ? lo : up).push(t); const mk = (tr, s) => { const a = this.mixer.clipAction(new THREE.AnimationClip(c.name + s, c.duration, tr)); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); a.setEffectiveWeight(0); a.enabled = false; return a; }; this.clips[c.name.slice(3)] = { d: c.duration, lo: mk(lo, '_lo'), up: mk(up, '_up'), t: 0, w: 0 }; }
    this.base = 'Idle'; this.act = null; this.old = null; return this;
  }
  /** Động tác nền (đi, chạy, bay). rate: nhịp phát. */
  loco(name, rate = 1, fade = 9) { if (this.base !== name && this.clips[name].w < .02) this.clips[name].t = 0; this.base = name; this.rate = rate; this.fade = fade; }
  /** Ra đòn: full = cả người, ngược lại chỉ nửa trên. marks: [[giây, việc]] tính theo giây của động tác. */
  play(name, { rate = 1, full = true, marks = [], loop = false, end = null, from = 0, tail = .22 } = {}) { if (this.act) this.old = { c: this.act.c, w: this.act.w, lw: this.act.lw }; this.act = { name, c: this.clips[name], t: from, rate, full, marks: marks.slice(), loop, end, w: 0, lw: 0, tail }; return this.act; }
  stop() { if (this.act) { this.act.loop = false; this.act.t = Math.max(this.act.t, this.act.c.d - this.act.tail); this.act.out = true; } }
  update(dt) {
    const cl = this.clips; for (const n in cl) { const c = cl[n], k = n === this.base ? 1 : 0; c.w += (k - c.w) * (1 - Math.exp(-this.fade * dt)); if (c.w < .004 && !k) c.w = 0; if (c.w > 0 && c !== this.act?.c) { const L = c.d; c.t += dt * (n === this.base || n === 'Walk' || n === 'Run' ? this.rate ?? 1 : 1); if (c.oneshot) c.t = Math.min(c.t, L); else c.t %= L; } }
    let o = this.act; if (o) { o.t += dt * o.rate; while (o.marks.length && o.t >= o.marks[0][0]) o.marks.shift()[1](); if (this.act === o) { const L = o.c.d; if (o.loop) o.t %= L; else if (o.t >= L) { this.act = null; const e = o.end; this.old = { c: o.c, w: o.w, lw: o.lw, t: L }; o.dead = true; e?.(); } } if (!o.dead) { const near = !o.loop && o.t > o.c.d - o.tail, tg = near ? 0 : 1; o.w += (tg - o.w) * (1 - Math.exp(-(near ? 12 : 22) * dt)); o.lw += ((o.full ? tg : 0) - o.lw) * (1 - Math.exp(-(near ? 12 : 20) * dt)); } }
    o = this.act; if (this.old) { const k = Math.exp(-16 * dt); this.old.w *= k; this.old.lw *= k; if (this.old.w < .02) this.old = null; } let sum = 0; for (const n in cl) sum += cl[n].w; const ow = (o?.w ?? 0), ol = (o?.lw ?? 0), pw = (this.old?.w ?? 0) * (1 - ow), pl = (this.old?.lw ?? 0) * (1 - ol);
    for (const n in cl) { const c = cl[n], b = c.w / Math.max(sum, 1e-4); let lo = b * (1 - ol) * (1 - pl), up = b * (1 - ow) * (1 - pw), t = c.t; if (o?.c === c) { t = o.t; lo += ol; up += ow; } else if (this.old?.c === c) { t = this.old.t ?? c.t; lo += pl; up += pw; } for (const [a, w] of [[c.lo, lo], [c.up, up]]) { a.enabled = w > .001; a.setEffectiveWeight(w); a.time = Math.min(t, c.d - 1e-3); a.paused = true; } if (o?.c === c) c.t = o.t % c.d; }
    this.mixer.update(1e-6); const k = this.saberK, h = this.saber; h.visible = k > .02; if (h.visible) h.scale.set(1.35, 1.35, .1 + 1.75 * k); this.bones.saber_R.scale.setScalar(k > .3 ? .001 : 1);
  }
  at(bone, x = 0, y = 0, z = 0, out = V()) { return this.bones[bone].localToWorld(out.set(x, y, z)); }
}
