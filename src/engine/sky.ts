// 程序化天空穹顶：昼夜、日出/日落太阳盘、体积光束、卷云与月亮；F2 起由 z 向大气曲线驱动冷暖。
import * as THREE from 'three';
import type { Atmosphere } from '../core/atmosphere';
import type { SolarState } from '../core/vista';

export interface Sky {
  mesh: THREE.Mesh;
  setAtmosphere(air: Atmosphere, solar?: SolarState): void;
}

export function createSky(nightUniform: { value: number }): Sky {
  const uniforms = {
    uNight: nightUniform,
    uWarm: { value: 0.5 },
    uDeep: { value: 0.5 },
    uVeil: { value: 0.4 },
    uSunDir: { value: new THREE.Vector3(-0.78, 0.14, 0.6) },
    uDawn: { value: 0 },
    uDusk: { value: 0 },
    uSunVis: { value: 0 },
    uGodRay: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(650, 40, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uNight;uniform float uWarm;uniform float uDeep;uniform float uVeil;
 uniform vec3 uSunDir;uniform float uDawn;uniform float uDusk;uniform float uSunVis;uniform float uGodRay;
 float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float t=clamp(d.y,0.,1.);float w=clamp(.5+.5*uWarm,0.,1.);
 vec3 sd=normalize(uSunDir);float sDot=max(0.,dot(d,sd));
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
 vec3 c=mix(day,blue,uNight);
 // 日出与日落天空渐变（桃金→珊瑚粉→靛蓝）
 vec3 dawnCol=mix(vec3(1.,.74,.52),mix(vec3(.96,.62,.66),vec3(.26,.46,.72),smoothstep(.22,.85,t)),smoothstep(.0,.42,t));
 vec3 duskCol=mix(vec3(1.,.55,.32),mix(vec3(.78,.36,.56),vec3(.18,.16,.42),smoothstep(.24,.88,t)),smoothstep(.0,.40,t));
 c=mix(c,dawnCol,clamp(uDawn*.92,0.,1.));
 c=mix(c,duskCol,clamp(uDusk*.90,0.,1.));
 // 卷云（受日出/日落染暖）
 vec2 skyUV=d.xz/(.26+max(d.y,.0));skyUV*=vec2(2.8,6.2);
 float cirrus=.54*noise2(skyUV)+.28*noise2(skyUV*2.05)+.13*noise2(skyUV*4.1)+.05*noise2(skyUV*8.);
 float clouds=smoothstep(.49,.78,cirrus)*smoothstep(.02,.24,t)*(1.-smoothstep(.50,.98,t));
 vec3 cloudCol=mix(vec3(.91,.91,.86),mix(vec3(.50,.52,.62),vec3(.80,.53,.47),w),uNight);
 cloudCol=mix(cloudCol,vec3(1.,.80,.62),clamp(uDawn*.85+uDusk*.75,0.,1.));
 c=mix(c,cloudCol,clouds*(.46+.15*(1.-uNight)));
 // 太阳盘、柔和散射光晕与克制的体积光束（避免过曝泛黄）
 float sDist=length(d-sd);
 float ang=atan(d.y-sd.y,dot(d-sd,normalize(vec3(-sd.z,0.,sd.x))));
 float shafts=smoothstep(.32,.96,.5+.5*sin(ang*12.+noise2(vec2(ang*3.5,1.7))*1.6));
 float rayMask=pow(sDot,8.)*smoothstep(.06,.20,sDist)*smoothstep(-.02,.18,d.y)*(1.-smoothstep(.38,.78,d.y))*shafts;
 vec3 sunCol=mix(vec3(1.,.93,.82),vec3(1.,.72,.50),clamp(uDusk*.65+uDawn*.45,0.,1.));
 c+=sunCol*pow(sDot,20.)*(.18*uSunVis+.20*uGodRay);
 c+=sunCol*rayMask*.11*uGodRay;
 float sunDisk=1.-smoothstep(.018,.028,sDist);
 c+=mix(vec3(1.,.97,.90),vec3(1.,.86,.64),uDusk*.35)*sunDisk*.92*uSunVis;
 // 月亮（夜里可见）
 float moon=length(d-normalize(vec3(-.19,.40,-1.)));
 c+=(vec3(.77,.71,.58)*(1.-smoothstep(.012,.015,moon))*(.55+.55*uDeep)+.08*vec3(1.,.9,.8)*exp(-moon*34.)*(.7+.5*uDeep))*uNight*(1.-uDawn*.8);
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`,
    })
  );
  mesh.renderOrder = -10;
  return {
    mesh,
    setAtmosphere(air, solar) {
      uniforms.uWarm.value = air.skyWarm;
      uniforms.uDeep.value = air.skyDeep;
      uniforms.uVeil.value = air.skyVeil;
      if (solar) {
        uniforms.uSunDir.value.set(solar.sunDir[0], solar.sunDir[1], solar.sunDir[2]);
        uniforms.uDawn.value = solar.dawn;
        uniforms.uDusk.value = solar.dusk;
        uniforms.uSunVis.value = solar.sunVisible;
        uniforms.uGodRay.value = solar.godRay;
      }
    },
  };
}
