// 雨的视觉：相机周围的线段雨滴（LineSegments）+ 地面雨点涟漪（Points 着色器），强度由 0..1 插值控制。
import * as THREE from 'three';

export interface RainField {
  mesh: THREE.LineSegments;
  splash: THREE.Points;
  setStrength(value: number): void;
  update(dt: number, camera: THREE.Camera): void;
}

const DROPS = 900;
const TOP = 14;
const SPEED = 15;
const SPLASHES = 260;

function createSplashes(scene: THREE.Scene): {
  points: THREE.Points;
  time: { value: number };
  strength: { value: number };
} {
  const positions = new Float32Array(SPLASHES * 3);
  const phases = new Float32Array(SPLASHES);
  for (let i = 0; i < SPLASHES; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 1] = 0.03;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    phases[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const time = { value: 0 };
  const strength = { value: 0 };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: time, uStrength: strength },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      uniform float uStrength;
      varying float vCycle;
      void main() {
        vCycle = fract(uTime * 1.55 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (3.0 + 13.0 * vCycle) * (24.0 / max(2.0, -mv.z)) * (0.4 + 0.6 * uStrength);
      }`,
    fragmentShader: `
      varying float vCycle;
      uniform float uStrength;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d);
        float ring = smoothstep(0.06, 0.0, abs(r - (0.16 + 0.28 * vCycle)));
        float alpha = ring * (1.0 - vCycle) * 0.55 * uStrength;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(0.78, 0.88, 0.96, alpha);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 1;
  scene.add(points);
  return { points, time, strength };
}

export function createRain(scene: THREE.Scene): RainField {
  const positions = new Float32Array(DROPS * 2 * 3);
  for (let i = 0; i < DROPS; i++) {
    const x = (Math.random() - 0.5) * 26;
    const y = Math.random() * TOP;
    const z = (Math.random() - 0.5) * 26;
    positions[i * 6] = x;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x + 0.04;
    positions[i * 6 + 4] = y - 0.55;
    positions[i * 6 + 5] = z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color: 0xbcd6ea, transparent: true, opacity: 0, depthWrite: false });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const splash = createSplashes(scene);

  function setStrength(value: number): void {
    const clamped = Math.max(0, Math.min(1, value));
    material.opacity = clamped * 0.55;
    mesh.visible = clamped > 0.02;
    splash.strength.value = clamped;
    splash.points.visible = clamped > 0.02;
  }

  function update(dt: number, camera: THREE.Camera): void {
    if (!mesh.visible) return;
    mesh.position.set(camera.position.x, 0, camera.position.z);
    splash.points.position.set(camera.position.x, 0, camera.position.z);
    splash.time.value += Math.min(0.1, dt);
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const fall = Math.min(0.1, dt) * SPEED;
    for (let i = 0; i < DROPS; i++) {
      let y = arr[i * 6 + 1] - fall;
      let y2 = arr[i * 6 + 4] - fall;
      if (y < 0) {
        y += TOP;
        y2 += TOP;
      }
      arr[i * 6 + 1] = y;
      arr[i * 6 + 4] = y2;
    }
    attr.needsUpdate = true;
  }

  return { mesh, splash: splash.points, setStrength, update };
}
