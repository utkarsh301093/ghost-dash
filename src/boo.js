// Boo in 3D: the same 32x32 pixel drawing as on the QuickPad, with every pixel turned into a small block.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import BOO from './boo-art.js';
const cache = {}, V = .062;
function pixels(mood, f) { const m = {}; for (const [, d, c] of BOO.sprite(mood, f).matchAll(/d="([^"]+)" fill="([^"]+)"/g)) if (!c.startsWith('rgba')) for (const [, x, y] of d.matchAll(/M(\d+) (\d+)/g)) m[x + ',' + y] = c; return m; }
function build(mood, f) {
  const key = mood + f; if (cache[key]) return cache[key]; const px = pixels(mood, f), parts = [], col = new THREE.Color(), DARK = '#26223A';
  let y0 = 99; for (const k in px) y0 = Math.min(y0, +k.split(',')[1]);
  for (const k in px) {
    const [x, y] = k.split(',').map(Number), nx = (x - 15.5) / 12.5, ny = y < 15 ? (y - 15) / 12 : (y - 15) / 40, d = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 10, edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !px[(x + a) + ',' + (y + b)]), c = px[k];
    const loose = Math.abs(x - 15.5) > 12.6 || y < 4, D = loose || edge ? 2.2 : Math.max(2.6, Math.round(d)), face = c === DARK && !edge;
    const add = (z, dz, cc) => { const g = new THREE.BoxGeometry(V, V, dz * V); g.translate((x - 15.5) * V, (15 - y) * V, z * V); col.set(cc); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
    if (face || c === '#FF7A90') { add(0, D * 2 - 1, '#F1EEFA'); add(D - .1, 1, c); } else add(0, D * 2, c === '#B7B1CF' ? '#CFCAE2' : c);
  }
  return cache[key] = mergeGeometries(parts);
}
export function createBoo() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, sheen: .25, sheenColor: new THREE.Color('#cfd4ff'), emissive: '#8d86c8', emissiveIntensity: .02 }), o = new THREE.Mesh(build('idle', 0), m); o.castShadow = true;
  o.set = (mood, t, still) => { o.geometry = build(mood, still ? 0 : Math.floor(t * 6) % 6); }; o.warm = () => ['idle', 'oops', 'done', 'sleep'].forEach(q => { for (let i = 0; i < 6; i++) build(q, i); }); return o;
}
export const flat = mood => BOO.sprite(mood, 0).replace(/<path d="[^"]*" fill="rgba[^>]*>/, '');
