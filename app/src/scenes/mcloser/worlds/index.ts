// World list for "Loser" v2 (storyboard v3): six sections built from many small sets.
import type { FxWorld } from '../mv';
import { loadLines } from '../lib/lyricline';
import { buildIntro2 } from './s_intro';
import { buildVerse1a } from './s_verse1a';
import { buildVerse1b } from './s_verse1b';
import { buildChorus1 } from './s_chorus1';
import { buildVerse2 } from './s_verse2';
import { buildChorus2 } from './s_chorus2';

export async function worldList(aspect = 16 / 9): Promise<FxWorld[]> {
  const lines = await loadLines();
  return [buildIntro2(aspect), buildVerse1a(aspect, lines), buildVerse1b(aspect), buildChorus1(aspect, lines), buildVerse2(aspect, lines), buildChorus2(aspect, lines)];
}
