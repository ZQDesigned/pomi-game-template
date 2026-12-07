# POMI 游戏模板

用 TypeScript 编写一款能在 POMI 房间里玩的游戏。示例「密封竞标」使用 SDK 0.2.1 的牌桌协议。2 至 6 名玩家用自己的手牌秘密报价，所有人交牌或 35 秒到时后揭晓，三轮累计分决定胜方。

## 运行第一局

1. 点击 GitHub 上的 **Use this template → Create a new repository**，然后克隆自己的仓库。
2. 安装 Node.js 22 或更高版本。在项目目录运行：

   ```sh
   npm ci
   npm start
   ```

3. 打开终端显示的本机地址（默认 http://127.0.0.1:4173）。默认同页显示三位玩家和一位观众。在各玩家的牌桌分别点击一张手牌，观察报价揭晓前后观众能看到的内容。超时后房间会自动以未提交玩家手中的最小牌报价。可设置环境变量 `PLAYERS` 调整人数。点「重新开局」可以重来。

预览和规则测试均在本机运行，无需 POMI 账号。修改源码后，重新执行 `npm start`。预览仅加载你信任的项目。模板通过 npm 安装 SDK，版本由锁文件固定。[查看 @pomiapp/game-sdk](https://www.npmjs.com/package/@pomiapp/game-sdk)

## 写自己的游戏

| 文件                       | 用途                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `game.json`                | 第一次提交前，将 `id` 改为自己的唯一标识，设置游戏名、人数、版本、权威模式和平台内规则书。每次新提交提高版本。  |
| `client.ts` 和 `table.css` | 绘制 DOM 或 Canvas 界面。通过 `connectGame` 接收座位视图，用 `submit` 提交操作并获取回执。观众的座位为 `null`。 |
| `server.ts`                | 使用 `defineTable` 声明开局、动作、阶段和超时处理。按座位生成视图，给同一轮并发报价分配同一应答窗口。           |
| `test/game.test.mjs`       | 使用 `createTableTest` 验证手牌隔离、重复提交、断线、超时和三轮排名。替换示例玩法时一起更新测试。               |

在 `game.json` 的 `rules` 中填写书名 `title`，按顺序在 `sections` 中列出每章的 `title` 和 `paragraphs` 段落数组。需要区分版本时可加 `edition`。本地预览可直接展开规则书。规则书随版本送审，说明人数、准备、胜负目标、操作、超时和离场、观战可见范围、积分结算，并给出关键回合示例。在 `view(state, seat)` 中只返回该座位能看到的内容。观众的座位为 `null`。协议 2 的游戏需要房间服务和客户端支持对应协议。

## 构建、测试与提交

```sh
npm test
npm run build
```

构建会生成客户端 `dist/client.js` 和送审文件 `dist/release.json`。选择 `platform` 时，`dist/server.js` 随送审文件一起交给平台运行。选择 `third-party` 时，自行部署 `dist/server.mjs`，联系平台配置受信任的 HTTPS 地址和签名密钥。第三方权威模式须移除 `game.json` 的 `scoring` 字段。预览直接运行本地规则；生产环境由平台通过签名请求调用第三方服务。

只有平台权威游戏可声明 `scoring.win` 和 `scoring.loss`。每项可声明固定分（`fixed`）或按其余座位数乘算（`per-opponent`）。具体单位分由管理员为该版本配置；游戏只报告本局胜方，不能提交金额。本地预览不会变更任何积分。

向已启用开放游戏的环境提交时，设置 `POMI_GAME_API`（服务根地址）与 `POMI_GAME_TOKEN`（个人访问凭据），然后执行 `npm run submit`。凭据仅通过本机环境变量提供。管理员审核上架后，玩家即可在房间活动中选择该游戏。

SDK 和模板示例仅授权用于开发 POMI 平台游戏。授权范围见 [LICENSE](./LICENSE)。
