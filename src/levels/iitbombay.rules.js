// IIT Bombay, the finale. Down the avenue, through the Infinite Corridor, then out over Powai Lake to the convocation gate.
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* a safe line made of points [dx, y], read at the place Boo should be at this moment, a touch ahead */
const line = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * ease((x - a[0]) / (b[0] - a[0])); } return pts[pts.length - 1][1]; };
const step = (rand, lastY, by, lo, hi) => { const d = (rand() < .5 ? -1 : 1) * by * (.6 + rand() * .4), y = lastY + d; return clamp(y < lo || y > hi ? lastY - d : y, lo, hi); };
/* thickness of the books in the pile, from the bottom. The 3D pile uses the same list */
export const BOOKS = Array.from({ length: 26 }, (_, i) => [.38, .56, .3, .46, .62, .34, .5][i % 7]);
const pile = h => { let y = 0; for (const b of BOOKS) { if (y + b > h) break; y += b; } return y; };

export default { key: 'iitbombay', name: 'IIT Bombay', at: 'at', cells: ['Surprise quizzes', 'Scope creep', 'Slack pings'],
  plan({ rand, p, last, n }) {
    if (n === 0) return 'quiz';
    if (n === 1) return rand() < .5 ? 'monkey' : 'ping';
    if (n === 2) return last === 'monkey' ? 'ping' : 'monkey';
    if (n === 3) return 'gust';
    if (n === 4) return 'corridor';
    return p < .675 ? 'quiz' : last === 'croc' ? 'stack' : 'croc';
  },
  hazards: {
    /* lecture hall boards slide shut to a gap */
    quiz: { name: 'Surprise quizzes', make: ({ rand, gap, lastY }) => ({ w: 2.6, gap: gap - .45, y: step(rand, lastY, 2.6, 3.4, 8.8), rest: .85 }),
      pose: (o, t) => { const k = ease((t - o.at + 2.5) / 1.4), g = o.gap / 2 + (1 - k) * 3.4; o.lo = o.y - g; o.hi = o.y + g; o.k = k; },
      shapes: o => [['b', o.x - 1.15, -5, o.x + 1.15, o.lo], ['b', o.x - 1.15, o.hi, o.x + 1.15, 20]] },
    /* a langur on a banyan root, and a small one on the signpost below */
    monkey: { name: 'Swinging monkeys', make: ({ rand, gap, lastY }) => { const y = step(rand, lastY, 2.4, 3.5, 6.4); return { w: 4, y, rest: .85, gap: gap - .3, ph: rand() < .5 ? 0 : Math.PI, L: 14 - (y + gap / 2 + .85) }; },
      pose: (o, t) => { o.a = .56 * Math.sin((t - o.at) / 2.3 * TAU + o.ph); o.mx = o.x + Math.sin(o.a) * o.L; o.my = 14 - Math.cos(o.a) * o.L; o.lo = o.y - o.gap / 2; },
      shapes: o => { const s = [['c', o.mx, o.my, .72], ['b', o.x - .55, -5, o.x + .55, o.lo - .1]]; for (let d = 1; d < o.L - .6; d += 1.1) s.push(['c', o.x + Math.sin(o.a) * d, 14 - Math.cos(o.a) * d, .16]); return s; } },
    /* chat bubbles on bicycles: weave under, over, under */
    ping: { name: 'Slack pings', make: ({ rand, speed }) => { const s = rand() < .5 ? 1 : -1, y = 5.4 + rand() * 1.4, d = [-4.3, 0, 4.3], b = d.map((x, i) => [x, y + (i % 2 ? -s : s) * 1.8]), pts = b.map(q => [q[0], 2 * y - q[1] + (y - q[1]) * -.05]); return { w: 10.4, v: speed, mid: y, y: pts[0][1], b, pts, cups: pts.map(q => [q[0], q[1]]), rest: .82 }; },
      pose: (o, t) => { o.y = line(o.pts, (t - o.at) * o.v + 1.3); o.now = o.b.map((q, i) => [q[0], q[1] + Math.abs(Math.sin((t - o.at) * 4 + i * 1.1)) * .4 - .2]); },
      shapes: o => o.now.map(q => ['c', o.x + q[0], q[1], .95]) },
    /* a gust lifts the exam papers, and Boo, towards the ceiling fan */
    gust: { name: 'Flying exam papers', make: ({ rand, gap, lastY }) => ({ w: 8, rest: .85, gap: gap + 1, y: step(rand, lastY, 2, 4.2, 7) }),
      shapes: o => { const f = o.y + o.gap / 2, d = o.y - o.gap / 2; return [['b', o.x - 2.2, f + .05, o.x + 2.2, f + .55], ['b', o.x - .14, f, o.x + .14, 20], ['b', o.x - 1.2, -5, o.x + 1.2, d - .05]]; },
      force: (o, x) => 12.5 * ease((4.2 - Math.abs(x - o.x)) / 1.2) },
    /* the Infinite Corridor: five concrete frames with a trail of coffee through them */
    corridor: { name: 'Endless corridors', make: ({ rand, gap, lastY, speed }) => { const y = clamp(lastY, 5.2, 6.8), ph = rand() < .5 ? .4 : Math.PI + .4, pts = [0, 1, 2, 3, 4].map(i => [-6.8 + i * 3.4, y + 1.6 * Math.sin(ph + i * 1.2)]); return { w: 14.8, v: speed, gap: gap + .35, pts, y: pts[0][1], cups: [0, 1, 3].map(i => [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]), rest: .95 }; },
      pose: (o, t) => { o.y = line(o.pts, (t - o.at) * o.v + .9); },
      shapes: o => o.pts.flatMap(q => [['b', o.x + q[0] - .5, -5, o.x + q[0] + .5, q[1] - o.gap / 2], ['b', o.x + q[0] - .5, q[1] + o.gap / 2, o.x + q[0] + .5, 20]]) },
    /* bubbles and a ripple, then up they come: two of them, one after the other */
    croc: { name: 'Lake crocodiles', make: ({ rand, speed, p }) => { const big = p > .84, a = 3.4 + rand() * 1.4, b = big ? 6.8 : 3.4 + rand() * 2.6, c = rand() < .5 && !big ? [b, a] : [a, b]; return { w: 7.4, v: speed, c: [[-2.5, c[0]], [2.5, c[1]]], pts: [[-2.5, c[0] + 1.6], [2.5, c[1] + 1.6]], y: c[0] + 1.6, rest: .82 }; },
      pose: (o, t) => { o.y = line(o.pts, (t - o.at) * o.v + 1.6); o.up = o.c.map(q => { const s = t - o.at - q[0] / o.v, peek = ease((s + 1.9) / .6) * .16, up = s < .35 ? peek + (1 - peek) * ease((s + 1.05) / .75) : 1 - ease((s - .35) / .8); return { s, k: up, y: -2.2 + (q[1] + 2.2) * up }; }); },
      shapes: o => o.up.flatMap((u, i) => u.y < -.3 ? [] : [['c', o.x + o.c[i][0], u.y - .75, .7], ['b', o.x + o.c[i][0] - .75, -6, o.x + o.c[i][0] + .75, u.y - 1.4]]) },
    /* the pile keeps growing, and so does the list of deliverables above it */
    stack: { name: 'Scope creep', make: ({ rand, gap, lastY }) => { const y = step(rand, Math.min(lastY, 7.5), 2.6, 4, 8), top = pile(y - gap / 2); return { w: 2.8, rest: .8, gap: gap - .4, y, top }; },
      pose: (o, t) => { const k = clamp((t - o.at + 3.4) / 2.7, 0, 1); o.grow = 1.2 + (o.top - 1.2) * k; o.h = Math.min(o.top, pile(o.grow + .02)); o.hi = 12.6 + (o.y + o.gap / 2 - 12.6) * ease(k); },
      shapes: o => [['b', o.x - 1.05, -5, o.x + 1.05, o.h], ['b', o.x - .9, o.hi, o.x + .9, 20]] }
  } };
