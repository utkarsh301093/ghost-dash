// Boo, the snow ghost. Sprites and scenes copied unchanged from the "Keypad AI characters" canvas.
// BOO.sprite(mood,frame 0-5): 32x32 markup. BOO.scene(mood,frame 0-7): 75x32 chat tile markup.
// Moods: idle, listen, work, ask, done, oops, sleep.
const BOO=(()=>{
const COL = {
  o: '#26223A', e: '#26223A', b: '#FAF8FF', s: '#DEDAEE', d: '#B7B1CF', h: '#FFFFFF', t: '#FF7A90', y: '#FFD34D', bl: '#9AD8FF', g: '#8C86A0',
  z: '#C9C4D6', r: '#E85D4A', p: '#B9A8FF', eq: '#8FD0FF', eq2: '#E2F4FF', doc: '#E6E4EE', docl: '#6E6A82', mag: '#D3D7DF', magh: '#B5793A',
  moon: '#FFE9A8', st: '#FFF6D6', sh: 'rgba(0,0,0,0.5)'
};
const rect = (x0, y0, w, h, c) => { const a = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) a.push([x, y, c]); return a; };
const FACE = {
  idle: [...rect(11, 15, 2, 3, 'e'), [11, 15, 'h'], ...rect(19, 16, 2, 2, 'e'), [19, 16, 'h'], [14, 20, 'e'], [15, 21, 'e'], [16, 21, 'e'], [17, 21, 'e'], [18, 20, 'e']],
  listen: [...rect(10, 15, 3, 3, 'e'), [10, 15, 'h'], ...rect(19, 15, 3, 3, 'e'), [19, 15, 'h'], ...rect(15, 20, 2, 2, 'e')],
  work: [...rect(11, 17, 2, 1, 'e'), ...rect(19, 17, 2, 1, 'e'), [10, 15, 'd'], [11, 15, 'd'], [12, 16, 'd'], [21, 15, 'd'], [20, 15, 'd'], [19, 16, 'd'], ...rect(14, 20, 4, 1, 'e'), [18, 20, 't'], [18, 21, 't']],
  ask: [...rect(10, 14, 3, 4, 'e'), [10, 14, 'h'], [11, 14, 'h'], ...rect(19, 15, 3, 3, 'e'), [19, 15, 'h'], ...rect(15, 20, 2, 1, 'e'), [10, 12, 'e'], [11, 12, 'e'], [20, 13, 'e'], [21, 13, 'e']],
  done: [[10, 17, 'e'], [11, 16, 'e'], [12, 17, 'e'], [19, 17, 'e'], [20, 16, 'e'], [21, 17, 'e'], ...rect(13, 19, 6, 1, 'e'), [13, 20, 'e'], ...rect(14, 20, 4, 1, 'e'), [18, 20, 'e'], [14, 21, 'e'], [15, 21, 't'], [16, 21, 't'], [17, 21, 'e'], [15, 22, 'e'], [16, 22, 'e']],
  oops: [[10, 15, 'e'], [12, 15, 'e'], [11, 16, 'e'], [10, 17, 'e'], [12, 17, 'e'], [19, 15, 'e'], [21, 15, 'e'], [20, 16, 'e'], [19, 17, 'e'], [21, 17, 'e'], [13, 21, 'e'], [14, 20, 'e'], [15, 21, 'e'], [16, 20, 'e'], [17, 21, 'e'], [18, 20, 'e']],
  sleep: [[10, 16, 'e'], [11, 17, 'e'], [12, 17, 'e'], [13, 16, 'e'], [18, 16, 'e'], [19, 17, 'e'], [20, 17, 'e'], [21, 16, 'e'], [15, 21, 'e'], [16, 21, 'e']]
};
const ARMS = {
  idle: [[[4, 18], [3, 19], [4, 19]], [[4, 18], [3, 19], [4, 19]]],
  listen: [[[4, 18], [3, 19], [4, 19]], [[4, 18], [3, 19], [4, 19]]],
  work: [[[4, 18], [3, 19], [4, 19]], [[4, 19], [3, 20], [4, 20]]],
  ask: [[[4, 18], [3, 19], [4, 19]], [[4, 18], [3, 19], [4, 19]]],
  done: [[[4, 13], [3, 12], [4, 12]], [[4, 12], [3, 11], [4, 11]]],
  oops: [[[4, 12], [5, 11]], [[4, 12], [5, 11]]],
  sleep: [[[4, 20], [4, 21]], [[4, 20], [4, 21]]]
};
const RARM = {
  listen: [[[27, 14], [28, 13], [28, 14]], [[27, 14], [28, 13], [28, 14]]],
  ask: [[[27, 12], [28, 11], [29, 10]], [[27, 12], [28, 11], [28, 10]]]
};
const EXTRA = {
  listen: [[[29, 15, 'g'], [30, 16, 'g'], [30, 17, 'g'], [29, 18, 'g']], [[29, 15, 'g'], [30, 16, 'g'], [30, 17, 'g'], [29, 18, 'g'], [31, 13, 'g'], [31, 14, 'g'], [31, 19, 'g'], [31, 20, 'g']]],
  work: [
    [...rect(25, 2, 5, 1, 'o'), ...rect(25, 9, 5, 1, 'o'), [25, 3, 'o'], [29, 3, 'o'], [26, 4, 'o'], [28, 4, 'o'], [27, 5, 'o'], [26, 6, 'o'], [28, 6, 'o'], [25, 7, 'o'], [29, 7, 'o'], [25, 8, 'o'], [29, 8, 'o'], [26, 3, 'y'], [27, 3, 'y'], [28, 3, 'y'], [27, 4, 'y'], [27, 8, 'y']],
    [...rect(25, 2, 5, 1, 'o'), ...rect(25, 9, 5, 1, 'o'), [25, 3, 'o'], [29, 3, 'o'], [26, 4, 'o'], [28, 4, 'o'], [27, 5, 'o'], [26, 6, 'o'], [28, 6, 'o'], [25, 7, 'o'], [29, 7, 'o'], [25, 8, 'o'], [29, 8, 'o'], [27, 3, 'y'], [27, 6, 'y'], [26, 8, 'y'], [27, 8, 'y'], [28, 8, 'y'], [27, 7, 'y']]
  ],
  done: [
    [[4, 5, 'y'], [3, 6, 'y'], [4, 6, 'h'], [5, 6, 'y'], [4, 7, 'y'], [28, 20, 'y'], [27, 21, 'y'], [28, 21, 'h'], [29, 21, 'y'], [28, 22, 'y'], [27, 3, 'y']],
    [[27, 3, 'y'], [26, 4, 'y'], [27, 4, 'h'], [28, 4, 'y'], [27, 5, 'y'], [2, 20, 'y'], [1, 21, 'y'], [2, 21, 'h'], [3, 21, 'y'], [2, 22, 'y'], [4, 6, 'y']]
  ],
  sleep: [
    [...rect(24, 5, 4, 1, 'z'), [26, 6, 'z'], [25, 7, 'z'], ...rect(24, 8, 4, 1, 'z'), ...rect(28, 1, 3, 1, 'z'), [29, 2, 'z'], ...rect(28, 3, 3, 1, 'z')],
    [...rect(24, 4, 4, 1, 'z'), [26, 5, 'z'], [25, 6, 'z'], ...rect(24, 7, 4, 1, 'z'), ...rect(28, 0, 3, 1, 'z'), [29, 1, 'z'], ...rect(28, 2, 3, 1, 'z')]
  ]
};
const BOB = [-1, -1, -2, -2, -2, -1];
function ell(x, y, cx, cy, rx, ry) { const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry; return nx * nx + ny * ny <= 1; }
function booMap(id, k, extras) {
  const base = {}, put = (m, x, y, c) => { if (x >= 0 && x < 32 && y >= 0 && y < 32) m[x + ',' + y] = c; };
  const has = (m, x, y) => !!m[x + ',' + y], ph = k % 2;
  const dy = BOB[k] + (id === 'sleep' ? 2 : 0) + (id === 'done' && (k === 2 || k === 3) ? -1 : 0);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const wide = y >= 24, ins = y <= 16 ? ell(x, y, 16, 16.5, 10.5, 9.5) : x >= (wide ? 4 : 5) && x <= (wide ? 27 : 26) && y <= 27 + Math.round(1.2 * Math.sin((x + 2 * k) * Math.PI / 4));
    if (!ins) continue;
    const nx = (x + 0.5 - 16) / 11, ny = (y + 0.5 - 17) / 11, l = -0.6 * nx - 0.8 * ny, chk = (x + y) % 2 === 0;
    let c = 'b';
    if (l < -0.62 || (l < -0.55 && chk)) c = 'd';
    else if (l < -0.28 || (l < -0.2 && chk)) c = 's';
    put(base, x, y + dy, c);
  }
  (ARMS[id] || ARMS.idle)[ph].forEach(([x, y]) => put(base, x, y + dy, 's'));
  (RARM[id] ? RARM[id][ph] : (ARMS[id] || ARMS.idle)[ph].map(([x, y]) => [31 - x, y])).forEach(([x, y]) => put(base, x, y + dy, 's'));
  const bo = ph ? -1 : 0;
  if (id === 'ask') { for (let y = 1; y <= 8; y++) for (let x = 24; x <= 29; x++) if (!((y === 1 || y === 8) && (x === 24 || x === 29))) put(base, x, y + bo, 'h'); put(base, 24, 9 + bo, 'h'); put(base, 23, 10 + bo, 'h'); }
  if (id === 'oops') [[27, 7], [26, 8], [27, 8], [28, 8], [26, 9], [27, 9], [28, 9], [27, 10]].forEach(([x, y]) => put(base, x, y + ph, 'bl'));
  const px = Object.assign({}, base);
  Object.keys(base).forEach((key) => {
    const [x, y] = key.split(',').map(Number);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ax, ay]) => { if (!has(base, x + ax, y + ay)) put(px, x + ax, y + ay, 'o'); });
  });
  [[11, 9], [12, 9], [10, 10], [9, 11], [9, 12], [13, 8]].forEach(([x, y]) => { if (base[x + ',' + (y + dy)]) put(px, x, y + dy, 'h'); });
  let face = FACE[id];
  if (k === 4 && (id === 'idle' || id === 'listen' || id === 'work')) {
    face = face.filter(([x, y]) => !(y >= 14 && y <= 18 && ((x >= 10 && x <= 12) || (x >= 19 && x <= 21))));
    face = face.concat([[10, 17, 'e'], [11, 17, 'e'], [12, 17, 'e'], [19, 17, 'e'], [20, 17, 'e'], [21, 17, 'e']]);
  }
  face.forEach(([x, y, c]) => put(px, x, y - 1 + dy, c));
  if (id === 'ask') [[26, 2], [27, 2], [26, 3], [27, 3], [26, 4], [27, 4], [26, 6], [27, 6]].forEach(([x, y]) => put(px, x, y + bo, 'r'));
  if (id === 'oops') put(px, 26, 8 + ph, 'h');
  if (extras && EXTRA[id]) EXTRA[id][ph].forEach(([x, y, c]) => put(px, x, y, c));
  return { px, dy };
}
function toPaths(m) {
  const by = {};
  Object.keys(m).forEach((key) => { const [x, y] = key.split(','); by[m[key]] = (by[m[key]] || '') + `M${x} ${y}h1v1h-1z`; });
  return ['sh', 'eq', 'eq2', 'doc', 'docl', 'moon', 'st', 'o', 'b', 's', 'd', 'h', 'e', 't', 'y', 'bl', 'g', 'z', 'p', 'mag', 'magh', 'r'].filter((c) => by[c]).map((c) => ({ fill: COL[c], d: by[c] }));
}
function sprite(id, k) {
  const { px, dy } = booMap(id, k, true), m = {};
  const a = dy <= -2 ? 11 : 10, b = dy <= -2 ? 20 : 21;
  for (let x = a; x <= b; x++) m[x + ',31'] = 'sh';
  return toPaths(Object.assign(m, px));
}
const RING = [[-4, -1], [-4, 0], [-4, 1], [4, -1], [4, 0], [4, 1], [-1, -4], [0, -4], [1, -4], [-1, 4], [0, 4], [1, 4], [-3, -2], [-2, -3], [3, -2], [2, -3], [-3, 2], [-2, 3], [3, 2], [2, 3]];
function scene(id, k) {
  const m = {}, put = (x, y, c) => { if (x >= 0 && x < 75 && y >= 0 && y < 32) m[x + ',' + y] = c; };
  let bx = 21, flip = false, bid = id, extras = false;
  const front = [];
  if (id === 'idle') {
    bx = [8, 13, 18, 23, 28, 23, 18, 13][k]; flip = k >= 5;
    [48, 58, 67].forEach((x, i) => put(x + (k % 2), 27 - ((k * 3 + i * 9) % 24), 'z'));
  }
  if (id === 'listen') {
    bx = 1;
    for (let i = 0; i < 12; i++) {
      const h = 2 + Math.round(11 * Math.abs(Math.sin(i * 1.1 + k * 0.8)) * (0.55 + 0.45 * Math.abs(Math.sin(k * 0.7 + i * 0.3))));
      const x = 38 + i * 3, y0 = 16 - Math.floor(h / 2);
      for (let y = y0; y < y0 + h; y++) { put(x, y, y === y0 ? 'eq2' : 'eq'); put(x + 1, y, y === y0 ? 'eq2' : 'eq'); }
    }
  }
  if (id === 'work') {
    bx = 0;
    [40, 51, 62].forEach((x0) => {
      for (let y = 9; y <= 20; y++) for (let x = x0; x < x0 + 8; x++) put(x, y, 'doc');
      put(x0 + 7, 9, 'docl');
      [12, 14, 16, 18].forEach((y, j) => { for (let x = x0 + 2; x < x0 + (j % 2 ? 5 : 6); x++) put(x, y, 'docl'); });
    });
    const cx = 42 + Math.round(k * 4.2), cy = 15;
    RING.forEach(([dx, dy]) => front.push([cx + dx, cy + dy, 'mag']));
    [[3, 3], [4, 4], [5, 5], [6, 6]].forEach(([dx, dy]) => front.push([cx + dx, cy + dy, 'magh']));
    [48, 52, 56].forEach((x, i) => { put(x, 27, i <= k % 3 ? 'doc' : 'docl'); put(x + 1, 27, i <= k % 3 ? 'doc' : 'docl'); });
  }
  if (id === 'ask') {
    bx = 21; extras = true;
    if (k % 2 === 0) {
      for (let x = 3; x <= 71; x++) { put(x, 1, 'r'); put(x, 30, 'r'); }
      for (let y = 3; y <= 28; y++) { put(1, y, 'r'); put(73, y, 'r'); }
      [[2, 2], [72, 2], [2, 29], [72, 29]].forEach(([x, y]) => put(x, y, 'r'));
    }
  }
  if (id === 'done') {
    bx = 21; extras = true;
    const cs = ['y', 'r', 'bl', 't', 'p'];
    for (let i = 0; i < 16; i++) {
      const x = (i * 29 + 7) % 73 + 1, y = ((i * 13) + k * 4) % 34 - 1;
      front.push([x, y, cs[i % 5]]); front.push([x + (i % 2 ? 1 : 0), y + (i % 2 ? 0 : 1), cs[i % 5]]);
    }
  }
  if (id === 'oops') {
    bx = [12, 22, 32, 43, 40, 39, 39, 39][k]; bid = k < 3 ? 'idle' : 'oops';
    if (k === 3) [[73, 10], [72, 11], [73, 11], [71, 12], [72, 12], [73, 12], [72, 13], [73, 13], [73, 14], [70, 9], [70, 15]].forEach(([x, y]) => front.push([x, y, 'y']));
    if (k === 3) front.push([72, 12, 'h']);
    if (k >= 4) [0, 1, 2].forEach((i) => { const a = (k - 4) * 1.6 + i * 2.09; front.push([bx + 16 + Math.round(9 * Math.cos(a)), 4 + Math.round(2.5 * Math.sin(a)), 'y']); });
  }
  if (id === 'sleep') {
    bx = 4; extras = true;
    for (let y = 2; y <= 12; y++) for (let x = 60; x <= 70; x++) if (ell(x, y, 65, 7, 4.6, 4.6) && !ell(x, y, 67.5, 5.8, 4, 4)) put(x, y, 'moon');
    [[48, 5], [55, 12], [72, 19], [50, 22], [61, 25], [44, 14]].forEach(([x, y], i) => { if ((i + k) % 3 !== 0) put(x, y, 'st'); });
  }
  const { px, dy } = booMap(bid, k % 6, extras);
  const a = dy <= -2 ? 11 : 10, b = dy <= -2 ? 20 : 21;
  for (let x = a; x <= b; x++) put(bx + (flip ? 31 - x : x), 31, 'sh');
  Object.keys(px).forEach((key) => { const [x, y] = key.split(',').map(Number); put(bx + (flip ? 31 - x : x), y, px[key]); });
  front.forEach(([x, y, c]) => put(x, y, c));
  return toPaths(m);
}

const cache={},mk=(n,f)=>(id,k)=>cache[n+id+k]??=f(id,k).map(p=>`<path d="${p.d}" fill="${p.fill}"/>`).join('');
return{sprite:mk('s',sprite),scene:mk('t',scene)};
})();
export default BOO;
