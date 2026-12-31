// Danh sách robot chơi được, theo thứ tự trong đội. Thêm robot: viết kits/<tên>.js rồi khai ở đây. Chọn con ra sân trước ở màn mở đầu hoặc bằng ?robot=<tên>.
import { LAN } from './lan.js';
import { SOI } from './soi.js';
export const KITS = { lan: LAN, soi: SOI };
/** Mỗi cách ra chiêu (move) cần những động tác nào. kiem_kit.mjs dựa vào đây để biết mô hình có đủ động tác không. */
export const MOVES = { rockets: ['Missile'], rush: ['Thrust'], beam: ['Charge', 'Beam'], whirl: ['Whirl'], slam: ['Jump', 'Dive', 'Slam'], howl: ['Roar'], cleave: ['Cleave'] };
