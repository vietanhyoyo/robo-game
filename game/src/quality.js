// Mức đồ hoạ và bộ tự chỉnh độ phân giải. Không đụng tới three.js nên chạy thử riêng bằng node được.
// ratio: độ phân giải lúc đầu; min, max: khoảng được tự chỉnh; samples: khử răng cưa; far: tầm vẽ đồ vật; quai: số quái cùng lúc; khoi: độ dày khói bụi; vun: số gạch vụn tối đa; gan: tầm giữ bản chi tiết của đồ vật (1 = xa nhất); relief: chiều sâu mặt tiền [bắt đầu mờ (m), hết hẳn (m), số bước dò, số bước thêm khi nhìn xiên]
export const LEVELS = {
  thap: { name: 'Thấp', ratio: .65, min: .5, max: .8, samples: 2, far: .45, quai: 4, khoi: .5, vun: 260, gan: .7, relief: [20, 45, 5, 5] },
  vua: { name: 'Vừa', ratio: .8, min: .6, max: 1, samples: 2, far: .55, quai: 6, khoi: .7, vun: 420, gan: .8, relief: [30, 60, 6, 8] },
  cao: { name: 'Cao', ratio: 1, min: .6, max: 1.25, samples: 4, far: 1, quai: 7, khoi: 1, vun: 700, gan: 1, relief: [90, 170, 10, 20] },
};
const KEY = 'do_hoa' /* đổi tên khoá khi đổi mức mặc định, để ai từng chơi cũng mở bằng mức mới */, MACDINH = 'thap';
export const saved = () => { try { const k = localStorage.getItem(KEY); return LEVELS[k] ? k : MACDINH; } catch { return MACDINH; } }, save = k => { try { localStorage.setItem(KEY, k); } catch { /* trình duyệt chặn lưu thì thôi */ } };

/** Van khói: máy đang đuối thì bớt khói bụi mới sinh ra ngay, khỏi đợi bộ chỉnh độ nét (vài giây mới đổi một lần). ms: thời gian khung vừa rồi. Trả về hệ số .5 tới 1. */
export class Relief {
  constructor() { this.ms = 16.7; }
  feed(ms) { this.ms += (Math.min(ms, 60) - this.ms) * .1; return Math.max(.5, Math.min(1, 1 - (this.ms - 18) / 14)); }
}

/** Mỗi giây nhận một số FPS. Hạ độ nét thì phải thấy nhanh hơn mới giữ; không nhanh hơn nghĩa là trình duyệt đang khoá FPS (tiết kiệm pin...) nên trả lại độ nét cũ. */
export class Adapt {
  constructor(level, dpr = 1) { this.use(level, dpr); }
  use(level, dpr = 1) { this.min = level.min; this.top = Math.max(level.min, Math.min(level.max, dpr)); this.ratio = Math.min(level.ratio, this.top); this.slow = this.good = 0; this.skip = 1; this.trial = this.up = null; this.floor = Infinity; }
  set(r) { this.slow = this.good = 0; this.skip = 1; if (Math.abs(r - this.ratio) < .004) return false; this.ratio = r; return true; }
  /** Trả về true khi độ phân giải vừa đổi. */
  feed(fps) {
    if (this.skip) { this.skip--; return false; }   // giây ngay sau khi đổi cỡ ảnh luôn khựng, không tính
    const t = this.trial; if (t) {
      t.sum += fps; if (++t.n < 2) return false; const now = t.sum / t.n; this.trial = null; if (now > t.fps * 1.08) return false;
      if (this.ratio > this.min + .01) { this.trial = { ...t, sum: 0, n: 0 }; return this.set(this.min); }   // chưa thấy ích: thử hẳn mức thấp nhất rồi mới kết luận
      this.floor = t.fps * .85; return this.set(t.from);
    }
    if (this.up) { if (fps < 55) { this.top = this.up.from; this.up = null; return this.set(this.top); } if (--this.up.left <= 0) this.up = null; return false; }
    if (fps < 50) { this.good = 0; if (++this.slow > 1 && this.ratio > this.min + .01 && fps < this.floor) { this.trial = { from: this.ratio, fps, sum: 0, n: 0 }; return this.set(Math.max(this.min, this.ratio * (fps < 35 ? .84 : .92))); } return false; }
    this.slow = 0; if (fps > 58 && this.ratio < this.top - .004 && ++this.good > 9) { this.up = { from: this.ratio, left: 3 }; return this.set(Math.min(this.top, this.ratio * 1.06)); } return false;
  }
}
