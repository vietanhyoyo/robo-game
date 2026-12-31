// Biểu tượng chiêu, tự vẽ bằng nét vector trong khung 48 x 48. Bộ chiêu của robot gọi theo tên (icon: 'phao').
const S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"', svg = (body, cls = '') => `<svg viewBox="0 0 48 48" class="${cls}" fill="currentColor" aria-hidden="true">${body}</svg>`;

export const ICON = {
  // nút chung của mọi robot
  danh: svg(`<path d="M41 4l3 3-22 25-6-6z"/><path d="M11 23l14 14-3.500 3.500L7.500 26.500z"/><path d="M11.500 33.500l3 3L8 43l-3-3z"/><path ${S} stroke-width="3" d="M6 17A21 21 0 0 1 25 4M44 23a21 21 0 0 1-15 20"/>`),
  phan: svg(`<path d="M44 3L23 29l-5-5z"/><path d="M4 3l21 26 5-5z"/><path d="M12 25l11 11-3 3L9 28zM36 25L25 36l3 3 11-11z"/><path d="M12 35l3 3-6 6-3-3zM36 35l-3 3 6 6 3-3z"/>`),
  ne: svg('<path d="M23 6l18 18-18 18h-9l18-18L14 6z"/><path d="M4 13h11l4 4H4zM2 22h18l2 2-2 2H2zM4 31h15l-4 4H4z" opacity=".75"/>'),
  gat: svg('<path fill-rule="evenodd" d="M22 4l16 6v13c0 11-7 18-16 22C13 41 6 34 6 23V10zm0 5.300L11 13.500V23c0 8 4.600 13.200 11 16.500z"/><path d="M42 3l1.200 5.800L49 10l-5.800 1.200L42 17l-1.200-5.800L35 10l5.800-1.200z"/>'),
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
  tia: svg(`<path d="M2 20h26l18 4-18 4H2z"/><path ${S} stroke-width="3" d="M12 12c4 7 4 17 0 24M21 14c3 6 3 14 0 20"/>`),
};
/** Con chuột với nút trái (0) hoặc phải (1) tô sáng. */
export const MOUSE = i => `<svg viewBox="0 0 22 28" class="chuot" role="img" aria-label="Chuột ${i ? 'phải' : 'trái'}"><path d="${i ? 'M12 2.500c5 .5 8 4 8 9.500h-8z' : 'M10 2.500c-5 .5-8 4-8 9.500h8z'}" fill="#ffd91f"/><rect x="2" y="2" width="18" height="24" rx="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 2v10M2 12h18" stroke="currentColor" stroke-width="1.600"/></svg>`;
