// Boo in 3D: a draped sheet with folds, hollow underneath, with a face and arms that move, so Boo can look, blink, flap and react.
import * as THREE from 'three';
const INK = '#17142b', TAU = Math.PI * 2, FOLDS = 6, smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/* the sheet: v runs from the crown (0) to the hem (1), a goes round. a = PI/2 faces forward (+z) */
const tooth = u => { u -= Math.floor(u); return 1 - Math.abs(u * 2 - 1); };   // 0 to 1 to 0, straight sides
function sheet(v, a) {
  const dome = .42, k = smooth(.36, 1, v); let r, y;
  if (v < dome) { const q = v / dome * Math.PI / 2; r = .7 * Math.pow(Math.sin(q), .84); y = .3 + .62 * Math.cos(q); } else { const q = (v - dome) / (1 - dome); r = .7 + .015 * Math.sin(q * Math.PI) + .03 * q; y = .3 - .92 * q; }
  const fold = Math.cos(a * FOLDS + .5) + .35 * Math.cos(a * 3 + 1.7); r *= 1 + fold * .06 * Math.pow(k, 1.5);
  const u = a / TAU * 9, n = Math.floor(u) % 9, long = [.3, .16, .34, .2, .27, .14, .33, .18, .25][n]; y -= tooth(u) * long * smooth(.7, 1, v);   // points of different lengths
  return [Math.cos(a) * r, y, Math.sin(a) * r * .92];
}
function body() {
  const A = 144, B = 60, pos = [], idx = []; for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) pos.push(...sheet(j / B, i / A * TAU));
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < A; i++) N.setXYZ(i, 0, 1, 0); return g;
}
/* where the face sits: x across, y up, on the front of the sheet */
const front = (x, y) => { const d = y > .3 ? .7 * Math.sqrt(Math.max(.02, 1 - ((y - .3) / .62) ** 2)) : .7, s = Math.max(-.95, Math.min(.95, x / d)); return [Math.asin(s), Math.sqrt(1 - s * s) * d * .92]; };
const line = (pts, r = .026) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, -x * x * .8))), g = new THREE.TubeGeometry(c, 24, r, 8); return [g, ...[pts[0], pts[pts.length - 1]].map(([x, y]) => new THREE.SphereGeometry(r, 10, 8).translate(x, y, -x * x * .8))]; };
const oval = (w, h, d = .035) => [new THREE.SphereGeometry(1, 28, 20).scale(w, h, d)];
/* plain dark hollows, cut at a slant on top so Boo looks up to something */
const hollow = s => { const g = new THREE.SphereGeometry(1, 40, 32), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); let y = P.getY(i); const lid = .74 + .2 * x * s; if (y > lid) y = lid + (y - lid) * .3; P.setXYZ(i, x * .108, y * .175 + .005, P.getZ(i) * .02); } g.computeVertexNormals(); return [g]; };
const EYES = { open: hollow, happy: () => line([[-.1, -.05], [-.05, .035], [0, .06], [.05, .035], [.1, -.05]], .03), hurt: s => line([[-.08 * s, .085], [-.01 * s, .035], [.07 * s, 0], [-.01 * s, -.035], [-.08 * s, -.085]], .028), shut: () => line([[-.1, .025], [-.05, -.02], [0, -.035], [.05, -.02], [.1, .025]], .026) };
const grin = () => { const s = new THREE.Shape(); s.moveTo(-.17, .01); s.quadraticCurveTo(.03, -.005, .175, .055); s.bezierCurveTo(.175, -.13, -.06, -.2, -.17, .01); return [new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -.01)]; };
const MOUTHS = { smile: () => line([[-.13, -.02], [-.04, -.03], [.05, -.02], [.135, .03]], .026), grin, oh: () => oval(.07, .1, .03), wobble: () => line([[-.12, -.01], [-.06, .022], [0, -.015], [.06, .022], [.12, -.01]], .02), flat: () => line([[-.06, 0], [0, -.006], [.06, 0]], .02) };
function arm(s) { // a corner of the sheet held up: wide where it joins, rounded at the tip
  const g = new THREE.SphereGeometry(1, 28, 20), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), t = (x + 1) / 2, w = .2 - .1 * t; P.setXYZ(i, s * (t * .6 - .16), P.getY(i) * w + t * t * .1, P.getZ(i) * w * .92); } if (s < 0) g.index.array.reverse(); g.computeVertexNormals(); return g;
}
export function createBoo() {
  const U = { uT: { value: 0 }, uLag: { value: 0 }, uFlap: { value: 1 }, uHem: { value: 0 }, uHurt: { value: 0 } };
  const cloth = wave => { const m = new THREE.MeshPhysicalMaterial({ color: '#d9dce4', roughness: .85, envMapIntensity: .75, side: wave ? THREE.DoubleSide : THREE.FrontSide });
    /* the lower the cloth, the more it trails behind and ripples. It fades to a cool blue at the hem, glows faintly at the edges and is dark inside */
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = 'uniform float uT,uLag,uFlap,uHem; varying float vDown, vFold;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFold = ${wave ? 'cos(atan(position.z / .94, position.x) * 6. + .5) + .35 * cos(atan(position.z / .94, position.x) * 3. + 1.7)' : '1.'}; vDown = ${wave ? 'clamp((.3 - position.y) / 1.15, 0., 1.)' : '0.'}; ${wave ? `{ float k = vDown * vDown, a = atan(position.z, position.x); transformed.x -= uLag * k * 1.25; transformed.xz *= 1. + sin(a * 3. - uT * 4.2) * .07 * k * uFlap - uHem * .5 * k; transformed.y += (sin(a * 4. + uT * 5.4) * .055 * uFlap - uHem) * k; transformed.z += sin(uT * 3.1 - vDown * 3.) * .05 * k * uFlap; }` : ''}`);
      q.fragmentShader = 'uniform float uHurt; varying float vDown, vFold;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float s = dot(normalize(vNormal), normalize(vec3(.42, .72, .55))); diffuseColor.rgb *= mix(vec3(.34, .39, .55), vec3(1.), smoothstep(-.45, .8, s)); }   // its own soft shadow side, so it looks round in any light
      diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .51, .66), smoothstep(.5, -1.1, vFold) * smoothstep(.12, .7, vDown)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .37, .56), vDown * vDown * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .36, .34), uHurt * .6); ${wave ? 'if (!gl_FrontFacing) diffuseColor.rgb = vec3(.075, .065, .17);' : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${wave ? 'if (gl_FrontFacing)' : ''} { float r = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(.42, .52, 1.) * r * r * r * .26; }`); }; m.customProgramCacheKey = () => 'boo' + wave; return m; };
  const skin = cloth(true), sleeve = cloth(false), feat = new THREE.MeshStandardMaterial({ color: INK, roughness: 1, envMapIntensity: .15 });
  const o = new THREE.Group(), rig = new THREE.Group(); o.add(rig); const sheetMesh = new THREE.Mesh(body(), skin); sheetMesh.castShadow = true; rig.add(sheetMesh);
  const group = parts => { const g = new THREE.Group(); parts.forEach(p => g.add(new THREE.Mesh(p, feat))); return g; }, place = (g, x, y, out = .012) => { const [a, z] = front(x, y); g.position.set(x, y, z + out); g.rotation.y = a; g.rotation.x = -Math.max(0, y - .28) * 1.1; };
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(), set = {}; for (const k in EYES) { set[k] = group(EYES[k](s)); g.add(set[k]); } rig.add(g); g.userData = { set, x: s * .2, y: .33 }; return g; });
  const mouth = new THREE.Group(), mset = {}; for (const k in MOUTHS) { mset[k] = group(MOUTHS[k]()); mouth.add(mset[k]); } rig.add(mouth);
  const arms = [-1, 1].map(s => { const g = new THREE.Group(), a = new THREE.Mesh(arm(s), sleeve); a.castShadow = true; g.add(a); g.position.set(s * .6, -.04, .14); rig.add(g); return g; });
  let sq = 0, sv = 0, lag = 0, lx = 0, ly = 0, blinkAt = 4, hurt = 0, spin = 0, scared = 0, up = 0, lastTap = 0;
  const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  /* a: {t, dt, mood, vy, look: [x, y] -1..1, fear 0-1, tired, hurt, taps, still, wave, won} */
  o.animate = a => {
    const { t, dt, mood, still } = a; U.uT.value = still ? 0 : t; U.uFlap.value = still ? .5 : 1 + Math.min(1, Math.abs(a.vy) * .1);
    if (a.taps !== lastTap) { lastTap = a.taps; sv -= 3.4; up = 1; } if (mood === 'done' && o.was !== 'done' && !still) { if (a.won) spin = 1; sv += 3; } hurt = near(hurt, a.hurt ? 1 : 0, a.hurt ? 30 : 5, dt); U.uHurt.value = still ? +(mood === 'oops') : hurt; if (mood === 'oops' && o.was !== 'oops') sv -= 7; o.was = mood;
    sv += (-150 * sq - 13 * sv) * Math.min(dt, .033); sq = THREE.MathUtils.clamp(sq + sv * Math.min(dt, .033), -.34, .3); if (still) sq = 0;
    const st = 1 + sq + (still ? 0 : Math.min(.13, Math.abs(a.vy) * .012)) + (still ? 0 : Math.sin(t * 2.6) * .015); rig.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    lag = near(lag, still ? .2 : a.wave ? .1 + Math.sin(t * 1.7) * .12 : .4 + Math.max(0, a.vy) * .02, 6, dt); U.uLag.value = lag; U.uHem.value = still ? 0 : a.vy * .02;
    spin = Math.max(0, spin - dt * 1.9); const e = spin * spin * (3 - 2 * spin); rig.rotation.y = still ? 0 : e * TAU; scared = near(scared, a.fear, 9, dt); up = Math.max(0, up - dt * 4.5);
    rig.rotation.z = still ? 0 : THREE.MathUtils.clamp(a.vy * .022, -.24, .2) + (mood === 'oops' ? Math.sin(t * 34) * .13 : 0) + (a.wave ? Math.sin(t * 1.7) * .05 : -.09); rig.position.x = !still && a.tired ? Math.sin(t * 40) * .012 : 0; if (mood === 'sleep') rig.rotation.z = .16;
    /* face */
    lx = near(lx, still ? .5 : a.look[0], 10, dt); ly = near(ly, still ? 0 : a.look[1], 10, dt); if (t > blinkAt) blinkAt = t + 5 + Math.random() * 4; else if (blinkAt - t > 10) blinkAt = t + 5; const blink = still ? 1 : Math.min(1, Math.abs(blinkAt - t - .07) / .07), eye = mood === 'done' && a.won ? 'happy' : mood === 'oops' ? 'hurt' : mood === 'sleep' ? 'shut' : 'open', big = 1 + scared * .24;
    eyes.forEach(g => { const u = g.userData; for (const k in u.set) u.set[k].visible = k === eye; place(g, u.x + lx * .065, u.y + ly * .065); g.scale.set(eye === 'open' ? big : 1, eye === 'open' ? big * Math.max(.1, blink) * (a.tired ? .6 : 1) : 1, 1); });
    const mo = mood === 'done' ? 'grin' : mood === 'oops' ? 'wobble' : mood === 'sleep' ? 'flat' : scared > .45 ? 'oh' : a.tired ? 'wobble' : a.wave ? 'grin' : 'smile'; for (const k in mset) mset[k].visible = k === mo; place(mouth, lx * .055, .05 + ly * .06 - (mo === 'oh' ? .05 : .03)); mouth.scale.setScalar(mo === 'oh' ? .8 + scared * .4 : 1);
    /* arms */
    arms.forEach((g, i) => { const s = i ? 1 : -1; let r = .12 + (still ? 0 : Math.sin(t * 3 + i) * .1) + up * -.8; if (mood === 'done') r = .95 + (still ? 0 : Math.sin(t * 16) * .15); else if (mood === 'oops') r = .7 + Math.sin(t * 30 + i * 2) * .35; else if (mood === 'sleep') r = -.9; else if (a.wave && i) r = .75 + Math.sin(t * 9) * .35; else r += scared * .8; g.rotation.z = near(g.rotation.z, s * r, 16, still ? 1 : dt); g.rotation.y = -s * (.12 + scared * .5); });
  };
  return o;
}
