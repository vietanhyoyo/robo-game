// Bộ chiêu của Khổng Tước: súng trường, khiên có ống tên lửa, bazooka sau lưng và sáu phễu bay xếp trên lưng như đuôi công. Bắn tầm trung, vừa bắn vừa nấp sau khiên.
// Ý nghĩa từng con số: xem đầu kits/lan.js, phần súng đạn xem kits/unicorn.js và kits/mieu.js. Riêng ở đây:
//   laze.guard: đang giữ bắn mà đòn tới từ trước mặt thì khiên đỡ, chỉ mất `cut` phần máu; bone: chỗ khiên toé lửa
//   slam.air: R trên không là một chiêu khác hẳn R dưới đất (thả phễu, xem pheu.js). Hai chiêu chung một giờ chờ
// Mô hình: "Rx-93 Nu Gundam" của JUSTGAME, CC BY 4.0, đã chỉnh sửa. Nhân vật thuộc về hãng làm ra nó.

/** Một phát súng. Mặc định là súng trường cầm tay phải. */
const shot = o => ({ type: 'shot', gun: 'mag', side: 'R', from: 1, reach: 145, push: 15, energy: 1.5, vang: 20, ...o });
const SANG = [5, 24, 27], TIA = [.12, .85, 1], LOI = [40, 76, 84];   // màu vệt đạn, màu tia và lõi tia: xanh cổ công
const QUAT = ['magR', 'pheu1L', 'pheu4L', 'pheu2L', 'magR', 'pheu5L', 'pheu3L', 'pheu6L'];   // thứ tự nòng xả, khớp với thứ tự phễu giật trong động tác Gatling

export const CONG = {
  name: 'Khổng Tước', about: 'súng và khiên, thả phễu bay',
  icon: 'sung', tip: 'giữ chuột trái là vừa đi vừa bắn sau khiên, đỡ bớt đòn từ trước mặt; R dưới đất và R trên không là hai chiêu khác nhau',
  model: 'data/cong.bin', face: 'data/cong_mat.webp',
  vents: { ngoai: ['shin', .406, .534, .012], trong: ['shin', .191, .534, .012], de: ['foot', .374, .026, -.017] },
  body: { mid: 11.2, chest: 13.4, eye: 14.8, tall: 18.5, far: 1.1, jog: 1.04, back: [.17, -.12, -.3] },
  // mag: súng trường; khien: ống tên lửa trên khiên; baz: bazooka; pheu1 tới pheu6: sáu phễu. Phễu và bazooka mỗi thứ một xương riêng nên luôn ghi bên L. Số lấy từ MUZZLE trong blender/scripts/robots/cong.py
  guns: { mag: ['weapon_R', -.644, .496, .573], khien: ['shield_L', .58, .679, .058], baz: ['baz', 0, .696, -.307], pheu1: ['pheu1', .626, 2.118, -.997], pheu2: ['pheu2', .562, 1.947, -1.063], pheu3: ['pheu3', .477, 1.748, -1.148], pheu4: ['pheu4', .341, 1.726, -1.153], pheu5: ['pheu5', .225, 1.561, -1.224], pheu6: ['pheu6', .108, 1.545, -1.228] },
  ammo: {
    mag: { v: 900, len: 46, w: .6, col: SANG, far: 380, thru: 8, hole: 4, flash: 6, rays: 5, light: 1600, tint: [.35, .95, 1], stay: .1, sound: 'sung', hitSound: 'trung' },
    lien: { v: 800, len: 30, w: .4, col: SANG, far: 330, thru: 4, hole: 3, flash: 4, rays: 2, light: 800, tint: [.35, .95, 1], stay: .06, sound: 'gat' },
    nang: { v: 950, len: 60, w: .85, col: SANG, far: 420, thru: 14, pierce: true, r: 4, hole: 5.5, flash: 7.5, rays: 7, light: 2100, tint: [.35, .95, 1], stay: .16, sound: 'sung', hitSound: 'trung' },
    pheu: { v: 760, len: 46, w: .62, col: [6, 28, 25], far: 300, thru: 10, hole: 3, flash: 4.4, rays: 3, light: 800, tint: [.4, 1, .9], stay: .13, sound: 'sung' },
    tl: { v: 210, col: [16, 7, 2], far: 400, thru: 0, boom: 9, rung: .16, chay: .1, flash: 4, rays: 3, light: 1500, tint: [1, .55, .25], puff: 3, stay: .05, sound: 'missile' },
    baz: { v: 200, col: [16, 7, 2], far: 420, thru: 0, boom: 18, rung: .5, flash: 9, rays: 9, light: 4600, tint: [1, .6, .25], puff: 9, stay: .05, sound: 'bazooka' },
  },
  arc: { sure: 18 },
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bấm chuột trái từng cái: một phát súng trường, loạt ba phát quét ngang, bốn tên lửa từ khiên, rồi phát tụ lực
  chain: {
    rest: .6,
    hits: [
      shot({ clip: 'Shot', rate: 1.2, hit: 6, next: 15, dmg: 60, daze: 9, back: 6, air: { clip: 'AirShot', back: 12 } }),
      shot({ clip: 'Shot2', rate: 1.15, hit: 6, n: 3, every: 2, next: 19, fan: .4, dmg: 25, daze: 4, push: 8, energy: .5, vang: 7, air: { clip: 'AirShot2', back: 5 } }),
      shot({ clip: 'Shot3', rate: 1.15, gun: 'khien', ammo: 'tl', side: 'L', hit: 8, n: 4, every: 2, next: 24, fan: .5, dmg: 27, daze: 4.5, push: 14, energy: .4, vang: 6, back: 5, sound: 'khoa', air: { clip: 'AirShot3', back: 8 } }),
      shot({ clip: 'Shot4', rate: 1.15, ammo: 'nang', gather: 5, hit: 15, next: 31, dmg: 168, daze: 30, push: 70, heavy: true, big: 2, hole: 7.5, back: 38, stop: .05, shake: .4, energy: 3, vang: 40, sound: 'nap', air: { clip: 'AirShot4', back: 46 } }),
    ],
  },
  // Giữ chuột trái: khiên che trước ngực, súng tì cạnh khiên, vừa đi vừa bắn tới khi thả
  laze: { name: 'Bắn sau khiên', icon: 'sungkhien', clip: 'Spray', gun: 'mag', ammo: 'lien', guns: ['magR'], guard: { cut: .45, bone: 'shield_L' }, reach: 145, least: .2, rate: 1.2, every: .111, spread: 3, speed: 30, rear: 22, soar: 34, back: 10, shake: .05, dmg: 16, daze: 1.8, push: 5, heavy: false, energy: .25, vang: 4, link: .9 },
  // Chuột trái ngay sau khi né hoặc đang lướt nhanh: vừa trượt vừa bắn ba phát
  dash: shot({ clip: 'ShotDash', rate: 1.3, hit: 8, n: 3, every: 2, next: 22, dmg: 41, daze: 8, push: 24, vang: 15, energy: .8, back: 5, air: { clip: 'AirShotDash', back: 9 } }),
  // Sau khi né hoàn hảo: phát tụ lực bắn thật nhanh. Sau khi gạt đòn: húc cả tấm khiên vào mặt nó
  counter: shot({ clip: 'Shot4', rate: 1.65, ammo: 'nang', from: 8, gather: 8, hit: 15, next: 29, dmg: 280, daze: 55, push: 90, heavy: true, big: 2.4, hole: 8.5, back: 38, stop: .09, shake: .45, safe: .7, energy: 8, vang: 90, air: { clip: 'AirShot4', back: 46 } }),
  riposte: { type: 'fist', clip: 'Bash', rate: 1.5, from: 2, hit: 8, next: 19, bone: 'shield_L', r: 10, reach: 52, step: 48, dmg: 240, daze: 60, push: 130, heavy: true, safe: .6, energy: 8, vang: 90, sound: 'swing', air: { clip: 'AirBash' } },
  // Vào sân khi đổi robot mà có quái trong tầm
  enter: shot({ clip: 'ShotDash', rate: 1.3, hit: 8, n: 3, every: 2, next: 22, dmg: 54, daze: 12, push: 30, big: 1.3, safe: .8, vang: 15, back: 5, air: { clip: 'AirShotDash', back: 9 } }),

  parry: { name: 'Gạt khiên', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'shield_L' },
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // E: một quả bazooka qua vai. Đủ năng lượng thì bấm là ba quả liền, giữ là xoè phễu sau lưng rồi cùng súng trường xả
  special: { name: 'Bazooka', icon: 'vaiphao', move: 'grenade', gun: 'baz', low: true, reach: 150, cd: 2.5, rate: 1.4, at: [12], next: 24, dmg: 125, daze: 19, push: 60, back: 20, energy: 2, vang: 25 },
  ex: { name: 'Ba quả bazooka', icon: 'vaiphao3', move: 'grenade', clip: 'Nade3', gun: 'baz', low: true, reach: 150, rate: 1.35, at: [12, 18, 24], next: 36, dmg: 165, daze: 26, push: 80, back: 16, heavy: true, safe: .9, energy: 0, vang: 20 },
  hold: { name: 'Xoè đuôi', icon: 'xoeduoi', move: 'gatling', gun: 'mag', ammo: 'pheu', guns: QUAT, reach: 150, wait: .2, spin: .2, every: .05, time: 2.5, least: .5, rate: 1, speed: 18, soar: 30, spread: 4, dmg: 21, daze: 2.9, push: 6, back: 16, heavy: true, energy: 0, vang: 3 },
  // R dưới đất: quỳ sau khiên, sáu phễu xếp thành vòng trước nòng, súng bắn xuyên qua vòng thành một tia lớn dọc phố
  // R trên không (air): hất sáu phễu ra, phễu tự bay quanh con quái mà bắn còn robot vẫn đi lại và đánh được. out: khung phễu rời người; time: bắn bấy nhiêu giây; every: giây giữa hai phát; order: thứ tự phễu bắn; ring: đậu cách thân quái mấy mét; grow: phễu rời lưng thì to lên mấy lần cho dễ thấy; last: lượt cuối sáu phễu cùng bắn; recall: chiêu nào cần phễu thì gọi về; start: độ vang được lúc thả
  slam: {
    name: 'Tụ quang pháo', icon: 'tuquang', move: 'snipe', gun: 'mag', ammo: 'nang', reach: 220, cd: 9, rate: 1.4, gather: 8, hit: 27, next: 46, dmg: 500, daze: 58, push: 120, heavy: true, r: 7.5, hole: 9, far: 330, skim: 160, dip: 14, back: 40, safe: 1.1, stop: .09, shake: .6, w: 10, stay: .55, col: TIA, core: LOI, vang: 60,
    air: { name: 'Bầy lông vũ', icon: 'longvu', move: 'swarm', clip: 'AirSwarm', guns: ['pheu1L', 'pheu2L', 'pheu3L', 'pheu4L', 'pheu5L', 'pheu6L'], order: [0, 3, 1, 4, 2, 5], gun: 'pheu1', ammo: 'pheu', col: SANG, reach: 170, rate: 1.3, out: 13, next: 25, safe: .8, time: 2.7, every: .125, ring: 15, grow: 1.4, dmg: 15, daze: 2.2, push: 4, back: 0, energy: 0, vang: 3, start: 40, recall: ['Gatling', 'Snipe', 'Salvo'], last: { wait: .4, dmg: 42, daze: 8, push: 30, heavy: true, big: 1.9, stop: .03, shake: .35, vang: 6 } },
  },
  // Q: mọi nòng cùng xả, tên lửa khiên, hai quả bazooka, rồi phễu xếp vòng cho phát kết xuyên phố
  ult: {
    name: 'Khổng tước khai bình', icon: 'khaibinh', move: 'salvo', gun: 'mag', ammo: 'nang', reach: 170, safe: 3, rate: 1.25, open: 12, close: 48, hit: 63, next: 82, dmg: 760, daze: 80, push: 140, r: 15, hole: 11, far: 340, skim: 160, dip: 20, back: 52, stop: .09, w: 15, stay: .65, col: TIA, core: LOI,
    hail: { ammo: 'pheu', guns: QUAT, every: 1.4, dmg: 16, daze: 1.6, push: 5 }, pods: { gun: 'khien', col: [1, .55, .2], at: [18, 25], size: 1.3, dmg: 46, daze: 7 }, baz: { gun: 'baz', ammo: 'baz', at: [[32, 'L'], [39, 'L']], dmg: 140, daze: 15, push: 70, back: 14 },
    rage: { name: 'Khai bình', time: 10, speed: 1.15, dmg: 1.25, glow: [.6, 3.8, 4.4], aura: ['forearm_L', 'forearm_R', 'chest', 'shin_L', 'shin_R', 'head', 'backpack'] },
  },

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Tụ quang pháo', icon: 'tuquang', move: 'snipe', dmg: 640, air: { name: 'Bầy lông vũ', icon: 'longvu', move: 'swarm', dmg: 20 } }, { name: 'Xoè đuôi', icon: 'xoeduoi', move: 'gatling', time: 1.5, dmg: 28 }] },
};
