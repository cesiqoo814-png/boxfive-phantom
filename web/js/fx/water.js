import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NOISE } from '../glsl.js';

// Dark lake surface: planar reflection, distorted by slow swell and click ripples.
export function lake(w, d, o = {}) {
  const shader = {
    name: 'LakeShader',
    uniforms: {
      color: { value: new THREE.Color(o.color ?? 0x7f8a90) }, tDiffuse: { value: null }, textureMatrix: { value: null },
      uTime: { value: 0 }, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uDark: { value: o.dark ?? 0.012 },
    },
    vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vUv = textureMatrix*vec4(position,1.); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime, uDark; uniform vec4 uRip[6]; varying vec4 vUv; varying vec3 vW;
      #include <logdepthbuf_pars_fragment>
      ${NOISE}
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p = vW.xz;
        vec2 dis = vec2(vnoise(vec3(p*1.3, uTime*.25))-.5, vnoise(vec3(p*1.3+9., uTime*.25))-.5)*.035;
        dis += vec2(vnoise(vec3(p*5., uTime*.6))-.5, vnoise(vec3(p*5.+3., uTime*.6))-.5)*.012;
        for (int i=0;i<6;i++){ vec4 r = uRip[i]; float age = uTime - r.z; if (age < 0. || age > 5.) continue;
          vec2 dd = p - r.xy; float L = length(dd); float wave = sin((L - age*1.6)*14.)*exp(-abs(L-age*1.6)*3.)*exp(-age*.7);
          dis += normalize(dd+1e-4)*wave*.03*r.w; }
        vec4 uv = vUv; uv.xy += dis*uv.w;
        vec3 base = texture2DProj(tDiffuse, uv).rgb;
        vec3 V = normalize(cameraPosition - vW); float fres = .25 + .75*pow(1.-max(V.y,0.), 4.);
        gl_FragColor = vec4(base*color*fres + vec3(.01,.015,.02)*uDark*60., 1.);
      }`,
  };
  const geo = new THREE.PlaneGeometry(w, d);
  const r = new Reflector(geo, { textureWidth: Math.floor(innerWidth * 0.6), textureHeight: Math.floor(innerHeight * 0.6), clipBias: 0.003, shader, multisample: 0 });
  r.rotation.x = -Math.PI / 2;
  let ri = 0;
  r.userData.update = (t) => { r.material.uniforms.uTime.value = t; };
  r.userData.ripple = (x, z, t, a = 1) => { r.material.uniforms.uRip.value[ri++ % 6].set(x, z, t, a); };
  return r;
}
