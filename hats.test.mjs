import test from "node:test";
import assert from "node:assert/strict";
import {
  HAT_NAMES, HAT_PARTS, HAT_TOP, PLAYER_TAG_Y, PLAYER_PROMPT_Y,
  hatForPlayer,
} from "./hats.mjs";

test("ten named hats have distinct modeled silhouettes", () => {
  assert.equal(HAT_NAMES.length, 10);
  assert.equal(HAT_PARTS.length, 10);
  assert.equal(new Set(HAT_NAMES).size, 10);
  const signatures = new Set();
  for (const parts of HAT_PARTS) {
    assert.ok(parts.length >= 2);
    assert.ok(parts.some((p) => p.color === "main"));
    assert.ok(parts.every((p) => p.w > 0 && p.h > 0 && p.d > 0));
    assert.ok(parts.every((p) => p.y >= 1.2));
    // Use geometry and position, independent of color, to detect a recolor-only variant.
    const silhouette = parts.map(({ shape, x, y, z, w, h, d }) =>
      [shape, x, y, z, w, h, d].join(":"),
    ).join("|");
    assert.ok(!signatures.has(silhouette));
    signatures.add(silhouette);
  }
  assert.ok(HAT_PARTS[2].some((p) => p.w > 1)); // cowboy brim
  assert.ok(HAT_PARTS[3].some((p) => p.y + p.h / 2 > 1.7)); // top hat crown
  assert.ok(HAT_PARTS[9].some((p) => p.shape === "cone")); // wizard point
});

test("room assignments are stable, shared, varied and distinct across seats", () => {
  const styles = new Set();
  for (let room = 0; room < 30; room++) {
    const name = `game-${room}`;
    const hats = [0, 1, 2, 3].map((id) => hatForPlayer(name, id));
    assert.equal(new Set(hats).size, 4);
    assert.deepEqual(hats, [0, 1, 2, 3].map((id) => hatForPlayer(name, id)));
    hats.forEach((hat) => styles.add(hat));
  }
  assert.equal(styles.size, 10);
});

test("player labels clear every hat and one another", () => {
  const tallestPart = Math.max(...HAT_PARTS.flatMap((parts) =>
    parts.map(({ y, h }) => y + h / 2),
  ));
  assert.equal(HAT_TOP, tallestPart);
  // Sprite heights follow the width ratios in client.js's label function.
  const tagHalfHeight = 0.86 * 0.29 / 2;
  const promptHalfHeight = 2.35 * 0.22 / 2;
  assert.ok(PLAYER_TAG_Y - tagHalfHeight > HAT_TOP + 0.05);
  assert.ok(PLAYER_PROMPT_Y - promptHalfHeight > PLAYER_TAG_Y + tagHalfHeight + 0.05);
});
