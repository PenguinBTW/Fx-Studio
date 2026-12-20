// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World 0–2 (0 → 30.12 s): a block falls through the void and the cliff village builds itself around it at dawn; Kit
// launches a paper plane across the ravine, through Wren's window; she catches it, it unfolds into a map, the map
// grows paper islands and the camera dives through it into the sky islands.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../lib/voxel';
import { T } from '../lib/atlas';
import { BlockChar, WREN, KIT } from '../lib/chars';
import { BlockWord } from '../lib/words';
import { Sky, lerpLook, Particles, waterMaterial, type SkyLook } from '../lib/env';
import { column, tree, cottage, lamp, fbm, hash2, island } from '../lib/build';
import { type World, type CamKey, type Env, type CamState, evalCam, smooth, clamp01, lerp, pulse, portalMaterial, facingPose, type CamKey as CK } from '../lib/core';

const VOID: SkyLook = { top: '#05060f', mid: '#0b0d22', horizon: '#141433', sun: '#9fb4ff', sunDir: new THREE.Vector3(0.3, 0.5, -1), sunSize: 0.0, stars: 1, moon: false };
const DAWN: SkyLook = { top: '#3a5fa8', mid: '#e79a8a', horizon: '#ffcf8e', sun: '#fff1c4', sunDir: new THREE.Vector3(0.15, 0.1, -1), sunSize: 0.045, stars: 0.0 };
const LAND = 2.14, CATCH = 18.68, UNFOLD = 20.2, ISLANDS = 26.95, DIVE = 30.12;

// paper plane path (bezier) 11.67 → 18.68
const PL0 = 11.67, PL1 = CATCH;
const PP = [new THREE.Vector3(-13.1, 14.3, 2.2), new THREE.Vector3(-5, 21, 9), new THREE.Vector3(7, 20.5, -3), new THREE.Vector3(15.2, 15.2, 2.6), new THREE.Vector3(18.6, 14.4, 2.6)];
function planeAt(t: number, out = new THREE.Vector3()) {
  // piecewise: bezier through PP[0..3] until 17.6, then glide into Wren's hands
  const tA = 17.6;
  if (t < tA) {
    const u = clamp01((t - PL0) / (tA - PL0)), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const k = lerp(u, e, 0.35), a = PP[0]!, b = PP[1]!, c = PP[2]!, d = PP[3]!, m = 1 - k;
    out.set(0, 0, 0).addScaledVector(a, m * m * m).addScaledVector(b, 3 * m * m * k).addScaledVector(c, 3 * m * k * k).addScaledVector(d, k * k * k);
    out.y += Math.sin(u * 9) * 0.25;
    return out;
  }
  const u = smooth(tA, PL1, t);
  return out.copy(PP[3]!).lerp(PP[4]!, u);
}

function mapCanvas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d')!;
  g.fillStyle = '#f3ead6'; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(120,90,50,${Math.random() * 0.05})`; g.fillRect(Math.random() * 512, Math.random() * 384, 2, 2); }
  // fold creases (it was a paper plane)
  g.strokeStyle = 'rgba(120,95,60,0.35)'; g.lineWidth = 2;
  for (const [x0, y0, x1, y1] of [[256, 0, 256, 384], [0, 0, 256, 384], [512, 0, 256, 384], [128, 0, 128, 384], [384, 0, 384, 384]]) { g.beginPath(); g.moveTo(x0!, y0!); g.lineTo(x1!, y1!); g.stroke(); }
  // hand-drawn islands, dotted route, compass (pixel style)
  const isl = [[110, 260, 46], [250, 150, 60], [400, 240, 42], [360, 90, 30]];
  for (const [x, y, r] of isl) { g.fillStyle = '#cfe0b4'; g.strokeStyle = '#4a5f8a'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.25) { const rr = r! * (0.8 + 0.25 * Math.sin(a * 3 + x!)); g.lineTo(x! + Math.cos(a) * rr, y! + Math.sin(a) * rr * 0.75); } g.fill(); g.stroke(); }
  g.setLineDash([6, 8]); g.strokeStyle = '#c0453a'; g.lineWidth = 3; g.beginPath(); g.moveTo(110, 260); g.bezierCurveTo(170, 200, 200, 140, 250, 150); g.bezierCurveTo(320, 160, 360, 220, 400, 240); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#c0453a'; g.font = 'bold 28px monospace'; g.fillText('X', 392, 250);
  g.strokeStyle = '#4a5f8a'; g.lineWidth = 2; g.beginPath(); g.arc(460, 330, 26, 0, 7); g.stroke(); g.beginPath(); g.moveTo(460, 300); g.lineTo(460, 360); g.moveTo(430, 330); g.lineTo(490, 330); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t;
}

export function buildHome(outro = false): World {
  const scene = new THREE.Scene();
  const sky = new Sky(); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0xffd2a0, 60, 230);

  // ---------- terrain ----------
  const W = new VoxelWorld();
  for (let x = -70; x <= 70; x++) for (let z = -46; z <= 40; z++) {
    const cliff = -30 + fbm(x * 0.05, 3, 4) * 10; // sea to the south (-z)
    const ravine = Math.max(0, 1 - Math.abs(x - 6) / 3.2) * 9 * (z > -26 ? 1 : 0);
    let h = Math.round(11.4 + fbm(x * 0.04, z * 0.04, 1) * 5 - 2.2 - ravine + Math.max(0, z - 12) * 0.25 + (x < -30 ? (fbm(x * 0.08, z * 0.08, 5) * 10) : 0));
    if (z < cliff) h = Math.round(lerp(h, -2, clamp01((cliff - z) / 4)));
    // flatten building pads
    if (x >= -20 && x <= -8 && z >= -8 && z <= 4) h = 12;
    if (x >= 14 && x <= 28 && z >= -4 && z <= 8) h = 12;
    if (Math.abs(x) <= 2 && Math.abs(z) <= 2) h = 12;
    if (h < -1) continue;
    const top = h <= 1 ? B.sand! : h > 19 ? B.stone! : hash2(x, z, 4) > 0.965 ? B.flowersR! : hash2(x, z, 5) > 0.96 ? B.flowersY! : B.grass!;
    column(W, x, z, h, top, h <= 1 ? B.sand! : B.dirt!, 3, -3);
  }
  // path from Kit's door to the bridge to Wren's door
  for (let x = -14; x <= 18; x++) { const z = Math.round(2.5 + Math.sin(x * 0.2) * 1.5); if (Math.abs(x - 6) > 3) { W.set(x, 12, z, B.path!); W.set(x, 12, z + 1, B.path!); } }
  for (let x = 2; x <= 10; x++) for (let z = 1; z <= 3; z++) { W.set(x, 12, z, B.planks!); if (z !== 2 && (x === 2 || x === 10 || x % 2 === 0)) W.set(x, 13, z, B.log!); }
  // cottages
  cottage(W, -18, 12, -6, 8, 6, 4, { door: 4, windows: [[1, 0, 'z'], [6, 0, 'z'], [2, 0, 'x']] });
  cottage(W, 16, 12, -2, 10, 8, 5, { door: 6, wall: B.planks!, roof: B.roof!, windows: [[2, 0, 'z'], [6, 0, 'Z']] });
  // Wren's big west window (camera flies through it): 4 wide × 3 tall opening at x=16, z 0..3, y 14..16
  for (let z = 0; z <= 3; z++) for (let y = 14; y <= 16; y++) W.set(16, y, z, null);
  for (let z = -1; z <= 4; z++) W.set(15, 13, z, B.planks!); // window box
  // interior: bed, desk, shelves, rug
  W.fill(24, 13, 3, 25, 13, 5, B.woolAmber!); W.set(24, 14, 5, B.woolWhite!); W.set(25, 14, 5, B.woolWhite!);
  W.fill(21, 13, -1, 23, 13, -1, B.planks!); W.fill(21, 14, -1, 23, 14, -1, B.log!);
  W.fill(25, 13, -1, 25, 16, 0, B.planks!); W.set(25, 15, -1, B.lantern!);
  W.fill(18, 12, 1, 22, 12, 4, B.woolTeal!);
  // trees, lamps, extra houses up the hill
  for (let i = 0; i < 70; i++) {
    const x = Math.round((hash2(i, 1, 9) - 0.5) * 130), z = Math.round(-22 + hash2(i, 2, 9) * 60);
    if ((x > -16 && x < 16 && z > -32 && z < -3) || (x > -14 && x < 8 && z > 2 && z < 18) || (x > -22 && x < -6 && z > -10 && z < 6) || (x > 12 && x < 30 && z > -6 && z < 10) || Math.abs(x - 6) < 5 || Math.abs(x) < 4 && Math.abs(z) < 4) continue;
    let y = 30; while (y > -2 && !W.has(x, y, z)) y--;
    if (y < 3) continue;
    tree(W, x, y + 1, z, i, i % 5 === 0 ? B.blossom! : B.leaves!);
  }
  for (const [x, z] of [[-21, 3], [-4, -4], [13, 7], [-9, -1]]) lamp(W, x!, 13, z!, 3);
  cottage(W, -38, 15, 6, 6, 5, 3, { door: 3, roof: B.roof!, windows: [[1, 0, 'z']] });
  cottage(W, 34, 13, 14, 7, 5, 4, { door: 3, roof: B.roof!, windows: [[1, 0, 'z'], [4, 0, 'z']] });
  // the first block: the build origin is where it lands
  W.U.uBO.value.set(0.5, 12.5, 0.5); W.U.uBS.value = 9; W.U.uBJ.value = 0.9; W.U.uBH.value = 18; W.U.uBD.value = 0.6;
  const terrain = W.build(); scene.add(terrain);
  const terrainBuild = W.build(new THREE.Vector3(), false); scene.add(terrainBuild);

  // sea
  const water = waterMaterial(); const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), water.mat); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.85; scene.add(sea);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0xa08060, 1.0); scene.add(hemi);
  const fill = new THREE.DirectionalLight(0xffc6b0, 1.3); scene.add(fill, fill.target);
  const moonKey = new THREE.PointLight(0x9fb8ff, 0, 14, 1.2); scene.add(moonKey);
  const sun = new THREE.DirectionalLight(0xffd6a0, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2;
  const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 400;
  scene.add(sun, sun.target);
  const roomLamp = new THREE.PointLight(0xffb066, 0, 12, 1.5); roomLamp.position.set(24.5, 15.5, -0.5); scene.add(roomLamp);
  const beam = new THREE.SpotLight(0xffe0b0, 0, 40, 0.5, 0.6, 1.2); beam.position.set(4, 22, 2); beam.target.position.set(21, 12, 2.5); scene.add(beam, beam.target);

  // ---------- characters ----------
  const kit = new BlockChar(KIT); kit.root.position.set(-13.5, 13, 1.8); kit.root.rotation.y = Math.PI * 0.42; scene.add(kit.root);
  const wren = new BlockChar(WREN); wren.root.position.set(19.6, 13, 2.6); wren.root.rotation.y = -Math.PI / 2; scene.add(wren.root);

  // ---------- paper plane + map ----------
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffe9c0, emissiveIntensity: 0.15 });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, -0.35, 0.02, -0.4, 0, -0.06, -0.4, 0, 0, 0.5, 0, -0.06, -0.4, 0.35, 0.02, -0.4, 0, 0, 0.5, 0, -0.06, -0.4, 0, -0.16, -0.35], 3));
  pg.computeVertexNormals();
  const plane = new THREE.Mesh(pg, paperMat); plane.castShadow = true; plane.scale.setScalar(0.9); scene.add(plane);
  const mapTex = mapCanvas();
  const mapMat = new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: mapTex, emissiveIntensity: 0.12 });
  const map = new THREE.Mesh(new THREE.PlaneGeometry(4, 3, 8, 6), mapMat); map.castShadow = true; map.receiveShadow = true; scene.add(map);
  // paper islands that pop up out of the map (built at map scale, positioned on the map)
  const PW = new VoxelWorld();
  const isl: [number, number, number][] = [[-14, 14, 6], [0, -2, 9], [16, 10, 6], [12, -18, 4]];
  isl.forEach(([x, z, r], i) => island(PW, x, 0, z, r, 40 + i, B.paper!, false));
  for (let x = -16; x <= 18; x += 2) { const z = Math.round(Math.sin(x * 0.18) * 8); PW.set(x, 3, z, B.woolRed!); }
  PW.U.uBO.value.set(0, -6, 0); PW.U.uBS.value = 14; PW.U.uBH.value = -9; PW.U.uBD.value = 0.45; PW.U.uBJ.value = 0.5;
  const paperIslands = PW.build(); paperIslands.scale.setScalar(0.085); scene.add(paperIslands);
  // dive portal: a quad lying on the map that shows the next world
  const portal = portalMaterial(new THREE.Color('#fff2c0'));
  const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), portal.mat); portalMesh.visible = false; scene.add(portalMesh);

  // ---------- falling first block + words + particles ----------
  const swarm = new BlockSwarm(4000); scene.add(swarm.mesh);
  const title = new BlockWord('YOU GOT ME', { pos: new THREE.Vector3(0.5, 22.5, -20), scale: 0.5 }, T.gold, { in: 4.9 - 0.08, dur: 1.1, out: 6.2, outDur: 1.3, mode: 'drop', glow: 0.6, depth: 3, edgeTile: T.woolAmber });
  const morning = new BlockWord('EVERY\nMORNING', { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 0.26 }, T.planks, { in: 6.3, dur: 1.5, out: 11.2, outDur: 1.2, mode: 'rise', depth: 2, edgeTile: T.logSide });
  const qMap = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.35, 0, 0));
  const once = new BlockWord('ONE MORE\nTIME', { pos: new THREE.Vector3(22.6, 15.2, 2.4), quat: qMap, scale: 0.075 }, T.woolNavy, { in: 24.19 - 0.06, dur: 1.4, out: 26.6, outDur: 0.8, mode: 'rise', depth: 2, edgeTile: T.paper });
  const dust = new Particles(2500, 'square'); scene.add(dust.points);
  const petals = new Particles(1400, 'petal'); scene.add(petals.points);
  const stars = new Particles(1800, 'square'); scene.add(stars.points);

  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const cam: CamKey[] = [
    { t: LAND, p: [2.9, 14.5, 3.5], l: [0.5, 13.1, 0.5], fov: 40 },
    { t: 3.6, p: [-3.2, 16.0, 7.2], l: [0.5, 14.2, -1.5], fov: 40 },
    { t: 4.9, p: [-1.0, 16.4, 10.0], l: [0.5, 20.5, -20.0], fov: 42 },
    { t: 6.6, p: [1.5, 18.0, 13.0], l: [-3.0, 19.5, -16.0], fov: 44 },
    { t: 8.3, p: [-6.0, 17.5, 10.0], l: [-14.0, 18.5, -2.0], fov: 44 },
    { t: 10.4, p: [-10.4, 14.6, 5.6], l: [-13.3, 14.1, 1.8], fov: 38 },
    { t: 11.5, p: [-11.2, 14.5, 4.6], l: [-13.2, 14.2, 2.0], fov: 36 },
  ];
  const camRoom: CamKey[] = [
    { t: 17.9, p: [15.0, 15.2, 2.6], l: [19.0, 14.6, 2.6], fov: 44 },
    { t: CATCH, p: [16.6, 15.0, 2.0], l: [19.6, 14.5, 2.6], fov: 44 },
    { t: UNFOLD, p: [17.2, 15.4, 4.6], l: [20.6, 14.5, 2.4], fov: 42 },
    { t: 22.5, p: [19.0, 17.6, 4.0], l: [22.6, 14.0, 2.4], fov: 40, ease: 'io' },
    { t: 24.19, p: [21.2, 18.2, 3.6], l: [22.6, 14.0, 2.4], fov: 40 },
    { t: ISLANDS, p: [22.2, 17.0, 3.4], l: [22.6, 14.0, 2.35], fov: 40 },
    { t: 28.6, p: [22.55, 15.9, 2.62], l: [22.6, 13.9, 2.4], fov: 42, ease: 'in' },
    { t: DIVE, p: [22.6, 14.06, 2.42], l: [22.6, 13.0, 2.40], fov: 50 },
  ];
  const tangent = new THREE.Vector3();
  const world: World = {
    name: 'home', scene, t0: 0, t1: DIVE, cam,
    camAt(t: number, s: CamState) {
      if (t < LAND) { // ride down with the falling block, slowly orbiting it
        const y = 13.5 + Math.pow(LAND - t, 2) * 5.8, a = 0.75 + t * 0.22, r = 2.6 + (LAND - t) * 0.5;
        s.p.set(0.5 + Math.cos(a) * r, y + 0.4 + (LAND - t) * 0.3, 0.5 + Math.sin(a) * r); s.l.set(0.5, y - 0.3, 0.5); s.fov = 40; s.roll = 0; return s;
      }
      if (t < PL0) return evalCam(cam, t, s);
      if (t < 17.9) { // chase the plane
        planeAt(t, tmp); planeAt(t + 0.08, tmp2); tangent.subVectors(tmp2, tmp).normalize();
        const k = smooth(PL0, PL0 + 1.0, t);
        const chase = new THREE.Vector3().copy(tmp).addScaledVector(tangent, -3.2).add(new THREE.Vector3(0, 0.9, 0));
        const pre = evalCam(cam, PL0, { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 36, roll: 0 });
        s.p.copy(pre.p).lerp(chase, k); s.l.copy(pre.l).lerp(tmp.clone().addScaledVector(tangent, 2.5), k);
        s.fov = lerp(36, 48, k); s.roll = -tangent.x * 0.05 * k;
        const k2 = smooth(17.1, 17.9, t); // ease into the room camera
        if (k2 > 0) { const r = evalCam(camRoom, 17.9, { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 44, roll: 0 }); s.p.lerp(r.p, k2); s.l.lerp(r.l, k2); s.fov = lerp(s.fov, r.fov, k2); s.roll *= 1 - k2; }
        return s;
      }
      return evalCam(camRoom, t, s);
    },
    portals: [],
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      const dawn = smooth(LAND, 8.5, t);
      const look = lerpLook(VOID, DAWN, dawn);
      sky.set(look, t); sky.follow(camera);
      (scene.fog as THREE.Fog).color.set(look.horizon); (scene.fog as THREE.Fog).near = lerp(30, 70, dawn); (scene.fog as THREE.Fog).far = lerp(90, 240, dawn);
      sun.intensity = lerp(0.3, 3.0, dawn); hemi.intensity = lerp(0.35, 1.05, dawn);
      fill.position.copy(camera.position).add(tmp.set(8, 10, 14)); fill.target.position.copy(camera.position).add(tmp.set(0, -4, -20)); fill.intensity = lerp(0.3, 1.3, dawn);
      moonKey.position.set(3.5, Math.max(13.8, 13.5 + Math.pow(Math.max(0, LAND - t), 2) * 5.8) + 1.5, 3.5); moonKey.intensity = 30 * (1 - smooth(LAND + 0.5, LAND + 3, t));
      sun.position.copy(camera.position).add(tmp.set(-25, 40, -70)); sun.target.position.copy(camera.position).add(tmp.set(0, -6, -12));
      if (t > 17) { sun.position.set(-30, 45, -40); sun.target.position.set(20, 12, 2); }
      water.u.uT.value = t; water.u.uSky.value.set(look.horizon); water.u.uSunDir.value.copy(look.sunDir); sea.visible = dawn > 0.02;
      // world assembles from the landing block
      W.U.uBT.value = t < LAND ? -100 : (t - LAND) * 1.0 + 0.65;
      const built = W.U.uBT.value > 12; terrain.visible = built; terrainBuild.visible = !built;
      // room lights come up as we enter
      const inRoom = smooth(16.6, 18.2, t); roomLamp.intensity = 4 * inRoom; beam.intensity = 60 * inRoom;
      // characters
      kit.pose({ reach: t > 9.2 && t < PL0 ? smooth(9.2, 10.4, t) * 0.7 : 0, headYaw: Math.sin(t * 0.8) * 0.08, headPitch: t < PL0 ? 0.35 : -0.15, bob: Math.sin(t * 2.2) * 0.008 });
      if (t >= PL0 - 0.25 && t < PL0 + 0.5) { const k = smooth(PL0 - 0.25, PL0 + 0.1, t); kit.armR.rotation.x = lerp(-2.6, -0.6, k); }
      if (t > PL0 + 0.5) kit.pose({ wave: smooth(PL0 + 0.6, PL0 + 1.2, t), waveT: t, headPitch: -0.2 });
      const reachW = smooth(17.9, CATCH, t) * (1 - smooth(UNFOLD + 0.8, UNFOLD + 1.6, t));
      wren.pose({ hug: reachW * 0.6, headPitch: t > UNFOLD ? 0.45 : -0.1, headYaw: t > UNFOLD ? -0.5 : 0, bob: Math.sin(t * 2) * 0.008 });
      if (t > UNFOLD + 1.2) wren.root.rotation.y = lerp(-Math.PI / 2, -Math.PI * 0.85, smooth(UNFOLD + 1.2, UNFOLD + 2.4, t));
      // paper plane
      plane.visible = t >= 9.0 && t < UNFOLD + 0.35;
      kit.root.updateMatrixWorld(true); wren.root.updateMatrixWorld(true);
      if (t < PL0) { kit.armR.localToWorld(plane.position.set(0, -0.6, 0.12)); plane.lookAt(tmp.copy(plane.position).add(new THREE.Vector3(1, 0.05, 0.4))); plane.scale.setScalar(0.5 * smooth(9.0, 9.6, t)); }
      else if (t < CATCH) { planeAt(t, plane.position); planeAt(t + 0.05, tmp); plane.lookAt(tmp); plane.rotateZ(Math.sin(t * 2.4) * 0.35); plane.scale.setScalar(0.55); }
      else { wren.armR.localToWorld(plane.position.set(0.18, -0.58, 0.15)); plane.position.y -= 0.1; plane.rotation.set(0.3, -Math.PI / 2, 0); const k = smooth(UNFOLD - 0.2, UNFOLD + 0.35, t); plane.scale.setScalar(0.55 * (1 - k) + 0.001); plane.rotateZ(k * 3); }
      // the plane opens into a map that floats over the desk, then lies flat and grows
      const mk = smooth(UNFOLD, UNFOLD + 0.9, t);
      map.visible = t >= UNFOLD - 0.05;
      const lay = smooth(21.0, 23.2, t);
      map.position.set(lerp(19.2, 22.6, lay), lerp(14.4, 13.9, lay) + Math.sin(t * 2) * 0.03 * (1 - lay), lerp(2.6, 2.4, lay));
      map.rotation.set(lerp(0, -Math.PI / 2, lay), lerp(-Math.PI / 2, 0, lay), lerp(Math.sin(t * 5) * 0.4 * (1 - mk), 0, lay));
      map.scale.setScalar(Math.max(0.001, lerp(0.15, 1, mk) * lerp(1, 1.25, lay)));
      // paper islands rise out of the map
      paperIslands.visible = t > ISLANDS - 0.5;
      paperIslands.position.set(22.6, 13.92, 2.4);
      PW.U.uBT.value = (t - ISLANDS) * 1.6;
      // dive portal: grows from the X on the map to fill the frame
      const dk = smooth(28.6, DIVE, t);
      portalMesh.visible = t > 28.4;
      if (portalMesh.visible) {
        portalMesh.position.set(22.6 + 0.85, 13.935, 2.4 + 0.25 * 0 - 0.15); portalMesh.rotation.set(-Math.PI / 2, 0, 0);
        portalMesh.scale.setScalar(0.05 + dk * dk * 6);
        portal.u.tPortal.value = env.tex(world, t); portal.u.uRes.value.set(env.W, env.H); portal.u.uEdgeAmt.value = 1.5 * (1 - dk);
      }
      // blocks: the falling first block, words
      swarm.begin();
      if (t < LAND + 0.05) { const y = 12.5 + Math.pow(Math.max(0, LAND - t), 2) * 5.8; swarm.push([0.5, y, 0.5], T.grassSide, 1, new THREE.Euler(0, t * 0.6, 0)); }
      title.emit(swarm, t, 0.05); morning.emit(swarm, t); once.emit(swarm, t);
      swarm.end();
      // particles
      stars.set({ t, c: camera.position, box: [60, 60, 60], vel: [0, 6, 0], a: '#c8d4ff', b: '#ffffff', size: 0.5, opacity: 1 - smooth(LAND, LAND + 2, t), glow: 1.2, px: env.H, swirl: 0.2 });
      dust.set({ t, c: t < 17 ? new THREE.Vector3(-4, 18, 0) : new THREE.Vector3(20, 15, 2), box: t < 17 ? [70, 20, 40] : [10, 5, 8], vel: [0.6, 0.2, 0.1], a: '#ffd9a0', b: '#fff6e0', size: t < 17 ? 0.6 : 0.25, opacity: t < LAND ? 0 : 0.8 * dawn, glow: 1.4, px: env.H });
      petals.set({ t, c: new THREE.Vector3(-4, 18, 2), box: [60, 16, 30], vel: [1.6, -0.6, 0.4], a: '#f7b6cf', b: '#ffe2ec', size: 1.0, opacity: dawn * (1 - inRoom) * 0.95, normal: true, px: env.H, swirl: 1.5 });
      void pulse;
    },
    post(t: number) {
      const inRoom = smooth(16.6, 18.2, t);
      return { exposure: lerp(1.0, 1.05, inRoom), bloom: 0.55, bloomThreshold: 0.85, halation: 0.12, vignette: 0.28, grain: 0.025, flash: pulse(t, LAND, 9) * 0.12 + pulse(t, 4.9, 7) * 0.1 + pulse(t, DIVE - 0.02, 8) * 0.8 };
    },
  };
  const mp = facingPose(world, 8.0, 12, -2.2, 2.2); morning.pose.pos.copy(mp.pos); morning.pose.quat!.copy(mp.quat);
  if (outro) {
    // the last scene: same village at sunrise; the hourglass is a toy on Wren's window box, the plane rests beside it
    const toy = new THREE.Group();
    const goldM = new THREE.MeshStandardMaterial({ color: 0xf2c43c, metalness: 0.6, roughness: 0.35 });
    for (const y of [0.04, 0.86]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), goldM); d.position.y = y; d.castShadow = true; toy.add(d); }
    const prof: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const y = i / 16; const k = Math.abs(y - 0.5) * 2; prof.push(new THREE.Vector2(0.03 + 0.17 * Math.sin(k * Math.PI / 2), 0.08 + y * 0.74)); }
    const glassT = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0 })); toy.add(glassT);
    const sandT = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 16), new THREE.MeshStandardMaterial({ color: 0xe6c070, roughness: 0.9 })); sandT.position.y = 0.18; toy.add(sandT);
    toy.position.set(15.5, 14.0, 1.4); scene.add(toy);
    const camO: CK[] = [
      { t: 140.4, p: [14.75, 14.45, 1.45], l: [15.5, 14.42, 1.4], fov: 52 },
      { t: 143.5, p: [13.4, 15.1, 1.9], l: [16.6, 14.6, 2.0], fov: 46 },
      { t: 148.2, p: [11.4, 15.6, 3.0], l: [17.0, 14.9, 2.1], fov: 42, ease: 'io' },
      { t: 153.7, p: [5.0, 18.5, 7.5], l: [16.0, 15.6, 2.0], fov: 44 },
      { t: 160.0, p: [-5.0, 24.0, 13.0], l: [13.0, 17.0, 0.0], fov: 46 },
    ];
    const stayPose = (() => { const s0 = evalCam(camO, 152.2); const fw = s0.l.clone().sub(s0.p).normalize(); const pos = s0.p.clone().addScaledVector(fw, 9).add(new THREE.Vector3(0, 2.2, 0)); const m = new THREE.Matrix4().lookAt(pos, s0.p, new THREE.Vector3(0, 1, 0)); return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)) }; })();
    const stay = new BlockWord('STAY', { pos: stayPose.pos, quat: stayPose.quat, scale: 0.13 }, T.glow, { in: 151.32 - 0.05, dur: 1.2, mode: 'rise', glow: 0.8, depth: 2, edgeTile: T.gold });
    const baseUpdate = world.update;
    world.name = 'outro'; world.t0 = 140.4; world.t1 = 160.5;
    world.camAt = (t: number, s: CamState) => evalCam(camO, t, s);
    world.update = (t: number, camera: THREE.PerspectiveCamera, env: Env) => {
      baseUpdate(16.0, camera, env);
      sky.u.uT.value = t; water.u.uT.value = t; petals.u.uT.value = t; dust.u.uT.value = t;
      petals.set({ t, c: new THREE.Vector3(12, 18, 2), box: [40, 14, 24], vel: [1.2, -0.5, 0.3], a: '#f7b6cf', b: '#ffe2ec', size: 0.8, opacity: 0.9, normal: true, px: env.H, swirl: 1.4 });
      roomLamp.intensity = 3; beam.intensity = 50;
      map.visible = false; paperIslands.visible = false; portalMesh.visible = false;
      plane.visible = true; plane.scale.setScalar(0.42); plane.position.set(15.5, 14.06, 2.7); plane.rotation.set(0, 0.6, 0);
      wren.root.position.set(16.9, 13, 1.1); wren.root.rotation.y = -Math.PI / 2;
      kit.root.position.set(16.9, 13, 3.0); kit.root.rotation.y = -Math.PI / 2;
      const turn = smooth(150.0, 151.6, t), hold = smooth(153.0, 155.0, t);
      wren.pose({ headPitch: 0.15, headYaw: -0.55 * turn, bob: Math.sin(t * 2) * 0.006, hug: hold * 0.35 });
      kit.pose({ headPitch: 0.15, headYaw: 0.5 * smooth(150.6, 152.0, t), bob: Math.sin(t * 2 + 1) * 0.006, hug: hold * 0.35 });
      kit.root.position.z = lerp(3.0, 2.3, hold); wren.root.position.z = lerp(1.1, 1.75, hold);
      sandT.scale.setScalar(1 - smooth(140.4, 160, t) * 0.5);
      swarm.begin(); stay.emit(swarm, t, 0.03); swarm.end();
    };
    world.post = (t: number) => ({ exposure: 1.08, bloom: 0.6, bloomThreshold: 0.82, halation: 0.15, vignette: 0.3, grain: 0.025, fade: smooth(158.4, 160.0, t), flash: pulse(t, 140.4, 6) * 0.3 });
  }
  return world;
}
