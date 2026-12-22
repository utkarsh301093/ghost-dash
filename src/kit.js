// The building kit every level uses: materials, geometry helpers, foliage, water, signs, instancing and merging. See LEVELS.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng } from './sim.js';
export const shared = { time: { value: 0 }, wind: { value: 1 } };

/* ---------- procedural textures ---------- */
const S = 512, H2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
function vnoise(x, y, p, s) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const w = v => ((v % p) + p) % p, a = H2(w(i), w(j), s), b = H2(w(i + 1), w(j), s), c = H2(w(i), w(j + 1), s), d = H2(w(i + 1), w(j + 1), s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }
const fbm = (u, v, p, s, o = 5) => { let a = .5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * vnoise(u * p, v * p, p, s + i); n += a; a *= .5; p *= 2; } return r / n; };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* each surface returns [height, light (multiplies the colour), roughness] at u, v in 0..1; size is metres covered */
const cell = (u, v, nx, ny, off, gap, s) => { let y = v * ny; const j = Math.floor(y); let x = u * nx + (j % 2 ? off : 0); const i = Math.floor(x); x -= i; y -= j; const ex = Math.min(x, 1 - x) / nx, ey = Math.min(y, 1 - y) / ny, e = Math.min(ex, ey); return { r: H2(((i % nx) + nx) % nx, j, s), e: smooth(gap * .4, gap, e), x, y }; };
const SURF = {
  plaster: { size: 3, n: .5, f: (u, v) => { const a = fbm(u, v, 6, 1), b = fbm(u, v, 40, 2, 3), st = fbm(u, v * .12, 24, 3, 3); return [a * .4 + b * .5, .86 + .12 * a + .06 * b - .12 * smooth(.55, .85, st), .85 + .1 * b]; } },
  concrete: { size: 4, n: .7, f: (u, v) => { const a = fbm(u, v, 5, 4), b = fbm(u, v, 60, 5, 3), st = fbm(u, v * .08, 30, 6, 3), pit = smooth(.78, .86, vnoise(u * 90, v * 90, 90, 7)), jn = Math.min(Math.abs(v * 2 % 1), Math.abs(1 - v * 2 % 1)) < .008 ? 1 : 0; return [a * .3 + b * .4 - pit * .5 - jn * .6, .78 + .2 * a + .06 * b - .22 * smooth(.5, .85, st) - pit * .12 - jn * .25, .88]; } },
  brick: { size: 2, n: 1.6, f: (u, v) => { const c = cell(u, v, 8, 24, .5, .006, 8), g = fbm(u, v, 48, 9, 3); return [c.e * .8 + g * .25, c.e * (.66 + .34 * c.r + .12 * g - .06) + (1 - c.e) * .92, .9]; } },
  stone: { size: 4, n: 1.4, f: (u, v) => { const c = cell(u, v, 4, 8, .5, .006, 10), g = fbm(u, v, 14, 11), h = fbm(u, v, 60, 12, 3); return [c.e * .7 + g * .35 + h * .15, (.72 + .16 * c.r + .2 * g) * (.62 + .38 * c.e), .86 + .1 * h]; } },
  tiles: { size: 3, n: 2, f: (u, v) => { const c = cell(u, v, 10, 9, .5, .003, 13), a = Math.sin(c.x * Math.PI), g = fbm(u, v, 30, 14, 3); return [a * .6 + (1 - c.y) * .7 + g * .1, (.62 + .3 * c.r + .14 * g) * (.7 + .3 * smooth(0, .25, 1 - c.y)), .8]; } },
  wood: { size: 2, n: .9, f: (u, v) => { const c = cell(u, v, 1, 8, .37, .004, 15), g = fbm(u, v, 4, 16, 2), l = fbm(u * .15, v + g * .02, 90, 17, 3); return [c.e * .6 + l * .4, (.64 + .22 * c.r + .3 * l) * (.55 + .45 * c.e), .78]; } },
  bark: { size: 1.5, n: 2, f: (u, v) => { const l = fbm(u, v * .3, 22, 18, 4), g = fbm(u, v, 40, 19, 3); return [l, .5 + .6 * l + .1 * g, .95]; } },
  asphalt: { size: 5, n: .8, f: (u, v) => { const a = fbm(u, v, 5, 20), b = vnoise(u * 200, v * 200, 200, 21), cr = smooth(.49, .5, fbm(u, v, 7, 22)) - smooth(.5, .512, fbm(u, v, 7, 22)); return [b * .5 - cr * .3, .72 + .22 * a + .2 * (b - .5) - cr * .12, .8 + .15 * b - .15 * smooth(.6, .8, a)]; } },
  paving: { size: 3, n: 1.2, f: (u, v) => { const c = cell(u, v, 5, 5, 0, .006, 23), g = fbm(u, v, 40, 24, 3); return [c.e * .7 + g * .2, (.74 + .2 * c.r + .12 * g) * (.6 + .4 * c.e), .85]; } },
  grass: { size: 6, n: 1.3, f: (u, v) => { const a = fbm(u, v, 5, 25), b = fbm(u, v * .5, 110, 26, 2), d = vnoise(u * 220, v * 120, 120, 27); return [b * .7 + d * .4, .52 + .4 * a + .4 * (b - .5) + .25 * (d - .5), .95]; } },
  dirt: { size: 5, n: 1, f: (u, v) => { const a = fbm(u, v, 6, 28), b = fbm(u, v, 70, 29, 3); return [a * .5 + b * .5, .66 + .28 * a + .18 * b, .95]; } },
  sand: { size: 5, n: .6, f: (u, v) => { const a = fbm(u, v, 6, 30), r = Math.sin((v * 40 + a * 6) * 6.283) * .5 + .5; return [r * .4 + a * .3, .84 + .14 * a + .05 * r, .95]; } },
  rock: { size: 6, n: 2.2, f: (u, v) => { const a = fbm(u, v, 5, 31, 6), r = 1 - Math.abs(fbm(u, v, 9, 32) * 2 - 1); return [a * .7 + r * .6, .5 + .5 * a + .15 * r, .92]; } },
  snow: { size: 6, n: .5, f: (u, v) => { const a = fbm(u, v, 6, 33); return [a, .93 + .07 * a, .7]; } },
  metal: { size: 3, n: .3, f: (u, v) => { const a = fbm(u, v, 6, 34), b = fbm(u, v * .1, 60, 35, 3); return [a * .3 + b * .2, .86 + .14 * a, .7 + .3 * a]; } },
  corrugated: { size: 2, n: 2.2, f: (u, v) => { const w = Math.sin(u * 12 * 6.283) * .5 + .5, a = fbm(u, v, 6, 36), rs = smooth(.55, .8, fbm(u, v * .5, 12, 37)); return [w, .72 + .2 * w + .1 * a - rs * .3, .6 + .3 * rs]; } }
};
const texCache = {};
function surface(name) {
  if (texCache[name]) return texCache[name]; const d = SURF[name], hs = new Float32Array(S * S), a = new Uint8ClampedArray(S * S * 4), n = new Uint8ClampedArray(S * S * 4), r = new Uint8ClampedArray(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, q = d.f(x / S, 1 - (y + 1) / S), k = q[1] * 255; hs[i] = q[0]; a.set([k, k, k, 255], i * 4); r.set([255, q[2] * 255, 255, 255], i * 4); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const g = (X, Y) => hs[((Y + S) % S) * S + (X + S) % S], dx = (g(x - 1, y) - g(x + 1, y)) * d.n * 1.6, dy = (g(x, y + 1) - g(x, y - 1)) * d.n * 1.6, l = Math.hypot(dx, dy, 1); n.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], (y * S + x) * 4); }
  const mk = (px, srgb) => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(px, S, S), 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / d.size); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return texCache[name] = { map: mk(a, true), normalMap: mk(n), roughnessMap: mk(r) };
}

/* ---------- materials ---------- */
const matCache = {};
/* mat('brick', '#a65a45', {roughness, metalness, normalScale, ...any MeshStandardMaterial setting}). 'flat' has no texture. */
export function mat(name, color = '#ffffff', o = {}) {
  const key = name + color + JSON.stringify(o); if (matCache[key]) return matCache[key]; let m; const { bump, ...rest } = o;
  if (name === 'glass') m = new THREE.MeshStandardMaterial({ color, roughness: .08, metalness: .85, envMapIntensity: 1.3, ...rest });
  else if (name === 'glow') m = new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: 2, ...rest });
  else if (name === 'paint') m = new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .8, clearcoatRoughness: .15, ...rest });
  else if (name === 'flat') m = new THREE.MeshStandardMaterial({ color, roughness: .8, ...rest });
  else { if (!SURF[name]) throw new Error('no material called ' + name); const t = surface(name); m = new THREE.MeshStandardMaterial({ color, map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalness: name === 'metal' || name === 'corrugated' ? .7 : 0, ...rest }); if (bump) m.normalScale.setScalar(bump); }
  if (name === 'flat' && rest.vertexColors) m.color.set('#fff'); return matCache[key] = m;
}
function sway(m, amount, tips) {
  m.onBeforeCompile = s => { s.uniforms.uT = shared.time; s.uniforms.uWind = shared.wind; s.vertexShader = 'uniform float uT,uWind;\n' + s.vertexShader.replace('#include <project_vertex>', `
  { vec4 wq = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    wq = instanceMatrix * wq;
  #endif
    wq = modelMatrix * wq; float w = uT * 1.6 + wq.x * .3 + wq.z * .4, k = ${amount.toFixed(3)} * uWind${tips ? ' * uv.y' : ''}; transformed.x += (sin(w) + .4 * sin(w * 2.7 + wq.y)) * k; transformed.z += cos(w * .8) * k * .6; transformed.y += sin(w * 3.1 + wq.x) * k * .3; }
  #include <project_vertex>`); if (m.userData.leaf) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => 'sway' + amount + tips + !!m.userData.leaf; return m;
}
/* cloth(material, amount): makes a flag, awning or banner move in the wind; uv.y = 1 moves most, uv.y = 0 stays put */
export const cloth = (m, amount = .15) => sway(m.clone(), amount, true);

/* ---------- foliage: real leaf cards on round volumes ---------- */
const leafTex = {};
function leafCard(kind) {
  if (leafTex[kind]) return leafTex[kind]; const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(kind.length * 7 + 1); c.width = c.height = 256; g.clearRect(0, 0, 256, 256);
  const n = kind === 'needle' ? 190 : kind === 'fine' ? 150 : 62; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 98, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, L = kind === 'needle' ? 24 : kind === 'fine' ? 13 : 24, W = kind === 'needle' ? 1.7 : kind === 'fine' ? 5 : 10, l = 130 + r() * 125; g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 2.2); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -W * 1.7, L, 0); g.quadraticCurveTo(0, W * 1.7, -L, 0); g.fill(); if (kind === 'broad') { g.strokeStyle = `rgba(0,0,0,.16)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); } g.restore(); }
  const d = g.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) d.data[i] = d.data[i + 1] = d.data[i + 2] = 170; g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return leafTex[kind] = t;
}
/* leafMat(kind 'broad' | 'fine' | 'needle', color) goes with foliage() */
export function leafMat(kind = 'broad', color = '#5f8f3e', o = {}) {
  const key = 'leaf' + kind + color + JSON.stringify(o); if (matCache[key]) return matCache[key]; const { wind = .07, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ color, map: leafCard(kind), alphaTest: .42, side: THREE.DoubleSide, roughness: .75, vertexColors: true, ...rest }); m.userData.leaf = true; return matCache[key] = sway(m, wind, false);
}
/* foliage([[x,y,z,r, squash=1], ...], {density: cards per m2 (5), card: size (1), rand}) -> geometry. Darker inside and underneath. */
export function foliage(blobs, o = {}) {
  const r = o.rand || rng(9), P = [], N = [], U = [], C = [], I = [], den = o.density || 5, cs = o.card || 1; let cx = 0, cy = 0, cz = 0; blobs.forEach(b => { cx += b[0] / blobs.length; cy += b[1] / blobs.length; cz += b[2] / blobs.length; });
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3(), lo = Math.min(...blobs.map(b => b[1] - b[3])), hi = Math.max(...blobs.map(b => b[1] + b[3]));
  for (const [bx, by, bz, br, sq = 1] of blobs) { const n = Math.ceil(12.6 * br * br * den * .5); for (let i = 0; i < n; i++) {
    D.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (D.lengthSq() > 1 || D.lengthSq() < .02) { i--; continue; } D.normalize(); const dep = .62 + .38 * Math.sqrt(r()), px = bx + D.x * br * dep, py = by + D.y * br * dep * sq, pz = bz + D.z * br * dep, s = cs * (.7 + r() * .6) * .5;
    Q.set(r() - .5, r() - .5, r() - .5).normalize(); X.crossVectors(D, Q).normalize(); Y.crossVectors(D, X).applyAxisAngle(X, (r() - .5) * 1.5); const nx = px - cx, ny = (py - cy) * 1.2 + br * .5, nz = pz - cz, l = Math.hypot(nx, ny, nz) || 1, k = P.length / 3, sh = (.5 + .5 * (dep - .62) / .38) * (.62 + .38 * (py - lo) / (hi - lo || 1)) * (.86 + r() * .28), tint = (r() - .5) * .1;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.push(px + X.x * a * s + Y.x * b * s, py + X.y * a * s + Y.y * b * s, pz + X.z * a * s + Y.z * b * s); N.push(nx / l, ny / l, nz / l); U.push(a * .5 + .5, b * .5 + .5); C.push(sh * (1 + tint), sh, sh * (1 - tint)); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

/* ---------- geometry, with UVs in metres so textures keep one scale ---------- */
function metres(g) { // projects UVs from the position, by the way each face points
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) { let a = 0, b = 0, c = 0; for (let j = 0; j < 3; j++) { a += Math.abs(n.getX(i + j)); b += Math.abs(n.getY(i + j)); c += Math.abs(n.getZ(i + j)); } for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j); u[j * 2] = b > a && b > c ? x : a > c ? z : x; u[j * 2 + 1] = b > a && b > c ? z : y; } }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
const up = (g, h) => g.translate(0, h / 2, 0);
export const geo = {
  metres,
  /* sits on y = 0. r rounds the edges, which catches the light: use it on anything close to the camera */
  box: (w, h, d, r = 0) => metres(up(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), h)),
  cyl: (r0, r1, h, seg = 16, open = false) => { const g = up(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), h), u = g.attributes.uv, L = 6.283 * Math.max(r0, r1); for (let i = 0; i < u.count; i++) if (i < (seg + 1) * 2) u.setXY(i, u.getX(i) * L, u.getY(i) * h); return g.toNonIndexed(); },
  cone: (r, h, seg = 16) => geo.cyl(r, 0, h, seg),
  /* centred ball. bump makes it lumpy (rocks, clouds, bushes) */
  ball: (r, detail = 3, bump = 0, seed = 1) => { const g = new THREE.IcosahedronGeometry(r, detail); if (bump) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + bump * (Math.sin(x * 3.1 + seed) * Math.sin(y * 3.7 + seed * 2) * Math.sin(z * 3.3 + seed * 3) + .45 * Math.sin(x * 8 + seed) * Math.sin(y * 7 + seed) * Math.sin(z * 9)); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); } return metres(g); },
  dome: (r, seg = 24, part = .5) => metres(new THREE.SphereGeometry(r, seg, Math.ceil(seg / 2), 0, 6.2832, 0, Math.PI * part)),
  /* spins [[radius, y], ...] */
  lathe: (pts, seg = 24) => metres(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg)),
  /* outline [[x, y], ...] pushed through z, centred on z = 0. holes: more outlines (arches, windows). Pass a THREE.Shape for curves */
  extrude: (pts, depth, o = {}) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); (o.holes || []).forEach(h => s.holes.push(h instanceof THREE.Path ? h : new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))))); const b = o.bevel || 0; return metres(new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: !!b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: o.seg || 12 }).translate(0, 0, -depth / 2 + b)); },
  /* pointed or round arch outline for extrude holes: middle x, bottom y, width, height, point 0 (round) to 1 (sharp) */
  arch: (x, y, w, h, point = 0) => { const p = new THREE.Path(), a = w / 2, s = y + h - a * (1 + point * .35); p.moveTo(x - a, y); p.lineTo(x - a, s); p.bezierCurveTo(x - a, s + a * .6, x - a * (.55 - point * .3), y + h - point * a * .18, x, y + h); p.bezierCurveTo(x + a * (.55 - point * .3), y + h - point * a * .18, x + a, s + a * .6, x + a, s); p.lineTo(x + a, y); p.closePath(); return p; },
  tube: (pts, r, seg = 6, steps) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), steps || pts.length * 5, r, seg).toNonIndexed(),
  gable: (w, h, d) => metres(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2)), // ridge along x
  plane: (w, h) => { const g = new THREE.PlaneGeometry(w, h); return g; }, // faces +z, UV 0..1: for signs and pictures
  floor: (w, d) => metres(new THREE.PlaneGeometry(w, d, Math.ceil(w / 8), Math.ceil(d / 8)).rotateX(-Math.PI / 2)),
  /* hills and ground: height(x, z). tint(x, z, y) -> colour string needs a material with vertexColors: true */
  terrain: (x0, z0, x1, z1, nx, nz, height, tint) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position, u = g.attributes.uv, C = [], c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); u.setXY(i, x, z); if (tint) { c.set(tint(x, z, y)); C.push(c.r, c.g, c.b); } } if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
};

const mtx = (t = {}) => new THREE.Matrix4().compose(new THREE.Vector3(t.x || 0, t.y || 0, t.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')), new THREE.Vector3((t.s || 1) * (t.sx || 1), (t.s || 1) * (t.sy || 1), (t.s || 1) * (t.sz || 1)));
function mergeByMat(items, bucket) {
  const by = new Map(); for (const [g, m, t] of items) { const M = t && t.isMatrix4 ? t : mtx(t), k = m.uuid + (bucket ? ':' + bucket(M, g) : ''); let q = g.clone().applyMatrix4(M); if (q.index) q = q.toNonIndexed(); if (M.determinant() < 0) { const p = q.attributes; for (const n in p) { const a = p[n], s = a.itemSize, A = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const v = A[(i + 1) * s + j]; A[(i + 1) * s + j] = A[(i + 2) * s + j]; A[(i + 2) * s + j] = v; } } } for (const n of Object.keys(q.attributes)) if (!(n === 'position' || n === 'normal' || n === 'uv' || (n === 'color' && m.vertexColors))) q.deleteAttribute(n); if (m.vertexColors && !q.attributes.color) q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); if (!by.has(k)) by.set(k, { m, l: [] }); by.get(k).l.push(q); }
  return [...by.values()].map(({ m, l }) => { const g = mergeGeometries(l); if (!g) throw new Error('could not merge geometry'); const o = new THREE.Mesh(g, m); o.castShadow = !m.transparent; o.receiveShadow = true; return o; });
}

/* One kit per level. add() bakes still scenery into a few big meshes; group() makes one thing that moves. */
export function createKit(seed) {
  const items = [], root = new THREE.Group(), cloneCache = {};
  const kit = {
    THREE, geo, mat, leafMat, foliage, cloth, time: shared.time, rand: rng(seed), root,
    range: (a, b) => a + (b - a) * kit.rand(), pick: a => a[Math.floor(kit.rand() * a.length)],
    /* still scenery. t: {x, y, z, rx, ry, rz, s, sx, sy, sz} or a Matrix4 */
    add: (g, m, t) => { items.push([g, m, t]); return kit; },
    /* a part made of several pieces: put(fn, t) runs fn(add) with everything placed relative to t */
    put: (fn, t) => { const M = t && t.isMatrix4 ? t : mtx(t); fn((g, m, u) => items.push([g, m, new THREE.Matrix4().multiplyMatrices(M, u && u.isMatrix4 ? u : mtx(u))])); return kit; },
    matrix: mtx,
    /* something that moves: pieces [[geometry, material, t], ...] merged into one Group */
    group: pieces => { const g = new THREE.Group(); mergeByMat(pieces).forEach(m => g.add(m)); return g; },
    /* many copies of one geometry, for grass, people, railings, lamps... Split along x so off-screen ones are skipped */
    scatter: (g, m, ts, o = {}) => { const by = {}; ts.forEach(t => { const M = t.isMatrix4 ? t : mtx(t), k = Math.floor(M.elements[12] / 40); (by[k] = by[k] || []).push([M, t.color]); }); Object.values(by).forEach(l => { const q = new THREE.InstancedMesh(g, m, l.length); const c = new THREE.Color(); l.forEach(([M, col], i) => { q.setMatrixAt(i, M); if (col) q.setColorAt(i, c.set(col)); }); q.castShadow = o.shadow !== false; q.receiveShadow = true; q.computeBoundingSphere(); root.add(q); }); return kit; },
    /* a texture you draw: draw(ctx, w, h). Returns a material. o: {roughness, emissive: true (lit sign), alpha: true, repeat: [x, y]} */
    paint: (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } const m = new THREE.MeshStandardMaterial({ map: t, roughness: o.roughness === undefined ? .7 : o.roughness, metalness: o.metalness || 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide }); if (o.alpha) { m.alphaTest = .5; } if (o.emissive) { m.emissive.set('#fff'); m.emissiveMap = t; m.emissiveIntensity = o.emissive === true ? .8 : o.emissive; } return m; },
    /* words on a board: use with geo.plane(w, h) */
    sign: (text, o = {}) => kit.paint(o.w || 512, o.h || 160, (g, w, h) => { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h); if (o.border) { g.strokeStyle = o.border; g.lineWidth = o.lw || 10; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); } const L = String(text).split('\n'); let z = o.size || h * .6 / L.length; const f = () => g.font = `${o.weight || 600} ${z}px ${o.font || 'Outfit, sans-serif'}`; f(); const mw = Math.max(...L.map(l => g.measureText(l).width)); if (mw > w * .88) { z *= w * .88 / mw; f(); } g.fillStyle = o.fg || '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * z * 1.14 + z * .04)); }, o),
    /* water({color, waves: 1, clear: 0-1}) -> material for a flat plane, animated by itself. Use geo.floor */
    water: (o = {}) => { const k = o.waves === undefined ? 1 : o.waves, m = new THREE.MeshStandardMaterial({ color: o.color || '#2b5a66', roughness: o.roughness || .12, metalness: .1, envMapIntensity: 1.25 }); m.onBeforeCompile = s => { s.uniforms.uT = shared.time; s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', 'vWp=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>'); s.fragmentShader = `varying vec3 vWp; uniform float uT; float wh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);} float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);} float wf(vec2 p){ float t=uT*.55; return wn(p*.45+t*.5)*1.3+wn(p*1.1-t*.8)*.6+wn(p*2.7+vec2(t,-t)*1.1)*.24+wn(p*6.1-t*1.6)*.08; }\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 p=vWp.xz; float d=length(vWp-cameraPosition), e=.05+d*.004, h=wf(p); vec2 g=vec2(wf(p+vec2(e,0.))-h,wf(p+vec2(0.,e))-h)/e; g*=${(.16 * k).toFixed(3)}/(1.+d*.012); normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz); }`).replace('#include <color_fragment>', `#include <color_fragment>\n { float c=wf(vWp.xz); diffuseColor.rgb*=.75+.28*c; diffuseColor.rgb+=smoothstep(1.62,1.95,c)*${(.35 * k).toFixed(3)}; }`); }; m.customProgramCacheKey = () => 'water' + k; return m; },
    /* scatter puffs, see main.js: fx.puff(x, y, z, size, colour, alpha) is passed to update() */
    clone: (name, make) => (cloneCache[name] = cloneCache[name] || make()).clone(),
    /* onUpload: once the graphics card has its own copy, drop ours, so phones needn't keep two */
    finish: () => { mergeByMat(items, (M, g) => { if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere.center.clone().applyMatrix4(M); return g.boundingSphere.radius > 60 ? 'big' : Math.floor(c.x / 40) + (c.z < -50 ? 'far' : ''); }).forEach(m => { m.matrixAutoUpdate = false; m.geometry.computeBoundingSphere(); for (const n in m.geometry.attributes) m.geometry.attributes[n].onUpload(function () { this.array = null; }); root.add(m); }); items.length = 0; let tris = 0; root.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); }); root.userData.tris = Math.round(tris); return root; }
  };
  return kit;
}
