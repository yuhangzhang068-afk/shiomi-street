// 街坊 NPC：Yuka 车辆/寻路/跟随路径驱动，12 位有名字人物按作息在街上、店里和家里移动。
// 模型为自有的暖色低面数人形（围裙、围巾、帽子与随身包区分职业），删除旧的手写行人滑动逻辑。
import * as THREE from 'three';
import { Dijkstra, Edge, EntityManager, FollowPathBehavior, Graph, Node, Path, Vector3, Vehicle } from 'yuka';
import { scheduleAt } from '../core/worldModel';
import type { DayPeriod, WorldModel, WorldNpc } from '../core/worldModel';
import type { CharacterInstance } from './characterModels';

type Accent = {
  coat: string;
  trousers: string;
  scarf: string;
  hair: string;
  skin: string;
  hat?: string;
  apron?: string;
};

const PALETTES: Record<string, Accent> = {
  mina: { coat: '#7a4437', trousers: '#3d3d46', scarf: '#e6c28b', hair: '#3b2e2a', skin: '#d1ab8e', apron: '#e8d7b8' },
  sho: { coat: '#4b705c', trousers: '#4c4c50', scarf: '#c4d0a8', hair: '#40362b', skin: '#cda789', apron: '#dbcba9' },
  rin: { coat: '#2f4e61', trousers: '#343943', scarf: '#bfd5d2', hair: '#2e3038', skin: '#d6b195' },
  kaito: { coat: '#263f53', trousers: '#303844', scarf: '#e0b45c', hair: '#34312e', skin: '#c7a286', hat: '#223447' },
  haru: { coat: '#8a5e42', trousers: '#43444a', scarf: '#e7d1af', hair: '#57463b', skin: '#cfaa8f', apron: '#604638' },
  nana: { coat: '#789779', trousers: '#4f5459', scarf: '#f0c7bc', hair: '#493d33', skin: '#d5ae91', apron: '#ddc29d' },
  sora: { coat: '#48627a', trousers: '#3c424d', scarf: '#e4d6b7', hair: '#5e5660', skin: '#d2ad93' },
  yui: { coat: '#79aea7', trousers: '#394b52', scarf: '#fff1cb', hair: '#534133', skin: '#d6b193', apron: '#e9d7b9' },
  ren: { coat: '#a18b6c', trousers: '#454647', scarf: '#788c88', hair: '#3d3934', skin: '#c9a383', apron: '#6e6559' },
  mika: { coat: '#5e537d', trousers: '#353746', scarf: '#bad9e0', hair: '#57424f', skin: '#d3ad91', hat: '#493f61' },
  gen: { coat: '#7d6543', trousers: '#3b3e42', scarf: '#d8b16c', hair: '#514a47', skin: '#caa58a', hat: '#5e4c36' },
  tsumugi: {
    coat: '#ad7356',
    trousers: '#49464d',
    scarf: '#f2e2bc',
    hair: '#4b392c',
    skin: '#d6b092',
    apron: '#eadcc0',
    hat: '#c6a87f',
  },
};

const FALLBACK: Accent = { coat: '#6d7a7c', trousers: '#3c4048', scarf: '#d6c19d', hair: '#3e3832', skin: '#d0aa8d' };

interface NpcRuntime {
  npc: WorldNpc;
  group: THREE.Group;
  vehicle: Vehicle;
  legs: THREE.Group[];
  arms: THREE.Group[];
  place: string;
  behavior: string;
  phase: number;
  path: Path;
  speed: number;
  model: CharacterInstance | null;
  /** 当前踱步目标（stroll/patrol/walk/deliver 行为在作息地点附近来回走）。 */
  wander: { x: number; z: number } | null;
  wanderSeed: number;
}

const MOVING = new Set(['stroll', 'patrol', 'walk', 'deliver']);

export interface NpcPosition {
  x: number;
  z: number;
  place: string;
  placeName: string;
  behavior: string;
  period: DayPeriod;
  moving: boolean;
}

export interface NpcField {
  count: number;
  update(delta: number, minutes: number, period: DayPeriod): void;
  positions(): Record<string, NpcPosition>;
}

function capsule(r: number, length: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, length, 4, 8), material);
  mesh.castShadow = true;
  return mesh;
}

function buildFigure(
  npc: WorldNpc,
  accent: Accent
): {
  group: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
} {
  const group = new THREE.Group();
  group.name = `npc-${npc.id}`;
  const mat = (color: string, rough = 0.86): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true });
  const coat = mat(accent.coat);
  const trousers = mat(accent.trousers);
  const skin = mat(accent.skin, 0.78);
  const hair = mat(accent.hair, 0.92);
  const scarf = mat(accent.scarf);

  const torso = capsule(0.175, 0.38, coat);
  torso.position.y = 1.06;
  torso.scale.z = 0.82;
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 10), coat);
  hips.position.y = 0.82;
  hips.castShadow = true;
  const neck = capsule(0.07, 0.07, skin);
  neck.position.y = 1.38;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 9), skin);
  head.position.y = 1.52;
  head.scale.set(0.93, 1.02, 0.97);
  head.castShadow = true;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
  hairCap.position.set(0, 1.55, -0.012);
  hairCap.rotation.x = -0.12;
  hairCap.castShadow = true;
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.07), hair);
  fringe.position.set(0, 1.615, 0.09);
  fringe.rotation.x = 0.18;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.065, 5), skin);
  nose.position.set(0, 1.51, 0.128);
  nose.rotation.x = Math.PI / 2;
  const eyeMat = mat('#292a2c', 0.5);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), eyeMat);
    eye.position.set(side * 0.047, 1.545, 0.12);
    group.add(eye);
  }
  group.add(torso, hips, neck, head, hairCap, fringe, nose);

  if (accent.apron) {
    const apronMat = mat(accent.apron);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.58, 0.035), apronMat);
    apron.position.set(0, 1.03, 0.154);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.03), apronMat);
    bib.position.set(0, 1.3, 0.145);
    group.add(apron, bib);
  }
  if (accent.scarf) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.036, 6, 12), scarf);
    ring.position.y = 1.38;
    ring.rotation.x = Math.PI / 2;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.33, 0.035), scarf);
    tail.position.set(0.09, 1.2, 0.125);
    tail.rotation.z = -0.13;
    group.add(ring, tail);
  }
  if (accent.hat) {
    const hatMat = mat(accent.hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 10), hatMat);
    crown.position.y = 1.66;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.022, 12), hatMat);
    brim.position.y = 1.61;
    group.add(crown, brim);
  }
  // 斜挎包 / 小工具包让职业轮廓更明确。
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.09), mat('#6b513b', 0.9));
  bag.position.set(-0.2, 0.98, -0.03);
  bag.rotation.z = 0.1;
  bag.castShadow = true;
  group.add(bag);

  const legs: THREE.Group[] = [];
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0.78, 0);
    const leg = capsule(0.068, 0.48, trousers);
    leg.position.y = -0.3;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.08, 0.22), mat('#343538', 0.88));
    shoe.position.set(0, -0.61, 0.045);
    shoe.castShadow = true;
    hip.add(leg, shoe);
    group.add(hip);
    legs.push(hip);

    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 1.24, 0);
    const armMat = npc.role.includes('咖啡') || npc.role.includes('烘焙') ? mat('#d8c3a0') : coat;
    const arm = capsule(0.057, 0.39, armMat);
    arm.position.y = -0.23;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), skin);
    hand.position.y = -0.47;
    hand.castShadow = true;
    shoulder.add(arm, hand);
    shoulder.rotation.z = side * 0.075;
    group.add(shoulder);
    arms.push(shoulder);
  }
  return { group, legs, arms };
}

function buildGraph(model: WorldModel): {
  graph: Graph;
  indexOf: Map<string, number>;
  points: Map<number, Vector3>;
} {
  // Yuka 的 Graph 只存拓扑，坐标由项目自己维护，路径点用 Yuka Vector3 供 FollowPathBehavior 计算。
  const graph = new Graph();
  const indexOf = new Map<string, number>();
  const points = new Map<number, Vector3>();
  const entries = Object.entries(model.places);
  entries.forEach(([id, place], index) => {
    const node = new Node(index);
    graph.addNode(node);
    indexOf.set(id, index);
    points.set(index, new Vector3(place.x, 0, place.z));
  });
  const link = (a: number, b: number): void => {
    if (a === b) return;
    const pa = points.get(a)!;
    const pb = points.get(b)!;
    const len = pa.distanceTo(pb);
    if (!graph.hasEdge(a, b)) graph.addEdge(new Edge(a, b, len));
    if (!graph.hasEdge(b, a)) graph.addEdge(new Edge(b, a, len));
  };
  const streets = entries.filter(([, p]) => p.kind === 'street').sort((a, b) => a[1].z - b[1].z);
  for (let i = 0; i < streets.length - 1; i++) {
    link(indexOf.get(streets[i]![0])!, indexOf.get(streets[i + 1]![0])!);
  }
  for (const [id, place] of entries) {
    if (place.kind === 'street') continue;
    let nearest = streets[0]![0];
    let best = Infinity;
    for (const [sid, sp] of streets) {
      const d = (sp.x - place.x) ** 2 + (sp.z - place.z) ** 2;
      if (d < best) {
        best = d;
        nearest = sid;
      }
    }
    link(indexOf.get(id)!, indexOf.get(nearest)!);
  }
  return { graph, indexOf, points };
}

export function buildNpcs(
  scene: THREE.Scene,
  model: WorldModel,
  minutes = 18 * 60 + 40,
  period: DayPeriod = 'evening'
): NpcField {
  const { graph, indexOf, points } = buildGraph(model);
  const manager = new EntityManager();
  const runtime: NpcRuntime[] = [];
  let time = 0;
  let currentPeriod: DayPeriod = period;

  function reroute(run: NpcRuntime, placeId: string): void {
    const from = indexOf.get(run.place) ?? 0;
    const to = indexOf.get(placeId) ?? 0;
    const search = new Dijkstra(graph, from, to);
    search.search();
    const indices = search.found ? (search.getPath() as number[]) : [from, to];
    const path = new Path();
    path.add(run.vehicle.position.clone());
    for (const index of indices) path.add(points.get(index)!.clone());
    if (indices.at(-1) !== to) path.add(points.get(to)!.clone());
    run.path = path;
    run.vehicle.steering.clear();
    run.vehicle.steering.add(new FollowPathBehavior(path, 0.55));
    run.vehicle.maxSpeed = run.behavior === 'rest' ? 0.55 : 0.82;
    run.vehicle.maxForce = 14;
    run.place = placeId;
    run.wander = null;
  }

  function wanderTo(run: NpcRuntime, index: number): void {
    const place = model.places[run.place] ?? model.places[run.npc.home] ?? Object.values(model.places)[0]!;
    run.wanderSeed += 1;
    const seed = index * 2.399 + run.wanderSeed * 1.713;
    let tx: number;
    let tz: number;
    if (place.kind === 'street') {
      // 沿街面在作息地点附近 2~6 m 内来回踱步，不走出街道走廊
      const r = 2.2 + ((Math.sin(seed * 3.1) + 1) / 2) * 3.8;
      const ang = seed * 1.37;
      tx = Math.max(-5.6, Math.min(5.6, place.x + Math.sin(ang) * r));
      tz = Math.max(-42, Math.min(96, place.z + Math.cos(ang) * r));
    } else {
      tx = place.x + Math.sin(seed * 2.1) * 0.9;
      tz = place.z + Math.cos(seed * 2.1) * 0.9;
    }
    const path = new Path();
    path.add(run.vehicle.position.clone());
    path.add(new Vector3(tx, 0, tz));
    run.path = path;
    run.vehicle.steering.clear();
    run.vehicle.steering.add(new FollowPathBehavior(path, 0.35));
    run.vehicle.maxSpeed = run.behavior === 'patrol' ? 0.78 : 0.55;
    run.vehicle.maxForce = 10;
    run.wander = { x: tx, z: tz };
  }

  for (const npc of model.npcs) {
    const block = scheduleAt(npc, minutes, model);
    const spawn = model.places[block.place] ?? model.places[npc.home] ?? Object.values(model.places)[0]!;
    const figure = buildFigure(npc, PALETTES[npc.id] ?? FALLBACK);
    figure.group.position.set(spawn.x, 0.06, spawn.z);
    scene.add(figure.group);

    const vehicle = new Vehicle();
    vehicle.position.set(spawn.x, 0, spawn.z);
    vehicle.maxSpeed = block.behavior === 'rest' ? 0.55 : 0.82;
    manager.add(vehicle);
    const run: NpcRuntime = {
      npc,
      group: figure.group,
      vehicle,
      legs: figure.legs,
      arms: figure.arms,
      place: block.place,
      behavior: block.behavior,
      phase: runtime.length * 1.37,
      path: new Path(),
      speed: 0,
      model: null,
      wander: null,
      wanderSeed: 0,
    };
    reroute(run, block.place);
    runtime.push(run);
  }

  // 借用 CC0 人物模型（GLTFLoader + SkeletonUtils 在独立分块按需加载）；加载完成后替换程序化人形。
  void import('./characterModels')
    .then((mod) => mod.loadCharacters(model.npcs.map((npc) => npc.id)))
    .then((models) => {
      for (const run of runtime) {
        const instance = models[run.npc.id];
        if (!instance) continue;
        for (const child of [...run.group.children]) run.group.remove(child);
        run.group.add(instance.root);
        run.model = instance;
      }
    })
    .catch(() => {
      // 模型分块不可用时保留程序化人形，街坊照常按作息行走
    });

  function update(delta: number, currentMinutes: number, dayPeriod: DayPeriod): void {
    const dt = Math.min(0.05, Math.max(0, delta));
    time += dt;
    currentPeriod = dayPeriod;
    runtime.forEach((run, index) => {
      const block = scheduleAt(run.npc, currentMinutes, model);
      run.behavior = block.behavior;
      if (block.place !== run.place) reroute(run, block.place);
      if (MOVING.has(block.behavior)) {
        if (!run.wander) wanderTo(run, index);
        else {
          const wx = run.wander.x - run.vehicle.position.x;
          const wz = run.wander.z - run.vehicle.position.z;
          if (wx * wx + wz * wz < 0.16) wanderTo(run, index);
        }
      } else if (run.wander) {
        run.wander = null;
        run.path = new Path();
        run.vehicle.steering.clear();
      }
      run.vehicle.maxSpeed = MOVING.has(block.behavior)
        ? block.behavior === 'patrol'
          ? 0.78
          : 0.55
        : block.behavior === 'rest'
          ? 0.46
          : 0;
    });
    const before = runtime.map((run) => [run.vehicle.position.x, run.vehicle.position.z] as const);
    manager.update(dt);
    runtime.forEach((run, index) => {
      const dx = run.vehicle.position.x - before[index]![0];
      const dz = run.vehicle.position.z - before[index]![1];
      run.speed = Math.hypot(dx, dz) / Math.max(dt, 0.001);
      if (run.speed > 0.06) {
        run.group.rotation.y = Math.atan2(dx, dz);
        if (!run.model) {
          const swing = Math.sin(time * (run.speed > 0.68 ? 9.5 : 6.6) + run.phase) * 0.44;
          run.legs[0]!.rotation.x = swing;
          run.legs[1]!.rotation.x = -swing;
          run.arms[0]!.rotation.x = -swing * 0.65;
          run.arms[1]!.rotation.x = swing * 0.65;
          run.group.position.y = 0.06 + Math.abs(Math.sin(time * 7 + run.phase)) * 0.025;
        } else run.group.position.y = 0.02;
      } else if (!run.model) {
        run.legs[0]!.rotation.x *= Math.max(0, 1 - dt * 6);
        run.legs[1]!.rotation.x *= Math.max(0, 1 - dt * 6);
        run.arms[0]!.rotation.x *= Math.max(0, 1 - dt * 6);
        run.arms[1]!.rotation.x *= Math.max(0, 1 - dt * 6);
        run.group.position.y += (0.06 - run.group.position.y) * Math.min(1, dt * 6);
      } else run.group.position.y += (0.02 - run.group.position.y) * Math.min(1, dt * 6);
      run.model?.update(dt, run.speed > 0.06, run.speed);
      run.group.position.x = run.vehicle.position.x;
      run.group.position.z = run.vehicle.position.z;
    });
  }

  function positions(): Record<string, NpcPosition> {
    const out: Record<string, NpcPosition> = {};
    for (const run of runtime) {
      const place = model.places[run.place] ?? Object.values(model.places)[0]!;
      out[run.npc.id] = {
        x: run.vehicle.position.x,
        z: run.vehicle.position.z,
        place: run.place,
        placeName: place.name,
        behavior: run.behavior,
        period: currentPeriod,
        moving: run.speed > 0.06,
      };
    }
    return out;
  }

  return { count: runtime.length, update, positions };
}
