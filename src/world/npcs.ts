// 街坊 NPC 的程序化人形（静态站位）：每个 NPC 一个色系，供对话交互定位。
import * as THREE from 'three';
import type { NpcDef } from '../core/dialogue';

const COATS = ['#8a5a44', '#4f7a62', '#3e5d7a', '#6b6178'];

export function buildNpcs(scene: THREE.Scene, npcs: readonly NpcDef[]): THREE.Group[] {
  return npcs.map((npc, index) => {
    const group = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: COATS[index % COATS.length], roughness: 0.85 });
    const skin = new THREE.MeshStandardMaterial({ color: '#c9a484', roughness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: '#3c4048', roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 1.02, 12), coat);
    body.position.y = 0.82;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skin);
    head.position.y = 1.5;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), dark);
    hair.position.y = 1.53;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.22), dark);
    legs.position.y = 0.31;
    group.add(body, head, hair, legs);
    group.position.set(npc.x, 0.06, npc.z);
    group.rotation.y = npc.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(group);
    return group;
  });
}
