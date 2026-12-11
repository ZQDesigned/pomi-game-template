import test from "node:test";
import { URL } from "node:url";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { createRealtimeTest } from "@pomiapp/game-sdk/testing";
// Load the build output of this project's own trusted rules.
const source = await readFile(
  new URL("./dist/server.js", import.meta.url),
  "utf8",
);
const rules = runInNewContext(source + ";PomiGame.default");
test("两名车手起步、恢复检查点并完成比赛", () => {
  const options = { players: 2, seed: "race" };
  const game = createRealtimeTest(rules, options);
  game.step(60);
  game.input(0, { kind: "control", seq: 1, value: { gas: true } });
  game.step(5);
  assert.ok(game.view(null).cars[0].distance > 0);
  assert.equal(game.view(null).item, null);
  const resumed = createRealtimeTest(rules, {
    ...options,
    checkpoint: game.checkpoint(),
  });
  resumed.step(3600);
  assert.equal(resumed.frame().winners.length, 1);
});
