// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';

export function collision(world:T.Scene){
  const r=(i:number)=>{const n=Math.sin(744*i+7.2)*3274.61;return n-Math.floor(n);};
  const sign=new T.Mesh(new T.PlaneGeometry(14,7),new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){
      vec2 grid=fract(mat2(1.,-1.,1.,1.)*p);
      vec3 c=mix(vec3(.024,.018,.036),vec3(.19,.175,.208),step(.048,min(grid.x,grid.y)));
      if(fract(p.x*.37)<.035)c=vec3(.012,.004,.017);
      if(length(p)<2.78)c=vec3(1.31,.006,.012);
      if(abs(p.x)<2.17&&abs(p.y)<.38)c=vec3(1.61,1.42,1.13);
      if(abs(p.y)>2.98)c=fract(p.x*.79+p.y)<.5?vec3(.009):vec3(1.,.92,.81);
      gl_FragColor=vec4(c,1.);
    }`}));
  const chip=new T.BufferGeometry();
  chip.setAttribute('position',new T.Float32BufferAttribute([-.56,-.1,0,.71,.16,0,.11,.34,.07,-.56,-.1,0,.02,-.03,.12,.71,.16,0],3));
  chip.computeVertexNormals();
  const shards=new T.InstancedMesh(chip,new T.MeshBasicMaterial({side:T.DoubleSide}),342);
  const splash=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial(),541);
  for(const m of [shards,splash]){
    m.frustumCulled=false;
    for(let i=0;i<m.count;i++)m.setColorAt(i,new T.Color(i%4===0?0xe52118:i%3?0xe8d4b6:0x120e1d));
  }
  world.add(sign,shards,splash);
  const o=new T.Object3D();
  return (t:number,j:number)=>{
    sign.visible=j===4;sign.position.set(0,3.5,3.25+32*(12.5-t));
    shards.visible=j===5;splash.visible=j===7||j===1;
    if(j===5)for(let i=0;i<shards.count;i++){
      const dt=t-12.5,u=.41*(1-Math.exp(-dt*9))+.28*dt+.62*Math.pow(dt/2.5,7);
      const a=i*2.39996,d=.48+r(i)*3.5+u*(1.48+r(i+1)*3.1);
      const x=Math.cos(a)*d,y=1.04+Math.sin(a)*d+u*(1+2*r(i+2))-1.41*u*u;
      o.position.set(x,y,2.88-u*(3+6*r(i+3)));
      o.rotation.set(i+u*3.4,i+u*6.1,a+u*1.7);
      o.scale.setScalar(.12+.89*r(i+4)**3);o.updateMatrix();shards.setMatrixAt(i,o.matrix);
    }
    if(splash.visible)for(let i=0;i<splash.count;i++){
      const dt=t-j*2.5,k=(r(i+13)+dt*1.8)%1,side=i%2?1:-1;
      const power=.28+(j===7?1.9*Math.exp(-dt*2.2):.29);
      o.position.set(side*(1.25+3.2*k*r(i)),.045+power*4*k*(1-k)*r(i+7),(i%4<2?1.82:-1.83)-k*(1+6*r(i+4)));
      o.rotation.set(-.2,side*-.34,0);
      const w=(.004+.041*r(i+8)**4)*(1-k);
      o.scale.set(w,w,9*w);o.updateMatrix();splash.setMatrixAt(i,o.matrix);
    }
    shards.instanceMatrix.needsUpdate=shards.visible;splash.instanceMatrix.needsUpdate=splash.visible;
  };
}
