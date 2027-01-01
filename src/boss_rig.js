// Bộ xương của boss. Lớp nền (thở, siết tay, rướn người, rống) lấy từ đoạn động tác có sẵn trong mô hình; chân, đuôi, cổ, hàm tính theo trận đấu rồi đè lên.
// Tự tính vị trí mọi khớp, không nhờ three.js, nên trúng đòn và chỗ phóng tia vẫn đúng cả khi không vẽ.
import * as THREE from 'three';
import { worldLit, G } from './material.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), QQ = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp;
const X = V(1, 0, 0), Y = V(0, 1, 0), M = new THREE.Matrix4(), E = new THREE.Euler(), A1 = V(), A2 = V(), A3 = V(), A4 = V(), Q1 = QQ(), Q2 = QQ(), Q3 = QQ(), YW = QQ(), RT = V();
export const SCALE = 50, SOLE = 1.7;   // một đơn vị của mô hình bằng mấy mét; nâng lên bao nhiêu để lòng bàn chân chạm đất
const SNOUT = V(0, -.64, .77);         // mõm chĩa về đâu ở dáng mốc
/** Hệ trục có z theo d, y gần u nhất. */
const basis = (q, d, u) => { A1.copy(d).normalize(); A2.crossVectors(u, A1).normalize(); A3.crossVectors(A1, A2); return q.setFromRotationMatrix(M.makeBasis(A2, A3, A1)); };

/** gai = (ánh xanh đã leo tới đâu dọc hàng gai: 0 chót đuôi, 1 gáy; sáng cỡ nào; 0 thì không khoét lỗ cho thấy robot, dùng lúc cái đầu đang cắn). Da sần: thêm vân nhỏ cho lúc đứng sát chân nó. uFx = (chớp khi trúng đòn, độ nóng, nguội thành đá chết, -) */
function hide(m, fx, gai) {
  m = m.clone(); m.name = 'boss'; m.metalness = 0; m.metalnessMap = m.aoMap = null; m.roughness = 1; m.envMapIntensity = .9; m.side = THREE.FrontSide; m.emissive.setRGB(1, 1, 1);
  return worldLit(m, s => {
    s.uniforms.uFx = fx; s.uniforms.uGai = gai; s.uniforms.uEye = G.eye; s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp = position;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp, vLp; uniform vec4 uFx, uEye; uniform vec3 uGai;')
      // chân, bụng boss đứng chắn giữa máy quay và robot thì rỗ ra cho thấy robot, giống nhà và cây
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (uEye.w > 0. && uGai.z > 0.) { vec3 ea = uEye.xyz - cameraPosition, ep = vWp - cameraPosition; float eh = dot(ep, ea) / dot(ea, ea); if (eh > -.3 && eh < .9 && length(ep - ea * eh) + (h12(floor(gl_FragCoord.xy)) - .5) * 3. < uEye.w * (.65 + .45 * eh)) discard; }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bk = 1. - smoothstep(90., 300., length(vViewPosition)); vec2 bu = vec2(vLp.x + vLp.y * .7, vLp.z - vLp.y * .45); float ba = fbm2(bu * 2.3 + 5.), bb = n2(bu * vec2(17., 11.)), bc = n2(bu * 43.);
        diffuseColor.rgb *= .5 * mix(1., mix(.72, 1.3, ba) * mix(.86, 1.12, bb), .35 + .65 * bk); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * .55, uFx.z);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * .92 + (ba - .5) * .2, .45, .98);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float h = (ba * .7 + bb * .22 + bc * .07) * bk; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g * .7); }`)
      .replace('#include <emissivemap_fragment>', `vec3 em = texture2D(emissiveMap, vEmissiveMapUv).rgb; float el = max(em.r, max(em.g, em.b));
        totalEmissiveRadiance = mix(em, vec3(.05, .36, 1.) * el, smoothstep(6., 15., uFx.y)) * uFx.y * .32 * (1. - uFx.z) + vec3(5., 2.6, 1.3) * uFx.x * (.4 + .6 * ba);
        if (uGai.y > .01) { float gs = clamp((vLp.z + 17.) / 22.5, 0., 1.), gq = uGai.x * 1.12 - gs, gk = smoothstep(0., .07, gq) * (1. + 1.6 * exp(-gq * gq * 260.)); vec3 g3 = texture2D(emissiveMap, vEmissiveMapUv, 3.).rgb; float ge = max(g3.g, g3.b); totalEmissiveRadiance += (vec3(.10, .62, 1.) * el * 11. + vec3(.02, .22, 1.) * ge * 7.) * gk * uGai.y; }`);
  });
}

export class Rig {
  constructor(g, scene) {
    this.fx = { value: new THREE.Vector4(0, 3, 0, 0) }; this.gai = { value: new THREE.Vector3(0, 0, 1) }; this.outer = new THREE.Group(); this.outer.scale.setScalar(SCALE); this.outer.add(g.scene); this.outer.updateMatrixWorld(true); this.warm = 3;
    g.scene.traverse(o => { if (o.isSkinnedMesh) { o.material = hide(o.material, this.fx, this.gai); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    const top = g.scene.getObjectByName('spineJA_JNT_125'), p0 = V(), q0 = QQ(), s0 = V(); top.parent.matrixWorld.decompose(p0, q0, s0); const s = this.s = s0.x; this.q0 = q0; this.B = []; const id = new Map();
    top.traverse(o => { if (!o.isBone) return; const i = this.B.length; id.set(o, i); this.B.push({ o, n: o.name.split('_JNT')[0], up: id.get(o.parent) ?? -1, lp: o.position.clone().multiplyScalar(s), ref: o.quaternion.clone(), cur: o.quaternion.clone(), p: V(), q: QQ(), rp: V(), rq: QQ(), f: null, do: null }); });
    const B = this.B, at = this.at = Object.fromEntries(B.map((b, i) => [b.n, i])); B.forEach((b, i) => { if (!i) { b.rp.copy(b.lp).applyQuaternion(q0).add(p0); b.rp.y += SOLE; b.rq.copy(q0).multiply(b.ref); } else { const u = B[b.up]; b.rp.copy(b.lp).applyQuaternion(u.rq).add(u.rp); b.rq.copy(u.rq).multiply(b.ref); } });
    for (const t of g.animations[0].tracks) { const [n, k] = t.name.split('.'), b = B[at[n.split('_JNT')[0]]]; if (!b) continue; if (k === 'quaternion') b.f = t.createInterpolant(); else if (k === 'position') this.hip = t.createInterpolant(); } this.len = g.animations[0].duration; this.tp = top.position.clone();
    // ai do trận đấu điều khiển: chân, đuôi, lưng, cổ, đầu, hàm, vai
    const R = n => B[at[n]], k = (b, d, u) => basis(QQ(), d, u).invert().multiply(b.rq);
    this.legs = [['r', -1], ['l', 1]].map(([c, e]) => { const h = R(c + '_legJA'), n = R(c + '_legJB'), a = R(c + '_footJA'), ax = a.rp.clone().sub(h.rp).normalize(), pole = n.rp.clone().sub(h.rp); pole.addScaledVector(ax, -pole.dot(ax)).normalize(); const L = { e, a: n.rp.distanceTo(h.rp), b: a.rp.distanceTo(n.rp), off: h.rp.clone().sub(B[0].rp).applyQuaternion(B[0].rq.clone().invert()), pole: V(), knee: V(), ank: V(), h, n, f: a, kh: k(h, n.rp.clone().sub(h.rp), pole), kn: k(n, a.rp.clone().sub(n.rp), pole), ah: a.rp.y }; h.do = ['thigh', L]; n.do = ['shin', L]; a.do = ['foot', L]; return L; });
    const tail = this.tail = B.filter(b => b.n.startsWith('tailJ')); let run = 0; tail.forEach((b, i) => { const c = tail[i + 1]; if (!c) return; const d = c.rp.clone().sub(b.rp), l = d.length(); b.mid = run + l / 2; run += l; b.do = ['tail', k(b, d, Y)]; }); this.tailLen = run;
    for (const [n, w] of [['spineJC', .16], ['spineJD', .18], ['spineJE', .18], ['spineJF', .14]]) R(n).do = ['spine', w]; for (const n of ['neckJA', 'neckJB']) R(n).do = ['neck', .34];
    const hd = this.head = R('headJA'); hd.do = ['head', k(hd, SNOUT, Y)]; this.fl = SNOUT.clone().normalize().applyQuaternion(hd.rq.clone().invert()); this.ul = V(0, .77, .64).normalize().applyQuaternion(hd.rq.clone().invert());
    const jw = R('jawJA'); jw.do = ['jaw', X.clone().applyQuaternion(jw.rq.clone().invert())]; for (const [n, e] of [['l_armJA', 1], ['r_armJA', -1]]) R(n).do = ['arm', e]; for (const [n, e] of [['l_armJB', 1], ['r_armJB', -1]]) R(n).do = ['elbow', e];
    this.stand = B[0].rp.y; this.off = V(); scene.add(this.outer); this.outer.visible = false;
  }
  /** Boss mới: về dáng mốc. */
  reset() { for (const b of this.B) b.cur.copy(b.ref); this.off.set(0, 0, 0); }
  P(n) { return this.B[this.at[n]].p; }
  /** m.ct: giây nào của đoạn nền, m.cw: lấy bao nhiêu phần của nó, m.ck: đuổi theo nhanh chậm. tail(gốc): trả về hướng 12 khúc đuôi. */
  pose(m, dt, tail) {
    const B = this.B, t = ((m.ct % this.len) + this.len) % this.len, k = 1 - Math.exp(-m.ck * dt); for (const b of B) if (b.f) { const r = b.f.evaluate(t); Q1.set(r[0], r[1], r[2], r[3]); Q2.copy(b.ref).slerp(Q1, m.cw); b.cur.slerp(Q2, k); }
    { const r = this.hip.evaluate(t); A4.set(r[0], r[1], r[2]).sub(this.tp).multiplyScalar(this.s * m.cw).applyQuaternion(this.q0); this.off.lerp(A4, k); }
    YW.setFromAxisAngle(Y, m.yaw); RT.set(Math.cos(m.yaw), 0, -Math.sin(m.yaw)); const h = B[0], o = this.off; h.p.set(h.rp.x + o.x + m.sx, 0, h.rp.z + o.z + m.sz).applyQuaternion(YW); h.p.x += m.o.x; h.p.z += m.o.z; h.p.y = m.H + o.y + m.bob - m.depth;
    h.q.copy(YW).multiply(Q1.setFromEuler(E.set(-m.pit, m.sway, m.rol, 'YXZ'))).multiply(Q2.copy(this.q0).multiply(h.cur));
    let low = 0; for (const L of this.legs) { const f = m.feet[L.e < 0 ? 0 : 1]; L.ank.set(f.x, f.y + L.ah * Math.cos(f.tip * .7) - m.depth, f.z); if (f.u >= 0 || f.hold) continue; A1.copy(L.off).applyQuaternion(h.q).add(h.p); const r = L.a + L.b - 1.2, d = Math.min(r - 4, Math.hypot(A1.x - f.x, A1.z - f.z)); low = Math.max(low, A1.y - L.ank.y - Math.sqrt(r * r - d * d)); } h.p.y -= low;   // chân trụ duỗi hết cỡ thì hông phải hạ xuống, không được kéo chân khỏi mặt đất
    this.put(h, null); let dirs = null;
    for (let i = 1; i < B.length; i++) {
      const b = B[i], u = B[b.up]; b.p.copy(b.lp).applyQuaternion(u.q).add(u.p); b.q.copy(u.q).multiply(b.cur); if (!b.do) { b.o.quaternion.copy(b.cur); continue; } const [what, a] = b.do;
      if (what === 'spine') this.turn(b.q, m.hy * .34 * a + m.tw * a * 1.5, m.arch * a * 1.5);
      else if (what === 'neck') this.turn(b.q, m.hy * a, (m.hp_ + .25) * a * .55);
      else if (what === 'head') { const c = Math.cos(m.hp_), y = m.yaw + m.hy; A4.set(Math.sin(y) * c, Math.sin(m.hp_), Math.cos(y) * c); b.q.slerp(basis(Q1, A4, Y).multiply(a), m.look); }
      else if (what === 'jaw') b.q.multiply(Q1.setFromAxisAngle(a, m.jaw));
      else if (what === 'arm') this.turn(b.q, 0, m.arm * a + m.claw);
      else if (what === 'elbow') this.turn(b.q, 0, m.claw * 1.1);
      else if (what === 'thigh') this.bend(m, a, b); else if (what === 'shin') basis(b.q, A4.copy(a.ank).sub(a.knee), a.pole).multiply(a.kn);
      else if (what === 'foot') { const f = m.feet[a.e < 0 ? 0 : 1]; b.q.setFromEuler(E.set(f.tip, f.yaw, 0, 'YXZ')).multiply(b.rq); }
      else if (what === 'tail') { dirs ??= tail(b.p); const v = clamp(b.mid / this.tailLen * 12 - .5, 0, 11), j = Math.min(10, Math.floor(v)), w = v - j, c = dirs[j], d = dirs[j + 1]; A4.set(c[0] + (d[0] - c[0]) * w, c[1] + (d[1] - c[1]) * w, c[2] + (d[2] - c[2]) * w); basis(b.q, A4, Y).multiply(a); }
      this.put(b, u);
    }
  }
  put(b, u) { if (u) b.o.quaternion.copy(Q3.copy(u.q).invert().multiply(b.q)); else { Q3.copy(this.q0).invert().multiply(Q2.copy(YW).invert().multiply(b.q)); b.o.quaternion.copy(Q3); } }
  /** Xoay thêm quanh trục đứng (yaw) và ngửa lên (pitch) theo hướng thân. */
  turn(q, yaw, pitch) { if (pitch) q.premultiply(Q1.setFromAxisAngle(RT, -pitch)); if (yaw) q.premultiply(Q1.setFromAxisAngle(Y, yaw)); }
  /** Hông tới cổ chân: hai đốt, gối gập ra trước và hơi xoè. */
  bend(m, L, b) { const n = A4.copy(L.ank).sub(b.p), d = clamp(n.length(), 6, L.a + L.b - .05); n.normalize(); const c = clamp((L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d), -1, 1); L.pole.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)).addScaledVector(RT, L.e * .36); L.pole.y = .05; L.pole.addScaledVector(n, -L.pole.dot(n)).normalize(); L.knee.copy(b.p).addScaledVector(n, L.a * c).addScaledVector(L.pole, L.a * Math.sqrt(1 - c * c)); L.ank.copy(b.p).addScaledVector(n, d); basis(b.q, Q3 && A4.copy(L.knee).sub(b.p), L.pole).multiply(L.kh); }
  /** Đưa dáng vừa tính lên mô hình để vẽ. Gốc mô hình xoay theo thân, khớp hông mang nốt phần còn lại. */
  show(m) { const h = this.B[0], o = this.outer; o.visible = true; o.quaternion.setFromAxisAngle(Y, m.yaw); o.position.set(0, 0, 0); h.o.position.copy(this.tp); A4.copy(h.rp).setY(h.rp.y - SOLE).applyQuaternion(o.quaternion); o.position.copy(h.p).sub(A4); this.fx.value.set(m.flash, m.heat, m.cold, 0); this.gai.value.set(m.gf, m.gp, m.state === 'bite' ? 0 : 1); }
  hide() { this.outer.visible = this.warm > 0; if (this.warm > 0) { this.warm--; this.outer.position.set(0, -900, 0); } }
}
