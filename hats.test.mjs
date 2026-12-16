import test from "node:test";
import assert from "node:assert/strict";
import { HAT_NAMES, HAT_PARTS, hatForPlayer } from "./hats.mjs";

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
