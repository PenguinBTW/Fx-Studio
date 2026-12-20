// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgh10 characters (PURE): Kai drives (hands on the wheel, glances at her), Juno rides with her feet up on the dash and throws an
// arm up into the wind on "two lovers", then rests her head on his shoulder. Seat offsets match mcgoldenhour's convertible.
import type { V3 } from '../../engine/voxel/core/math';
import { POSES, type Pose } from '../../engine/voxel/core/rig';
import { smooth, lerp } from '../../engine/voxel/core/math';
import { SEAT } from '../mcgoldenhour/sets/props';
import { carLocal, carPose, W } from './timeline';

export interface CharState { p: V3; yaw: number; pose: Pose; face: 'open' | 'smile' | 'blink' | 'surprise'; visible: boolean }

export function kai(s: number): CharState {
  const c = carPose(s), p = POSES.sit(s);
  p.armR = [-1.05, 0.22, 0.1]; p.armL = [-1.05, -0.22, -0.1];
  const look = smooth(18.4, 18.7, s) * (1 - smooth(19.2, 19.5, s)); p.head = [0.05, -0.45 * look, 0];
  return { p: carLocal(s, SEAT.kai), yaw: c.yaw, pose: p, face: look > 0.5 ? 'smile' : 'open', visible: true };
}
export function juno(s: number): CharState {
  const c = carPose(s), p = POSES.sit(s);
  p.legR = [-1.55, 0, 0.05]; p.legL = [-1.62, 0, 0.05]; p.body = [-0.22, 0, 0];
  const wave = smooth(W.two - 0.1, W.two + 0.12, s) * (1 - smooth(19.0, 19.35, s));
  p.armR = [lerp(-0.3, -2.9, wave), 0, lerp(0.2, 0.35, wave)]; p.armL = [-0.4, 0, -0.5];
  const lean = smooth(19.3, 19.7, s) * (1 - smooth(20.3, 20.5, s)); p.head = [0.1 - wave * 0.35, 0.35 * lean, 0.3 * lean]; p.body = [-0.22 * (1 - smooth(20.3, 20.5, s)), 0, 0.1 * lean];
  // she sits up, feet down, and reaches for the deck with the cassette (20.4-21.15), then sits back
  const sit = smooth(20.3, 20.5, s) * (1 - smooth(21.3, 21.5, s)), reach = smooth(20.45, 20.7, s) * (1 - smooth(21.12, 21.3, s));
  if (sit > 0) { p.legR = [lerp(-1.55, -1.45, sit), 0, 0.05]; p.legL = [lerp(-1.62, -1.45, sit), 0, 0.05]; p.armR = [lerp(p.armR[0], -1.35, reach), lerp(0, -0.55, reach), 0]; p.head = [0.25 * reach, -0.3 * reach, 0]; }
  return { p: carLocal(s, SEAT.juno), yaw: c.yaw, pose: p, face: wave > 0.3 ? 'smile' : s > 19.3 ? 'blink' : 'smile', visible: true };
}
