// Boo in 3D: a draped sheet with folds, hollow underneath, with a face and arms that move, so Boo can look, blink, flap and react.
import * as THREE from 'three';
const INK = '#17142b', TAU = Math.PI * 2, FOLDS = 6, smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/* the sheet: v runs from the crown (0) to the hem (1), a goes round. a = PI/2 faces forward (+z) */
const tooth = u => { u -= Math.floor(u); return 1 - Math.abs(u * 2 - 1); };   // 0 to 1 to 0, straight sides
function sheet(v, a) {
  const dome = .46, k = smooth(.42, 1, v); let r, y;
  if (v < dome) { const q = v / dome * Math.PI / 2; r = .7 * Math.sin(q); y = .22 + .72 * Math.cos(q); } else { const q = (v - dome) / (1 - dome); r = .7 - .02 * Math.sin(q * Math.PI) + .035 * q * q; y = .22 - .84 * q; }
  const fold = Math.cos(a * FOLDS + .5) + .35 * Math.cos(a * 3 + 1.7); r *= 1 + fold * .06 * Math.pow(k, 1.5);
  const u = a / TAU * 9, n = Math.floor(u) % 9, long = [.3, .16, .34, .2, .27, .14, .33, .18, .25][n]; y -= tooth(u) * long * smooth(.7, 1, v);   // points of different lengths
  return [Math.cos(a) * r, y, Math.sin(a) * r * .97];
}
function body() {
  const A = 192, B = 90, pos = [], idx = []; for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) pos.push(...sheet(j / B, i / A * TAU));
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < A; i++) N.setXYZ(i, 0, 1, 0); return g;
}
/* where the face sits: x across, y up, on the front of the sheet */
const front = (x, y) => { const d = y > .22 ? .7 * Math.sqrt(Math.max(.02, 1 - ((y - .22) / .72) ** 2)) : .695, s = Math.max(-.95, Math.min(.95, x / d)); return [Math.asin(s), Math.sqrt(1 - s * s) * d * .97]; };
const line = (pts, r = .026) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, -x * x * .8))), g = new THREE.TubeGeometry(c, 24, r, 8); return [g, ...[pts[0], pts[pts.length - 1]].map(([x, y]) => new THREE.SphereGeometry(r, 10, 8).translate(x, y, -x * x * .8))]; };
const oval = (w, h, d = .035) => [new THREE.SphereGeometry(1, 28, 20).scale(w, h, d)];
/* plain dark hollows, cut at a slant on top so Boo looks up to something */
const hollow = s => { const g = new THREE.SphereGeometry(1, 40, 32), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); let y = P.getY(i); const lid = .74 + .2 * x * s; if (y > lid) y = lid + (y - lid) * .3; P.setXYZ(i, x * .108, y * .175 + .005, P.getZ(i) * .02); } g.computeVertexNormals(); return [g]; };
const EYES = { open: hollow, happy: () => line([[-.1, -.05], [-.05, .035], [0, .06], [.05, .035], [.1, -.05]], .03), hurt: s => line([[-.08 * s, .085], [-.01 * s, .035], [.07 * s, 0], [-.01 * s, -.035], [-.08 * s, -.085]], .028), shut: () => line([[-.1, .025], [-.05, -.02], [0, -.035], [.05, -.02], [.1, .025]], .026) };
const grin = () => { const s = new THREE.Shape(); s.moveTo(-.17, .01); s.quadraticCurveTo(.03, -.005, .175, .055); s.bezierCurveTo(.175, -.13, -.06, -.2, -.17, .01); return [new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -.01)]; };
const MOUTHS = { smile: () => line([[-.13, -.02], [-.04, -.03], [.05, -.02], [.135, .03]], .026), grin, oh: () => oval(.07, .1, .03), wobble: () => line([[-.12, -.01], [-.06, .022], [0, -.015], [.06, .022], [.12, -.01]], .02), flat: () => line([[-.06, 0], [0, -.006], [.06, 0]], .02) };
export function createBoo() {
  const U = { uT: { value: 0 }, uLag: { value: 0 }, uFlap: { value: 1 }, uHem: { value: 0 }, uHurt: { value: 0 }, uArm: { value: new THREE.Vector2(.1, .1) } };
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d9dce4', roughness: .85, envMapIntensity: .75, side: THREE.DoubleSide });
  /* The arms are the sheet itself, pushed out from inside, so there is no seam. The lower the cloth, the more it trails behind and ripples.
     Colour: its own soft shadow side so it looks round in any light, darker folds, a cool blue hem, a faint glow at the edges and dark inside. */
  skin.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = `uniform float uT,uLag,uFlap,uHem; uniform vec2 uArm; varying float vDown, vFold;
    vec3 push(vec3 p, float s, float r) { vec2 d = p.yz - vec2(-.1, .1); float g = exp(-dot(d, d) / .034) * smoothstep(.25, .55, s * p.x); return smoothstep(.03, 1.2, g) * .5 * vec3(s * cos(r), sin(r), .1); }
    vec3 drape(vec3 p) { float k = clamp((.3 - p.y) / 1.15, 0., 1.), a = atan(p.z, p.x); k *= k; vec3 q = p + push(p, -1., uArm.x) + push(p, 1., uArm.y); q.x -= uLag * k * 1.25; q.xz *= 1. + sin(a * 3. - uT * 3.6) * .06 * k * uFlap - uHem * .5 * k; q.y += (sin(a * 4. + uT * 4.4) * .045 * uFlap - uHem) * k; q.z += sin(uT * 2.7 - sqrt(k) * 3.) * .05 * k * uFlap; return q; }
` + q.vertexShader.replace('#include <beginnormal_vertex>', `vec3 n0 = normalize(normal), t1 = normalize(cross(abs(n0.y) > .95 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), n0)), t2 = cross(n0, t1), p0 = drape(position);
    vec3 objectNormal = normalize(cross(drape(position + t1 * .008) - p0, drape(position + t2 * .008) - p0));`).replace('#include <begin_vertex>', `vec3 transformed = p0; { float a = atan(position.z / .97, position.x); vFold = cos(a * 6. + .5) + .35 * cos(a * 3. + 1.7); vDown = clamp((.3 - position.y) / 1.15, 0., 1.); }`);
    q.fragmentShader = 'uniform float uHurt; varying float vDown, vFold;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float s = dot(normalize(vNormal), normalize(vec3(.42, .72, .55))); diffuseColor.rgb *= mix(vec3(.34, .39, .55), vec3(1.), smoothstep(-.45, .8, s)); }
      diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .51, .66), smoothstep(.5, -1.1, vFold) * smoothstep(.2, .8, vDown)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .37, .56), vDown * vDown * .5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .36, .34), uHurt * .6); if (!gl_FrontFacing) diffuseColor.rgb = vec3(.075, .065, .17);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (gl_FrontFacing) { float r = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(.42, .52, 1.) * r * r * r * .26; }`); };
  const feat = new THREE.MeshStandardMaterial({ color: INK, roughness: 1, envMapIntensity: .15 });
  const o = new THREE.Group(), rig = new THREE.Group(); o.add(rig); const sheetMesh = new THREE.Mesh(body(), skin); sheetMesh.castShadow = true; rig.add(sheetMesh);
  const group = parts => { const g = new THREE.Group(); parts.forEach(p => g.add(new THREE.Mesh(p, feat))); return g; }, place = (g, x, y, out = .012) => { const [a, z] = front(x, y); g.position.set(x, y, z + out); g.rotation.y = a; g.rotation.x = -Math.asin(Math.min(.8, Math.max(0, (y - .22) / .72))) * .9; };
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(), set = {}; for (const k in EYES) { set[k] = group(EYES[k](s)); g.add(set[k]); } rig.add(g); g.userData = { set, x: s * .2, y: .33 }; return g; });
  const mouth = new THREE.Group(), mset = {}; for (const k in MOUTHS) { mset[k] = group(MOUTHS[k]()); mouth.add(mset[k]); } rig.add(mouth);
  let sq = 0, sv = 0, lag = 0, blinkAt = 4, hurt = 0, spin = 0, scared = 0, up = 0, lastTap = 0, vy = 0, tilt = 0, hitT = 9, gasp = false; const gaze = [[0, 0], [0, 0]], swing = [[0, 0], [0, 0]];
  const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  /* a weight on a spring: p is [place, speed]. It speeds up and slows down like a body does */
  const pull = (p, to, stiff, damp, dt) => { for (let h = Math.min(dt, .05); h > 1e-6; h -= 1 / 120) { const d = Math.min(h, 1 / 120); p[1] += ((to - p[0]) * stiff - p[1] * damp) * d; p[0] += p[1] * d; } return p[0]; };
  /* a new expression closes the old one and opens the next, over a few frames */
  const swap = (f, to, dt) => { if (f.now === undefined || !dt) { f.now = to; f.k = 1; } else if (f.now !== to) { f.k -= dt / .055; if (f.k <= 0) { f.k = 0; f.now = to; } } else f.k = Math.min(1, f.k + dt / .1); const k = Math.max(.12, f.k * (2 - f.k)); return k; }, eyeF = {}, mouthF = {};
  /* a: {t, dt, mood, vy, look: [x, y] -1..1, fear 0-1, tired, hurt, taps, still, wave, won} */
  o.animate = a => {
    const { t, dt, mood, still } = a, sdt = still ? 0 : dt; vy = near(vy, a.vy, 9, dt); U.uT.value = still ? 0 : t; U.uFlap.value = still ? .5 : 1 + Math.min(.6, Math.abs(vy) * .06);
    if (a.taps !== lastTap) { if (a.taps > lastTap) { sv -= 1.5; up = Math.min(1.2, up + .8); } lastTap = a.taps; } if (mood === 'done' && o.was !== 'done' && !still) { if (a.won) spin = 1; sv += 1.6; } if (mood === 'oops' && o.was !== 'oops') { sv -= 3.4; hitT = 0; } o.was = mood; hitT += dt;
    hurt = near(hurt, a.hurt ? 1 : 0, a.hurt ? 14 : 4, dt); U.uHurt.value = still ? +(mood === 'oops') : hurt; scared = near(scared, a.fear, 5, dt); up = Math.max(0, up - dt * 3.2);
    for (let h = Math.min(dt, .05); h > 1e-6; h -= 1 / 120) { const d = Math.min(h, 1 / 120); sv += (-95 * sq - 11 * sv) * d; sq += sv * d; } sq = THREE.MathUtils.clamp(sq, -.2, .2); if (still) sq = 0;
    const st = 1 + sq + (still ? 0 : Math.min(.08, Math.abs(vy) * .009) + Math.sin(t * 2.2) * .015); rig.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    lag = near(lag, still ? .2 : a.wave ? .1 + Math.sin(t * 1.7) * .1 : .4 + Math.max(0, vy) * .02, 5, dt); U.uLag.value = lag; U.uHem.value = still ? 0 : vy * .02;
    /* the whole head turns with the eyes, so the face doesn't slide about on it */
    const lx = pull(gaze[0], still ? .5 : a.look[0], 45, 13, dt || .2), ly = pull(gaze[1], still ? 0 : a.look[1], 45, 13, dt || .2); spin = Math.max(0, spin - dt * 1.3); const e = spin * spin * (3 - 2 * spin); rig.rotation.y = (still ? 0 : e * TAU) + (lx - .5) * .16; rig.rotation.x = -ly * .1;
    tilt = near(tilt, still ? 0 : mood === 'sleep' ? .14 : THREE.MathUtils.clamp(vy * .017, -.16, .13) + (a.wave ? Math.sin(t * 1.5) * .045 : -.08), 8, dt); rig.rotation.z = tilt + (still ? 0 : Math.sin(hitT * 17) * .14 * Math.exp(-hitT * 4.5)); rig.position.y = !still && a.tired ? -.03 + Math.sin(t * 5) * .015 : 0;
    /* face */
    if (t > blinkAt) blinkAt = t + 5 + Math.random() * 4; else if (blinkAt - t > 10) blinkAt = t + 5; const lid = Math.abs(blinkAt - t - .1) / .1, blink = still || lid > 1 ? 1 : lid * lid * (3 - 2 * lid), eye = mood === 'done' && a.won ? 'happy' : mood === 'oops' ? 'hurt' : mood === 'sleep' ? 'shut' : 'open', ek = swap(eyeF, eye, sdt), wide = eyeF.now === 'open', big = 1 + scared * .16;
    eyes.forEach(g => { const u = g.userData; for (const k in u.set) u.set[k].visible = k === eyeF.now; place(g, u.x + (lx - .3) * .045, u.y + ly * .04); g.scale.set(wide ? big : 1, (wide ? big * Math.max(.1, blink) * (a.tired ? .68 : 1) : 1) * ek, 1); });
    gasp = scared > (gasp ? .3 : .62); const mo = mood === 'done' ? 'grin' : mood === 'oops' ? 'wobble' : mood === 'sleep' ? 'flat' : gasp ? 'oh' : a.tired ? 'wobble' : a.wave ? 'grin' : 'smile', mk = swap(mouthF, mo, sdt); for (const k in mset) mset[k].visible = k === mouthF.now; place(mouth, (lx - .3) * .04, .04 + ly * .035); mouth.scale.set(.7 + .3 * mk, mk, 1);
    /* arms: they follow the body on springs, a touch apart, and never fold up against the head */
    [0, 1].forEach(i => { let r = .1 - vy * .035 - up * .3; if (!still) r += Math.sin(t * 2.4 + i * .9) * .07; if (mood === 'done') r = .5; else if (mood === 'oops') r = .42; else if (mood === 'sleep') r = -.55; else if (a.wave) r = i ? .42 + Math.sin(t * 6) * .2 : -.08 + Math.sin(t * 1.7) * .06; else r += scared * .28; r = THREE.MathUtils.clamp(r, -.6, .62); if (still) { swing[i][0] = r; swing[i][1] = 0; } else pull(swing[i], r, 110, i ? 14 : 13, dt); }); U.uArm.value.set(swing[0][0], swing[1][0]);
  };
  o.arms = swing; return o;
}
