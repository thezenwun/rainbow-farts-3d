// Level maps. x grows to the right, z grows toward the camera. Add an island by adding a line.
//   foes: g gnome, b bat, c storm cloud, K Gnome King, G Big Grump gnome, B Big Bat (the big ones take several hits). A slash starts a new wave that pops up when the last one is gone.
//   thorns: [dx, dz].  pads: [x, y, z].  move: [axis, distance, seconds]
//   food: c chili (spicy blast), d donut (star magnet), m marshmallow (bubble shield). Islands with bad guys are extra big.
const I = (x, z, r, foes = '', o = {}) => ({ x, z, r, y: 0, foes, ...o });
export const LEVELS = [
  { name: 'Puddle Meadow', style: 'meadow', par: 75, islands: [
    I(0, 0, 3.6), I(10.5, -1, 4, 'g', { food: 'm' }), I(23, 2, 4.8, 'g/gG', { food: 'cd' }), I(35, -4, 3.8, 'B', { food: 'd' }), I(47, 0, 5.8, 'gg/Ggb', { food: 'cm' })] },
  { name: 'Bat Breakfast', style: 'peach', par: 110, islands: [
    I(0, 0, 3.4), I(12.5, 0, 4.2, 'b/Bb', { food: 'c' }), I(25, -5, 4.6, 'gb/Gg', { food: 'md' }), I(33, 6, 3.6, 'B', { food: 'd' }), I(45, 3, 5, 'gg/Bbg', { y: 1.5, food: 'cm' }), I(58, -4, 4, 'bb/Bb', { y: 1.5, food: 'd' }), I(72, 0, 5.8, 'gg/Gbb/gGb', { food: 'mc' })], pads: [[18.5, -2.5, 2.5], [51.5, 0, 0]] },
  { name: 'Grumble Weather', style: 'lilac', par: 130, islands: [
    I(0, 0, 3.4), I(12, 1, 4.8, 'c', { food: 'cm' }), I(25, -5, 4.2, 'g/cG', { y: 1, food: 'd' }), I(38, 2, 5.2, 'cg/Gg', { thorns: [[-1.8, -1.4]], food: 'mc' }), I(50, -3, 3.6, 'B', { move: ['z', 3, 5], food: 'd' }), I(62, 1, 4.8, 'cB/bG', { y: 1.5, food: 'cm' }), I(76, -2, 6, 'cGg/cc/GbB', { food: 'md' })], pads: [[31.5, -1.5, -1], [68.6, 0.5, 0]] },
  { name: 'Sunset Scramble', style: 'sunset', par: 150, islands: [
    I(0, 0, 3.4), I(12, -4, 4, 'gb/Gg', { food: 'cm' }), I(24, 2, 3.6, 'Bb', { move: ['x', 2, 5], food: 'd' }), I(36.5, -2, 5.2, 'cg/cGg', { thorns: [[2, 1.2], [-2.2, -1.6]], food: 'mc' }), I(47, 7, 3.6, 'b/B', { y: 2, food: 'd' }), I(59, 0, 4.8, 'cB/cbB', { y: 3, food: 'cm' }), I(71, -6, 3.8, 'g/G', { move: ['z', 3, 6], y: 1.5, food: 'd' }), I(85, 0, 6.2, 'cGg/bBb/ccG', { thorns: [[0, -3]], food: 'mc' })], pads: [[42.5, 2, 1.3], [65.5, -3, 1], [77.2, -3, -1.2]] },
  { name: 'The Gnome King', style: 'throne', par: 120, boss: true, islands: [
    I(0, 0, 3.4), I(12, 1, 4.4, 'gb/Gg', { food: 'mc' }), I(31, 0, 9.4, 'K', { bare: true, food: 'cmd' })] },
];
// The arena: one big island and three small ones, all inside one flight. Bad guys keep popping in (see main.js).
export const RUSH = { name: 'Gnome Rush', style: 'meadow', rush: true, islands: [I(0, 0, 7), I(-12.8, 0.5, 3), I(12.8, 0.5, 3), I(0, -12, 3)] };
