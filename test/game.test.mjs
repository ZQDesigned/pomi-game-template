import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadRules } from "../preview/rules.mjs";
import { createTableTest } from "@pomiapp/game-sdk/testing";
const { reduce: rules } = await loadRules();
test("三人私有报价、重复提交、断线超时与最终排名", () => {
  const game = createTableTest(rules, { players: 3, seed: "three-seats" });
  assert.deepEqual(game.view(null).hand, []);
  const hand = game.view(0).hand;
  assert.equal(new Set(hand).size, 4);
  game.act(0, hand[0]);
  assert.throws(() => game.act(0, hand[1]));
  assert.deepEqual(game.view(1).revealed, []);
  game.setPresent(2, false);
  const preserved = game.view(2).hand;
  game.tick(35000);
  assert.equal(game.view(null).revealed[2], Math.min(...preserved));
  game.setPresent(2, true);
  for (let i = 0; i < 5; i++) game.tick(game.frame().deadline);
  const { winners, publicView } = game.frame();
  const best = Math.max(...publicView.scores);
  const expected = publicView.scores.flatMap((v, i) => (v === best ? [i] : []));
  assert.deepEqual(winners, expected.length === 3 ? [] : expected);
  assert.equal(publicView.phase, "finished");
});

test("送审文件携带当前项目的市场宣传图", async () => {
  const release = JSON.parse(
    await readFile(new URL("../dist/release.json", import.meta.url), "utf8"),
  );
  const cover = await readFile(new URL("../cover.png", import.meta.url));
  assert.equal(
    release.cover,
    "data:image/png;base64," + cover.toString("base64"),
  );
});
