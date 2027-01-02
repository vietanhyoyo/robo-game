// Nắn người titan lúc ra đòn: thân ngả thêm, khuỷu hay gối gập duỗi thêm một chút để nắm đấm, bàn chân, hàm, đầu búa đi đúng vào người robot, dù robot đứng gần, xa hay đang bay.
// Động tác gốc vẫn từ Blender. Phần nắn chỉ lớn dần trong lúc vung, giữ nguyên lúc chạm rồi tan theo đà.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), S = V(), E = V(), H = V(), T = V(), U = V(), W = V(), N = V(), Q1 = Q(), Q2 = Q(), Q3 = Q(), I = Q(), clamp = THREE.MathUtils.clamp;
const ARM = h => ({ a: 'arm_' + h, b: 'fore_' + h, c: 'hand_' + h, tip: 'finger2_' + h, lean: .32 }), LEG = h => ({ a: 'thigh_' + h, b: 'shin_' + h, c: 'meta_' + h, tip: 'toe_' + h, lean: 0 }), PAW = h => ({ ...ARM(h), tip: 'finger2c_' + h }), BUA = { tip: 'weapon_R', far: true, lean: .5 }, HAM = { tip: 'jaw', lean: .45 };
/** Đòn nào đánh bằng gì. a, b, c: ba khớp của tay hay chân; tip: chỗ chạm; lean: thân được ngả thêm bao nhiêu; far: lấy khối xa nhất của xương đó (đầu búa). */
export const LIMB = { tt_tiencong: { claw: ARM('R'), claw2: ARM('L'), claw3: LEG('L'), claw4: LEG('R'), claw5: ARM('L') }, tt_ham: { claw: PAW('R'), bite: HAM, bite2: HAM, bite3: HAM }, tt_giap: { claw: ARM('R'), claw2: ARM('L'), claw3: LEG('L'), claw4: LEG('R') }, tt_bua: { claw: BUA, claw2: BUA },
  ma_orc: { claw: ARM('R'), claw2: ARM('L') }, ma_longnhan: { claw: BUA, claw2: BUA }, ma_tuong: { claw: BUA, claw2: BUA }, ma_tuthan: { claw: BUA, claw2: BUA, claw3: { ...BUA, lean: .2 } } };

/** Tìm và nhớ các xương của một chi trên thân b. */
function rig(b, kind, act) {
  const L = LIMB[kind]?.[act]; if (!L) return null; const key = '_' + act; if (b[key] !== undefined) return b[key]; const r = { lean: L.lean }; for (const n of ['a', 'b', 'c', 'tip']) r[n] = L[n] ? b.bone(L[n]) : null; if (!r.tip) return b[key] = null;
  let o = (r.a ?? r.tip).parent; r.spine = null; while (o) { if (/^spine/.test(o.name)) r.spine = o; o = o.parent; } if (L.far) r.ball = b.balls.filter(q => q.b === L.tip).sort((p, q) => q.p.length() - p.p.length())[0]; r.all = [r.spine, r.a, r.b].filter(Boolean); return b[key] = r;
}
/** Chỗ sẽ chạm đang ở đâu. */
export function tipOf(b, kind, act, out) { const r = rig(b, kind, act); if (!r) return null; if (r.ball) return out.copy(r.ball.p).applyMatrix4(r.ball.o.matrixWorld); return out.setFromMatrixPosition(r.tip.matrixWorld); }
/** Xoay xương o thêm q, tính theo hướng của thế giới. */
function turn(o, q) { o.parent.matrixWorld.decompose(W, Q1, N); o.matrixWorld.decompose(W, Q2, N); o.quaternion.copy(Q1.invert()).multiply(Q3.copy(q).multiply(Q2)); o.updateMatrixWorld(true); }

/** Trả các xương về đúng động tác gốc; phải gọi trước khi chạy khung sau, không thì góc cộng dồn mãi. */
export function release(b) { if (!b.held) return; for (const [o, q] of b.held) o.quaternion.copy(q); b.held = null; }
/** Kéo chỗ chạm tới điểm want. */
export function pull(b, kind, act, want) {
  const r = rig(b, kind, act); if (!r) return; b.held = r.all.map(o => [o, o.quaternion.clone()]); tipOf(b, kind, act, T);
  if (r.spine && r.lean) { S.setFromMatrixPosition(r.spine.matrixWorld); U.copy(T).sub(S).normalize(); W.copy(want).sub(S).normalize(); const g = U.angleTo(W); if (g > 1e-3) { Q2.setFromUnitVectors(U, W); turn(r.spine, Q3.copy(I).slerp(Q2, Math.min(1, r.lean / g) * (r.a ? .6 : 1)).clone()); } }
  if (!r.a) return; tipOf(b, kind, act, T); S.setFromMatrixPosition(r.a.matrixWorld); E.setFromMatrixPosition(r.b.matrixWorld); H.setFromMatrixPosition(r.c.matrixWorld); const to = H.clone().add(want).sub(T), l1 = S.distanceTo(E), l2 = E.distanceTo(H), D = clamp(S.distanceTo(to), Math.abs(l1 - l2) + .25 * Math.min(l1, l2), .985 * (l1 + l2)), u = E.clone().sub(S), v = H.clone().sub(E), n = u.clone().cross(v);
  if (n.lengthSq() > 1e-3) turn(r.b, new THREE.Quaternion().setFromAxisAngle(n.normalize(), Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - D * D) / (2 * l1 * l2), -1, 1)) - u.angleTo(v)));
  H.setFromMatrixPosition(r.c.matrixWorld); u.copy(H).sub(S).normalize(); v.copy(to).sub(S).normalize(); turn(r.a, new THREE.Quaternion().setFromUnitVectors(u, v));
}
