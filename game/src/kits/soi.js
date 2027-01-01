// Bộ chiêu của Thiên Lang: cao, nặng, đánh sát bằng đại đao. Từng nhát chậm hơn lân nhưng đau hơn, dồn choáng nhanh hơn; không có đòn bắn xa.
// Ý nghĩa từng con số: xem đầu kits/lan.js. Riêng cho đại đao:
//   round: bán kính, nhát chém trúng hết xung quanh       quake: bán kính, nện xuống đất thì đất rung và nứt
//   seek: đang xoay mà không bấm hướng thì tự lướt tới con quái trong tầm này
//   pierce: mũi đao đâm xuyên thêm bấy nhiêu mét           wave: false là không có lưỡi khí bay
//   air: số liệu riêng khi đánh trên không, chỉ ghi chỗ khác bản dưới đất. Dưới đất: chân đạp, hông xoay, dồn lên chân trước. Trên không: đao nặng lôi cả người đổ theo, hai chân văng ngược lại

/** Chém bằng đại đao: nhát nào cũng dừng hình lâu hơn kiếm nhẹ một chút để thấy sức nặng. */
const dao = o => ({ type: 'cut', reach: 50, push: 60, energy: 2.4, vang: 32, step: 40, r: 2, sound: 'dao', stop: .07, ...o });

export const SOI = {
  name: 'Thiên Lang', about: 'cao lớn, đại đao, đánh sát',
  model: 'data/soi.bin', blade: 'data/soi_saber.glb', face: 'data/soi_mat.webp',
  vents: { ngoai: ['shin', .327, .594, -.18], trong: ['shin', .144, .594, -.18], de: ['foot', .318, .13, -.137] },
  body: { mid: 12, chest: 13, eye: 16, tall: 18.5, far: 1.13, jog: 1.08, back: [.14, -.01, -.2] },
  // Đại đao đặc, không phải lưỡi năng lượng. carry: khung rút và khung cất của từng động tác, chép từ DAO trong robots/soi.py; ngoài khoảng đó đao nằm sau lưng.
  carry: { Win: [7, 999], Slash: [5, 39], Slash2: [1, 33], Slash3: [1, 40], Slash4: [1, 46], Thrust: [1, 38], Whirl: [1, 99], Parry: [1, 28], Dive: [1, 99], Slam: [1, 36], Cleave: [5, 80],
    AirSlash: [4, 34], AirSlash2: [1, 31], AirSlash3: [1, 35], AirSlash4: [1, 43], AirThrust: [1, 37], AirWhirl: [1, 99], AirParry: [1, 27], AirCleave: [5, 79] },
  arc: { stand: 14, at: 11, r: 17, sure: 22 }, trail: { a: .62, b: 1.62, col: [5, 8, 13] }, wave: { e: 90, w: 15, life: .42, col: [.45, .75, 1] }, thud: 'chat',
  energy: { max: 120, start: 60, regen: 3, ex: 60 },
  vang: { max: 3000, regen: 5 },

  // Bốn nhát nối thành một dòng: bổ chéo, đà kéo sang trái thì quét ngược về phải, đà quét xoay luôn cả vòng, cuối cùng hai tay nện xuống đất
  chain: {
    rest: .7,
    hits: [
      dao({ clip: 'Slash', rate: 1.45, from: 3, on: 11, hit: 14, off: 18, next: 20, roll: -1.1, dmg: 75, daze: 20,
        air: { clip: 'AirSlash', on: 8, hit: 11, off: 16, next: 20, roll: -.75 } }),
      dao({ clip: 'Slash2', rate: 1.3, from: 1, on: 5, hit: 9, off: 14, next: 17, roll: .1, step: 34, dmg: 75, daze: 20,
        air: { clip: 'AirSlash2', roll: .15 } }),
      dao({ clip: 'Slash3', rate: 1.4, from: 2, on: 6, hit: 15, off: 19, next: 23, roll: -.05, round: 25, step: 60, dmg: 95, daze: 28,
        air: { clip: 'AirSlash3', hit: 14, off: 18, next: 22, roll: -.45 } }),
      dao({ clip: 'Slash4', rate: 1.35, from: 3, on: 14, hit: 18, off: 21, next: 32, roll: -1.5, quake: 26, step: 50, dmg: 165, daze: 52, r: 6, heavy: true, stop: .12, energy: 4, vang: 50,
        air: { clip: 'AirSlash4', on: 13, hit: 17, off: 20, next: 30 } }),
    ],
  },
  dash: dao({ clip: 'Thrust', rate: 1.7, from: 3, on: 7, hit: 12, off: 17, next: 25, roll: 0, wave: false, pierce: 26, dmg: 100, daze: 26, push: 90, reach: 70, step: 130, vang: 45,
    air: { clip: 'AirThrust' } }),
  counter: dao({ clip: 'Slash4', rate: 1.7, from: 9, on: 14, hit: 18, off: 21, next: 31, roll: -1.5, quake: 30, dmg: 220, daze: 58, r: 8, reach: 90, heavy: true, stop: .13, safe: .8, energy: 8, vang: 90,
    air: { clip: 'AirSlash4', from: 8, on: 13, hit: 17, off: 20, next: 29 } }),
  riposte: dao({ clip: 'Slash3', rate: 1.75, from: 4, on: 6, hit: 15, off: 19, next: 24, roll: -.05, round: 27, dmg: 185, daze: 55, r: 8, reach: 70, heavy: true, stop: .11, safe: .7, energy: 8, vang: 90,
    air: { clip: 'AirSlash3', hit: 14, off: 18, next: 22, roll: -.45 } }),
  // Vào sân khi đổi robot mà có quái ở gần
  enter: dao({ clip: 'Slash4', rate: 1.6, from: 7, on: 14, hit: 18, off: 21, next: 31, roll: -1.5, quake: 26, dmg: 130, daze: 40, r: 6, reach: 64, heavy: true, stop: .1, safe: .8,
    air: { clip: 'AirSlash4', from: 6, on: 13, hit: 17, off: 20, next: 29 } }),

  parry: { name: 'Dựng đao gạt', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 48, energy: 8, vang: 110, spark: 'blade' },
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // E: phóng người theo mũi đao. Đủ năng lượng: bấm = ba cú nối nhau, mỗi cú một con; giữ = xoay tròn như gió lốc, vừa xoay vừa đi được
  special: { name: 'Nanh sói', icon: 'nanh', move: 'rush', cd: 3, times: 1, far: 46, rate: 1.7, dmg: 120, daze: 26, r: 5, push: 70, pierce: 22, safe: .3, energy: 4, vang: 40 },
  ex: { name: 'Liên hoàn nanh', icon: 'nanh3', move: 'rush', times: 3, far: 70, rate: 2.1, through: true, dmg: 120, daze: 26, r: 6, push: 60, pierce: 0, heavy: true, safe: 1.7, vang: 40 },
  hold: { name: 'Cuồng phong', icon: 'loc', move: 'whirl', wait: .2, time: 2.5, least: .8, rate: 1.9, speed: 46, seek: 80, r: 23, every: .13, dmg: 42, daze: 7, push: 16, heavy: true, end: { clip: 'Slash3', rate: 1.25, from: 16, off: 20, next: 26, air: { clip: 'AirSlash3', off: 19, next: 25 } } },
  slam: { name: 'Phá địa', icon: 'bo', cd: 9, dmg: 300, daze: 50, heavy: true },
  // Q: giơ đao lên trời rồi bổ một nhát chẻ đôi con phố trước mặt, sau đó cuồng lang: nhanh hơn, đau hơn trong ít giây
  ult: { name: 'Khai thiên', icon: 'che', move: 'cleave', rate: 1.2, hit: 44, next: 64, roll: -1.5708, w: 36, reach: 150, dmg: 460, daze: 90, push: 90, r: 9, stop: .16, safe: 2.6, rage: { name: 'Cuồng lang', time: 10, speed: 1.2, dmg: 1.3 } },

  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Phá địa', icon: 'bo', move: 'slam', dmg: 440 }, { name: 'Cuồng phong', icon: 'loc', move: 'whirl', time: 1.3, dmg: 52 }] },
};
