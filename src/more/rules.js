// Obstacles that more than one chapter uses. Each chapter gives them its own name and look. Pure logic, see LEVELS.md.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const metres = (T, p) => (T.speedStart * p + (T.speedEnd - T.speedStart) * p * p / 2) * T.chapterSeconds;
export const mix = (rand, last, list) => { const l = list.filter(k => k !== last); return l[Math.floor(rand() * l.length)]; };
/* a line through [dx, y] points, read a touch ahead of where Boo is now */
const line = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * ease((x - a[0]) / (b[0] - a[0])); } return pts[pts.length - 1][1]; };

/* a wall with a gold bolt on it: take the espresso and smash through, or squeeze through the slot */
export const WALL = 2.3;
export const wall = name => ({ name, make({ rand, gap, lastY }) { const up = lastY > 6.2 ? 0 : lastY < 5.8 ? 1 : +(rand() < .5), y = up ? 7.9 + rand() * .7 : 3.6 + rand() * .6; return { w: WALL, y, g: gap * .84, up, bolt: y + (up ? -3.7 : 3.7), shot: [-6.4, y + (up ? -2.9 : 2.9)], rest: 1.05 }; },
  shapes: o => [['b', o.x - WALL / 2 + .1, -5, o.x + WALL / 2 - .1, o.y - o.g / 2], ['b', o.x - WALL / 2 + .1, o.y + o.g / 2, o.x + WALL / 2 - .1, 22]] });

/* a two-bladed fan as tall as a house. It turns the way Boo is going, so fly over or under the middle and go round with it */
export const BLADE = 4.1;
export const fan = name => ({ name, make({ rand, lastY }) { const up = lastY > 6.6 ? 1 : lastY < 5.4 ? -1 : rand() < .5 ? 1 : -1; return { w: 7.6, up, y: 6 + up * 2.9, a: 0, rest: .95 }; },
  pose(o, t) { o.a = -o.up * 1.9 * (t - o.at); },
  shapes: o => { const s = [['c', o.x, 6, .75]]; for (const q of [-1, 1]) for (let d = 1.2; d < BLADE; d += .55) s.push(['c', o.x + q * Math.cos(o.a) * d, 6 + q * Math.sin(o.a) * d, .34]); return s; } });

/* three things drop one after another. Over the first, under the second, over the third, or the other way round */
export const DROPS = [-3.7, 0, 3.7], DROPV = 6.2, HANG = 12.6;
export const drops = name => ({ name, make({ rand, lastY, speed }) { const up = lastY < 6 ? 1 : -1, y = 6 + rand() * .5, c = DROPS.map((_, i) => i % 2 ? -up : up), pts = DROPS.map((d, i) => [d, y + c[i] * .85]); return { w: 9.4, v: speed, c, pts, y: pts[0][1], d: [HANG, HANG, HANG], cups: [[0, pts[1][1]]], rest: .95 }; },
  pose(o, t) { const q = t - o.at; o.y = line(o.pts, q * o.v + .9); o.d = DROPS.map((d, i) => { const y = o.pts[i][1] - (o.c[i] > 0 ? 2.15 : -2.85), k = q - d / o.v; return Math.min(HANG, y - DROPV * k); }); },
  shapes: o => o.d.flatMap((y, i) => y < -1 ? [] : [['c', o.x + DROPS[i], y, .72]]) });

/* pairs that open and shut together on a beat, and are open as Boo gets there */
export const PAIRS = [-3.9, 0, 3.9], BEAT = 1.5;
export const pulse = name => ({ name, make({ rand, gap, lastY, speed }) { const y = clamp(lastY, 4.9, 7.2), k = rand() < .5 ? 1 : -1, pts = PAIRS.map((d, i) => [d, y + (i % 2 ? k : -k) * .55]); return { w: 10, v: speed, g: gap - .15, pts, y: pts[0][1], h: [2, 2, 2], cups: [[0, pts[1][1]]], rest: .95 }; },
  pose(o, t) { const q = t - o.at; o.y = line(o.pts, q * o.v + .9); o.h = PAIRS.map((d, i) => { const b = (q - d / o.v) / BEAT; return .75 + (o.g / 2 - .75) * (.5 + .5 * Math.cos(b * 6.2832)); }); },
  shapes: o => o.h.flatMap((h, i) => [1, -1].map(s => { const y = o.pts[i][1] + s * (h + .75); return ['b', o.x + PAIRS[i] - 1, y - .72, o.x + PAIRS[i] + 1, y + .72]; })) });

/* four of them thrown one after another, low, high, low, high */
export const BALLS = [-5.7, -1.9, 1.9, 5.7], THROWN = 4.6;
export const volley = name => ({ name, make({ rand, lastY, speed }) { const up = lastY > 6 ? 1 : -1, y = 5.7 + rand() * .7, pts = BALLS.map((d, i) => [d, y + (i % 2 ? -up : up) * .8]); return { w: 13, v: speed, up, pts, y: pts[0][1], b: BALLS.map(() => [0, 0]), rest: .9 }; },
  pose(o, t) { const q = t - o.at; o.y = line(o.pts, q * o.v + 1); o.b = BALLS.map((d, i) => { const k = d / o.v - q; return [o.x + d + THROWN * k, o.pts[i][1] - ((i % 2 ? -o.up : o.up) > 0 ? 2.1 : -2.85) - .3 * k * k + (k > 0 ? .25 * k : 0)]; }); },
  shapes: o => o.b.map(([x, y]) => ['c', x, y, .72]) });

/* a big wheel with five cabins. It is timed so one opening faces you on the way in and another on the way out */
export const WHEEL = 4.7, CABINS = 5;
export const wheel = name => ({ name, make({ speed }) { return { w: WHEEL * 2 + 1.6, v: speed, y: 6.1, c: [], rest: .95, cups: [[0, 6.1]] }; },
  pose(o, t) { const a = (126 - 18 * o.v / WHEEL * (t - o.at)) * Math.PI / 180; o.a = a; o.c = Array.from({ length: CABINS }, (_, i) => { const q = a + i / CABINS * Math.PI * 2; return [Math.cos(q) * WHEEL, Math.sin(q) * WHEEL]; }); },
  shapes: o => o.c.map(([x, y]) => ['b', o.x + x - .85, 6.1 + y - .8, o.x + x + .85, 6.1 + y + .7]) });
