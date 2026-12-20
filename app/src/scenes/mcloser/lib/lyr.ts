// Key-word events from the user's aligned lyric file (public/data/mcloser/lyrics.json): per sung line at most two
// key words (longest non-filler words, no ad-libs), each with its measured onset. Only these fragments are shown.
export interface KeyWord { text: string; t: number; end: number; line: number; lineStart: number; lineEnd: number; slot: number }
const STOP = new Set(['i', 'a', 'an', 'the', 'to', 'it', 'its', 'it’s', "it's", 'my', 'me', 'so', 'or', 'and', 'of', 'in', 'into', 'you', 'ya', 'your', 'is', 'im', 'i’m', "i'm", 'this', 'that', 'thats', 'that’s', 'for', 'do', 'well', 'whole', 'how', 'out', 'get', 'had', 'think', 'call', 'as', 'at', 'on', 'like', 'never', 'much', 'now', 'cant', 'couldnt', 'couldn’t', 'dont', 'don’t', 'why', 'know', 'wanna', 'tryna', 'take', 'feel', 'tried', 'fell', 'man', 'babe', 'yeah', 'ah']);
const clean = (w: string) => w.replace(/[′’]/g, "'").replace(/[^A-Za-z']/g, '');
const key = (w: string) => w.toLowerCase().replace(/'/g, '');
let cache: KeyWord[] | null = null;
export async function loadKeyWords(maxT = 1e9): Promise<KeyWord[]> {
  if (cache) return cache;
  const j = await fetch('data/mcloser/lyrics.json').then((r) => r.json()).catch(() => ({ lines: [] }));
  const out: KeyWord[] = [];
  (j.lines as any[]).forEach((l, li) => {
    if (l.start > maxT) return;
    const ws = (l.words as any[]).filter((w) => !w.adlib).map((w, i) => ({ ...w, i, c: clean(w.w) }));
    const cand = ws.filter((w) => key(w.c).length >= 4 && !STOP.has(key(w.c)));
    const pick = (cand.length ? cand : ws.filter((w) => w.c.length >= 3)).sort((a, b) => b.c.length - a.c.length).slice(0, 2).sort((a, b) => a.start - b.start);
    pick.forEach((w, k) => out.push({ text: w.c.toUpperCase().replace(/'/g, '’'), t: w.start, end: w.end, line: li, lineStart: l.start, lineEnd: l.end, slot: k }));
  });
  cache = out;
  return out;
}
