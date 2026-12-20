// Look presets: everything that makes a time of day / mood — sky colours, sun + moon, hemisphere ambient, fog, block
// light colour, cloud tint, stars, halo rings — plus the engine post (tone map, bloom, volumetric rays, grade).
// Looks are plain data; lerpLook() blends two (dusk -> night, night -> dawn) and VoxelStage.applyLook() applies one.
import type { PostOverrides } from '../../scene';

export type RGB = [number, number, number];
export interface Look {
  zenith: RGB; mid: RGB; horizon: RGB; glow: RGB; ground: RGB;
  sunDir: RGB; sunDisc: RGB; sunSize: number; halo: RGB; rings: number;
  moonDir: RGB; moonDisc: RGB; moonSize: number; moon: number; stars: number;
  /** directional light colour * intensity (from the sun or moon) */
  light: RGB; lightDir: RGB;
  hemiSky: RGB; hemiGround: RGB; hemi: number;
  fog: RGB; fogDensity: number;
  blockLight: RGB; minLight: number; emisGain: number; flatAmb: RGB;
  cloud: RGB; cloudShade: RGB; clouds: number; cloudCover: number;
  /** volumetric god-ray strength (engine post, at the projected sun) */
  rays: number;
  post: PostOverrides;
}
const k = (h: number, s = 1): RGB => [((h >> 16) & 255) / 255 * s, ((h >> 8) & 255) / 255 * s, (h & 255) / 255 * s];
const BASE_POST: PostOverrides = { hud: 0, frame: 0, metricReadout: 0, toneMap: 'agx', toneMapHue: 0.55, bloom: 0.5, bloomThreshold: 1.05, bloomRadius: 0.8, halation: 0.15, ca: 0.45, grain: 0.025, vignette: 0.3 };

export const LOOKS: Record<string, Look> = {
  goldenHour: {
    zenith: [0.12, 0.22, 0.55], mid: [0.5, 0.42, 0.58], horizon: [1.7, 0.82, 0.42], glow: [1.8, 0.8, 0.3], ground: [0.35, 0.2, 0.14],
    sunDir: [0.55, 0.14, -0.82], sunDisc: [26, 15, 6], sunSize: 0.045, halo: [2.6, 1.25, 0.5], rings: 0.0,
    moonDir: [-0.4, 0.5, 0.7], moonDisc: [3, 3, 3], moonSize: 0.04, moon: 0, stars: 0,
    light: [4.2, 2.5, 1.35], lightDir: [0.55, 0.22, -0.82],
    hemiSky: [0.62, 0.6, 0.85], hemiGround: [0.42, 0.26, 0.16], hemi: 1.05,
    fog: [0.86, 0.58, 0.46], fogDensity: 0.0010,
    blockLight: [1.0, 0.62, 0.3], minLight: 0.09, emisGain: 2.0, flatAmb: [0, 0, 0],
    cloud: [2.2, 1.35, 0.95], cloudShade: [0.85, 0.5, 0.55], clouds: 0.75, cloudCover: 0.57,
    rays: 0.32,
    post: { ...BASE_POST, bloom: 0.85, bloomThreshold: 0.9, halation: 0.32, vignette: 0.4, grade: { lift: [0.0, -0.006, 0.012], gamma: [0.93, 0.94, 0.97], gain: [1.12, 1.03, 0.92], saturation: 1.3 } as any },
  },
  day: {
    zenith: [0.16, 0.36, 0.92], mid: [0.42, 0.62, 1.0], horizon: [0.88, 0.92, 1.0], glow: [0.3, 0.25, 0.15], ground: [0.3, 0.3, 0.3],
    sunDir: [0.35, 0.75, 0.45], sunDisc: [24, 22, 16], sunSize: 0.045, halo: [1.4, 1.3, 1.0], rings: 0,
    moonDir: [-0.4, 0.5, 0.7], moonDisc: [3, 3, 3], moonSize: 0.04, moon: 0, stars: 0,
    light: [3.6, 3.4, 3.1], lightDir: [0.35, 0.8, 0.45],
    hemiSky: [0.66, 0.78, 1.0], hemiGround: [0.42, 0.36, 0.26], hemi: 1.3,
    fog: [0.72, 0.82, 1.0], fogDensity: 0.0026,
    blockLight: [1.0, 0.62, 0.3], minLight: 0.1, emisGain: 1.6, flatAmb: [0, 0, 0],
    cloud: [1.6, 1.6, 1.65], cloudShade: [0.85, 0.88, 0.95], clouds: 0.8, cloudCover: 0.6,
    rays: 0.2, post: { ...BASE_POST, bloom: 0.35, bloomThreshold: 1.3 },
  },
  nightSnow: {
    zenith: [0.006, 0.012, 0.05], mid: [0.02, 0.035, 0.11], horizon: [0.09, 0.08, 0.16], glow: [0.15, 0.1, 0.2], ground: [0.02, 0.02, 0.04],
    sunDir: [0.4, -0.4, -0.8], sunDisc: [0, 0, 0], sunSize: 0.0, halo: [0, 0, 0], rings: 0,
    moonDir: [-0.3, 0.48, 0.82], moonDisc: [5, 5.2, 5.6], moonSize: 0.055, moon: 1, stars: 1.1,
    light: [0.38, 0.48, 0.92], lightDir: [-0.3, 0.55, 0.82],
    hemiSky: [0.25, 0.32, 0.6], hemiGround: [0.12, 0.1, 0.14], hemi: 0.33,
    fog: [0.04, 0.05, 0.12], fogDensity: 0.0024,
    blockLight: [1.0, 0.6, 0.3], minLight: 0.05, emisGain: 3.4, flatAmb: [0.008, 0.01, 0.02],
    cloud: [0.14, 0.16, 0.26], cloudShade: [0.05, 0.06, 0.1], clouds: 0.55, cloudCover: 0.6,
    rays: 0.0, post: { ...BASE_POST, bloom: 1.0, bloomThreshold: 0.8, halation: 0.32, vignette: 0.42, grade: { lift: [0.0, 0.0, 0.012], gamma: [0.92, 0.94, 1.0], gain: [1.06, 1.0, 1.04], saturation: 1.22 } as any },
  },
  dawn: {
    zenith: [0.1, 0.16, 0.42], mid: [0.55, 0.42, 0.62], horizon: [1.9, 1.05, 0.7], glow: [2.0, 1.1, 0.6], ground: [0.25, 0.2, 0.22],
    sunDir: [-0.65, 0.1, 0.75], sunDisc: [22, 14, 8], sunSize: 0.045, halo: [2.2, 1.3, 0.8], rings: 0,
    moonDir: [0.4, 0.3, -0.8], moonDisc: [2, 2, 2], moonSize: 0.04, moon: 0, stars: 0.1,
    light: [3.4, 2.3, 1.6], lightDir: [-0.65, 0.2, 0.75],
    hemiSky: [0.62, 0.62, 0.9], hemiGround: [0.4, 0.3, 0.3], hemi: 0.95,
    fog: [0.82, 0.62, 0.6], fogDensity: 0.0022,
    blockLight: [1.0, 0.62, 0.3], minLight: 0.08, emisGain: 1.8, flatAmb: [0, 0, 0],
    cloud: [2.0, 1.4, 1.2], cloudShade: [0.75, 0.55, 0.65], clouds: 0.7, cloudCover: 0.58,
    rays: 0.6, post: { ...BASE_POST, bloom: 0.8, bloomThreshold: 0.9, halation: 0.28, vignette: 0.38, grade: { gamma: [0.94, 0.95, 0.97], gain: [1.1, 1.02, 0.95], saturation: 1.25 } as any },
  },
};
export const hexRGB = k;

const L = (a: number, b: number, t: number) => a + (b - a) * t;
const LV = (a: RGB, b: RGB, t: number): RGB => [L(a[0], b[0], t), L(a[1], b[1], t), L(a[2], b[2], t)];
/** Blend two looks (numbers and colours; post overrides blend numerically where both are numbers). */
export function lerpLook(a: Look, b: Look, t: number): Look {
  if (t <= 0) return a; if (t >= 1) return b;
  const o: any = {};
  for (const key of Object.keys(a) as (keyof Look)[]) {
    const x: any = a[key], y: any = b[key];
    if (key === 'post') {
      const p: any = { ...x };
      for (const pk of Object.keys(y)) { const u = x[pk], v = y[pk]; p[pk] = typeof u === 'number' && typeof v === 'number' ? L(u, v, t) : t < 0.5 ? (u ?? v) : v; }
      o.post = p;
    } else if (Array.isArray(x)) o[key] = LV(x as RGB, y as RGB, t);
    else if (typeof x === 'number') o[key] = L(x, y, t);
    else o[key] = t < 0.5 ? x : y;
  }
  return o as Look;
}
