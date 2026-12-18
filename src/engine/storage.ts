// 本地存储探测：隐私模式或被禁用时返回 null，游戏照常运行只是不存档。
export function browserStorage(): Storage | null {
  try {
    const storage = window.localStorage;
    const probe = '__shiomi_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}
