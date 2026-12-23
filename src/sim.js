// The rules of the game. No drawing, so dev/fair.mjs can play it in Node. Units are metres. +x is forward, y is up.
export const TUNING = {
  chapterSeconds: 40,  // length of a chapter
  speedStart: 5.4,     // metres per second at the start of a chapter
  speedEnd: 7.8,       // and at the end
  gapStart: 5.1,       // opening left by an obstacle at the start
  gapEnd: 3.8,         // and at the end
  spacingStart: 2.05,  // seconds between obstacles at the start
  spacingEnd: 1.5,     // and at the end
  lift: 7.4,           // how hard one tap pushes Boo up
  gravity: 21,         // how quickly Boo drifts back down
  drain: 1.85,          // coffee lost per second (the meter holds 100)
  coffee: 12,          // coffee gained per cup
  cupChance: .38,      // how often a cup follows an obstacle, 0 to 1
  hit: 14,             // coffee lost per bump
  safeSeconds: 1.2,    // after a bump, how long nothing else can hit Boo
  stepsPerChapter: 34  // reduced motion version: moves in a chapter
};
export const FLOOR = .75, TOP = 12, R = .42;   // Boo's centre stays between FLOOR and TOP; R is Boo's size for bumps
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rng = s => { s = (s * 7919 + 13) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };

const stats = () => ({ coffee: 0, dodged: 0, hits: {}, lastHit: null });
const score = s => Math.floor(s.dist * 4) + s.stats.coffee * 50 + s.stats.dodged * 20 + (s.won ? 500 + Math.round(s.energy) * 5 : 0);
const hurt = (s, T, name) => { s.energy -= T.hit; s.stats.hits[name] = (s.stats.hits[name] || 0) + 1; s.stats.lastHit = name; };

export function touching(sh, x, y, r = R) {
  if (sh[0] === 'c') return Math.hypot(x - sh[1], y - sh[2]) < r + sh[3];
  const dx = x - clamp(x, sh[1], sh[3]), dy = y - clamp(y, sh[2], sh[4]); return dx * dx + dy * dy < r * r;
}

/* L: a *.rules.js file. See LEVELS.md for what it holds. */
export function createRun(T, L, rand = Math.random) {
  const total = T.chapterSeconds, xAt = t => T.speedStart * t + (T.speedEnd - T.speedStart) * t * t / (2 * total);
  const s = { t: 0, x: 0, dist: 0, speed: T.speedStart, y: 6, vy: 0, energy: 100, safe: 0, taps: 0, over: false, won: false, things: [], cups: [], events: [], stats: stats(), total, score: 0, force: 0 };
  let nextAt = 3, lastY = 6, dry = 0, last = null, n = 0;
  /* fills the road ahead: every obstacle has a fixed moment (at) when Boo reaches it, so its movement can be timed to that */
  function plan() {
    const end = total - 1.6;
    while (nextAt < end && nextAt < s.t + 14) {
      const q = nextAt / total, p = q, speed = lerp(T.speedStart, T.speedEnd, q), gap = lerp(T.gapStart, T.gapEnd, q);
      const id = L.plan({ rand, p, last, n }), h = L.hazards[id]; if (!h) throw new Error(L.key + ' has no hazard called ' + id);
      const o = h.make({ rand, p, q, gap, lastY, speed }); o.id = id; o.at = nextAt; o.x = xAt(nextAt); o.w = o.w || 1.2; o.y = o.y === undefined ? 6 : o.y; o.key = ++uid; o.n = n;
      const wait = lerp(T.spacingStart, T.spacingEnd, q) * (o.rest || 1), hold = o.w / speed; s.things.push(o); if (h.pose) h.pose(o, s.t);
      if (o.cups && o.cups.length && rand() < T.cupChance) [o.cups[o.cups.length >> 1]].forEach(c => s.cups.push({ x: o.x + c[0], y: clamp(c[1], 1.4, 11), key: ++uid }));
      if (dry >= 3 || rand() < T.cupChance) { s.cups.push({ x: xAt(nextAt + hold + wait * .5), y: clamp(o.y + (rand() * 2 - 1) * 1.8, 1.6, 10.8), key: ++uid }); dry = 0; } else dry++;
      last = id; lastY = o.y; n++; nextAt += wait + hold;
    }
  }
  s.tap = () => { if (!s.over) { s.vy = T.lift; s.taps++; } };
  s.step = dt => {
    if (s.over) return;
    s.t += dt; s.speed = lerp(T.speedStart, T.speedEnd, clamp(s.t / total, 0, 1)); s.x = s.dist = xAt(s.t); plan();
    s.force = 0;
    for (const o of s.things) { const h = L.hazards[o.id]; if (h.pose) h.pose(o, s.t); if (h.force) s.force += h.force(o, s.x, s.y, s.t) || 0; }
    s.vy = clamp(s.vy + (s.force - T.gravity) * dt, -11, 11); s.y += s.vy * dt;
    if (s.y > TOP) { s.y = TOP; s.vy = Math.min(s.vy, 0); } if (s.y < FLOOR) { s.y = FLOOR; s.vy = Math.max(s.vy, 0); }
    s.safe = Math.max(0, s.safe - dt);
    for (let i = s.things.length - 1; i >= 0; i--) {
      const o = s.things[i], h = L.hazards[o.id];
      if (!o.hit && !o.passed && !s.safe && Math.abs(o.x - s.x) < 30 && h.shapes(o).some(q => touching(q, s.x, s.y))) { o.hit = true; o.hitAt = s.t; s.safe = T.safeSeconds; hurt(s, T, h.name); s.events.push('hit'); }
      if (!o.passed && s.x > o.x + o.w / 2 + 1) { o.passed = true; if (!o.hit) s.stats.dodged++; }
      if (s.x > o.x + o.w + 26) s.things.splice(i, 1);
    }
    for (let i = s.cups.length - 1; i >= 0; i--) { const c = s.cups[i]; if (Math.abs(c.x - s.x) < .95 && Math.abs(c.y - s.y) < 1.1) { s.cups.splice(i, 1); s.stats.coffee++; s.energy = Math.min(100, s.energy + T.coffee); s.events.push('coffee'); } else if (c.x < s.x - 16) s.cups.splice(i, 1); }
    s.energy -= T.drain * dt; if (s.energy <= 0) { s.energy = 0; s.over = true; } else if (s.t >= total) s.over = s.won = true;
    s.score = score(s); if (s.over) s.events.push('over');
  };
  plan(); return s;
}
let uid = 0;

/* The reduced motion game: the same chapter on a grid, 5 heights by one column every 4 metres. Nothing moves until you do. */
export function createSteps(T, L, rand = Math.random) {
  const LANES = 5, total = Math.max(8, Math.round(T.stepsPerChapter)), cols = []; let lane = 2, last = -1;
  for (let c = 0; c <= total; c++) cols.push({ block: [], kind: 0, cup: -1, x: c * 4 + 8 });
  for (let c = 3; c < total;) {
    const hard = c / total > .5, open = clamp(lane + Math.floor(rand() * 5) - 2, 0, 4); let k = Math.floor(rand() * 3); if (k === last) k = (k + 1) % 3; last = k; const col = cols[c]; col.kind = k;
    for (let l = 0; l < LANES; l++) if (l !== open && (k === 0 ? (hard || l !== (open < 2 ? open + 1 : open - 1)) : k === 1 ? (open > 2 ? l < open : l > open) : (l + open) % 2)) col.block.push(l);
    if (rand() < T.cupChance * 1.5) cols[c - 1].cup = clamp(open + (rand() < .5 ? 0 : Math.sign(lane - open)), 0, 4);
    lane = open; c += hard ? 2 + (rand() < .35) : 3;
  }
  const s = { steps: true, lanes: LANES, cols, col: 0, lane: 2, x: 8, dist: 0, energy: 100, over: false, won: false, events: [], stats: stats(), total, score: 0, t: 0 };
  s.laneY = l => 1.4 + l * 2.3; s.y = s.laneY(2);
  s.move = d => { // d: 1 up, 0 straight, -1 down
    if (s.over) return; s.lane = clamp(s.lane + d, 0, 4); s.col++; s.dist = s.col * 7; const k = cols[s.col]; s.x = k.x; s.y = s.laneY(s.lane); s.energy -= T.drain;
    if (k.block.includes(s.lane)) { hurt(s, T, L.cells[k.kind]); s.events.push('hit'); } else if (k.block.length) s.stats.dodged++;
    if (k.cup === s.lane) { s.stats.coffee++; s.energy = Math.min(100, s.energy + T.coffee); k.cup = -1; s.events.push('coffee'); }
    if (s.energy <= 0) { s.energy = 0; s.over = true; } else if (s.col >= total) s.over = s.won = true; s.score = score(s); if (s.over) s.events.push('over');
  };
  return s;
}
