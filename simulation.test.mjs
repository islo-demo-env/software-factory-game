import test from "node:test";
import assert from "node:assert/strict";
import { fresh, applyAction, advance } from "./simulation.mjs";

function seededGame(seed) {
  let state = seed;
  const game = fresh();
  game.random = () => ((state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32);
  game.p.push(
    { id: 0, i: 27, dir: 3, xp: [0, 0, 0], timer: 0 },
    { id: 1, i: 43, dir: 0, xp: [0, 0, 0], timer: 0 },
  );
  return game;
}

test("isolated action and tick transcript replays exactly", () => {
  const events = [
    ["action", 1, "use"],
    ["action", 0, "take"],
    ["tick", 17],
    ["action", 0, "0"],
    ["tick", 23],
  ];
  for (const seed of [1, 7, 23]) {
    const run = () => {
      const game = seededGame(seed);
      for (const [kind, id, action] of events)
        if (kind === "tick") advance(game, id);
        else assert.equal(applyAction(game, id, action), true);
      assert.equal(applyAction(game, 9, "use"), false);
      assert.equal(game.app, "Loop");
      assert.equal(game.clock, 40);
      assert.ok(game.p[0].b);
      return JSON.parse(JSON.stringify(game));
    };
    assert.deepEqual(run(), run(), `seed ${seed}`);
  }
});
