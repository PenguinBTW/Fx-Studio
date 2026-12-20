// Life layer: Pip (an original little cube creature that follows Lou), townsfolk (original block people), and closed-form
// wildlife swarms (birds, butterflies, fish, bats). Everything is a pure function of time so seeks are exact.
import * as THREE from 'three';
import { McChar, type Look } from './chars2';

const PX = 1 / 16;
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Pip: a 10-px mint cube with stubby ears, big eyes and a tail tuft. */
export class Pip {
  readonly root = new THREE.Group(); readonly body = new THREE.Group(); private earL: THREE.Mesh; private earR: THREE.Mesh; private tail: THREE.Mesh;
  constructor() {
    const fur = '#8fe3c2', dark = '#5cbf9c';
    const face = canvasTex(10, 10, (g) => { g.fillStyle = fur; g.fillRect(0, 0, 10, 10); g.fillStyle = '#ffffff'; g.fillRect(1, 3, 3, 3); g.fillRect(6, 3, 3, 3); g.fillStyle = '#1d2433'; g.fillRect(2, 4, 2, 2); g.fillRect(7, 4, 2, 2); g.fillStyle = '#ff8fb0'; g.fillRect(0, 6, 2, 1); g.fillRect(8, 6, 2, 1); g.fillStyle = '#2b2b33'; g.fillRect(4, 7, 2, 1); });
    const side = canvasTex(10, 10, (g) => { g.fillStyle = fur; g.fillRect(0, 0, 10, 10); g.fillStyle = dark; g.fillRect(0, 8, 10, 2); for (let i = 0; i < 6; i++) g.fillRect((i * 7) % 10, (i * 3) % 8, 1, 1); });
    const m = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(10 * PX, 10 * PX, 10 * PX), [m(side), m(side), m(side), m(side), m(face), m(side)]);
    cube.position.y = 5 * PX; cube.castShadow = true; cube.layers.enable(1); this.body.add(cube);
    const em = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.8 });
    this.earL = new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 4 * PX, 2 * PX), em); this.earR = this.earL.clone();
    this.earL.position.set(-3 * PX, 12 * PX, 0); this.earR.position.set(3 * PX, 12 * PX, 0); this.earL.layers.enable(1); this.earR.layers.enable(1);
    this.tail = new THREE.Mesh(new THREE.BoxGeometry(3 * PX, 3 * PX, 3 * PX), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })); this.tail.position.set(0, 4 * PX, -6 * PX); this.tail.layers.enable(1);
    this.body.add(this.earL, this.earR, this.tail); this.root.add(this.body);
  }
  /** hop: 0..1 phase of a hop cycle; mood: -1 ears flat (wreck) … 1 ears up; spin for tricks. */
  pose(t: number, o: { hop?: number; hopping?: number; mood?: number; spin?: number; squash?: number } = {}) {
    const ph = o.hop ?? t * 3.2, h = (o.hopping ?? 0) * Math.abs(Math.sin(ph * Math.PI)) * 0.45;
    const sq = 1 - (o.squash ?? 0) * 0.3 + (o.hopping ?? 0) * (Math.sin(ph * Math.PI * 2) * 0.06);
    this.body.position.y = h; this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); this.body.rotation.y = o.spin ?? 0;
    const ear = (o.mood ?? 0.5); this.earL.rotation.z = 0.25 - ear * 0.25 + (ear < 0 ? 1.0 : 0); this.earR.rotation.z = -(0.25 - ear * 0.25 + (ear < 0 ? 1.0 : 0));
    this.tail.rotation.y = Math.sin(t * 9) * 0.5;
  }
  /** follow a target point at a lag along the path given by f(t) */
  follow(f: (t: number) => THREE.Vector3, t: number, lag = 0.45, side = 0.9) {
    const p = f(t - lag), q = f(t - lag + 0.05), dir = q.clone().sub(p); dir.y = 0;
    const n = dir.lengthSq() > 1e-6 ? dir.normalize() : new THREE.Vector3(1, 0, 0);
    this.root.position.copy(p).add(new THREE.Vector3(-n.z, 0, n.x).multiplyScalar(side));
    this.root.rotation.y = Math.atan2(n.x, n.z);
    return dir.lengthSq() > 1e-6;
  }
}

const TOWN: Look[] = [
  { skin: '#e8b48c', hair: '#6a3f22', eye: '#2a2a2a', top: '#3f7fd8', topDark: '#2f62b0', legs: '#4a3a2a', shoe: '#2a2018', acc: '#ffffff', accDark: '#c8c8c8', kind: 'dee', armW: 4 },
  { skin: '#c88a5c', hair: '#1a1410', eye: '#1a1a1a', top: '#e8743a', topDark: '#c45a24', legs: '#2c3a4a', shoe: '#1e1e22', acc: '#ffffff', accDark: '#c8c8c8', kind: 'lou', armW: 4 },
  { skin: '#f2d0b0', hair: '#d8c070', eye: '#2a3a5a', top: '#5fb36a', topDark: '#468a50', legs: '#6a4a2a', shoe: '#3a2a1a', acc: '#ffffff', accDark: '#c8c8c8', kind: 'dee', armW: 3 },
  { skin: '#8a5a3a', hair: '#141010', eye: '#1a1a1a', top: '#b04ad0', topDark: '#8a34a8', legs: '#2a2a3a', shoe: '#eeeeee', acc: '#ffffff', accDark: '#c8c8c8', kind: 'lou', armW: 4 },
];
/** a townsperson that loops a chore (sweep, wave, walk a short patrol, cheer). */
export function townsfolk(i: number) {
  const c = new McChar(TOWN[i % TOWN.length]!);
  const chore = i % 4;
  return {
    c,
    update(t: number, home: THREE.Vector3, cheer = 0, flinch = 0) {
      const ph = t * 1.3 + i * 1.7;
      if (chore === 2) { const x = Math.sin(ph * 0.5) * 2.5; c.root.position.set(home.x + x, home.y, home.z); c.root.rotation.y = Math.cos(ph * 0.5) > 0 ? Math.PI / 2 : -Math.PI / 2; c.pose({ walk: ph * 4, walkAmt: 1 }); }
      else { c.root.position.copy(home); c.pose({ wave: chore === 1 ? 1 : 0, t, reach: chore === 0 ? 0.6 + Math.sin(ph * 3) * 0.3 : 0, headYaw: Math.sin(ph) * 0.4 }); }
      if (cheer) c.pose({ armsUp: cheer, jump: Math.abs(Math.sin(t * 8 + i)) * 0.25 * cheer });
      if (flinch) c.pose({ hands: flinch, headPitch: -0.3 * flinch });
    },
  };
}

/** Instanced flappers: birds / bats / butterflies (two wing quads per instance). Orbit around a centre, closed form. */
export class Flock {
  readonly mesh: THREE.InstancedMesh; private seeds: number[] = [];
  constructor(readonly n: number, readonly kind: 'bird' | 'bat' | 'butterfly', color: string) {
    const w = kind === 'butterfly' ? 0.35 : kind === 'bat' ? 0.5 : 0.6;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.1, -w, 0, 0, 0, 0, 0.1, 0, 0, -0.1, 0, 0, 0.1, w, 0, 0], 3)); g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: kind === 'butterfly' ? color : '#000000', emissiveIntensity: 0.4 }), n);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) this.seeds.push(Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1);
  }
  update(t: number, c: THREE.Vector3, r: number, h: number, speed = 1) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    const flap = this.kind === 'butterfly' ? 16 : this.kind === 'bat' ? 12 : 7;
    for (let i = 0; i < this.n; i++) {
      const sd = this.seeds[i]!, a = t * speed * (0.25 + sd * 0.3) + sd * 40, rr = r * (0.4 + sd * 0.6);
      p.set(c.x + Math.cos(a) * rr, c.y + h * (sd - 0.5) + Math.sin(t * 1.3 + sd * 9) * 0.8, c.z + Math.sin(a) * rr);
      const wing = Math.sin(t * flap + sd * 20) * 0.9;
      e.set(0, -a, 0); q.setFromEuler(e); m.compose(p, q, s);
      // fold wings by scaling y of the geometry via a per-instance shear: approximate with a rotation around the body axis
      const fold = new THREE.Matrix4().makeRotationZ(wing * 0.6); m.multiply(fold);
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Fish school: little boxes with a tail that wiggle along a looping path. */
export class School {
  readonly mesh: THREE.InstancedMesh; private seeds: number[] = [];
  constructor(readonly n: number, colors = ['#ff9a50', '#4fd8ff', '#ffe066', '#ff6fae']) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.22, 0.45), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) { this.seeds.push(Math.abs(Math.sin(i * 7.77) * 1000) % 1); this.mesh.setColorAt(i, col.set(colors[i % colors.length]!)); }
    this.mesh.frustumCulled = false;
  }
  update(t: number, c: THREE.Vector3, r: number, turnAt = -1) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3();
    const flip = turnAt > 0 && t > turnAt ? 1 : 0;
    for (let i = 0; i < this.n; i++) {
      const sd = this.seeds[i]!, a = (flip ? -1 : 1) * t * (0.5 + sd * 0.2) + sd * 6.28;
      p.set(c.x + Math.cos(a) * r * (0.6 + sd * 0.5), c.y + Math.sin(t + sd * 12) * 1.2 + (sd - 0.5) * 3, c.z + Math.sin(a) * r * (0.6 + sd * 0.5));
      q.setFromEuler(new THREE.Euler(0, -a + (flip ? 0 : Math.PI), Math.sin(t * 10 + sd * 30) * 0.15));
      m.compose(p, q, new THREE.Vector3(1, 1, 1)); this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
