// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// A live window (scene-only helper): a render target the stage fills each frame from a mapped camera, and a material that samples
// it in screen space on any surface (the surface becomes a parallax-correct hole into another world). `fade` lifts it toward a
// tint for glass sheen.
import * as THREE from 'three';
import { W as SW, H as SH, makeRT, SCALE } from '../../../engine/gl';

export class LiveWindow {
  rt = makeRT(SW * 0.75, SH * 0.75, { depthTexture: false });
  u = { tScene: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(SW * SCALE, SH * SCALE) }, uTint: { value: new THREE.Color(1, 1, 1) }, uSheen: { value: 0.0 } };
  material: THREE.ShaderMaterial;
  constructor() {
    this.u.tScene.value = this.rt.texture;
    this.material = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tScene; uniform vec2 uRes; uniform vec3 uTint; uniform float uSheen; varying vec2 vUv; void main(){ vec2 uv = gl_FragCoord.xy / uRes; vec3 c = texture2D(tScene, uv).rgb * uTint; float s = smoothstep(0.35, 0.0, abs(vUv.x - vUv.y * 0.6 - 0.3)) * uSheen; gl_FragColor = vec4(c + vec3(s), 1.0); }' });
  }
}
