# ADR-0004：localStorage 单键存档 + 版本迁移

- 状态：接受（2026-12-16）
- 背景：需要离线保存位置、昼夜、天气、到访、收集、成就、任务、设置与键位，并兼容旧版本存档。
- 决策：键 `shiomi-street.save`，`SAVE_VERSION=2`；`migrateSave` 接受 v0/v1/v2，逐字段校验/归一化，损坏返回 null 并用默认存档；localStorage 不可用或抛错时静默降级到内存态。
- 理由：存档 < 2 kB，同步读写简单；不引 localForage/idb-keyval/Dexie（异步 API 与体积不划算）。
- 代价：容量受 localStorage 限额约束（当前远未接近）；不跨设备同步。
