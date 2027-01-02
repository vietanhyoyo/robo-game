// Bảng thông tin chiến đấu: chân dung và máu ở góc trái trên, cụm nút chiêu ở góc phải dưới, máu và thanh choáng của quái, số sát thương, dấu khoá, chớp báo đòn, bảng liên kích.
import * as THREE from 'three';
import { KINDS, CUE } from './mobs.js';
import { ICON, MOUSE } from './icons.js';
const $ = s => document.querySelector(s), Q = new THREE.Vector3(), clamp = THREE.MathUtils.clamp, div = (box, cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; $(box).append(d); return d; };

export class Hud {
  constructor(P, mobs, camera) {
    Object.assign(this, { P, mobs, camera }); this.foe = null; this.foeT = 0; this.t = 0; this.pend = new Set(); this.warns = [];
    this.cells = Object.fromEntries([['gat', 'F', 'doi'], ['ne', MOUSE(1), 'ne'], ['danh', MOUSE(0), 'danh'], ['r', 'R'], ['e', 'E'], ['q', 'Q']].map(([id, key, icon = 'danh']) => {
      const d = div('#skills', 'o ' + id, `<div class="tron">${ICON[icon]}<i></i></div><kbd>${key}</kbd>`); return [id, { d, disc: d.firstChild, was: icon, k: -1 }];
    }));
    this.nhip = div('#skills .danh', 'nhip'); this.pct = div('#skills .q', 'phan'); this.use();
    this.tags = Array.from({ length: 9 }, () => { const d = div('#dau', '', '<p><s></s><i></i></p><p><i></i></p>'); d.hidden = true; return { d, ghost: d.querySelector('s'), hp: d.querySelector('i'), dz: d.lastChild.firstChild }; });
    this.nums = Array.from({ length: 22 }, () => div('#so', '')); this.ni = 0;
  }
  /** Vẽ lại phần riêng của robot đang ra sân: chân dung, tên, vạch năng lượng, biểu tượng chiêu, bảng liên kích, dòng hướng dẫn. Gọi mỗi lần đổi robot. */
  use() {
    const K = this.P.kit, E = K.energy; $('#mat img').src = K.face; $('#ten').textContent = K.name; $('#nang').innerHTML = [E.ex, E.max - E.ex].map(n => `<span style="flex:${n}"><i></i></span>`).join('');
    for (const [id, icon, name] of [['gat', 'doi', 'Đổi robot, gạt đòn'], ['ne', 'ne', 'Né'], ['danh', K.icon ?? 'danh', 'Đánh'], ['r', K.slam.icon, K.slam.name], ['e', K.special.icon, K.special.name], ['q', K.ult.icon, K.ult.name]]) { this.cell(id, { icon }); this.cells[id].disc.title = name; }
    this.nhip.innerHTML = '<i></i>'.repeat(K.chain.hits.length); this.pips = this.nhip.children; this.sky = null; this.lien();
    const T = this.P.team, d = $('#doi'); d.hidden = T.length < 2; d.replaceChildren(); this.seats = Array.from({ length: T.length - 1 }, (_, i) => { const m = T[(this.P.turn + 1 + i) % T.length], e = div('#doi', 'ghe', `<div><img src="${m.kit.face}" alt=""></div><span><b>${m.kit.name}</b><p><i></i></p><p><i></i></p></span><kbd>F</kbd>`), [hp, en] = e.querySelectorAll('p i'); return { m, e, hp, en }; });   // các robot ngồi ngoài, theo thứ tự vào sân
    $('#ho').animate?.([{ transform: 'translateX(-30px)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'ease-out' }); this.t = 0;
    this.help();
  }
  /** Hai ô của bảng liên kích, vẽ lại khi vừa rời đất hoặc chạm đất vì có robot đổi chiêu theo chỗ đứng. */
  lien() { const P = this.P; if (this.sky === !P.ground) return; this.sky = !P.ground; $('#lien section').innerHTML = P.kit.link.picks.map((_, i) => { const p = P.choice(i); return `<div><span>${ICON[p.icon]}<b>${p.name}</b>${MOUSE(i)}</span></div>`; }).join(''); }
  /** Dòng hướng dẫn chiêu của một robot. Phòng chờ gọi với con vừa chọn. */
  help(K = this.P.kit) {
    $('#chieu').innerHTML = [...(K.tip ? [[K.name, K.tip]] : []), ['E', `${K.special.name}; đủ năng lượng thì bấm là ${K.ex.name}, giữ là ${K.hold.name}`], ['R', K.slam.air ? `${K.slam.name}; trên không là ${K.slam.air.name}` : K.slam.name], ['Q', `${K.ult.name}, khi đầy độ vang`]].map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('');
  }
  /** Quái vừa trúng đòn: hiện máu của nó, dồn số sát thương lại rồi bật lên một lần. */
  see(m, dmg = 0, big = false) { if (m.kind === 'cap' || m.K.boss || m === this.P.lockM || !this.foe || this.foeT <= 0) { this.foe = m; this.foeT = 3; } m.seen = 3.5; if (dmg) { if (!m.num) m.numT = 0; m.num = (m.num || 0) + dmg; m.big ||= big; this.pend.add(m); } }
  number(m) {
    const at = this.spot(m, false, 5), n = Math.round(m.num), big = m.big; m.num = 0; m.big = false; if (!at || n < 1) return; const e = this.nums[this.ni = (this.ni + 1) % this.nums.length], x = at[0] + (Math.random() - .5) * 90, y = at[1] - Math.random() * 46, k = big ? 1.5 : 1;
    e.textContent = n; e.className = big ? 'to' : ''; e.animate([{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(${k * 1.9})` }, { opacity: 1, transform: `translate(${x}px, ${y}px) scale(${k})`, offset: .14 }, { opacity: 1, transform: `translate(${x}px, ${y - 12}px) scale(${k})`, offset: .6 }, { opacity: 0, transform: `translate(${x}px, ${y - 40}px) scale(${k * .85})` }], { duration: 760, easing: 'ease-out' });
  }
  /** Một nút chiêu. fill: phần còn phải chờ hoặc đã tích (0 tới 1); no: chưa dùng được; on: sáng lên; icon: đổi biểu tượng. */
  cell(id, { fill = 0, no = false, on = false, icon } = {}) { const c = this.cells[id], k = Math.round(clamp(fill, 0, 1) * 100); if (k !== c.k) { c.k = k; c.disc.style.setProperty('--k', k + '%'); } c.d.classList.toggle('no', no); c.d.classList.toggle('san', on); if (icon && icon !== c.was) { c.was = icon; c.disc.firstChild.outerHTML = ICON[icon]; } }
  pop(box, cls, text, ms) { const s = document.createElement('span'); s.className = cls; s.textContent = text; $(box).append(s); setTimeout(() => s.remove(), ms); return s; }
  /** Chữ báo giữa màn hình: xanh = né, vàng = gạt đòn và liên kích. */
  note(text, cls) { $('#note').replaceChildren(); this.pop('#note', cls, text, 900); }
  /** Chỗ của con quái trên màn hình (up: cao hơn thân mấy mét). edge: ở ngoài tầm mắt thì kẹp vào mép, không thì trả null. */
  spot(m, edge, up = 2.5, p = m.p) { Q.set(p.x, p.y + up * m.s, p.z).project(this.camera); const back = Q.z > 1; let x = back ? -Q.x : Q.x, y = back ? -Q.y : Q.y; const k = Math.max(Math.abs(x), Math.abs(y)) / .86, out = back || k > 1.16; if (out && !edge) return null; if (edge && (back || k > 1)) { x /= k || 1; y /= k || 1; } return [(x * .5 + .5) * innerWidth, (.5 - y * .5) * innerHeight]; }
  /** Chớp báo quái sắp đánh trúng, kèm tên phím nên bấm. red: không gạt được, phải né. Chớp bám theo con quái tới lúc đòn chạm hoặc người chơi đã đáp. */
  cue(m, red) { const el = document.createElement('div'); el.className = red ? 'do' : 'vang'; el.innerHTML = `<span></span><kbd>${red ? 'Shift' : 'F'}</kbd>`; $('#bao').append(el); this.warns.push({ m, el, t: CUE }); }
  warn(dt) { const P = this.P; for (let i = this.warns.length - 1; i >= 0; i--) { const w = this.warns[i]; w.t -= dt * P.slow; if (w.t <= 0 || w.m.hp <= 0 || w.m.state === 'daze' || P.vital > 0 || P.guardT > 0 || P.riposteT > 0) { w.el.remove(); this.warns.splice(i, 1); continue; } const p = this.spot(w.m, true, 2.5, this.mobs.from(w.m)); w.el.style.transform = `translate(${p[0] | 0}px, ${p[1] | 0}px)`; } }
  /** Mỗi khung, giờ thật. */
  tick(dt) {
    const P = this.P, K = P.kit, q = P.qte, lock = P.lockM, el = $('#khoa'), at = lock && lock.hp > 0 ? this.spot(lock, false) : null; el.hidden = !at; if (at) el.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    this.warn(dt); $('#lien').hidden = !q; if (q) this.lien(); if (q) $('#lien i').style.transform = `scaleX(${clamp(q.t / K.link.time, 0, 1)})`; const B = this.mobs.boss.star; if (lock) { this.foe = lock; this.foeT = .5; } else if (B?.met) { this.foe = B; this.foeT = .5; } /* đang đánh với boss hoặc đứng cạnh nó thì thanh lớn là của nó */ this.foeT -= dt;
    for (const m of this.pend) if ((m.numT += dt) > .07) { this.pend.delete(m); this.number(m); }
    // thanh máu nhỏ trên đầu quái: con vừa trúng đòn, trừ con đang nằm ở thanh lớn
    let n = 0; const main = this.foeT > 0 ? this.foe : null; for (const m of this.mobs.list) { if (!(m.seen > 0)) continue; m.seen -= dt; if (m === main || m.hp <= 0 || n >= this.tags.length) continue; const s = this.spot(m, false, 7); if (!s) continue; const g = this.tags[n++]; g.d.hidden = false; g.d.style.transform = `translate(${s[0] | 0}px, ${s[1] | 0}px)`; const w = Math.max(0, m.hp / m.hp0) * 100 + '%'; g.hp.style.width = g.ghost.style.width = w; g.dz.style.width = m.dz / m.K.daze * 100 + '%'; g.d.classList.toggle('khung', m.brk > 0); } for (; n < this.tags.length; n++) this.tags[n].d.hidden = true;
    if ((this.t -= dt) > 0) return; this.t = .05;
    const ex = P.energy >= K.energy.ex, [a, b] = $('#nang').children, hp = Math.max(0, P.hp), ult = P.vang >= K.vang.max; a.firstChild.style.width = clamp(P.energy / K.energy.ex, 0, 1) * 100 + '%'; b.firstChild.style.width = clamp((P.energy - K.energy.ex) / (K.energy.max - K.energy.ex), 0, 1) * 100 + '%'; $('#nang').classList.toggle('du', ex);
    for (const e of $('#mau').children) e.style.width = hp + '%'; $('#ho').classList.toggle('yeu', hp < 30); $('#ho').classList.toggle('cuong', P.rage > 0); for (const { m, e, hp: h, en } of this.seats) { const C = e.classList, ke = m === P.mate; h.style.width = m.hp + '%'; en.style.width = m.energy / m.kit.energy.max * 100 + '%'; C.toggle('ke', ke); C.toggle('no', m.hp < 25); C.toggle('goi', ke && P.down > 0 && m.hp >= 25); } $('#mau-so').textContent = Math.ceil(hp);
    const f = $('#quai'), m = this.foe; f.classList.toggle('hien', this.foeT > 0); if (m && this.foeT > 0) { const w = Math.max(0, m.hp / m.hp0) * 100 + '%', [name, hpb, dz] = f.children, k = Math.round(m.dz / m.K.daze * 100); name.textContent = KINDS[m.kind].name; f.classList.toggle('trum', !!(m.K.boss || m.K.chief)); for (const e of hpb.children) e.style.width = w; dz.firstChild.firstChild.style.width = k + '%'; dz.lastChild.textContent = m.brk > 0 ? 'Choáng' : k; f.classList.toggle('khung', m.brk > 0); }
    const hot = P.counterT > 0 || P.riposteT > 0; const laze = P.state === 'laser'; this.cell('danh', { on: hot || laze, icon: laze ? K.laze.icon : hot ? 'phan' : P.grip() ? 'dam' : K.icon ?? 'danh' }); for (let i = 0; i < this.pips.length; i++) this.pips[i].className = i < P.ci ? 'x' : '';
    this.cell('ne', { fill: P.dcd > K.dodge.gap ? P.dcd / K.dodge.rest : 0, no: P.dcd > K.dodge.gap });
    const w = this.warns.at(-1)?.el.className; this.cell('gat', { fill: w ? 0 : P.relayT, no: !w && !P.ready, icon: w === 'vang' ? 'gat' : 'doi' }); this.cells.gat.d.classList.toggle('vang', w === 'vang'); this.cells.ne.d.classList.toggle('do', w === 'do');   // đang có chớp thì nút nên bấm sáng lên
    const S = P.arte; this.cell('r', { fill: P.cd.r / K.slam.cd, no: P.cd.r > 0, icon: S.icon }); if (this.cells.r.disc.title !== S.name) this.cells.r.disc.title = S.name;
    this.cell('e', { fill: ex ? 0 : P.cd.e / K.special.cd, no: !ex && P.cd.e > 0, on: ex, icon: ex ? K.ex.icon : K.special.icon }); this.cell('q', { fill: P.vang / K.vang.max, no: !ult, on: ult }); this.pct.textContent = ult ? 'MAX' : Math.floor(P.vang / K.vang.max * 100) + '%';
  }
}
