import test from "node:test";
import assert from "node:assert/strict";
import { loadRules } from "../preview/rules.mjs";

test("两名玩家依次取子，最后取子者获胜", async () => {
  const { reduce } = await loadRules();
  let revision = 0;
  let frame;
  function apply(event) {
    frame = reduce({
      players: 2,
      matchId: "example",
      revision,
      state: frame?.state ?? null,
      event,
    });
    revision++;
  }
  function move(seat, action) {
    apply({ type: "action", seat, action });
  }
  apply({ type: "start" });
  assert.equal(frame.publicView.left, 15);
  assert.throws(() => move(1, 1));
  assert.throws(() => move(0, 4));
  for (const seat of [0, 1, 0, 1, 0]) move(seat, 3);
  assert.equal(frame.publicView.left, 0);
  assert.deepEqual(Array.from(frame.winners), [0]);
});
