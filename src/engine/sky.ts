// 程序化天空穹顶：昼夜两套颜色、卷云、月亮与西边余晖。
import * as THREE from 'three';

export function createSky(nightUniform: { value: number }): THREE.Mesh {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(205, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uNight: nightUniform },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uNight;
 float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float t=clamp(d.y,0.,1.);float west=pow(max(0.,dot(d,normalize(vec3(-.66,.06,-.7)))),4.);
 vec3 blue=mix(vec3(.55,.51,.54),vec3(.125,.21,.36),smoothstep(0.,.67,t));
 blue+=vec3(.19,.08,.03)*west*exp(-t*4.);
 vec3 day=mix(vec3(.80,.84,.83),vec3(.28,.57,.84),smoothstep(0.,.82,t));
 vec2 skyUV=d.xz/(.26+max(d.y,.0));skyUV*=vec2(2.8,6.2);
 float cirrus=.54*noise2(skyUV)+.28*noise2(skyUV*2.05)+.13*noise2(skyUV*4.1)+.05*noise2(skyUV*8.);
 float clouds=smoothstep(.49,.78,cirrus)*smoothstep(.02,.24,t)*(1.-smoothstep(.50,.98,t));
 blue=mix(blue,vec3(.63,.49,.49),clouds*.40);day=mix(day,vec3(.91,.91,.86),clouds*.61);
 float moon=length(d-normalize(vec3(-.19,.40,-1.)));
 blue+=vec3(.77,.71,.58)*(1.-smoothstep(.012,.015,moon))+.08*vec3(1.,.9,.8)*exp(-moon*34.);
 vec3 c=mix(day,blue,uNight);
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`,
    })
  );
  sky.renderOrder = -10;
  return sky;
}
