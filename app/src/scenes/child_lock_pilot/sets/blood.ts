// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, Bench, dice, dust, group, knock, mesh, Node, place, s, Stage, tau, unit } from '../studio/bench';

function burr(p:Node,b:Bench) {
  const a=group(p),rng=dice(751);
  const shell=b.mat('#320c0c',.2,.54);
  const facets=b.mat('#120f11',.26,.5);
  const core=mesh(a,new T.IcosahedronGeometry(.68,2),shell);
  const geo=new T.OctahedronGeometry(1);
  const count=120;
  const array=new T.InstancedMesh(geo,facets,count);
  const o=new T.Object3D();
  for(let i=0;i<count;i++) {
    const z=1-2*(i+.5)/count,ang=i*2.399963;
    const r=Math.sqrt(1-z*z);
    const axis=new T.Vector3(r*Math.cos(ang),r*Math.sin(ang),z);
    o.position.copy(axis).multiplyScalar(.68+.073*rng());
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
    o.scale.set(.085+.07*rng(),.17+.35*rng(),.075+.065*rng());
    o.updateMatrix();array.setMatrixAt(i,o.matrix);
    if(i%4===0)ball(core,b.red,...axis.multiplyScalar(.657).toArray(),.074);
  }
  array.castShadow=true;array.receiveShadow=true;
  a.add(array);
  return a;
}

function current(p:Node,b:Bench) {
  const rng=dice(19);
  const red=b.mat('#a20f0a',.43);
  red.emissive.set('#3c0301');
  const disc=new T.SphereGeometry(1,36,20),v=disc.attributes.position;
  for(let i=0;i<v.count;i++){
    const y=v.getY(i);
    v.setY(i,y*(.81-.648*y*y));
  }
  disc.computeVertexNormals();
  const data=Array.from({length:155},()=>({
    x:rng()*19-9.5,y:rng()*22,z:rng()*13-9.25,tilt:tau*rng(),r:.23+.67*rng(),speed:.41+rng()
  }));
  const batch=new T.InstancedMesh(disc,red,data.length);
  batch.frustumCulled=false;
  batch.receiveShadow=true;
  p.add(batch);
  const o=new T.Object3D();
  return (t:number)=>{
    data.forEach((d,i)=>{
      let x=d.x+Math.sin(t*.73+d.y);
      const y=((d.y+t*d.speed)%22)-6;
      if(d.z>-2 && Math.abs(x)<1.89)x=(d.x<0?-1:1)*(1.89+.37*Math.sin(d.y+t));
      const clear=s(43.29,44.06,t)*s(-.25,1.4,d.z);
      o.position.set(x+Math.sign(x)*clear*3.42,y,d.z);
      o.rotation.set(t*d.speed*.74+d.tilt,.23*t,d.tilt+t*.28);
      o.scale.setScalar(d.r*s(-.3,1.2,y));
      o.updateMatrix();
      batch.setMatrixAt(i,o.matrix);
    });
    batch.instanceMatrix.needsUpdate=true;
  };
}

function tissue(p:Node,b:Bench) {
  const rng=dice(790);
  const cells=group(p);
  const film=b.mat('#f58a63',.4);
  film.bumpScale=.013;
  film.emissive.set('#280502');
  const bed=new T.SphereGeometry(1,34,24);
  const v=bed.attributes.position;
  for(let i=0;i<v.count;i++) {
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const n=1+.041*Math.cos(8*x+4*y)*Math.sin(6*z-4*x)+.024*Math.sin(14*x+7*y);
    v.setXYZ(i,x*n,y*n,z*n);
  }
  bed.computeVertexNormals();
  const points:{x:number;y:number;z:number;d:number;angle:number;shade:number}[]=[];
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    const x=1.09*(i+(j%2)*.5)+rng()*.15,z=.955*j+rng()*.15;
    points.push({x,z,y:-.61+.19*Math.sin(.8*x+z)+rng()*.14,d:Math.hypot(x,z),
      angle:rng()*tau,shade:.56+.44*rng()});
  }
  const layer=new T.InstancedMesh(bed,film,points.length);
  layer.receiveShadow=layer.castShadow=true;
  cells.add(layer);
  const o=new T.Object3D(),col=new T.Color();
  return (t:number,early:boolean)=>{
    cells.visible=!early;
    if(early)return;
    points.forEach(({x,y,z,d,angle,shade},i)=>{
      const k=t-44.49-d*.096;
      const shock=k>0?Math.sin(k*13)*Math.exp(-k*3.8-d*.22):0;
      const bruise=s(-.11,.4,k)*Math.exp(-d*.9);
      const ripple=Math.exp(-((d-(t-46.61)*7)**2)*.52)*s(46.4,46.7,t);
      o.position.set(x,y+.065*Math.sin(angle+t*3)-.34*shock-.45*bruise+.28*ripple,z);
      o.rotation.set(.14*Math.sin(angle),angle,.09*Math.cos(angle));
      o.scale.set(.645,.76+.11*Math.sin(angle),.658);
      o.updateMatrix();layer.setMatrixAt(i,o.matrix);
      col.setRGB(shade*(.89-.77*bruise)+ripple*1.6,shade*(.45-.41*bruise)+ripple*2.9,.37-.35*bruise+ripple*2);
      layer.setColorAt(i,col);
    });
    layer.instanceMatrix.needsUpdate=true;
    layer.instanceColor!.needsUpdate=true;
  };
}

export function blood(b:Bench) {
  const a=new Stage(b,'#801b0d',.061,6.5);
  a.scene.environmentIntensity=.76;
  a.key.color.set('#ff9477');a.key.intensity=1.94;
  a.rim.intensity=4.35;
  const obj=burr(a.scene,b),flow=current(a.scene,b),floor=tissue(a.scene,b);
  const motes=dust(a.scene,3400,19);
  const halo=place(a.scene,new T.PointLight('#ff3a0c',81,13));
  const glint=place(a.scene,new T.PointLight('#ffdfad',14,6));
  const sun=mesh(a.scene,new T.PlaneGeometry(48,40),new T.ShaderMaterial({
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){
      vec2 p=(v-.5)*vec2(1.2,1.);
      float a=atan(p.y,p.x+.0001),r=length(p);
      float steam=.78+.11*cos(a*9.+r*14.)+.05*cos(a*33.-r*30.)+.052*sin(a*15.+r*28.);
      vec3 c=vec3(.088,.001,.001)+vec3(3.4,.385,.056)*exp(-r*9.)*steam;
      c+=vec3(.48,.035,.009)*exp(-abs(r-.233+.028*sin(4.*a))*45.);
      gl_FragColor=vec4(c,1.);}`
  }),-2,7,-12);
  sun.castShadow=false;
  const fragments=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),b.red,94);
  fragments.frustumCulled=false;
  const piece=new T.Object3D();
  a.scene.add(fragments);
  a.animate=t=>{
    const early=t<30,progress=unit(9.29,13.61,t),land=s(42.38,44.63,t);
    const fall=early?8.5-progress*5.5:5.95-5.18*land;
    const hit=knock(t,44.49),wash=s(46.56,47.71,t);
    const spin=early?t:t-1.1*s(44.25,46.01,t);
    flow(t);floor(t,early);motes(t*3);
    obj.position.set(.164*Math.sin(spin*1.9),fall-.29*hit,0);
    obj.rotation.set(spin*.64,spin*.93,spin*.39);
    halo.position.set(-1.72,fall+.84,-1.48);
    halo.intensity=53+24*Math.sin(2.7*t)+wash*112;
    glint.position.set(1.43,fall+1.49,1.49);
    glint.intensity=10+6*Math.sin(spin*3)+7*hit+23*wash;
    sun.position.y=fall+.87;
    const launch=t-44.49;
    fragments.visible=launch>0&&launch<1.65;
    if(fragments.visible) {
      for(let i=0;i<fragments.count;i++) {
        const angle=i*2.399,d=.46+launch*(1.38+2.29*Math.cos(i)**2);
        piece.position.set(d*Math.sin(angle),.32+launch*(1.12+4.2*Math.sin(6*i)**2)-4*launch**2,d*Math.cos(angle));
        piece.rotation.set(6*launch,i,7*launch+i);
        piece.scale.setScalar((.026+.064*Math.sin(i*11)**2)*(1-s(.62,1.58,launch)));
        piece.updateMatrix();fragments.setMatrixAt(i,piece.matrix);
      }
      fragments.instanceMatrix.needsUpdate=true;
    }
    if(early) {
      const dive=s(9.2,10.39,t),arc=s(10.38,13.79,t);
      a.look([0,fall-.1,0],1.14+3.68*dive-1.51*arc,51+18*arc,.09-.66*arc,.08+.22*arc,.19-.31*dive,39,-.47);
    }else{
      const push=s(44.51,46.25,t);
      a.look([0,fall-.38+.078*hit,0],5.07-land*.95-push*1.36+wash*3.2,56-17*wash,
        -.41+.87*land+.34*push,.13+.21*land+.33*push,.067-.13*land+.028*hit,34,-.49);
    }
  };
  return a;
}
