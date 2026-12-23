// New Delhi on a winter morning: Connaught Place, India Gate, Humayun's Tomb, past the Qutub Minar, through Gurgaon, down the expressway and into an evening mela. What gets in the way.
import { wall, wheel, mix } from '../more/rules.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const BAG = .85, ROOF = 2.2, AUTOV = 2.4;                      // the overloaded auto: how thick a bag is, where the pile starts, how fast it drives
export const ORBIT = 3.2, RUSH = 17, BUS = 3.5, BALLV = 5, HOP = 1.5;  // pings circling; the traffic jam; the cricket ball's speed and seconds per bounce
/* the jam, front to back: [metres from the middle, what it is, how tall] */
export const JAM = [[-6.9, 'auto', 2.3], [-3.2, 'car', 1.75], [2, 'bus', BUS], [7, 'auto', 2.3]];
export const POST = 5.8, POSTS = [-POST, 0, POST];
const slalom = (o, d) => { const k = clamp(d / POST, -1, 1), a = Math.abs(k); return o.mid + o.up * 1.15 * (1 - 2 * ease(a)); };

let jam = 0;
export default { key: 'newdelhi', name: 'New Delhi', at: 'in', cells: ['Meetings', 'Scope creep', 'Slack pings'],
  /* one new thing at a time through Delhi, then a mix, then rush hour in Gurgaon */
  zones: [{ kind: 'fast', from: .77, to: .91, name: 'Expressway', say: 'Everything comes faster' }],
  plan({ rand, p, last, n, zone }) {
    if (!n) jam = 0; if (n < 7) return ['cricket', 'meeting', 'creep', 'toll', 'wires', 'ping', 'barricade'][n];
    if (p > .58 && !jam) { jam = 1; return 'rush'; }
    if (p > .7 && jam === 1) { jam = 2; return 'toll'; }
    if (zone === 'fast') return mix(rand, last, ['meeting', 'creep', 'ping', 'cricket']);
    if (p > .9) return last === 'wheel' ? 'toll' : 'wheel';
    return mix(rand, last, p > .5 ? ['barricade', 'meeting', 'creep', 'ping'] : ['ping', 'meeting', 'wires', 'cricket', 'wheel', 'barricade']);
  },
  hazards: {
    toll: wall('Toll gates'), wheel: wheel('Giant wheels'),
    /* a wall of calendar with one free slot. The slot starts where you are, then the meeting gets moved */
    meeting: { name: 'Moved meetings',
      make({ rand, gap, lastY }) { const from = clamp(lastY, 3.8, 8.4), d = 2.2 + rand() * 1.2, y = from + (from > 6.1 ? -d : d); return { w: 2.6, from, to: y, y, g: gap - .3, c: from, rest: .95 }; },
      pose(o, t) { o.k = ease((2.15 - (o.at - t)) / .55); o.c = o.from + (o.to - o.from) * o.k; },
      shapes: o => [['b', o.x - 1.2, -5, o.x + 1.2, o.c - o.g / 2], ['b', o.x - 1.2, o.c + o.g / 2, o.x + 1.2, 22]] },
    /* two messages going round and round. Go straight through the middle */
    ping: { name: 'Slack pings',
      make({ rand, lastY }) { return { w: 5, y: clamp(lastY + (rand() < .5 ? -1 : 1) * 1.1, 5.2, 7), dir: rand() < .5 ? 1 : -1, b: [[0, 0], [0, 0]], rest: .85 }; },
      pose(o, t) { const a = Math.PI / 2 + o.dir * 1.5 * (t - o.at); o.a = a; o.b = [0, Math.PI].map(q => [Math.cos(a + q) * ORBIT, Math.sin(a + q) * ORBIT]); },
      shapes: o => o.b.map(([x, y]) => ['b', o.x + x - 1.2, o.y + y - .95, o.x + x + 1.2, o.y + y + .95]) },
    /* an auto comes the other way, and every half a second somebody adds one more bag to its roof */
    creep: { name: 'Scope creep',
      make({ rand, p }) { const most = (p < .4 ? 3 : 4) + Math.floor(rand() * 2); return { w: 3.4, most, n: 1, fall: 0, y: ROOF + most * BAG + 1.95, rest: .92 }; },
      pose(o, t) { const s = o.at - t - 1.15; o.cx = o.x + AUTOV * (o.at - t); o.n = clamp(o.most - Math.ceil(s / .55), 1, o.most); const k = o.n < o.most ? 1 - (((s / .55) % 1) + 1) % 1 : 1; o.fall = o.n < o.most && s < (o.most - 1) * .55 ? 4.5 * (1 - k * k) : -1; },
      shapes: o => { const c = o.cx === undefined ? o.x : o.cx; return [['b', c - 1.4, -5, c + 1.4, ROOF], ['b', c - 1.1, 2, c + 1.1, ROOF + o.n * BAG - .08]]; } },
    /* a kettle the size of a car boils over, and its steam lifts Boo towards the low wires */
    wires: { name: 'Hanging wires',
      make({ rand }) { const y = 4.2 + rand() * .6; return { w: 8, y, top: y + 3.2, rest: .85 }; },
      shapes: o => [['b', o.x - 3.3, o.top, o.x + 3.3, 22]],
      force: (o, x) => 12 * ease((4 - Math.abs(x - o.x)) / 1) },
    /* somebody has hit a six. It bounces up the road: under it when it's high, over it when it's low */
    cricket: { name: 'Cricket balls',
      make({ rand, lastY }) { const high = lastY > 6.8 ? 0 : lastY < 5 ? 1 : +(rand() < .5); return { w: 3, high, y: high ? 4 : 7.6, bx: 0, by: 1, rest: .85 }; },
      pose(o, t) { const s = o.at - t, u = ((-s / HOP + (o.high ? .5 : 0)) % 1 + 1) % 1; o.bx = o.x + BALLV * s; o.u = u; o.by = 1.05 + 7.4 * 4 * u * (1 - u); },
      shapes: o => [['c', o.bx, o.by, .95]] },
    /* the long one: a jam below, the Metro just above. Hold your height until you're out */
    rush: { name: 'Rush hour',
      make({ gap, speed }) { const g = gap - .1; return { w: RUSH, sp: speed, y: BUS + g / 2, hi: BUS + g, rest: .7, cups: [[-3.2, BUS + g / 2 - .5], [2, BUS + g / 2]] }; },
      shapes: o => [['b', o.x - RUSH / 2 + .4, o.hi, o.x + RUSH / 2 - .4, 22], ...JAM.map(([d, k, h]) => { const l = k === 'bus' ? 3.1 : k === 'car' ? 1.9 : 1.2; return ['b', o.x + d - l, -5, o.x + d + l, h - .08]; })] },
    /* stacks of yellow barricades: over, under, over, or the other way round */
    barricade: { name: 'Barricades',
      make({ rand, gap, lastY, speed }) { const up = lastY > 6 ? -1 : 1, o = { w: 13.2, sp: speed, up, mid: 6, g: gap * .94, rest: .9 }; o.y = slalom(o, -POST); o.cups = [[0, slalom(o, 0)]]; return o; },
      pose(o, t) { o.y = slalom(o, (t - o.at + .16) * o.sp); o.e = POSTS.map(d => slalom(o, d)); },
      shapes: o => POSTS.map((d, i) => (i % 2 ? o.up : -o.up) > 0 ? ['b', o.x + d - .85, -5, o.x + d + .85, slalom(o, d) - o.g / 2] : ['b', o.x + d - .85, slalom(o, d) + o.g / 2, o.x + d + .85, 22]) }
  }
};
