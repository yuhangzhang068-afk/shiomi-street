import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { auditScene } from '../../src/world/sceneAudit';

describe('sceneAudit 无人类扫描', () => {
  it('干净场景：盒子/圆柱/猫形网格不计为人形', () => {
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    group.name = 'life-traces';
    group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2), new THREE.MeshBasicMaterial()));
    scene.add(group);
    const audit = auditScene(scene);
    expect(audit.meshes).toBe(2);
    expect(audit.humanoids).toBe(0);
  });

  it('残留人形（Capsule 几何 / 命名 / userData 标记）会被抓到', () => {
    const scene = new THREE.Scene();
    const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2), new THREE.MeshBasicMaterial());
    const named = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    named.name = 'npc-mina';
    const marked = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    marked.userData.humanoid = true;
    scene.add(capsule, named, marked);
    const audit = auditScene(scene);
    expect(audit.humanoids).toBe(3);
    expect(audit.names.length).toBe(3);
  });
});
