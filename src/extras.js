// Things any chapter can use: the espresso that makes Boo dash, the bits that fly when it smashes a wall, speed lines, and the balloons that carry it up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { geo } from './kit.js';
const GOLD = '#ffb52e', BITS = 72, LINES = 26;
const tint = (g, c, m) => { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const k = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/* the gold bolt. It means "dash": it's on the espresso and on every wall Boo can smash */
export const BOLT = [[.1, 1], [-.5, -.12], [-.08, -.12], [-.22, -1], [.5, .22], [.08, .22], [.32, 1]];
export function createExtras(scene, fx) {
  const at = (x, y, z, s = 1) => new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: '#ffffff', emissiveIntensity: .1 });
  const shotG = mergeGeometries([tint(geo.lathe([[0, 0], [.3, 0], [.34, .05], [.5, .62], [.46, .62], [.42, .5], [0, .5]], 24), '#E5484D'), tint(geo.cyl(.41, .41, .03, 20), '#3a1d10', at(0, .5, 0)), tint(new THREE.TorusGeometry(.17, .055, 8, 18), '#E5484D', at(.56, .34, 0)), tint(geo.cyl(.66, .6, .06, 24), '#fff6e4', at(0, -.06, 0)), tint(geo.extrude(BOLT, .16, { bevel: .03 }), GOLD, at(0, 1.42, 0, .66))]);
  const shots = [0, 1, 2].map(() => { const m = new THREE.Mesh(shotG, mat); m.castShadow = true; m.visible = false; scene.add(m); return m; });
  const bitM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .7 }), BITS); bitM.frustumCulled = false; bitM.castShadow = true; bitM.setColorAt(0, new THREE.Color('#fff')); bitM.count = 0; scene.add(bitM);
  const lineM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .035, .035), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .4, depthWrite: false }), LINES); lineM.frustumCulled = false; lineM.visible = false; scene.add(lineM);
  /* three balloons on strings */
  const bunch = new THREE.Group(), T = [[-.5, 1.75, -.15, '#E5484D'], [.38, 1.95, .1, '#f4b92e'], [-.08, 2.5, -.1, '#2a8f8a']], glossy = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .25, clearcoat: .7 }), pieces = [];
  T.forEach(([x, y, z, c]) => { pieces.push(tint(geo.lathe([[0, -.6], [.08, -.55], [.03, -.5], [.22, -.36], [.42, -.05], [.44, .16], [.33, .42], [.14, .54], [0, .56]], 20), c, at(x, y, z)), tint(geo.tube([[x, y - .55, z], [x * .5, y * .5 + .2, z * .5], [0, .55, 0]], .016, 4), '#5b5566')); }); bunch.add(new THREE.Mesh(mergeGeometries(pieces), glossy)); bunch.children[0].castShadow = true; bunch.visible = false; scene.add(bunch);
  const bits = [], O = new THREE.Object3D(), C = new THREE.Color(); let used = 0, lean = 0;
  const X = {
    rush: 0,
    shot: (c, v) => { const m = shots[used++]; if (!m) return; m.visible = true; m.position.set(c.x, c.y - .6 + Math.sin(v.t * 3 + c.key) * .1, 0); m.rotation.y = Math.sin(v.t * 1.6 + c.key) * .5 - .25; m.scale.setScalar(1.25); fx.puff(c.x, c.y, -.7, 1.9 + Math.sin(v.t * 4) * .12, GOLD, .5); },
    smash: (x, y, cols) => { for (let i = 0; i < 44; i++) { if (bits.length >= BITS) bits.shift(); const a = Math.random() * 6.28, q = 2 + Math.random() * 6; bits.push({ p: [x + 1 + Math.random() * 1.6, y + (Math.random() - .5) * 5, (Math.random() - .5) * 1.6], v: [9 + Math.random() * 10, Math.sin(a) * q + 3, Math.cos(a) * q], r: [Math.random() * 6, Math.random() * 6], w: 4 + Math.random() * 8, s: [.25 + Math.random() * .6, .2 + Math.random() * .45, .12 + Math.random() * .3], l: 1.1, c: cols[i % cols.length] }); } for (let i = 0; i < 10; i++) fx.puff(x + 1 + Math.random(), y + (Math.random() - .5) * 4, .5, 1 + Math.random(), '#fff6e4', .5); },
    frame: (s, v, boo) => {
      for (const m of shots) m.visible = false; used = 0; const going = s && !s.steps && !s.over && !v.close, to = going ? Math.min(1, Math.max(0, (s.rate - 1) / 1.1)) : 0; X.rush += (to - X.rush) * (1 - Math.exp(-7 * v.dt));
      let n = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.l -= v.dt; if (b.l <= 0) { bits.splice(i, 1); continue; } b.v[1] -= 20 * v.dt; for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * v.dt; const e = Math.min(1, b.l * 3); O.position.set(...b.p); O.rotation.set(b.r[0] + b.l * b.w, b.r[1], b.l * b.w * .7); O.scale.set(b.s[0] * e, b.s[1] * e, b.s[2] * e); O.updateMatrix(); bitM.setMatrixAt(n, O.matrix); bitM.setColorAt(n++, C.set(b.c)); } bitM.count = n; bitM.visible = n > 0; bitM.instanceMatrix.needsUpdate = bitM.instanceColor.needsUpdate = true;
      lineM.visible = X.rush > .08 && !v.still; if (lineM.visible) { lineM.material.opacity = Math.min(.5, X.rush * .8); for (let i = 0; i < LINES; i++) { const u = (i * .618 + v.t * (1.1 + (i % 4) * .2)) % 1, side = i % 2 ? 1 : -1; O.position.set(v.x + 26 - u * 40, .8 + (i * 1.37) % 11.5, side > 0 ? 2.6 + (i % 3) : -2.8 - (i % 4)); O.rotation.set(0, 0, 0); O.scale.set(1.5 + X.rush * 3.5, 1, 1); O.updateMatrix(); lineM.setMatrixAt(i, O.matrix); } lineM.instanceMatrix.needsUpdate = true; }
      const f = going ? s.flip : 0; bunch.visible = f > .02; if (bunch.visible) { const e = f * f * (3 - 2 * f); lean += ((s.vy || 0) * .02 - lean) * (1 - Math.exp(-6 * v.dt)); bunch.position.copy(boo.position); bunch.position.y += .15; bunch.position.z = -.2; bunch.scale.setScalar(e * 1.12); bunch.rotation.z = .3 + lean + Math.sin(v.t * 2.3) * .06; }
    }
  };
  return X;
}
