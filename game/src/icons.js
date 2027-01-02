// Biểu tượng chiêu, tự vẽ bằng nét vector trong khung 48 x 48. Bộ chiêu của robot gọi theo tên (icon: 'phao').
const S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"', svg = (body, cls = '') => `<svg viewBox="0 0 48 48" class="${cls}" fill="currentColor" aria-hidden="true">${body}</svg>`;

export const ICON = {
  // nút chung của mọi robot
  danh: svg(`<path d="M41 4l3 3-22 25-6-6z"/><path d="M11 23l14 14-3.500 3.500L7.500 26.500z"/><path d="M11.500 33.500l3 3L8 43l-3-3z"/><path ${S} stroke-width="3" d="M6 17A21 21 0 0 1 25 4M44 23a21 21 0 0 1-15 20"/>`),
  phan: svg(`<path d="M44 3L23 29l-5-5z"/><path d="M4 3l21 26 5-5z"/><path d="M12 25l11 11-3 3L9 28zM36 25L25 36l3 3 11-11z"/><path d="M12 35l3 3-6 6-3-3zM36 35l-3 3 6 6 3-3z"/>`),
  ne: svg('<path d="M23 6l18 18-18 18h-9l18-18L14 6z"/><path d="M4 13h11l4 4H4zM2 22h18l2 2-2 2H2zM4 31h15l-4 4H4z" opacity=".75"/>'),
  gat: svg('<path fill-rule="evenodd" d="M22 4l16 6v13c0 11-7 18-16 22C13 41 6 34 6 23V10zm0 5.300L11 13.500V23c0 8 4.600 13.200 11 16.500z"/><path d="M42 3l1.200 5.800L49 10l-5.800 1.200L42 17l-1.200-5.800L35 10l5.800-1.200z"/>'),
  sung: svg('<path d="M3 20h27v-4h4v4h12v4H34v4H21l-3 8h-6l2-8H8l-5 7z"/><path d="M19 11h11v3H19z" opacity=".75"/>'),   // ô đánh thường của robot cầm súng
  dam: svg(`<path d="M15 15h5v9h-5zM21.500 13h5v11h-5zM28 14h5v10h-5zM34.500 16.500h4.500V25h-4.500z"/><path d="M10 20h3.500v6H39v5c0 6-4 10-10 10H21c-7 0-11-5-11-11z"/><path ${S} stroke-width="3" d="M24 8V2M36 10l4-5M12 10L8 5"/>`),   // ô đánh thường lúc quái đứng trong tầm tay của robot súng
  // chiêu riêng
  phao: svg(`<path ${S} stroke-width="3.400" d="M24 11V4M24 27v5M16 19H9M39 19h-7M18.400 13.400l-5-5M29.600 13.400l5-5M18.400 24.600l-5 5M29.600 24.600l5 5"/><circle cx="24" cy="19" r="3.600"/><path d="M22 34h4l-1 11h-2z"/>`),
  bao: svg(`<path ${S} stroke-width="3" d="M24 8V3M24 20v4M18 14h-5M35 14h-5M20 10l-3.500-3.500M28 10l3.500-3.500M20 18l-3.500 3.500M28 18l3.500 3.500"/><circle cx="24" cy="14" r="3"/><path d="M22.500 27h3L25 46h-2zM9 27l3-1.500L18 43l-2 1zM39 27l-3-1.500L30 43l2 1z"/><circle cx="8.500" cy="21" r="3.200"/><circle cx="39.500" cy="21" r="3.200"/>`),
  giang: svg(`<path d="M18 2h12v17h9L24 35 9 19h9z"/><path ${S} stroke-width="3.200" d="M3 41l10-4 6 6 8-5 7 5 11-5"/>`),
  gam: svg('<path fill-rule="evenodd" d="M24 12l5-10 3 9 12-5-4 12 4 9-8 4-2 8-10 7-10-7-2-8-8-4 4-9L4 6l12 5 3-9zM14 20l2 6 6-1zM34 20l-2 6-6-1zM17 32l4 7h6l4-7z"/>'),
  nanh: svg('<path d="M45 3L25 33l-8 3-3 8-4-4-6 2 2-6-4-4 8-3 3-8z"/><path d="M3 12h15l-4 4H3zM8 21h7l-4 4H8z" opacity=".75"/>'),
  nanh3: svg('<path d="M46 2L31 24l-8-2 2-7zM46 18L30 37l-8-3 3-7zM30 2L13 21l-8-3 4-6z"/><path d="M19 28l-9 9 1 4-4-1-5 5 1-6 5-4 9-9z"/>'),
  loc: svg(`<path ${S} stroke-width="4" d="M6 14c6-8 26-9 34-2 5 5-3 10-12 10M42 25c-3 8-20 11-28 6-5-4 1-8 8-8M34 39c-4 5-13 6-19 3"/><path d="M36 4l11 7-11 7zM12 31L2 27l3 11z"/>`),
  bo: svg(`<path d="M20 2h8v20h6L24 37 14 22h6z"/><path ${S} stroke-width="3" d="M24 39l-7 4-6-3-8 5M24 39l6 5 7-4 8 4"/><path d="M12 18l-6-6 1 9zM36 18l6-6-1 9z"/>`),
  che: svg('<path d="M27 1l5 6-6 40-5-6z"/><path d="M3 45l5-19 4 6 4-7 1 20zM45 45l-5-19-4 6-3-5-3 18z"/><path d="M13 5l6 9-9-4zM42 6l-7 8 9-3z" opacity=".75"/>'),
  doi: svg(`<path ${S} stroke-width="4.500" d="M8 18h27M40 30H13"/><path d="M31 8l13 10-13 10zM17 20L4 30l13 10z"/>`),
  tenlua: svg('<path d="M45 3c-9 0-16 3-22 10l-9 2-6 8 8 1 8 8 1 8 8-6 2-9c7-6 10-13 10-22zM32 20a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" fill-rule="evenodd"/><path d="M12 29l7 7-5 3-2 6-3-6-6-3 6-2z" opacity=".75"/>'),
  mualua: svg('<path d="M24 3l5 7v14l4 5v4H15v-4l4-5V10z"/><path d="M9 13l4 5v9l3 4v3H2v-3l3-4v-9zM39 13l4 5v9l3 4v3H32v-3l3-4v-9z"/><path d="M20 36h8l-4 10zM6 37h6l-3 8zM36 37h6l-3 8z" opacity=".75"/>'),
  laze: svg('<path d="M2 20h15v-5h6v5h27v8H23v5h-6v-5H2z"/><path d="M28 11l12-7-6 10zM28 37l12 7-6-10z" opacity=".75"/>'),   // ô đánh thường lúc đang giữ tia laze
  baodan: svg('<path d="M2 15h16v-3h5v24h-5v-3H2z"/><path d="M26 13h13v4H26zM26 22h20v4H26zM26 31h13v4H26z"/><path d="M42 13h4v4h-4zM42 31h4v4h-4z" opacity=".75"/>'),
  songphao: svg('<path d="M3 9l25-4 1 9L4 18zM3 30l25 4-1 9-25-4z"/><path d="M33 9l4-6 1 6 8-1-6 5 4 5-7-2-3 5-1-6zM33 36l7-4-1 6 7 2-7 2 1 6-5-4-5 2z"/>'),
  toanhoa: svg(`<path d="M2 21h29l15 3-15 3H2z"/><path d="M7 9l24-5 1 5L8 15zM7 39l24 5 1-5-24-6z"/><path ${S} stroke-width="3" d="M37 9l6-3M38 15l7-1M37 39l6 3M38 33l7 1"/>`),
  tia: svg(`<path d="M2 20h26l18 4-18 4H2z"/><path ${S} stroke-width="3" d="M12 12c4 7 4 17 0 24M21 14c3 6 3 14 0 20"/>`),
  // pháo tay, tên lửa và nắm đấm của robot to đỏ
  phaotay: svg('<path d="M3 11h22v9H3zM27 12.500h10v6H27zM3 28h22v9H3zM27 29.500h10v6H27z"/><path d="M39 13h7v5h-7zM39 30h7v5h-7z" opacity=".75"/>'),
  doitenlua: svg('<path d="M9 20l4-7 4 7v13H9zM20 13l4-9 4 9v20h-8zM31 20l4-7 4 7v13h-8z"/><path d="M10 36h6l-3 8zM20.500 36h7L24 47zM32 36h6l-3 8z" opacity=".75"/>'),
  baotenlua: svg('<path d="M30 7l12 4-12 4H14l-4-4 4-4zM32 20l12 4-12 4H16l-4-4 4-4zM30 33l12 4-12 4H14l-4-4 4-4z"/><path d="M8 9v4H2zM10 22v4H2zM8 35v4H2z" opacity=".75"/>'),
  chandia: svg(`<path d="M9 5h11l3 4v9l-4 5h-9l-4-6V9zM28 5h11l3 4v8l-4 6h-9l-4-5V9z"/><path ${S} stroke-width="3.200" d="M24 27l-5 6 8 4-5 8M15 30l-9 5 3 8M33 30l9 5-3 8"/>`),
  thienthach: svg(`<circle cx="32" cy="33" r="11"/><path d="M23 24L4 3l9 18zM29 20L19 2l13 17zM20 31L2 20l17 15z"/><path d="M28 29l5 2 1 6-6 1-3-5z" fill="#000" opacity=".35"/>`),
  phaobung: svg(`<circle cx="14" cy="24" r="11"/><path d="M27 15l19 5v8l-19 5c3-6 3-12 0-18z"/><path ${S} stroke-width="3" d="M14 6V2M14 46v-4M3 10L1 8M3 38l-2 2"/>`),
  // song đao và cánh
  songdao: svg('<path d="M44 3l1 7-25 25-7-7L37 4z"/><path d="M4 3l-1 7 15 15 7-7L11 4z"/><path d="M30 30l-3 3 8 8 3-3z"/><path d="M9 29l11 11-3 3-4-4-6 6-4-4 6-6-3-3zM39 32l4 4 3 8-8-3-3-4z"/>'),
  enluon: svg(`<path d="M46 6c-10 1-17 5-22 12C17 15 9 15 2 18c8 1 14 4 18 9-1 6 0 12 3 18 2-7 5-12 10-16C39 23 43 15 46 6z"/><path ${S} stroke-width="3" d="M3 33h9M5 41h10"/>`),
  nguyen: svg(`<path d="M46 3c-7 1-12 4-15 8-5-2-10-2-15 0 6 1 10 3 12 7-1 4 0 8 2 12 1-5 4-8 7-11 5-4 8-9 9-16z"/><path ${S} stroke-width="3.200" d="M3 14l16 20M19 14L3 34M26 34l10 11M36 34L26 45"/>`),
  loccanh: svg(`<path d="M24 20C20 10 11 5 2 7c9 2 13 8 14 17zM24 28c4 10 13 15 22 13-9-2-13-8-14-17zM20 24C10 28 5 37 7 46c2-9 8-13 17-14zM28 24c10-4 15-13 13-22-2 9-8 13-17 14z"/><circle cx="24" cy="24" r="3.400"/>`),
  ungkich: svg(`<path d="M24 38l-6-13L2 6l17 7 5 6 5-6L46 6 30 25z"/><path ${S} stroke-width="3" d="M24 41l-8 4M24 41l8 4M9 33l5 5M39 33l-5 5"/>`),
  xetroi: svg(`<path d="M45 2L28 22l-3 4L5 46l14-24 4-5z"/><path d="M3 2l17 20 3 4 20 20-14-24-4-5z"/><path ${S} stroke-width="2.800" d="M24 3v6M24 39v6M3 24h6M39 24h6"/>`),
  // súng trường của robot chạy bộ
  xadan: svg(`<path d="M2 21h20v-4h4v4h6v5H20l-3 9h-6l2-9H8l-5 6z"/><path ${S} stroke-width="3" d="M36 23.500h10M35 16l8-5M35 31l8 5"/><path d="M13 6l6 3-6 3zM21 6l6 3-6 3zM5 6l6 3-6 3z" opacity=".75"/>`),
  xuyen: svg(`<path d="M5 20h20l9 4-9 4H5z"/><path ${S} stroke-width="3.400" d="M28 7v9M28 32v9M38 10v28"/><path d="M36 21h6l5 3-5 3h-6z"/>`),
  luudan: svg(`<path d="M16 20h16l3 6v11l-5 8H18l-5-8V26z"/><path d="M19 11h10v7H19z"/><path ${S} stroke-width="3" d="M30 12c6-1 9 3 8 9M19 13l-6-4"/>`),
  luudan3: svg('<path d="M18 8h12l2 4v8l-3 5H19l-3-5v-8zM20 2h8v4h-8zM4 27h12l2 4v8l-3 5H5l-3-5v-8zM6 21h8v4H6zM32 27h12l2 4v8l-3 5H33l-3-5v-8zM34 21h8v4h-8z"/>'),
  xuyenpho: svg(`<path d="M1 21.500h34v-5L47 24l-12 7.500v-5H1z"/><path d="M9 4h9v14H9zM22 8h8v10h-8zM9 30h9v14H9zM22 30h8v10h-8z" opacity=".75"/>`),
  vukhuc: svg(`<circle cx="24" cy="24" r="5.500"/><path ${S} stroke-width="3.600" d="M10.500 32A16 16 0 0 1 24 8M37.500 16A16 16 0 0 1 24 40"/><path d="M22 2l9 6-9 6zM26 34l-9 6 9 6z"/><path ${S} stroke-width="2.600" d="M4 24H1M47 24h-3M8 8L6 6M42 42l-2-2M42 6l-2 2M6 42l2-2"/>`),
  // súng, khiên và phễu bay
  khienset: svg('<path d="M6 4l14-2 12 3v17L20 46 6 24z" opacity=".55"/><path d="M33 3L19 25h9l-5 20 20-26H32l8-16z"/>'),
  tiaset: svg('<path d="M2 30l17-15 1 8 13-10 1 7 12-9-10 18-2-7-12 11-1-8-13 11z"/><path d="M36 30l8 4-6 1 3 8-9-8 5-1zM8 12l6-7 1 7z" opacity=".75"/>'),
  chuoiset: svg(`<path d="M2 12l13 3-3 4 14 3-3 4 15 4-16-1 2-4-14-2 3-4z"/><circle cx="17" cy="33" r="5"/><circle cx="40" cy="13" r="5"/><circle cx="41" cy="39" r="6"/><path ${S} stroke-width="3" d="M22 33l5-4 3 7 6 1M40 18l-3 6 6 3-2 6"/>`),
  luongset: svg(`<path d="M3 17l12-4v22L3 31z"/><path ${S} stroke-width="4" d="M17 24l7-7 5 12 7-14 4 11 6-5"/><path ${S} stroke-width="2.500" d="M17 17l8-8 6 6 9-9M17 31l7 8 7-6 9 8" opacity=".75"/>`),
  loiphao: svg('<path d="M2 20h27V13l17 11-17 11v-7H2z"/><path d="M13 3l-5 9h5l-3 6 9-9h-5l4-6zM20 45l5-9h-5l3-6-9 9h5l-4 6z" opacity=".8"/>'),
  giangset: svg('<path d="M27 1L13 23h9l-6 15 19-21h-9l8-16z"/><path d="M9 4L3 16h4l-3 9 9-13H8l4-8zM43 8l-6 10h4l-4 9 10-13h-5l4-6z" opacity=".75"/><path d="M4 41l12 1 3-3 6 4 7-4 4 3 9-1-9 5H13z"/>'),
  loiphuong: svg('<path d="M24 8l4 9-2 8 5 8-4-1-3 13-3-13-4 1 5-8-2-8z"/><path d="M20 20L9 4 1 2l5 9-4 1 7 6-4 2 15 7zM28 20L39 4l8-2-5 9 4 1-7 6 4 2-15 7z"/><path d="M15 29L4 31l7 3-3 7 9-7zM33 29l11 2-7 3 3 7-9-7z" opacity=".75"/>'),
  sungkhien: svg('<path d="M4 6h15l3 5v18L12 44 2 32V11z"/><path d="M25 19h14v-4h4v4h4v6h-8v4H29l-2 7h-5l3-9z"/><path d="M8 12h7v14l-3 6-4-5z" opacity=".35" fill="#000"/>'),
  vaiphao: svg('<path d="M3 17h22v-3h5v17h-5v-3H13l-3 9H5l2-9H3z"/><path d="M34 19h7l5 3.500-5 3.500h-7z"/>'),
  vaiphao3: svg('<path d="M2 17h17v-3h5v17h-5v-3H11l-3 9H3l2-9H2z"/><path d="M28 10h11l5 3.500-5 3.500H28zM30 19.500h11l5 3.500-5 3.500H30zM28 29h11l5 3.500-5 3.500H28z"/>'),
  xoeduoi: svg(`<path d="M11.4 40.6L-5.0 32.5L-14.6 33.6L-6.9 39.5zM14.8 34.8L4.6 19.5L-4.3 15.7L-0.5 24.6zM20.6 31.4L19.5 13.1L13.6 5.4L12.5 15.0zM27.4 31.4L35.5 15.0L34.4 5.4L28.5 13.1zM33.2 34.8L48.5 24.6L52.3 15.7L43.4 19.5zM36.6 40.6L54.9 39.5L62.6 33.6L53.0 32.5z"/><circle cx="24" cy="42" r="4.500"/>`),
  tuquang: svg(`<path d="M17.0 16.0L19.6 10.7L17.0 8.0L14.4 10.7zM23.9 20.0L29.8 19.6L30.9 16.0L27.2 15.1zM23.9 28.0L27.2 32.9L30.9 32.0L29.8 28.4zM17.0 32.0L14.4 37.3L17.0 40.0L19.6 37.3zM10.1 28.0L4.2 28.4L3.1 32.0L6.8 32.9zM10.1 20.0L6.8 15.1L3.1 16.0L4.2 19.6z"/><path d="M14 21.500h25L47 24l-8 2.500H14z"/>`),
  longvu: svg(`<path d="M24.0 33.0L20.6 42.3L24.0 47.0L27.4 42.3zM16.2 28.5L6.4 30.2L4.1 35.5L9.8 36.1zM16.2 19.5L9.8 11.9L4.1 12.5L6.4 17.8zM24.0 15.0L27.4 5.7L24.0 1.0L20.6 5.7zM31.8 19.5L41.6 17.8L43.9 12.5L38.2 11.9zM31.8 28.5L38.2 36.1L43.9 35.5L41.6 30.2z"/><circle cx="24" cy="24" r="4"/>`),
  khaibinh: svg(`<path d="M9.1 43.4L-8.5 38.4L-17.8 40.6L-9.2 44.7zM11.0 37.5L-3.0 25.7L-12.4 24.0L-6.2 31.3zM15.2 32.9L7.2 16.4L-0.7 11.0L2.0 20.2zM20.9 30.3L20.3 12.1L15.3 3.9L14.0 13.4zM27.1 30.3L34.0 13.4L32.7 3.9L27.7 12.1zM32.8 32.9L46.0 20.2L48.7 11.0L40.8 16.4zM37.0 37.5L54.2 31.3L60.4 24.0L51.0 25.7zM38.9 43.4L57.2 44.7L65.8 40.6L56.5 38.4z"/><path d="M24 30l3 8 8 3-8 2-3 4-3-4-8-2 8-3z"/>`),
};
/** Con chuột với nút trái (0) hoặc phải (1) tô sáng. */
export const MOUSE = i => `<svg viewBox="0 0 22 28" class="chuot" role="img" aria-label="Chuột ${i ? 'phải' : 'trái'}"><path d="${i ? 'M12 2.500c5 .5 8 4 8 9.500h-8z' : 'M10 2.500c-5 .5-8 4-8 9.500h8z'}" fill="#ffd91f"/><rect x="2" y="2" width="18" height="24" rx="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 2v10M2 12h18" stroke="currentColor" stroke-width="1.600"/></svg>`;
