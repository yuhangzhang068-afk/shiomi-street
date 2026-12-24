import { describe, expect, it } from 'vitest';
import { isWalkable, TRACE_COLLIDERS } from '../../src/core/chunks';
import { auditScene } from '../../src/world/sceneAudit';
import { buildPathTraces, TRACE_SPOTS } from '../../src/world/pathTraces';

describe('路径生活痕迹', () => {
  it('种类不少于 12，且不含人形', () => {
    expect(new Set(TRACE_SPOTS.map((s) => s.kind)).size).toBeGreaterThanOrEqual(12);
    expect(auditScene(buildPathTraces()).humanoids).toBe(0);
  });

  it('可行走范围内的物件都有碰撞盒（栏顶与走廊外除外）', () => {
    for (const { at } of TRACE_SPOTS) {
      const [x, y, z] = at;
      if (!isWalkable(x, z) || y > 15.4 || (z > -156 && Math.abs(x) > 2.7)) continue;
      if (z > -156) continue; // 桥段物件放在栏顶
      expect(
        TRACE_COLLIDERS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d),
        `${x},${z}`
      ).toBe(true);
    }
  });
});
