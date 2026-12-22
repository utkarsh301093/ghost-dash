// Mumbai: Marine Drive, the terminus and the harbour, in a break in the monsoon. What gets in the way.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const LANES = [3.2, 6.2, 9.2], FLOORH = 1.15, TIER = .95, TIERTOP = 13.2, TRAIN = 26, TRAINV = 7;
export const COLS = 8, colX = i => -7 + i * 2;
/* the wave's surface, dx metres from the middle, s seconds from the moment Boo is there */
export const waveH = (o, dx, s) => { const e = ease((dx + 10) / 4) * ease((10 - dx) / 4); return -.6 + e * (1.9 + 3.6 * Math.pow(.5 + .5 * Math.sin(dx * .42 + s * 1.5 + o.ph), 1.5)); };
export const line = (o, dx) => o.mid + o.amp * Math.sin(o.ph + dx * .4);
/* each run: a warm-up, a meeting, pings, one long set piece in the station, then something growing, a surprise and the big wave */
const others = { a: ['kite', 'gust'], b: ['train', 'thread'], c: ['kite', 'gust', 'ping'] }; let opener = 'kite';
export default {
  key: 'mumbai', name: 'Mumbai', at: 'in', cells: ['Surprise meetings', 'Scope creep', 'Slack pings'],
  plan({ rand, p, last, n }) {
    const pick = (a, not) => { const l = a.filter(k => k !== not); return l[Math.floor(rand() * l.length)]; };
    if (n === 0) return opener = pick(others.a);
    if (n === 1) return 'meeting'; if (n === 2) return 'ping'; if (n === 3) return pick(others.b); if (n === 4) return 'scope';
    return last === 'scope' && p < .76 ? pick(others.c, opener) : 'wave';
  },
  hazards: {
    /* two rows of fighter kites swooping together: stay in the gap between them */
    kite: { name: 'Kites',
      make({ rand, gap, lastY }) { const o = { w: 6.4, up: lastY > 6.6 ? -1 : lastY < 5 ? 1 : rand() < .5 ? -1 : 1, g: gap - .25, rest: .75, ky: [0, 0, 0] }; o.y = 6.2 + o.up * 1.5; return o; },
      pose(o, t) { const c = i => 6.2 + o.up * 2.1 * Math.cos((t - o.at) * 2.5 - i * .5); for (let i = 0; i < 3; i++) o.ky[i] = c(i - 1); o.y = c(clamp((t - o.at) * 3, -1.2, 1.2)); },
      shapes: o => o.ky.flatMap((y, i) => [1, -1].map(k => ['c', o.x + (i - 1) * 2.6, y + k * (o.g / 2 + .72), .72])) },
    /* a pandal gateway: the banner drops and the umbrellas open */
    meeting: { name: 'Surprise meetings',
      make({ rand, gap, lastY }) { const y = clamp(lastY + (rand() < .5 ? -1 : 1) * (1.8 + rand() * 2), 3.5, 8.3); return { w: 2.8, y, g: gap - .85, now: gap + 3, open: 0, rest: .9 }; },
      pose(o, t) { o.open = ease((2.7 - (o.at - t)) / 1.1); o.now = o.g + (1 - o.open) * 3; },
      shapes: o => [['b', o.x - 1.25, -5, o.x + 1.25, o.y - o.now / 2], ['b', o.x - 1.25, o.y + o.now / 2, o.x + 1.25, 20]] },
    /* two bubbles on three wires. They hop in time, and stop hopping before you get there */
    ping: { name: 'Slack pings',
      make({ rand, lastY }) {
        const free = [Math.floor(rand() * 3)]; if (Math.abs(LANES[free[0]] - lastY) > 5.5) free[0] = 1; for (let i = 1; i < 14; i++) free.push((free[i - 1] + 1 + Math.floor(rand() * 2)) % 3);
        const st = [[0, 1, 2].filter(l => l !== free[0])]; for (let i = 1; i < 14; i++) st.push(st[i - 1].map(l => l === free[i] ? free[i - 1] : l));
        return { w: 2.4, st, b: [[0, 0, 0], [0, 0, 0]], say: Math.floor(rand() * 4), y: [3.2, 6.2, 9.2][free[0]], rest: 1.3 }; },
      pose(o, t) { const s = (o.at - t - 1.15) / .95, k = Math.max(0, Math.ceil(s)), f = k > 0 ? ease((1 - (s - (k - 1))) / .5 - 1) : 0; for (let i = 0; i < 2; i++) { const a = LANES[o.st[Math.min(k, 13)][i]], b = LANES[o.st[Math.max(0, Math.min(k, 13) - 1)][i]], m = a === b ? 0 : Math.sin(f * Math.PI); o.b[i] = [m * (i ? 1.3 : -1.3), k ? a + (b - a) * f : a, m]; } },
      shapes: o => o.b.map(b => ['b', o.x + b[0] - 1.2, b[1] - .78, o.x + b[0] + 1.2, b[1] + .8]) },
    /* variant 0: a tower that keeps adding floors. variant 1: a tiffin that keeps adding tiers, from above */
    scope: { name: 'Scope creep',
      make({ rand, gap, lastY }) { const variant = lastY > 7.5 ? 1 : lastY < 4.5 ? 0 : +(rand() < .5), most = variant ? 9 + Math.floor(rand() * 2) : 5 + Math.floor(rand() * 2), end = variant ? TIERTOP - most * TIER : most * FLOORH; return { w: 3, variant, most, n: 2, hook: end + gap - .6, y: variant ? end / 2 + .3 : end + gap / 2 - .25, rest: .95 }; },
      pose(o, t) { const s = o.at - t - 1.25; o.n = s <= 0 ? o.most : Math.max(2, o.most - s / .42); },
      shapes: o => { const n = o.n; return o.variant ? [['b', o.x - 1.1, TIERTOP - n * TIER, o.x + 1.1, 20]] : [['b', o.x - 1.4, -5, o.x + 1.4, n * FLOORH - .1], ['b', o.x - 1.1, o.hook, o.x + 1.1, 20]]; } },
    /* pulls out of the terminus towards you. Stay over the roof and under the signal gantry */
    train: { name: 'The 6:52 fast local',
      make({ speed }) { const w = TRAIN / (speed + TRAINV) * speed + 2; return { w, sp: speed, y: 6.35, f: 99, rest: .55, cups: [[-w * .3, 7.1], [w * .25, 6.9]] }; },
      pose(o, t) { const s = (o.at - (o.w / 2 - 1) / o.sp) - t, k = s < 2 ? s : 2 + .5 * (1 - Math.exp(-(s - 2) / .5)); o.f = o.x - o.w / 2 + 1 + TRAINV * k; o.go = s < 2.6; },
      shapes: o => [['b', o.f + .3, -5, o.f + TRAIN - .1, 4.3], ['b', o.x - 1.3, 8.4, o.x + 1.3, 20]] },
    /* a festival lane: lanterns above, umbrellas below, and the way through wanders */
    thread: { name: 'A long thread',
      make({ rand, gap, speed }) { const o = { w: 15.4, mid: 5.7 + rand() * 1, amp: 1.2, ph: rand() * 6.28, g: gap + .1, sp: speed, rest: .55 }; o.y = line(o, -7); o.cups = [-5, 0, 5].map(d => [d, line(o, d)]); return o; },
      pose(o, t) { o.y = line(o, clamp((t - o.at) * o.sp + .9, -7, 7)); },
      shapes: o => { const s = []; for (let i = 0; i < COLS; i++) { const d = colX(i), c = line(o, d); s.push(['b', o.x + d - .45, c + o.g / 2, o.x + d + .45, 20], ['b', o.x + d - .85, -5, o.x + d + .85, c - o.g / 2]); } return s; } },
    /* variant 0: a cloudburst pushing down onto blown umbrellas. variant 1: a sea gust lifting you into them */
    gust: { name: 'Monsoon gusts',
      make({ rand, lastY }) { const variant = lastY > 7 ? 0 : lastY < 5 ? 1 : +(rand() < .5); return { w: 9, variant, y: variant ? 4.6 : 6, u: [0, 0, 0], rest: .8 }; },
      pose(o, t) { for (let i = 0; i < 3; i++) o.u[i] = (o.variant ? 8.8 : 3.5) + .45 * Math.sin((t - o.at) * 2.6 + i * 2.1); },
      shapes: o => o.u.map((y, i) => ['c', o.x + (i - 1) * 3, y, .85]),
      force: (o, x) => (o.variant ? 11.5 : -12) * ease((4.9 - Math.abs(x - o.x)) / 1.2) },
    /* the finale: ride over the swell while the squall pushes down */
    wave: { name: 'The big wave',
      make({ rand, speed }) { const o = { w: 18, ph: rand() * 6.28, sp: speed, s: 0, top: 9.7, y: 7.4, rest: 1.2 }; o.cups = [-4, 4].map(d => [d, 7.7 + .5 * Math.sin(d * .42 + d / speed * 1.5 + o.ph)]); return o; },
      pose(o, t) { o.s = t - o.at; o.y = (waveH(o, clamp(o.s * o.sp + .8, -9, 9), o.s) + o.top) / 2 + .1; if (o.s * o.sp < -9) o.y = 7.4; },
      shapes: o => { const s = []; for (let d = -9; d < 9; d += 1.5) s.push(['b', o.x + d, -5, o.x + d + 1.5, waveH(o, d + .75, o.s) - .15]); s.push(['b', o.x - 6.5, o.top, o.x + 6.5, 20]); return s; },
      force: (o, x) => -8 * ease((8 - Math.abs(x - o.x)) / 2) }
  }
};
