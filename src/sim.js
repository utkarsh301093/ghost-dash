// The rules of the game. No drawing, so dev/fair.mjs can play it in Node. Units are metres. +x is forward, y is up.
export const TUNING = {
  speedStart: 5.4,     // metres per second at the start
  speedEnd: 9,         // and at the end of the last level
  gapStart: 5.2,       // opening left by an obstacle at the start
  gapEnd: 3.7,         // and at the end
  stageSeconds: 20,    // length of each level (four levels make an 80 second run)
  spacingStart: 2.1,   // seconds between obstacles at the start
  spacingEnd: 1.4,     // and at the end
  lift: 7.4,           // how hard one tap pushes Boo up
  gravity: 21,         // how quickly Boo drifts back down
  drain: 1.7,          // coffee lost per second (the meter holds 100)
  coffee: 9,           // coffee gained per cup
  hitFirst: 4,         // coffee lost per bump in the first level
  hitLast: 24,         // and in the last. Levels in between step up evenly
  safeSeconds: 1.2,    // after a bump, how long nothing else can hit Boo
  stepsPerStage: 15    // reduced motion version: moves in each level
};
export const FLOOR = .75, TOP = 12, R = .42;   // Boo's centre stays between FLOOR and TOP; R is Boo's size for bumps
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rng = s => { s = (s * 7919 + 13) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };

const stats = () => ({ coffee: 0, dodged: 0, hits: {}, lastHit: null });
const score = s => Math.floor(s.dist * 4) + s.stats.coffee * 50 + s.stats.dodged * 20 + (s.won ? 500 + Math.round(s.energy) * 5 : 0);
const hurt = (s, T, n, name) => { s.energy -= lerp(T.hitFirst, T.hitLast, n > 1 ? s.stage / (n - 1) : 0); s.stats.hits[name] = (s.stats.hits[name] || 0) + 1; s.stats.lastHit = name; };

export function touching(sh, x, y, r = R) {
  if (sh[0] === 'c') return Math.hypot(x - sh[1], y - sh[2]) < r + sh[3];
  const dx = x - clamp(x, sh[1], sh[3]), dy = y - clamp(y, sh[2], sh[4]); return dx * dx + dy * dy < r * r;
}

/* levels: the *.rules.js files, in order. See LEVELS.md for what they hold. */
/* from, of: which part of the full trip this is, so one level played alone keeps its real speed */
export function createRun(K, levels, rand = Math.random, from = 0, of = levels.length) {
  const N = levels.length, at = (a, b, q) => lerp(a, b, (from + q * N) / of), T = { ...K, speedStart: at(K.speedStart, K.speedEnd, 0), speedEnd: at(K.speedStart, K.speedEnd, 1), gapStart: at(K.gapStart, K.gapEnd, 0), gapEnd: at(K.gapStart, K.gapEnd, 1), spacingStart: at(K.spacingStart, K.spacingEnd, 0), spacingEnd: at(K.spacingStart, K.spacingEnd, 1) }, total = T.stageSeconds * N, xAt = t => T.speedStart * t + (T.speedEnd - T.speedStart) * t * t / (2 * total);
  const s = { t: 0, lt: 0, stage: 0, dist: 0, x: 0, x0: 0, speed: T.speedStart, y: 6, vy: 0, energy: 100, safe: 0, over: false, won: false, things: [], cups: [], events: [], stats: stats(), total, score: 0, force: 0 };
  let nextAt, lastY, dry, last, n;
  function enter(i) { s.stage = i; s.x0 = xAt(i * T.stageSeconds); s.things = []; s.cups = []; nextAt = i * T.stageSeconds + 3; lastY = 6; dry = 0; last = null; n = 0; plan(); }
  /* fills the road ahead: every obstacle has a fixed moment (at) when Boo reaches it, so its movement can be timed to that */
  function plan() {
    const L = levels[s.stage], end = (s.stage + 1) * T.stageSeconds - 1.6;
    while (nextAt < end && nextAt < s.t + 14) {
      const q = nextAt / total, p = (nextAt - s.stage * T.stageSeconds) / T.stageSeconds, speed = lerp(T.speedStart, T.speedEnd, q), gap = lerp(T.gapStart, T.gapEnd, q);
      const id = L.plan({ rand, p, last, n }), h = L.hazards[id]; if (!h) throw new Error(L.key + ' has no hazard called ' + id);
      const o = h.make({ rand, p, q, gap, lastY, speed }); o.id = id; o.at = nextAt; o.x = xAt(nextAt) - s.x0; o.w = o.w || 1.2; o.y = o.y === undefined ? 6 : o.y; o.key = ++uid; o.n = n;
      const wait = lerp(T.spacingStart, T.spacingEnd, q) * (o.rest || 1), hold = o.w / speed; s.things.push(o); if (h.pose) h.pose(o, s.t);
      if (o.cups) o.cups.forEach(c => s.cups.push({ x: o.x + c[0], y: clamp(c[1], 1.4, 11), key: ++uid }));
      if (dry >= 2 || rand() < .62) { s.cups.push({ x: xAt(nextAt + hold + wait * .5) - s.x0, y: clamp(o.y + (rand() * 2 - 1) * 1.8, 1.6, 10.8), key: ++uid }); dry = 0; } else dry++;
      last = id; lastY = o.y; n++; nextAt += wait + hold;
    }
  }
  s.tap = () => { if (!s.over) s.vy = T.lift; };
  s.step = dt => {
    if (s.over) return;
    s.t += dt; const p = clamp(s.t / total, 0, 1), st = Math.min(N - 1, Math.floor(s.t / T.stageSeconds));
    if (st !== s.stage) { enter(st); s.events.push('stage'); }
    s.lt = s.t - s.stage * T.stageSeconds; s.speed = lerp(T.speedStart, T.speedEnd, p); s.dist = xAt(s.t); s.x = s.dist - s.x0; plan();
    s.force = 0; const L = levels[s.stage];
    for (const o of s.things) { const h = L.hazards[o.id]; if (h.pose) h.pose(o, s.t); if (h.force) s.force += h.force(o, s.x, s.y, s.t) || 0; }
    s.vy = clamp(s.vy + (s.force - T.gravity) * dt, -11, 11); s.y += s.vy * dt;
    if (s.y > TOP) { s.y = TOP; s.vy = Math.min(s.vy, 0); } if (s.y < FLOOR) { s.y = FLOOR; s.vy = Math.max(s.vy, 0); }
    s.safe = Math.max(0, s.safe - dt);
    for (let i = s.things.length - 1; i >= 0; i--) {
      const o = s.things[i], h = L.hazards[o.id];
      if (!o.hit && !o.passed && !s.safe && Math.abs(o.x - s.x) < 30 && h.shapes(o).some(q => touching(q, s.x, s.y))) { o.hit = true; o.hitAt = s.t; s.safe = T.safeSeconds; hurt(s, T, N, h.name); s.events.push('hit'); }
      if (!o.passed && s.x > o.x + o.w / 2 + 1) { o.passed = true; if (!o.hit) s.stats.dodged++; }
      if (s.x > o.x + o.w + 26) s.things.splice(i, 1);
    }
    for (let i = s.cups.length - 1; i >= 0; i--) { const c = s.cups[i]; if (Math.abs(c.x - s.x) < .95 && Math.abs(c.y - s.y) < 1.1) { s.cups.splice(i, 1); s.stats.coffee++; s.energy = Math.min(100, s.energy + T.coffee); s.events.push('coffee'); } else if (c.x < s.x - 16) s.cups.splice(i, 1); }
    s.energy -= T.drain * dt; if (s.energy <= 0) { s.energy = 0; s.over = true; } else if (s.t >= total) s.over = s.won = true;
    s.score = score(s); if (s.over) s.events.push('over');
  };
  s.skipTo = i => { s.t = i * T.stageSeconds; s.dist = xAt(s.t); enter(i); s.x = 0; };
  enter(0); return s;
}
let uid = 0;

/* The reduced motion game: the same trip on a grid, 5 heights by one column every 4 metres. Nothing moves until you do. */
export function createSteps(T, levels, rand = Math.random) {
  const LANES = 5, N = levels.length, per = Math.max(5, Math.round(T.stepsPerStage)), total = per * N, cols = []; let lane = 2, last = -1;
  for (let c = 0; c <= total; c++) cols.push({ block: [], kind: 0, cup: -1, stage: Math.min(N - 1, Math.floor(c / per)), x: (c % per) * 4 + 8 });
  for (let c = 3; c < total;) {
    const st = cols[c].stage, open = clamp(lane + Math.floor(rand() * 5) - 2, 0, 4); let k = Math.floor(rand() * 3); if (k === last) k = (k + 1) % 3; last = k; const col = cols[c]; col.kind = k;
    for (let l = 0; l < LANES; l++) if (l !== open && (k === 0 ? (st === N - 1 || l !== (open < 2 ? open + 1 : open - 1)) : k === 1 ? (open > 2 ? l < open : l > open) : (l + open) % 2)) col.block.push(l);
    if (rand() < .7) cols[c - 1].cup = clamp(open + (rand() < .5 ? 0 : Math.sign(lane - open)), 0, 4);
    lane = open; c += st === 0 ? 3 : 2 + (rand() < .35);
  }
  const s = { steps: true, lanes: LANES, cols, col: 0, lane: 2, stage: 0, x: 8, dist: 0, energy: 100, over: false, won: false, events: [], stats: stats(), total, per, score: 0, t: 0 };
  s.y = 6; s.laneY = l => 1.4 + l * 2.3; s.y = s.laneY(2);
  s.move = d => { // d: 1 up, 0 straight, -1 down
    if (s.over) return; s.lane = clamp(s.lane + d, 0, 4); s.col++; s.dist = s.col * 8; const k = cols[s.col]; if (k.stage !== s.stage) { s.stage = k.stage; s.events.push('stage'); } s.x = k.x; s.y = s.laneY(s.lane); s.energy -= T.drain * 1.25;
    if (k.block.includes(s.lane)) { hurt(s, T, N, levels[s.stage].cells[k.kind]); s.events.push('hit'); } else if (k.block.length) s.stats.dodged++;
    if (k.cup === s.lane) { s.stats.coffee++; s.energy = Math.min(100, s.energy + T.coffee); k.cup = -1; s.events.push('coffee'); }
    if (s.energy <= 0) { s.energy = 0; s.over = true; } else if (s.col >= total) s.over = s.won = true; s.score = score(s); if (s.over) s.events.push('over');
  };
  return s;
}
