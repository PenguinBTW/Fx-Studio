// Giant architectural lyric lines: each word of a selected line is built as a real voxel structure (font pixel → px×px×depth
// blocks) that ASSEMBLES out of a spiralling stream of glowing blocks right on the word's measured onset, then streams back out
// at the end of the line. Characters can stand on them (top(x, z)).
import * as THREE from 'three';
import { VoxelWorld, B, type BlockDef } from '../../mcmv/lib/voxel';
import { layoutText } from '../../mcmv/lib/words';
import type { LLine } from './lyricline';

export interface GiantOpts { origin: THREE.Vector3; yaw?: number; px?: number; depth?: number; block?: BlockDef; accent?: BlockDef; edge?: BlockDef; src?: THREE.Vector3; gapRow?: number; maxRow?: number; lead?: number; hold?: number; flat?: boolean }
export class GiantLine {
  readonly group = new THREE.Group();
  readonly words: { w: VoxelWorld; mesh: THREE.Group; t: number; local: THREE.Box3 }[] = [];
  private outT: number;
  constructor(line: LLine, o: GiantOpts) {
    const px = o.px ?? 2, depth = o.depth ?? 3, lead = o.lead ?? 0.5;
    const accent = line.words.reduce((a, b) => (b.w.length > a.w.length ? b : a), line.words[0]!);
    const maxRow = o.maxRow ?? 14;
    const rows: (typeof line.words)[] = [[]]; let len = 0;
    for (const w of line.words) { if (len + w.w.length > maxRow && rows[rows.length - 1]!.length) { rows.push([]); len = 0; } rows[rows.length - 1]!.push(w); len += w.w.length + 1; }
    const cellW = 6 * px, rowH = (7 + (o.gapRow ?? 3)) * px;
    rows.forEach((row, ri) => {
      const rowW = row.reduce((s, w) => s + w.w.length * cellW * (w === accent ? 1.3 : 1) + cellW, -cellW);
      let x0 = -rowW / 2;
      for (const wd of row) {
        const k = wd === accent ? 1.3 : 1, ppx = Math.max(1, Math.round(px * k));
        const L = layoutText(wd.w, { tile: 0, depth: 1, tracking: 1 });
        const vw = new VoxelWorld();
        const blk = wd === accent ? (o.accent ?? B.gold!) : (o.block ?? B.woolWhite!), edge = o.edge ?? B.woolNavy!;
        for (const b of L.blocks) {
          const bx = Math.round((b.p.x + L.width / 2 - 0.5) * ppx), by = Math.round((b.p.y + L.height / 2 - 0.5) * ppx);
          for (let ix = 0; ix < ppx; ix++) for (let iy = 0; iy < ppx; iy++) for (let iz = 0; iz < depth; iz++) vw.set(bx + ix, by + iy, -iz, iz === 0 ? blk : edge);
        }
        const wpx = L.width * ppx;
        vw.U.uBMode.value = 1; vw.U.uBGlow.value = 1.3; vw.U.uBS.value = 22; vw.U.uBJ.value = 0.5; vw.U.uBD.value = 0.45;
        vw.U.uBO.value.set(0, 0, 0); vw.U.uBSrc.value.copy(o.src ?? new THREE.Vector3(0, 40, -40));
        const mesh = vw.build(new THREE.Vector3(), false);
        const yRow = (rows.length - 1 - ri) * rowH;
        mesh.position.set(x0, o.flat ? 0 : yRow, o.flat ? -yRow : 0);
        if (o.flat) mesh.rotation.x = -Math.PI / 2;
        this.group.add(mesh);
        this.words.push({ w: vw, mesh, t: wd.start - lead, local: new THREE.Box3(new THREE.Vector3(x0, yRow, -depth), new THREE.Vector3(x0 + wpx, yRow + 7 * ppx, 0)) });
        x0 += wpx + cellW;
      }
    });
    this.group.position.copy(o.origin); this.group.rotation.y = o.yaw ?? 0;
    this.outT = line.end + (o.hold ?? 1.2);
    // stream sources are given in world space; convert to each word's local frame
    this.group.updateMatrixWorld(true);
    for (const w of this.words) { const inv = new THREE.Matrix4().copy(w.mesh.matrixWorld).invert(); w.w.U.uBSrc.value.copy(o.src ?? new THREE.Vector3(o.origin.x, o.origin.y + 40, o.origin.z - 40)).applyMatrix4(inv); }
  }
  update(t: number) {
    this.group.visible = t > this.words[0]!.t - 0.1 && t < this.outT + 2.0;
    for (const w of this.words) {
      const inT = (t - w.t) * 1.0, outK = Math.max(0, t - this.outT);
      w.w.U.uBT.value = outK > 0 ? Math.max(-1, 6 - outK * 5) : inT;
    }
  }
}
