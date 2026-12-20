// MC sky: gradient dome (zenith / mid / horizon + sun-side glow), square pixel sun and cratered pixel moon with halos,
// stylised halo rings around the sun (ICE-style), square twinkling stars, and two layers of flat blocky clouds lit by
// the sun colour. All uniforms are driven by a Look (render/looks.ts) so looks can blend over time.
import * as THREE from 'three';

export class VoxelSky {
  group = new THREE.Group();
  dome: THREE.Mesh; clouds: THREE.Mesh[] = [];
  u = {
    uTime: { value: 0 }, uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, uSunCol: { value: new THREE.Color(10, 8, 5) }, uSunSize: { value: 0.05 }, uHalo: { value: new THREE.Color(1, 0.7, 0.4) },
    uMoonDir: { value: new THREE.Vector3(0.3, 0.5, 1).normalize() }, uMoonCol: { value: new THREE.Color(4, 4, 4) }, uMoonSize: { value: 0.05 }, uMoonK: { value: 0 },
    uStars: { value: 0 }, uRings: { value: 0 }, uSat: { value: 1 }, uGround: { value: new THREE.Color(0.1, 0.1, 0.1) },
  };
  cu = { uTime: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.7, 0.7, 0.8) }, uSunDir: this.u.uSunDir, uCam: { value: new THREE.Vector3() }, uAmt: { value: 0.6 }, uCover: { value: 0.56 }, uFade: { value: 2600 }, uOpacity: { value: 0.85 } };
  constructor(radius = 5000, cloudY = [190, 260]) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: /* glsl */ `varying vec3 vDir; void main() { vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uStars, uSunSize, uMoonSize, uMoonK, uRings, uSat; uniform vec3 uZenith, uMid, uHorizon, uGlow, uSunDir, uSunCol, uHalo, uMoonDir, uMoonCol, uGround; varying vec3 vDir;
        float h3(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
        vec2 discUV(vec3 d, vec3 c, float size, out float front) { vec3 cc = normalize(c); vec3 up = abs(cc.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0); vec3 mu = normalize(cross(cc, up)), mv = cross(mu, cc); float dm = dot(d, cc); front = dm; return vec2(dot(d, mu), dot(d, mv)) / max(dm, 1e-3) / size; }
        void main() {
          vec3 d = normalize(vDir); float y = d.y;
          vec3 col = mix(uMid, uZenith, smoothstep(0.08, 0.75, y));
          col = mix(uHorizon, col, smoothstep(-0.04, 0.24, y));
          vec3 s = normalize(uSunDir); float sd = max(dot(d, s), 0.0);
          col += uGlow * pow(sd, 6.0) * exp(-max(y, 0.0) * 4.0);
          col = mix(col, uGround, smoothstep(0.0, -0.3, y));
          vec3 g = d * 360.0; vec3 cell = floor(g); float hs = h3(cell);
          if (uStars > 0.0 && hs > 0.9935 && y > 0.02) { vec3 f = fract(g) - 0.5; float sq = step(max(abs(f.x), max(abs(f.y), abs(f.z))), 0.32); float tw = 0.65 + 0.35 * sin(uTime * (2.0 + hs * 9.0) + hs * 50.0); col += vec3(0.85, 0.9, 1.0) * sq * tw * (0.6 + (hs - 0.9935) / 0.0065 * 2.4) * uStars * smoothstep(0.02, 0.2, y); }
          float fs; vec2 qs = discUV(d, uSunDir, uSunSize, fs);
          if (fs > 0.0) { if (abs(qs.x) < 1.0 && abs(qs.y) < 1.0) col = uSunCol; float r = length(qs); col += uHalo * (exp(-r * 0.35) * 0.35 + exp(-r * 1.6) * 0.6);
            if (uRings > 0.0) { float rr = r / 7.0; float ring = smoothstep(0.035, 0.0, abs(fract(rr) - 0.5) - 0.46) * step(rr, 3.5) * (1.0 - rr / 3.5); col += uHalo * ring * uRings * 0.55; float rays = pow(abs(sin(atan(qs.y, qs.x) * 9.0)), 24.0) * exp(-r * 0.06) * step(1.5, r); col += uHalo * rays * uRings * 0.25; } }
          float fm; vec2 qm = discUV(d, uMoonDir, uMoonSize, fm);
          if (fm > 0.0 && uMoonK > 0.0) { if (abs(qm.x) < 1.0 && abs(qm.y) < 1.0) { vec2 c = floor((qm * 0.5 + 0.5) * 16.0); float m = 1.0; float hh = h3(vec3(c, 7.0)); if (hh > 0.82) m = 0.78; vec2 c1 = c - vec2(4.0, 10.0), c2 = c - vec2(10.0, 5.0), c3 = c - vec2(11.0, 11.0); if (dot(c1, c1) < 4.5) m = 0.62; if (dot(c2, c2) < 2.5) m = 0.66; if (dot(c3, c3) < 1.5) m = 0.7; col = mix(col, uMoonCol * m, uMoonK); } float r = length(qm); col += uMoonCol * 0.02 * exp(-r * 0.5) * uMoonK; }
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(mix(vec3(l), col, uSat), 1.0);
        }`,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.group.add(this.dome);
    cloudY.forEach((cy, li) => {
      const g = new THREE.PlaneGeometry(radius * 1.6, radius * 1.6); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { ...this.cu, uLayer: { value: li } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
        vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uAmt, uCover, uFade, uOpacity, uLayer; uniform vec3 uCol, uShade, uSunDir, uCam; varying vec3 vW;
          float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          void main() {
            float sc = uLayer > 0.5 ? 16.0 : 12.0;
            vec2 p = vW.xz + vec2(uTime * (1.2 + uLayer), uTime * 0.4) + uLayer * 913.0;
            vec2 cell = floor(p / sc);
            float n = vn(cell * 0.23) * 0.65 + vn(cell * 0.71 + 3.0) * 0.35;
            float a = step(uCover + uLayer * 0.06, n);
            float edge = step(uCover + uLayer * 0.06, vn((cell + vec2(0.0, 1.0)) * 0.23) * 0.65 + vn((cell + vec2(0.0, 1.0)) * 0.71 + 3.0) * 0.35);
            float dist = length(vW.xz - uCam.xz);
            a *= smoothstep(uFade, uFade * 0.35, dist);
            vec3 col = mix(uShade, uCol, 0.55 + 0.45 * edge) * (0.92 + 0.12 * vn(cell * 1.7));
            gl_FragColor = vec4(col, a * uOpacity * uAmt * (uLayer > 0.5 ? 0.7 : 1.0));
          }`,
      }));
      m.position.y = cy; m.frustumCulled = false; m.renderOrder = -9 + li; this.clouds.push(m); this.group.add(m);
    });
  }
  update(t: number, cam: THREE.Camera) {
    this.u.uTime.value = t; this.cu.uTime.value = t;
    this.dome.position.copy(cam.position);
    for (const c of this.clouds) { c.position.x = cam.position.x; c.position.z = cam.position.z; }
    this.cu.uCam.value.copy(cam.position);
  }
}
