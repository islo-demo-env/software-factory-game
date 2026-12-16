import test from "node:test";
import assert from "node:assert/strict";
import { demo, play } from "./demo.mjs";
test("demo streams, recovers from breach and loops", () => {
  const g = demo(),
    other = demo();
  let stream = false,
    breach = false,
    recovered = false,
    loops = 0;
  for (let i = 0; i < 4000; i++) {
    const version = g.version;
    play(g);
    stream ||= g.bonus > 0;
    breach ||= !!g.tiles[24].fire;
    recovered ||= g.version === 5 && !g.tiles[24].fire;
    if (version === 7 && !g.version) loops++;
  }
  assert.ok(stream && breach && recovered && loops >= 2);
  assert.deepEqual(other, demo());
});
test("opening automation merges, loses users and restarts manually", () => {
  const g = demo(),
    counts = new Set();
  let coding = false,
    reviewed = false;
  for (let i = 0; i < 300; i++) {
    play(g);
    coding ||= g.projections.some((a) => a.target === 17);
    reviewed ||= !!g.tiles[22].b?.ready;
    if (g.version || g.lossPause) counts.add(g.users);
    if (!g.automated) break;
  }
  assert.ok(coding && reviewed);
  assert.deepEqual([...counts].slice(-10), [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  assert.ok(!g.automated);
});
