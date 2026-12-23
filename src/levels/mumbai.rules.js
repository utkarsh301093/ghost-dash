// Mumbai: Marine Drive, the terminus, the square by the Gateway, the sea by the Sea Link, then Juhu beach as it gets dark. What gets in the way.
import { TUNING as T } from '../sim.js';
import { wall, drops, metres } from '../more/rules.js';
export const BEACH = 284;   // where the sand starts
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const LANES = [3.1, 6.2, 9.3], FLOORH = 1.45, TRAIN = 26, TRAINV = 7, KITES = [-1.9, 1.9];
export const COLS = 4, colX = i => -5.7 + i * 3.8, line = (o, dx) => o.mid + o.amp * Math.sin(o.ph + dx * .4);
/* how high the wave stands, dx metres from its middle */
export const tideH = (o, dx, t) => { const s = o.at - t, up = s > 1.9 ? .22 + .16 * Math.sin(s * 2.6) : .3 + .7 * ease((1.9 - s) / .6) - .85 * ease((-s - .95) / .9); return Math.max(.5, o.top * up + .22 * Math.sin(dx * 1.1 + t * 2.4)) * ease((5 - Math.abs(dx)) / 1.5); };
/* what is under Boo: the promenade up to 64, the tracks from 64 to 130, the open square up to 196, the sea up to BEACH, then sand. p is time, so turn it into metres */
const xOf = p => metres(T, p);
export default {
  key: 'mumbai', name: 'Mumbai', at: 'in', cells: ['Meetings', 'Scope creep', 'Slack pings'],
  /* promenade: a warm-up, a meeting, the tide, a ping. Station: the train. Square: the umbrellas, the growing tower, then weather over open water */
  zones: [{ kind: 'flip', from: .805, to: .945, name: 'Balloons', say: 'Boo floats up. Tap to push down' }],
  plan({ rand, p, last, n, zone }) {
    const pick = a => { const l = a.filter(k => k !== last); return l[Math.floor(rand() * l.length)]; }, x = xOf(p);
    if (n === 0) return pick(['kite', 'gust']); if (n === 1) return pick(['meeting', 'tide']); if (n === 2) return last === 'meeting' ? 'tide' : 'meeting'; if (n === 3) return 'coconut'; if (n === 4) return 'film'; if (n === 5) return 'train';
    if (x > BEACH - 4) return zone === 'flip' ? pick(['coconut', 'ping', 'meeting', 'thread']) : last === 'film' ? 'coconut' : 'film';
    if (x < 138) return pick(['kite', 'gust', 'ping', 'meeting']);
    if (x > 186) return pick(['tide', 'kite', 'gust', 'ping', 'tide']);   /* nothing that needs ground to stand on */
    if (last === 'thread') return 'scope'; if (last === 'scope') return 'film'; return x < 160 && last !== 'scope' ? 'thread' : pick(['gust', 'kite', 'tide', 'ping']);
  },
  hazards: {
    film: wall('Film sets'), coconut: drops('Falling coconuts'),
    /* two pairs of fighter kites swooping together: stay in the gap between them */
    kite: { name: 'Kites',
      make({ rand, gap, lastY }) { const o = { w: 6, up: lastY > 6.6 ? -1 : lastY < 5 ? 1 : rand() < .5 ? -1 : 1, g: gap + .05, rest: .8, ky: [0, 0] }; o.y = 6.2 + o.up * 1.5; return o; },
      pose(o, t) { const c = d => 6.2 + o.up * 2 * Math.cos((t - o.at) * 2.4 - d * .22); for (let i = 0; i < 2; i++) o.ky[i] = c(KITES[i]); o.y = c(clamp((t - o.at) * 6, -1.9, 1.9)); },
      shapes: o => o.ky.flatMap((y, i) => [1, -1].map(k => ['c', o.x + KITES[i], y + k * (o.g / 2 + .95), .95])) },
    /* a calendar invite in two halves that slams shut, and leaves a slot */
    meeting: { name: 'Meetings',
      make({ rand, gap, lastY }) { const y = clamp(lastY + (rand() < .5 ? -1 : 1) * (1.8 + rand() * 2), 3.6, 8.2); return { w: 3.6, y, g: gap - .7, now: gap + 3, open: 0, rest: .9 }; },
      pose(o, t) { const k = clamp((2.3 - (o.at - t)) / .6, 0, 1); o.open = k * k; o.now = o.g + (1 - o.open) * 3.4; },
      shapes: o => [['b', o.x - 1.6, -5, o.x + 1.6, o.y - o.now / 2], ['b', o.x - 1.6, o.y + o.now / 2, o.x + 1.6, 20]] },
    /* one big message that hops up and down, then settles right where you were */
    ping: { name: 'Slack pings',
      make({ rand, lastY }) { const st = [lastY < 4.6 ? 0 : lastY > 7.8 ? 2 : 1]; for (let i = 1; i < 14; i++) st.push((st[i - 1] + 1 + Math.floor(rand() * 2)) % 3); return { w: 3, st, b: [0, 0, 0], y: st[0] === 0 ? 6.9 : st[0] === 2 ? 5.5 : rand() < .5 ? 9.4 : 3, rest: 1 }; },
      pose(o, t) { const s = (o.at - t - 1.2) / .95, k = Math.max(0, Math.ceil(s)), f = k > 0 ? ease((1 - (s - (k - 1))) / .5 - 1) : 0, a = LANES[o.st[Math.min(k, 13)]], b = LANES[o.st[Math.max(0, Math.min(k, 13) - 1)]]; o.b = [0, k ? a + (b - a) * f : a, k ? Math.sin(f * Math.PI) : 0]; },
      shapes: o => [['b', o.x - 1.35, o.b[1] - 1.1, o.x + 1.35, o.b[1] + 1.1]] },
    /* a tower that keeps adding a floor: each new one drops out of the sky. n: floors so far, fall: where the next one is */
    scope: { name: 'Scope creep',
      make({ rand, gap }) { const most = 4 + Math.floor(rand() * 2), top = most * FLOORH; return { w: 3.8, most, n: 1, fall: 99, y: Math.min(10.4, top + gap / 2 + .2), rest: .95 }; },
      pose(o, t) { const s = o.at - t - 1.25; o.n = o.most; o.fall = 99; for (let k = o.most - 1; k >= 1; k--) { const left = s - (o.most - 1 - k) * .72; if (left > 0) { o.n = k; const f = left / .62; o.fall = f < 1 ? k * FLOORH + (14 - k * FLOORH) * (1 - (1 - f) * (1 - f)) : 99; } } },
      shapes: o => { const s = [['b', o.x - 1.6, -5, o.x + 1.6, o.n * FLOORH - .05]]; if (o.fall < 20) s.push(['b', o.x - 1.6, o.fall, o.x + 1.6, o.fall + FLOORH]); return s; } },
    /* pulls out of the terminus towards you. Stay over the roof and under the signal */
    train: { name: 'The 6:52 local',
      make({ speed }) { const w = TRAIN / (speed + TRAINV) * speed + 2; return { w, sp: speed, y: 6.35, f: 99, rest: .55, cups: [[-w * .3, 7.1], [w * .25, 6.9]] }; },
      pose(o, t) { const s = (o.at - (o.w / 2 - 1) / o.sp) - t, k = s < 2 ? s : 2 + .5 * (1 - Math.exp(-(s - 2) / .5)); o.f = o.x - o.w / 2 + 1 + TRAINV * k; o.go = s < 2.6; o.horn = s > 1 && s < 2.4; },
      shapes: o => [['b', o.f + .3, -5, o.f + TRAIN - .1, 4.3], ['b', o.x - 1.3, 8.4, o.x + 1.3, 20]] },
    /* the long one: lanterns above, umbrellas below, and the way through wanders */
    thread: { name: 'Lanterns and umbrellas',
      make({ rand, gap, speed }) { const o = { w: 14, mid: 5.7 + rand() * 1, amp: 1.2, ph: rand() * 6.28, g: gap + .1, sp: speed, rest: .55 }; o.y = line(o, -5.7); o.cups = [-3.8, 3.8].map(d => [d, line(o, d)]); return o; },
      pose(o, t) { o.y = line(o, clamp((t - o.at) * o.sp + .9, -5.7, 5.7)); },
      shapes: o => { const s = []; for (let i = 0; i < COLS; i++) { const d = colX(i), c = line(o, d); s.push(['b', o.x + d - .6, c + o.g / 2, o.x + d + .6, 20], ['b', o.x + d - 1.05, -5, o.x + d + 1.05, c - o.g / 2]); } return s; } },
    /* variant 0: a cloudburst pushing down onto blown umbrellas. variant 1: a sea wind lifting you into them */
    gust: { name: 'Strong wind',
      make({ rand, lastY }) { const variant = lastY > 7 ? 0 : lastY < 5 ? 1 : +(rand() < .5); return { w: 9, variant, y: variant ? 4.6 : 6, u: [0, 0, 0], rest: .8 }; },
      pose(o, t) { for (let i = 0; i < 3; i++) o.u[i] = (o.variant ? 8.8 : 3.5) + .45 * Math.sin((t - o.at) * 2.6 + i * 2.1); },
      shapes: o => o.u.map((y, i) => ['c', o.x + (i - 1) * 3, y, .85]),
      force: (o, x) => (o.variant ? 11.5 : -12) * ease((4.9 - Math.abs(x - o.x)) / 1.2) },
    /* a wave over the sea wall: it heaves twice, then rears up to its full height. Go over */
    tide: { name: 'High tide',
      make({ rand, speed }) { const top = 4.6 + rand() * 1.7; return { w: 8.6, sp: speed, top, y: top + 2.2, rest: .85, cups: [[-1.7, top + 2.2]], t: 0 }; },
      pose(o, t) { o.t = t; },
      shapes: o => [-3.75, -2.25, -.75, .75, 2.25, 3.75].map(d => ['b', o.x + d - .6, -5, o.x + d + .6, tideH(o, d, o.t) - .3]) }
  }
};
