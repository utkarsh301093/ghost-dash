// The QuickPad's face, drawn once for the loading screen and again as the front of the 3D one, so the two line up exactly.
import BOO from './boo-art.js';
export const W = 360, H = 456, TILE = { x: 24, y: 54, w: 205.3, h: 84 }, UNIT = 2.5, SPAN = TILE.w - 32 * UNIT;
const sprites = {}; function sprite(mood, k) { const id = mood + k; if (sprites[id]) return sprites[id]; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); for (const [, d, fill] of BOO.sprite(mood, k).matchAll(/d="([^"]+)" fill="([^"]+)"/g)) { g.fillStyle = fill; for (const [, x, y] of d.matchAll(/M(-?\d+) (-?\d+)/g)) g.fillRect(+x, +y, 1, 1); } return sprites[id] = c; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
/* line icons on a 24 grid */
const KEYS = [['Frame', '#0A84FF', 'M8 3v18M16 3v18M3 8h18M3 16h18'], ['Component', '#BF5AF2', 'M12 2l3 3-3 3-3-3zM12 16l3 3-3 3-3-3zM5 9l3 3-3 3-3-3zM19 9l3 3-3 3-3-3z', '#33203F'], ['Export', '#30D158', 'M12 3v11M7 10l5 5 5-5M4 20h16', '#193021'], ['Group', '#A6A8B3', 'M4 4h16v16H4zM9 9h6v6H9z'], ['Mask', '#7D7AFF', 'M15 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0M21 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0'], ['Flatten', '#A6A8B3', 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5'], ['Outline', '#40C8C0', 'M4 20l1-5L16 4l4 4L9 19z'], ['Mic on', '#30D158', 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', '#193021'], ['Volume', '#EDEEF2', 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6'], ['25/5 min', '#FF5F57', 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 7v5l3 2']];
/* cracks in the glass over Boo's tile, from its middle, each with when it appears (0 to 1) */
const CRACKS = [[.05, [0, 0], [-14, -11], [-22, -26], [-37, -40]], [.05, [0, 0], [16, -8], [27, -22], [30, -41]], [.3, [0, 0], [-19, 6], [-41, 3], [-66, 14], [-101, 9]], [.3, [0, 0], [11, 14], [9, 29], [17, 41]], [.55, [16, -8], [41, -11], [62, -3], [101, -14]], [.55, [-19, 6], [-28, 22], [-46, 41]], [.8, [11, 14], [36, 17], [55, 30], [83, 41]], [.8, [-22, -26], [-52, -22], [-74, -41]], [.8, [-14, -11], [2, -19], [16, -8]]];
/* the whole front of the QuickPad, with Boo's tile empty; broken: with the glass over it cracked */
export function drawPad(c, broken) {
  const s = c.width / W, g = c.getContext('2d'), font = (n, w = 400) => { g.font = `${w} ${n}px Outfit, system-ui, sans-serif`; }; g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#2E2E36'; rr(g, 0, 0, W, H, 32); g.fill(); g.fillStyle = '#08080A'; rr(g, 11, 11, W - 22, H - 22, 22); g.fill();
  g.fillStyle = '#6C6E78'; rr(g, 25, 23, 20, 20, 5); g.fill(); g.fillStyle = '#fff'; font(12, 600); g.fillText('A', 35, 37.5); g.textAlign = 'left'; font(15); g.fillStyle = '#EDEEF2'; g.fillText('Apps', 53, 38); g.textAlign = 'right'; font(12); g.fillStyle = '#8B8D96'; g.fillText('USB', W - 26, 38); g.textAlign = 'center';
  const tile = (x, y, w, fill = '#17181D') => { g.fillStyle = fill; rr(g, x, y, w, 84, 14); g.fill(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke(); }; 
  KEYS.forEach(([name, ink, d, fill], i) => { const n = i ? i + 2 : 2, x = 24 + n % 3 * 106.67, y = i > 6 ? 344 : 54 + Math.floor(n / 3) * 92; tile(x, y, 98.67, fill); if (name === 'Volume') { g.save(); rr(g, x, y, 98.67, 84, 14); g.clip(); g.fillStyle = '#3A3B41'; g.fillRect(x, y + 38, 99, 50); g.restore(); } g.save(); g.translate(x + 37, y + 16); g.strokeStyle = ink; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); g.restore(); font(13); g.fillStyle = '#D6D8DF'; g.fillText(name, x + 49.3, y + 64); });
  tile(TILE.x, TILE.y, TILE.w); if (broken) { g.save(); rr(g, TILE.x, TILE.y, TILE.w, TILE.h, 14); g.clip(); g.translate(TILE.x + TILE.w / 2, TILE.y + TILE.h / 2); cracks(g, 0, 1); g.restore(); }
}
function cracks(g, from, to) { g.lineWidth = 1.1; g.lineJoin = 'round'; g.strokeStyle = 'rgba(235,238,255,.8)'; CRACKS.forEach(([at, ...p]) => { if (at < from || at >= to) return; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }); }

/* ---------- the opening, up to the moment Boo is out ----------
   It has to run while the page is busy building the world, so the whole thing is worked out up front and handed to the browser as transforms, which it plays by itself. */
export const BURST = 2.2, ARRIVE = BURST + 1.35;   // seconds: Boo breaks the glass; Boo is at the menu, if the 3D one isn't ready to take over
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (t, a, b) => clamp((t - a) / (b - a)), both = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
/* the menu's camera, for a stage this wide for its height. Also used by stage.js */
export function menuView(aspect) { const k = both(part(aspect, .55, 1.7)), side = 1.9 * both(part(aspect, 1.75, 2.2)); return { eye: [mix(1.2, 2.4, k) + side, mix(-.9, .5, k), mix(10.5, 7.6, k)], look: [mix(0, 1.75, k) + side, mix(-2.35, 0, k), 0], fov: mix(46, 40, k) }; }
function menuBoo(w, h) { const { eye, look, fov } = menuView(w / h), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = a => a.map(v => v / Math.hypot(...a)), f = unit(sub(look, eye)), r = unit([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], d = eye.map(v => -v), px = h / (2 * dot(d, f) * Math.tan(fov * Math.PI / 360)); return { x: w / 2 + dot(d, r) * px, y: h / 2 - dot(d, u) * px, size: 2.4 * px / .74 }; }
/* the struggle: Boo runs at each wall [when, where, 1 = hits it], then takes on the glass [when, how hard] */
const RUNS = [[.26, -.09, 1], [.62, 1.09, 1], [.92, .5, 0]], PUSH = [[1, .25], [1.32, .5], [1.68, 1]], SHEET = [['idle', 0], ['idle', 1], ['idle', 2], ['idle', 3], ['work', 0], ['work', 1], ['oops', 0], ['oops', 1]];
function struggle(t) {
  let x = .5, at0 = 0, wide = 1, hitAt = -9, side = 0, going = false; for (const [at, to, hit] of RUNS) { if (t < at) { const f = part(t, at0, at); going = to < x; x += (to - x) * (hit ? f ** 1.7 : both(f)); break; } x = to; at0 = at; if (hit) { hitAt = at; side = to < .5 ? -1 : 1; } }
  const since = t - hitAt, jolt = since < .9 ? side * Math.exp(-since * 9) * Math.cos(since * 26) : 0; if (since < .9) wide = 1 - .32 * Math.exp(-since * 14);
  let grow = 1, bulge = 0, crack = 0; PUSH.forEach(([at, power], i) => { const f = t - at; if (f > -.12) wide *= 1 + .12 * Math.sin(part(f, -.12, .04) * Math.PI); if (f < 0) return; const last = i === 2, k = last ? part(t, at, BURST) ** 1.6 : Math.sin(part(f, 0, .28) * Math.PI); grow += k * power * (last ? 1.25 : .9); bulge += k * power * .13; if (f > .08) crack = last ? (f > .28 ? 4 : 3) : i + 1; });
  const pushing = t > .92; if (t > 1.68) x += Math.sin(t * 70) * .012; return { x, going, wide, grow, bulge, crack, jolt, cell: since < .17 ? 6 : pushing ? 4 : Math.floor(t * 14) % 4, away: both(part(t, 1.3, BURST)) };
}
const $ = id => document.getElementById(id), size = () => { const b = $('intro'), p = $('pad'); return { w: b.offsetWidth, h: b.offsetHeight, x: p.offsetLeft, y: p.offsetTop, pw: p.offsetWidth, ph: p.offsetHeight }; };
let anims = [], late = [];
export const opening = {
  on: false, time: () => anims.length ? Math.max(0, (anims[0].currentTime || 0) / 1000) : 0, seek: t => anims.concat(late).forEach(a => { a.pause(); a.currentTime = t * 1000; }), jump: () => anims.concat(late).forEach(a => { if ((a.currentTime || 0) < ARRIVE * 1000) a.currentTime = ARRIVE * 1000; }),
  /* where the QuickPad ends up, as fractions of the stage: [centre x, centre y, height] */
  rect: () => { const b = size(); return [(b.x + b.pw / 2) / b.w, (b.y + b.ph / 2) / b.h, b.ph / b.h]; },
  /* the 3D escape is taking over, so the flat one isn't needed */
  drop: () => { late.forEach(a => a.cancel()); late = []; }, stop: () => { opening.drop(); anims.forEach(a => a.cancel()); anims = []; opening.on = false; },
  play() {
    const b = size(), zoom = b.w < b.h ? 2.1 : 2.6, n = Math.round(ARRIVE * 60), K = { pad: [], tile: [], boo: [], sheet: [], fly: [] }, C = [[], [], [], []], go = menuBoo(b.w, b.h), tx = b.x + b.pw * .3518, ty = b.y + b.ph * .2105, s0 = b.pw / W * UNIT * 32 * 2.2 / go.size, cx = Math.min(b.w * .97, tx + b.w * .5), cy = ty - b.h * .16;
    for (let i = 0; i <= n; i++) { const t = i / 60, offset = i / n, s = struggle(Math.min(t, BURST)), out = t >= BURST, kick = Math.max(0, t - BURST), fall = Math.max(0, kick - .35), f = 1 - s.away, z = 1 / mix(1 / zoom, 1, s.away), rock = Math.exp(-kick * 3.2) * Math.sin(kick * 11);
      K.pad.push({ offset, transform: `translate(${(14.82 * f + s.jolt * 1.6).toFixed(3)}%,${(28.95 * f + fall * fall * 330).toFixed(3)}%) rotate(${(s.jolt * 1.8 + rock * 5 + fall * 24).toFixed(3)}deg) scale(${z.toFixed(4)})` });
      K.tile.push({ offset, transform: `scale(${(1 + (out ? 0 : s.bulge)).toFixed(4)},${(1 + (out ? 0 : s.bulge) * 1.6).toFixed(4)})` });
      K.boo.push({ offset, opacity: out ? 0 : 1, transform: `translateX(${(s.x * SPAN / (32 * UNIT) * 100).toFixed(2)}%) scale(${((s.going ? -1 : 1) * s.grow * s.wide).toFixed(3)},${(s.grow / s.wide).toFixed(3)})`, easing: 'step-end' }); K.sheet.push({ offset, transform: `translateX(-${s.cell * 10}%)`, easing: 'step-end' });
      C.forEach((c, j) => c.push({ offset, opacity: s.crack > j ? 1 : 0, easing: 'step-end' }));
      const p = both(part(t, BURST, ARRIVE)), q = 1 - p, k = mix(s0, 1, 1 - (1 - p) ** 2); K.fly.push({ offset, opacity: out ? 1 : 0, transform: `translate(${(q * q * tx + 2 * q * p * cx + p * p * go.x - go.size / 2).toFixed(1)}px,${(q * q * ty + 2 * q * p * cy + p * p * go.y - go.size / 2).toFixed(1)}px) rotate(${(Math.sin(p * Math.PI * 2) * 14).toFixed(2)}deg) scale(${k.toFixed(4)})` }); }
    const o = { duration: ARRIVE * 1000, fill: 'both' }, fly = $('fly'); fly.style.width = fly.style.height = go.size + 'px';
    anims = [$('pad').animate(K.pad, o), $('padtile').animate(K.tile, o), $('padboo').animate(K.boo, o), $('padsheet').animate(K.sheet, o), ...C.map((c, j) => $('padtile').querySelectorAll('.crack')[j].animate(c, o))];
    $('start').hidden = false; $('start').inert = true; late = [fly.animate(K.fly, o), $('flysheet').animate([{ transform: 'none' }, { transform: 'translateX(-40%)' }], { duration: 700, iterations: Infinity, easing: 'steps(4)' }), $('fly').firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-3%)' }], { duration: 1100, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }), $('start').animate([{ opacity: 0 }, { opacity: 1 }], { delay: ARRIVE * 1000 - 250, duration: 350, fill: 'both' }), ...['padsay', 'skip'].map(id => $(id).animate([{ opacity: 1 }, { opacity: 0 }], { delay: ARRIVE * 1000 - 400, duration: 200, fill: 'both' }))]; opening.on = true; if (/introstep/.test(location.search)) opening.seek(0);
  }
};
/* puts the QuickPad and Boo's poses in place; without motion this is all there is */
export function showPad() {
  const c = $('padface'); c.width = W * 3; c.height = H * 3; drawPad(c); if (document.fonts) document.fonts.load('400 13px Outfit').then(() => drawPad(c)).catch(() => 0);
  ['padsheet', 'flysheet'].forEach(id => { const e = $(id), g = e.getContext('2d'); e.width = 320; e.height = 32; SHEET.forEach(([mood, k], i) => g.drawImage(sprite(mood, k), i * 32, 0)); });
  document.querySelectorAll('.crack').forEach((e, j) => { e.width = TILE.w * 4; e.height = TILE.h * 4; const g = e.getContext('2d'); g.scale(4, 4); g.translate(TILE.w / 2, TILE.h / 2); cracks(g, [0, .2, .5, .7][j], [.2, .5, .7, 1][j]); });
}
