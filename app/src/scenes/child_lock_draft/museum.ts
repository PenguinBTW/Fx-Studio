// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Presentation test T2: THE MUSEUM OF YOU, AFTER CLOSING (see visual_plan_museum.md).
// A grand night museum running a permanent exhibition of your body. You (the wooden mannequin) are the only
// visitor: you may look at everything and touch nothing, except one exhibit. Every word is a brass plaque or
// a painted sign in the world. Shots are cut on absolute VO times passed in params.K (from vo_alignment).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, seg, easeOut, easeIn, handheld, aim, enableShadows, woodMat, shadows, remap, canvasTex, fontCss, panelEnv, surface, type V3 } from '../child_lock_lab/lib/kit';

const X = { heart: -6, keys: -3, adr: 0, lock: 3, breath: 6, door: 9.6 };
const PZ = -1.25; // plinth row
type K = Record<string, number>;

interface S {
  heart: THREE.Group; crank: THREE.Group; keysLid: THREE.Mesh; liquid: THREE.Mesh; bellowsTop: THREE.Group; bellowsBot: THREE.Group; leather: THREE.Mesh;
  lever: THREE.Group; spring: THREE.Mesh; lights: THREE.SpotLight[]; torch: THREE.SpotLight; doorGlow: THREE.PointLight; doorWin: THREE.MeshBasicMaterial;
}
const ST = new WeakMap<SceneContext, S>();

const brassMat = () => new THREE.MeshStandardMaterial({ color: 0xb8913f, metalness: 1, roughness: 0.32 });
function plaque(title: string, lines: string[], w = 0.46, h = 0.2) {
  const tex = canvasTex(1024, Math.round((1024 * h) / w), (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#c9a35a'); g.addColorStop(0.5, '#e2c27c'); g.addColorStop(1, '#a8823e');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(60,40,10,0.7)'; c.lineWidth = 6; c.strokeRect(14, 14, W - 28, H - 28);
    c.fillStyle = '#2a1c08'; c.textAlign = 'center';
    c.font = fontCss('Cormorant-600', Math.round(H * 0.26)); (c as unknown as { letterSpacing: string }).letterSpacing = '6px'; c.fillText(title, W / 2, H * 0.36);
    (c as unknown as { letterSpacing: string }).letterSpacing = '0px';
    c.font = fontCss('CormorantItalic-600', Math.round(H * 0.15));
    lines.forEach((l, i) => c.fillText(l, W / 2, H * (0.6 + i * 0.18)));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.85, roughness: 0.35 }));
  return m;
}

export default defineScene({
  id: 'museum',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },
  setup(ctx: SceneContext) {
    const r = ctx.renderer; enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera; cam.near = 0.02; cam.far = 60;
    s.background = new THREE.Color(0.006, 0.008, 0.012);
    s.fog = new THREE.FogExp2(new THREE.Color(0.01, 0.012, 0.018), 0.045);
    s.environment = panelEnv(r, [{ pos: [0, 4, 0], size: [6, 1], color: kelvin(3000), intensity: 0.35 }], new THREE.Color(0.01, 0.012, 0.02), new THREE.Color(0.01, 0.008, 0.006));
    s.environmentIntensity = 0.6;
    // marble floor (polished), dark teal walls with a wainscot, coffered ceiling darkness
    const marble = surface(new THREE.MeshPhysicalMaterial({ color: 0xd8d2c8, roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.08 }), { key: 'muMarble', body: `float v = clfbm(P * vec3(1.6, 1.6, 1.6)); float vein = smoothstep(0.47, 0.5, abs(fract(P.x * 0.35 + v * 1.3) - 0.5)); float tile = step(0.985, max(fract(P.x * 0.5), fract(P.z * 0.5))); tint = vec3(0.92 - 0.25 * (1.0 - vein) * 0.3 - 0.4 * tile); rough = 0.06 * tile;` });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), marble); floor.rotation.x = -Math.PI / 2; floor.position.x = 2; floor.receiveShadow = true; s.add(floor);
    const paint = new THREE.MeshStandardMaterial({ color: 0x1d3a3a, roughness: 0.85 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), paint); wall.position.set(2, 3, -2.0); wall.receiveShadow = true; s.add(wall);
    const wains = new THREE.Mesh(new THREE.BoxGeometry(40, 1.0, 0.04), woodMat(new THREE.Color(0.28, 0.16, 0.09), 'muWains')); wains.position.set(2, 0.5, -1.97); s.add(wains);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.05, 0.07), brassMat()); rail.position.set(2, 1.02, -1.95); s.add(rail);
    for (let i = -4; i <= 6; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 6, 32), marble); col.position.set(i * 3 - 1.5, 3, -1.75); col.castShadow = true; s.add(col); }
    // museum banner painted on the wall
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.55), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 268, (c, W, H) => { c.fillStyle = '#1d3a3a'; c.fillRect(0, 0, W, H); c.fillStyle = '#d9c38d'; c.textAlign = 'center'; c.font = fontCss('Cormorant-600', 150); (c as unknown as { letterSpacing: string }).letterSpacing = '30px'; c.fillText('THE MUSEUM OF YOU', W / 2, H * 0.72); }), roughness: 0.8 }));
    banner.position.set(0, 3.3, -1.98); s.add(banner);
    // plinths + vitrines
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.55 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdfeee8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 2.5, clearcoat: 1, depthWrite: false });
    const edgeMat = brassMat();
    const caseEdges = (x: number, y: number) => { const e = 0.75 / 2; for (const [dx, dz] of [[-e, -e], [e, -e], [-e, e], [e, e]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.75, 0.014), edgeMat); b.position.set(x + dx, y, PZ + dz); s.add(b); } for (const yy of [y - e, y + e]) for (const [dx, dz, w, d] of [[0, -e, 0.75, 0.014], [0, e, 0.75, 0.014], [-e, 0, 0.014, 0.75], [e, 0, 0.014, 0.75]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w!, 0.014, d!), edgeMat); b.position.set(x + dx!, yy, PZ + dz!); s.add(b); } };
    const lights: THREE.SpotLight[] = [];
    const exhibit = (x: number, title: string, lines: string[], glass = true) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.85), plinthMat); p.position.set(x, 0.5, PZ); p.castShadow = p.receiveShadow = true; s.add(p);
      if (glass) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), glassMat); g.position.set(x, 1.38, PZ); g.renderOrder = 2; s.add(g); caseEdges(x, 1.38); }
      const pl = plaque(title, lines); pl.position.set(x, 0.72, PZ + 0.431); pl.rotation.x = -0.12; s.add(pl);
      const L = new THREE.SpotLight(kelvin(3000), 9, 7, 0.32, 0.55, 1.4); L.position.set(x + 0.2, 3.6, PZ + 1.0); L.target.position.set(x, 1.2, PZ); s.add(L, L.target); lights.push(L);
    };
    exhibit(X.heart, 'MANUAL HEART', ['Hand-cranked model.', 'Discontinued.']);
    exhibit(X.keys, 'THE KEYS', ['Full manual control.', 'Not for visitors.']);
    exhibit(X.adr, 'ADRENALINE', ['Emergency supply.', 'Six hours. One dose.']);
    exhibit(X.lock, 'THE LOCK', ['Not a flaw. An answer to:', 'what if the mind is unreliable?']);
    exhibit(X.breath, 'BREATHING', ['Automatic.', 'Since before you arrived.']);
    lights.slice(0, 5).forEach((L, i) => { if (i % 2 === 0 || i === 3) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); } });
    // heart + crank
    const heart = new THREE.Group();
    const red = new THREE.MeshPhysicalMaterial({ color: 0x8a1416, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
    const lobeA = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), red); lobeA.position.set(-0.06, 0.05, 0); heart.add(lobeA);
    const lobeB = lobeA.clone(); lobeB.position.x = 0.06; heart.add(lobeB);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 32), red); tip.rotation.z = Math.PI; tip.position.y = -0.1; heart.add(tip);
    const aorta = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 12, 24, Math.PI), red); aorta.position.set(0.02, 0.15, 0); heart.add(aorta);
    heart.position.set(X.heart, 1.45, PZ); heart.traverse((o) => (o.castShadow = true)); s.add(heart);
    const crank = new THREE.Group();
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12), brassMat()); axle.rotation.x = Math.PI / 2; axle.position.z = 0.25; crank.add(axle);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.02), brassMat()); arm.position.set(0.08, 0, 0.5); crank.add(arm);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 12), woodMat(new THREE.Color(0.2, 0.1, 0.05), 'muKnob')); knob.rotation.x = Math.PI / 2; knob.position.set(0.16, 0, 0.53); crank.add(knob);
    crank.position.set(X.heart, 1.42, PZ); s.add(crank);
    // keys on velvet, under a liftable lid
    const velvet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.3), new THREE.MeshPhysicalMaterial({ color: 0x5a0a12, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0.9, 0.3, 0.35) })); velvet.position.set(X.keys, 1.03, PZ); s.add(velvet);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 12, 40), brassMat()); ring.rotation.x = Math.PI / 2; ring.position.set(X.keys - 0.05, 1.065, PZ); s.add(ring);
    for (let i = 0; i < 3; i++) {
      const k = new THREE.Group(); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 10, 24), brassMat()); bow.rotation.x = Math.PI / 2; k.add(bow);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.006, 0.012), brassMat()); sh.position.x = 0.085; k.add(sh);
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.03), brassMat()); bit.position.set(0.13, 0, 0.015); k.add(bit);
      k.position.set(X.keys + 0.0 + i * 0.01, 1.065, PZ - 0.06 + i * 0.06); k.rotation.y = -0.3 + i * 0.3; s.add(k);
    }
    const keysLid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), glassMat); keysLid.position.set(X.keys, 1.38, PZ); keysLid.visible = false; s.add(keysLid);
    // adrenaline flask
    const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe8f4f0, roughness: 0.04, transparent: true, opacity: 0.22, envMapIntensity: 3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); flask.position.set(X.adr, 1.27, PZ); flask.renderOrder = 3; s.add(flask);
    const neck = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 10, 40), brassMat()); neck.rotation.x = Math.PI / 2; neck.position.set(X.adr, 1.52, PZ); s.add(neck);
    const flabel = plaque('ADRENALINE', ['6 HRS'], 0.16, 0.08); flabel.position.set(X.adr, 1.3, PZ + 0.112); s.add(flabel);
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 1, 40), new THREE.MeshPhysicalMaterial({ color: 0xffa21a, roughness: 0.08, emissive: new THREE.Color(0.9, 0.35, 0.02), emissiveIntensity: 0.8, clearcoat: 1 })); liquid.geometry.translate(0, 0.5, 0); liquid.position.set(X.adr, 1.03, PZ); s.add(liquid);
    // the lock exhibit
    const lockB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.09), brassMat()); lockB.position.set(X.lock, 1.25, PZ); lockB.castShadow = true; s.add(lockB);
    const shk = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 16, 40, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9a9aa0, metalness: 1, roughness: 0.25 })); shk.position.set(X.lock, 1.37, PZ); s.add(shk);
    // bellows (breathing) + the PLEASE TRY lever outside the glass
    const wood = woodMat(new THREE.Color(0.42, 0.25, 0.13), 'muBellows');
    const bellowsTop = new THREE.Group(); const bt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.3), wood); bt.position.x = 0.22; bellowsTop.add(bt);
    const bellowsBot = new THREE.Group(); const bb = bt.clone(); bellowsBot.add(bb);
    [bellowsTop, bellowsBot].forEach((g) => { g.position.set(X.breath - 0.2, 1.3, PZ); s.add(g); });
    const leather = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 6, 1), new THREE.MeshStandardMaterial({ color: 0x4a2a16, roughness: 0.9 })); leather.rotation.z = Math.PI / 2; leather.position.set(X.breath + 0.02, 1.3, PZ); s.add(leather);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 20), brassMat()); nozzle.rotation.z = Math.PI / 2; nozzle.position.set(X.breath - 0.29, 1.3, PZ); s.add(nozzle);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.95, 24), brassMat()); stand.position.set(X.breath + 0.95, 0.475, PZ + 0.55); s.add(stand);
    const lever = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 12), brassMat()); rod.position.y = 0.21; lever.add(rod);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.2, clearcoat: 1 })); ball.position.y = 0.44; lever.add(ball);
    lever.position.set(X.breath + 0.95, 0.97, PZ + 0.55); lever.traverse((o) => (o.castShadow = true)); s.add(lever);
    const helix = new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.55) * 0.03, i / 119, Math.sin(i * 0.55) * 0.03)));
    const spring = new THREE.Mesh(new THREE.TubeGeometry(helix, 400, 0.005, 6), new THREE.MeshStandardMaterial({ color: 0xc8c8cc, metalness: 1, roughness: 0.25 }));
    spring.position.set(X.breath + 0.95 + 0.06, 0.97, PZ + 0.55); spring.rotation.z = -0.9; spring.scale.set(1, 0.26, 1); s.add(spring);
    const sign = plaque('PLEASE TRY', ['The only exhibit', 'you may touch.'], 0.34, 0.15); sign.position.set(X.breath + 0.95, 0.75, PZ + 0.62); sign.rotation.x = -0.25; s.add(sign);
    const L6 = new THREE.SpotLight(kelvin(3200), 10, 6, 0.28, 0.6, 1.4); L6.position.set(X.breath + 1.2, 3.4, PZ + 1.8); L6.target.position.set(X.breath + 0.95, 1.0, PZ + 0.55); L6.castShadow = true; L6.shadow.mapSize.set(1024, 1024); s.add(L6, L6.target); lights.push(L6);
    // STAFF ONLY · MACHINE ROOM door with a glowing window
    const door = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.06), woodMat(new THREE.Color(0.3, 0.17, 0.1), 'muDoor')); leaf.position.y = 1.1; door.add(leaf);
    const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), winMat); win.position.set(0, 1.65, 0.035); door.add(win);
    const dsign = plaque('STAFF ONLY', ['Machine room.', 'No visitors, ever.'], 0.5, 0.2); dsign.position.set(0, 1.2, 0.04); door.add(dsign);
    const hasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.04), brassMat()); hasp.position.set(-0.38, 1.0, 0.06); door.add(hasp);
    door.position.set(X.door, 0, -1.95); s.add(door);
    const doorGlow = new THREE.PointLight(kelvin(1900), 1.2, 3, 2); doorGlow.position.set(X.door, 1.65, -1.6); s.add(doorGlow);
    // the guard's torch
    const torch = new THREE.SpotLight(kelvin(5200), 0, 14, 0.22, 0.4, 1.2); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); s.add(torch, torch.target);
    // bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), woodMat(new THREE.Color(0.3, 0.18, 0.1), 'muBench')); bench.position.set(1.5, 0.45, 0.8); bench.castShadow = bench.receiveShadow = true; s.add(bench);
    for (const dx of [-0.7, 0.7]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), brassMat()); lg.position.set(1.5 + dx, 0.225, 0.8); s.add(lg); }
    s.add(new THREE.HemisphereLight(new THREE.Color(0.12, 0.16, 0.22), new THREE.Color(0.05, 0.04, 0.03), 0.18));
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.68, 0.47, 0.28), 'muWood'), Joint: woodMat(new THREE.Color(0.42, 0.27, 0.15), 'muJoint') });
    shadows(man.root, true, true);
    ST.set(ctx, { heart, crank, keysLid, liquid, bellowsTop, bellowsBot, leather, lever, spring, lights, torch, doorGlow, doorWin: winMat });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const T = f.t, st = ST.get(ctx)!;
    const k = ctx.sceneCtx.params.K as K;
    const man = ctx.asset('man');
    const P = (n: string) => man.part(n);
    const reset = () => { ['thigh_L', 'thigh_R', 'shin_L', 'shin_R', 'upperarm_L', 'upperarm_R', 'forearm_L', 'forearm_R', 'torso', 'head', 'pelvis'].forEach((n) => P(n).rotation.set(0, 0, 0)); man.root.rotation.set(0, 0, 0); };
    reset();
    // default exhibit states
    let crankRate = 1.2, heartBeat = 1.1, liquidLvl = 0.42, lightsOn = 5, breathe = 1, leverPull = 0;
    // visitor placement + pose per shot
    const shot = T < k.doorBetween ? 1 : T < k.s10 ? 2 : T < k.imagine ? 3 : T < k.pulled ? 4 : T < k.floorboard ? 5 : T < k.evenIf ? 6 : T < k.lockIsnt ? 7 : T < k.remember ? 8 : T < k.takeOver ? 9 : T < k.snap ? 10 : T < k.door ? 11 : 12;
    man.root.position.set(X.heart + 0.25, 0, PZ + 1.15); man.root.rotation.y = Math.PI;
    if (shot === 5) {
      const lt = T - k.pulled, d = k.floorboard - k.pulled;
      const absorb = seg(lt, 0.8, d - 1.8), fall = easeIn(T, k.floor - 0.4, k.floor + 0.25, 2);
      man.root.position.set(X.heart + 0.2, 0, PZ + 0.95); man.root.rotation.y = Math.PI - 0.2 + 0.9 * absorb;
      P('upperarm_R').rotation.x = -1.3 * (1 - absorb) - 0.3; P('forearm_R').rotation.x = -0.6 - 0.4 * Math.sin(T * 7) * (1 - absorb);
      P('head').rotation.y = 0.6 * absorb; P('upperarm_L').rotation.x = -0.6 * absorb * (0.5 + 0.5 * Math.sin(T * 3));
      man.root.rotation.x = -1.35 * fall; man.root.position.y = 0.12 * fall;
      crankRate = 6 * (1 - absorb); heartBeat = 1.1 * (1 - 0.8 * fall);
    }
    if (shot === 6) { const pour = easeIn(T, k.adrenaline - 0.2, k.adrenaline + 0.5, 2); liquidLvl = 0.42 * (1 - 0.95 * pour); man.root.position.set(X.adr - 0.9, 0, 0.3); man.root.rotation.y = Math.PI * 0.75; P('upperarm_L').rotation.x = -2.6 * seg(T, k.floorboard + 0.6, k.floorboard + 0.9); P('upperarm_R').rotation.x = -2.4 * seg(T, k.floorboard + 0.6, k.floorboard + 0.9); }
    if (shot === 7) {
      const doze = seg(T, k.evenIf, k.evenIf + 3);
      man.root.position.set(1.5, 0.02, 0.85); man.root.rotation.y = Math.PI;
      P('thigh_L').rotation.x = -1.5; P('thigh_R').rotation.x = -1.5; P('shin_L').rotation.x = 1.5; P('shin_R').rotation.x = 1.5; man.root.position.y = -0.47;
      P('head').rotation.x = 0.55 * doze; P('torso').rotation.x = 0.2 * doze; P('upperarm_L').rotation.x = -0.4; P('upperarm_R').rotation.x = -0.4;
      lightsOn = 5 - 5 * seg(T, k.quietly - 2.4, k.quietly + 0.3);
    }
    if (shot >= 9) { man.root.position.set(X.breath + 1.45, 0, PZ + 0.95); man.root.rotation.y = Math.PI + 0.9; }
    if (shot === 10) { const grab = seg(T, k.takeOver, k.takeOver + 0.8); leverPull = grab; breathe = 1 - grab; P('upperarm_R').rotation.x = -1.2 * grab; P('forearm_R').rotation.x = -0.4 * grab; man.root.position.x += 0.004 * Math.sin(T * 40) * seg(T, k.snap - 3, k.snap); }
    if (shot === 11) { const back = easeOut(T, k.snap + 0.25, k.snap + 0.4, 3); leverPull = 1 - back; breathe = back ? 1 + 1.5 * Math.exp(-(T - k.snap - 0.4) * 1.5) : 0; P('upperarm_R').rotation.x = -1.2 * (1 - back); man.root.rotation.x = 0.06 * back * Math.exp(-(T - k.snap) * 3); }
    if (shot === 12) { breathe = 1; }
    if (shot <= 2) { man.root.position.set(X.lock + 0.1, 0, PZ + 1.0); man.root.rotation.y = Math.PI; P('head').rotation.x = 0.15; }
    if (shot === 3 || shot === 4 || shot === 8) { man.root.position.set(X.keys + 0.1, 0, PZ + 1.2); man.root.rotation.y = Math.PI; }
    if (shot === 8) man.root.position.set(X.lock - 0.95, 0, PZ + 1.0);
    // exhibits
    st.crank.rotation.z = -T * crankRate;
    const beat = Math.pow(Math.max(0, Math.sin(T * Math.PI * 2 * heartBeat * 0.5)), 6);
    st.heart.scale.setScalar(1 + 0.06 * beat * (heartBeat > 0.3 ? 1 : 0.3));
    st.heart.position.y = 1.45 - 0.08 * (heartBeat < 0.4 ? 1 - heartBeat / 0.4 : 0);
    st.keysLid.visible = shot === 4; st.keysLid.position.y = 1.38 + 0.55 * easeOut(T, k.imagine + 0.6, k.imagine + 2.2, 2.2);
    st.liquid.scale.y = Math.max(0.01, liquidLvl);
    const bph = T * 1.6, open = 0.5 + 0.5 * Math.sin(bph);
    const amp = shot === 10 ? 0.15 + 0.85 * (1 - leverPull) : 1;
    const ang = 0.08 + 0.22 * open * amp * Math.min(1.6, breathe);
    st.bellowsTop.rotation.z = ang; st.bellowsBot.rotation.z = -ang; st.leather.scale.set(1, 1, 0.5 + 1.8 * ang);
    st.lever.rotation.x = -1.0 * leverPull; st.spring.scale.y = 0.26 + 0.2 * leverPull;
    st.lights.forEach((L, i) => { L.intensity = (i < 5 ? 9 : 10) * THREE.MathUtils.clamp(lightsOn - (4 - Math.min(i, 4)), 0, 1) * (shot === 8 ? 0.3 + 0.7 * easeOut(T, k.lockIsnt, k.lockIsnt + 1.4, 2) : 1); });
    st.doorGlow.intensity = 1.2 * (0.85 + 0.15 * Math.sin(T * 13) * Math.sin(T * 5.3)); st.doorWin.color.setRGB(2.4 * st.doorGlow.intensity, 1.1 * st.doorGlow.intensity, 0.3);
    // the guard's torch sweeps the dark hall in shot 3
    const tq = seg(T, k.s10, k.imagine);
    st.torch.intensity = shot === 3 ? 40 : 0;
    st.torch.position.set(-9 + 6 * tq, 1.7, 3.5); st.torch.target.position.set(-6 + 10 * tq, 0.6, -1.4);
    if (shot === 3) st.lights.forEach((L) => (L.intensity *= 0.15));
    // cameras
    const hh = handheld(T, 0.004, 0.3);
    let p: V3, t: V3, lens: number, ap = 9;
    const u = (a: number, b: number) => seg(T, a, b);
    switch (shot) {
      case 1: { const q = u(k.s09, k.doorBetween); p = [X.lock + 1.35, 1.55, PZ + 2.0 - 0.3 * q]; t = [X.lock - 0.15, 1.25, PZ]; lens = 36; break; }
      case 2: { const q = u(k.doorBetween, k.s10); p = [X.door + 0.15, 1.45, 0.9 - 0.35 * q]; t = [X.door, 1.4, -1.95]; lens = 40; break; }
      case 3: { const q = u(k.s10, k.imagine); p = [-1.5 + 1.5 * q, 1.7, 4.2]; t = [-4 + 3 * q, 1.0, -1.4]; lens = 26; ap = 14; break; }
      case 4: { const q = u(k.imagine, k.pulled); p = [X.keys + 0.35, 1.5, PZ + 0.95 - 0.25 * q]; t = [X.keys, 1.07, PZ]; lens = 45; ap = 6; break; }
      case 5: { const q = u(k.pulled, k.floorboard); p = [X.heart - 1.3, 1.4, PZ + 2.3 - 0.3 * q]; t = [X.heart + 0.1, 1.05, PZ + 0.6]; lens = 34; break; }
      case 6: { const q = u(k.floorboard, k.evenIf); p = [X.adr + 0.25, 1.4, PZ + 0.8 - 0.15 * q]; t = [X.adr, 1.2, PZ]; lens = 48; ap = 6; break; }
      case 7: { const q = u(k.evenIf, k.lockIsnt); p = [1.5 + 4.2, 1.2, 3.6 + 0.3 * q]; t = [-1.0, 1.0, -0.8]; lens = 28; ap = 14; break; }
      case 8: { const q = easeOut(T, k.lockIsnt + 2.2, k.remember - 0.6, 2); p = [X.lock + 0.04, 0.78 + 0.55 * q, PZ + 1.05 + 0.25 * q]; t = [X.lock, 0.72 + 0.55 * q, PZ + 0.43 - 0.43 * q]; lens = 50; ap = 5; break; }
      case 9: { const q = u(k.remember, k.takeOver); p = [X.breath - 0.6, 1.55, PZ + 1.3 - 0.3 * q]; t = [X.breath, 1.3, PZ]; lens = 42; break; }
      case 10: { const q = u(k.takeOver, k.snap); p = [X.breath + 0.2, 1.45, PZ + 2.5 - 0.3 * q]; t = [X.breath + 1.0, 1.05, PZ + 0.6]; lens = 34; break; }
      case 11: { p = [X.breath + 0.45, 1.2, PZ + 1.25]; t = [X.breath + 0.98, 1.08, PZ + 0.55]; lens = 45; ap = 6; break; }
      default: { const q = u(k.door, k.end); p = [X.breath + 2.5 - 1.5 * q, 1.9 + 0.4 * q, 3.0 + 3.0 * q]; t = [X.breath - 1.0 - 2.0 * q, 1.0, -1.2]; lens = 30; ap = 14; }
    }
    aim(ctx, f, [p[0] + hh[0], p[1] + hh[1], p[2] + hh[2]], t, lens);
    ctx.flush(out, true);
    const fd = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]);
    return { bloom: 0.35, bloomThreshold: 0.85, halation: 0.35, grain: 0.05, vignette: 0.5, ca: 0.2, toneMap: 'agx', exposure: 1.2, depthFocusDist: fd, depthAperture: ap, depthDof: { enabled: true, near: 0.02, far: 60, maxRadius: 16, blades: 7 }, grade: { lift: [0.004, 0.006, 0.01], gamma: 1.0, gain: [1.05, 1.0, 0.94], saturation: 0.95 } };
  },
});
