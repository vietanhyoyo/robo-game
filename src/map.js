// Bản đồ đang chơi. Phải biết trước khi dựng bất cứ thứ gì, vì cỡ vùng chơi (HALF) nằm trong mọi shader và mọi lưới ô.
export const MAPKEYS = ['pho', 'dao', 'sao', 'thanh', 'vuong'];   // thành phố, đảo khủng long, hành tinh U Minh, thành tường titan, vương quốc hắc ám
export const mapKey = (() => { if (typeof location === 'undefined') return 'pho'; /* chạy bằng node để kiểm bộ chiêu */ let k = new URLSearchParams(location.search).get('map'); try { k ??= localStorage.getItem('map'); } catch { /* trình duyệt chặn lưu thì thôi */ } return MAPKEYS.includes(k) ? k : 'pho'; })();
