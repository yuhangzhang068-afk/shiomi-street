// F3 多层远景（近山—远山—海—沿岸天际线—远处灯火—柔边雾带），层层大气透视。
import * as THREE from 'three';
import type { SolarState } from '../core/vista';
import { fbm } from './terrain';

export interface DistantScape {
  group: THREE.Group;
  update(time: number, solar?: SolarState): void;
}

function buildMountainRing(
  name: string,
  r: number,
  hBase: number,
  hAmp: number,
  hex: number,
  a0: number,
  a1: number,
  seed: number,
  segs = 88
): THREE.Mesh {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = a0 + (a1 - a0) * t;
    const taper = Math.pow(Math.sin(Math.PI * t), 0.85);
    const n =
      0.55 * fbm(Math.cos(a) * 3.1 + seed, Math.sin(a) * 3.1 - seed) +
      0.45 * fbm(Math.cos(a) * 7 - seed, Math.sin(a) * 7 + seed);
    const h = -5 + (hBase + hAmp * n) * taper;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 140;
    pos.push(x, -16, z, x, h, z);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, fog: true }));
  m.name = name;
  return m;
}

function buildCitySkyline(parent: THREE.Group): THREE.MeshBasicMaterial {
  // 沿岸半岛陆基 + 远端南向天际线（避免高楼悬空在海上或长在西侧山腰）
  const land = new THREE.Mesh(
    new THREE.BoxGeometry(240, 12, 130),
    new THREE.MeshBasicMaterial({ color: 0x3b4858, fog: true })
  );
  land.position.set(16, -7.8, 178);
  parent.add(land);

  const count = 34;
  const body = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x3c4666, fog: true }),
    count
  );
  body.name = 'distant-skyline';
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffd28e,
    toneMapped: false,
    transparent: true,
    opacity: 0.75,
    fog: true,
  });
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), glowMat, count * 3);
  lights.name = 'distant-city-lights';

  const d = new THREE.Object3D();
  let li = 0;
  for (let i = 0; i < count; i++) {
    const x = -85 + (i / (count - 1)) * 185 + ((i * 19) % 11) - 5;
    const z = 148 + ((i * 23) % 72);
    const w = 8 + ((i * 13) % 9);
    const dp = 8 + ((i * 17) % 8);
    const h = 12 + ((i * 29) % 28);
    d.position.set(x, h / 2 - 2.5, z);
    d.scale.set(w, h, dp);
    d.rotation.y = (i % 5) * 0.08 - 0.16;
    d.updateMatrix();
    body.setMatrixAt(i, d.matrix);
    for (let k = 0; k < 3; k++) {
      d.position.set(x + (k - 1) * w * 0.28, 3 + k * h * 0.26, z - dp * 0.52);
      d.scale.set(1.2, 1.1, 0.6);
      d.updateMatrix();
      lights.setMatrixAt(li++, d.matrix);
    }
  }
  body.instanceMatrix.needsUpdate = true;
  lights.instanceMatrix.needsUpdate = true;
  parent.add(body, lights);
  return glowMat;
}

function buildSea(): { mesh: THREE.Mesh; u: Record<string, { value: unknown }> } {
  const u = {
    uT: { value: 0 },
    uSD: { value: new THREE.Vector3(0.92, 0.14, 0.28) },
    uDa: { value: 0 },
    uDu: { value: 0.6 },
    uN: { value: 0.5 },
  };
  const g = new THREE.PlaneGeometry(660, 880, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(345, -2.85, -130);
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform float uT,uDa,uDu,uN;uniform vec3 uSD;
void main(){vec3 v=normalize(cameraPosition-vW),sd=normalize(uSD);
float w1=sin(vW.x*.09+uT*.6+sin(vW.z*.05)*.9),w2=sin(vW.z*.13-uT*.45+vW.x*.04);
vec3 s=mix(vec3(.18,.42,.62),vec3(.09,.17,.33),uN);
vec3 r=mix(mix(vec3(.58,.78,.94),vec3(.30,.36,.58),uN),vec3(.96,.68,.50),clamp(uDa*.85+uDu*.8,0.,1.));
s=mix(s,r,clamp(pow(1.-max(v.y,0.),3.)*.82+.14,0.,1.));
vec3 h=normalize(sd+v);
float gl=pow(max(dot(vec3(w1*.03,1.,w2*.03),h),0.),110.);
float bd=pow(max(dot(normalize(vec3(-v.x,0.,-v.z)),normalize(vec3(sd.x,0.,sd.z))),0.),16.);
vec3 sc=mix(vec3(1.,.94,.82),vec3(1.,.68,.44),clamp(uDa*.5+uDu*.7,0.,1.));
s+=sc*(gl*.8+bd*(.5+.5*(w1*.6+w2*.4))*.16)*(1.-uN*.4+clamp(uDa+uDu,0.,1.)*.35);
vec3 fc=mix(mix(vec3(.74,.83,.88),vec3(.36,.36,.54),uN),vec3(.95,.70,.56),clamp(uDa*.8+uDu*.7,0.,1.));
s=mix(s,fc,smoothstep(140.,560.,length(cameraPosition-vW)));
gl_FragColor=vec4(pow(max(s,vec3(0.)),vec3(2.2)),1.);
#include <colorspace_fragment>}`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'f3-coastal-sea';
  return { mesh, u };
}

function buildMistBands(parent: THREE.Group): { meshes: THREE.Mesh[]; color: { value: THREE.Color } } {
  const color = { value: new THREE.Color(0xdccad8) };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uCol: color },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 vU;uniform vec3 uCol;void main(){float a=sin(vU.x*3.14159)*pow(sin(vU.y*3.14159),1.8)*.20;gl_FragColor=vec4(uCol,a);}',
  });
  const meshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(380 + i * 65, 22 + i * 5), mat);
    m.position.set(-40 + i * 48, 12 + i * 8, -245 - i * 48);
    m.rotation.y = (i - 1.5) * 0.25;
    m.renderOrder = -1;
    meshes.push(m);
    parent.add(m);
  }
  return { meshes, color };
}

export function createDistantScape(): DistantScape {
  const group = new THREE.Group();
  group.name = 'f3-distant-scape';
  const nearW = buildMountainRing('near-hills-west', 180, 18, 48, 0x4b6268, Math.PI * 0.62, Math.PI * 1.72, 1.3);
  const farN = buildMountainRing('far-mountains-north', 330, 36, 92, 0x5c6892, Math.PI * 0.45, Math.PI * 1.92, 4.7);
  const cape = buildMountainRing('far-cape-east', 430, 22, 60, 0x6c739e, -0.55, 0.36, 9.1, 44);
  const { mesh: sea, u } = buildSea();
  const glowMat = buildCitySkyline(group);
  const mist = buildMistBands(group);
  group.add(nearW, farN, cape, sea);

  return {
    group,
    update(time, solar) {
      u.uT.value = time;
      if (solar) {
        (u.uSD.value as THREE.Vector3).set(solar.sunDir[0], solar.sunDir[1], solar.sunDir[2]);
        u.uDa.value = solar.dawn;
        u.uDu.value = solar.dusk;
        u.uN.value = solar.nightMix;
        glowMat.opacity = 0.08 + solar.cityGlow * 0.88;
        const w = Math.min(1, solar.dawn + solar.dusk);
        const nm = solar.nightMix;
        (nearW.material as THREE.MeshBasicMaterial).color
          .setHex(0x4b6268)
          .lerp(new THREE.Color(0x6e5968), w * 0.45)
          .lerp(new THREE.Color(0x2d3a54), nm * 0.4);
        (farN.material as THREE.MeshBasicMaterial).color
          .setHex(0x5c6892)
          .lerp(new THREE.Color(0xa6747e), w * 0.5)
          .lerp(new THREE.Color(0x30365c), nm * 0.42);
        (cape.material as THREE.MeshBasicMaterial).color
          .setHex(0x6c739e)
          .lerp(new THREE.Color(0xc98b80), w * 0.58)
          .lerp(new THREE.Color(0x363a62), nm * 0.38);
        mist.color.value
          .setHex(0xdccad8)
          .lerp(new THREE.Color(0xf6be9e), w * 0.55)
          .lerp(new THREE.Color(0x6f759a), nm * 0.45);
      }
      mist.meshes.forEach((b, i) => {
        b.position.x = -40 + i * 48 + Math.sin(time * 0.04 + i * 1.7) * 14;
      });
    },
  };
}
