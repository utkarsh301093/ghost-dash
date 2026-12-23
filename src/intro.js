// The escape in 3D: Boo comes out of my QuickPad and runs off, and the camera catches up with it at the menu. The struggle before it is in pad.js.
import * as THREE from 'three';
import { W, H, TILE, UNIT, BURST, drawPad } from './pad.js';
export const LENGTH = BURST + 2.5, TRAVEL = 11;
const { smoothstep: smooth, clamp } = THREE.MathUtils, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out = k => 1 - (1 - k) ** 3, both = k => k * k * (3 - 2 * k);
/* G: the stage, x: where the camera ends up, rect: the drawn QuickPad on the stage as fractions [centre x, centre y, height] */
export function createIntro(G, x, rect) {
  const x0 = x - TRAVEL, cam = G.cam, DEPTH = 6; G.camera(x0, 6, 0, true, 1); const q = cam.quaternion.clone();
  const spot = (u, v, d) => { const h = 2 * d * Math.tan(cam.fov * Math.PI / 360); return new THREE.Vector3((u - .5) * h * cam.aspect, (.5 - v) * h, -d).applyQuaternion(q).add(cam.position); }, tall = cam.aspect < 1;
  const face = document.createElement('canvas'); face.width = W * 3; face.height = H * 3; const tex = new THREE.CanvasTexture(face); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = rect[2] * 2 * DEPTH * Math.tan(cam.fov * Math.PI / 360) / H, pad = new THREE.Group(), body = new THREE.Shape(), w = W / 2 - 3, h = H / 2 - 3, r = 30; body.moveTo(-w + r, -h); body.lineTo(w - r, -h); body.quadraticCurveTo(w, -h, w, -h + r); body.lineTo(w, h - r); body.quadraticCurveTo(w, h, w - r, h); body.lineTo(-w + r, h); body.quadraticCurveTo(-w, h, -w, h - r); body.lineTo(-w, -h + r); body.quadraticCurveTo(-w, -h, -w + r, -h);
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(body, { depth: 30, bevelSize: 3, bevelThickness: 3, bevelSegments: 4, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color: '#2b2b32', roughness: .5 })), front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5 })); front.material.onBeforeCompile = m => { m.fragmentShader = m.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuseColor.rgb * 1.08 + .018;'); };   // the picture's contrast would sink its dark greys to black
  back.position.z = -34.5; pad.add(back, front); pad.scale.setScalar(s); G.scene.add(pad);
  const home = spot(rect[0], rect[1], DEPTH), rel = p => p.sub(new THREE.Vector3(x0, 0, 0)), local = new THREE.Vector3(TILE.x + TILE.w / 2 - W / 2, H / 2 - TILE.y - TILE.h / 2, 12).multiplyScalar(s).applyQuaternion(q).add(home);
  const A = rel(local.clone()), B = rel(tall ? spot(.6, .17, 5.2) : spot(Math.min(.8, .5 + .5 / cam.aspect), .36, 5.2)), C = rel(tall ? spot(1.5, .2, 6.6) : spot(1.25, .46, 6.6)), start = s * UNIT * 32 / 2.1; let burst = false; const o = {}; drawPad(face, true);
  /* now: seconds since the opening began, y: how high Boo floats at the menu. Returns where the camera and Boo are */
  o.at = (now, y) => {
    const t = 1.25 + (now - BURST) * 1.14, M = new THREE.Vector3(0, y, 0), p = new THREE.Vector3(), act = { look: [.2, 0], roll: 0, vy: 0, wave: false, turn: 0, hide: t < 1.25, glow: smooth(t, 2.7, 3.2) }; let k;
    if (now > BURST + .015 && !burst) { burst = true; ['#ffffff', '#d9d4ec', '#b9a8ff'].forEach(c => G.splash(local.x, local.y, c, 9, local.z, .55)); }
    /* the QuickPad: rocks from the kick, then drops */
    const kick = Math.max(0, now - BURST), fall = Math.max(0, t - 2.55), rock = Math.exp(-kick * 3.2) * Math.sin(kick * 11); pad.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-rock * .26 - fall * 1.1, rock * .16, rock * .07 + fall * .5)));
    pad.position.copy(home); pad.position.y -= 4.6 * fall * fall; pad.visible = now >= BURST && fall < 1.6;
    /* Boo: out of the glass, a look back, a small wind-up, then off to the right; the camera follows and finds it */
    const grow = out(part(t, 1.25, 1.95)), size = tall ? .46 : .66;
    if (t < 2.45) { k = out(part(t, 1.25, 2)); p.lerpVectors(A, B, k); p.y += Math.sin(k * Math.PI) * .22 + Math.sin((t - 2) * 5) * .03 * k; act.scale = start + (size - start) * grow; act.turn = -(1 - both(part(t, 1.3, 1.95))) * TURN; act.vy = 6 * (1 - part(t, 1.25, 1.9)); const back = smooth(t, 1.95, 2.1) * (1 - smooth(t, 2.3, 2.45)); act.look = tall ? [.2, -back] : [.3 - 1.3 * back, -.2 * back]; act.turn -= back * (tall ? 0 : .75); const wind = both(part(t, 2.25, 2.45)); p.x -= wind * .16; act.roll = wind * .16; act.mood = 'done'; }
    else if (t < 2.95) { k = part(t, 2.45, 2.95); p.copy(B); p.x -= .16; p.lerp(C, k * k * (1.6 - .6 * k)); act.scale = size + (1.22 - size) * k; act.roll = .16 - .5 * both(Math.min(1, k * 2.2)); act.turn = .45 * both(Math.min(1, k * 2)); act.look = [1, 0]; act.vy = 4 * k; }
    else { k = both(part(t, 2.95, END)); p.lerpVectors(C, M, k); p.y += Math.sin(k * Math.PI) * .25; act.scale = 1.22; act.roll = -.34 * (1 - k); act.turn = .45 * (1 - k); act.look = [1 - k * .6, 0]; act.vy = 4 * (1 - k); act.wave = t > 3.75; }
    const cx = x0 + TRAVEL * both(part(t, 2.6, END)); act.x = p.x + cx; act.y = p.y; act.z = p.z; if (t < 2.45) act.x = p.x + x0; return { x: cx, act };
  };
  o.end = () => { G.scene.remove(pad); tex.dispose(); front.geometry.dispose(); front.material.dispose(); back.geometry.dispose(); back.material.dispose(); };
  return o;
}
const TURN = Math.PI * 2, END = 4.1;   // Boo's part is timed from 1.25, the moment it comes out
