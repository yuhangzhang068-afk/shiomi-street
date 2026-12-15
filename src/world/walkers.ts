// 行人：程序化人形、行走动画与实例化合批。
import * as THREE from 'three';
import { pick, rand, range } from './random';

export interface Walker {
  group: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  origin: number;
  x: number;
  phase: number;
  speed: number;
  direction: number;
}

export const walkers: Walker[] = [];

function pedestrian(scene: THREE.Scene, index: number): void {
  const group = new THREE.Group();
  const coat = pick(['#6e7e83', '#b68b71', '#8b6558', '#72765a', '#656b77', '#a79a89']);
  const mats: Record<string, THREE.MeshStandardMaterial> = {};
  function part(geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number): THREE.Mesh {
    let mat = mats[color];
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      mats[color] = mat;
    }
    const o = new THREE.Mesh(geometry, mat);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  }
  const sphere = new THREE.SphereGeometry(1, 9, 7);
  const skin = pick(['#bc9275', '#caab8e', '#af8873']);
  const ell = (c: string, x: number, y: number, z: number, a: number, b: number, d: number): THREE.Mesh => {
    const o = part(sphere, c, x, y, z);
    o.scale.set(a, b, d);
    return o;
  };
  const tee = pick(['#c6b79e', '#788d8b', '#484f57', '#d2baa4']);
  const hair = pick(['#3d3834', '#534438', '#4f4c49']);
  const torso = part(new THREE.CylinderGeometry(0.184, 0.194, 0.46, 10), coat, 0, 1.035, 0);
  torso.scale.z = 0.73;
  ell(coat, 0, 1.245, 0, 0.207, 0.09, 0.136);
  ell(tee, 0, 1.285, 0.012, 0.111, 0.052, 0.094);
  ell(skin, 0, 1.344, 0, 0.075, 0.1, 0.072);
  ell(skin, 0, 1.48, 0.012, 0.125, 0.161, 0.126);
  ell(hair, 0, 1.55, -0.02, 0.132, 0.115, 0.13);
  ell(skin, 0, 1.465, 0.129, 0.032, 0.04, 0.034);
  for (const k of [-1, 1]) {
    ell(skin, k * 0.12, 1.472, 0, 0.022, 0.04, 0.027);
    ell('#443c38', k * 0.048, 1.5, 0.12, 0.014, 0.01, 0.009);
  }
  if (index % 3 === 0) {
    ell('#90785a', 0, 1.642, -0.03, 0.157, 0.059, 0.151);
    ell('#90785a', 0, 1.612, 0.08, 0.15, 0.019, 0.134);
  } else if (index % 3 === 1) {
    ell(hair, 0, 1.46, -0.11, 0.114, 0.146, 0.063);
    ell(hair, -0.06, 1.405, -0.14, 0.071, 0.12, 0.064);
  }
  if (index % 2 === 1) {
    ell('#675b4b', 0, 1.04, -0.171, 0.159, 0.21, 0.089);
    for (const k of [-1, 1]) ell('#5a5246', k * 0.119, 1.15, 0.108, 0.022, 0.151, 0.029);
  } else {
    for (let j = 0; j < 3; j++) ell('#c3aa83', 0, 1.14 - j * 0.09, 0.144, 0.01, 0.011, 0.009);
  }

  const legs: THREE.Group[] = [];
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.094, 0.79, 0);
    group.add(hip);
    const leg = ell('#485057', 0, 0, 0, 0.074, 0.346, 0.082);
    hip.add(leg);
    leg.position.y = -0.29;
    const shoe = ell('#3f4140', 0, 0, 0, 0.081, 0.065, 0.14);
    hip.add(shoe);
    shoe.position.set(0, -0.62, 0.042);
    legs.push(hip);
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.198, 1.21, 0);
    group.add(shoulder);
    const arm = ell(coat, 0, 0, 0, 0.065, 0.21, 0.072);
    shoulder.add(arm);
    arm.position.y = -0.16;
    const hand = ell(skin, 0, 0, 0, 0.053, 0.1, 0.054);
    shoulder.add(hand);
    hand.position.y = -0.36;
    arms.push(shoulder);
  }
  const side = index % 2 === 0 ? -1 : 1;
  const z = 89 - index * 10.9;
  const x = side * range(3.0, 4.5);
  const factor = range(0.95, 1.11);
  group.scale.setScalar(factor);
  group.position.set(x, 0.06, z);
  scene.add(group);
  walkers.push({
    group,
    legs,
    arms,
    origin: z,
    x,
    phase: rand() * 6.28,
    speed: range(0.42, 0.74),
    direction: index % 3 === 0 ? -1 : 1,
  });
}

export function spawnPedestrians(scene: THREE.Scene): void {
  for (let i = 0; i < 17; i++) pedestrian(scene, i);
}

export function animateWalkers(t: number, dt: number): void {
  for (const p of walkers) {
    let z = p.group.position.z + p.speed * p.direction * dt;
    if (z > 96 || z < -96) {
      p.direction *= -1;
      z = Math.max(-96, Math.min(96, z));
    }
    p.group.position.z = z;
    p.group.rotation.y = p.direction > 0 ? 0 : Math.PI;
    const swing = Math.sin(t * (3.5 + p.speed) + p.phase) * 0.35;
    p.legs[0]!.rotation.x = swing;
    p.legs[1]!.rotation.x = -swing;
    p.arms[0]!.rotation.x = -swing * 0.8;
    p.arms[1]!.rotation.x = swing * 0.8;
  }
}

// Batch articulated parts by geometry so all people share two draw calls.
export function batchWalkers(scene: THREE.Scene): () => void {
  const parts: THREE.Mesh[] = [];
  for (const p of walkers) {
    scene.remove(p.group);
    p.group.traverse((o) => {
      if (o instanceof THREE.Mesh) parts.push(o);
    });
  }
  const groups = new Map<string, THREE.Mesh[]>();
  for (const o of parts) {
    const key = o.geometry.type;
    const list = groups.get(key) ?? [];
    list.push(o);
    groups.set(key, list);
  }
  const batches: Array<{ mesh: THREE.InstancedMesh; list: THREE.Mesh[] }> = [];
  for (const list of groups.values()) {
    const mesh = new THREE.InstancedMesh(
      list[0]!.geometry,
      new THREE.MeshStandardMaterial({ roughness: 0.88 }),
      list.length
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    list.forEach((o, i) => mesh.setColorAt(i, (o.material as THREE.MeshStandardMaterial).color));
    scene.add(mesh);
    batches.push({ mesh, list });
  }
  return () => {
    walkers.forEach((p) => p.group.updateMatrixWorld(true));
    for (const { mesh, list } of batches) {
      list.forEach((o, i) => mesh.setMatrixAt(i, o.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
