// Boo in 3D. The body is the QuickPad pixel drawing turned into small blocks; the face, arms and hem move, so Boo can look, blink, flap and react.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import BOO from './boo-art.js';
const V = .062, INK = '#26223A', SOFT = { '#B7B1CF': '#DAD5EE', '#DEDAEE': '#ECE9F8' };
const paint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const block = (x, y, z, w, h, d, c) => paint(new THREE.BoxGeometry(w * V, h * V, d * V).translate(x * V, y * V, z * V), c);
function body() {
  const px = {}, parts = []; for (const [, d, c] of BOO.sprite('idle', 0).matchAll(/d="([^"]+)" fill="([^"]+)"/g)) if (!c.startsWith('rgba')) for (const [, x, y] of d.matchAll(/M(\d+) (\d+)/g)) px[x + ',' + y] = c;
  for (const [x0, y0, x1, y1] of [[10, 13, 13, 15], [18, 13, 21, 15], [13, 18, 19, 19]]) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (px[x + ',' + y]) px[x + ',' + y] = '#FAF8FF';   // the drawn face goes, the moving one replaces it
  for (let y = 16; y <= 19; y++) for (const x of [2, 3, 28, 29]) delete px[x + ',' + y]; for (let y = 17; y <= 19; y++) { px['4,' + y] = px['27,' + y] = INK; }  // so do the drawn arms
  for (const k in px) { const [x, y] = k.split(',').map(Number), nx = (x - 15.5) / 12.5, ny = y < 15 ? (y - 15) / 12 : (y - 15) / 40, d = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 10, edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !px[(x + a) + ',' + (y + b)]), c = px[k], g = block(x - 15.5, 15 - y, 0, 1, 1, edge ? 4.4 : Math.max(5.2, Math.round(d) * 2), SOFT[c] || c), N = g.attributes.normal, P = g.attributes.position;
    for (let i = 0; i < N.count; i++) { const f = Math.sign(P.getZ(i)) || 1, v = new THREE.Vector3(nx + N.getX(i) * .12, -ny + N.getY(i) * .12, f * (d / 10 + .15)).normalize(); N.setXYZ(i, v.x, v.y, v.z); } parts.push(g); }   // lit as one round shape, so the blocks don't turn into stripes
  return mergeGeometries(parts);
}
const dots = (list, c = INK) => list.map(([x, y, w = 1, h = 1, k = c]) => block(x, y, 0, w, h, 1.4, k)), one = l => mergeGeometries(l);
const EYES = {
  open: s => one([...dots([[0, 0, 2.6, 3.8]]), block(-.55, 1, .3, 1, 1, 1.4, '#FFFFFF')]),
  happy: s => one(dots([[-1.5, -.6], [-.5, .4], [.5, .4], [1.5, -.6]])),
  hurt: s => one(dots([[-1 * s, 1.1, 1.3], [.1 * s, 0, 1.3], [-1 * s, -1.1, 1.3]])),
  shut: s => one(dots([[0, -.6, 3.4, 1]]))
}, MOUTHS = {
  smile: () => one(dots([[-2, .5], [0, -.5, 3], [2, .5]])),
  grin: () => one([...dots([[0, .6, 5, 1.6], [0, -.8, 3, 1.4]]), block(0, -.9, .25, 1.8, .9, 1.4, '#FF7A90')]),
  oh: () => one([...dots([[0, 0, 2.8, 3.2]]), block(0, -.7, .25, 1.4, 1, 1.4, '#FF7A90')]),
  wobble: () => one(dots([[-2, -.4], [-1, .4], [0, -.4], [1, .4], [2, -.4]])),
  flat: () => one(dots([[0, 0, 3, 1]]))
};
export function createBoo() {
  const U = { uT: { value: 0 }, uLag: { value: 0 }, uFlap: { value: 1 }, uHem: { value: 0 }, uHurt: { value: 0 } };
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .6, emissive: '#b9b2ff', emissiveIntensity: .05 }), feat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 });
  /* the lower the block, the more it trails behind and ripples; the edges glow a little so Boo stands off any background */
  skin.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uT,uLag,uFlap,uHem;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float k = clamp((.35 - position.y) / 1.2, 0., 1.); k *= k; transformed.x -= uLag * k; transformed.y += (sin(position.x * 7. - uT * 7.) * .085 * uFlap - uHem) * k; transformed.z += sin(position.x * 5. + uT * 5.) * .07 * k * uFlap; }`); s.fragmentShader = 'uniform float uHurt;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .42, .4), uHurt * .6);
    { float r = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(.62, .6, 1.) * r * r * .35 + diffuseColor.rgb * .07; }`); };
  const o = new THREE.Group(), rig = new THREE.Group(); o.add(rig); const mesh = (g, m = feat) => { const q = new THREE.Mesh(g, m); q.castShadow = m === skin; rig.add(q); return q; };
  mesh(body(), skin); const Z = 10.4 * V;   // far enough out that the face never sinks into the body
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(), set = {}; for (const k in EYES) { set[k] = new THREE.Mesh(EYES[k](s), feat); g.add(set[k]); } rig.add(g); g.userData = { set, x: s * 4 * V + .2 * V, y: 1.1 * V }; return g; });
  const mouth = new THREE.Group(), mset = {}; for (const k in MOUTHS) { mset[k] = new THREE.Mesh(MOUTHS[k](), feat); mouth.add(mset[k]); } rig.add(mouth);
  const cheeks = [-1, 1].map(s => { const c = mesh(block(0, 0, 0, 2.6, 1.3, 1, '#FFB9CB')); c.position.set((s * 7.2 + .2) * V, -2 * V, Z - 1.6 * V); c.rotation.y = s * .5; return c; });
  const arms = [-1, 1].map(s => { const g = new THREE.Group(), a = new THREE.Mesh(one([block(s * 1.6, 0, 0, 4, 3.2, 3.6, '#F4F1FD'), block(s * 3.9, 0, 0, 1.4, 2.4, 2.6, '#F4F1FD'), block(s * 1.6, -1.9, 0, 3.6, .9, 3, INK), block(s * 4.7, 0, 0, .8, 2.6, 2.2, INK)]), feat); a.castShadow = true; g.add(a); g.position.set(s * 11.4 * V, -2.6 * V, .1); rig.add(g); return g; });
  let sq = 0, sv = 0, lag = 0, lx = 0, ly = 0, blinkAt = 4, hurt = 0, spin = 0, scared = 0, up = 0, lastTap = 0;
  const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  /* a: {t, dt, mood, vy, look: [x, y] -1..1, fear 0-1, tired, taps, still, wave} */
  o.animate = a => {
    const { t, dt, mood, still } = a; U.uT.value = still ? 0 : t; U.uFlap.value = still ? .5 : 1 + Math.min(1, Math.abs(a.vy) * .1);
    if (a.taps !== lastTap) { lastTap = a.taps; sv -= 3.4; up = 1; } if (mood === 'done' && o.was !== 'done' && !still) { if (a.won) spin = 1; sv += 3; } hurt = near(hurt, a.hurt ? 1 : 0, a.hurt ? 30 : 5, dt); U.uHurt.value = still ? +(mood === 'oops') : hurt; if (mood === 'oops' && o.was !== 'oops') sv -= 7; o.was = mood;
    sv += (-150 * sq - 13 * sv) * Math.min(dt, .033); sq = THREE.MathUtils.clamp(sq + sv * Math.min(dt, .033), -.34, .3); if (still) sq = 0;
    const st = 1 + sq + (still ? 0 : Math.min(.13, Math.abs(a.vy) * .012)) + (still ? 0 : Math.sin(t * 2.6) * .015); rig.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    lag = near(lag, still ? .1 : a.wave ? Math.sin(t * 1.7) * .14 : .3 + Math.max(0, a.vy) * .02, 6, dt); U.uLag.value = lag; U.uHem.value = still ? 0 : a.vy * .022;
    spin = Math.max(0, spin - dt * 1.9); const e = spin * spin * (3 - 2 * spin); rig.rotation.y = still ? 0 : e * 6.283; scared = near(scared, a.fear, 9, dt); up = Math.max(0, up - dt * 4.5);
    rig.rotation.z = still ? 0 : THREE.MathUtils.clamp(a.vy * .022, -.24, .2) + (mood === 'oops' ? Math.sin(t * 34) * .13 : 0) + (a.wave ? Math.sin(t * 1.7) * .06 : -.05); rig.position.x = !still && a.tired ? Math.sin(t * 40) * .012 : 0;
    if (mood === 'sleep') { rig.rotation.z = .16; }
    /* face */
    lx = near(lx, still ? .6 : a.look[0], 10, dt); ly = near(ly, still ? 0 : a.look[1], 10, dt); if (t > blinkAt) blinkAt = t + 5 + Math.random() * 4; else if (blinkAt - t > 10) blinkAt = t + 5; const blink = still ? 1 : Math.min(1, Math.abs(blinkAt - t - .07) / .07), eye = mood === 'done' && a.won ? 'happy' : mood === 'oops' ? 'hurt' : mood === 'sleep' ? 'shut' : 'open', big = 1 + scared * .3;
    eyes.forEach(g => { const u = g.userData; for (const k in u.set) u.set[k].visible = k === eye; g.position.set(u.x + lx * 1.5 * V, u.y + ly * 1.7 * V, Z ); g.scale.set(1.12 * (eye === 'open' ? big : 1), 1.12 * (eye === 'open' ? big * Math.max(.12, blink) * (a.tired ? .55 : 1) : 1), 1); });
    const mo = mood === 'done' ? 'grin' : mood === 'oops' ? 'wobble' : mood === 'sleep' ? 'flat' : scared > .45 ? 'oh' : a.tired ? 'wobble' : a.wave ? 'grin' : 'smile'; for (const k in mset) mset[k].visible = k === mo; mouth.position.set((.4 + lx) * V, (-3.6 + ly * .9) * V, Z + .1 * V); mouth.scale.setScalar(mo === 'oh' ? .8 + scared * .4 : 1.05);
    /* arms */
    arms.forEach((g, i) => { const s = i ? 1 : -1; let r = -.35 + (still ? 0 : Math.sin(t * 3 + i) * .12) + up * -.75; if (mood === 'done') r = .95 + (still ? 0 : Math.sin(t * 16) * .15); else if (mood === 'oops') r = .7 + Math.sin(t * 30 + i * 2) * .35; else if (mood === 'sleep') r = -.9; else if (a.wave && i) r = .75 + Math.sin(t * 9) * .4; else r += scared * 1.15; g.rotation.z = near(g.rotation.z, s * r, 16, still ? 1 : dt); g.rotation.y = -s * scared * .6; });
  };
  return o;
}
export const flat = mood => BOO.sprite(mood, 0).replace(/<path d="[^"]*" fill="rgba[^>]*>/, '');
