# 汐见街 · Shiomi Street

给想在浏览器里安静走一走的人做的日漫风 3D 场景，也是一份 Three.js 实时渲染作品：从雨后的商业街走过石桥、鸟居石阶和神社，到山顶古堡。

![雨后商业街](docs/evidence/p6-shots/s02_street_mid.png)

| 鸟居石阶                                              | 灯里咖啡                                          |
| ----------------------------------------------------- | ------------------------------------------------- |
| ![鸟居石阶](docs/evidence/p6-shots/s08_torii_low.png) | ![灯里咖啡](docs/evidence/p6-shots/a07_akari.png) |

版本 1.0.1 · 更新于 2026-12-26 · [版本记录](CHANGELOG.md) · [在线漫步](https://yuhangzhang068-afk.github.io/shiomi-street/)

## 怎么打开

需要 Node.js 22 及以上和支持 WebGL 2 的浏览器，首次安装依赖需联网。

macOS 双击 `start.command`，或在任意系统运行：

```sh
npm ci && npm run build && npm start   # http://127.0.0.1:4318/
```

WASD 移动，鼠标转向，Shift 奔跑，N 昼夜，R 晴雨，L 中英切换。不运行代码可看 [84 秒预告片](docs/evidence/p6/trailer.webm)。

## 能做什么

- 漫步一条约 390 m 的连续路线：商业街、石桥、鸟居石阶、神社、山坡小径、古堡与观景台。
- 切换昼夜与晴雨，雨天路面有反射；环境声随位置和天气混合。
- 支持键鼠、触屏与手柄，中英双语。

## 技术亮点

- 街道、天空和雨由代码生成；7 件主要模型由仓库内的 Blender 脚本建模，一条命令重建。
- 分段按需加载，首屏脚本 210.81 kB（gzip），上限 215 kB。
- 定位并修复偶发整屏黑帧：逐帧读回画布，修前约 1.15 万帧里 5 帧全黑，修后 0 帧（`scripts/black-frames.mjs`）。

已通过的检查（Apple M5）：

- 16 项端到端测试（含 16 条随机路线的穿模与卡死检查）与 171 项单元测试。
- 全路径帧率中位数 59.9 fps（桌面视口与浏览器模拟的手机视口）。
- 运行时依赖 `npm audit` 告警为 0。

## 后续方向

- 细化石桥远景、树木与远处建筑造型，调校日出曝光。
- 扩大帧率测试到实体手机与集成显卡。
- 邀请试玩试听，据反馈调整画面和声音。

实现、测试与文档由 AI 编程助手按作者张宇航的指令完成，作者负责方向决策。

[技术说明](docs/TECHNICAL_NOTE.md) · [素材来源](docs/ASSETS.md) · [第三方许可证](docs/THIRD_PARTY_LICENSES.md) · [MIT License](LICENSE)
