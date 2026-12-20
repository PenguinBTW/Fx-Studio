// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// fallen_intro rendered in the 'plate' pass for the After Effects breakdown (see scratch/fallen_intro/ae/).
// The pass is set on every call (not at import) so other projects sharing the intro module are unaffected.
import { defineScene } from '../../engine/dsl';
import { DEF, PASS } from '../fallen_intro/intro';
type D = Parameters<typeof defineScene>[0];
const set = () => { PASS.v = 'plate'; };
export default defineScene({
  ...DEF,
  id: 'fallen_ae_plate',
  async setup(ctx) { set(); return DEF.setup!(ctx); },
  async prepare(ctx, a, b) { set(); return (DEF as any).prepare?.(ctx, a, b); },
  render(ctx, f, out) { set(); return DEF.render!(ctx, f, out); },
} as D);
