# 在这个模板中开发 POMI 小游戏

这是一个独立的 TypeScript 游戏项目。先读用户的玩法描述和 `game.json`，再读 `server.ts`、`client.ts` 与 `test/game.test.mjs`。原来的「密封竞标」是可替换的示例。

React 项目位于 `templates/react` 和 `templates/react-three`。进入所选目录后运行 `npm ci`、`npm run typecheck`、`npm run build` 和 `npm run dev`。这两套模板从 `client.tsx` 读取座位投影，服务端规则由同目录的 `server.ts` 定义。Three.js 示例在 WebGL 2 不可用时提供二维交互。

实时玩法参考 `templates/circuit-rush`。权威规则使用 `defineRealtimeGame`，输入同步与命令回执见 SDK 的 `realtime.d.ts`，本地规则回归使用 `createRealtimeTest`。

## 从想法到第一局

1. 提取人数、获胜条件、每回合允许的动作、超时和离开、私有信息与观众视角。对会改变玩法的歧义提出具体问题；其余细节用可逆的默认值，写进规则书。优先跑通从开局到结算的一局。
2. 保持模板现有依赖，先用 Node.js 22+ 执行 `npm ci`。需要核对 API 时运行 `npm run --silent context`。它在本地输出当前 SDK 类型与规则书。不要从另一个 SDK 的相似接口猜测方法名。
3. 修改 `game.json` 的 ID、游戏名、人数和版本化规则书。规则书采用 `{ title, edition?, sections: [{ title, paragraphs: [...] }] }`，解释关键回合、例外、离场与结算。平台游戏使用 `authority: "platform"`、`protocol: 1`。
4. 在 `server.ts` 用 `defineTable` 保存可序列化状态，核对动作、座位与回合。用 `ctx.now` 和 `ctx.random` 处理时间与随机。把回合截止时间存入状态，提供对应的 `timeout`。并发操作使用阶段唯一的 `responseWindow`，明确谁还能应答。观众的座位是 `null`，只在 `view` 返回允许该座位看到的数据。
5. 在 `client.ts` 使用 `connectGame` 渲染最新视图、`submit` 提交意图，区分拒绝和尚未确认。网页、桌面和手机使用相同的产物，保证轻触即可操作。普通 CSS 的作用域是这一张牌桌；组件需要独立类名时可使用 CSS Modules。把素材作为本地文件导入。
6. 在根目录提供与玩法相符的 `cover.png` 作为市场宣传图，使用宽高比精确为 16:9、大小不超过 1 MiB 的静态 PNG。构建时 SDK 将图片写入送审文件。
7. 按新玩法替换原示例的测试。至少跑一局到胜负、尝试一次非法行动、检查观战数据。按需覆盖同时投票、私有手牌、掉线/重连、超时、中途加入或平局。运行 `npm test` 验证实际编译产物，运行 `npm start` 用多个座位和一个观众试玩。测试不能只断言函数存在。

## 平台边界

- 核实 `node_modules/@pomiapp/game-sdk/src/*.d.ts` 中的实际接口。规则单元测试可以用 `createTableTest` 的 `tick` 推进时间，不需要等待真实倒计时。项目已有本地预览，仅在游戏确实需要时才扩展其能力。
- 明确区分局内计分与平台积分。后者只支持平台权威；游戏仅声明胜负的 `fixed` 或 `per-opponent` 公式，平台管理员配置数值。第三方权威自行部署 HTTPS 服务，清单省略 `scoring`。
- 本地开发和预览无需账号。用户明确要求送审时再运行 `npm run submit`，令牌只读本机环境变量。不要把令牌放进源码、上下文输出或客户端产物。
- 主站开发手册位于 https://www.pomiapp.cn/developers/games/ 。同路径的 `llms.txt` 提供完整纯文本。离线时可直接使用本文件、示例测试和已安装包的类型定义。
