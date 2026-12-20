// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// ICE typography in 3D: any TTF (script / serif / sans) extruded with a bevel, one mesh per glyph so words can
// assemble letter by letter; glossy physical materials (white gloss, gold, chrome-rainbow pastel, pink, ink, sky blue)
// lit by the scene + a PMREM room environment, depth-tested (DoF blurs them like the world). Animation is a pure
// function of song time: pop (scale overshoot from the glyph centre), rise, fade; exit by shrink or burst.
import * as THREE from 'three';
import { textPolys, glyphShapes, type Font } from './vfont';

export type TextMat = 'white' | 'gold' | 'rainbow' | 'pink' | 'ink' | 'blue' | 'chrome' | 'cream' | 'red' | 'lav';
export interface Text3DOpts {
  font: Font; size: number; depth?: number; bevel?: number; ls?: number; align?: 'left' | 'center' | 'right';
  mat: TextMat; emissive?: number; steps?: number;
}
export interface GlyphMesh { mesh: THREE.Mesh; i: number; c: THREE.Vector3; x0: number; x1: number }

let env: THREE.Texture | null = null;
/** Shared PMREM environment (RoomEnvironment) for the glossy text; call once with the renderer. */
export async function textEnv(r: THREE.WebGLRenderer) {
  if (env) return env;
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const pm = new THREE.PMREMGenerator(r); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  return env;
}

const rainbow = [0xffb3d9, 0xffd6a0, 0xfff3a0, 0xb8f5b0, 0xa8e6ff, 0xc6b8ff, 0xffb3e6].map((h) => new THREE.Color(h));
export function textMaterial(kind: TextMat, emissive = 0.25): THREE.MeshPhysicalMaterial {
  const P = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ envMap: env, envMapIntensity: 1.0, ...o });
  switch (kind) {
    case 'white': return P({ color: 0xffffff, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveIntensity: emissive });
    case 'chrome': return P({ color: 0xf4f4ff, roughness: 0.08, metalness: 0.9, clearcoat: 1, emissive: 0xdde0ff, emissiveIntensity: emissive * 0.6, envMapIntensity: 1.6 });
    case 'gold': return P({ color: 0xffc04a, roughness: 0.22, metalness: 1, clearcoat: 0.6, emissive: 0xffa020, emissiveIntensity: emissive, envMapIntensity: 1.5 });
    case 'rainbow': return P({ color: 0xffffff, vertexColors: true, roughness: 0.2, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveIntensity: emissive * 0.5 });
    case 'pink': return P({ color: 0xff9fd0, roughness: 0.2, clearcoat: 1, emissive: 0xff70b8, emissiveIntensity: emissive });
    case 'ink': return P({ color: 0x121014, roughness: 0.5, clearcoat: 0.3, emissive: 0x000000 });
    case 'blue': return P({ color: 0x6aa8ff, roughness: 0.25, clearcoat: 1, emissive: 0x4a88ff, emissiveIntensity: emissive });
    case 'cream': return P({ color: 0xfff6e8, roughness: 0.35, clearcoat: 0.5, emissive: 0xfff0d8, emissiveIntensity: emissive });
    case 'red': return P({ color: 0xff3048, roughness: 0.25, clearcoat: 1, emissive: 0xff2040, emissiveIntensity: emissive });
    case 'lav': return P({ color: 0xd8c4ff, roughness: 0.25, clearcoat: 1, emissive: 0xb090ff, emissiveIntensity: emissive });
  }
}

export class Text3D {
  group = new THREE.Group();
  glyphs: GlyphMesh[] = [];
  width = 0; height = 0;
  constructor(public text: string, o: Text3DOpts) {
    const tp = textPolys(o.font, text, o.size, { letterSpacing: o.ls ?? 0, steps: o.steps ?? 6 });
    this.width = tp.width; this.height = tp.maxY - tp.minY;
    const ox = o.align === 'left' ? 0 : o.align === 'right' ? -tp.width : -tp.width / 2, oy = -(tp.maxY + tp.minY) / 2;
    const mat = textMaterial(o.mat, o.emissive ?? 0.25);
    const depth = o.depth ?? o.size * 0.12, bev = o.bevel ?? o.size * 0.03;
    for (const g of tp.glyphs) {
      const sh = glyphShapes(g.contours); if (!sh.length) continue;
      const shapes = sh.map((s) => { const S = new THREE.Shape(s.outer.map((p) => new THREE.Vector2(p[0] + ox, p[1] + oy))); for (const h of s.holes) S.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0] + ox, p[1] + oy)))); return S; });
      const geo = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 2, curveSegments: 1 });
      geo.translate(0, 0, -depth / 2);
      geo.computeBoundingBox(); const bb = geo.boundingBox!, c = new THREE.Vector3(); bb.getCenter(c);
      if (o.mat === 'rainbow') { const pos = geo.attributes.position!, col = new Float32Array(pos.count * 3); for (let k = 0; k < pos.count; k++) { const u = Math.min(1, Math.max(0, (pos.getX(k) - ox) / Math.max(1e-3, tp.width))), s = u * (rainbow.length - 1), a = Math.floor(Math.min(rainbow.length - 2, s)), f = s - a, C = rainbow[a]!.clone().lerp(rainbow[a + 1]!, f); col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b; } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
      geo.translate(-c.x, -c.y, -c.z);
      const m = new THREE.Mesh(geo, mat); m.position.copy(c); m.castShadow = true; m.receiveShadow = false;
      this.group.add(m); this.glyphs.push({ mesh: m, i: g.i, c, x0: g.x0 + ox, x1: g.x1 + ox });
    }
  }
  /** Pure animation: letters pop in from t0 over `build` s (staggered), hold, exit at t1 (shrink over `out`). */
  animate(t: number, t0: number, t1: number, o: { build?: number; out?: number; style?: 'pop' | 'rise' | 'drop' | 'fade' | 'none'; stagger?: number } = {}) {
    const build = o.build ?? 0.2, out = o.out ?? 0.18, n = Math.max(1, this.glyphs.length), stg = o.stagger ?? Math.min(0.05, build / n);
    let any = false;
    for (const g of this.glyphs) {
      const ts = t0 + g.i * stg, u = Math.min(1, Math.max(0, (t - ts) / Math.max(0.01, build))), v = Math.min(1, Math.max(0, (t - t1) / out));
      const vis = t >= ts && v < 1; g.mesh.visible = vis; if (!vis) continue; any = true;
      const back = 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2), k = (o.style === 'none' ? 1 : Math.max(0.001, back)) * (1 - v * v);
      g.mesh.scale.setScalar(Math.max(0.001, k));
      g.mesh.position.set(g.c.x, g.c.y + (o.style === 'rise' ? -(1 - u) * this.height * 0.6 : o.style === 'drop' ? (1 - u) * this.height * 0.8 : 0), g.c.z);
    }
    this.group.visible = any;
  }
}
