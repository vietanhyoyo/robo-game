// Soát một robot trước khi mở game: node game/test/kiem_kit.mjs lan      (không ghi tên thì soát hết)
// Xem tệp mô hình có đủ động tác, đủ xương, dưới 60.000 tam giác không; mốc khung của từng đòn có xếp đúng thứ tự và nằm trong động tác không.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { KITS, MOVES } from '../src/kits/index.js';
const GAME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), LR = a => a.flatMap(n => [n + 'L', n + 'R']);
// Động tác player.js và fight.js gọi thẳng tên, robot nào cũng phải có
const NEED = ['Idle', 'Walk', 'Run', 'Jump', 'Fall', 'Land', 'Hover', 'Boost', 'Fly', 'Dive', 'Slam', ...LR(['Dodge', 'Skate', 'Skid', 'AirDodge', 'AirSide', 'AirBrake']), 'DodgeF', 'DodgeB', 'AirDodgeF', 'AirDodgeB'];
const BONES = ['hips', 'spine', 'chest', 'head', 'backpack', 'weapon_R', 'saber_R', ...LR(['hand_', 'foot_', 'shin_'])], ICONS = new Set([...fs.readFileSync(path.join(GAME, 'src/icons.js'), 'utf8').matchAll(/^\s*(\w+):/gm)].map(m => m[1]));
const read = f => { let b = fs.readFileSync(path.join(GAME, f)); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
let bad = 0; const names = process.argv.slice(2); for (const id of names.length ? names : Object.keys(KITS)) {
  const K = KITS[id], no = [], say = t => no.push(t); if (!K) { console.log(`${id}: chưa khai trong kits/index.js`); bad++; continue; }
  for (const k of ['model', 'face', ...(K.blade ? ['blade'] : [])]) if (!K[k] || !fs.existsSync(path.join(GAME, K[k]))) say(`thiếu tệp ${k}: ${K[k]}`);
  let tri = 0, long = {}; if (!no.length) {
    const j = read(K.model), nodes = new Set(j.nodes.map(n => n.name)); for (const a of j.animations ?? []) long[a.name.replace(/^AN_/, '')] = Math.max(...a.samplers.map(s => j.accessors[s.input].max[0])) * 30;
    for (const m of j.meshes) for (const p of m.primitives) tri += (p.indices === undefined ? j.accessors[p.attributes.POSITION].count : j.accessors[p.indices].count) / 3; if (tri > 6e4) say(`${tri} tam giác, quá 60.000`);
    const moves = [K.special, K.ex, K.hold, K.ult, ...K.link.picks].map(c => c.move); for (const m of moves) if (!MOVES[m]) say(`không có cách ra chiêu tên ${m}`); const lack = [...new Set([...NEED, ...moves.flatMap(m => MOVES[m] ?? []), ...(K.hold.end ? [K.hold.end.clip] : [])])].filter(n => !(n in long)); if (lack.length) say('thiếu động tác: ' + lack.join(', ')); const lb = BONES.filter(n => !nodes.has(n)); if (lb.length) say('thiếu xương: ' + lb.join(', '));
    for (const [k, v] of Object.entries(K.vents ?? {})) for (const s of 'LR') if (!nodes.has(`${v[0]}_${s}`)) say(`miệng phụt ${k}: không có xương ${v[0]}_${s}`); for (const k of ['ngoai', 'trong', 'de']) if (!K.vents?.[k]) say('thiếu miệng phụt ' + k);
    const hits = { ...Object.fromEntries(K.chain.hits.map((h, i) => ['nhịp ' + (i + 1), h])), 'đòn lướt': K.dash, 'phản kích': K.counter, 'đánh trả': K.riposte, 'vào sân': K.enter };
    for (const [n, h] of Object.entries(hits)) { const L = long[h.clip], t = h.type === 'cut' ? [h.from, h.on, h.hit, h.off, h.next] : [h.from, h.hit, h.next]; if (L === undefined) say(`${n}: không có động tác ${h.clip}`); else { if (t.some((v, i) => v === undefined || i && v < t[i - 1])) say(`${n}: mốc khung sai thứ tự ${t}`); if (h.next > L + 1) say(`${n}: next ${h.next} dài hơn động tác ${h.clip} (${L.toFixed(0)} khung)`); } if (h.type === 'fist' && !nodes.has(h.bone)) say(`${n}: không có xương ${h.bone}`); }
    for (const [c, [a, b]] of Object.entries(K.carry ?? {})) if (!(c in long)) say(`carry: không có động tác ${c}`); else if (a >= b) say(`carry ${c}: khung rút phải trước khung cất`); for (const k of ['mid', 'chest', 'eye', 'tall', 'far', 'stride', 'jog', 'back']) if (K.body?.[k] === undefined) say('body thiếu ' + k); for (const k of ['arc', 'trail', 'wave', 'thud', 'about']) if (!K[k]) say('thiếu mục ' + k);
    if (!(K.parry.clip in long)) say('không có động tác gạt ' + K.parry.clip);
  }
  for (const c of [K.special, K.ex, K.hold, K.slam, K.ult, ...K.link.picks]) if (!ICONS.has(c.icon)) say(`${c.name}: icons.js chưa có hình ${c.icon}`); if (K.link.picks.length !== 2) say('liên kích phải có đúng hai lựa chọn');
  console.log(no.length ? `${id}: HỎNG\n  - ${no.join('\n  - ')}` : `${id}: ĐẠT (${tri} tam giác, ${Object.keys(long).length} động tác)`); bad += no.length;
} process.exitCode = bad ? 1 : 0;
