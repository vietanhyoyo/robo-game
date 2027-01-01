// Bộ chiêu của Bạch Ưng: kiếm khách có cánh. Hai tay hai đao, ra đòn liền tay, sống trên không; dưới đất chạy nhanh thì xoè cánh lướt là là mặt đất.
// Ý nghĩa từng con số: xem đầu kits/lan.js. Riêng cho song đao (mã ở song.js):
//   twin: hai đao đặc luôn nằm trong hai tay, tay trái là bản sao của thanh bên phải      hand: tay nào để lại vệt chém ở đòn đó ('R', 'L'); không ghi là cả hai
//   rolls: hai đao cùng chém thì hai lưỡi khí bắt chéo, mỗi số là độ nghiêng một lưỡi     gash: vết chém loé trên thân con quái sau cú lao, mỗi số một nét
//   body.air: tài bay so với robot khác: hover lơ lửng, side lách ngang, fly bay nhanh, grip độ bắt lái     wings: vệt mây ở đầu cánh (vents.mui), w là bề rộng mét

/** Chém bằng đao nhẹ: nhát ngắn, nối nhanh, dừng hình rất ngắn. */
const dao = o => ({ type: 'cut', reach: 54, push: 36, energy: 1.7, vang: 22, step: 46, r: 2.4, sound: 'slash', stop: .035, ...o });
const X = [-.78, .78];   // hai nét của chữ X

export const UNG = {
  name: 'Bạch Ưng', about: 'song đao, có cánh, bay giỏi',
  icon: 'songdao', tip: 'giữ Shift là xoè cánh lướt sát đất; đang lướt bấm Space là bay lên luôn. Trên không nhanh và bẻ lái gắt hơn mọi robot khác',
  model: 'data/ung.bin', blade: 'data/ung_saber.glb', face: 'data/ung_mat.webp', twin: true,
  // Miệng phụt và đầu cánh, số lấy từ VENTS trong blender/scripts/robots/ung.py. ngoai2, de2: điểm xa hơn trên cùng trục; sau: miệng đẩy ở gốc cánh; mui: đầu cánh
  vents: { ngoai: ['shin', .194, .492, -.124], trong: ['shin', .194, .492, -.124], de: ['foot', .219, .026, -.006], ngoai2: ['shin', .195, .455, -.138], de2: ['foot', .219, -.014, -.01], sau: ['wing1', .094, 1.328, -.194], mui: ['wing3', .468, .336, -.088] }, wings: { w: .35 },
  body: { skim: true, mid: 10.8, chest: 13.4, eye: 15, tall: 18, far: 1.08, jog: 1.14, back: [.1, -.14, -.3], air: { hover: 1.25, side: 1.35, fly: 1.14, grip: 1.3 } },
  arc: { stand: 12, at: 10, r: 15, sure: 20 }, trail: { a: .3, b: 1.16, col: [13, 9, 3] }, wave: { e: 150, w: 14, life: .8, col: [1, .78, .32], hao: .12 }, thud: 'chat',
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Năm nhịp: phải, trái, cắt kéo, xoay cánh, bổ chữ X
  chain: {
    rest: .55,
    hits: [
      dao({ clip: 'Slash', hand: 'R', rate: 1.6, from: 1, on: 6, hit: 9, off: 12, next: 15, roll: -.87, dmg: 48, daze: 10, air: { clip: 'AirSlash', roll: -.84 } }),
      dao({ clip: 'Slash2', hand: 'L', rate: 1.6, from: 1, on: 4.5, hit: 7, off: 10, next: 13, roll: .86, dmg: 48, daze: 10, air: { clip: 'AirSlash2', roll: .85 } }),
      dao({ clip: 'Slash3', rate: 1.5, from: 1, on: 5, hit: 8, off: 11, next: 14, roll: -.3, rolls: [-.35, .35], dmg: 66, daze: 15, air: { clip: 'AirSlash3', rolls: [-.44, .44] } }),
      dao({ clip: 'Slash4', rate: 1.5, from: 1, on: 4, hit: 11, off: 17, next: 20, roll: 0, round: 21, step: 50, dmg: 62, daze: 15, air: { clip: 'AirSlash4' } }),
      dao({ clip: 'Slash5', rate: 1.4, from: 1, on: 10, hit: 13, off: 15.5, next: 26, roll: -1.1, rolls: X, step: 60, dmg: 118, daze: 30, r: 6, heavy: true, slam: true, stop: .08, energy: 3, vang: 44, air: { clip: 'AirSlash5' } }),
    ],
  },
  // Chuột trái ngay sau khi né hoặc đang lướt: sà thấp, hai đao quét qua như cánh én
  dash: dao({ clip: 'SlashDash', rate: 1.6, from: 1, on: 7.5, hit: 10, off: 13, next: 20, roll: 0, pierce: 18, wave: false, dmg: 92, daze: 22, push: 70, reach: 74, step: 130, vang: 42, air: { clip: 'AirSlashDash' } }),
  // Chuột trái sau khi né hoàn hảo, và sau khi gạt đòn: chữ X
  counter: dao({ clip: 'Slash5', rate: 1.8, from: 4, on: 10, hit: 13, off: 15.5, next: 25, roll: -1.1, rolls: X, dmg: 180, daze: 46, r: 8, reach: 96, heavy: true, slam: true, stop: .09, safe: .7, energy: 8, vang: 90, air: { clip: 'AirSlash5' } }),
  riposte: dao({ clip: 'Cross', rate: 1.5, from: 1, on: 4.5, hit: 7, off: 10.5, next: 17, roll: -.78, rolls: X, dmg: 155, daze: 46, r: 8, reach: 74, heavy: true, stop: .08, safe: .6, energy: 8, vang: 90, air: { clip: 'AirCross' } }),
  // Vào sân khi đổi robot mà có quái ở gần
  enter: dao({ clip: 'SlashDash', rate: 1.6, from: 1, on: 7.5, hit: 10, off: 13, next: 20, roll: 0, pierce: 18, wave: false, dmg: 105, daze: 30, push: 80, reach: 76, step: 130, safe: .8, vang: 42, air: { clip: 'AirSlashDash' } }),

  parry: { name: 'Gạt chữ X', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 42, energy: 8, vang: 110, spark: 'blade' },
  // pair: ba cú né liền nhau, nhiều hơn robot khác một cú
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 3, gap: .26, rest: .85, energy: 8, vang: 90 },

  // E: lao xuyên qua con quái. Đủ năng lượng: bấm = năm lượt đan qua đan lại; giữ = xoay hai đao như cánh quạt, hất lưỡi khí ra chung quanh
  special: { name: 'Én lượn', icon: 'enluon', move: 'rush', tail: .04, cd: 2.6, times: 1, far: 56, rate: 1.9, through: true, gash: [-.5], dmg: 112, daze: 22, r: 5, push: 40, pierce: 0, safe: .35, energy: 4, vang: 38 },
  ex: { name: 'Ngũ yến đan', icon: 'nguyen', move: 'rush', tail: .04, times: 5, far: 76, rate: 2.5, through: true, gash: X, dmg: 84, daze: 16, r: 6, push: 24, pierce: 0, heavy: true, safe: 2, vang: 26 },
  hold: { name: 'Lốc cánh', icon: 'loccanh', move: 'whirl', wait: .2, time: 2.5, least: .7, rate: 1.9, speed: 58, seek: 90, r: 20, every: .12, fling: .3, dart: 34, dmg: 32, daze: 5.5, push: 12, heavy: true, end: { clip: 'Slash4', rate: 1.3, from: 11, off: 17, next: 21, air: { clip: 'AirSlash4' } } },
  // R: gập cánh bổ nhào, chạm đất thì hai đao phanh ra bốn lưỡi khí chữ X
  slam: { name: 'Ưng kích', icon: 'ungkich', cd: 8.5, dmg: 250, daze: 38, heavy: true, cross: { dmg: 70, daze: 12, w: 15, life: .7 } },
  // Q: sáu nhát lướt qua lại giữa đàn quái (cuts: khung chạm từng nhát), rồi một chữ X chạy dọc con phố
  ult: { name: 'Xé trời', icon: 'xetroi', move: 'storm', rate: 1.2, cuts: [20, 27, 34, 41, 48, 55], hit: 72, next: 94, reach: 110, r: 17, dmg: 78, daze: 10, push: 20, last: 330, lastDaze: 70, w: 30, stop: .14, safe: 3.4 },

  // Liên kích: đòn nặng trúng quái đang choáng thì cả phố khựng lại, chọn một trong hai
  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Ưng kích', icon: 'ungkich', move: 'slam', dmg: 390 }, { name: 'Lốc cánh', icon: 'loccanh', move: 'whirl', time: 1.3, dmg: 42 }] },
};
