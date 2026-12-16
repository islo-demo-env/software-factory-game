import test from "node:test";
import assert from "node:assert/strict";
import { demo, play } from "./demo.mjs";
import { context } from "./server.mjs";
import { plan, walkTo } from "./demo-navigation.mjs";
import { crewGoal } from "./demo-planning.mjs";

test("demo planner finds actions accepted by the human action API", () => {
  const game = demo(false);
  game.app = "Loop";
  const player = game.p[0];
  player.i = 27;
  player.dir = 3;
  assert.deepEqual(crewGoal(game, player), ["take", 14]);
  assert.equal(plan(game, player, "take", 14), "use");
  assert.equal(walkTo(game, player, 28), "0");
});
function seededRandom(seed) {
  let state = seed;
  return () => ((state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32);
}

test("seeded demo replays two complete reset loops across defect rolls", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const run = () => {
      const g = demo(true, seededRandom(seed));
      const loops = [];
      for (let frame = 0; frame < 2500 && loops.length < 2; frame++) {
        const version = g.version;
        play(g);
        if (version === 7 && g.version === 0) {
          assert.deepEqual(g.p.map((p) => p.id), [0, 1]);
          loops.push(frame);
        }
      }
      assert.equal(loops.length, 2, `seed ${seed} completes two loops`);
      assert.ok(loops[0] < 1000 && loops[1] < 2000, `seed ${seed} keeps pace`);
      return loops;
    };
    assert.deepEqual(run(), run(), `seed ${seed} replays`);
  }
});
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
  assert.deepEqual(g.p.map((p) => [p.id, p.i]), [[0, 40], [1, 41]]);
});

test("both players cooperate through shutdown and two complete demo loops", () => {
  const g = demo();
  const cycles = [];
  let activity = {
    moves: [0, 0],
    coding: false,
    handoff: false,
    review: false,
    merge: false,
    stream: false,
    repair: false,
    shutdown: false,
    recovery: false,
    conveyor: false,
    hologram: false,
  };
  for (let i = 0; i < 3000 && cycles.length < 2; i++) {
    assert.deepEqual(g.p.map((p) => p.id), [0, 1]);
    const before = g.p.map((p) => ({ i: p.i, xp: [...p.xp], b: p.b }));
    const version = g.version;
    const cargo = g.tiles[32].b;
    activity.review ||= g.p[1].hold && context(g, g.p[1])[0] === "review";
    activity.repair ||= g.p[1].hold && context(g, g.p[1])[0] === "repair";
    play(g);
    g.p.forEach((p, j) => {
      if (p.i !== before[j].i) activity.moves[j]++;
    });
    activity.coding ||= g.p[0].xp.some((xp, j) => xp > before[0].xp[j]);
    activity.handoff ||= !!cargo && g.p[1].b === cargo && !g.tiles[32].b;
    activity.merge ||= g.version > version && !!before[1].b?.ready && !g.p[1].b;
    activity.stream ||= g.bonus > 0;
    activity.shutdown ||= !!g.lossPause;
    activity.recovery ||= g.version >= 5 && !g.tiles[24].fire;
    activity.conveyor ||= !!g.tiles[22].b || !!g.tiles[23].b;
    activity.hologram ||= g.projections.some((a) => a.target === 17);
    if (version === 7 && g.version === 0) {
      assert.ok(i < (cycles.length + 1) * 1000, "demo should not stall");
      cycles.push(activity);
      activity = {
        moves: [0, 0], coding: false, handoff: false, review: false,
        merge: false, stream: false, repair: false, shutdown: false,
        recovery: false, conveyor: false, hologram: false,
      };
    }
  }
  assert.equal(cycles.length, 2);
  for (const cycle of cycles) {
    assert.ok(cycle.moves.every((n) => n > 20), "both players must move");
    for (const [name, observed] of Object.entries(cycle))
      if (name !== "moves") assert.ok(observed, `${name} must occur in each loop`);
  }
});
