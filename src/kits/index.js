// Danh sách robot chơi được, theo thứ tự trong đội. Thêm robot: viết kits/<tên>.js rồi khai ở đây. Chọn con ra sân trước ở màn mở đầu hoặc bằng ?robot=<tên>.
import { LAN } from './lan.js';
import { SOI } from './soi.js';
import { UNICORN } from './unicorn.js';
import { MIEU } from './mieu.js';
import { HO } from './ho.js';
import { UNG } from './ung.js';
import { CONG } from './cong.js';
import { PHUONG } from './phuong.js';
export const KITS = { cong: CONG, lan: LAN, soi: SOI, unicorn: UNICORN, mieu: MIEU, ho: HO, ung: UNG, phuong: PHUONG };
/** Robot ra sân trước khi người chơi chưa chọn con nào. */
export const HOME = 'cong';
/** Mỗi cách ra chiêu (move) cần những động tác nào. kiem_kit.mjs dựa vào đây để biết mô hình có đủ động tác không. */
export const MOVES = { rockets: ['Missile'], rush: ['Thrust'], beam: ['Charge', 'Beam'], whirl: ['Whirl'], slam: ['Jump', 'Dive', 'Slam'], howl: ['Roar'], cleave: ['Cleave'], gatling: ['Gatling'], laser: ['Laser'], bazooka: ['Bazooka'], pound: ['Pound'], salvo: ['Salvo'], grenade: ['Nade'], snipe: ['Snipe'], kata: ['Kata'], storm: ['Storm'], swarm: ['AirSwarm'], jolt: ['Zap'], current: ['Volt'], thunder: ['AirThunder'] };
