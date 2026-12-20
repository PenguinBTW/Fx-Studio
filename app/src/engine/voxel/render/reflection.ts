// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';

/** Horizontal mirror, with independent cast and scenery. The reflection may
 * render a different scene entirely. Sample the result using (screenX,1-screenY).
 * The oblique near plane excludes the bed of the water, even on custom meshes. */
export class WaterMirror {
  readonly camera = new T.PerspectiveCamera();
  readonly target: T.WebGLRenderTarget;
  private forward = new T.Vector3();
  private plane = new T.Plane();
  private clip = new T.Vector4();
  private corner = new T.Vector4();
  constructor(width:number, height:number) {
    this.target = new T.WebGLRenderTarget(width, height, {type:T.HalfFloatType, depthBuffer:true});
  }

  aim(eye:T.PerspectiveCamera, level:number) {
    const c = this.camera;
    eye.getWorldPosition(c.position);
    c.position.y = 2*level-c.position.y;
    eye.getWorldDirection(this.forward);
    this.forward.y *= -1;
    c.up.setFromMatrixColumn(eye.matrixWorld,1);
    c.up.set(-c.up.x,c.up.y,-c.up.z);
    c.lookAt(this.forward.add(c.position));
    c.updateMatrixWorld();
    c.near=eye.near; c.far=eye.far; c.fov=eye.fov; c.aspect=eye.aspect;
    c.layers.mask=eye.layers.mask;
    c.projectionMatrix.copy(eye.projectionMatrix);
    const m = c.projectionMatrix.elements;
    m[9] *= -1;
    const plane = this.plane.setComponents(0,1,0,-level).applyMatrix4(c.matrixWorldInverse);
    const q = this.clip.set(...plane.normal.toArray(),plane.constant);
    const far = this.corner.set((Math.sign(q.x)+m[8])/m[0],(Math.sign(q.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    const den = q.dot(far);
    if (den > 1e-6) {
      q.multiplyScalar(2/den);
      m[2]=q.x; m[6]=q.y; m[10]=q.z+1; m[14]=q.w;
    }
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    return c;
  }

  capture(r:T.WebGLRenderer, world:T.Scene, eye:T.PerspectiveCamera, level:number,
          overrides:ReadonlyMap<T.Object3D,boolean>, prepare?:(camera:T.PerspectiveCamera)=>void) {
    const previous = r.getRenderTarget(), cam = this.aim(eye,level);
    const restore = new Map<T.Object3D,boolean>();
    try {
      overrides.forEach((visible,node)=>{restore.set(node,node.visible);node.visible=visible;});
      prepare?.(cam);
      r.setRenderTarget(this.target);
      r.clear(true,true,true);
      r.render(world,cam);
    } finally {
      restore.forEach((visible,node)=>{node.visible=visible;});
      prepare?.(eye);
      r.setRenderTarget(previous);
    }
  }
  dispose(){this.target.dispose();}
}
