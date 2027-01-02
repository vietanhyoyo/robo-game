// Đo nhịp đánh của titan (?test&map=thanh): số đòn mỗi phút khi chỉ có một con, hoặc mấy con cùng loài.
import { T, san } from '/test/thanh.js';
const g = window.__g, M = g.mobs, P = g.P;
/** n con loài kind đánh robot bất tử trong sec giây. chay: robot chạy vòng. */
export const nhip = (kind, n = 1, sec = 60, chay = false) => {
  san(); T.off(); P.team.forEach(m => m.hp = 100); M.wave = 1; const w = M.windup, h = P.hurt, r = { don: 0, trung: 0 }; let on = false, v = 0;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28, m = M.spawn(kind, P.pos.x + Math.sin(a) * 60, P.pos.z + Math.cos(a) * 60); m.hp = m.hp0 = 1e9; m.cd = .3; m.cd2 = 1; M.set(m, 'hunt'); if (m.K.chief) { M.chief = m; m.met = true; m.mouth = m.head; } }
  M.windup = function (m, act, ...a) { if (act !== 'hop' && on) { r.don++; r[act] = (r[act] ?? 0) + 1; } return w.call(this, m, act, ...a); };
  let hp = P.hp; on = true; if (chay) T.down('KeyW');
  for (let i = 0; i < sec * 60; i++) { if (chay) P.cy = 0, P.yaw += .0066; T.sim(1 / 60); if (P.hp < hp - .5) r.trung++; P.hp = hp = 100; P.down = 0; for (const m of M.list) v = Math.max(v, m.v); }
  T.up('KeyW'); delete M.windup; M.list.forEach(m => m.hp = 1); T.clear(); M.chief = null; r.phut = +(r.don * 60 / sec).toFixed(1); r.vmax = Math.round(v); return r;
};
/** Đáp từng chớp một trong sec giây, kể cả các nhát nối: cach 'ne' thì né hết, 'gat' thì vàng gạt, đỏ né. tre: chớp rồi bao lâu mới bấm. Xem có đòn nào đáp đúng mà vẫn mất máu. */
export const phong = (kind, cach = 'gat', { n = 1, sec = 60, tre = .4 } = {}) => {
  san(); T.off(); M.wave = 1; const oc = M.onCue, r = { chop: 0, mat: 0, do: {} }, q = []; let t = 0;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28, m = M.spawn(kind, P.pos.x + Math.sin(a) * 50, P.pos.z + Math.cos(a) * 50); m.hp = m.hp0 = 1e9; m.cd = .3; m.cd2 = 1; M.set(m, 'hunt'); if (m.K.chief) { M.chief = m; m.met = true; m.mouth = m.head; } }
  M.onCue = (e, red) => { oc?.(e, red); r.chop++; q.push([t + tre, red || cach === 'ne' ? 'ne' : 'KeyF']); }; let hp = P.hp;
  for (let i = 0; i < sec * 60; i++) { if (q.length && t >= q[0][0]) { const k = q.shift()[1]; if (k === 'ne') T.clk(2); else T.tap(k); } T.sim(1 / 60); t += 1 / 60; if (P.hp < hp - .5) { r.mat++; const m = M.list.find(m => m.done && m.act), k = m?.act ?? '?'; r.do[k] = (r.do[k] ?? 0) + 1; } P.hp = hp = 100; P.down = 0; P.team.forEach(m => m.hp = 100); for (const m of M.list) { m.hp = m.hp0; m.dz = 0; } }
  M.onCue = oc; M.list.forEach(m => m.hp = 1); T.clear(); M.chief = null; return r;
};
