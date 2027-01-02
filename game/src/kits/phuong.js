// Bộ chiêu của Lôi Phượng: súng trường bắn tia laze, khiên dài nhọn đầu dùng như lưỡi đao khi quái lại gần, đôi cánh sáu phễu gom sét cho các chiêu điện.
// Ý nghĩa từng con số: xem đầu kits/lan.js; súng đạn và tia laze xem kits/unicorn.js; `near` (bản đánh gần của đòn bắn) xem kits/ho.js; phần điện xem đầu dien.js. Riêng ở đây:
//   tip: đánh bằng đầu mũi khiên (nòng `khien`), gap: đứng cách da con quái mấy mét để mũi khiên vừa cắm tới; volt: điện trên khiên nhảy sang những con bên cạnh
// Mô hình: "RX-93-2 Hi-Nu" của JUSTGAME, CC BY 4.0, đã chỉnh sửa. Nhân vật thuộc về hãng làm ra nó.

const shot = o => ({ type: 'shot', gun: 'mag', side: 'R', from: 1, reach: 155, push: 14, energy: 1.4, vang: 18, ...o });
const LAN = { links: 2, hop: 24, dmg: 22, daze: 5, fall: .8 };   // điện từ đòn khiên lan sang con bên cạnh
const shield = o => ({ type: 'fist', bone: 'shield_L', tip: 'khien', gap: 9, from: 1, reach: 24, r: 10, step: 45, push: 46, energy: 1.7, vang: 21, sound: 'dao', volt: LAN, ...o });
const SANG = [6, 17, 36], TIA = [.14, .5, 1], LOI = [44, 66, 92];   // màu vệt đạn, màu tia và lõi tia: xanh điện

const QUET = { clip: 'Shield', rate: 1.35, hit: 8, next: 16, air: { clip: 'AirShield' } }, TRA = { clip: 'Shield2', rate: 1.35, hit: 8, next: 16, air: { clip: 'AirShield2' } };
const DAM = { clip: 'Shield3', rate: 1.35, hit: 9, next: 20, push: 100, heavy: true, air: { clip: 'AirShield3' } }, HUC = { clip: 'Bash', rate: 1.4, hit: 8, next: 19, r: 11, push: 90, air: { clip: 'AirBash' } };

export const PHUONG = {
  name: 'Lôi Phượng', about: 'laze, khiên, phóng điện',
  icon: 'laze', tip: 'giữ chuột trái là tia laze liên tục, quái lại gần thì tự đổi sang đánh bằng khiên; muốn bắn tiếp thì vừa lùi vừa bấm',
  model: 'data/phuong.bin', face: 'data/phuong_mat.webp',
  vents: { ngoai: ['shin', .435, .504, -.019], trong: ['shin', .243, .504, -.019], de: ['foot', .391, .025, -.019] },
  body: { mid: 11, chest: 13.6, eye: 14.8, tall: 18.2, far: 1.12, jog: 1.06, back: [.23, -.87, -.36] },
  // Số lấy từ MUZZLE trong blender/scripts/robots/phuong.py. mag: súng trường; khien: mũi khiên; pheu1 tới pheu3: ba phễu mỗi bên cánh, từ trên xuống
  guns: { mag: ['weapon_R', -.845, .449, .599], khien: ['shield_L', .869, .442, .011], pheu1: ['pheu1', .828, 1.49, -1.191], pheu2: ['pheu2', .566, .984, -.909], pheu3: ['pheu3', .298, .608, -.423] },
  ammo: {
    mag: { v: 1500, len: 92, w: .6, col: SANG, far: 400, thru: 12, hole: 4, flash: 5.5, rays: 4, light: 1600, tint: [.4, .7, 1], stay: .13, sound: 'phat', hitSound: 'trung' },
    nang: { v: 1600, len: 130, w: 1, col: SANG, far: 440, thru: 16, pierce: true, r: 4, hole: 6, flash: 8, rays: 7, light: 2400, tint: [.4, .7, 1], stay: .2, sound: 'phat', hitSound: 'trung' },
    pheu: { v: 1300, len: 70, w: .48, col: [5, 15, 34], far: 320, thru: 10, hole: 3, flash: 4, rays: 2, light: 700, tint: [.4, .7, 1], stay: .12, sound: 'sung' },
    khien: { col: [10, 20, 40], thru: 16, flash: 5, rays: 5, light: 1600, tint: [.45, .7, 1] },
  },
  arc: { sure: 20 },
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bấm chuột trái từng cái. Xa: tia đơn, ba tia quét ngang, phễu chĩa qua vai cùng bắn, rồi tia nặng xuyên thẳng. Gần: quét khiên, trái tay, húc mặt khiên, đâm mũi khiên
  chain: {
    rest: .65,
    hits: [
      shot({ clip: 'Shot', rate: 1.2, hit: 6, next: 15, dmg: 62, daze: 9, back: 6, air: { clip: 'AirShot', back: 12 }, near: shield({ ...QUET, dmg: 78, daze: 14 }) }),
      shot({ clip: 'Shot2', rate: 1.15, hit: 6, n: 3, every: 2, next: 19, fan: .4, dmg: 25, daze: 4, push: 8, energy: .5, vang: 6, air: { clip: 'AirShot2', back: 5 }, near: shield({ ...TRA, dmg: 84, daze: 15 }) }),
      shot({ clip: 'Shot3', rate: 1.15, gun: 'pheu1', ammo: 'pheu', sides: 'LRLR', hit: 8, n: 4, every: 2, next: 24, fan: .5, dmg: 27, daze: 4.5, push: 12, energy: .4, vang: 6, back: 4, sound: 'khoa', air: { clip: 'AirShot3', back: 7 }, near: shield({ ...HUC, dmg: 98, daze: 20 }) }),
      shot({ clip: 'Shot4', rate: 1.15, ammo: 'nang', gather: 5, hit: 15, next: 31, dmg: 168, daze: 30, push: 70, heavy: true, big: 1.8, hole: 7.5, back: 38, stop: .05, shake: .35, energy: 3, vang: 38, sound: 'nap', air: { clip: 'AirShot4', back: 46 }, near: shield({ ...DAM, dmg: 142, daze: 28, stop: .08, energy: 3, vang: 40, volt: { ...LAN, links: 3, dmg: 40, daze: 8 } }) }),
    ],
  },
  // Giữ chuột trái: tia laze liên tục tới khi thả. Quái xáp tới trong tầm khiên thì tự đổi sang đánh bằng khiên
  laze: { name: 'Tia laze', icon: 'laze', gun: 'mag', reach: 165, far: 270, least: .25, fade: .12, rate: 1, every: .1, bore: .08, wreck: .04, dmg: 12, grow: .5, full: 2, daze: 1.7, push: 5, r: 3, thru: 12, hole: 4.4, swing: .5, skim: 420, steep: -.34, speed: 24, soar: 34, back: 12, w: [2.4, 3.6], col: TIA, core: LOI, energy: .25, vang: 3.8, link: .9 },
  // Chuột trái ngay sau khi né hoặc đang lướt nhanh: vừa trượt vừa bắn; quái ở gần thì lao cả người đâm mũi khiên
  dash: shot({ clip: 'ShotDash', rate: 1.3, hit: 8, n: 3, every: 2, next: 22, dmg: 42, daze: 8, push: 24, vang: 15, energy: .8, back: 5, air: { clip: 'AirShotDash', back: 9 }, near: shield({ ...DAM, rate: 1.5, reach: 34, step: 90, dmg: 125, daze: 26, vang: 40 }) }),
  // Sau khi né hoàn hảo: tia nặng bắn thật nhanh, hoặc đâm khiên nếu nó còn ở sát. Sau khi gạt đòn: húc cả tấm khiên vào mặt nó
  counter: shot({ clip: 'Shot4', rate: 1.65, ammo: 'nang', from: 8, gather: 8, hit: 15, next: 29, dmg: 280, daze: 55, push: 90, heavy: true, big: 2.2, hole: 8.5, back: 38, stop: .09, shake: .4, safe: .7, energy: 8, vang: 90, air: { clip: 'AirShot4', back: 46 }, near: shield({ ...DAM, rate: 1.7, from: 3, reach: 46, dmg: 240, daze: 48, stop: .09, safe: .7, energy: 8, vang: 90, volt: { ...LAN, links: 3, dmg: 60, daze: 12 } }) }),
  riposte: shield({ ...HUC, rate: 1.5, from: 2, r: 12, reach: 60, dmg: 250, daze: 60, push: 130, heavy: true, safe: .6, energy: 8, vang: 90, stop: .09, volt: { ...LAN, links: 3, dmg: 60, daze: 12 } }),
  // Vào sân khi đổi robot mà có quái trong tầm
  enter: shot({ clip: 'ShotDash', rate: 1.3, hit: 8, n: 3, every: 2, next: 22, dmg: 55, daze: 12, push: 30, big: 1.2, safe: .8, vang: 15, back: 5, air: { clip: 'AirShotDash', back: 9 }, near: shield({ ...DAM, rate: 1.5, reach: 36, step: 90, dmg: 160, daze: 34, safe: .8, vang: 40 }) }),

  parry: { name: 'Gạt khiên', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'shield_L' },
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // E: dang cánh gom sét vào khiên rồi vung mũi khiên phóng ra, sét nhảy sang những con đứng gần. Đủ năng lượng thì bấm là ba lần liền, giữ là luồng sét liên tục. nap: có đoạn gom sét trước khung `hit`
  special: { name: 'Phóng điện', icon: 'tiaset', move: 'jolt', gun: 'khien', side: 'L', low: true, nap: true, reach: 130, cd: 2.5, rate: 1.45, gather: 3, hit: 11, at: [11], next: 24, links: 4, hop: 34, fall: .8, w: .75, hole: 6, dmg: 105, daze: 22, push: 26, back: 10, stop: .04, energy: 2, vang: 25 },
  ex: { name: 'Chuỗi sét', icon: 'chuoiset', move: 'jolt', clip: 'Zap3', gun: 'khien', side: 'L', low: true, nap: true, reach: 140, rate: 1.35, gather: 3, hit: 11, at: [11, 17, 23], next: 36, links: 6, hop: 42, fall: .88, w: .95, big: 1.4, hole: 7.5, dmg: 135, daze: 27, push: 34, back: 10, heavy: true, stop: .05, safe: .9, energy: 0, vang: 16 },
  // free: không có quái thì sét vươn ra trước bao xa
  hold: { name: 'Luồng sét', icon: 'luongset', move: 'current', gun: 'khien', side: 'L', ammo: 'khien', reach: 120, free: 55, wait: .2, spin: .2, every: .1, time: 2.5, least: .5, rate: 1, speed: 20, soar: 30, links: 4, hop: 34, fall: .85, w: .6, hole: 4, dmg: 37, daze: 5, push: 5, back: 10, heavy: true, energy: 0, vang: 3 },
  // R dưới đất: quỳ sau khiên, sáu phễu dồn điện vào nòng, bắn một tia lớn dọc phố; trúng con nào thì sét nhảy tiếp sang con đứng gần
  // R trên không (air): đâm khiên lên trời đón sét (khung call), rồi sét giáng xuống từng con (at), cú cuối (last) là cú lớn. flat: người giữ thẳng, không cúi theo mục tiêu
  slam: {
    name: 'Lôi quang pháo', icon: 'loiphao', move: 'snipe', gun: 'mag', ammo: 'nang', reach: 220, cd: 9, rate: 1.4, gather: 8, hit: 27, next: 46, dmg: 470, daze: 55, push: 110, heavy: true, r: 7.5, hole: 9, far: 330, skim: 160, dip: 14, back: 40, safe: 1.1, stop: .09, shake: .5, w: 9, stay: .55, col: TIA, core: LOI, vang: 60, volt: { links: 4, hop: 42, fall: .85, dmg: 110, daze: 20 },
    air: { name: 'Thiên lôi', icon: 'giangset', move: 'thunder', clip: 'AirThunder', gun: 'khien', side: 'L', flat: true, reach: 170, rate: 1.25, call: 14, at: [18, 20, 22, 24, 26], next: 35, safe: 1.2, r: 15, hole: 6, dmg: 120, daze: 14, push: 24, energy: 0, vang: 12, last: { dmg: 240, daze: 32, r: 22, hole: 9, push: 80, heavy: true, big: 1.8, stop: .08, vang: 30 } },
  },
  // Q: dang cánh gầm sét, phễu và súng cùng xả laze, rồi tia lớn kéo theo sét giáng khắp phố
  ult: {
    name: 'Lôi phượng giáng thế', icon: 'loiphuong', move: 'salvo', gun: 'mag', ammo: 'nang', reach: 170, safe: 3, rate: 1.25, open: 12, close: 48, hit: 63, next: 82, dmg: 720, daze: 80, push: 130, r: 15, hole: 11, far: 340, skim: 160, dip: 20, back: 52, stop: .09, w: 14, stay: .65, col: TIA, core: LOI, volt: { links: 5, hop: 48, fall: .9, dmg: 130, daze: 16, sky: 6 },
    hail: { ammo: 'pheu', guns: ['magR', 'pheu1L', 'pheu2R', 'pheu3L', 'pheu1R', 'pheu2L', 'pheu3R'], every: 1.3, dmg: 20, daze: 2, push: 5 }, pods: { gun: 'khien', at: [] }, baz: { gun: 'mag', ammo: 'nang', at: [] },
    rage: { name: 'Lôi thần', time: 10, speed: 1.15, dmg: 1.25, glow: [1, 2.6, 5.4], aura: ['forearm_L', 'forearm_R', 'chest', 'shin_L', 'shin_R', 'head', 'shield_L', 'backpack'] },
  },

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Lôi quang pháo', icon: 'loiphao', move: 'snipe', dmg: 600, air: { name: 'Thiên lôi', icon: 'giangset', move: 'thunder', dmg: 150 } }, { name: 'Luồng sét', icon: 'luongset', move: 'current', time: 1.5, dmg: 48 }] },
};
