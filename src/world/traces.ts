// 生活痕迹：没有人的街道也要有烟火气——亮窗、炊烟/蒸汽、猫、门口小物、灯笼。
// 全部为轻量程序化几何；不包含任何人形模型。
import * as THREE from 'three';
import { pathElevation } from '../core/chunks';
import { shops } from './catalog';

export interface Traces {
  group: THREE.Group;
  update(time: number, dt: number, nightBlend: number): void;
}

function softCircleTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SteamSpec {
  origin: THREE.Vector3;
  phase: number;
  speed: number;
  drift: number;
}

function buildSteam(): { points: THREE.Points; specs: SteamSpec[]; positions: Float32Array } {
  const emitters = ['灯里咖啡', '小麦日和', '丸福食堂', '麺処 海鸣', '潮汐商店', '海风茶铺'];
  const specs: SteamSpec[] = [];
  for (const name of emitters) {
    const shop = shops.find((s) => s.name === name);
    if (!shop) continue;
    const height = 4.52 + shop.floors * 2.86 + 0.4;
    const origin = new THREE.Vector3(shop.side * (shop.front + 2.4), height, shop.center + 1.2);
    for (let i = 0; i < 12; i += 1) {
      specs.push({ origin, phase: i / 12 + Math.random() * 0.04, speed: 0.42 + Math.random() * 0.22, drift: 0.25 });
    }
  }
  const positions = new Float32Array(specs.length * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: softCircleTexture(),
    color: 0xf2eadc,
    size: 1.5,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return { points, specs, positions };
}

function buildCat(color: number, accent: number, x: number, y: number, z: number, yaw: number): THREE.Group {
  const cat = new THREE.Group();
  cat.position.set(x, y, z);
  cat.rotation.y = yaw;
  const fur = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), fur);
  body.scale.set(0.85, 1.05, 1.35);
  body.position.set(0, 0.24, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), fur);
  head.position.set(0, 0.49, 0.2);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), dark);
  earL.position.set(-0.075, 0.61, 0.19);
  const earR = earL.clone();
  earR.position.x = 0.075;
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.24);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.42, 6), dark);
  tailMesh.position.set(0, 0.14, -0.1);
  tailMesh.rotation.x = -0.55;
  tail.add(tailMesh);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd77a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
  eyeL.position.set(-0.05, 0.51, 0.315);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.05;
  cat.add(body, head, earL, earR, tail, eyeL, eyeR);
  cat.userData.tail = tail;
  return cat;
}

function buildDoorstep(group: THREE.Group): void {
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a4b, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x5a6462, roughness: 0.6, metalness: 0.3 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xd8cfbd, roughness: 0.7 });
  const spots: Array<[string, 'crate' | 'umbrella' | 'bottle' | 'bowl']> = [
    ['灯里咖啡', 'crate'],
    ['小麦日和', 'crate'],
    ['潮汐商店', 'umbrella'],
    ['青禾花室', 'bowl'],
    ['千页书房', 'bottle'],
    ['海风茶铺', 'bottle'],
    ['月灯酒场', 'crate'],
    ['八比特', 'umbrella'],
  ];
  for (const [name, kind] of spots) {
    const shop = shops.find((s) => s.name === name);
    if (!shop) continue;
    const x = shop.side * (shop.front - 1.35);
    const z = shop.center + shop.side * shop.door + 0.9;
    if (kind === 'crate') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.46), wood);
      crate.position.set(x, 0.24, z);
      crate.rotation.y = 0.18;
      group.add(crate);
    } else if (kind === 'umbrella') {
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.42, 8), metal);
      bucket.position.set(x, 0.22, z);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), metal);
      handle.position.set(x + 0.02, 0.62, z);
      handle.rotation.z = 0.08;
      group.add(bucket, handle);
    } else if (kind === 'bottle') {
      for (let i = 0; i < 2; i += 1) {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 7), ceramic);
        bottle.position.set(x + i * 0.13, 0.14, z);
        group.add(bottle);
      }
    } else {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.08, 10), ceramic);
      bowl.position.set(x, 0.05, z);
      group.add(bowl);
    }
  }
}

function buildWindows(group: THREE.Group): THREE.MeshBasicMaterial[] {
  const mats: THREE.MeshBasicMaterial[] = [];
  const warm = [0xffc27a, 0xffb45e, 0xffd39a, 0xffa95c];
  const spots = [
    '灯里咖啡',
    '青禾花室',
    '千页书房',
    '波子汽水',
    '麺処 海鸣',
    '余白器物',
    '八比特',
    '南岸唱片',
    '小麦日和',
    '潮汐商店',
    '雾织衣舍',
    '落日放映室',
  ];
  spots.forEach((name, i) => {
    const shop = shops.find((s) => s.name === name);
    if (!shop) return;
    const mat = new THREE.MeshBasicMaterial({ color: warm[i % warm.length], transparent: true, opacity: 0.85 });
    mats.push(mat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.05), mat);
    const y = 4.9 + (i % 2) * 2.75;
    pane.position.set(shop.side * (shop.front + 0.02), y, shop.center + ((i % 3) - 1) * 2.2);
    pane.rotation.y = shop.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(pane);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.24, 1.54),
      new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 })
    );
    frame.position.copy(pane.position);
    frame.position.x -= shop.side * 0.03;
    group.add(frame);
  });
  return mats;
}

export function buildTraces(scene: THREE.Scene): Traces {
  const group = new THREE.Group();
  group.name = 'life-traces';
  const steam = buildSteam();
  group.add(steam.points);
  buildDoorstep(group);
  const windowMats = buildWindows(group);
  const cats = [
    buildCat(0x3b3632, 0x2b2724, -8.2, 0.02, 94.6, 0.6),
    buildCat(0xd9c7a8, 0xb49a76, 5.9, 0.02, 40, -1.2),
    buildCat(0xc98d55, 0x9c6537, 2.2, pathElevation(2.2, -104) + 0.02, -104, 0.2),
    buildCat(0x4b4744, 0x2e2b29, 3.5, 15.02, -268, 0.9),
  ];
  for (const cat of cats) group.add(cat);
  scene.add(group);
  const tmp = new THREE.Vector3();
  return {
    group,
    update(time: number, dt: number, nightBlend: number): void {
      void dt;
      const pos = steam.positions;
      for (let i = 0; i < steam.specs.length; i += 1) {
        const spec = steam.specs[i]!;
        const life = (time * spec.speed + spec.phase) % 1;
        tmp.copy(spec.origin);
        tmp.y += life * 4.2;
        tmp.x += Math.sin(time * 0.7 + spec.phase * 6.28) * spec.drift * life;
        tmp.z += Math.cos(time * 0.5 + spec.phase * 4.1) * spec.drift * life;
        pos[i * 3] = tmp.x;
        pos[i * 3 + 1] = tmp.y;
        pos[i * 3 + 2] = tmp.z;
      }
      (steam.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      (steam.points.material as THREE.PointsMaterial).opacity = 0.22 + nightBlend * 0.12;
      for (const mat of windowMats) mat.opacity = 0.12 + nightBlend * 0.82;
      for (const cat of cats) {
        const tail = cat.userData.tail as THREE.Group | undefined;
        if (tail) tail.rotation.y = Math.sin(time * 1.6 + cat.position.z * 0.3) * 0.35;
        cat.rotation.y += Math.sin(time * 0.4 + cat.position.x) * 0.0006;
      }
    },
  };
}
