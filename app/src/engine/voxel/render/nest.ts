// Worlds inside worlds. A Nest maps a small region of the outer world (a snow globe, a picture, a window) onto a
// region of an inner world at scale k (inner units per outer unit). Each frame the inner world is rendered from the
// viewer camera MAPPED into inner coordinates (parallax-correct, the miniature really is inside), clipped to the inner
// radius, into a render target that the nest surface samples in screen space. Crossing the surface = switching the
// primary camera to the mapped one: a cut-free dive. The inner world can be the same scene in another variant
// (other look / clock / layers) via the before/after hooks.
import * as THREE from 'three';
import { W, H, makeRT, SCALE } from '../../gl';
import type { V3 } from '../core/math';
import type { VoxelUniforms } from './material';

export interface NestOpts { center: V3; radius: number; inner: V3; innerR: number; res?: number }
export class GlobeNest {
  rt: THREE.WebGLRenderTarget;
  cam = new THREE.PerspectiveCamera(50, W / H, 1, 1e5);
  glass: THREE.Mesh;
  gu = { tScene: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(W * SCALE, H * SCALE) }, uRim: { value: new THREE.Color(0.9, 0.95, 1.0) }, uK: { value: 1 }, uTime: { value: 0 }, uFade: { value: 1 } };
  constructor(public o: NestOpts) {
    this.rt = makeRT(W * (o.res ?? 0.6), H * (o.res ?? 0.6), { depthTexture: false });
    this.gu.tScene.value = this.rt.texture;
    this.glass = new THREE.Mesh(new THREE.SphereGeometry(o.radius, 48, 32), new THREE.ShaderMaterial({
      uniforms: this.gu, transparent: true, depthWrite: true,
      vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `uniform sampler2D tScene; uniform vec2 uRes; uniform vec3 uRim; uniform float uTime, uFade; varying vec3 vN; varying vec3 vV;
        void main() {
          vec2 uv = gl_FragCoord.xy / uRes;
          vec3 c = texture2D(tScene, uv).rgb;
          float fr = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 3.0);
          vec3 h = normalize(normalize(vV) + normalize(vec3(0.4, 0.8, 0.3))); float sp = pow(max(dot(normalize(vN), h), 0.0), 120.0);
          vec3 col = c * (1.0 - fr * 0.35) + uRim * fr * 0.9 + vec3(1.0) * sp * 4.0;
          gl_FragColor = vec4(col, mix(1.0, fr * 0.6, 1.0 - uFade));
        }`,
    }));
    this.glass.position.set(...o.center); this.glass.renderOrder = 3;
  }
  get k() { return this.o.innerR / this.o.radius; }
  map(p: V3): V3 { const k = this.k; return [this.o.inner[0] + (p[0] - this.o.center[0]) * k, this.o.inner[1] + (p[1] - this.o.center[1]) * k, this.o.inner[2] + (p[2] - this.o.center[2]) * k]; }
  /** Distance of a point from the globe surface (< 0 inside). */
  depth(p: THREE.Vector3) { return p.distanceTo(new THREE.Vector3(...this.o.center)) - this.o.radius; }
  mapCamera(src: THREE.PerspectiveCamera, dst = this.cam) {
    const p = this.map([src.position.x, src.position.y, src.position.z]);
    dst.position.set(...p); dst.quaternion.copy(src.quaternion); dst.fov = src.fov; dst.aspect = src.aspect;
    dst.near = Math.max(0.05, src.near * this.k * 0.5); dst.far = Math.max(9000, src.far * 2);
    dst.updateProjectionMatrix(); dst.updateMatrixWorld();
    return dst;
  }
  /** Render the inner view into the nest target. `variant` sets inner state and returns a restore function. */
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, viewer: THREE.PerspectiveCamera, U: VoxelUniforms, variant: (cam: THREE.PerspectiveCamera) => () => void, clipR = this.o.innerR) {
    const cam = this.mapCamera(viewer);
    const restore = variant(cam);
    const clip = U.uClip.value.clone(); U.uClip.value.set(this.o.inner[0], this.o.inner[1], this.o.inner[2], clipR);
    const gv = this.glass.visible; this.glass.visible = false;
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 1); r.clear(true, true, true);
    r.render(scene, cam);
    this.glass.visible = gv; U.uClip.value.copy(clip); restore();
    r.setRenderTarget(null); r.resetState();
    this.gu.uRes.value.set(W * SCALE, H * SCALE);
  }
}
