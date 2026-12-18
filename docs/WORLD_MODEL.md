# 世界模型契约（WORLD_MODEL）

本文件是 `src/core/data/world_model.json` 的对外契约说明。街坊设定、地点、作息、关系与时段台词都在这一份数据里，
外部系统（例如 Otherline 的故事包工具链）可以**直接引用 JSON 与 schema**，不需要读本仓库源码。

> **V2 运行时说明**：按作者要求，屏幕中已删除全部人形模型、寻路与对话（`npcs` / `relations` / `lines` / `greetings`
> 仅作为文本设定与既有单测数据保留，运行时不再渲染或驱动人物）。玩家的熟悉度与记忆改由**店主留言**承载：
> `src/core/data/shop_notes.json`（22 家店 × 4 时段 × 陌生/点头/熟悉三档前缀，双语，确定性规则文本，不接大模型）。
> 留言读取函数：`src/core/shopNotes.ts` 的 `noteFor(notes, shop, minutes, familiarityCount, lang)`。

- 数据：`src/core/data/world_model.json`（`schemaVersion: 1`）
- Schema：`src/core/data/world_model.schema.json`（JSON Schema draft 2020-12）
- 校验：`npm run check:world`（Ajv 校验形状 + 引用完整性；已接入 `npm run gate`）
- 解析器（可选）：`src/core/worldModel.ts` 的 `parseWorldModel()`，返回 `{ model, errors }`，不依赖 DOM

## 1. 顶层结构

| 字段            | 类型     | 说明                                           |
| --------------- | -------- | ---------------------------------------------- |
| `schemaVersion` | `1`      | 契约版本；破坏性变更时递增，旧数据由解析器拒绝 |
| `places`        | `object` | 地点表，键为地点 id                            |
| `npcs`          | `array`  | 有名字的人物（当前 12 位）                     |
| `relations`     | `array`  | 人物之间的关系（当前 8 条）                    |

## 2. 地点 `places[id]`

| 字段     | 类型                           | 说明                               |
| -------- | ------------------------------ | ---------------------------------- |
| `name`   | `string`                       | 中文名                             |
| `nameEn` | `string`                       | 英文名                             |
| `x`, `z` | `number`                       | 街道平面坐标（米）；x 横向、z 纵向 |
| `kind`   | `'street' \| 'shop' \| 'home'` | 地点类别，决定可做的互动与寻路落点 |

当前 18 个地点：5 个街道节点、10 家店铺门口、3 处住处。

## 3. 人物 `npcs[]`

| 字段              | 类型     | 说明                                                                                |
| ----------------- | -------- | ----------------------------------------------------------------------------------- |
| `id`              | `string` | 唯一 id（小写字母、数字、连字符），对话与存档都用它                                 |
| `name` / `nameEn` | `string` | 中英文姓名                                                                          |
| `role` / `roleEn` | `string` | 身份一句话（店主、店员、陶艺师……）                                                  |
| `home`            | `string` | 住处地点 id，必须存在于 `places`                                                    |
| `schedule`        | `array`  | 作息时间块，见下                                                                    |
| `lines`           | `object` | 四段时段的问候台词，每段为 `[中文, English]`                                        |
| `notes`           | `array`  | 随熟悉度解锁的小事，`notes[0]`（熟悉度 ≥1）、`notes[1]`（≥2）                       |
| `greetings`       | `object` | 可选；随熟悉度变化的问候前缀 `acquaintance`（≥1）/ `familiar`（≥2），与时段台词拼接 |

### 作息时间块 `schedule[]`

| 字段       | 类型     | 说明                                                   |
| ---------- | -------- | ------------------------------------------------------ |
| `start`    | `HH:MM`  | 开始时刻                                               |
| `end`      | `HH:MM`  | 结束时刻；`start > end` 表示跨午夜（如 `21:00–05:00`） |
| `place`    | `string` | 该时段所在地点 id，必须存在于 `places`                 |
| `behavior` | `string` | 行为标签：`prepare` / `serve` / `stroll` / `rest` 等   |

人物在任意世界时刻的位置 = 第一个覆盖该时刻的时间块；`scheduleAt()` 在没有命中时回退到首块。
V2 已移除 Yuka 寻路与人物渲染，这些作息仅作为文本设定保留（供世界模型引用与旧测试）。

### 时段划分

| 时段      | 世界时刻    |
| --------- | ----------- |
| `morning` | 05:00–10:59 |
| `day`     | 11:00–16:59 |
| `evening` | 17:00–20:59 |
| `night`   | 21:00–04:59 |

`periodFor(minutesOfDay)` 是唯一的时段真值来源；台词、昼夜、音频混音都读它。

## 4. 关系 `relations[]`

| 字段          | 类型     | 说明                                                                |
| ------------- | -------- | ------------------------------------------------------------------- |
| `from` / `to` | `string` | 人物 id，必须存在于 `npcs`                                          |
| `kind`        | `string` | 关系类型：`colleague` / `neighbors` / `night-friends` / `suppliers` |
| `familiarity` | `0–5`    | 两人之间的熟悉程度                                                  |

## 5. 不变量（校验会检查）

1. `schemaVersion === 1`，且没有未声明的额外字段。
2. `npcs[].id` 唯一；`home` 与每个 `schedule[].place` 都能在 `places` 里找到。
3. `relations[].from` / `to` 都能在 `npcs` 里找到。
4. `lines` 必须同时给出 `morning / day / evening / night` 四段，每段恰好两条字符串；`greetings` 若提供则必须同时包含 `acquaintance` 与 `familiar` 两组双语字符串。
5. 时间格式为 `HH:MM`（`00:00–23:59`）。

## 6. 记忆与事件（运行时，不在 JSON 里）

世界模型只存「设定」；玩家造成的状态存在本地存档，字段与规则如下：

| 概念     | 存储位置                                          | 规则                                                                                 |
| -------- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 熟悉度   | `journal.familiarity[shopName]`                   | 在店内做一次小互动 +1；决定店主留言的熟悉度前缀（点头/熟悉）                         |
| 足迹日记 | `journal.entries[]`（`id/kind/at/zh/en`）         | 进店、店主留言（`kind: 'note'`）、店内小互动自动写入；同 id 去重，最多保留最近 80 条 |
| 世界时钟 | `save.worldMinutes`（0–1439）                     | 1 秒现实时间 = 1.5 分钟游戏时间；存档后重开从该时刻继续                              |
| 事件     | `GameEvent`（`visit` / `collect` / `deliver` 等） | 由任务系统消费，推进任务与成就；不写进世界模型                                       |

## 7. 外部系统如何引用

```bash
# 只取数据与 schema（不依赖本仓库构建）
cp src/core/data/world_model.json src/core/data/world_model.schema.json <目标目录>
```

```ts
// 在本仓库内：纯函数解析，无 DOM 依赖
import { parseWorldModel, scheduleAt, periodFor } from './core/worldModel';
const { model, errors } = parseWorldModel(json);
const block = scheduleAt(model.npcs[0], 18 * 60 + 40, model); // 现在在哪、做什么
const period = periodFor(18 * 60 + 40); // 'evening'
```

版本策略：新增可选字段时保持 `schemaVersion: 1` 并同步更新 schema；删除或改名字段时递增到 `2`，
并在 `parseWorldModel` 里给出迁移或明确拒绝。

## 8. 当前数据快照（2026-12-19）

- 地点 18 个、人物 12 位、关系 8 条；`npm run check:world` 输出 `world_model: OK`。
- 12 位人物设定（文本）全部带 4 段时段台词、2 条熟悉度小事与 2 组熟悉度问候前缀（`greetings`）；每人有 4 个作息时间块，覆盖全天；V2 运行时不再显示人形。
- 店主留言数据：`src/core/data/shop_notes.json`，22 家店 × 4 时段（清晨 / 午后 / 傍晚 / 夜里）× 熟悉度前缀（陌生 / 点头 / 熟悉），
  同一家店按熟悉度×时段最多 12 种组合；留言同时写入足迹日记（`kind: 'note'`）。
