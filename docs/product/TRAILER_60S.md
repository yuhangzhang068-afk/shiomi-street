# 60 秒预告片脚本 · 汐见漫步

> 目标：60 秒内让陌生人看懂「这是什么、为什么特别、现在就想走进去」。
> 录制方式：`node scripts/milestone-playtest.mjs m1` 会真实运行并产出截图；预告片录屏由 Playwright 有头模式（`--use-angle=metal`）按下列分镜自动走位后录制。

| 时间    | 画面                                                                  | 操作（真实输入）                 | 字幕（中 / 英）                                                             |
| ------- | --------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------- |
| 0–6 s   | 标题界面：雨夜街道、暖灯、招牌「汐见街」                              | 打开 `/?qa`，停在标题            | 汐见漫步 / Shiomi Street                                                    |
| 6–14 s  | 点击「开始漫步」，镜头进入南街入口；雨点落地泛涟漪                    | 点击开始，按住 W 前进            | 沿着灯火，走进街角的日常 / Follow the lamps into everyday life              |
| 14–24 s | 街上 12 位街坊迎面走来、擦肩而过；镜头轻转                            | 前进 + 鼠标缓慢左转              | 十二位街坊，各自过着自己的时间 / Twelve neighbours, each on their own clock |
| 24–34 s | 走进灯里咖啡：室内暖光、咖啡机、黑板菜单；按 E 做「闻一闻今日咖啡豆」 | 走向店门 → 入店 → E → 点击小互动 | 每一家店，都有一件小事 / Every shop has one small thing                     |
| 34–42 s | 与米娜对话：选项逐条出现，熟悉度变化                                  | 靠近米娜 → E → 选择 2 次         | 聊过两次，就算认识了 / Talk twice, and you know each other                  |
| 42–50 s | 按 B 打开足迹日记：刚写的三条记录与熟悉度；按 M 看街区导览            | B → Esc → M → Esc                | 一本小本子，记得你来过 / A little notebook remembers your visit             |
| 50–57 s | 按 N 切到白天、按 R 切到小雨；湿路面反射与雨痕；街坊继续走动          | N → R，原地环顾                  | 昼夜与天气，街一直在生活 / Day, night, rain — the street keeps living       |
| 57–60 s | 回到标题字卡与在线地址                                                | 停在画面                         | 在线试玩：yuhangzhang068-afk.github.io/shiomi-street                        |

## 录屏交付

- 30 秒短版：`docs/screenshots/demo.webm`（Playwright 自动录制，E0 软件渲染）。
- 60 秒完整版：`docs/evidence/m1/trailer-60s.webm`（`scripts/trailer.mjs` 有头 Metal 自动录制）。说明：移动、进店、互动、对话、日记与导览均为真实键盘/点击输入；为保证构图稳定，部分镜头用 `?qa` 的传送接口摆位（仅内部演示/录制用，正式地址无此接口）。若该文件不存在，以 30 秒短版与 `docs/evidence/m1/playtest.json` 为准，并在 PROGRESS 记为未完成。

## 录制注意

- 必须使用真实 GPU（`--use-angle=metal`）有头模式，不用 SwiftShader。
- 不出现真实个人信息、不出现本机路径、不出现未登记素材。
- 字幕文案与 `src/core/i18n.ts` 保持一致，不编造游戏里没有的功能。
