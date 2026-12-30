// A road at dusk: three painted lines that run past, fading into the ground at both ends.
import * as THREE from 'three';
import {ROAD_Y, SIDE} from '../landing/car-lines.js';
export function buildRoad() {
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {on: {value: 0}, gone: {value: 0}},
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // p.x runs backwards along the car, p.y to its right. Broken line: 3 m painted, 6 m bare.
    fragmentShader: `varying vec2 p;uniform float on,gone;
      float line(float y,float w){float d=fwidth(p.y);return 1.-smoothstep(w-d,w+d,abs(p.y-y));}
      void main(){float x=mod(p.x-gone,9.),e=fwidth(p.x)+.01;float dash=smoothstep(0.,e,x)*(1.-smoothstep(3.,3.+e,x));
        float a=line(-1.75,.055)*dash+line(1.85,.05)*.6;a*=(1.-smoothstep(8.,24.,abs(p.x)))*on*.85;if(a<.004)discard;gl_FragColor=vec4(.95,.9,.8,a);
        #include <colorspace_fragment>
      }`});
  const root = new THREE.Mesh(new THREE.PlaneGeometry(60, 10).rotateX(0), m);root.rotation.x = -Math.PI / 2;root.position.set(1.5, ROAD_Y / 1000 - .002, -SIDE / 1000);
  return {root, set(on, metres) { root.visible = on > .004;m.uniforms.on.value = on;m.uniforms.gone.value = metres; }};
}
