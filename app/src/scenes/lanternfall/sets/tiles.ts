// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { defineBlock, Pass, Shape, Sway, type BlockOpts } from '../../../engine/voxel/core/blocks';
import { TILES, hex, mulc, planks, bricks, type Painter } from '../../../engine/voxel/core/tiles';

function tile(id: string, art: Painter, opts: BlockOpts = {}) {
  const name = `lf_${id}`;
  TILES.add(name, art);
  return defineBlock(name, name, opts);
}
function cloth(id: string, c: number, strength = .16, glow = 0) {
  return tile(id, t => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++)
      t.set(x, y, mulc(hex(c), 1 + (t.r(x >> 1, y >> 1) + t.r(x,y,3) - 1) * strength));
    if (glow) t.emitFromAlbedo(glow);
  }, { emissive: glow > 0 });
}
const leaf = (id: string, c: number) => tile(id, t => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = t.r(x >> 1, y >> 1) * .74 + t.r(x, y, 4) * .26;
    if (r > .19) t.set(x,y,mulc(hex(c), .55 + .72 * r));
  }
}, { opaque: false, pass: Pass.Cutout, selfCull: true, sway: Sway.Leaves });
function screen(id: string, c: number) {
  return tile(id, t => {
    for (let y=0;y<16;y++) for (let x=0;x<16;x++) {
      const bar = !(x % 8) || y === 0 || y === 13 || y === 3 || x === 15;
      t.set(x,y,bar ? hex(0x632531) : mulc(hex(c), .77 + .19*t.r(x>>2,y>>2) + .08*Math.sin(y*.44)));
      if (!bar) t.emit(x,y,mulc(hex(c), 1 - y*.012));
    }
  }, { emissive: true });
}
export const B = {
  opal:cloth('opal',0xfff3d2,.09), velvet:cloth('velvet',0x771539,.22),
  tide:cloth('tide',0x19478d,.2), deep:cloth('deep',0x102959,.19),
  lagoon:cloth('lagoon',0x27aba7,.18), pearl:cloth('pearl',0xa5f9ec,.12,.28),
  moss:cloth('moss',0x77bd54,.28), sand:cloth('sand',0xf7c36c,.2),
  apricot:cloth('apricot',0xf77e31), ink:cloth('ink',0x231833),
  pine: tile('pine', t => planks(t,[0xb86443,0x9c4c3a,0x984831,0xa95437],0x613033)),
  desk: tile('desk', t => planks(t,[0xcc7d52,0xbb6c48,0xde8c65],0x894139)),
  oak: tile('oak', t => planks(t,[0x562e39,0x753746,0x7b4240],0x3a2432)),
  stone: tile('stone', t => bricks(t,8,4,[0x525168,0x778399,0x59657a],0x3f3c55)),
  tile: tile('tile', t => bricks(t,4,8,[0x126078,0x1a4967,0x254d69],0x173653)),
  blue: cloth('blue',0x233851), night: cloth('night',0x172039), aqua: cloth('aqua',0x1a908d),
  silk: cloth('silk',0x603661), wall: cloth('wall',0xffd3a1), ember: cloth('ember',0x912e33),
  red: cloth('red',0xf04233), trim: cloth('trim',0xffb24c,.12,.29), rose: cloth('rose',0xff7b88),
  paper: cloth('paper',0xffdf95,.12,.92), hot: cloth('hot',0xff9a38,.15,1.12), sky: cloth('sky',0x5cdce3,.12,.73),
  shoji: screen('shoji',0xffb04a), honey: screen('honey',0xffdc87), peach: screen('peach',0xff713d),
  mint: leaf('mint',0x51d89d), jade: leaf('jade',0x168076), pink: leaf('pink',0xff90ae), blush: leaf('blush',0xffc1c9),
  cherry: leaf('cherry',0xf05279), trunk: cloth('trunk',0x532b38,.36), rock: cloth('rock',0x304464,.43),
  pages: tile('pages', t => { for(let y=0;y<16;y++) for(let x=0;x<16;x++)
    t.set(x,y,mulc(hex(0xffda9f),.8+.23*t.r(y,0)+.06*t.r(x,y))); }),
  rail: tile('rail', t => planks(t,[0xc34626,0xe14e22],0x922528),{shape:Shape.Fence, connect:1}),
};
