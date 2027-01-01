// Đội robot: mỗi con giữ riêng máu, năng lượng, độ vang và thời gian chờ chiêu. Một nút F lo hết: quái sắp đánh thì con kia nhảy vào gạt hoặc né thay, không có gì thì đổi người rồi lao vào đánh.
import * as THREE from 'three';
import { Fighter } from './fight.js';
import { SOON } from './mobs.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + (b - a) * Math.random();
const REST = 1, READY = 25, HEAL = 5;   // giây nghỉ giữa hai lần đổi; máu ít nhất để ra sân; máu hồi mỗi giây lúc ngồi ngoài
const KEEP = ['hp', 'energy', 'vang', 'cd'];

export class Team extends Fighter {
  /** Nhận đội [{ kit, robot }], con thứ `turn` ra sân trước. Lần đầu là mọi robot trong kho (roster); vào trận thì phòng chờ chốt ba con qua `enlist`. */
  form(team, turn = 0) { this.roster ??= team; this.team = team.map(m => ({ ...m, hp: 100, energy: m.kit.energy.start, vang: 0, cd: { e: 0, r: 0, guard: 0 } })); this.gone = null; this.relayT = this.want = 0; this.turn = turn; const m = this.team[turn]; this.robot = m.robot; this.arm(m.kit); this.dress(); }
  /** Chốt đội ra trận, theo thứ tự ra sân. Con không được chọn thì cất đi, trong trận không đổi sang được. */
  enlist(list) { for (const m of this.roster) m.robot.outer.visible = false; this.clean(); this.form(list); this.onTake?.(); }
  /** Con sẽ ra sân khi bấm F: con kế tiếp trong vòng, bỏ qua con đang sửa nếu còn con khác khoẻ. */
  get mate() { const n = this.team.length, L = Array.from({ length: n - 1 || 1 }, (_, i) => this.team[(this.turn + i + 1) % n]); return L.find(m => m.hp >= READY) ?? L[0]; }
  /** Đưa con thứ i ra sân, chỉ đổi số liệu và hình, không có màn vào sân. Dùng cho màn chọn robot. */
  take(i) { const a = this.team[this.turn], b = this.team[i]; for (const k of KEEP) a[k] = this[k]; this.clean(); this.robot.saberT = this.robot.rageT = 0; this.rage = this.gather = 0; this.trailK = 1; this.turn = i; this.robot = b.robot; this.kit = b.kit; for (const k of KEEP) this[k] = b[k]; this.H = b.kit.hold; this.D = b.kit.slam; this.dress(); this.onTake?.(); }
  dress() { for (const m of this.team) m.robot.outer.visible = m.robot === this.robot; const r = this.robot; r.act = r.old = null; r.saberK = r.saberT = 0; this.trail.clear(); this.trail.want = 0; this.hush(); if (this.kit.trail) this.trail.mesh.material.uniforms.col.value.set(...this.kit.trail.col); }
  /** Con kia vào sân ngay bây giờ được không. */
  get ready() { return this.team.length > 1 && this.mate.hp >= READY && this.relayT <= 0; }
  /** Phím F. Quái sắp đánh trúng mà con kia chưa vào được thì con đang đánh tự gạt hoặc tự né, nên bấm lúc thấy chớp là luôn có tác dụng. Đang bận thì nhớ lại nửa giây, rảnh là đổi. */
  relay() {
    if (this.qte) return; const th = this.down > 0 ? null : this.mobs.threat(this); if (th && th.t < SOON) { this.drop(); if (!this.ready) return th.red ? this.dq = { s: 0, t: .3 } : this.guard(); }
    if (this.team.length > 1) this.want = .5; else this.guard();
  }
  /** Mỗi khung, theo giờ của robot. */
  bench(dt) {
    this.relayT = Math.max(0, this.relayT - dt); for (const m of this.team) if (m.robot !== this.robot) { m.hp = Math.min(100, m.hp + HEAL * dt); m.energy = Math.min(m.kit.energy.max, m.energy + m.kit.energy.regen * .6 * dt); for (const c in m.cd) m.cd[c] = Math.max(0, m.cd[c] - dt); }
    if (this.want > 0) { this.want -= dt; const m = this.mate; if (m.hp < READY) { this.want = 0; this.note?.(m.kit.name + ' đang sửa', 'do'); this.sound.play('cut', .5); } else if (this.relayT <= 0 && !this.qte && (this.down > 0 || !this.state || this.state === 'laser')) this.change(); }
    this.leave(dt);
  }
  /** Đổi người giữa trận. */
  change() {
    const th = this.mobs.threat(this), foe = this.focusOn, fell = this.down > 0, old = this.robot; this.want = 0; this.relayT = REST; if (fell) { this.hp = 0; this.down = 0; } this.lock = 0; this.halt(); this.dodge = this.brk = this.dq = null;
    this.take(this.team.indexOf(this.mate)); if (!this.ground) { this.fly = this.flies && (!this.off || fell); this.off = this.flies && !this.fly; } this.safe = Math.max(this.safe, fell ? 1.6 : .7); if (fell) this.mobs.breathe(2);
    // con cũ bật nhảy sang trái màn hình rồi phụt đi, tránh bay vào máy quay
    old.outer.visible = true; this.gone = { r: old, mid: this.team.find(m => m.robot === old).kit.body.mid, t: 0, p: this.pos.clone(), v: V(-Math.cos(this.cy), 0, Math.sin(this.cy)).multiplyScalar(58).addScaledVector(this.look().setY(0), 14).setY(fell ? 60 : 78), yaw: this.yaw }; old.play('Jump', { rate: 2, from: .2, full: true, tail: .02 });
    const c = this.chest(); this.fx.add(3, c, V(), .16, 10, 18, [6, 11, 20]); this.fx.ring(this.pos, 24, .4, [3, 7, 14]); if (this.ground) this.fx.dust(this.pos.clone(), 8, 7, { up: 1.5, life: 2 }); this.fx.flash(c, [.4, .7, 1], 2600, .2); this.sound.play('doi', 1); this.shake(.25);
    // con mới: đòn vàng sắp tới thì gạt thay, đòn đỏ thì né thay, có quái gần thì nhảy vào đánh
    if (th && th.t < SOON) { this.mark(th.m); if (th.red) { this.dcd = this.pair = 0; return this.sidestep(this.fwd().negate(), true, this.yaw); } this.cd.guard = 0; return this.guard(); }
    const E = this.kit.enter, m = foe && foe.p.distanceTo(this.pos) - foe.K.r < E.reach ? foe : this.target(E.reach); if (m) this.strike(E, m); else if (this.ground) this.robot.play('Land', { rate: 1.6, full: true });
  }
  /** Con vừa rời sân: bay lùi lên, phụt lửa ở chân rồi mất hút. Con không biết bay thì chỉ nhảy vọt đi. */
  leave(dt) {
    const g = this.gone; if (!g) return; g.t += dt; g.p.addScaledVector(g.v, dt); g.v.y += (g.r.kit.body.fly === false ? -50 : 60) * dt; const o = g.r.outer; o.position.copy(g.p); o.position.y += g.mid; o.rotation.set(0, g.yaw, 0); g.r.update(dt); o.updateMatrixWorld(true);
    if (g.r.kit.body.fly !== false) for (const s of 'LR') { const p = g.r.vent('de', s); this.fx.add(3, p, V(0, -40, 0), .1, 2.2, .8, [8, 14, 32]); if (Math.random() < .5) this.fx.add(0, p, V(R(-4, 4), -20, R(-4, 4)), .8, 1.4, 5, [.6, .6, .63], { drag: 2, a: .4 }); }
    if (g.t > .5) { o.visible = false; this.gone = null; this.fx.add(3, V().copy(g.p).setY(g.p.y + 10), V(), .14, 9, 2, [6, 11, 20]); }
  }
}
