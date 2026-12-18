// 玻璃幕墙与潮湿路面的实时反射。
import * as THREE from 'three';

export const panes: THREE.Mesh[] = [];
/** 玻璃上的雨痕强度（0 晴..1 雨），由主循环随天气插值写入。 */
export const glassRain = { value: 0 };
const glazings: number[][] = [];

export function addGlass(x: number, z: number, y: number, w: number, h: number, side: number): void {
  // Two vertices per corner are shared. A continuous facade has one transparent draw call.
  const index = side === 1 ? 1 : 0;
  const verts = (glazings[index] ??= []);
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    verts.push(x, y + (dy * h) / 2, z + (dx * w) / 2);
  }
}

export function createGlass(scene: THREE.Scene, night: { value: number }): void {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { night, rain: glassRain },
    vertexShader: `
 varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;uniform float night;uniform float rain;
 void main(){
 vec3 d=normalize(p-cameraPosition);d.x=-d.x;
 float t=(-sign(p.x)*9.-p.x)/(abs(d.x)<.001?.001:d.x);
 vec3 hit=p+d*t;
 vec2 grid=vec2(hit.z*.40,hit.y*.36);vec2 cell=fract(grid);
 float win=step(.21,cell.x)*step(cell.x,.80)*step(.25,cell.y)*step(cell.y,.77);
 float ground=1.-smoothstep(3.1,4.1,hit.y);
 float glow=smoothstep(.02,.7,sin(floor(grid.x)*24.7+floor(grid.y)*47.8));
 vec3 wall=mix(vec3(.18,.24,.28),vec3(.68,.60,.47),win*glow);
 vec3 reflected=mix(wall,mix(vec3(.19,.24,.25),vec3(.82,.59,.37),smoothstep(.1,.8,cell.x)),ground);
 float fres=pow(1.-abs(d.x),2.);
 // 雨天：玻璃上增加冷色纵向雨痕与轻微雾化，晴夜保持原有暖窗反射
 float streak=smoothstep(.55,.95,sin(hit.z*38.+sin(hit.y*2.6+night*5.)*1.4)*.5+.5);
 vec3 rainy=reflected*vec3(.82,.90,1.)+vec3(.06,.08,.10)*streak;
 reflected=mix(reflected,rainy,rain*.75);
 float alpha=.075+.28*fres+rain*.05;
 gl_FragColor=vec4(reflected*(1.-.20*night),alpha);
 }`,
  });
  for (const data of glazings) {
    if (!data) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 1;
    scene.add(mesh);
    panes.push(mesh);
  }
}

export const reflection = { tex: { value: null as THREE.Texture | null }, matrix: { value: new THREE.Matrix4() } };

export function createRoadReflection(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  ground: readonly THREE.Mesh[]
): (t: number) => void {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const target = new THREE.WebGLRenderTarget(384, Math.max(160, Math.round((384 * size.y) / size.x)), {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  reflection.tex.value = target.texture;
  const mirrored = new THREE.PerspectiveCamera();
  const direction = new THREE.Vector3();
  const up = new THREE.Vector3();
  const previous = new THREE.Vector3(1e4, 0, 0);
  const lastDir = new THREE.Vector3();
  let stamp = -1;
  return (t: number) => {
    camera.getWorldDirection(direction);
    if (stamp >= 0 && t - stamp < 0.12) return;
    if (
      stamp >= 0 &&
      t - stamp < 1.6 &&
      camera.position.distanceToSquared(previous) < 0.012 &&
      direction.distanceToSquared(lastDir) < 0.00015
    )
      return;
    stamp = t;
    previous.copy(camera.position);
    lastDir.copy(direction);
    mirrored.copy(camera, false);
    mirrored.position.y = 0.036 - camera.position.y;
    direction.y *= -1;
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    up.y *= -1;
    mirrored.up.copy(up);
    mirrored.lookAt(direction.add(mirrored.position));
    mirrored.updateMatrixWorld();
    reflection.matrix.value.multiplyMatrices(mirrored.projectionMatrix, mirrored.matrixWorldInverse);
    for (const g of ground) g.visible = false;
    const shadowUpdate = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, mirrored);
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate = shadowUpdate;
    for (const g of ground) g.visible = true;
  };
}
