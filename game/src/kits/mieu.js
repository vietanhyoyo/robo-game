// Bộ chiêu của Linh Miêu: tay súng cơ động. Cả bộ chiêu chỉ quanh một cây súng trường cầm hai tay. Không biết bay (body.fly: false): nhảy thật cao, né trên không bằng sức giật của súng; chạy nhanh thì phụt lửa dưới chân, lướt sát mặt đất (body.skim).
// Ý nghĩa từng con số: xem đầu kits/lan.js; riêng cho đòn bắn xem đầu kits/unicorn.js. Khác Độc Giác ở chỗ: bắn nhanh và cơ động, tầm vừa, không thưởng thêm khi đứng xa.
// Bản bay (air) ở đây là bắn trong lúc đang nhảy hoặc đang rơi; chạm đất giữa đòn thì game tự đổi sang bản đất ở đúng khung đó.

/** Một phát hay một loạt súng trường. Đạn thường là `sung`; `nang` là đạn nặng, xuyên qua quái. */
const shot = o => ({ type: 'shot', gun: 'sung', side: 'R', from: 1, reach: 130, push: 12, energy: 1.5, vang: 20, ...o });
const SANG = [.22, 1, .42], LOI = [34, 80, 46];   // màu quầng và lõi của phát xuyên phố

export const MIEU = {
  name: 'Linh Miêu', about: 'tay súng lướt sát đất, không biết bay',
  icon: 'sung', tip: 'giữ chuột trái là vừa chạy vừa xả đạn. Chạy nhanh thì phụt lửa lướt sát đất. Không biết bay: Space là nhảy thật cao, đang trên không mà bấm né thì súng giật đẩy người đi',
  model: 'data/mieu.bin', face: 'data/mieu_mat.webp',
  vents: { ngoai: ['shin', .228, .458, -.162], trong: ['shin', .228, .458, -.162], de: ['foot', .289, .032, -.122], ngoai2: ['shin', .21, .287, -.259], de2: ['foot', .285, -.165, -.145] },   // miệng phụt ở bắp chân và lòng bàn chân, chỉ dùng lúc lướt; tên có số 2 là điểm xa hơn trên cùng trục, để biết miệng đang chĩa đâu. Số lấy từ VENTS trong blender/scripts/robots/mieu.py
  // fly: false là không biết bay (mọi luật đi kèm xem `flies` ở fight.js); hop: sức bật khi nhảy, m/giây (robot biết bay là 46); fall: sức kéo xuống lúc lên và lúc rơi (mặc định 70 và 84), lớn thì cú nhảy gắt và nhanh; skim: chạy nhanh là lướt bằng lửa dưới chân
  body: { fly: false, hop: 130, fall: [180, 150], skim: true, mid: 10.5, chest: 12.8, eye: 14.4, tall: 17.5, far: 1, jog: 1.14 },
  // sung: đầu nòng; phong: ống phóng lựu dưới nòng; duoi: một điểm phía sau trên trục nòng, để biết nòng đang chĩa đâu. Số lấy từ MUZZLE trong blender/scripts/robots/mieu.py
  guns: { sung: ['weapon_R', -.604, .385, .242], phong: ['weapon_R', -.568, .561, .137], duoi: ['weapon_R', -.523, .773, .19] },
  // arc (của lựu đạn): vồng cao bằng mấy phần quãng đường
  ammo: {
    sung: { v: 780, len: 30, w: .36, col: [7, 26, 11], far: 320, thru: 2, flash: 3.4, rays: 2, light: 750, tint: [.45, 1, .55], shell: true, stay: .045, sound: 'gat' },
    nang: { v: 950, len: 52, w: .74, col: [8, 30, 13], far: 400, thru: 10, pierce: true, r: 4, hole: 4.5, flash: 6.4, rays: 6, light: 1900, tint: [.45, 1, .55], shell: true, stay: .14, sound: 'sung', hitSound: 'trung' },
    phong: { v: 150, col: [10, 22, 7], far: 260, thru: 0, boom: 17, arc: .17, flash: 4.6, rays: 4, light: 2200, tint: [.6, 1, .5], puff: 7, stay: .05, sound: 'phong' },
  },
  arc: { sure: 17 },
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bấm chuột trái từng cái: loạt ba viên, quét năm viên, một phát nặng, rồi phát tụ lực
  chain: {
    rest: .6,
    hits: [
      shot({ clip: 'Shot', rate: 1.2, hit: 5, n: 3, every: 2, next: 14, dmg: 20, daze: 3.2, energy: .5, vang: 7, air: { clip: 'AirShot', back: 4 } }),
      shot({ clip: 'Shot2', rate: 1.15, hit: 5, n: 5, every: 2, next: 18, fan: .6, dmg: 15, daze: 2.4, push: 6, energy: .35, vang: 5, air: { clip: 'AirShot2', back: 3 } }),
      shot({ clip: 'Shot3', rate: 1.2, ammo: 'nang', hit: 9, next: 18, dmg: 74, daze: 11, push: 26, back: 10, air: { clip: 'AirShot3', back: 20 } }),
      shot({ clip: 'Shot4', rate: 1.15, ammo: 'nang', gather: 5, hit: 15, next: 30, dmg: 165, daze: 30, push: 70, heavy: true, big: 2, hole: 7, back: 36, stop: .05, shake: .4, energy: 3, vang: 40, sound: 'nap', air: { clip: 'AirShot4', back: 40 } }),
    ],
  },
  // Giữ chuột trái: vừa chạy vừa xả, bắn mãi tới khi thả, không tốn năng lượng. Ghi như chiêu giữ E; có `ammo` nên game hiểu là súng máy chứ không phải tia laze
  //   speed: vừa bắn vừa chạy, m/giây; rear: lúc phải chạy lùi; least: bấm nhả ngay vẫn bắn đủ bấy nhiêu giây; link: giữ quá bấy nhiêu giây lên con đang choáng thì mở liên kích
  laze: { name: 'Xả đạn', icon: 'xadan', clip: 'Spray', gun: 'sung', ammo: 'sung', guns: ['sungR'], reach: 140, least: .2, rate: 1, every: .07, spread: 4, speed: 54, rear: 26, back: 8, shake: .05, dmg: 11, daze: 1.2, push: 4, heavy: false, energy: .17, vang: 2.6, link: .9 },
  // Chuột trái ngay sau khi né hoặc đang chạy nước rút: trượt gối, ba viên đạn nặng
  dash: shot({ clip: 'ShotDash', rate: 1.3, ammo: 'nang', hit: 7, n: 3, every: 2, next: 20, dmg: 40, daze: 8, push: 22, vang: 15, energy: .8, back: 5, air: { clip: 'AirShotDash', back: 10 } }),
  // Sau khi né hoàn hảo: phát tụ lực bắn thật nhanh. Sau khi gạt đòn: báng súng nện thẳng vào mặt
  counter: shot({ clip: 'Shot4', rate: 1.6, ammo: 'nang', from: 8, gather: 8, hit: 15, next: 28, dmg: 280, daze: 55, push: 90, heavy: true, big: 2.4, hole: 8, back: 36, stop: .09, shake: .45, safe: .7, energy: 8, vang: 90, air: { clip: 'AirShot4', back: 40 } }),
  riposte: { type: 'fist', clip: 'Butt', rate: 1.5, from: 2, hit: 8, next: 18, bone: 'weapon_R', r: 9, reach: 50, step: 45, dmg: 240, daze: 60, push: 130, heavy: true, safe: .6, energy: 8, vang: 90, sound: 'swing', air: { clip: 'AirButt' } },
  // Vào sân khi đổi robot mà có quái trong tầm
  enter: shot({ clip: 'ShotDash', rate: 1.3, ammo: 'nang', hit: 7, n: 3, every: 2, next: 20, dmg: 54, daze: 12, push: 30, big: 1.3, safe: .8, vang: 15, back: 5, air: { clip: 'AirShotDash', back: 10 } }),

  parry: { name: 'Gạt súng', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'weapon_R' },
  // blast: né trên không thì nã một phát ngược hướng né cho súng giật đẩy người đi
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90, blast: { gun: 'sung', ammo: 'nang', big: 1.9 } },

  // E: lựu đạn từ ống phóng dưới nòng. Đủ năng lượng thì bấm là ba quả liền, giữ là xả đạn nặng xuyên qua cả hàng quái. at: khung từng quả rời nòng
  special: { name: 'Lựu đạn', icon: 'luudan', move: 'grenade', gun: 'phong', reach: 150, cd: 2.5, rate: 1.35, at: [9], next: 18, dmg: 120, daze: 18, push: 50, back: 14, energy: 2, vang: 25 },
  ex: { name: 'Ba lựu đạn', icon: 'luudan3', move: 'grenade', gun: 'phong', reach: 150, rate: 1.25, at: [9, 14, 19], next: 28, dmg: 165, daze: 26, push: 70, back: 12, heavy: true, safe: .9, energy: 0, vang: 20 },
  hold: { name: 'Đạn xuyên giáp', icon: 'xuyen', move: 'gatling', gun: 'sung', ammo: 'nang', guns: ['sungR'], reach: 150, wait: .2, spin: .14, every: .085, time: 2.4, least: .5, rate: 1, speed: 24, rear: 18, spread: 4, dmg: 34, daze: 4.6, push: 10, back: 22, heavy: true, energy: 0, vang: 5 },
  // R: quỳ gối tụ lực, một phát xuyên cả dãy phố. r: bán kính trúng dọc đường đạn; hole: lỗ trên nhà; far: đi xa nhất; skim, dip: xem lance ở guns.js
  slam: { name: 'Xuyên phố', icon: 'xuyenpho', move: 'snipe', gun: 'sung', ammo: 'nang', reach: 220, cd: 9, rate: 1.25, gather: 6, hit: 20, next: 38, dmg: 460, daze: 55, push: 120, heavy: true, r: 6, hole: 7, far: 320, skim: 160, dip: 12, back: 44, safe: .9, stop: .09, shake: .5, w: 7, stay: .42, col: SANG, core: LOI, vang: 60 },
  // Q: xoay người nã đủ một vòng (hail), đáp xuống tụ lực rồi kết bằng một phát xuyên phố. leap, land: khung chân rời đất và chạm đất; wide: cos của góc nòng tự bắt quái
  ult: {
    name: 'Vũ khúc súng', icon: 'vukhuc', move: 'kata', gun: 'sung', rear: 'duoi', ammo: 'nang', reach: 150, safe: 3.2, rate: 1.3, leap: 13, land: 33, gather: 58, hit: 66, next: 84, dmg: 760, daze: 80, push: 140, r: 14, hole: 10, far: 340, skim: 160, dip: 20, back: 44, stop: .09, shake: .8, w: 14, stay: .62, col: SANG, core: LOI,
    hail: { ammo: 'nang', from: 14, to: 53, every: 1.5, wide: .78, dmg: 46, daze: 5, push: 30, energy: 0, vang: 0 },
    rage: { name: 'Bản năng săn', time: 10, speed: 1.15, dmg: 1.25, glow: [.6, 4.6, 1.3], aura: ['forearm_L', 'forearm_R', 'chest', 'shin_L', 'shin_R', 'head', 'weapon_R'] },
  },

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Xuyên phố', icon: 'xuyenpho', move: 'snipe', dmg: 600 }, { name: 'Đạn xuyên giáp', icon: 'xuyen', move: 'gatling', time: 1.5, dmg: 44 }] },
};
