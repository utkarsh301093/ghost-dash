// Keeps the eye on Boo: everything outside the strip Boo flies in is softened, muted and lifted towards the sky colour. Obstacles, coffee and Boo stay crisp.
import * as THREE from 'three';
import { Effect, EffectAttribute, KawaseBlurPass, KernelSize } from 'postprocessing';
const F = `uniform sampler2D uSoft; uniform mat4 uInv; uniform vec3 uHaze; uniform float uX, uAmount, uNear, uVeil; uniform vec3 uVeilC; uniform vec2 uBoo;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 w = uInv * vec4(vec3(uv, depth) * 2. - 1., 1.); w /= w.w;
  float side = smoothstep(2.7, 8., abs(w.z)), far = smoothstep(24., 62., w.x - uX) * .85, floorM = (1. - smoothstep(.05, .5, w.y)) * .4, m = max(max(side, far), floorM) * uAmount; if (w.z > 2.7) m *= uNear;
  vec3 c = mix(inputColor.rgb, texture2D(uSoft, uv).rgb, min(1., smoothstep(.25, .9, m)));
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, vec3(l), m * .2); c = mix(c, uHaze, m * .13);
  /* a power cut or thick fog: only what is close to Boo, and a little way ahead, stays visible */
  if (uVeil > 0.) { float d = length((w.xy - uBoo - vec2(4., 0.)) * vec2(.72, .9)), v = max(smoothstep(6.5, 11.5, d), smoothstep(3.5, 13., abs(w.z)) * .9); c = mix(c, uVeilC, v * uVeil * .92); }
  outputColor = vec4(c, inputColor.a);
}`;
export class FocusEffect extends Effect {
  constructor() { const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType }); super('Focus', F, { attributes: EffectAttribute.DEPTH, uniforms: new Map([['uSoft', new THREE.Uniform(rt.texture)], ['uInv', new THREE.Uniform(new THREE.Matrix4())], ['uHaze', new THREE.Uniform(new THREE.Color())], ['uX', new THREE.Uniform(0)], ['uAmount', new THREE.Uniform(1)], ['uNear', new THREE.Uniform(1)], ['uVeil', new THREE.Uniform(0)], ['uVeilC', new THREE.Uniform(new THREE.Color())], ['uBoo', new THREE.Uniform(new THREE.Vector2())]]) }); this.rt = rt; this.blur = new KawaseBlurPass({ kernelSize: KernelSize.SMALL, resolutionScale: .5 }); }
  aim(cam, x) { this.uniforms.get('uInv').value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); this.uniforms.get('uX').value = x; }
  look(haze, amount) { this.uniforms.get('uHaze').value.set(haze); this.uniforms.get('uAmount').value = amount; }
  update(r, input) { this.blur.render(r, input, this.rt); }
  setSize(w, h) { this.rt.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.blur.setSize(w, h); }
  initialize(r, alpha, type) { this.blur.initialize(r, alpha, type); }
}
