import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const sdk = new URL(".", import.meta.resolve("@pomiapp/game-sdk"));
const files = [
  ["项目协作说明", new URL("AGENTS.md", root)],
  ["当前玩法与规则书", new URL("game.json", root)],
  ...["index", "table", "testing", "backend", "react", "realtime"].map((name) => [
    "@pomiapp/game-sdk" + (name === "index" ? "" : "/" + name),
    new URL(name + ".d.ts", sdk),
  ]),
];
const pkg = JSON.parse(await readFile(new URL("../package.json", sdk), "utf8"));
process.stdout.write("# POMI 游戏开发上下文 SDK " + pkg.version + "\n");
for (const [title, file] of files) {
  process.stdout.write(
    "\n## " + title + "\n\n" + (await readFile(file, "utf8")) + "\n",
  );
}
