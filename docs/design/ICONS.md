# 图标与字体 · 汐见街

## 图标集（24 枚，`src/ui/icons.ts`，24×24 / 1.65 描边 / `currentColor`）

`sound, mute, moon, sun, map, help, gear, shop, chat, book, camera, bell, lantern, ramen, tea, pin, walk, lock, key, star, heart, eye, back, close, quest`

- 既有 7 枚（sound/mute/moon/sun/map/help/gear）重绘到统一描边网格；新增 18 枚覆盖店铺、对话、日记、相机、铃、灯笼、拉面、茶、定位、步行、锁、钥匙、星、心、看、返回、关闭、任务。
- 使用位置：顶栏（time/map/audio/help/set）、互动提示、对话与日记面板标题（E2/E3 接入）。
- 禁止使用 emoji 作为图标位。

## 字体（自托管，见 `src/assets/fonts/`）

| 字体                   | 授权        | 文件                                                | 用途                             |
| ---------------------- | ----------- | --------------------------------------------------- | -------------------------------- |
| Noto Sans SC 400 / 700 | SIL OFL 1.1 | `noto-sans-sc-400.woff2` / `noto-sans-sc-700.woff2` | 全部正文与 HUD                   |
| ZCOOL XiaoWei 400      | SIL OFL 1.1 | `zcool-xiaowei.woff2`                               | 品牌名、标题、kicker、面板大标题 |

> 字形按当前 `src/**/*.ts`、`src/**/*.json`、`index.html` 用字子集化；新增中文文案后需重新子集化，缺字回退到 PingFang SC / 微软雅黑。
