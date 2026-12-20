// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Master scene for the voxel music video: picks the active world for song time t, places the camera from that
// world's keys, renders portal targets (the next world seen through an object) and returns the world's post look.
// Works for 16:9 and 9:16 (vertical: fov widened so the central column keeps its framing).
import * as THREE from 'three';
import { defineScene } from '../../engine/dsl';
import { type World, type Env, type CamState, evalCam, applyCam, VIEW } from './lib/core';
import { buildHome } from './worlds/home';
import { buildSky } from './worlds/sky';
import { buildLantern } from './worlds/lantern';
import { buildClock } from './worlds/clock';
import { buildAurora } from './worlds/aurora';

const builders: (() => World)[] = [() => buildHome(), buildSky, buildLantern, buildClock, buildAurora, () => buildHome(true)];

export default defineScene({
  id: 'mcmv',
  setup(ctx) {
    const r = ctx.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const S = ctx as any;
    S.__mv = { worlds: builders.map((b) => b()), cam: new THREE.PerspectiveCamera(45, ctx.W / ctx.H, 0.1, 1200), rts: new Map<World, THREE.WebGLRenderTarget>(), state: { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 } as CamState };
  },
  render(ctx, f, out) {
    const M = (ctx as any).__mv as { worlds: World[]; cam: THREE.PerspectiveCamera; rts: Map<World, THREE.WebGLRenderTarget>; state: CamState };
    const t = f.t, W = ctx.W, H = ctx.H, vertical = H > W;
    const r = ctx.renderer;
    VIEW.vertical = vertical;
    const worlds = M.worlds;
    const active = worlds.find((w) => t >= w.t0 && t < w.t1) ?? worlds[worlds.length - 1]!;
    const place = (w: World, tt: number, cam: THREE.PerspectiveCamera) => {
      const s = w.camAt ? w.camAt(tt, M.state) : evalCam(w.cam, tt, M.state);
      applyCam(cam, s, W / H, vertical);
    };
    const env: Env = {
      W, H, vertical, renderer: r,
      // render another world (the next one by default) into a texture for portals
      tex: (from: World, tt: number) => {
        const i = worlds.indexOf(from), to = worlds[i + 1];
        let rt = M.rts.get(from);
        if (!rt) { rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.LinearSRGBColorSpace; M.rts.set(from, rt); }
        if (!to) return rt.texture;
        const c2 = new THREE.PerspectiveCamera(45, W / H, 0.1, 1200);
        place(to, tt, c2);
        to.update(tt, c2, env);
        r.setRenderTarget(rt); r.clear(true, true, true); r.render(to.scene, c2);
        return rt.texture;
      },
    };
    place(active, t, M.cam);
    active.update(t, M.cam, env);
    r.setRenderTarget(out); r.clear(true, true, true);
    r.render(active.scene, M.cam);
    r.resetState();
    return { toneMap: 'agx', exposure: 1.1, bloom: 0.5, bloomThreshold: 0.85, vignette: 0.25, grain: 0.02, ...(active.post?.(t) ?? {}) } as any;
  },
});
