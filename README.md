# POMI 游戏模板

用 TypeScript 编写一款能在 POMI 房间里玩的游戏。示例「密封竞标」使用 SDK 1.0.0 和回合制对局协议 1。2 至 6 名玩家用自己的手牌秘密报价，所有人交牌或 35 秒到时后揭晓，三轮累计分决定胜方。

## 运行第一局

1. 点击 GitHub 上的 **Use this template → Create a new repository**，然后克隆自己的仓库。
2. 安装 Node.js 22 或更高版本。在项目目录运行：

   ```sh
   npm ci
   npm start
   ```

3. 打开终端显示的本机地址（默认 http://127.0.0.1:4173）。默认同页显示三位玩家和一位观众。在各玩家的牌桌分别点击一张手牌，观察报价揭晓前后观众能看到的内容。超时后房间会自动以未提交玩家手中的最小牌报价。可设置环境变量 `PLAYERS` 调整人数。点「重新开局」可以重来。

预览和规则测试均在本机运行，无需 POMI 账号。修改源码后，重新执行 `npm start`。预览仅加载你信任的项目。模板通过 npm 安装 SDK，版本由锁文件固定。[查看 @pomiapp/game-sdk](https://www.npmjs.com/package/@pomiapp/game-sdk)

## React 客户端模板

| 目录 | 示例 | 客户端能力 |
| --- | --- | --- |
| [templates/react](./templates/react/) | 月石拾取 | React 组件、座位投影与动作提交 |
| [templates/react-three](./templates/react-three/) | 星礁采晶 | React、Three.js、GLB 模型、纹理加载及 WebGL 2 回退 |

两套模板均为独立项目，使用 SDK 1.0.0 的多文件客户端格式。进入模板目录后运行 `npm ci` 和 `npm run dev`，即可在浏览器预览玩家和观众视角。`npm run typecheck` 检查客户端及权威规则的类型，`npm run build` 生成 `dist/release.json`。使用 Three.js 时，模型与纹理随版本一起分发。权威规则仍位于 `server.ts`。

## 多人实时赛车模板

[落日环岛](./templates/circuit-rush/) 支持 2 至 10 名车手。进入该目录后执行 `npm ci` 和 `npm run dev` 启动本地预览，执行 `npm test` 验证双车完赛及检查点恢复。房间内默认通过 DataChannel 同步对局。

## 让编码助手实现你的玩法

用编码助手打开这份仓库，告诉它人数、每轮能做什么、谁能看到哪些信息，以及如何获胜。例如：“先读 AGENTS.md，把竞标改成双人点灯。两人轮流点 1 或 2 盏，第五盏决定胜者，20 秒超时点 1 盏，公开观战、无平台积分。实现后跑测试并让我试玩。”

安装依赖后执行 `npm run --silent context` 可取得当前游戏清单、项目指引和本机 SDK 的接口签名。命令可离线运行。[本地 AI 协作指引](./AGENTS.md)　[主站开发文档](https://www.pomiapp.cn/developers/games/)

## 写自己的游戏

| 文件                       | 用途                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `cover.png` | 社区玩法宣传图。替换为 8 位 RGB 或 RGBA 静态 PNG，宽高比须精确为 16:9，不超过 1 MiB，建议尺寸为 960 × 540。 |
| `game.json`                | 第一次提交前，将 `id` 改为自己的唯一标识，设置游戏名、人数、版本、权威模式和平台内规则书。每次新提交提高版本。  |
| `client.ts` 和 `table.css` | 绘制 DOM 或 Canvas 界面。通过 `connectGame` 接收座位视图，用 `submit` 提交操作并获取回执。观众的座位为 `null`。 |
| `server.ts`                | 使用 `defineTable` 声明开局、动作、阶段和超时处理。按座位生成视图，给同一轮并发报价分配同一应答窗口。           |
| `test/game.test.mjs`       | 使用 `createTableTest` 验证手牌隔离、重复提交、断线、超时和三轮排名。替换示例玩法时一起更新测试。               |

在 `game.json` 的 `rules` 中填写书名 `title`，按顺序在 `sections` 中列出每章的 `title` 和 `paragraphs` 段落数组。需要区分版本时可加 `edition`。本地预览可直接展开规则书。规则书随版本送审，说明人数、准备、胜负目标、操作、超时和离场、观战可见范围、积分结算，并给出关键回合示例。在 `view(state, seat)` 中只返回该座位能看到的内容。观众的座位为 `null`。协议 1 的游戏需要房间服务和客户端支持对应协议。

## 构建、测试与提交

```sh
npm test
npm run build
```

构建会生成客户端 `dist/files/client.js` 和送审文件 `dist/release.json`。选择 `platform` 时，`dist/server.js` 随送审文件一起交给平台运行。选择 `third-party` 时，自行部署 `dist/server.mjs`，联系平台配置受信任的 HTTPS 地址和签名密钥。第三方权威模式须移除 `game.json` 的 `scoring` 字段。预览直接运行本地规则；生产环境由平台通过签名请求调用第三方服务。

只有平台权威游戏可声明 `scoring.win` 和 `scoring.loss`。每项可声明固定分（`fixed`）或按其余座位数乘算（`per-opponent`）。具体单位分由管理员为该版本配置；游戏只报告本局胜方，不能提交金额。本地预览不会变更任何积分。

在 POMI 桌面客户端或网页版登录目标环境，打开「账户菜单 → 设置与设备 → 账号与安全 → 游戏送审令牌」，选择「生成送审令牌」，再选择「复制令牌」。将服务根地址写入环境变量 `POMI_GAME_API`，令牌写入 `POMI_GAME_TOKEN`，然后执行 `npm run submit`。令牌仅授权一次成功送审，最长有效期为 15 分钟。管理员审核上架后，玩家即可在房间活动中选择该游戏。

SDK 和模板示例仅授权用于开发 POMI 平台游戏。授权范围见 [LICENSE](./LICENSE)。
