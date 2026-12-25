# 汐见街 · Shiomi Street

一件在浏览器里漫步的日漫风 3D 场景：从雨后的商业街走过石桥、鸟居石阶和神社，到山顶古堡（Three.js + TypeScript，模型用 Blender 脚本生成）。

![雨后商业街](docs/evidence/p6-shots/s02_street_mid.png)

| 鸟居石阶                                              | 古堡庭院                                                |
| ----------------------------------------------------- | ------------------------------------------------------- |
| ![鸟居石阶](docs/evidence/p6-shots/s08_torii_low.png) | ![古堡庭院](docs/evidence/p6-shots/s12_castle_yard.png) |

## 怎么打开

需要 Node.js 22 及以上和支持 WebGL 2 的浏览器。macOS 可双击 `start.command`，其他系统：

```sh
npm ci
npm run build
npm start        # http://127.0.0.1:4318/
```

不运行代码也可以看 [84 秒预告片](docs/evidence/p6/trailer.webm)。

## 做到哪

- 约 390 m 的连续路线，分段按需加载；三间成品店、石桥、鸟居石阶、古堡等 7 件自建模型。
- 昼夜与晴雨切换、湿路反射、分层环境声；键鼠、触屏、手柄；中英双语。
- 16 项端到端测试（含 16 条随机路线）与 171 项单元测试通过。
- Apple M5 上桌面与手机尺寸视口中位数 59.9 fps；首屏脚本 210.81 kB（gzip）。
- 修过一个难查的问题：偶发整屏黑帧。靠逐帧读回画布定位，修前约 1.15 万帧里 5 帧全黑，修后 0 帧（`scripts/black-frames.mjs`）。

## 已知局限

- 石桥远景偏平偏白，树与远处建筑简单，日出观景时过曝。
- 录屏自动突现检查在近景绕行段不通过。
- 实体手机与集成显卡帧率、声音听感、观感终审、真人试用、独立评审均未验证。
- 开发工具链依赖有 `npm audit` 告警（含高危与严重级）；运行时依赖 0 告警。

## 怎么做的

实现、测试与文档由 AI 编程助手按作者张宇航的指令完成，作者负责方向决策。第三方素材为 Kenney 与 Poly Haven 的 CC0 资源，字体为 OFL-1.1。

[技术说明](docs/TECHNICAL_NOTE.md) · [开发说明](docs/DEVELOPMENT.md) · [素材来源](docs/ASSETS.md) · [第三方许可证](docs/THIRD_PARTY_LICENSES.md) · [MIT License](LICENSE)
