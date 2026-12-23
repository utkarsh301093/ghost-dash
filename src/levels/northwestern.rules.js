// Evanston, the first level: what gets in the way. Gentle and roomy, one new idea at a time, then the lake joins in.
const cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
/* the V of geese, seen side on: the leader, then pairs above and below and further back */
export const SKEIN = [[-1.7, 0], [-.2, .95], [-.2, -.95], [1.4, 1.85], [1.4, -1.85]], GOOSE = 4.6;
const skein = (o, cx, cy) => SKEIN.map(([a, b]) => ['c', cx + a, cy + b, .46]);
/* the way through the underpass and the storm, by metres from the middle */
const thread = (o, d) => { const k = Math.cos(cl(d / 5, -1.5, 1.5) * Math.PI); return 5.15 + (o.flip ? -k : k) * .9; };
export const WAVES = [-6.6, 6.6];
const storm = d => mix(4.2, 7.5, sm(2.1, 4.9, Math.abs(d)));

export default { key: 'northwestern', name: 'Northwestern', at: 'at', cells: ['Surprise meetings', 'Scope creep', 'Slack pings'],
  /* a meeting and some pings to learn on, wind or geese, the long underpass, scope creep, and the lake to finish */
  plan({ rand, p, last, n }) {
    if (n === 0) return rand() < .5 ? 'meeting' : 'ping';
    if (n === 1) return last === 'meeting' ? 'ping' : 'meeting';
    if (n === 2) return rand() < .5 ? 'geese' : 'gust';
    return p > .8 ? 'storm' : n === 3 ? 'girders' : 'creep';
  },
  hazards: {
    /* a two storey meeting room comes down on a crane, a calendar invite rises to meet it */
    meeting: { name: 'Surprise meetings',
      make: ({ rand, gap, lastY }) => ({ y: lastY > 6.5 ? 4.7 + rand() * .7 : 5.4 + rand() * 1.8, gap: gap * .7, w: 2.6, rest: .92, lift: 0 }),
      pose: (o, t) => { const left = o.at - t; o.lift = 4 * sm(1.5, 3.8, left); o.rise = 1 - .55 * sm(1.5, 3.4, left); o.low = (o.y - o.gap / 2) * o.rise; o.high = o.y + o.gap / 2 + o.lift; },
      shapes: o => [['b', o.x - 1.1, -2, o.x + 1.1, o.low - .08], ['b', o.x - 1.3, o.high + .08, o.x + 1.3, o.high + 5.7], ['b', o.x - .15, o.high + 5.7, o.x + .15, 30]] },
    /* chat bubbles: two hop along the path, one bobs overhead */
    ping: { name: 'Slack pings',
      make: ({ rand, gap }) => ({ y: 6.7 + rand() * 1, gap: gap * .66, w: 5, rest: .88, beat: 3.3 }),
      pose: (o, t) => { const top = o.y - o.gap / 2 - .1, T = t - o.at; o.b = [0, 1].map(i => .78 + (top - 1.45) * Math.abs(Math.sin(T * o.beat * .8 + i * 1.57))).concat(o.y + o.gap / 2 + .85 + .35 * Math.sin(T * 2.2)); },
      shapes: o => [[-1.75, o.b[0]], [1.75, o.b[1]], [0, o.b[2]]].map(([dx, y]) => ['b', o.x + dx - .82, y - .5, o.x + dx + .82, y + .58]) },
    /* a V of Canada geese comes the other way, rising and dipping together. Go under or over the lot */
    geese: { name: 'Canada geese',
      make: ({ rand, lastY }) => { const up = lastY > 7.4 ? 1 : lastY < 5 ? 0 : rand() < .5 ? 1 : 0; return { up, y: up ? 3.6 : 8.9, base: up ? 8.2 : 4.1, w: 4.4, rest: 1.22 }; },
      pose: (o, t) => { o.gx = o.x + GOOSE * (o.at - t); o.gy = o.base + .8 * Math.sin((t - o.at) * 2.6); },
      shapes: o => skein(o, o.gx, o.gy) },
    /* wind off the lake: it carries Boo up towards the runaway kites, so tap less */
    gust: { name: 'Lake-effect gusts',
      make: ({ gap }) => ({ y: 4.7, gap, w: 8, rest: 1.1 }),
      pose: (o, t) => { o.k = [-2.2, 2.4].map((dx, i) => [dx, o.y + o.gap / 2 + 1.55 + .28 * Math.sin(t * 2 + i * 2)]); o.roll = [0, 1].map(i => [-3 + i * 4.4 + .5 * Math.sin(t * 1.3 + i), .85 + .35 * Math.abs(Math.sin(t * 2.6 + i))]); },
      shapes: o => [...o.k.map(([dx, y]) => ['b', o.x + dx - .75, y - .75, o.x + dx + .75, y + .85]), ...o.roll.map(([dx, y]) => ['c', o.x + dx, y, .6])],
      force: (o, x) => 12 * sm(4.6, 3.4, Math.abs(x - o.x)) },
    /* the group project: another binder lands on the pile every time you look up */
    creep: { name: 'Scope creep',
      make: ({ rand, gap }) => { const y = 7.2 + rand() * .8; return { y, top: y - gap * .31, up: y + gap * .38, w: 2.6, rest: 1.3 }; },
      pose: (o, t) => { o.h = mix(1.3, o.top, 1 - sm(1.2, 4.6, o.at - t)); },
      shapes: o => [['b', o.x - 1.05, -2, o.x + 1.05, o.h - .1], ['b', o.x - .9, o.up, o.x + .9, 15]] },
    /* under the elevated tracks: over the barriers, below the hanging signals, while a train goes by on top */
    girders: { name: 'Purple Line girders',
      make: ({ rand, speed }) => { const flip = rand() < .5 ? 1 : 0, o = { flip, variant: flip, w: 15, v: speed, rest: .4, deck: 9.2 }; o.cups = [-5.6, -1.9, 1.9, 5.6].map(d => [d, thread(o, d)]); return o; },
      pose: (o, t) => { o.y = thread(o, (t - o.at + .22) * o.v); },
      shapes: o => [['b', o.x - 7.5, o.deck, o.x + 7.5, 22], ...[-5, 0, 5].map(d => (d === 0) === !!o.flip ? ['b', o.x + d - .5, 6.1, o.x + d + .5, 12] : ['b', o.x + d - .6, -2, o.x + d + .6, 4.25])] },
    /* the finale: a wave over the rocks, geese running for cover, and a second, bigger wave */
    storm: { name: 'Rogue waves',
      make: ({ speed }) => ({ v: speed, w: 17, rest: 1, y: 7.5, cups: [[-6.4, 7.5], [-2.6, 5.2], [0, 4], [2.6, 5.2], [6.2, 7.5]] }),
      pose: (o, t) => { const T = t - o.at; o.y = storm((T + .2) * o.v); o.hs = WAVES.map((d, i) => { const k = T - d / o.v; return (5.75 + i * .4) * sm(-1.6, -.5, k) * (1 - sm(.5, 1.5, k)); }); o.gx = o.x + GOOSE * -T; o.gy = 8.15 + .3 * Math.sin(T * 2.6); },
      shapes: o => [...WAVES.map((d, i) => ['b', o.x + d - 1.15, -3, o.x + d + 1.15, o.hs[i] * .93 - .2]), ...skein(o, o.gx, o.gy)],
      force: (o, x) => WAVES.reduce((s, d, i) => s + 8 * sm(2.2, .8, Math.abs(x - o.x - d)) * sm(2, 4, o.hs[i]), 0) }
  } };
