// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The fairy's butterfly wings (ICE 6.7-10.9 s), redesigned as ONE joined butterfly: each half (left / right) is a
// single pixel-art canvas holding the upper and lower wing, both lobes growing out of the same hinge at the body so
// the silhouette reads as a real butterfly (upper wing tall teardrop up/out, lower wing smaller lobe down/out, they
// overlap at the root). White pixel outline, white vein lattice (rays from the hinge + arcs), pale blue -> lilac ->
// pink gradient, cyan eye spots, slightly translucent cells. Labels ("fai" / "ry") sit on the upper lobes as
// separate planes so they can pop on the sung word. Halves hinge on the body axis and flap about it.
import * as THREE from 'three';

const N = 96;
const lobes = (u: number, v: number) => {
  // canvas space 0..1, hinge at (0, 0.55); upper lobe toward (0.95, 0.04), lower lobe toward (0.72, 0.98)
  const e = (cx: number, cy: number, dx: number, dy: number, a: number, b: number) => { const px = u - cx, py = v - cy, l = px * dx + py * dy, m = -px * dy + py * dx; return (l / a) ** 2 + (m / b) ** 2; };
  const up = e(0.47, 0.3, 0.72, -0.69, 0.6, 0.29), lo = e(0.36, 0.74, 0.57, 0.82, 0.43, 0.2);
  return { up, lo, inside: up < 1 || lo < 1 };
};
function paintHalf(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N; const c = cv.getContext('2d')!, img = c.createImageData(N, N);
  const ins = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && lobes((x + 0.5) / N, (y + 0.5) / N).inside;
  const put = (x: number, y: number, r: number, g: number, b: number, a = 255) => { const i = (y * N + x) * 4; img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N, L = lobes(u, v); if (!L.inside) continue;
    const edge = !ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1);
    if (edge) { put(x, y, 255, 255, 255); continue; }
    const seam = Math.abs(L.up - L.lo) < 0.08 && L.up < 1.2 && L.lo < 1.2 && u > 0.12; // white line where the two lobes meet
    const ang = Math.atan2(v - 0.55, u), rad = Math.hypot(u, v - 0.55);
    const vein = Math.abs(((ang * 9) / Math.PI + 20) % 1 - 0.5) < 0.09 || Math.abs((rad * 7.5) % 1) < 0.09;
    // gradient: upper lobe pale blue (top) -> lilac; lower lobe lilac -> pink
    const k = L.up < 1 && L.lo >= 1 ? Math.min(1, Math.max(0, v * 1.5)) : 0.55 + Math.min(0.45, Math.max(0, (v - 0.55) * 1.2));
    const A = [168, 206, 255], Bc = [206, 170, 250], C = [255, 160, 214];
    const col = k < 0.5 ? A.map((a, i) => a + (Bc[i]! - a) * (k / 0.5)) : Bc.map((a, i) => a + (C[i]! - a) * ((k - 0.5) / 0.5));
    if (seam || vein) { put(x, y, Math.min(255, col[0]! + 60), Math.min(255, col[1]! + 60), Math.min(255, col[2]! + 50)); continue; }
    put(x, y, col[0]!, col[1]!, col[2]!, 215);
  }
  const spot = (sx: number, sy: number, r: number) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!ins(x, y)) continue; const d = Math.hypot(x - sx, y - sy); if (d < r * 0.4) put(x, y, 245, 255, 255); else if (d < r * 0.72) put(x, y, 110, 222, 236); else if (d < r) put(x, y, 255, 255, 255); } };
  spot(N * 0.74, N * 0.17, 7); spot(N * 0.56, N * 0.86, 5.5);
  c.putImageData(img, 0, 0); return cv;
}
function paintLabel(label: string): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N; const c = cv.getContext('2d')!;
  c.font = '900 30px "Arial Black", "Segoe UI Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.save(); c.translate(N * 0.5, N * 0.34); c.rotate(-0.62); c.lineWidth = 7; c.strokeStyle = '#5a2496'; c.strokeText(label, 0, 0); c.fillStyle = '#fff4b8'; c.fillText(label, 0, 0); c.restore();
  const d = c.getImageData(0, 0, N, N); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 110 ? 255 : 0; c.putImageData(d, 0, 0);
  return cv;
}
const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; return t; };

export interface WingSet { root: THREE.Group; L: THREE.Group; R: THREE.Group; mats: THREE.MeshBasicMaterial[]; labelMats: THREE.MeshBasicMaterial[]; labels: THREE.Mesh[] }
/** Butterfly wings: each half `span` wide, 1.15 x span tall, hinged on the body axis at the origin. */
export function makeWings(span: number, labels: [string, string] | null = null): WingSet {
  const root = new THREE.Group(), L = new THREE.Group(), R = new THREE.Group(); root.add(L, R);
  const mats: THREE.MeshBasicMaterial[] = [], labelMats: THREE.MeshBasicMaterial[] = [], labelMeshes: THREE.Mesh[] = [];
  const half = tex(paintHalf()), w = span, h = span * 1.15;
  for (const side of [1, -1] as const) {
    const grp = side > 0 ? R : L, mk = (t: THREE.Texture, z: number, label: boolean) => {
      const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - w * 0.02, h * 0.05, 0); // hinge (u=0, v=0.55) at the origin
      if (side < 0) { const uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i)); g.scale(-1, 1, 1); }
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: true });
      const mesh = new THREE.Mesh(g, m); mesh.position.z = z; mesh.renderOrder = label ? 3 : 2; grp.add(mesh);
      if (label) { m.color.setScalar(1.3); labelMats.push(m); labelMeshes.push(mesh); } else { m.color.setScalar(1.55); mats.push(m); }
    };
    mk(half, 0, false);
    if (labels) mk(tex(paintLabel(side > 0 ? labels[1] : labels[0])), 0.03, true);
  }
  return { root, L, R, mats, labelMats, labels: labelMeshes };
}
/** open 0..1 (0 = folded behind the back), flap = extra fold angle. Halves fold toward -z (behind the body). */
export function poseWings(w: WingSet, open: number, flap: number) {
  const a = (1 - open) * 1.3 + 0.28 + flap;
  w.L.rotation.set(0, -a, 0.04); w.R.rotation.set(0, a, -0.04);
  w.root.scale.setScalar(Math.max(0.001, 0.3 + 0.7 * open));
}
