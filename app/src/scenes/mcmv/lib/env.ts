// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Environment pieces: gradient sky dome with square pixel sun/moon + stars, blocky cloud layer, closed-form particle
// fields (petals, sparkles, fireflies, snow, bubbles), stylised water, pixel fireworks.
import * as THREE from 'three';

export interface SkyLook { top: string; mid: string; horizon: string; sun: string; sunDir: THREE.Vector3; sunSize: number; stars: number; moon?: boolean }
export class Sky {
  readonly mesh: THREE.Mesh;
  readonly u = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 0.3, -1) }, uSunSize: { value: 0.06 }, uStars: { value: 0 }, uMoon: { value: 0 }, uT: { value: 0 },
  };
  constructor(radius = 600) {
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 uTop,uMid,uHor,uSun; uniform vec3 uSunDir; uniform float uSunSize,uStars,uMoon,uT; varying vec3 vD;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        void main(){
          vec3 d = normalize(vD); float y = d.y;
          vec3 c = y > 0.18 ? mix(uMid, uTop, smoothstep(0.18, 0.75, y)) : mix(uHor, uMid, smoothstep(-0.05, 0.18, y));
          // square pixel sun / moon (box in the sun's tangent frame)
          vec3 s = normalize(uSunDir); vec3 r = normalize(cross(vec3(0.,1.,0.), s) + vec3(1e-3, 0., 1e-3)); vec3 u = cross(s, r);
          float ds = dot(d, s); vec2 q = vec2(dot(d, r), dot(d, u)) / max(ds, 0.001);
          float box = step(max(abs(q.x), abs(q.y)), uSunSize) * step(0.0, ds);
          float glow = uSunSize > 0.0 ? exp(-length(q) / (uSunSize * 3.0)) * step(0.0, ds) : 0.0;
          vec3 sunc = uSun;
          if (uMoon > 0.5) { vec2 cell = floor((q / uSunSize) * 4.0); float crater = step(0.72, h21(cell + 3.0)); sunc *= 1.0 - crater * 0.25; }
          c += uSun * glow * 0.35 + sunc * box * 2.2;
          // stars: grid hash on the direction, twinkle
          vec2 sp = vec2(atan(d.z, d.x), asin(clamp(y, -1., 1.))) * 180.0;
          vec2 cell = floor(sp); float h = h21(cell);
          float star = step(0.985, h) * smoothstep(0.55, 0.0, length(fract(sp) - 0.5)) * (0.6 + 0.4 * sin(uT * 2.0 + h * 50.0));
          c += vec3(1.0, 0.95, 0.9) * star * uStars * smoothstep(0.0, 0.25, y) * 1.6;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  set(L: SkyLook, t: number) {
    this.u.uTop.value.set(L.top); this.u.uMid.value.set(L.mid); this.u.uHor.value.set(L.horizon); this.u.uSun.value.set(L.sun);
    this.u.uSunDir.value.copy(L.sunDir).normalize(); this.u.uSunSize.value = L.sunSize; this.u.uStars.value = L.stars; this.u.uMoon.value = L.moon ? 1 : 0; this.u.uT.value = t;
  }
  follow(cam: THREE.Camera) { this.mesh.position.copy(cam.position); }
}
export function lerpLook(a: SkyLook, b: SkyLook, k: number): SkyLook {
  const c = (x: string, y: string) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
  return { top: c(a.top, b.top), mid: c(a.mid, b.mid), horizon: c(a.horizon, b.horizon), sun: c(a.sun, b.sun), sunDir: a.sunDir.clone().lerp(b.sunDir, k), sunSize: a.sunSize + (b.sunSize - a.sunSize) * k, stars: a.stars + (b.stars - a.stars) * k, moon: k < 0.5 ? a.moon : b.moon };
}

/** Flat blocky clouds (instanced boxes) drifting on x. */
export class Clouds {
  readonly mesh: THREE.InstancedMesh;
  private base: { x: number; z: number; w: number; d: number }[] = [];
  constructor(n = 220, spread = 500, readonly y = 60, seed = 7) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.08, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n);
    let a = seed;
    const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) this.base.push({ x: (r() - 0.5) * spread, z: (r() - 0.5) * spread, w: 8 + r() * 26, d: 6 + r() * 18 });
    this.mesh.frustumCulled = false;
  }
  update(t: number, speed = 1.2, color?: THREE.Color) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    this.base.forEach((b, i) => {
      const x = ((b.x + t * speed + 250) % 500 + 500) % 500 - 250;
      m.compose(new THREE.Vector3(x, this.y, b.z), q, new THREE.Vector3(b.w, 3.5, b.d));
      this.mesh.setMatrixAt(i, m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (color) { const m = this.mesh.material as THREE.MeshStandardMaterial; m.color.copy(color); m.emissive.copy(color); }
  }
}

/** Closed-form particle field: square sprites (petals, sparkles, fireflies, snow, bubbles) in a box around a centre. */
export class Particles {
  readonly points: THREE.Points;
  readonly u = { uT: { value: 0 }, uSize: { value: 1 }, uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() }, uVel: { value: new THREE.Vector3(0, -1, 0) }, uBox: { value: new THREE.Vector3(40, 20, 40) }, uC: { value: new THREE.Vector3() }, uSwirl: { value: 1 }, uOpacity: { value: 1 }, uGlow: { value: 1 }, uPx: { value: 1080 } };
  constructor(n = 3000, kind: 'square' | 'petal' | 'round' = 'square') {
    const g = new THREE.BufferGeometry();
    const seed = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) seed[i] = Math.abs(Math.sin(i * 12.9898 + 7.1) * 43758.5453) % 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
    const shape = kind === 'round' ? 'float m = 1.0 - smoothstep(0.3, 0.5, length(pc));' : kind === 'petal' ? 'float m = step(abs(pc.x) + abs(pc.y) * 0.6, 0.45);' : 'float m = step(max(abs(pc.x), abs(pc.y)), 0.42);';
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aSeed; uniform float uT,uSize,uSwirl,uPx; uniform vec3 uVel,uBox,uC; varying vec4 vS; varying float vRot;
        void main(){ vS = aSeed;
          vec3 p = (aSeed.xyz - 0.5) * uBox + uVel * uT * (0.6 + aSeed.w * 0.8);
          p.x += sin(uT * (0.7 + aSeed.y) + aSeed.z * 30.0) * uSwirl; p.z += cos(uT * (0.5 + aSeed.x) + aSeed.y * 30.0) * uSwirl;
          p = mod(p + uBox * 0.5, uBox) - uBox * 0.5 + uC;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.5 + aSeed.w) * uPx * 0.06 / max(-mv.z, 0.1); vRot = uT * (aSeed.x - 0.5) * 4.0; }`,
      fragmentShader: `uniform vec3 uColA,uColB; uniform float uOpacity,uGlow,uT; varying vec4 vS; varying float vRot;
        void main(){ vec2 pc = gl_PointCoord - 0.5; float c = cos(vRot), s = sin(vRot); pc = mat2(c,-s,s,c) * pc; ${shape}
          float tw = 0.65 + 0.35 * sin(uT * 3.0 + vS.z * 40.0);
          gl_FragColor = vec4(mix(uColA, uColB, vS.y) * uGlow * tw, m * uOpacity); if (gl_FragColor.a < 0.01) discard;
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, mat); this.points.frustumCulled = false;
  }
  set(o: { t: number; c: THREE.Vector3; box: [number, number, number]; vel: [number, number, number]; a: string; b: string; size: number; swirl?: number; opacity?: number; glow?: number; px?: number; normal?: boolean }) {
    const u = this.u; u.uT.value = o.t; u.uC.value.copy(o.c); u.uBox.value.set(...o.box); u.uVel.value.set(...o.vel); u.uColA.value.set(o.a); u.uColB.value.set(o.b);
    u.uSize.value = o.size; u.uSwirl.value = o.swirl ?? 1; u.uOpacity.value = o.opacity ?? 1; u.uGlow.value = o.glow ?? 1; u.uPx.value = o.px ?? 1080;
    (this.points.material as THREE.ShaderMaterial).blending = o.normal ? THREE.NormalBlending : THREE.AdditiveBlending;
    this.points.visible = (o.opacity ?? 1) > 0.001;
  }
}

/** Stylised water: pixel-quantised ripples, fresnel to sky colour, sun glints. */
export function waterMaterial() {
  const u = { uT: { value: 0 }, uDeep: { value: new THREE.Color('#1d4f8f') }, uShallow: { value: new THREE.Color('#3f8fd4') }, uSky: { value: new THREE.Color('#ffd7a8') }, uSunDir: { value: new THREE.Vector3(0, 0.3, -1) }, uSun: { value: new THREE.Color('#fff2c8') } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, fog: false,
    vertexShader: `uniform float uT; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform vec3 uDeep,uShallow,uSky,uSun,uSunDir; varying vec3 vW;
      void main(){ vec2 px = floor(vW.xz * 4.0) / 4.0;
        float w = sin(px.x * 0.9 + uT * 1.3) * 0.5 + sin(px.y * 1.3 - uT * 1.1) * 0.5 + sin((px.x + px.y) * 0.4 + uT * 0.7);
        vec3 n = normalize(vec3(cos(px.x * 0.9 + uT * 1.3) * 0.12, 1.0, cos(px.y * 1.3 - uT) * 0.12));
        vec3 v = normalize(cameraPosition - vW); float fr = pow(1.0 - max(dot(v, n), 0.0), 3.0);
        vec3 c = mix(uDeep, uShallow, 0.5 + 0.15 * w); c = mix(c, uSky, fr * 0.8);
        vec3 h = normalize(normalize(uSunDir) + v); float sp = pow(max(dot(n, h), 0.0), 220.0); c += uSun * sp * 3.0 * step(0.6, fract(w * 3.0 + 0.2));
        gl_FragColor = vec4(c, 0.9);
        #include <colorspace_fragment>
      }`,
  });
  return { mat, u };
}

/** Pixel fireworks: closed-form bursts of glowing cubes, pushed into a BlockSwarm-like callback. */
export function fireworks(t: number, bursts: { t: number; p: THREE.Vector3; tile: number; n?: number; r?: number }[], push: (p: THREE.Vector3, tile: number, s: number) => void) {
  const v = new THREE.Vector3();
  for (const b of bursts) {
    const dt = t - b.t; if (dt < -0.6 || dt > 2.4) continue;
    if (dt < 0) { // rising trail
      for (let i = 0; i < 6; i++) { v.copy(b.p); v.y += dt * 30 - i * 0.6; push(v, b.tile, 0.35 * (1 - i / 6)); }
      continue;
    }
    const n = b.n ?? 60, R = b.r ?? 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, z = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - z * z);
      const e = 1 - Math.exp(-dt * 3.2);
      v.set(Math.cos(a) * rr, z, Math.sin(a) * rr).multiplyScalar(R * e).add(b.p); v.y -= dt * dt * 2.2;
      push(v, b.tile, 0.5 * Math.max(0, 1 - dt / 2.4));
    }
  }
}
