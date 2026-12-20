// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The corkboard (scene-only): a cork panel with grain + pin holes, a twine line with tiny wooden pegs, eight memory polaroids
// pinned at little angles (their photos are real renders of the song's worlds, filled in by the stage at build), coloured map pins,
// soft drop shadows, and the HERO polaroid: its photo is a live, parallax-correct window into the coast (screen-space sample of the
// window render target) and its white border carries marker handwriting that writes itself on the sung words.
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';
import { clamp, hash3 } from '../../../engine/voxel/core/math';
import { W as SW, H as SH, makeRT, SCALE } from '../../../engine/gl';
import { BOARD } from '../sets/bedroom';
import { PHOTO, PHOTO_W, PHOTO_H } from '../timeline';

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export interface Writing { text: string; t0: number; t1: number; x: number; y: number; size: number; rot?: number }

export class Corkboard {
  group = new THREE.Group();
  rt = makeRT(SW * 0.75, SH * 0.75, { depthTexture: false });
  photos: { mesh: THREE.Mesh; size: [number, number] }[] = [];
  private heroPhoto: THREE.Mesh; private heroBorder: THREE.Mesh; private ink: HTMLCanvasElement; private inkTex: THREE.CanvasTexture;
  private writing: Writing[] = []; private lastInk = -1;
  private gu = { tScene: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(SW * SCALE, SH * SCALE) }, uGlow: { value: 0 } };
  constructor() {
    const cw = BOARD.x1 - BOARD.x0, ch = BOARD.y1 - BOARD.y0;
    // cork: speckled warm brown with darker flecks and pin holes
    const cork = canvasTex(1024, 600, (c) => { c.fillStyle = '#b07a4a'; c.fillRect(0, 0, 1024, 600); for (let i = 0; i < 26000; i++) { const x = (hash3(i, 1, 3) * 1024) | 0, y = (hash3(i, 2, 3) * 600) | 0, v = hash3(i, 3, 3); c.fillStyle = v < 0.45 ? 'rgba(120,72,38,0.55)' : v < 0.8 ? 'rgba(212,160,108,0.5)' : 'rgba(80,46,22,0.6)'; c.fillRect(x, y, 2 + (v * 3) | 0, 2); } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(40,24,12,0.8)'; c.beginPath(); c.arc(hash3(i, 7, 1) * 1024, hash3(i, 8, 1) * 600, 2.2, 0, Math.PI * 2); c.fill(); } });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshStandardMaterial({ map: cork, roughness: 0.95 }));
    board.position.set((BOARD.x0 + BOARD.x1) / 2, (BOARD.y0 + BOARD.y1) / 2, BOARD.z); this.group.add(board);
    // twine across the top with wooden pegs
    const tw = new THREE.CatmullRomCurve3([new THREE.Vector3(BOARD.x0 + 0.1, BOARD.y1 - 0.22, BOARD.z + 0.02), new THREE.Vector3(0, BOARD.y1 - 0.42, BOARD.z + 0.03), new THREE.Vector3(BOARD.x1 - 0.1, BOARD.y1 - 0.22, BOARD.z + 0.02)]);
    this.group.add(new THREE.Mesh(new THREE.TubeGeometry(tw, 40, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 0.9 })));
    // eight memory polaroids (photo planes are filled with real renders later) + one hero
    const spots: [number, number, number, number][] = [[-1.85, 5.1, 0.12, 0.62], [-1.0, 5.25, -0.08, 0.6], [-1.6, 4.0, -0.15, 0.66], [-0.6, 4.15, 0.1, 0.6], [1.55, 5.15, 0.1, 0.62], [1.75, 4.0, -0.12, 0.64], [-0.15, 3.55, 0.05, 0.5], [1.1, 3.55, -0.06, 0.5]];
    const pinCols = [0xe8303a, 0x2f6ff0, 0xffc81e, 0x38c060, 0xff7ab8];
    const mkPolaroid = (x: number, y: number, rot: number, w: number, hero: boolean) => {
      const h = w * 1.18, g = new THREE.Group(); g.position.set(x, y, BOARD.z + 0.02 + (hero ? 0.012 : hash3(x * 9, y * 9, 1) * 0.008)); g.rotation.z = rot; this.group.add(g);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.04, h * 1.04), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })); shadow.position.set(0.02, -0.03, -0.004); g.add(shadow);
      const paper = canvasTex(256, 302, (c) => { c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, 256, 302); c.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 400; i++) c.fillRect(hash3(i, 1, w * 100) * 256, hash3(i, 2, w * 100) * 302, 1, 1); });
      const border = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.85 })); g.add(border);
      const pw = w * 0.86, ph = w * 0.82, photo = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ color: 0x777777 })); photo.position.set(0, h * 0.5 - w * 0.07 - ph * 0.5, 0.002); g.add(photo);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), new THREE.MeshPhysicalMaterial({ color: pinCols[(x * 7 + y * 3 + 9) % 5 | 0] ?? 0xe8303a, roughness: 0.25, clearcoat: 1 })); pin.position.set(0, h * 0.5 - 0.04, 0.03); g.add(pin);
      return { g, border, photo, pw, ph };
    };
    for (const [x, y, r, w] of spots) { const p = mkPolaroid(x, y, r, w, false); this.photos.push({ mesh: p.photo, size: [p.pw, p.ph] }); }
    // the hero: photo = live window (screen-space sample), border = paper + live marker ink layer
    const hw = PHOTO_W / 0.86, hp = mkPolaroid(PHOTO[0], PHOTO[1] - (hw * 1.18 * 0.5 - hw * 0.07 - PHOTO_H * 0.5), 0.0, hw, true);
    this.heroPhoto = hp.photo; this.heroPhoto.material = new THREE.ShaderMaterial({ uniforms: this.gu, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tScene; uniform vec2 uRes; uniform float uGlow; void main(){ vec2 uv = gl_FragCoord.xy / uRes; vec3 c = texture2D(tScene, uv).rgb; gl_FragColor = vec4(c * (1.0 + uGlow), 1.0); }' });
    this.gu.tScene.value = this.rt.texture;
    this.heroBorder = hp.border;
    this.ink = document.createElement('canvas'); this.ink.width = 512; this.ink.height = 604; this.inkTex = new THREE.CanvasTexture(this.ink); this.inkTex.colorSpace = THREE.SRGBColorSpace;
    const inkPlane = new THREE.Mesh(new THREE.PlaneGeometry(hw, hw * 1.18), new THREE.MeshBasicMaterial({ map: this.inkTex, transparent: true, depthWrite: false, color: new THREE.Color(0.55, 0.55, 0.6) })); inkPlane.position.z = 0.004; hp.g.add(inkPlane);
  }
  /** marker writing that draws itself left to right between t0 and t1 (canvas units: border 512 x 604, bottom strip y 470-590) */
  write(w: Writing) { this.writing.push(w); }
  update(s: number) {
    const key = Math.round(s * 60); if (key === this.lastInk) return; this.lastInk = key;
    const c = this.ink.getContext('2d')!; c.clearRect(0, 0, 512, 604);
    for (const w of this.writing) {
      const u = clamp((s - w.t0) / (w.t1 - w.t0)); if (u <= 0) continue;
      c.save(); c.translate(w.x, w.y); c.rotate(w.rot ?? -0.04); c.font = `bold ${w.size}px "Segoe Script", "Ink Free", cursive`; c.fillStyle = '#20263a'; c.textBaseline = 'middle';
      const tw = c.measureText(w.text).width; c.beginPath(); c.rect(-4, -w.size, (tw + 8) * u, w.size * 2.2); c.clip(); c.fillText(w.text, 0, 0); c.restore();
    }
    c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1);
    this.inkTex.needsUpdate = true;
  }
  /** photo glow as the camera dives in (the window brightens into the coast light) */
  glow(k: number) { this.gu.uGlow.value = k; }
  heroCenter(): V3 { this.heroPhoto.updateWorldMatrix(true, false); const v = new THREE.Vector3().setFromMatrixPosition(this.heroPhoto.matrixWorld); return [v.x, v.y, v.z]; }
}
