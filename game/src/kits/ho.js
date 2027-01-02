// Bộ chiêu của Xích Hổ: pháo đài biết đi. Đứng xa thì hai pháo tay và giàn tên lửa trên lưng nã liên hồi; quái lọt vào sát người thì đổi sang hai nắm đấm thép.
// Ý nghĩa từng con số: xem đầu kits/lan.js; riêng cho đòn bắn xem đầu kits/unicorn.js. Khác Độc Giác: đạn nổ lan chứ không xuyên, và biết đánh gần.
//   near: bản đấm của đòn bắn đó. Có con quái đứng trong `near.reach` mét (tính từ da nó) thì bấm chuột ra cú đấm này thay vì bắn; bấm phím lùi ra, hay đang khoá con ở xa, thì vẫn bắn (luật ở `grip`, fight.js).
//     Chuỗi bắn và chuỗi đấm đếm chung một nhịp, nên đang bắn dở mà quái xáp vào thì cú kế là cú đấm của đúng nhịp đó.
//   blast: nắm đấm chạm xong thì pháo trên cẳng tay nổ luôn vào chỗ đó: guns nòng nào, r bán kính, back đẩy người lùi.
//   ammo.trace: đạn nổ nhưng bay như vệt sáng chứ không phải quả tên lửa; rung: nổ rung màn hình cỡ nào; chay: khả năng để lại đám cháy.

const shot = o => ({ type: 'shot', gun: 'phao', side: 'R', ammo: 'pha', from: 1, reach: 150, push: 22, energy: .8, vang: 10, ...o });
const fist = o => ({ type: 'fist', from: 1, reach: 24, r: 10, push: 50, energy: 1.6, vang: 20, step: 45, sound: 'swing', ...o });

const MAU = [1, .42, .1];   // màu lửa tên lửa
const SMASH = { clip: 'Smash', rate: 1.35, hit: 13, next: 28, bone: 'hand_R', r: 13, push: 120, heavy: true, blast: { ammo: 'pha', guns: ['phaoR', 'phaoL'], r: 17, big: 2.2, dmg: 70, daze: 12, back: 34 }, air: { clip: 'AirSmash', slam: true } };

export const HO = {
  name: 'Xích Hổ', about: 'pháo và tên lửa, áp sát thì đấm',
  icon: 'phaotay', tip: 'giữ chuột trái là xả pháo hai tay, quái lại gần thì tự chuyển sang đấm; muốn bắn tiếp thì vừa lùi vừa bấm',
  model: 'data/ho.bin', face: 'data/ho_mat.webp',
  // Số lấy từ VENTS và MUZZLE trong blender/scripts/robots/ho.py. phao: nòng đôi trên cẳng tay; gian: giàn tên lửa sau vai; bung: họng pháo ở bụng
  vents: { ngoai: ['shin', .73, .41, -.1], trong: ['shin', .296, .3, -.372], de: ['foot', .376, .04, -.08], sau: ['tank', .286, 1.456, -.942] },
  guns: { phao: ['phao', .522, 1.223, .237], gian: ['pod', .294, 2.02, -.48], bung: ['spine', 0, 1.49, .3] },
  body: { mid: 12.4, chest: 14.2, eye: 16, tall: 20, far: 1.16, jog: .95, back: [.3, -.1, -.9] },
  // Hết máu thì gục: robot này không có động tác Slam như những con kia, nên lấy khúc quỳ chống hai nắm đấm rồi gượng dậy của Pound. from: vào từ giây này; dài vừa đủ 2,6 giây nằm gục
  fallen: { clip: 'Pound', rate: .42, from: .65 },
  ammo: {
    pha: { v: 430, len: 20, w: .62, col: [30, 14, 3], far: 360, thru: 0, boom: 9, trace: true, rung: .18, chay: .06, flash: 6, rays: 6, light: 1700, tint: [1, .55, .2], shell: true, stay: .06, sound: 'phaotay' },
    lien: { v: 480, len: 17, w: .42, col: [30, 13, 3], far: 320, thru: 2, hole: 3.4, flash: 4, rays: 3, light: 900, tint: [1, .55, .2], shell: true, stay: .045, sound: 'gat' },
    tl: { v: 210, col: [16, 6, 1.6], far: 420, thru: 0, boom: 13, rung: .3, chay: .15, flash: 5, rays: 4, light: 1900, tint: [1, .5, .2], puff: 4, stay: .05, sound: 'missile' },
    nang: { v: 200, col: [18, 7, 2], far: 420, thru: 0, boom: 21, rung: .6, flash: 9, rays: 9, light: 4200, tint: [1, .5, .2], puff: 9, stay: .05, sound: 'bazooka' },
    thach: { v: 190, col: [26, 9, 2], far: 420, thru: 0, boom: 23, ball: 3.2, rung: .7, chay: 1, flash: 7, rays: 14, light: 9000, tint: [1, .48, .16], puff: 10, stay: .05, sound: 'bazooka' },
    bung: { col: [30, 12, 3], flash: 13, rays: 14, light: 7000, tint: [1, .5, .2], puff: 0, sound: 'phat' },
  },
  arc: { sure: 20 },
  far: { from: 50, energy: 1.35 },
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bấm chuột trái từng cái. Xa: pháo phải hai phát, pháo trái hai phát, hai tay thay nhau bốn phát, rồi hai quả tên lửa nặng. Gần: đấm thẳng, móc ngang, móc hàm, hai nắm đấm cùng thụi
  chain: {
    rest: .7,
    hits: [
      shot({ clip: 'Shot', rate: 1.2, hit: 6, n: 2, every: 3, next: 16, dmg: 32, daze: 5, back: 7, air: { clip: 'AirShot', back: 10 },
        near: fist({ clip: 'Punch', bow: .8, rate: 1.35, hit: 7, next: 15, bone: 'hand_R', dmg: 72, daze: 13, air: { clip: 'AirPunch' } }) }),
      shot({ clip: 'Shot2', rate: 1.2, side: 'L', hit: 6, n: 2, every: 3, next: 16, dmg: 32, daze: 5, back: 7, air: { clip: 'AirShot2', back: 10 },
        near: fist({ clip: 'PunchL', bow: .8, rate: 1.35, hit: 7, next: 15, bone: 'hand_L', dmg: 76, daze: 14, push: 60, air: { clip: 'AirPunchL' } }) }),
      shot({ clip: 'Shot3', rate: 1.2, sides: 'RLRL', hit: 7, n: 4, every: 2, next: 20, dmg: 24, daze: 4, back: 5, air: { clip: 'AirShot3', back: 7 },
        near: fist({ clip: 'Upper', rate: 1.35, hit: 9, next: 19, bone: 'hand_R', r: 11, dmg: 98, daze: 20, push: 70, air: { clip: 'AirUpper' } }) }),
      shot({ clip: 'Shot4', rate: 1.2, gun: 'gian', ammo: 'nang', sides: 'LR', hit: 14, n: 2, every: 4, next: 32, dmg: 92, daze: 17, push: 70, heavy: true, back: 24, stop: .04, energy: 2, vang: 24, sound: 'khoa', air: { clip: 'AirShot4', back: 34 },
        near: fist({ ...SMASH, dmg: 130, daze: 26, stop: .08, energy: 3, vang: 40 }) }),
    ],
  },
  // Giữ chuột trái: hai pháo tay thay nhau xả, vừa bắn vừa đi, bắn mãi tới khi thả. Quái xáp tới trong tầm tay thì tự đổi sang đấm
  laze: { name: 'Xả pháo', icon: 'phaotay', clip: 'Spray', gun: 'phao', ammo: 'lien', guns: ['phaoR', 'phaoL'], reach: 150, least: .2, rate: 1, every: .1, spread: 4, speed: 26, rear: 20, soar: 32, back: 12, shake: .06, dmg: 16, daze: 1.9, push: 7, heavy: false, energy: .24, vang: 3.8, link: .9 },
  // Chuột trái ngay sau khi né hoặc đang lướt nhanh: vừa trượt vừa xả hai pháo; quái đứng gần thì lao cả người tới đấm
  dash: shot({ clip: 'ShotDash', rate: 1.3, sides: 'RLRL', hit: 8, n: 4, every: 2, next: 22, dmg: 34, daze: 7, push: 30, back: 5, vang: 12, air: { clip: 'AirShotDash', back: 8 },
    near: fist({ clip: 'PunchDash', bow: .7, rate: 1.4, hit: 10, next: 22, bone: 'hand_R', reach: 34, step: 90, r: 11, dmg: 120, daze: 26, push: 90, vang: 40, air: { clip: 'AirPunchDash' } }) }),
  // Sau khi né hoàn hảo: hai quả tên lửa nặng bắn thật nhanh, hoặc hai nắm đấm nếu nó còn ở sát. Sau khi gạt đòn: móc hàm
  counter: shot({ clip: 'Shot4', rate: 1.75, from: 6, gun: 'gian', ammo: 'nang', sides: 'LR', hit: 14, n: 2, every: 4, next: 30, dmg: 160, daze: 30, push: 90, heavy: true, back: 24, stop: .07, safe: .7, energy: 5, vang: 50, air: { clip: 'AirShot4', back: 34 },
    near: fist({ ...SMASH, rate: 1.8, from: 3, reach: 46, dmg: 230, daze: 46, stop: .09, safe: .7, energy: 8, vang: 90 }) }),
  riposte: fist({ clip: 'Upper', rate: 1.5, from: 2, hit: 9, next: 19, bone: 'hand_R', r: 12, reach: 60, dmg: 250, daze: 60, push: 130, heavy: true, safe: .6, energy: 8, vang: 90, air: { clip: 'AirUpper' } }),
  // Vào sân khi đổi robot mà có quái trong tầm
  enter: shot({ clip: 'ShotDash', rate: 1.3, sides: 'RLRL', hit: 8, n: 4, every: 2, next: 22, dmg: 44, daze: 9, push: 40, safe: .8, back: 5, vang: 12, air: { clip: 'AirShotDash', back: 8 },
    near: fist({ clip: 'PunchDash', bow: .7, rate: 1.4, hit: 10, next: 22, bone: 'hand_R', reach: 36, step: 90, r: 11, dmg: 155, daze: 34, push: 100, safe: .8, vang: 40, air: { clip: 'AirPunchDash' } }) }),

  parry: { name: 'Gạt tay thép', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'forearm_L' },
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // E: tên lửa vọt thẳng lên trời rồi bổ xuống. Đủ năng lượng thì bấm là trút cả giàn, giữ là giàn lật qua vai phóng thẳng liên tục. up, ahead: vọt lên và ra trước bao nhiêu m/giây lúc rời giàn
  special: { name: 'Tên lửa', icon: 'tenlua', move: 'rockets', gun: 'gian', up: 74, ahead: 6, col: MAU, cd: 2.5, volleys: 1, size: 1.4, dmg: 58, daze: 10 },
  ex: { name: 'Mưa tên lửa', icon: 'mualua', move: 'rockets', gun: 'gian', up: 74, ahead: 6, col: MAU, volleys: 4, size: 1.4, dmg: 52, daze: 9, heavy: true, safe: .8 },
  hold: { name: 'Bão tên lửa', icon: 'baotenlua', move: 'gatling', gun: 'gian', ammo: 'tl', guns: ['gianR', 'gianL'], reach: 150, wait: .2, spin: .3, every: .1, time: 2.6, least: .5, rate: 1, speed: 15, soar: 28, spread: 6, dmg: 40, daze: 5.4, push: 18, back: 20, heavy: true, energy: 0, vang: 6 },
  // R dưới đất và R trên không là hai chiêu khác hẳn, chung một giờ chờ; cả hai đều đứng yên tại chỗ, không nhảy, không lao tới.
  //   Chấn địa: nện hai nắm đấm xuống đất, vết nứt chạy thẳng tới mục tiêu. from, far, gap: đất nổ từ mét nào tới mét nào, cách nhau bao nhiêu; near: bán kính quanh nắm đấm; r: nửa bề rộng vết nứt; speed: m/giây; burst: lửa phun ngược lên sau wait giây; flat: người không cúi ngửa theo mục tiêu
  //   Thiên thạch: chụm hai pháo gom lửa (gather tới hit) rồi bắn một quả cầu lửa; sức giật hất người lộn ngược một vòng, khung brake động cơ chân hãm lại. duo, brake: xem bazooka ở guns.js
  // Q: xả hết pháo và tên lửa từ khung open tới close, khung hit họng pháo ở bụng bắn tia xuyên phố
  slam: {
    name: 'Chấn địa', icon: 'chandia', move: 'pound', gun: 'phao', ammo: 'pha', flat: true, reach: 130, cd: 9, rate: 1.3, swing: 12, hit: 17, next: 36, from: 13, far: 140, gap: 15, speed: 300, near: 28, r: 15, dmg: 290, daze: 42, push: 80, heavy: true, safe: 1, stop: .1, shake: .7, vang: 20, burst: { wait: .42, dmg: 170, daze: 16 },
    air: { name: 'Thiên thạch', icon: 'thienthach', move: 'bazooka', gun: 'phao', ammo: 'thach', duo: 2.1, low: true, reach: 170, rate: 1.35, gather: 9, hit: 21, at: [[21, 'R']], brake: 37, next: 42, dmg: 470, daze: 56, push: 130, heavy: true, raze: 38, back: 74, big: 1.5, safe: 1.2, stop: .08, vang: 60 },
  },
  ult: {
    name: 'Hoả ngục', icon: 'phaobung', move: 'salvo', gun: 'bung', ammo: 'bung', reach: 170, safe: 3, rate: 1.25, open: 20, close: 54, hit: 62, next: 80, dmg: 720, daze: 80, push: 140, r: 16, hole: 11, far: 340, skim: 160, dip: 20, back: 56, stop: .09, shake: .8, w: 17, stay: .7, col: [1, .42, .08], core: [90, 56, 22],
    hail: { ammo: 'lien', guns: ['phaoR', 'phaoL'], every: 1.5, dmg: 15, daze: 1.6, push: 6 }, pods: { gun: 'gian', col: MAU, at: [24, 40], size: 1.35, dmg: 46, daze: 7 }, baz: { gun: 'gian', ammo: 'nang', at: [[28, 'L'], [36, 'R'], [44, 'L'], [52, 'R']], dmg: 78, daze: 9, push: 60, back: 10 },
    rage: { name: 'Lò phản ứng quá tải', time: 10, speed: 1.15, dmg: 1.25, glow: [5, 1.3, .2], aura: ['forearm_L', 'forearm_R', 'chest', 'shin_L', 'shin_R', 'head', 'backpack'] },
  },
  glow: [9, 3.2, .5], glowAt: 'ong', // nổi cuồng: các ống dẫn vàng quanh cổ, hông, tay rực lên

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Chấn địa', icon: 'chandia', move: 'pound', dmg: 400, air: { name: 'Thiên thạch', icon: 'thienthach', move: 'bazooka', dmg: 600 } }, { name: 'Bão tên lửa', icon: 'baotenlua', move: 'gatling', time: 1.5, dmg: 54 }] },
};
