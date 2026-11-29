// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) grey-box kit: small helpers for blocking geometry in code (boxes, planes, materials, canvas textures).
import * as THREE from 'three';

export const std = (color: THREE.ColorRepresentation, rough = 0.8, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: Math.max(0.1, rough), metalness: metal, ...extra });
export const glow = (color: THREE.ColorRepresentation, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1 });

/** Axis-aligned box from min/max corners. */
export function box(parent: THREE.Object3D, min: [number, number, number], max: [number, number, number], mat: THREE.Material, name?: string) {
  const g = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const m = new THREE.Mesh(g, mat);
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  m.castShadow = m.receiveShadow = true;
  if (name) { m.name = name; m.userData.fx_entity = name; }
  parent.add(m);
  return m;
}
/** Box centred at c with size s. */
export function cbox(parent: THREE.Object3D, c: [number, number, number], s: [number, number, number], mat: THREE.Material, name?: string) {
  return box(parent, [c[0] - s[0] / 2, c[1] - s[1] / 2, c[2] - s[2] / 2], [c[0] + s[0] / 2, c[1] + s[1] / 2, c[2] + s[2] / 2], mat, name);
}
/** A textured vertical card (e.g. a drawing on a wall). Faces +z before rotation. */
export function card(parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, pos: [number, number, number], yaw = 0, rough = 0.9) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: rough, transparent: true }));
  m.position.set(...pos); m.rotation.y = yaw; m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function shadows(o: THREE.Object3D, cast = true, receive = true) {
  o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = receive; } });
  return o;
}

/**
 * A hinged door panel. `hinge` is the hinge line's bottom point; the panel extends `w` along local −x from the
 * hinge (rotated by yawDeg). Set door.rotation.y = sign * open * angle to swing it.
 */
export function hingedDoor(parent: THREE.Object3D, w: number, h: number, thick: number, hinge: [number, number, number], yawDeg: number, mat: THREE.Material, name?: string) {
  const pivot = new THREE.Group(); pivot.position.set(...hinge);
  const frame = new THREE.Group(); frame.rotation.y = (yawDeg * Math.PI) / 180; frame.add(pivot);
  const holder = new THREE.Group(); holder.position.set(...hinge); holder.rotation.y = (yawDeg * Math.PI) / 180;
  const leaf = new THREE.Group(); holder.add(leaf);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), mat);
  m.position.set(-w / 2, h / 2, 0); m.castShadow = m.receiveShadow = true;
  if (name) { m.name = name; m.userData.fx_entity = name; }
  leaf.add(m); parent.add(holder);
  return leaf;
}
