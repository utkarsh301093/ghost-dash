// Shared pieces for the 3D worlds: coloured shapes that all use the same few materials, people, and the walls Boo can smash.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOLT } from '../extras.js';
export const PI = Math.PI, CORAL = '#E5484D', TURN = -.6;

const cache = new WeakMap();
export function tools(kit) {
  if (cache.has(kit)) return cache.get(kit); const { THREE, geo, mat } = kit, X = { kit, geo, THREE }; cache.set(kit, X); const vc = { vertexColors: true }, col = new THREE.Color();
  X.F = mat('flat', '#ffffff', { ...vc, roughness: .75 }); X.G = mat('flat', '#ffffff', { ...vc, roughness: .28, metalness: .05, envMapIntensity: 1.1 }); X.P = mat('plaster', '#ffffff', vc); X.S = mat('stone', '#ffffff', vc); X.C = mat('concrete', '#ffffff', vc); X.M = mat('flat', '#ffffff', { ...vc, roughness: .3, metalness: .75 }); X.L = new THREE.MeshBasicMaterial({ vertexColors: true });
  /* one colour per piece. foot: how much darker it gets toward the ground */
  const T = X.T = (g, c, foot = 0) => { g = g.index ? g.toNonIndexed() : g.clone(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); col.set(c); const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3); g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y; for (let i = 0; i < n; i++) { const f = foot ? 1 - foot * (1 - (p.getY(i) - lo) / (hi - lo || 1)) : 1; a[i * 3] = col.r * f; a[i * 3 + 1] = col.g * f; a[i * 3 + 2] = col.b * f; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const memo = {}, m = (k, f) => memo[k] || (memo[k] = f()); X.memo = m;
  X.box = (w, h, d, c, r = 0) => m(['b', w, h, d, c, r].join(), () => T(geo.box(w, h, d, r), c)); X.cyl = (a, b, h, s, c) => m(['c', a, b, h, s, c].join(), () => T(geo.cyl(a, b, h, s), c)); X.ball = (r, d, c) => m(['o', r, d, c].join(), () => T(geo.ball(r, d), c));
  /* several coloured pieces as one geometry */
  X.merge = l => mergeGeometries(l.map(([g, t]) => { const q = g.clone().applyMatrix4(t && t.isMatrix4 ? t : kit.matrix(t)); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) q.deleteAttribute(n); return q; }));
  /* a wall with an arched way through it, open at the bottom */
  X.archWall = (w, h, aw, ah, d, c, point = 0) => m(['aw', w, h, aw, ah, d, c, point].join(), () => T(geo.extrude([[-w / 2, 0], ...geo.arch(0, 0, aw, ah, point).getPoints(7).slice(0, -1).map(p => [p.x, p.y]), [w / 2, 0], [w / 2, h], [-w / 2, h]], d), c));
  /* a flat arch shape, for dark openings */
  X.archFill = (w, h, c, point = 0) => m(['af', w, h, c, point].join(), () => T(new THREE.ShapeGeometry(new THREE.Shape(geo.arch(0, 0, w, h, point).getPoints(7))), c));
  X.sign = (text, o) => m('s' + text, () => kit.sign(text, { weight: 800, roughness: .85, emissive: .12, ...o }));
  X.onion = (r, h, c) => m(['on', r, h, c].join(), () => T(geo.lathe([[r * .94, 0], [r * 1.03, h * .16], [r, h * .34], [r * .84, h * .56], [r * .55, h * .76], [r * .22, h * .91], [.02, h]], 24), c));
  return X;
}
export const people = X => X.memo('people', () => { const { T, geo, cyl, ball } = X; return { body: X.merge([[T(geo.lathe([[.02, .62], [.25, .64], [.23, 1.05], [.27, 1.34], [.13, 1.5], [.02, 1.52]], 9), '#ffffff'), {}], [cyl(.065, .055, .62, 5, '#ffffff'), { x: .28, y: .82, rz: .08 }], [cyl(.065, .055, .62, 5, '#ffffff'), { x: -.28, y: .82, rz: -.08 }]]), rest: X.merge([[ball(.135, 2, '#9a6a4a'), { y: 1.67 }], [ball(.145, 2, '#1f1814'), { y: 1.71, z: -.03 }], [cyl(.085, .1, .7, 6, '#3a3f4c'), { x: .11 }], [cyl(.085, .1, .7, 6, '#3a3f4c'), { x: -.11 }]]) }; });
