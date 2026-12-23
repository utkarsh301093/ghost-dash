// IIT Bombay. Down the rain-tree avenue, past the Main Building, through the Infinite Corridor, out over Powai Lake, and back on land after dark for the hostels and the festival.
import { TUNING as T } from '../sim.js';
import { wall, fan, mix, metres as road } from '../more/rules.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* a safe line made of points [dx, y], read at the place Boo should be at this moment, a touch ahead */
const line = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * ease((x - a[0]) / (b[0] - a[0])); } return pts[pts.length - 1][1]; };
const step = (rand, lastY, by, lo, hi) => { const d = (rand() < .5 ? -1 : 1) * by * (.6 + rand() * .4), y = lastY + d; return clamp(y < lo || y > hi ? lastY - d : y, lo, hi); };
/* thickness of the books in the pile, from the bottom. The 3D pile uses the same list */
export const BOOKS = Array.from({ length: 26 }, (_, i) => [.38, .56, .3, .46, .62, .34, .5][i % 7]);
const pile = h => { let y = 0; for (const b of BOOKS) { if (y + b > h) break; y += b; } return y; };

/* where the lake begins. The 3D world uses the same number. Crocodiles stay past it */
export const SHORE = 112, LAND = 272;   // the lake runs from SHORE to LAND
/* metres along the road at p (0-1) through the chapter */
const metres = p => road(T, p);

export default { key: 'iitbombay', name: 'IIT Bombay', at: 'at', cells: ['Quizzes', 'Homework', 'Slack pings'],
  /* the first three teach one thing each: rise over it, go through it, wait for it. Then two at a time, then the lake */
  zones: [{ kind: 'dark', from: .8, to: .94, name: 'Power cut', say: 'You only see what’s near Boo' }],
  plan({ rand, p, last, n, zone }) {
    const x = metres(p); if (n < 6) return ['stack', 'quiz', 'monkey', 'deadline', 'ping', 'exam'][n];
    if (last === 'exam' && x < SHORE - 10) return 'corridor';
    if (x < SHORE + 5) return last === 'quiz' ? 'ping' : 'quiz';
    if (x > LAND - 4) { if (p > .945 && last !== 'deadline' && last !== 'fan') return 'deadline'; return zone === 'dark' ? mix(rand, last, ['fan', 'quiz', 'ping', 'fan']) : mix(rand, last, ['fan', 'stack', 'monkey']); }
    return last === 'croc' ? ['quiz', 'deadline', 'stack', 'ping', 'exam'][(n >> 1) % 5] : x < LAND - 12 ? 'croc' : 'ping';
  },
  hazards: {
    deadline: wall('Deadlines'), fan: fan('Hostel fans'),
    /* a big blackboard drops down, turns round and says QUIZ. Another comes up to meet it */
    quiz: { name: 'Quizzes', make: ({ rand, gap, lastY, p }) => ({ w: 2.6, gap: gap + (p < .25 ? .5 : -.45), y: p < .25 ? 5.6 + rand() * .8 : step(rand, lastY, 2.6, 3.4, 8.8), rest: p < .25 ? 1.05 : .85 }),
      pose: (o, t) => { const k = ease((t - o.at + 3.1) / 1), g = o.gap / 2 + (1 - k) * 3.4; o.lo = o.y - g; o.hi = o.y + g; o.k = k; },
      shapes: o => [['b', o.x - .95, -5, o.x + .95, o.lo], ['b', o.x - .95, o.hi, o.x + .95, 20]] },
    /* a langur swinging on a banyan root, over a signpost */
    monkey: { name: 'Monkeys', make: ({ rand, gap, lastY }) => { const y = step(rand, lastY, 2.4, 4.2, 6.6); return { w: 4, y, rest: .95, gap: gap - .1, ph: rand() < .5 ? 0 : Math.PI, L: 14 - (y + gap / 2 + .85) }; },
      pose: (o, t) => { o.a = .56 * Math.sin((t - o.at) / 2.3 * TAU + o.ph); o.mx = o.x + Math.sin(o.a) * o.L; o.my = 14 - Math.cos(o.a) * o.L; o.lo = o.y - o.gap / 2; },
      shapes: o => { const s = [['c', o.mx, o.my, .72], ['b', o.x - .7, -5, o.x + .7, o.lo - .1]]; for (let d = 1; d < o.L - .6; d += 1.1) s.push(['c', o.x + Math.sin(o.a) * d, 14 - Math.cos(o.a) * d, .16]); return s; } },
    /* one big chat bubble pops up right where Boo is heading, and rings */
    ping: { name: 'Slack pings', make: ({ rand, lastY }) => { const c = clamp(lastY + (rand() - .5), 4, 8.4), up = c < 6.2; return { w: 2.8, c, y: c + (up ? 1 : -1) * 2.85, rest: .9 }; },
      pose: (o, t) => { const q = t - o.at + 2.7; o.k = ease(q / .3); o.ring = q; },
      shapes: o => o.k < .5 ? [] : [['b', o.x - 1.2, o.c - 1.25, o.x + 1.2, o.c + 1.25]] },
    /* huge answer sheets flap in a gust that also lifts Boo */
    exam: { name: 'Exams', make: ({ rand, gap, lastY }) => ({ w: 8, rest: .85, gap: gap + 1, y: step(rand, lastY, 2, 4.2, 7) }),
      shapes: o => [['b', o.x - 1, o.y + o.gap / 2, o.x + 1, 20], ['b', o.x - 1, -5, o.x + 1, o.y - o.gap / 2]],
      force: (o, x) => 12.5 * ease((4.2 - Math.abs(x - o.x)) / 1.2) },
    /* the Infinite Corridor: five concrete frames slide into place one after another */
    corridor: { name: 'Corridors', make: ({ rand, gap, lastY, speed }) => { const y = clamp(lastY, 5.2, 6.8), ph = rand() < .5 ? .4 : Math.PI + .4, pts = [0, 1, 2, 3, 4].map(i => [-6.8 + i * 3.4, y + 1.6 * Math.sin(ph + i * 1.2)]); return { w: 14.8, v: speed, gap: gap + .55, pts, y: pts[0][1], cups: [0, 3].map(i => [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]), rest: .95 }; },
      pose: (o, t) => { o.y = line(o.pts, (t - o.at) * o.v + .9); o.g = o.pts.map((_, i) => o.gap / 2 + 2.6 * (1 - ease((t - o.at + 3.9 - i * .28) / .7))); },
      shapes: o => o.pts.flatMap((q, i) => [['b', o.x + q[0] - .5, -5, o.x + q[0] + .5, q[1] - o.g[i]], ['b', o.x + q[0] - .5, q[1] + o.g[i], o.x + q[0] + .5, 20]]) },
    /* bubbles and a ripple, then up it comes. The last time there are two, one after the other */
    croc: { name: 'Crocodiles', make: ({ rand, speed, p }) => { const two = p > .6, a = 3.4 + rand() * 1.6, c = two ? [[-2.5, a], [2.5, 6.6]] : [[0, a + 1.2]]; return { w: two ? 7.4 : 3, v: speed, c, pts: c.map(q => [q[0], q[1] + 1.6]), y: c[0][1] + 1.6, rest: two ? .82 : .9 }; },
      pose: (o, t) => { o.y = line(o.pts, (t - o.at) * o.v + 1.6); o.up = o.c.map(q => { const s = t - o.at - q[0] / o.v, peek = ease((s + 2.6) / .6) * .16, up = s < .35 ? peek + (1 - peek) * ease((s + 1.8) / .6) : 1 - ease((s - .35) / .8); return { s, k: up, y: -2.2 + (q[1] + 2.2) * up }; }); },
      shapes: o => o.up.flatMap((u, i) => u.y < -.3 ? [] : [['c', o.x + o.c[i][0], u.y - .75, .7], ['b', o.x + o.c[i][0] - .75, -6, o.x + o.c[i][0] + .75, u.y - 1.4]]) },
    /* a pile of books that keeps growing, and more books coming down from above. The first pile is low and has nothing above it */
    stack: { name: 'Homework', make: ({ rand, gap, lastY, p }) => { if (p < .15) return { w: 2.8, rest: 1.05, gap, lone: true, y: 5.6, top: pile(3.1) }; const y = step(rand, Math.min(lastY, 7.5), 2.6, 4, 8), top = pile(y - gap / 2); return { w: 2.8, rest: .8, gap: gap - .4, y, top }; },
      pose: (o, t) => { const k = clamp((t - o.at + 3.9) / 2.6, 0, 1); o.grow = 1.2 + (o.top - 1.2) * k; o.h = Math.min(o.top, pile(o.grow + .02)); o.hi = 12.6 + (o.y + o.gap / 2 - 12.6) * ease(k); },
      shapes: o => o.lone ? [['b', o.x - 1.05, -5, o.x + 1.05, o.h]] : [['b', o.x - 1.05, -5, o.x + 1.05, o.h], ['b', o.x - .9, o.hi, o.x + .9, 20]] }
  } };
