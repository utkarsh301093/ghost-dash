// San Francisco: what gets in the way. Pure logic, see LEVELS.md.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const near = (rand, lastY, by, lo, hi) => { let y = lastY + (rand() < .5 ? -1 : 1) * (by * (.5 + .5 * rand())); if (y < lo) y = lo + (lo - y) * .6; if (y > hi) y = hi - (y - hi) * .6; return clamp(y, lo, hi); };
export const FLOORH = 1.5, CAR = { len: 8.4, top: 3.55, v: 3.2 }, DRONES = [-5, 0, 5], THREAD = 15, WIND = 8.5;
/* the middle of the opening through the suspender cables, u from -.5 (way in) to .5 (way out) */
export const threadY = (o, u) => o.base + o.amp * (8 * u * u - 1);
const wall = (x0, x1, lo, hi) => [['b', x0, -5, x1, lo], ['b', x0, hi, x1, 22]];

let order = [];
export default {
  key: 'sanfrancisco', name: 'San Francisco', at: 'in', cells: ['Surprise meetings', 'Scope creep', 'Slack pings'],
  /* hop, squeeze, weave, climb, float, thread, and then the great orange towers */
  plan({ rand, p, last, n }) {
    if (!n) { const third = rand() < .5 ? 'cablecar' : 'wind'; order = rand() < .5 ? ['meeting', third, 'ping', 'scope'] : ['meeting', 'ping', third, 'scope']; }
    if (n < order.length) return order[n];
    if (last !== 'thread' && last !== 'gate') return 'thread';
    return 'gate';
  },
  hazards: {
    /* a stack of glass meeting rooms: the upper ones drop in on you */
    meeting: { name: 'Surprise meetings',
      make({ rand, gap, lastY }) { return { gap, w: 2.6, y: near(rand, lastY, 3, 3.6, 7.8), rest: .82, variant: rand() < .5 ? 0 : 1 }; },
      pose(o, t) { o.up = 5 * (1 - ease((3 - (o.at - t)) / 1.3)); },
      shapes: o => wall(o.x - 1.22, o.x + 1.22, o.y - o.gap / 2, o.y + o.gap / 2 + o.up) },
    /* a cable car rolls down the hill towards you: hop over it */
    cablecar: { name: 'Cable cars',
      make({ rand }) { return { w: 5, y: 6.2, rest: .8, variant: rand() < .5 ? 0 : 1 }; },
      pose(o, t) { o.cx = o.x + CAR.v * (o.at - t); },
      shapes: o => { const c = o.cx === undefined ? o.x : o.cx; return [['b', c - 4.1, -5, c + 4.1, 3.1], ['b', c - 3.7, 3, c + 3.7, CAR.top]]; } },
    /* three drones, each bouncing on the beat with a message */
    ping: { name: 'Slack pings',
      make({ rand, speed, gap }) { const up = rand() < .5 ? 1 : -1; return { w: 11.6, up, speed, off: 1.3 + (gap - 3.7) * .25, mid: 5.9 + rand() * .5, y: 6, rest: .85, d: [0, 0, 0] }; },
      pose(o, t) { const beat = 1.15; for (let i = 0; i < 3; i++) { const at = o.at + DRONES[i] / o.speed, side = (i % 2 ? -1 : 1) * o.up, b = Math.abs(Math.sin((t - at) / beat * Math.PI)); o.d[i] = o.mid + side * (o.off + 1.7 * b); }
        const k = clamp(Math.floor((t - o.at) * o.speed / 5 + 1.62), 0, 2); o.y = o.mid - (k % 2 ? -1 : 1) * o.up * 1.35; },
      shapes: o => o.d.map((y, i) => ['b', o.x + DRONES[i] - .85, y - .55, o.x + DRONES[i] + .85, y + .62]) },
    /* a roadmap that gets taller as you come closer, and a crane with the next idea ready */
    scope: { name: 'Scope creep',
      make({ rand, gap, lastY }) { return { gap, w: 2.8, y: clamp(6.6 + rand() * 1.9, 6.4, Math.min(8.6, lastY + 3.6)), rest: .85, variant: rand() < .5 ? 0 : 1, grow: 0 }; },
      pose(o, t) { const s = o.at - t; o.grow = 0; for (let i = 0; i < 3; i++) o.grow += 1 - ease((1.5 + i * .62 + .34 - s) / .34); o.sway = Math.sin(t * 1.7) * .12; },
      shapes: o => wall(o.x - 1.25, o.x + 1.25, o.y - o.gap / 2 - (o.grow || 0) * FLOORH, o.y + o.gap / 2) },
    /* fog shoots up over the sea wall and carries you towards the parrots */
    wind: { name: 'Parrots in the updraft',
      make({ rand, gap }) { const y = 4 + rand() * 1; return { gap, y, top: y + 3.35, w: WIND, rest: .9 }; },
      shapes: o => [['b', o.x - WIND / 2 + .6, o.top, o.x + WIND / 2 - .6, 22]],
      force: (o, x) => Math.abs(x - o.x) < WIND / 2 ? 11.5 * Math.min(1, (WIND / 2 - Math.abs(x - o.x)) / .8) : 0 },
    /* down and up again between the cables and the deck of the bridge */
    thread: { name: 'Bridge cables',
      make({ rand, gap, speed }) { const amp = rand() < .6 ? 1.2 : -1.1, o = { gap, amp, base: 5.6 + rand() * .8, w: THREAD, speed, rest: .92 }; o.y = threadY(o, -.5); o.cups = [-.36, -.12, .12, .36].map(u => [u * THREAD, threadY(o, u)]); return o; },
      pose(o, t) { o.y = threadY(o, clamp((t - o.at + .12) * o.speed / THREAD, -.5, .5)); },
      shapes: o => { const s = [], n = 10; for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, y = threadY(o, u), a = o.x + (i / n - .5) * THREAD; s.push(...wall(a, a + THREAD / n, y - o.gap / 2, y + o.gap / 2)); } return s; } },
    /* finale: through the bridge towers while the fog heaves up and down below */
    gate: { name: 'Fog at the Golden Gate',
      make({ rand, gap, lastY }) { return { gap, w: 3.2, y: near(rand, lastY, 3.2, 3.9, 7.6), rest: .8, variant: rand() < .5 ? 0 : 1 }; },
      pose(o, t) { const b = (o.at - t) / 2.3; o.fog = o.y - o.gap / 2 + 1.5 * (.5 - .5 * Math.cos(b * 6.2832)); },
      shapes: o => wall(o.x - 1.45, o.x + 1.45, o.fog === undefined ? o.y - o.gap / 2 : o.fog, o.y + o.gap / 2),
      force: (o, x) => Math.abs(x - o.x) < 3.2 ? 6 : 0 }
  }
};
