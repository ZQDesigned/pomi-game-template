import test from "node:test";
import { URL } from "node:url";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { createTableTest } from "@pomiapp/game-sdk/testing";
// Load the build output of this project's own trusted rules.
const source = await readFile(
  new URL("./dist/server.js", import.meta.url),
  "utf8",
);
const rules = runInNewContext(source + ";PomiGame.default");
test("回合顺序、非法操作和取完最后一颗的结算", () => {
  const game = createTableTest(rules, { players: 2 });
  assert.throws(() => game.act(1, 1));
  assert.throws(() => game.act(0, 4));
  for (const seat of [0, 1, 0, 1, 0]) game.act(seat, 3);
  assert.equal(game.view(null).left, 0);
  assert.deepEqual(game.frame().winners, [0]);
});
