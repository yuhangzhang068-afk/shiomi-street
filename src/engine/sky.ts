// 程序化天空穹顶：昼夜两套颜色、卷云、月亮与西边余晖；F2 起由 z 向大气曲线驱动冷暖、深邃度与低空雾幕。
import * as THREE from 'three';
import type { Atmosphere } from '../core/atmosphere';

export interface Sky {
  mesh: THREE.Mesh;
  setAtmosphere(air: Atmosphere): void;
}

export function createSky(nightUniform: { value: number }): Sky {
  const uniforms = {
    uNight: nightUniform,
    uWarm: { value: 0.5 },
    uDeep: { value: 0.5 },
    uVeil: { value: 0.4 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(205, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uNight;uniform float uWarm;uniform float uDeep;uniform float uVeil;
 float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float t=clamp(d.y,0.,1.);float w=clamp(.5+.5*uWarm,0.,1.);
 float west=pow(max(0.,dot(d,normalize(vec3(-.66,.06,-.7)))),4.);
 vec3 horN=mix(vec3(.38,.52,.82),vec3(.95,.60,.42),w);
 vec3 midN=mix(vec3(.42,.46,.66),vec3(.64,.37,.52),w);
 vec3 topN=mix(vec3(.17,.25,.44),vec3(.07,.08,.28),uDeep);
 vec3 blue=mix(mix(horN,midN,smoothstep(0.,.36,t)),topN,smoothstep(.28,.86,t));
 blue=mix(blue,vec3(.62,.68,.78),uVeil*exp(-t*5.)*.42);
 blue+=vec3(.21,.10,.05)*west*exp(-t*4.)*(.35+.75*w);
 vec3 horD=mix(vec3(.74,.84,.94),vec3(.96,.86,.74),w);
 vec3 topD=mix(vec3(.30,.58,.86),vec3(.20,.42,.74),uDeep*.6);
 vec3 day=mix(horD,topD,smoothstep(0.,.82,t));
 vec2 skyUV=d.xz/(.26+max(d.y,.0));skyUV*=vec2(2.8,6.2);
 float cirrus=.54*noise2(skyUV)+.28*noise2(skyUV*2.05)+.13*noise2(skyUV*4.1)+.05*noise2(skyUV*8.);
 float clouds=smoothstep(.49,.78,cirrus)*smoothstep(.02,.24,t)*(1.-smoothstep(.50,.98,t));
 vec3 cloudN=mix(vec3(.50,.52,.62),vec3(.80,.53,.47),w);
 blue=mix(blue,cloudN,clouds*.42);
 day=mix(day,vec3(.91,.91,.86),clouds*.61);
 float moon=length(d-normalize(vec3(-.19,.40,-1.)));
 blue+=vec3(.77,.71,.58)*(1.-smoothstep(.012,.015,moon))*(.55+.55*uDeep)+.08*vec3(1.,.9,.8)*exp(-moon*34.)*(.7+.5*uDeep);
 vec3 c=mix(day,blue,uNight);
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`,
    })
  );
  mesh.renderOrder = -10;
  return {
    mesh,
    setAtmosphere(air) {
      uniforms.uWarm.value = air.skyWarm;
      uniforms.uDeep.value = air.skyDeep;
      uniforms.uVeil.value = air.skyVeil;
    },
  };
}
