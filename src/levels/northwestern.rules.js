// Northwestern from late October to the first snow: what gets in the way between the lake, Ryan Field and downtown Evanston. Each one is a single idea, told by its shape and how it moves.
import { wall, volley, mix as pick } from '../more/rules.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
/* three big geese in a V, seen side on */
export const SKEIN = [[-1.5, 0], [1, 1.45], [1, -1.45]], GOOSE = 4.4;
export const BINDER = .8;
/* kicking practice, in metres from the middle: goalposts to clear, and the footballs that come over them */
export const POSTS = [-5.4, 5.4], THROW = 5.5;
const line = (o, d) => mix(o.mid, o.bar + 1.75, sm(1.7, 4.2, Math.abs(d)));
/* how many binders have landed with this many seconds to go: one more every .5 s, the last one 1.1 s before Boo gets there */
export const landed = (o, left) => cl(o.n1 - Math.ceil((left - 1.1) / .5), 3, o.n1);

export default { key: 'northwestern', name: 'Northwestern', at: 'at', cells: ['Meetings', 'Scope creep', 'Slack pings'],
  /* one new idea at a time from the lake to Deering Meadow, then field goals by the stadium */
  zones: [{ kind: 'light', from: .795, to: .935, name: 'First snow', say: 'Boo falls slowly, so tap less' }],
  plan({ rand, p, last, n, zone }) {
    if (n < 6) return ['ping', 'wind', 'meeting', 'coldcall', 'creep', 'geese'][n];
    if (zone === 'light') return pick(rand, last, ['snowball', 'meeting', 'ping', 'snowball']);
    if (p > .93) return last === 'coldcall' ? 'snowball' : 'coldcall';
    if (p > .5 && p < .78) return last === 'goals' ? pick(rand, last, ['geese', 'coldcall', 'meeting', 'creep']) : 'goals';
    return pick(rand, last, ['ping', 'meeting', 'creep', 'wind', 'geese']);
  },
  hazards: {
    coldcall: wall('Cold calls'), snowball: volley('Snowballs'),
    /* a calendar invite slams down from above on to a purple block, leaving a slot between them */
    meeting: { name: 'Meetings',
      make: ({ rand, gap, lastY }) => ({ y: cl(lastY + (lastY > 6 ? -1 : 1) * (1 + rand() * 1.4), 4.2, 7.4), gap: gap * .78, w: 2.8 }),
      pose: (o, t) => { const left = o.at - t, k = left - 1.3; o.open = 3.6 * sm(0, .45, k) + (k < 0 && k > -.35 ? .3 * Math.sin(-k / .35 * Math.PI) : 0); o.low = o.y - o.gap / 2; o.high = o.y + o.gap / 2 + o.open; },
      shapes: o => [['b', o.x - 1.3, -2, o.x + 1.3, o.low - .06], ['b', o.x - 1.3, o.high + .06, o.x + 1.3, o.high + 3], ['b', o.x - .15, o.high + 3, o.x + .15, 30]] },
    /* one big message bubble, going up and down on a slow beat. Pass on the side it has just left */
    ping: { name: 'Slack pings',
      make: ({ rand, lastY }) => { const up = lastY > 6.6 ? 1 : lastY < 5.4 ? 0 : rand() < .5 ? 1 : 0; return { up, y: up ? 4 : 8, w: 2.8 }; },
      pose: (o, t) => { o.b = 5.95 + (o.up ? 1 : -1) * 2.4 * Math.cos((t - o.at) * 2.5); },
      shapes: o => [['b', o.x - 1.3, o.b - 1.15, o.x + 1.3, o.b + 1.15]] },
    /* three big geese come the other way, dipping together. Go under or over */
    geese: { name: 'Honking geese',
      make: ({ rand, lastY }) => { const up = lastY > 7 ? 1 : lastY < 5 ? 0 : rand() < .5 ? 1 : 0; return { up, y: up ? 3.3 : 8.9, base: up ? 7.2 : 4.7, w: 4.2 }; },
      pose: (o, t) => { o.gx = o.x + GOOSE * (o.at - t); o.gy = o.base + .6 * Math.sin((t - o.at) * 2.6); },
      shapes: o => SKEIN.map(([a, b]) => ['c', o.gx + a, o.gy + b, .72]) },
    /* wind off the lake lifts Boo towards a runaway kite: tap less */
    wind: { name: 'Lake wind',
      make: () => ({ y: 4.6, w: 8 }),
      pose: (o, t) => { o.ky = 9.2 + .35 * Math.sin((t - o.at) * 2.2); },
      shapes: o => [['b', o.x - .4, o.ky - 1.5, o.x + .4, o.ky + 1.5], ['b', o.x - .95, o.ky - .6, o.x + .95, o.ky + .9]],
      force: (o, x) => 12.5 * sm(4.6, 3.4, Math.abs(x - o.x)) },
    /* the project grows: another binder drops on the pile every half second */
    creep: { name: 'Scope creep',
      make: ({ rand, p }) => { const n1 = p < .5 ? 7 + Math.floor(rand() * 2) : 8 + Math.floor(rand() * 2); return { n1, y: n1 * BINDER + 2, w: 2.8 }; },
      pose: (o, t) => { const left = o.at - t; o.n0 = landed(o, left); o.h = o.n0 * BINDER; const k = o.n1 - o.n0 ? 1 - (((left - 1.1) / .5) % 1 + 1) % 1 : 1; o.fall = o.n1 - o.n0 ? 5 * (1 - k * k) : -1; },
      shapes: o => [['b', o.x - 1.3, -2, o.x + 1.3, o.h - .08]] },
    /* over one crossbar, under the pass, over the next */
    goals: { name: 'Field goals',
      make: ({ rand, speed }) => { const o = { v: speed, w: 13.5, rest: .85, bar: 4.7 + rand() * .7, mid: 4 }; o.cups = [[0, o.mid]]; return o; },
      pose: (o, t) => { const T = t - o.at; o.y = line(o, (T + .2) * o.v); o.balls = [[-5.4, 2.15], [0, 2.2], [5.4, 2.15]].map(([d, up]) => { const k = d / o.v - T; return [o.x + d + THROW * k, line(o, d) + up + .65 - .5 * k * k * (k > 0 ? 1 : .5)]; }); },
      shapes: o => [...POSTS.flatMap(d => [['b', o.x + d - .16, -2, o.x + d + .16, o.bar + .1], ['b', o.x + d - .95, o.bar - 1.9, o.x + d + .95, o.bar + .08]]), ...o.balls.map(([x, y]) => ['c', x, y, .5])] }
  } };
