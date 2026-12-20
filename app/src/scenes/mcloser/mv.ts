// Master scene for "Loser": active world for song time t, camera guard against solid blocks, portals into the next
// world, and an edit layer driven by a character mask (white-silhouette impact frames, outline glow, tint flashes).
import * as THREE from 'three';
import { defineScene } from '../../engine/dsl';
import { type World, type Env, type CamState, evalCam, applyCam, VIEW } from '../mcmv/lib/core';
import { worldList } from './worlds/index';

export interface Fx { impact?: number; impactBg?: string; outline?: number; outlineCol?: string; tint?: number; tintCol?: string; invert?: number; wipe?: number; wipeCol?: string; burst?: number; leak?: number; grey?: number; greyFront?: number; sil?: number; kal?: number; rays?: number; flare?: number; grade?: number }
export type FxWorld = World & { fx?(t: number): Fx; solid?(x: number, y: number, z: number): boolean };

const COMP_FS = /* glsl */ `
uniform sampler2D tScene, tMask; uniform vec2 uRes; uniform vec2 uSun; uniform float uSunOn, uRays, uFlare, uGrade;
uniform float uImpact, uOutline, uTint, uInvert, uSil, uKal, uWipe, uBurst, uLeak, uGrey, uGreyFront, uT; uniform vec3 uImpactBg, uOutlineCol, uTintCol, uWipeCol;
varying vec2 vUv;
void main(){
  vec2 suv = vUv; if (uKal > 0.001) { vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float a = atan(q.y, q.x) + uT * 0.6, r = length(q); float seg = 6.2831853 / 8.0; a = abs(mod(a, seg) - seg * 0.5); vec2 k = vec2(cos(a), sin(a)) * r; k.x /= uRes.x / uRes.y; suv = mix(vUv, k + 0.5, uKal); }
  vec3 c = texture2D(tScene, suv).rgb; float m = texture2D(tMask, suv).r;
  if (uKal > 0.001) { float lead = step(0.985, fract(length((suv - 0.5) * 9.0))) + step(0.97, fract(atan(suv.y - 0.5, suv.x - 0.5) * 1.2732)); c = mix(c * 1.25, vec3(0.05), clamp(lead, 0.0, 1.0) * uKal); }
  float e = 0.0; vec2 px = 2.5 / uRes;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; e = max(e, texture2D(tMask, vUv + vec2(cos(a), sin(a)) * px).r); }
  float edge = clamp(e - m, 0.0, 1.0);
  c += uOutlineCol * edge * uOutline * 3.0;
  c = mix(c, uTintCol * dot(c, vec3(0.3, 0.55, 0.15)) * 1.6, uTint);
  c = mix(c, vec3(1.0) - clamp(c, 0.0, 1.0), uInvert);
  c = mix(c, vec3(0.01, 0.0, 0.02), uSil * step(0.5, m));
  float lum = dot(c, vec3(0.3, 0.55, 0.15)); float gm = uGrey * (1.0 - m) * step(uGreyFront, vUv.x + 0.05 * sin(vUv.y * 20.0 + uT * 3.0));
  c = mix(c, vec3(lum), gm);
  if (uWipe > -0.5) { float d = abs(vUv.x - uWipe); float bar = exp(-d * 40.0) * 3.0 + exp(-d * 9.0) * 0.6; float gl = step(0.97, fract(sin(floor(vUv.y * 60.0) * 91.7 + uT * 40.0) * 43758.5)) * exp(-d * 12.0); c += uWipeCol * (bar + gl * 2.0); }
  c += vec3(1.0, 0.55, 0.25) * uLeak * pow(max(0.0, 1.0 - length(vUv - vec2(0.0, 1.0)) * 0.9), 2.0) * (0.7 + 0.3 * sin(uT * 2.0));
  if (uBurst > 0.001) { vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y; float a = atan(q.y, q.x); float lines = step(0.82, fract(sin(floor(a * 40.0) * 12.9898) * 43758.5)) * smoothstep(0.15, 0.6, length(q));
    vec2 gg = fract(vUv * uRes / 9.0) - 0.5; float dots = step(length(gg), 0.32 * smoothstep(0.2, 0.75, length(q)));
    c = mix(c, mix(c * 1.2, vec3(1.0, 0.95, 0.85) * 2.0, lines), uBurst * (1.0 - m)); c = mix(c, c * 0.55, dots * uBurst * 0.6 * (1.0 - m)); }
  if (uSunOn > 0.001 && uRays > 0.001) { vec2 dir = (uSun - vUv) / 28.0; vec2 sp = vUv; float acc = 0.0, w = 1.0; for (int i = 0; i < 28; i++) { sp += dir; vec3 sc = texture2D(tScene, sp).rgb; acc += max(0.0, dot(sc, vec3(0.3, 0.55, 0.15)) - 1.1) * w; w *= 0.94; } c += vec3(1.0, 0.82, 0.55) * acc * 0.06 * uRays * uSunOn; }
  if (uSunOn > 0.001 && uFlare > 0.001) { vec2 axis = vec2(0.5) - uSun; for (int i = 1; i <= 4; i++) { vec2 gp = uSun + axis * (float(i) * 0.55); float d2 = length((vUv - gp) * vec2(uRes.x / uRes.y, 1.0)); c += vec3(0.6 + 0.1 * float(i), 0.5, 0.9 - 0.15 * float(i)) * smoothstep(0.06 + 0.02 * float(i), 0.0, d2) * 0.12 * uFlare * uSunOn; } }
  { float l2 = dot(c, vec3(0.3, 0.55, 0.15)); vec3 gr = c * mix(vec3(0.92, 1.0, 1.08), vec3(1.08, 1.0, 0.9), smoothstep(0.2, 0.9, l2)); c = mix(c, gr, uGrade); }
  vec3 imp = mix(uImpactBg, vec3(4.0), step(0.5, m)) + uOutlineCol * edge * 4.0;
  gl_FragColor = vec4(mix(c, imp, uImpact), 1.0);
}`;

export default defineScene({
  id: 'mcloser',
  async setup(ctx) {
    const r = ctx.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const W = ctx.W, H = ctx.H;
    const worlds = await worldList(W / H);
    const mk = () => { const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.LinearSRGBColorSpace; return rt; };
    const comp = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, tMask: { value: null }, uRes: { value: new THREE.Vector2(W, H) }, uImpact: { value: 0 }, uOutline: { value: 0 }, uTint: { value: 0 }, uInvert: { value: 0 }, uImpactBg: { value: new THREE.Color() }, uOutlineCol: { value: new THREE.Color() }, uTintCol: { value: new THREE.Color() }, uWipe: { value: -1 }, uSil: { value: 0 }, uKal: { value: 0 }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uSunOn: { value: 0 }, uRays: { value: 0 }, uFlare: { value: 0 }, uGrade: { value: 0 }, uWipeCol: { value: new THREE.Color('#ffd8f0') }, uBurst: { value: 0 }, uLeak: { value: 0 }, uGrey: { value: 0 }, uGreyFront: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: COMP_FS, depthTest: false, depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp); quad.frustumCulled = false;
    const qs = new THREE.Scene(); qs.add(quad);
    (ctx as any).__mv = { worlds, cam: new THREE.PerspectiveCamera(45, W / H, 0.05, 2400), rts: new Map(), sceneRT: mk(), maskRT: new THREE.WebGLRenderTarget(W, H, { samples: 4 }), comp, qs, oc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      black: new THREE.MeshBasicMaterial({ color: 0x000000 }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }), state: { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 } as CamState };
  },
  render(ctx, f, out) {
    const M = (ctx as any).__mv;
    const t = f.t, W = ctx.W, H = ctx.H, vertical = H > W, r = ctx.renderer;
    VIEW.vertical = vertical;
    const worlds: FxWorld[] = M.worlds;
    const active = worlds.find((w) => t >= w.t0 && t < w.t1) ?? worlds[worlds.length - 1]!;
    const place = (w: FxWorld, tt: number, cam: THREE.PerspectiveCamera) => {
      const s = w.camAt ? w.camAt(tt, M.state) : evalCam(w.cam, tt, M.state);
      // camera guard: never inside or touching a solid block — walk toward the look target until free
      if (w.solid) {
        const dir = s.l.clone().sub(s.p); const len = dir.length(); dir.normalize();
        const near = (p: THREE.Vector3) => { for (const [dx, dy, dz] of [[0, 0, 0], [0.3, 0, 0], [-0.3, 0, 0], [0, 0.3, 0], [0, -0.3, 0], [0, 0, 0.3], [0, 0, -0.3]]) if (w.solid!(Math.floor(p.x + dx!), Math.floor(p.y + dy!), Math.floor(p.z + dz!))) return true; return false; };
        let k = 0; while (near(s.p) && k < 80 && k * 0.15 < len - 0.5) { s.p.addScaledVector(dir, 0.15); k++; }
      }
      // camera energy layer: orbit drift + dolly breathing + handheld + beat push-ins (ICE-level motion inside every shot)
      {
        const off = s.p.clone().sub(s.l), dist = off.length();
        const yaw = 0.3 * Math.sin(tt * 1.1) + 0.15 * Math.sin(tt * 2.3 + 1) + 0.06 * Math.sin(tt * 4.1 + 4);
        off.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        const side = new THREE.Vector3().crossVectors(off, new THREE.Vector3(0, 1, 0));
        if (side.lengthSq() > 1e-4) off.applyAxisAngle(side.normalize(), 0.08 * Math.sin(tt * 1.6 + 2));
        const beatPh = (((tt - 0.94) / (60 / 83)) % 1 + 1) % 1, push = Math.exp(-beatPh * 7) * 0.08;
        off.multiplyScalar((1 + 0.12 * Math.sin(tt * 1.7)) * (1 - push));
        s.p.copy(s.l).add(off).add(new THREE.Vector3(Math.sin(tt * 7.1) * 0.024 * dist, Math.sin(tt * 6.3 + 1) * 0.02 * dist, Math.sin(tt * 5.7 + 2) * 0.016 * dist));
        s.roll += Math.sin(tt * 0.7) * 0.025;
      }
      applyCam(cam, s, W / H, vertical);
      cam.near = 0.05; cam.far = 2400; cam.updateProjectionMatrix();
    };
    const env: Env = {
      W, H, vertical, renderer: r,
      tex: (from: World, tt: number) => {
        const i = worlds.indexOf(from as FxWorld), to = worlds[i + 1];
        let rt = M.rts.get(from);
        if (!rt) { rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.LinearSRGBColorSpace; M.rts.set(from, rt); }
        if (!to) return rt.texture;
        const c2 = new THREE.PerspectiveCamera(45, W / H, 0.05, 2400); place(to, tt, c2); to.update(tt, c2, env);
        r.setRenderTarget(rt); r.clear(true, true, true); r.render(to.scene, c2);
        return rt.texture;
      },
    };
    place(active, t, M.cam);
    active.update(t, M.cam, env);
    const fx: Fx = active.fx?.(t) ?? {};
    const cam: THREE.PerspectiveCamera = M.cam;
    cam.layers.enableAll();
    r.setRenderTarget(M.sceneRT); r.clear(true, true, true); r.render(active.scene, cam);
    const needMask = (fx.impact ?? 0) > 0.001 || (fx.outline ?? 0) > 0.001 || (fx.burst ?? 0) > 0.001 || (fx.grey ?? 0) > 0.001 || (fx.sil ?? 0) > 0.001;
    if (needMask) {
      const sc = active.scene, bg = sc.background, fog = sc.fog;
      sc.background = null; sc.fog = null;
      r.setRenderTarget(M.maskRT); r.setClearColor(0x000000, 1); r.clear(true, true, true);
      sc.overrideMaterial = M.black; r.render(sc, cam);
      cam.layers.set(1); sc.overrideMaterial = M.white; r.autoClear = false; r.render(sc, cam); r.autoClear = true;
      sc.overrideMaterial = null; cam.layers.enableAll(); sc.background = bg; sc.fog = fog;
    }
    const u = M.comp.uniforms;
    u.tScene.value = M.sceneRT.texture; u.tMask.value = M.maskRT.texture; u.uRes.value.set(W, H);
    u.uImpact.value = fx.impact ?? 0; u.uOutline.value = needMask ? fx.outline ?? 0 : 0; u.uTint.value = fx.tint ?? 0; u.uInvert.value = fx.invert ?? 0;
    u.uSil.value = fx.sil ?? 0; u.uRays.value = fx.rays ?? 0.55; u.uFlare.value = fx.flare ?? 0.35; u.uGrade.value = fx.grade ?? 0.35;
    { const skyM = active.scene.children.find((o: any) => o.material?.uniforms?.uSunDir) as any; const sd: THREE.Vector3 | undefined = skyM?.material.uniforms.uSunDir.value; const ss: number = skyM?.material.uniforms.uSunSize.value ?? 0; if (sd && ss > 0) { const v = cam.position.clone().addScaledVector(sd.clone().normalize(), 500).project(cam); const inFront = sd.clone().normalize().dot(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)) > 0; u.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uSunOn.value = inFront ? Math.max(0, 1 - Math.max(Math.abs(v.x), Math.abs(v.y)) * 0.6) : 0; } else u.uSunOn.value = 0; } u.uKal.value = fx.kal ?? 0; u.uWipe.value = fx.wipe ?? -1; u.uWipeCol.value.set(fx.wipeCol ?? '#ffd8f0'); u.uBurst.value = fx.burst ?? 0; u.uLeak.value = fx.leak ?? 0; u.uGrey.value = fx.grey ?? 0; u.uGreyFront.value = fx.greyFront ?? 0; u.uT.value = t;
    u.uImpactBg.value.set(fx.impactBg ?? '#120a1e'); u.uOutlineCol.value.set(fx.outlineCol ?? '#ffffff'); u.uTintCol.value.set(fx.tintCol ?? '#ff3d7a');
    r.setRenderTarget(out); r.clear(true, true, true); r.render(M.qs, M.oc);
    r.resetState();
    return { toneMap: 'agx', exposure: 1.1, bloom: 0.6, bloomThreshold: 0.8, vignette: 0.25, grain: 0.025, ...(active.post?.(t) ?? {}) } as any;
  },
});
