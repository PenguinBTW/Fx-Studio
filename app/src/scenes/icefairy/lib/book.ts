// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The open storybook (ICE 13.75-20.3 s): leather covers with gold corners, two page blocks, paper page textures
// printed on a canvas (serif paragraphs, drop caps, medallion pictures, running heads, page numbers), page flips that
// curl around the spine (CPU-deformed strips, pure f(t)), and the heart-cut page whose hole opens onto the shaft.
// Local frame: spine along z at x = 0, page surface y = pageY, book spans x -W..W, z -D..D.
import * as THREE from 'three';
import { heartMask } from '../sets/village';

const WORDS = 'once upon a time in a forest older than the moon there lived a fairy who could fold the whole world into the pages of a book and every night she would read it to the stars and the stars would listen and the river would stop to hear her voice the boy who fell into her garden'.split(' ');
export interface PageStyle { seed: number; num?: number; head?: string; drop?: string; medallion?: 'whale' | 'house' | 'moon' | null; hole?: boolean; ghost?: boolean }

function paper(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#efe3c6'); g.addColorStop(0.5, '#f6ecd6'); g.addColorStop(1, '#eadcbc');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
  return rnd;
}
/** Paint one page (portrait canvas). `gutter` = 'left' | 'right' darkens the spine side. */
export function paintPage(st: PageStyle, gutter: 'left' | 'right'): HTMLCanvasElement {
  const W = 720, H = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!, rnd = paper(c, W, H, st.seed);
  const gx = gutter === 'left' ? 0 : W, gg = c.createLinearGradient(gx, 0, gutter === 'left' ? 110 : W - 110, 0); gg.addColorStop(0, 'rgba(90,60,30,0.38)'); gg.addColorStop(1, 'rgba(90,60,30,0)'); c.fillStyle = gg; c.fillRect(0, 0, W, H);
  c.fillStyle = '#4a3b2a'; c.textBaseline = 'alphabetic';
  if (st.head) { c.font = 'italic 22px "Times New Roman", serif'; c.textAlign = 'center'; c.fillText(st.head, W / 2, 62); }
  const mx = 74, top = 110; let y = top;
  const medR = st.medallion ? 110 : 0, medY = 330, medX = gutter === 'right' ? W - mx - medR : mx + medR;
  for (let line = 0; line < 30; line++) {
    let x = mx; y += 27; if (y > H - 90) break;
    const inMed = st.medallion && Math.abs(y - medY) < medR + 14;
    const x0 = inMed && gutter === 'left' ? mx + medR * 2 + 24 : mx, x1 = inMed && gutter === 'right' ? W - mx - medR * 2 - 24 : W - mx;
    x = x0;
    if (line === 0 && st.drop) { c.font = 'bold 92px "Times New Roman", serif'; c.fillStyle = '#7a1f1f'; c.fillText(st.drop, x, y + 50); c.fillStyle = '#4a3b2a'; x += 70; }
    c.font = '20px "Times New Roman", serif'; c.textAlign = 'left';
    while (x < x1 - 30) { const wd = WORDS[Math.floor(rnd() * WORDS.length)]!, ww = c.measureText(wd + ' ').width; if (x + ww > x1) break; c.fillText(wd, x, y); x += ww; }
  }
  if (st.medallion) {
    c.save(); c.beginPath(); c.arc(medX, medY, medR, 0, Math.PI * 2); c.clip();
    const sky = c.createLinearGradient(0, medY - medR, 0, medY + medR); sky.addColorStop(0, '#9ccbea'); sky.addColorStop(1, '#2f6fa8'); c.fillStyle = sky; c.fillRect(medX - medR, medY - medR, medR * 2, medR * 2);
    c.fillStyle = '#1d3f66';
    if (st.medallion === 'whale') { c.beginPath(); c.ellipse(medX, medY + 20, 70, 32, -0.1, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(medX + 60, medY + 10); c.lineTo(medX + 100, medY - 20); c.lineTo(medX + 100, medY + 30); c.fill(); }
    else if (st.medallion === 'house') { c.fillStyle = '#f4f0e6'; c.fillRect(medX - 40, medY - 10, 80, 60); c.fillStyle = '#b8402e'; c.beginPath(); c.moveTo(medX - 55, medY - 10); c.lineTo(medX, medY - 60); c.lineTo(medX + 55, medY - 10); c.fill(); c.fillStyle = '#3f7a3a'; c.fillRect(medX - medR, medY + 50, medR * 2, 60); }
    else { c.fillStyle = '#fff8e0'; c.beginPath(); c.arc(medX + 20, medY - 20, 40, 0, Math.PI * 2); c.fill(); }
    c.restore(); c.lineWidth = 8; c.strokeStyle = '#b08a3a'; c.beginPath(); c.arc(medX, medY, medR, 0, Math.PI * 2); c.stroke();
  }
  if (st.num !== undefined) { c.font = '22px "Times New Roman", serif'; c.textAlign = 'center'; c.fillStyle = '#4a3b2a'; c.fillText(String(st.num), W / 2, H - 46); }
  if (st.hole) holeCut(c, W, H, gutter);
  return cv;
}
/** heart hole centred on the spine: page px = 720 per 66 units across, 1000 per 92 units down. Mask must match sets/desk.ts. */
export const HOLE = { cx: 0, cz: 2, rows: 40, sx: 1.15 };
function holeCut(c: CanvasRenderingContext2D, W: number, H: number, gutter: 'left' | 'right') {
  const hm = heartMask(HOLE.rows), pxu = W / 66, pzu = H / 92;
  const ux = (x: number) => (gutter === 'left' ? (x - 0.7) * pxu : W - (-x - 0.7) * pxu), uz = (z: number) => (z + 46) * pzu;
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (const [x, y] of hm) { const X = HOLE.cx + x * HOLE.sx, Z = HOLE.cz - 20 + y; const px = ux(X), py = uz(Z); c.beginPath(); c.arc(px, py, pxu * 0.9, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // torn darker rim
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(120,80,40,0.35)';
  for (const [x, y] of hm) { const X = HOLE.cx + x * HOLE.sx, Z = HOLE.cz - 20 + y; c.beginPath(); c.arc(ux(X), uz(Z), pxu * 2.4, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function heartShape(): THREE.Path {
  const hm = heartMask(HOLE.rows), rows = new Map<number, [number, number]>();
  for (const [x, y] of hm) { const r = rows.get(y); if (!r) rows.set(y, [x, x]); else { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); } }
  const ys = [...rows.keys()].sort((a, b) => a - b), L: THREE.Vector2[] = [], R: THREE.Vector2[] = [];
  for (const y of ys) { const [a, b] = rows.get(y)!; const Z = HOLE.cz - 20 + y; L.push(new THREE.Vector2(HOLE.cx + (a - 0.5) * HOLE.sx, -Z)); R.push(new THREE.Vector2(HOLE.cx + (b + 0.5) * HOLE.sx, -Z)); }
  return new THREE.Path([...R, ...L.reverse()]);
}
const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

function leather(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!;
  c.fillStyle = '#7a4524'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${40 + Math.random() * 60},${20 + Math.random() * 30},10,0.12)`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  c.fillStyle = '#d8a83a'; const k = Math.min(w, h) * 0.18;
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]] as [number, number, number, number][]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sx * k, y); c.lineTo(x, y + sy * k); c.fill(); }
  c.strokeStyle = '#c89a34'; c.lineWidth = 6; c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
  return cv;
}

export interface BookOpts { W: number; D: number; pageY: number }
export class Book {
  root = new THREE.Group();
  left: THREE.Mesh; right: THREE.Mesh;
  flips: { mesh: THREE.Mesh; t0: number; t1: number; front: THREE.Texture; back: THREE.Texture }[] = [];
  private mats: THREE.MeshStandardMaterial[] = [];
  holeMeshes: THREE.Mesh[] = [];
  constructor(public o: BookOpts) {
    const { W, D, pageY } = o;
    const pmat = (t: THREE.Texture | null, alpha = false) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: alpha ? 0.5 : 0 }); this.mats.push(m); return m; };
    // covers (slightly larger than the pages), spine, page blocks
    const cov = new THREE.MeshStandardMaterial({ map: tex(leather(512, 720)), roughness: 0.6, metalness: 0.05 });
    // covers + page blocks: one extruded slab each (xz rectangle with the heart hole), so the shaft shows through
    const slab = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, mat: THREE.Material | THREE.Material[]) => {
      const sh = new THREE.Shape([new THREE.Vector2(x0, -z0), new THREE.Vector2(x1, -z0), new THREE.Vector2(x1, -z1), new THREE.Vector2(x0, -z1)]); sh.holes.push(heartShape());
      const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; this.root.add(m); return m;
    };
    this.holeMeshes.push(slab(-W - 2.3, W + 2.3, -D - 2.5, D + 2.5, 0, 2.2, cov));
    const blockMat = new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.95 });
    const edge = document.createElement('canvas'); edge.width = 16; edge.height = 64; const ec = edge.getContext('2d')!; for (let i = 0; i < 64; i++) { ec.fillStyle = i % 2 ? '#e8dab8' : '#f4ead2'; ec.fillRect(0, i, 16, 1); }
    const edgeMat = new THREE.MeshStandardMaterial({ map: tex(edge), roughness: 0.95 });
    this.holeMeshes.push(slab(-W + 0.3, W - 0.3, -D, D, 2.2, pageY - 0.1, [blockMat, edgeMat]));
    // static page surfaces
    const pageGeo = (sx: number) => {
      const g = new THREE.PlaneGeometry(W - 1, D * 2, 24, 2); g.rotateX(-Math.PI / 2); const p = g.attributes.position!;
      for (let i = 0; i < p.count; i++) { const d = p.getX(i) + (W - 1) / 2; p.setY(i, Math.sqrt(Math.max(0, 1 - d / 9)) * 1.2); p.setX(i, d + 0.7); }
      if (sx < 0) { for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); const uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
      g.computeVertexNormals(); return g;
    };
    this.left = new THREE.Mesh(pageGeo(-1), pmat(null, true)); this.right = new THREE.Mesh(pageGeo(1), pmat(null, true));
    this.left.position.y = pageY; this.right.position.y = pageY; this.left.receiveShadow = this.right.receiveShadow = true;
    this.root.add(this.left, this.right);
  }
  setPages(left: PageStyle, right: PageStyle) {
    (this.left.material as THREE.MeshStandardMaterial).map = tex(paintPage(left, 'right'));
    (this.right.material as THREE.MeshStandardMaterial).map = tex(paintPage(right, 'left'));
    (this.left.material as THREE.MeshStandardMaterial).needsUpdate = true; (this.right.material as THREE.MeshStandardMaterial).needsUpdate = true;
  }
  /** Textures prepared up front: swap at times. */
  spreads: { t: number; left: THREE.Texture; right: THREE.Texture }[] = [];
  addSpread(t: number, left: PageStyle, right: PageStyle) { this.spreads.push({ t, left: tex(paintPage(left, 'right')), right: tex(paintPage(right, 'left')) }); this.spreads.sort((a, b) => a.t - b.t); }
  /** A page that turns right -> left over [t0, t1] (front = right-page side, back = left-page side). */
  addFlip(t0: number, t1: number, front: PageStyle, back: PageStyle) {
    const { W, D } = this.o, seg = 32;
    const g = new THREE.PlaneGeometry(W - 1, D * 2, seg, 1); g.rotateX(-Math.PI / 2);
    const bc = paintPage(back, 'right'), mc = document.createElement('canvas'); mc.width = bc.width; mc.height = bc.height; const mctx = mc.getContext('2d')!; mctx.translate(bc.width, 0); mctx.scale(-1, 1); mctx.drawImage(bc, 0, 0);
    const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ map: tex(paintPage(front, 'left')), roughness: 0.92, side: THREE.FrontSide }), new THREE.MeshStandardMaterial({ map: tex(mc), roughness: 0.92, side: THREE.BackSide })]);
    g.clearGroups(); g.addGroup(0, Infinity, 0); g.addGroup(0, Infinity, 1);
    const uv = g.attributes.uv!; void uv;
    m.castShadow = true; m.position.y = this.o.pageY + 0.15; m.visible = false; this.root.add(m);
    this.flips.push({ mesh: m, t0, t1, front: (m.material as THREE.MeshStandardMaterial[])[0]!.map!, back: (m.material as THREE.MeshStandardMaterial[])[1]!.map! });
  }
  update(t: number) {
    let cur = this.spreads[0]; for (const s of this.spreads) if (t >= s.t) cur = s;
    if (cur) { const L = this.left.material as THREE.MeshStandardMaterial, R = this.right.material as THREE.MeshStandardMaterial; if (L.map !== cur.left) { L.map = cur.left; L.needsUpdate = true; } if (R.map !== cur.right) { R.map = cur.right; R.needsUpdate = true; } }
    const { W } = this.o, Wp = W - 1;
    for (const f of this.flips) {
      const u = (t - f.t0) / (f.t1 - f.t0); f.mesh.visible = u > 0 && u < 1; if (!f.mesh.visible) continue;
      const e = u * u * (3 - 2 * u), base = e * Math.PI, curl = Math.sin(e * Math.PI) * 0.9;
      const p = (f.mesh.geometry as THREE.BufferGeometry).attributes.position!;
      // integrate along the strip: angle grows toward the free edge (curl), x/y from the spine
      const seg = 32, xs: number[] = [], ys: number[] = []; let x = 0, y = 0;
      for (let i = 0; i <= seg; i++) { xs.push(x); ys.push(y); const s = i / seg, a = base + curl * s * s * (1 - e * 0.5) * (e < 0.5 ? 1 : -1) * 0.8; x += Math.cos(a) * (Wp / seg); y += Math.sin(a) * (Wp / seg); }
      for (let k = 0; k < p.count; k++) { const i = k % (seg + 1); p.setX(k, xs[i]!); p.setY(k, ys[i]!); }
      // geometry was built centred: recentre by moving the mesh so the spine is at x = 0
      p.needsUpdate = true; (f.mesh.geometry as THREE.BufferGeometry).computeVertexNormals(); f.mesh.position.x = 0.3;
    }
  }
}
