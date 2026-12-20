// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Night sky: indigo zenith -> warm city-glow horizon, crisp square pixel stars that twinkle, a square MC-style pixel
// moon with craters + halo (HDR, blooms), and a layer of flat blocky MC clouds lit by the moon and the city below.
import * as THREE from 'three';

export class NightSky {
  group = new THREE.Group();
  dome: THREE.Mesh;
  clouds: THREE.Mesh;
  u = {
    uTime: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(-0.35, 0.42, -0.84).normalize() },
    uZenith: { value: new THREE.Color(0.006, 0.010, 0.040) },
    uMid: { value: new THREE.Color(0.018, 0.024, 0.085) },
    uHorizon: { value: new THREE.Color(0.075, 0.055, 0.11) },
    uGlow: { value: new THREE.Color(0.20, 0.09, 0.05) },
    uStars: { value: 1 },
    uMoonSize: { value: 0.055 },
    uMoonK: { value: 1 },
    uSat: { value: 1 },
    uDiscCol: { value: new THREE.Color(4.2, 4.3, 4.0) },
    uHalo: { value: new THREE.Color(0.30, 0.34, 0.55) },
  };
  cu = {
    uTime: { value: 0 },
    uMoonDir: this.u.uMoonDir,
    uCity: { value: new THREE.Color(0.10, 0.05, 0.035) },
    uMoonCol: { value: new THREE.Color(0.055, 0.07, 0.13) },
    uCam: { value: new THREE.Vector3() },
  };
  constructor(radius = 4000, cloudY = 240) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: /* glsl */ `varying vec3 vDir; void main() { vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uStars, uMoonSize, uMoonK, uSat; uniform vec3 uMoonDir, uZenith, uMid, uHorizon, uGlow, uDiscCol, uHalo; varying vec3 vDir;
        float h3(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
        float moonPix(vec2 q) { // 16x16 pixel moon disc pattern in [0,1]^2
          vec2 c = floor(q * 16.0);
          float m = 1.0;
          float d = h3(vec3(c, 7.0));
          if (d > 0.82) m = 0.78; if (d > 0.93) m = 0.64;
          vec2 cr1 = c - vec2(4.0, 10.0), cr2 = c - vec2(10.0, 5.0), cr3 = c - vec2(11.0, 11.0);
          if (dot(cr1, cr1) < 4.5) m = 0.62; if (dot(cr2, cr2) < 2.5) m = 0.66; if (dot(cr3, cr3) < 1.5) m = 0.7;
          return m;
        }
        void main() {
          vec3 d = normalize(vDir);
          float y = d.y;
          vec3 col = mix(uMid, uZenith, smoothstep(0.08, 0.75, y));
          col = mix(uHorizon, col, smoothstep(-0.06, 0.22, y));
          col += uGlow * exp(-max(y + 0.02, 0.0) * 9.0) * 0.6;
          col = mix(col, uHorizon * 0.5, smoothstep(0.0, -0.25, y));
          // stars: square pixels on a direction grid
          vec3 g = d * 360.0; vec3 cell = floor(g); float hs = h3(cell);
          if (hs > 0.9935 && y > 0.02) {
            vec3 f = fract(g) - 0.5; float sq = step(max(abs(f.x), max(abs(f.y), abs(f.z))), 0.32);
            float tw = 0.65 + 0.35 * sin(uTime * (2.0 + hs * 9.0) + hs * 50.0);
            float b = (hs - 0.9935) / 0.0065;
            col += vec3(0.85, 0.9, 1.0) * sq * tw * (0.6 + b * 2.4) * uStars * smoothstep(0.02, 0.2, y);
          }
          // moon (square, pixel art) + halo
          vec3 m = normalize(uMoonDir);
          vec3 mu = normalize(cross(m, vec3(0.0, 1.0, 0.0))), mv = cross(mu, m);
          float dm = dot(d, m);
          if (dm > 0.0) {
            vec2 q = vec2(dot(d, mu), dot(d, mv)) / dm / uMoonSize;
            if (abs(q.x) < 1.0 && abs(q.y) < 1.0) col = mix(col, uDiscCol * moonPix(q * 0.5 + 0.5) * uMoonK, 1.0);
            float r = length(q);
            col += uHalo * exp(-r * 0.55) * 0.25 * uMoonK + uHalo * 1.6 * exp(-r * 2.2) * 0.35 * uMoonK;
          }
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(mix(vec3(l), col, uSat), 1.0);
        }`,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10;
    this.group.add(this.dome);
    const cg = new THREE.PlaneGeometry(radius * 1.6, radius * 1.6); cg.rotateX(Math.PI / 2);
    this.clouds = new THREE.Mesh(cg, new THREE.ShaderMaterial({
      uniforms: this.cu, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec3 uCity, uMoonCol, uCam; varying vec3 vW;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 p = vW.xz + vec2(uTime * 1.2, uTime * 0.4);
          vec2 cell = floor(p / 12.0);
          float n = vn(cell * 0.23) * 0.65 + vn(cell * 0.71 + 3.0) * 0.35;
          float a = step(0.56, n);
          float dist = length(vW.xz - uCam.xz);
          a *= smoothstep(2600.0, 900.0, dist);
          vec3 col = uMoonCol * (0.8 + 0.4 * vn(cell * 1.7)) + uCity * smoothstep(1800.0, 200.0, dist);
          gl_FragColor = vec4(col, a * 0.6);
        }`,
    }));
    this.clouds.position.y = cloudY; this.clouds.frustumCulled = false; this.clouds.renderOrder = -9;
    this.group.add(this.clouds);
  }
  update(t: number, cam: THREE.Camera) {
    this.u.uTime.value = t; this.cu.uTime.value = t;
    this.dome.position.copy(cam.position);
    this.clouds.position.x = cam.position.x; this.clouds.position.z = cam.position.z;
    this.cu.uCam.value.copy(cam.position);
  }
}
