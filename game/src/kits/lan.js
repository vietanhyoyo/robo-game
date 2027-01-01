// Bộ chiêu của robot lân: mọi con số của đòn đánh nằm ở đây, cách ra đòn nằm ở fight.js.
//
// Mốc thời gian (from, on, hit, off, next) tính theo KHUNG HÌNH của động tác, 30 hình/giây, lấy từ ảnh soi khung trong Blender.
//   from: vào đòn từ khung này      hit: khung chạm            next: từ khung này được ra đòn tiếp hoặc bước đi
//   on, off: khung bật và tắt vệt kiếm (chỉ đòn kiếm)          rate: phát nhanh gấp mấy lần
// air: đòn đó khi robot đang rời đất, chỉ ghi những số khác bản dưới đất (động tác Air... và mốc khung của nó). Dưới đất có chỗ để đạp, trên trời thì không, nên hai bản là hai tư thế khác hẳn.
//   Chiêu (Missile, Charge, Beam, Roar, Parry) không cần ghi: game tự tìm động tác 'Air' + tên, mốc khung hai bản giống nhau.
// Sát thương: dmg = máu, daze = độ choáng dồn vào quái, heavy = đòn nặng (trúng quái đang choáng thì mở liên kích).
// Thưởng khi trúng quái: energy = năng lượng, vang = độ vang. reach: tự lao tới quái trong tầm này (m). step: tốc độ dấn khi không có quái.

/** Đấm đá: chạm bằng khớp `bone`, bán kính r. */
const fist = o => ({ type: 'fist', from: 0, reach: 46, push: 45, energy: 1.5, vang: 20, step: 45, sound: 'swing', ...o });
/** Chém: có vệt kiếm và lưỡi khí bay. roll: độ nghiêng lưỡi khí, phải khớp đường kiếm. */
const cut = o => ({ type: 'cut', reach: 50, push: 40, energy: 2, vang: 26, step: 30, r: 2, sound: 'slash', ...o });

export const LAN = {
  name: 'Lân', about: 'cân bằng, kiếm lửa, bắn xa',
  model: 'data/lan.bin', blade: 'data/lan_saber.glb', face: 'data/lan_mat.webp',
  // Miệng phụt ở chân trái lúc đứng thẳng, mét trong mô hình [xương, trái, lên, trước]; bên phải tự lật. Số lấy từ leg() trong blender/scripts/robots/lan.py.
  vents: { ngoai: ['shin', .372, .276, -.027], trong: ['shin', .156, .258, -.027], de: ['foot', .30, .03, -.048] },
  // Vóc người, mét trong game. mid: tâm nghiêng người; chest: chỗ ra đòn; eye: chỗ máy quay nhìn; tall: chiều cao va chạm; far: máy quay lùi xa gấp mấy lần;
  // jog: tốc độ chạy so với lân (nhịp chân game tự khớp theo bước dài của động tác); back: miệng phụt sau lưng tính từ xương backpack
  body: { mid: 8.2, chest: 9, eye: 13.2, tall: 15.5, far: 1, jog: 1, back: [.17, -.02, -.16] },
  // arc: đứng cách quái bao xa để chém, tâm và bán kính vùng chém, đứng gần cỡ nào thì chắc trúng. trail: hai đầu vệt kiếm tính từ chuôi, màu. wave: lưỡi khí bay
  arc: { stand: 9, at: 8, r: 13, sure: 17 }, trail: { a: .5, b: .99, col: [15, 6, 1.4] }, wave: { e: 190, w: 17, life: 1.5, col: [1, .5, .12] }, thud: 'punch',
  energy: { max: 120, start: 60, regen: 3, ex: 60 },   // regen: mỗi giây; ex: giá một lần cường hoá
  vang: { max: 3000, regen: 5 },                       // độ vang: đầy thì đánh được tuyệt kỹ

  // Chuột trái: năm nhịp nối nhau, để nguội `rest` giây thì quay về nhịp đầu
  chain: {
    rest: .55,
    hits: [
      fist({ clip: 'Punch', rate: 2.15, from: 1, hit: 12.5, next: 20, bone: 'hand_R', r: 8.5, dmg: 45, daze: 10,
        air: { clip: 'AirPunch', rate: 2, from: 1, hit: 10.5, next: 18 } }),
      fist({ clip: 'PunchL', rate: 2.15, from: 1, hit: 10.5, next: 18, bone: 'hand_L', r: 8.5, dmg: 45, daze: 10,
        air: { clip: 'AirPunchL', rate: 1.8, from: 1, hit: 8.5, next: 16 } }),
      cut({ clip: 'Slash', rate: 1.35, from: 3, on: 8.5, hit: 12, off: 16, next: 20, roll: -.62, dmg: 60, daze: 14,
        air: { clip: 'AirSlash', rate: 1.35, from: 1, on: 5.5, hit: 8.5, off: 12, next: 17, roll: -.72 } }),
      cut({ clip: 'Slash2', rate: 1.3, from: 1, on: 4.5, hit: 8, off: 12, next: 16, roll: -.12, step: 24, dmg: 60, daze: 14,
        air: { clip: 'AirSlash2', rate: 1.3, from: 1, on: 4, hit: 7.5, off: 11, next: 15, roll: -.12 } }),
      cut({ clip: 'Slash3', rate: 1.25, from: 3, on: 11, hit: 14.5, off: 18, next: 28, roll: -1.36, step: 56, dmg: 110, daze: 28, r: 6, heavy: true, slam: true,
        air: { clip: 'AirSlash3', rate: 1.25, from: 2, on: 9.5, hit: 12.5, off: 16, next: 26, roll: -1.45 } }),
    ],
  },
  // Chuột trái ngay sau khi né hoặc đang lướt nhanh
  dash: fist({ clip: 'Kick', rate: 2.1, hit: 15, next: 25, bone: 'foot_R', r: 11.5, dmg: 85, daze: 20, push: 90, reach: 60, step: 90, vang: 40,
    air: { clip: 'AirKick', rate: 2, from: 1, hit: 10.5, next: 20 } }),
  // Chuột trái sau khi né hoàn hảo: bổ thẳng, không dính đòn trong lúc đánh
  counter: cut({ clip: 'Slash3', rate: 1.6, from: 7, on: 11, hit: 14.5, off: 18, next: 26, roll: -1.36, dmg: 170, daze: 45, r: 8, reach: 90, heavy: true, slam: true, safe: .7, energy: 8, vang: 90,
    air: { clip: 'AirSlash3', rate: 1.5, from: 6, on: 9.5, hit: 12.5, off: 16, next: 25, roll: -1.45 } }),
  // Chuột trái sau khi gạt đòn: quét ngang
  riposte: cut({ clip: 'Slash2', rate: 1.35, from: 1, on: 4.5, hit: 8, off: 12, next: 18, roll: -.12, dmg: 150, daze: 45, r: 8, reach: 70, heavy: true, safe: .6, energy: 8, vang: 90,
    air: { clip: 'AirSlash2', rate: 1.3, from: 1, on: 4, hit: 7.5, off: 11, next: 17, roll: -.12 } }),

  // Vào sân khi đổi robot mà có quái ở gần
  enter: fist({ clip: 'Kick', rate: 2.1, hit: 15, next: 25, bone: 'foot_R', r: 11.5, dmg: 95, daze: 28, push: 90, reach: 64, step: 90, safe: .8, vang: 40,
    air: { clip: 'AirKick', rate: 2, from: 1, hit: 10.5, next: 20 } }),

  // Gạt đòn, khi bấm F lúc quái chớp vàng. window: khoảng chờ nếu giơ tay mà chưa thấy đòn nào; daze dồn cho quái bị gạt
  parry: { name: 'Gạt đòn', clip: 'Parry', rate: 1.3, hit: 5, window: .3, cd: .7, daze: 40, energy: 8, vang: 110, spark: 'hand_L' },
  // Né: thấy chớp rồi mới né thì luôn là né hoàn hảo (SOON trong mobs.js); evade = né trước cả lúc có chớp thì trong bấy nhiêu giây đòn chạm vẫn tính; vital = thời gian cả phố chậm lại; pair = số cú né liền nhau trước khi phải nghỉ
  dodge: { evade: .3, safe: .38, vital: 1.1, counter: 1.4, pair: 2, gap: .28, rest: .85, energy: 8, vang: 90 },

  // move: cách ra chiêu, tên hàm trong fight.js; danh sách ở kits/index.js
  // E: pháo hoa. Đủ năng lượng thì mạnh lên: bấm = ex, giữ quá `wait` giây = hold
  special: { name: 'Pháo hoa', icon: 'phao', move: 'rockets', cd: 2.5, volleys: 1, dmg: 40, daze: 8 },
  ex: { name: 'Bão pháo hoa', icon: 'bao', move: 'rockets', volleys: 4, dmg: 38, daze: 9, heavy: true, safe: .8 },
  hold: { name: 'Pháo lân', icon: 'tia', move: 'beam', wait: .2, time: 2.6, dmg: 26, daze: 5, heavy: true },
  // R: giáng thế. Q: tuyệt kỹ, cần đầy độ vang
  slam: { name: 'Giáng thế', icon: 'giang', cd: 9, dmg: 280, daze: 40, heavy: true },
  ult: { name: 'Lân gầm', icon: 'gam', move: 'howl', dmg: 190, daze: 60, safe: 2.2 },

  // Liên kích: đòn nặng trúng quái đang choáng thì cả phố khựng lại, chọn một trong hai
  link: { time: 1.8, vang: 150, energy: 10, picks: [{ name: 'Giáng thế', icon: 'giang', move: 'slam', dmg: 420 }, { name: 'Pháo lân', icon: 'tia', move: 'beam', time: 1.3, dmg: 34 }] },
};
