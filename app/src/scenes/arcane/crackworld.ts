// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SET PIECE A, "hex cracks": the hex-explosion frame is a plane in 3D. Hand-drawn cyan cracks spread across it (canvas, boiling),
// then peel OUT of the plane as glowing 3D ribbons into a black void while the camera pulls back; young Powder (roto sprite)
// runs along one ribbon; on the drop the plane shatters and the camera falls through onto the frame below (Jinx firing).
import * as THREE from 'three';
import type { FootageSource } from '../../engine/footage';
import { stroke, boilFrame, rnd, CYAN, WHITE, type Pt } from './handdrawn';

const FV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FF = `precision highp float; varying vec2 vUv; uniform sampler2D uT, uM; uniform float uHasM, uBright, uAlpha; uniform vec4 uCrop;
void main(){ vec2 q = uCrop.xy + vUv * uCrop.zw; vec3 c = texture2D(uT, q).rgb * uBright; float a = uAlpha;
  if (uHasM > 0.5) a *= smoothstep(0.35, 0.65, texture2D(uM, q).r); if (a < 0.01) discard; gl_FragColor = vec4(c, a); }`;
const fmat = (matte: boolean) => new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: FF, transparent: true, side: THREE.DoubleSide, depthWrite: !matte,
  uniforms: { uT: { value: null }, uM: { value: null }, uHasM: { value: matte ? 1 : 0 }, uBright: { value: 1 }, uAlpha: { value: 1 }, uCrop: { value: new THREE.Vector4(0.12, 0.14, 0.76, 0.72) } } });

export interface CrackWorld {
  group: THREE.Group; plane: THREE.Mesh; planeMat: THREE.ShaderMaterial; crackCanvas: HTMLCanvasElement; crackTex: THREE.CanvasTexture; crackPlane: THREE.Mesh;
  ribbons: THREE.Mesh[]; ribbonMat: THREE.MeshBasicMaterial; curves: THREE.CatmullRomCurve3[]; cracks2d: Pt[][]; runway: THREE.CatmullRomCurve3;
  powder: THREE.Mesh; powderMat: THREE.ShaderMaterial; powderGlow: THREE.Mesh; glowMat: THREE.ShaderMaterial; floor: THREE.Mesh; floorMat: THREE.ShaderMaterial;
  shards: THREE.Mesh[]; shardMat: THREE.ShaderMaterial;
}
const PW = 3.2, PH = 1.8; // the frame plane (16:9)

/** Branching crack network from an impact point, in canvas px (1024x576). */
function makeCracks(seed: number): Pt[][] {
  const out: Pt[][] = []; const cx = 560, cy = 300;
  for (let i = 0; i < 9; i++) {
    let a = (i / 9) * 6.283 + rnd(seed, i) * 0.5, x = cx, y = cy; const pts: Pt[] = [[x, y]];
    const len = 14 + Math.floor(rnd(seed, i, 2) * 10);
    for (let k = 0; k < len; k++) { a += (rnd(seed, i, k) - 0.5) * 0.9; const st = 18 + rnd(i, k, seed) * 22; x += Math.cos(a) * st; y += Math.sin(a) * st * 0.8; pts.push([x, y]);
      if (k === 5 && rnd(seed, i, 99) > 0.4) { const b: Pt[] = [[x, y]]; let ba = a + (rnd(seed, i, 98) > 0.5 ? 0.9 : -0.9), bx = x, by = y; for (let j = 0; j < 7; j++) { ba += (rnd(seed, i, j + 50) - 0.5) * 0.8; bx += Math.cos(ba) * 20; by += Math.sin(ba) * 16; b.push([bx, by]); } out.push(b); } }
    out.push(pts);
  }
  return out;
}

export function buildCrackWorld(scene: THREE.Scene): CrackWorld {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const planeMat = fmat(false); const plane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), planeMat); group.add(plane);
  const crackCanvas = document.createElement('canvas'); crackCanvas.width = 1024; crackCanvas.height = 576;
  const crackTex = new THREE.CanvasTexture(crackCanvas); crackTex.colorSpace = THREE.SRGBColorSpace;
  const crackPlane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  crackPlane.position.z = 0.002; group.add(crackPlane);
  const cracks2d = makeCracks(7);
  // 3D ribbons: each crack lifted out of the plane, the far end flying toward/behind the camera into the void
  const toW = ([x, y]: Pt, k: number, i: number) => new THREE.Vector3((x / 1024 - 0.5) * PW * (1 + k * 0.8), (0.5 - y / 576) * PH * (1 + k * 0.8), k * k * (1.2 + 2.2 * rnd(i, 3)) * (i % 3 === 2 ? -0.5 : 1));
  const curves = cracks2d.map((c, i) => new THREE.CatmullRomCurve3(c.map((p, j) => toW(p, j / (c.length - 1), i))));
  const ribbonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.4, 2.6), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const ribbons = curves.map((cv) => { const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.022 + 0.012 * (cv.points.length % 3), 8, false), ribbonMat); m.visible = false; group.add(m); return m; });
  // Powder's runway: a crack that leaves the impact point and sweeps down-left toward the camera
  const runway = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, -0.05, 0.02), new THREE.Vector3(-0.4, -0.2, 0.6), new THREE.Vector3(-0.5, -0.32, 1.6), new THREE.Vector3(0.1, -0.4, 2.5), new THREE.Vector3(0.9, -0.38, 3.2)]);
  { const m = new THREE.Mesh(new THREE.TubeGeometry(runway, 120, 0.035, 8, false), ribbonMat); m.visible = false; group.add(m); ribbons.push(m); }
  // Powder: the close-up of her leaping (crop the left 60 % so the grabbing hand never enters), plus an additive halo copy
  const powderMat = fmat(true); (powderMat.uniforms.uCrop!.value as THREE.Vector4).set(0.04, 0.0, 0.52, 1.0);
  const pg = new THREE.PlaneGeometry(1.6 * (0.52 * 1920) / 1080, 1.6);
  const powder = new THREE.Mesh(pg, powderMat); powder.visible = false; powder.renderOrder = 3; group.add(powder);
  const glowMat = fmat(true); (glowMat.uniforms.uCrop!.value as THREE.Vector4).set(0.04, 0.0, 0.52, 1.0); glowMat.blending = THREE.AdditiveBlending; glowMat.depthWrite = false; glowMat.uniforms.uBright!.value = 2.4;
  const powderGlow = new THREE.Mesh(pg, glowMat); powderGlow.visible = false; powderGlow.renderOrder = 2; group.add(powderGlow);
  const floorMat = fmat(false); (floorMat.uniforms.uCrop!.value as THREE.Vector4).set(0.18, 0.16, 0.64, 0.68); const floor = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -4.5, 0); group.add(floor);
  const shardMat = fmat(false);
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) { const r = 0.12 + rnd(i, 5) * 0.28; const g = new THREE.BufferGeometry(); const a0 = rnd(i, 1) * 6.28;
    const tri = [0, 0, 0, Math.cos(a0) * r, Math.sin(a0) * r, 0, Math.cos(a0 + 1.9) * r, Math.sin(a0 + 1.9) * r * 0.8, 0];
    const cx = (rnd(i, 2) - 0.5) * PW * 0.95, cy = (rnd(i, 3) - 0.5) * PH * 0.95;
    const uv = [0, 1, 2].map((k) => [(cx + tri[k * 3]!) / PW + 0.5, (cy + tri[k * 3 + 1]!) / PH + 0.5]).flat();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, shardMat); m.userData = { cx, cy, s: rnd(i, 4) }; m.visible = false; group.add(m); shards.push(m); }
  return { group, plane, planeMat, crackCanvas, crackTex, crackPlane, ribbons, ribbonMat, curves, cracks2d, runway, powder, powderMat, powderGlow, glowMat, floor, floorMat, shards, shardMat };
}

/**
 * t0 = start (frame fills the screen), tPull = cracks peel into 3D + camera pulls back, tDrop = shatter + fall, tEnd = land on the floor frame.
 * hex/powder/floor: footage sources and their source times.
 */
export function updateCrackWorld(w: CrackWorld, cam: THREE.PerspectiveCamera, e: number, T: { t0: number; tPull: number; tDrop: number; tEnd: number },
  hex: [FootageSource, number], powder: [FootageSource, number], floor: [FootageSource, number]) {
  w.group.visible = true;
  const lt = e - T.t0, bf = boilFrame(e);
  w.planeMat.uniforms.uT!.value = hex[0].frame(hex[1]); w.shardMat.uniforms.uT!.value = w.planeMat.uniforms.uT!.value;
  w.floorMat.uniforms.uT!.value = floor[0].frame(floor[1]);
  // 1) the cracks write on across the frame (hand-drawn, boiling, glowing)
  const grow = Math.min(1, lt / Math.max(0.1, T.tPull - T.t0));
  const c = w.crackCanvas.getContext('2d')!; c.clearRect(0, 0, 1024, 576); c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1);
  const lift = Math.max(0, Math.min(1, (e - T.tPull) / (T.tDrop - T.tPull)));
  w.planeMat.uniforms.uBright!.value = 1 - 0.5 * grow;
  if (e < T.tDrop) w.cracks2d.forEach((cr, i) => { const on = grow * 1.15 - i * 0.03; stroke(c, cr, { w: 13, col: '#04121a', on, boil: bf, jit: 1.2, chalk: 0.1, alpha: 0.85, seed: 30 + i }); stroke(c, cr, { w: 6, col: i % 3 ? CYAN : WHITE, on, boil: bf, jit: 1.2, chalk: 0.2, glow: 1.6, alpha: 1 - lift * 0.5, seed: 30 + i }); });
  w.crackTex.needsUpdate = true;
  // 2) peel into 3D: ribbons grow out (drawRange), camera pulls back and swings to reveal the void
  w.ribbons.forEach((r, i) => { r.visible = e >= T.tPull && e < T.tDrop + 0.3; const g = r.geometry as THREE.TubeGeometry; const n = g.index ? g.index.count : 0; g.setDrawRange(0, Math.floor(n * Math.min(1, 0.25 + lift * 2.2 - i * 0.03))); });
  w.ribbonMat.opacity = 0.9 + 0.1 * Math.sin(e * 40);
  const fill = (PH / 2) / Math.tan(THREE.MathUtils.degToRad(25));
  const k = THREE.MathUtils.smoothstep(lift, 0, 1);
  const camPos = new THREE.Vector3(Math.sin(k * 0.9) * 2.6 * k, 0.4 * k, fill + 2.8 * k);
  // 3) she runs along whichever ribbon point is on screen (projected through the pull-back camera), moving along it over time
  w.powder.visible = e >= T.tPull + 0.05 && e < T.tDrop;
  if (w.powder.visible) {
    const pp = w.runway.getPointAt(Math.min(0.9, 0.5 + 0.38 * lift)); w.powder.position.copy(pp).add(new THREE.Vector3(0, 0.62, 0)); w.powder.lookAt(camPos); w.powder.scale.setScalar(0.85);
    w.powderGlow.position.copy(w.powder.position).add(camPos.clone().sub(w.powder.position).normalize().multiplyScalar(-0.03)); w.powderGlow.quaternion.copy(w.powder.quaternion); w.powderGlow.scale.setScalar(1.05);
    w.powderMat.uniforms.uBright!.value = 1.35;
    w.powderMat.uniforms.uT!.value = powder[0].frame(powder[1]); w.powderMat.uniforms.uM!.value = powder[0].matte(powder[1]);
    w.glowMat.uniforms.uT!.value = w.powderMat.uniforms.uT!.value; w.glowMat.uniforms.uM!.value = w.powderMat.uniforms.uM!.value; w.glowMat.uniforms.uAlpha!.value = 0.55 + 0.25 * Math.sin(e * 30);
  }
  w.powderGlow.visible = false; // a sharp additive copy reads as a ghost double, not a glow
  // 4) shatter + fall through onto the frame below
  const sh = Math.max(0, e - T.tDrop);
  w.plane.visible = w.crackPlane.visible = e < T.tDrop;
  w.shards.forEach((m) => { m.visible = e >= T.tDrop && sh < 0.6; if (!m.visible) return; const d = m.userData as { cx: number; cy: number; s: number };
    m.position.set(d.cx * (1 + sh * 1.8), d.cy * (1 + sh * 1.8) + 0.4 * sh, sh * (1.5 + 2 * d.s)); m.rotation.set(sh * 6 * d.s, sh * 4, sh * 3 * (d.s - 0.5)); });
  const fall = Math.max(0, Math.min(1, (e - T.tDrop) / (T.tEnd - T.tDrop)));
  const fk = fall * fall * (3 - 2 * fall);
  const top = new THREE.Vector3(0, w.floor.position.y + (PH / 2) / Math.tan(THREE.MathUtils.degToRad(25)), 0.0);
  cam.position.copy(camPos).lerp(top, fk);
  cam.up.set(0, 1, 0); if (fall > 0) cam.up.lerp(new THREE.Vector3(0, 0, -1), fk).normalize();
  cam.lookAt(new THREE.Vector3(0, 0, 0).lerp(new THREE.Vector3(0, w.floor.position.y, 0), Math.min(1, fk * 1.4)));
  cam.fov = 50; cam.updateProjectionMatrix();
}
