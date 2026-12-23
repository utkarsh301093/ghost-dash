// San Francisco: what gets in the way. Pure logic, see LEVELS.md.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const near = (rand, lastY, by, lo, hi) => { let y = lastY + (rand() < .5 ? -1 : 1) * (by * (.5 + .5 * rand())); if (y < lo) y = lo + (lo - y) * .6; if (y > hi) y = hi - (y - hi) * .6; return clamp(y, lo, hi); };
export const FLOORH = 1.25, CAR = { len: 8.4, top: 3.55, v: 3.2 }, BOUNCE = 2.1, THREAD = 15, WIND = 8.5;
/* the middle of the opening through the suspender cables, u from -.5 (way in) to .5 (way out) */
export const threadY = (o, u) => o.base + o.amp * (8 * u * u - 1);
const wall = (x0, x1, lo, hi) => [['b', x0, -5, x1, lo], ['b', x0, hi, x1, 22]];

import { wall as smash, pulse, mix } from '../more/rules.js';
let order = [];
export default {
  key: 'sanfrancisco', name: 'San Francisco', at: 'in', cells: ['Meetings', 'Scope creep', 'Slack pings'],
  /* street, waterfront, the bridge in the fog, then Ocean Beach at sunset */
  zones: [{ kind: 'fog', from: .6, to: .75, name: 'Karl the Fog', say: 'You only see what’s near Boo' }],
  plan({ rand, p, last, n, zone }) {
    if (!n) { const two = (a, b) => rand() < .5 ? [a, b] : [b, a]; order = ['meeting', ...two('cablecar', 'ping'), 'paywall', 'drones', ...two('scope', 'wind'), 'cablecar', 'thread', 'paywall']; }
    if (n < order.length) return order[n];
    if (zone === 'fog') return mix(rand, last, ['gate', 'ping', 'gate', 'thread']); if (p > .95) return last === 'paywall' ? 'drones' : 'paywall'; if (p > .75) return mix(rand, last, ['drones', 'wind', 'scope', 'meeting', 'cablecar']);
    const more = ['scope', 'ping', 'cablecar'].filter(k => k !== last); return more[Math.floor(rand() * more.length)];
  },
  hazards: {
    paywall: smash('Paywalls'), drones: pulse('Delivery drones'),
    /* a calendar invite as big as a door slams down in front of you */
    meeting: { name: 'Meetings',
      make({ rand, gap: g, lastY }) { const gap = g * .93; return { gap, w: 2.6, y: near(rand, lastY, 3, 3.6, 6.2), rest: .86 }; },
      pose(o, t) { const s = o.at - t, k = clamp((2.7 - s) / .55, 0, 1), b = clamp((2.15 - s) / .5, 0, 1); o.up = 4.6 * (1 - k * k) + .7 * Math.sin(b * Math.PI) * (1 - b); o.jolt = b > 0 && b < 1 ? Math.sin(b * 19) * .06 * (1 - b) : 0; },
      shapes: o => wall(o.x - 1.3, o.x + 1.3, o.y - o.gap / 2, o.y + o.gap / 2 + o.up) },
    /* a cable car rolls down the hill towards you: hop over it */
    cablecar: { name: 'Cable cars',
      make() { return { w: 5, y: 6.2, rest: .86 }; },
      pose(o, t) { o.cx = o.x + CAR.v * (o.at - t); },
      shapes: o => { const c = o.cx === undefined ? o.x : o.cx; return [['b', c - 4.1, -5, c + 4.1, 3.1], ['b', c - 3.7, 3, c + 3.7, CAR.top]]; } },
    /* one big message that pops up, rings, and bounces on a steady beat. It is at the far end of its bounce when you get there */
    ping: { name: 'Slack pings',
      make({ rand }) { const up = rand() < .5 ? 1 : -1, mid = 5.9 + rand() * .5; return { w: 3, up, mid, y: mid - up * .9, rest: .86 }; },
      pose(o, t) { const s = o.at - t, k = clamp((3.6 - s) / .35, 0, 1), c = Math.cos(s * Math.PI / 1.05); o.by = o.mid + o.up * BOUNCE * c + .25; o.pop = k <= 0 ? .001 : k + .25 * Math.sin(k * Math.PI); o.ring = Math.sin(t * 34) * .09 * Math.pow(Math.abs(c), 6); },
      shapes: o => o.pop < .9 ? [] : [['b', o.x - 1.3, o.by - 1.15, o.x + 1.3, o.by + 1.15]] },
    /* a crane lowers one more crate, and one more, so the pile keeps growing */
    scope: { name: 'Scope creep',
      make({ rand, gap, lastY }) { return { gap, w: 2.8, y: 6 + rand() * .9, rest: .86, grow: 0 }; },
      pose(o, t) { const s = o.at - t; o.grow = 0; for (let i = 0; i < 3; i++) o.grow += 1 - ease((1.3 + i * .8 + .65 - s) / .65); o.sway = Math.sin(t * 1.7) * .12; },
      shapes: o => wall(o.x - 1.35, o.x + 1.35, o.y - o.gap / 2 - (o.grow || 0) * FLOORH, o.y + o.gap / 2) },
    /* fog shoots up over the sea wall and carries you towards the parrots */
    wind: { name: 'Parrots',
      make({ rand, gap }) { const y = 4 + rand() * 1; return { gap, y, top: y + 3.35, w: WIND, rest: .86 }; },
      shapes: o => [['b', o.x - WIND / 2 + .6, o.top, o.x + WIND / 2 - .6, 22]],
      force: (o, x) => Math.abs(x - o.x) < WIND / 2 ? 11.5 * Math.min(1, (WIND / 2 - Math.abs(x - o.x)) / .8) : 0 },
    /* down and up again between the cables and the deck of the bridge */
    thread: { name: 'Bridge cables',
      make({ rand, gap, speed }) { const amp = rand() < .6 ? 1.2 : -1.1, o = { gap, amp, base: 5.6 + rand() * .8, w: THREAD, speed, rest: 1 }; o.y = threadY(o, -.5); o.cups = [-.36, -.12, .12, .36].map(u => [u * THREAD, threadY(o, u)]); return o; },
      pose(o, t) { o.y = threadY(o, clamp((t - o.at + .12) * o.speed / THREAD, -.5, .5)); },
      shapes: o => { const s = [], n = 10; for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, y = threadY(o, u), a = o.x + (i / n - .5) * THREAD; s.push(...wall(a, a + THREAD / n, y - o.gap / 2, y + o.gap / 2)); } return s; } },
    /* through the bridge towers while the fog heaves up and down below */
    gate: { name: 'Fog',
      make({ rand, gap: g, lastY }) { const gap = g * .95; return { gap, w: 3.2, y: near(rand, lastY, 3.2, 3.9, 7.6), rest: .86 }; },
      pose(o, t) { const b = (o.at - t) / 2.3; o.fog = o.y - o.gap / 2 + 1.5 * (.5 - .5 * Math.cos(b * 6.2832)); },
      shapes: o => wall(o.x - 1.45, o.x + 1.45, o.fog === undefined ? o.y - o.gap / 2 : o.fog, o.y + o.gap / 2) }
  }
};
