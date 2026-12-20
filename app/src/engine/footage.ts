// In-engine footage: image sequences written by `bun scripts/footage.ts frames` (JPEG + meta.json under
// public/footage/<project>/<id>/), optional subject mattes from scripts/footage_matte.py (m_xxxxx.png).
//
// Determinism: render() is synchronous, so frames are decoded ahead of time in the scene's prepare()
// hook (Engine.prepare awaits it before every exported frame and still). The live preview does not
// await prepare(): frame()/matte() then show the nearest already-decoded frame and queue a fetch.
//
//   const src = await FootageSource.load('footage/my_proj/clip1');      // in setup()
//   prepare: (ctx, a, b) => src.prefetch(srcTimeAt(a), srcTimeAt(b), { matte: true })
//   render:  uniforms.tex.value = src.frame(srcTime); uniforms.matte.value = src.matte(srcTime)
import * as THREE from 'three';

export interface FootageMeta {
  fps: number;
  count: number;
  width: number;
  height: number;
  ext: string;
  /** Frames that have a matte (m_xxxxx.png); others fall back to the nearest listed one. */
  matte?: { frames: number[]; ext: string; scale?: number };
}

type Kind = 'f' | 'm';

// Global cap on in-flight frame fetches+decodes: scenes showing many sources at once (video walls) otherwise
// fire hundreds of parallel requests and Chrome fails them (ERR_INSUFFICIENT_RESOURCES -> "Failed to fetch").
const MAX_INFLIGHT = 8;
let inflight = 0;
const waiting: (() => void)[] = [];
async function slot<T>(job: () => Promise<T>): Promise<T> {
  if (inflight >= MAX_INFLIGHT) await new Promise<void>((res) => waiting.push(res));
  inflight++;
  try { return await job(); } finally { inflight--; waiting.shift()?.(); }
}

export class FootageSource {
  readonly tex: THREE.Texture;
  readonly matteTex: THREE.Texture;
  private cache = new Map<string, ImageBitmap>();
  private pending = new Map<string, Promise<void>>();
  private shown: Record<Kind, number> = { f: -1, m: -1 };
  private matteSet: number[];

  constructor(public url: string, public meta: FootageMeta, private maxCache = 36) {
    this.tex = new THREE.Texture();
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.matteTex = new THREE.Texture();
    this.matteTex.colorSpace = THREE.NoColorSpace;
    for (const t of [this.tex, this.matteTex]) {
      t.flipY = false; // bitmaps are decoded flipped (WebGL ignores UNPACK_FLIP_Y for ImageBitmap)
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
    this.matteSet = [...(meta.matte?.frames ?? [])].sort((a, b) => a - b);
  }

  /** `url` is relative to the app root, e.g. 'footage/prime_noah/veo1'. */
  static async load(url: string, maxCache = 36): Promise<FootageSource> {
    const base = url.replace(/\/$/, '');
    const r = await fetch(`${base}/meta.json`);
    if (!r.ok) throw new Error(`[footage] ${base}/meta.json not found (run: bun scripts/footage.ts frames <file> --id <id> --project <p>)`);
    return new FootageSource(base, (await r.json()) as FootageMeta, maxCache);
  }

  get duration(): number { return this.meta.count / this.meta.fps; }
  get hasMatte(): boolean { return this.matteSet.length > 0; }

  /** Frame index shown at source time `sec` (clamped to the sequence). */
  index(sec: number): number {
    return Math.min(this.meta.count - 1, Math.max(0, Math.floor(sec * this.meta.fps + 1e-4)));
  }

  private matteIndex(i: number): number {
    const s = this.matteSet;
    if (!s.length) return -1;
    let lo = 0, hi = s.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid]! < i) lo = mid + 1; else hi = mid; }
    const a = s[lo]!, b = s[Math.max(0, lo - 1)]!;
    return Math.abs(a - i) <= Math.abs(b - i) ? a : b;
  }

  private key(kind: Kind, i: number) { return `${kind}${i}`; }

  private load(kind: Kind, i: number): Promise<void> {
    const k = this.key(kind, i);
    if (this.cache.has(k)) { const bm = this.cache.get(k)!; this.cache.delete(k); this.cache.set(k, bm); return Promise.resolve(); }
    const p = this.pending.get(k);
    if (p) return p;
    const file = `${this.url}/${kind}_${String(i).padStart(5, '0')}.${kind === 'f' ? this.meta.ext : this.meta.matte?.ext ?? 'png'}`;
    const job = slot(async () => {
      // the dev server can drop a request under heavy parallel load (many sources at once): retry a few times
      let r: Response | null = null;
      for (let k = 0; k < 4 && !r; k++) { try { r = await fetch(file); } catch (err) { if (k === 3) throw new Error(`[footage] fetch failed ${file}: ${String(err)}`); await new Promise((res) => setTimeout(res, 150 * (k + 1))); } }
      r = r!;
      // Vite answers unknown paths with index.html (200), so check the type as well as the status
      if (!r.ok || !(r.headers.get('content-type') ?? '').startsWith('image/')) throw new Error(`[footage] missing ${file} (${r.status} ${r.headers.get('content-type')})`);
      const blob = await r.blob();
      let bm: ImageBitmap;
      try { bm = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
      catch (err) { throw new Error(`[footage] could not decode ${file} (${blob.size} bytes): ${String(err)}`); }
      this.cache.set(k, bm);
      while (this.cache.size > this.maxCache) {
        const [oldK, old] = this.cache.entries().next().value as [string, ImageBitmap];
        if (oldK === this.key('f', this.shown.f) || oldK === this.key('m', this.shown.m)) { this.cache.delete(oldK); this.cache.set(oldK, old); continue; }
        this.cache.delete(oldK); old.close();
      }
    }).finally(() => this.pending.delete(k));
    this.pending.set(k, job);
    return job;
  }

  /** Decode every frame (and optionally matte) shown in source times [fromSec, toSec]. */
  async prefetch(fromSec: number, toSec: number, opts: { matte?: boolean } = {}): Promise<void> {
    const a = this.index(Math.min(fromSec, toSec)), b = this.index(Math.max(fromSec, toSec));
    const jobs: Promise<void>[] = [];
    for (let i = a; i <= b; i++) {
      jobs.push(this.load('f', i));
      if (opts.matte && this.hasMatte) jobs.push(this.load('m', this.matteIndex(i)));
    }
    await Promise.all(jobs);
  }

  private show(kind: Kind, i: number, tex: THREE.Texture): THREE.Texture {
    let bm = this.cache.get(this.key(kind, i));
    if (!bm) {
      void this.load(kind, i).catch(() => {}); // preview path: fetch for next time, show the nearest decoded frame
      let best = -1, bd = Infinity;
      for (const k of this.cache.keys()) if (k[0] === kind) { const j = +k.slice(1), d = Math.abs(j - i); if (d < bd) { bd = d; best = j; } }
      if (best < 0) return tex;
      i = best; bm = this.cache.get(this.key(kind, i))!;
    }
    if (this.shown[kind] !== i || tex.image !== bm) { tex.image = bm; tex.needsUpdate = true; this.shown[kind] = i; }
    return tex;
  }

  /** Texture holding the frame at source time `sec`. One shared texture per source: sample it before asking for another time. */
  frame(sec: number): THREE.Texture { return this.show('f', this.index(sec), this.tex); }

  /** Matte (R = subject coverage) for source time `sec`, nearest computed matte frame. */
  matte(sec: number): THREE.Texture { return this.show('m', this.matteIndex(this.index(sec)), this.matteTex); }

  dispose() {
    for (const bm of this.cache.values()) bm.close();
    this.cache.clear();
    this.tex.dispose();
    this.matteTex.dispose();
  }
}
