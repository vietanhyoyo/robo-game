// Bộ chiêu của Độc Giác: kho súng biết đi. Không có kiếm, không đấm đá; đòn nào cũng là bắn, đứng xa mà đánh.
// Ý nghĩa từng con số: xem đầu kits/lan.js. Riêng cho đòn bắn (cách bắn nằm ở guns.js):
//   gun: bắn từ nòng nào trong mục guns; side: bên nào (L, R); ammo: loại đạn, không ghi thì trùng tên nòng
//   hit: khung viên đầu rời nòng     n, every: bao nhiêu viên, cách nhau mấy khung     gather: từ khung này năng lượng tụ vào đầu nòng
//   back: súng giật, đẩy cả người lùi, m/giây (chân hoặc động cơ hãm lại ngay)          big: chớp và vệt đạn to gấp mấy lần; fan: không có quái thì rải ngang bấy nhiêu radian
//   size: (tên lửa) nổ to gấp mấy lần     push: hất con quái. Bản bay (air) cùng mốc khung với bản đất, chỉ khác tư thế và sức giật: trên trời không có đất để ghì nên cả người bị đẩy lùi.
// Vì sao nên đứng xa: trúng quái từ ngoài far.from mét thì năng lượng hồi nhiều gấp far.energy lần. Đứng sát vẫn bắn được, chỉ là lâu có chiêu hơn.

/** Một phát súng. Mặc định là súng trường cầm tay phải. */
const shot = o => ({ type: 'shot', gun: 'mag', side: 'R', from: 1, reach: 150, push: 16, energy: 1.5, vang: 20, ...o });

export const UNICORN = {
  name: 'Độc Giác', about: 'kho súng, bắn xa, giữ khoảng cách',
  icon: 'sung', tip: 'giữ chuột trái là bắn tia laze tới khi thả; bắn xa thì mau đầy năng lượng',
  model: 'data/unicorn.bin', face: 'data/unicorn_mat.webp',
  vents: { ngoai: ['shin', .436, .567, -.305], trong: ['shin', .183, .567, -.305], de: ['foot', .4, .104, -.448], sau: ['tank', .593, 1.376, -1.466] },
  body: { mid: 12.3, chest: 14, eye: 15.4, tall: 19, far: 1.13, jog: 1, back: [.41, .39, -1.16] },
  // Đầu nòng, ghi như vents: mag súng trường, gat gatling cẳng tay, lung gatling lưng, baz bazooka, pod ống tên lửa. Số lấy từ MUZZLE trong blender/scripts/robots/unicorn.py.
  guns: { mag: ['weapon_R', -.759, .16, .59], gat: ['shield', .793, .667, .263], lung: ['lung', .13, 2.596, -.287], baz: ['bazooka', .491, 2.882, -.671], pod: ['pod', .439, 2.166, -.427] },
  // Loại đạn. v: m/giây; len, w: vệt sáng dài và nửa bề ngang; col: màu; far: bay xa nhất; thru: xuyên được mấy mét nhà; pierce: xuyên qua quái, r: bán kính trúng; hole: lỗ thủng trên nhà;
  // boom: bán kính nổ; flash, rays: chớp đầu nòng to cỡ nào, mấy tia; light, tint: ánh sáng hắt ra; puff: khói; shell: văng vỏ đạn; stay: vệt còn lại mấy giây sau khi trúng
  ammo: {
    mag: { v: 950, len: 60, w: .85, col: [26, 6, 22], far: 420, thru: 14, pierce: true, r: 4, hole: 5, flash: 7.5, rays: 7, light: 2000, tint: [1, .35, .85], stay: .16, sound: 'sung', hitSound: 'trung' },
    gat: { v: 520, len: 19, w: .28, col: [26, 15, 4], far: 320, thru: 2, flash: 3.3, rays: 2, light: 700, tint: [1, .7, .3], shell: true, stay: .04, sound: 'gat' },
    baz: { v: 200, col: [16, 7, 2], far: 420, thru: 0, boom: 20, flash: 10, rays: 11, light: 6000, tint: [1, .6, .25], puff: 11, stay: .05, sound: 'bazooka' },
  },
  far: { from: 45, energy: 1.6 },
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bấm chuột trái từng cái: súng trường, gatling quét sáu viên, súng trường, rồi phát tụ lực bắn xuyên
  chain: {
    rest: .6,
    hits: [
      shot({ clip: 'Shot', rate: 1.15, hit: 7, next: 15, dmg: 60, daze: 9, air: { clip: 'AirShot', back: 10 } }),
      shot({ clip: 'Shot2', rate: 1.1, gun: 'gat', side: 'L', hit: 6, n: 6, every: 2, next: 19, fan: .5, dmg: 13, daze: 2, push: 6, energy: .3, vang: 4, air: { clip: 'AirShot2' } }),
      shot({ clip: 'Shot3', rate: 1.1, hit: 8, next: 16, dmg: 66, daze: 10, air: { clip: 'AirShot3', back: 12 } }),
      shot({ clip: 'Shot4', rate: 1.1, gather: 5, hit: 16, next: 32, dmg: 170, daze: 30, push: 70, heavy: true, big: 2.1, hole: 8, back: 42, stop: .05, shake: .4, energy: 3, vang: 40, sound: 'nap', air: { clip: 'AirShot4', back: 52 } }),
    ],
  },
  // Giữ chuột trái: tia laze từ súng trường, bắn mãi tới khi thả. Không tốn năng lượng, xuyên hết quái trên đường, khoan thủng nhà.
  //   least: nhả sớm vẫn bắn đủ bấy nhiêu giây; fade: tia tắt dần     every: mấy giây một lần tính sát thương; bore: mấy giây khoan nhà một lần, lỗ to hole; wreck: độ vang được mỗi mảnh nhà vỡ, để thấp vì quét nhà quá dễ
  //   dmg: mỗi lần tính; giữ lâu thì mạnh dần, sau full giây thêm grow phần     reach: tự nhắm trong tầm này; far: tia dài nhất; thru: xuyên mấy mét nhà; w: nửa bề ngang lúc đầu và lúc mạnh nhất
  //   swing: tia lệch khỏi hướng người tối đa bấy nhiêu radian; skim: mặt đường chắn tâm ngắm thì tia đi là là trên ngọn cây, chạm đất ở chừng ấy mét, nhìn xuống quá góc steep thì thôi; speed, soar: vừa bắn vừa đi, vừa bay; back: tia đẩy người lùi (chỉ trên không); link: giữ quá bấy nhiêu giây lên con đang choáng thì mở liên kích
  laze: { name: 'Tia laze', icon: 'laze', gun: 'mag', reach: 170, far: 260, least: .25, fade: .12, rate: 1, every: .1, bore: .08, wreck: .04, dmg: 13, grow: .6, full: 2, daze: 1.8, push: 5, r: 3, thru: 12, hole: 4.6, swing: .5, skim: 420, steep: -.34, speed: 18, soar: 32, back: 14, w: [3.2, 4.6], col: [1, .12, .7], core: [80, 40, 74], energy: .25, vang: 4, link: .9 },
  // Chuột trái ngay sau khi né hoặc đang lướt nhanh: hạ gối ghì người lại rồi bắn
  dash: shot({ clip: 'ShotDash', rate: 1.25, hit: 8, next: 20, dmg: 115, daze: 22, push: 50, big: 1.5, hole: 6, back: 16, vang: 40, air: { clip: 'AirShotDash', back: 26 } }),
  // Sau khi né hoàn hảo: phát tụ lực bắn thật nhanh. Sau khi gạt đòn: loạt gatling dày
  counter: shot({ clip: 'Shot4', rate: 1.6, from: 9, gather: 9, hit: 16, next: 30, dmg: 280, daze: 55, push: 90, heavy: true, big: 2.4, hole: 9, back: 42, stop: .09, shake: .45, safe: .7, energy: 8, vang: 90, air: { clip: 'AirShot4', back: 52 } }),
  riposte: shot({ clip: 'Shot2', rate: 1.15, from: 2, gun: 'gat', side: 'L', hit: 6, n: 11, every: 1, next: 20, fan: .3, dmg: 22, daze: 5, push: 10, heavy: true, safe: .6, energy: .8, vang: 9, air: { clip: 'AirShot2' } }),
  // Vào sân khi đổi robot mà có quái trong tầm
  enter: shot({ clip: 'ShotDash', rate: 1.25, hit: 8, next: 20, dmg: 155, daze: 34, push: 70, big: 1.7, hole: 7, back: 16, safe: .8, vang: 40, air: { clip: 'AirShotDash', back: 26 } }),

  parry: { name: 'Gạt khiên', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'shield_L' },
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // E: tên lửa từ ống phóng sau lưng. Đủ năng lượng thì bấm là mưa tên lửa, giữ là mọi nòng gatling cùng xả
  special: { name: 'Tên lửa', icon: 'tenlua', move: 'rockets', gun: 'pod', col: [1, .5, .14], cd: 2.5, volleys: 1, size: 1.35, dmg: 56, daze: 9 },
  ex: { name: 'Mưa tên lửa', icon: 'mualua', move: 'rockets', gun: 'pod', col: [1, .5, .14], volleys: 4, size: 1.35, dmg: 52, daze: 9, heavy: true, safe: .8 },
  // spin: nòng quay lấy đà mấy giây; every: giây giữa hai viên; guns: thứ tự nòng bắn; speed, soar: vừa bắn vừa đi, vừa bay (m/giây); least: bấm nhả ngay vẫn bắn đủ bấy nhiêu giây
  hold: { name: 'Bão đạn', icon: 'baodan', move: 'gatling', ammo: 'gat', gun: 'gat', guns: ['gatL', 'lungR', 'gatR', 'lungL'], reach: 150, wait: .2, spin: .16, every: .03, time: 2.6, least: .5, rate: 1, speed: 17, soar: 30, spread: 5, dmg: 13, daze: 1.8, push: 5, back: 16, heavy: true, energy: 0, vang: 2 },
  // R: hai quả bazooka. at: [khung, bên]; raze: nhà trong bán kính này bị khoét chân. Q: bung hết súng, xả từ khung open tới close, khung hit là phát kết xuyên phố
  slam: { name: 'Song pháo', icon: 'songphao', move: 'bazooka', gun: 'baz', low: true, reach: 150, cd: 9, rate: 1.25, at: [[14, 'L'], [20, 'R']], next: 34, dmg: 260, daze: 32, push: 110, heavy: true, raze: 34, back: 46, safe: .9, vang: 35 },
  ult: {
    name: 'Toàn hoả lực', icon: 'toanhoa', move: 'salvo', gun: 'mag', reach: 170, safe: 3, rate: 1.25, open: 20, close: 54, hit: 62, next: 80, dmg: 750, daze: 80, push: 140, r: 15, hole: 11, far: 340, skim: 160, back: 60, stop: .09, w: 15, stay: .65, col: [1, .12, .7], core: [80, 40, 74],
    hail: { ammo: 'gat', guns: ['gatL', 'lungR', 'gatR', 'lungL'], every: 1.2, dmg: 13, daze: 1.4, push: 5 }, pods: { gun: 'pod', col: [1, .5, .14], at: [22, 31, 40], size: 1.35, dmg: 50, daze: 7 }, baz: { at: [[28, 'L'], [44, 'R']], dmg: 150, daze: 16, push: 70, back: 14 },
    rage: { name: 'Thức tỉnh', time: 10, speed: 1.15, dmg: 1.25, glow: [5, .5, .9], aura: ['forearm_L', 'forearm_R', 'chest', 'shin_L', 'shin_R', 'head', 'backpack'] },
  },
  glow: [5, .45, .6],   // màu khung xương phát sáng lúc nổi cuồng

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Song pháo', icon: 'songphao', move: 'bazooka', dmg: 360 }, { name: 'Bão đạn', icon: 'baodan', move: 'gatling', time: 1.5, dmg: 18 }] },
};
