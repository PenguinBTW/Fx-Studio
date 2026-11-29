// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) volumetric torch beam: a half-resolution ray-march of the spotlight cone through the zone's haze,
// stopped by the scene depth, shaped by the beam cookie and occluded by a depth map rendered from the torch
// (so nets, chairs and leaves cut real shafts through the beam). Composited additively into the HDR frame.
// Pure function of t: the haze noise drifts with t, the jitter is keyed to the output frame.
import * as THREE from 'three';
import { FSPass, makeRT } from '../../../engine/gl';
import type { Torch } from './torch3';

export interface Haze { density: number; noise: number; drift: [number, number, number]; scale: number; g: number }
export const NO_HAZE: Haze = { density: 0, noise: 0, drift: [0, 0, 0], scale: 1, g: 0.2 };

const FRAG = /* glsl */ `
uniform sampler2D tDepth, tLight, tCookie;
uniform mat4 uInvProj, uCamWorld, uLightView, uLightProj;
uniform vec3 uLightPos, uLightDir, uLightCol, uDrift;
uniform float uCosOuter, uIntensity, uDensity, uNoise, uScale, uG, uNear, uFar, uLNear, uLFar, uTime, uFrame;
uniform vec2 uRes;
float ldepth(float d, float n, float f) { return (n * f) / (f - d * (f - n)); }
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (12.566 * pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5)); }
void main() {
  float d = texture(tDepth, vUv).r;
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v /= v.w;
  vec3 ro = uCamWorld[3].xyz, pe = (uCamWorld * vec4(v.xyz, 1.0)).xyz;
  vec3 rd = normalize(pe - ro);
  float L = min(length(pe - ro), 36.0);
  const int N = 40;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uFrame * 0.6180339);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < N; i++) {
    // denser samples near the eye (the beam's brightest, most textured part)
    float s0 = (float(i) + j) / float(N), s = s0 * s0;
    float t = s * L, dt = 2.0 * s0 * L / float(N);
    vec3 p = ro + rd * t;
    vec3 lv = p - uLightPos; float dl = length(lv); vec3 ld = lv / max(dl, 1e-4);
    float cone = smoothstep(uCosOuter, mix(uCosOuter, 1.0, 0.45), dot(ld, uLightDir));   // feathered edge, no hard cone
    if (cone <= 0.0 || dl < 0.05) continue;
    vec4 lp = uLightView * vec4(p, 1.0);
    vec4 cp = uLightProj * lp; vec2 suv = cp.xy / cp.w * 0.5 + 0.5;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float occ = step(-lp.z, ldepth(texture(tLight, suv).r, uLNear, uLFar) + 0.06);
    vec3 ck = texture(tCookie, suv).rgb;
    float n = snoise(p * uScale + uDrift * uTime) * 0.5 + snoise(p * uScale * 2.7 - uDrift * uTime * 1.3) * 0.25;
    float dens = uDensity * max(0.0, 1.0 + uNoise * n);
    acc += ck * occ * dens * cone * hg(dot(ld, -rd), uG) / max(dl * dl, 0.04) * dt;
  }
  fragColor = vec4(acc * uLightCol * uIntensity, 1.0);
}`;

export class Beam {
  private rt: THREE.WebGLRenderTarget;
  private lightRT: THREE.WebGLRenderTarget;
  private pass: FSPass;
  private add: FSPass;
  private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  haze: Haze = NO_HAZE;
  constructor(W: number, H: number) {
    this.rt = makeRT(Math.round(W / 2), Math.round(H / 2), { depthBuffer: false });
    this.lightRT = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: true });
    this.lightRT.depthTexture = new THREE.DepthTexture(512, 512);
    this.lightRT.depthTexture.type = THREE.UnsignedIntType;
    this.pass = new FSPass(FRAG, {
      tDepth: { value: null }, tLight: { value: this.lightRT.depthTexture }, tCookie: { value: null },
      uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uLightView: { value: new THREE.Matrix4() }, uLightProj: { value: new THREE.Matrix4() },
      uLightPos: { value: new THREE.Vector3() }, uLightDir: { value: new THREE.Vector3() }, uLightCol: { value: new THREE.Color() }, uDrift: { value: new THREE.Vector3() },
      uCosOuter: { value: 0.9 }, uIntensity: { value: 0 }, uDensity: { value: 0 }, uNoise: { value: 0 }, uScale: { value: 1 }, uG: { value: 0.2 },
      uNear: { value: 0.03 }, uFar: { value: 400 }, uLNear: { value: 0.04 }, uLFar: { value: 60 }, uTime: { value: 0 }, uFrame: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) },
    });
    this.add = new FSPass('uniform sampler2D src; void main() { fragColor = vec4(texture(src, vUv).rgb, 1.0); }', { src: { value: this.rt.texture } },
      { blending: THREE.AdditiveBlending, transparent: true });
  }
  /** Call after the world has been rendered into `out` (needs out.depthTexture). */
  render(r: THREE.WebGLRenderer, world: THREE.Scene, cam: THREE.PerspectiveCamera, torch: Torch, out: THREE.WebGLRenderTarget, t: number) {
    const L = torch.light, h = this.haze;
    if (!out.depthTexture || h.density <= 0 || !L.visible || L.intensity <= 0) return;
    // depth from the torch (its shadow camera, already updated by the main render)
    const sc = L.shadow.camera as THREE.PerspectiveCamera;
    const prevOverride = world.overrideMaterial; world.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.lightRT); r.clear(true, true, true); r.render(world, sc);
    world.overrideMaterial = prevOverride;
    const u = this.pass.u;
    u.tDepth!.value = out.depthTexture; u.tCookie!.value = L.map;
    u.uInvProj!.value.copy(cam.projectionMatrixInverse); u.uCamWorld!.value.copy(cam.matrixWorld);
    u.uLightView!.value.copy(sc.matrixWorldInverse); u.uLightProj!.value.copy(sc.projectionMatrix);
    u.uLightPos!.value.copy(L.position); u.uLightDir!.value.copy(L.target.position).sub(L.position).normalize();
    u.uLightCol!.value.copy(L.color); u.uIntensity!.value = L.intensity;
    u.uCosOuter!.value = Math.cos(L.angle); u.uDensity!.value = h.density; u.uNoise!.value = h.noise; u.uScale!.value = h.scale; u.uG!.value = h.g;
    u.uDrift!.value.set(...h.drift); u.uNear!.value = cam.near; u.uFar!.value = cam.far; u.uLNear!.value = sc.near; u.uLFar!.value = sc.far;
    u.uTime!.value = t; u.uFrame!.value = Math.round(t * 60) % 64;
    this.pass.render(r, this.rt);
    this.add.render(r, out);
  }
  dispose() { this.rt.dispose(); this.lightRT.dispose(); this.pass.dispose(); this.add.dispose(); this.depthMat.dispose(); }
}
