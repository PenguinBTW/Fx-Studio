// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEKER rig: the skinned GLB, its final-look materials (stretched star-pyjama skin over ribs and vertebrae, bare grey
// hands, a wet eye) and pose-by-function. A pose is a list of [bone, model-space axis, angle]; each is applied about
// the bone's own rest frame, so "x" is always pitch-forward, "y" turn, "z" lean, regardless of where the bone points.
import * as THREE from 'three';
import type { GLTFInstance } from '../../../engine/gltf';
import { loadAsset } from './mats';

export type Rot = [string, 'x' | 'y' | 'z', number];
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

function skinMat(bare: boolean) {
  const m = new THREE.MeshPhysicalMaterial({ color: bare ? 0x3d3631 : 0x5f6272, roughness: bare ? 0.72 : 0.8, specularIntensity: bare ? 0.35 : 0.5, sheen: bare ? 0.2 : 0.6, sheenColor: new THREE.Color(0xd8ccb8),
    clearcoat: bare ? 0.0 : 0.05, clearcoatRoughness: 0.55, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest;
float sk_h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float sk_lap(float f) { return smoothstep(0.0, 0.35, f) * (1.0 - smoothstep(0.55, 1.0, f)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vRest; // q: rest pose, three axes (y up, +z front)
          ${bare ? `
          float mot = sk_h(floor(q.xy * 60.0)); float blot = 0.5 + 0.5 * sin(q.x * 31.0 + sin(q.y * 23.0) * 2.0) * sin(q.y * 17.0 + q.z * 29.0);
          diffuseColor.rgb *= (0.85 + 0.12 * mot) * mix(0.75, 1.1, blot); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.33, 0.24), 0.25 * (1.0 - blot));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.3, 0.3), 0.25 * smoothstep(0.02, 0.0, abs(fract(q.y * 18.0) - 0.5) - 0.46));
          // overlapping wrap strips: a dark crevice under each lapped edge, frayed, and grime pooled in the folds
          float ws = q.y * 34.0 + q.x * 11.0 + 0.7 * sin(q.z * 37.0 + q.x * 13.0); float wf = fract(ws + 0.12 * sk_h(floor(vec2(ws, atan(q.x, q.z) * 24.0))));
          float hd = smoothstep(2.3, 2.5, q.y); diffuseColor.rgb *= mix(mix(0.5, 0.86, hd), 1.0, smoothstep(0.0, 0.22, wf)) * (0.9 + 0.16 * wf);
          float dirt = smoothstep(0.45, 0.95, sk_h(floor(q.xy * 23.0 + q.z * 5.0)) * 0.5 + 0.5 * (0.5 + 0.5 * sin(q.x * 13.0 + q.y * 7.0 + q.z * 11.0)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.11, 0.08), 0.5 * dirt);
          // the skull between the head-hands is in deep shadow: the eye sits in a dark socket, not on a pale egg
          diffuseColor.rgb *= mix(1.0, 0.18, smoothstep(2.6, 2.68, q.y) * (1.0 - smoothstep(0.13, 0.17, abs(q.x))) * smoothstep(0.0, 0.06, q.z));` : `
          // faded star print, stretched vertically (the pyjama was made for a child)
          vec2 g = vec2(atan(q.x, q.z) * 1.6, q.y * 3.2); float row = floor(g.y); g.x += 0.5 * mod(row, 2.0); vec2 f = fract(g) - 0.5; f.y *= 0.45;
          float ang = atan(f.y, f.x), rr = length(f); float star = 1.0 - smoothstep(0.0, 0.02, rr - (0.15 + 0.07 * cos(5.0 * ang + 1.57)));
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.7, vec3(0.9, 0.72, 0.26), 0.92 * star);
          float seam = 1.0 - smoothstep(0.0, 0.004, abs(q.x) - 0.003); diffuseColor.rgb *= 1.0 - 0.25 * seam * step(1.3, q.y);
          float stain = smoothstep(0.55, 0.85, sk_h(floor(q.xy * 7.0)) * 0.6 + 0.4 * sin(q.y * 5.0 + q.x * 9.0)); diffuseColor.rgb *= 1.0 - 0.18 * stain;
          // the pyjama stops at the collar: neck, skull and the hands over its face are bare grey skin
          float hd = smoothstep(2.3, 2.38, q.y); float blot = 0.5 + 0.5 * sin(q.x * 31.0 + sin(q.y * 23.0) * 2.0) * sin(q.y * 17.0 + q.z * 29.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.095, 0.085) * mix(0.75, 1.1, blot), hd);   // dark skull: the eye sits in a socket of shadow`}
          #ifdef USE_COLOR
          diffuseColor.rgb *= mix(1.0, vColor.r, 0.85) / max(vColor.r, 0.05);
          #endif
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vRest; float ribs = ${bare ? '0.0' : 'smoothstep(1.78, 1.86, q.y) * smoothstep(2.12, 2.04, q.y) * pow(0.5 + 0.5 * sin(q.y * 70.0), 3.0) * smoothstep(0.02, 0.07, abs(q.x))'};
          float spine = ${bare ? '0.0' : 'smoothstep(1.4, 1.6, q.y) * smoothstep(2.3, 2.2, q.y) * step(q.z, -0.03) * pow(0.5 + 0.5 * sin(q.y * 48.0), 4.0) * smoothstep(0.03, 0.0, abs(q.x))'};
          float wr = ${bare ? 'sk_lap(fract(q.y * 34.0 + q.x * 11.0 + 0.7 * sin(q.z * 37.0 + q.x * 13.0))) * 1.2 * (1.0 - 0.8 * smoothstep(2.3, 2.5, q.y)) + pow(0.5 + 0.5 * sin(q.x * 160.0 + q.y * 90.0 + 3.0 * sin(q.z * 40.0)), 6.0) * 0.4' : '0.0'};
          float hgt = ribs * 0.8 + spine + wr;
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float dhx = dFdx(hgt), dhy = dFdy(hgt);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2) * ${bare ? '0.0045' : '0.012'}); }`);
  };
  m.customProgramCacheKey = () => 'seekerskin' + bare;
  return m;
}

export class Seeker {
  root!: THREE.Object3D;
  inst!: GLTFInstance;
  private bones = new Map<string, { b: THREE.Bone; rest: THREE.Quaternion; wr: THREE.Quaternion; wri: THREE.Quaternion; restPos: THREE.Vector3 }>();
  eye!: THREE.Object3D;
  eyeMat!: THREE.MeshPhysicalMaterial;
  async load() {
    this.inst = await loadAsset('seeker'); this.root = this.inst.root;
    const skin = skinMat(false), bare = skinMat(true);
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Quaternion().setFromRotationMatrix(this.root.matrixWorld).invert();
    this.root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => x.name === 'seeker_skin' ? skin : x.name === 'seeker_hand' ? bare : x);
        m.material = mats.length === 1 ? mats[0]! : mats; m.frustumCulled = false;
      }
      if ((o as THREE.Bone).isBone) {
        const b = o as THREE.Bone; const wq = new THREE.Quaternion(); b.getWorldQuaternion(wq); wq.premultiply(inv);
        this.bones.set(b.name, { b, rest: b.quaternion.clone(), wr: wq, wri: wq.clone().invert(), restPos: b.position.clone() });
      }
      if (o.name === 'eye') this.eye = o;
    });
    this.eyeMat = (this.eye as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
  }
  has(n: string) { return this.bones.has(n); }
  private q = new THREE.Quaternion(); private d = new THREE.Quaternion();
  /** Reset to rest, then apply the pose rotations (in order). */
  pose(rots: Rot[]) {
    for (const v of this.bones.values()) { v.b.quaternion.copy(v.rest); v.b.position.copy(v.restPos); }
    for (const [n, ax, a] of rots) {
      const v = this.bones.get(n); if (!v || a === 0) continue;
      this.d.setFromAxisAngle(AX[ax], a);
      this.q.copy(v.wri).multiply(this.d).multiply(v.wr);      // model-space delta expressed in the bone's local frame
      v.b.quaternion.multiply(this.q);
    }
  }
}

/** Coordinate-descent IK (deterministic, run once at init): angles for `vars` so `end`'s world position meets `target`
 *  with the holder at its given transform and the `base` pose underneath. */
export function solveIK(s: Seeker, holder: THREE.Object3D, base: Rot[], vars: [string, 'x' | 'y' | 'z'][], init: number[], end: string, target: THREE.Vector3, lim = 2.6): number[] {
  const x = init.slice(), endObj = s.root.getObjectByName(end)!, p = new THREE.Vector3();
  const err = () => { s.pose([...base, ...vars.map((v, i) => [v[0], v[1], x[i]!] as Rot)]); holder.updateMatrixWorld(true); endObj.getWorldPosition(p); return p.distanceToSquared(target); };
  let e = err(), step = 0.3;
  for (let it = 0; it < 400 && step > 1e-4; it++) {
    let improved = false;
    for (let i = 0; i < x.length; i++) for (const d of [step, -step]) {
      const old = x[i]!; x[i] = Math.max(-lim, Math.min(lim, old + d)); const e2 = err();
      if (e2 < e - 1e-10) { e = e2; improved = true; } else x[i] = old;
    }
    if (!improved) step *= 0.5;
  }
  return x;
}
