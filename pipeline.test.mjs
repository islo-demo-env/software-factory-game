import test from "node:test";
import assert from "node:assert/strict";
import { fresh, migrate, tick, input, context, defectChance } from "./server.mjs";
function factory() {
  const g = fresh();
  g.app = "Loop";
  g.auto = true;
  g.random = () => 0.99;
  g.tiles[44].k = "Agent";
  for (const i of [15, 16, 18, 19, 20, 22, 23]) g.tiles[i].belt = 0;
  return g;
}
function until(g, condition, limit = 400) {
  while (!condition() && g.clock < limit) tick(g);
  assert.ok(condition(), "condition reached before tick " + limit);
}
test("Cloud robot codes at Dev, belts deliver to QA and Repo merges", () => {
  const g = factory();
  while (g.clock < 40) tick(g);
  const b = g.tiles[15].b;
  assert.ok(b.parts.length);
  while (g.clock < 55) tick(g);
  assert.equal(g.projections[0].source, 69);
  assert.equal(g.tiles[17].b, b);
  while (!g.tiles[18].b && g.clock < 105) tick(g);
  assert.equal(g.tiles[18].b, b);
  assert.equal(b.parts.length, 0);
  assert.ok(!b.ready);
  while (!g.tiles[21].b && g.clock < 125) tick(g);
  for (let i = 0; i < 12; i++) tick(g);
  assert.equal(g.tiles[21].b, b);
  assert.ok(!b.ready);
  assert.ok(g.projections.some((a) => a.target === 21 && a.progress > 0));
  while (!g.tiles[22].b && g.clock < 190) tick(g);
  assert.equal(g.tiles[22].b, b);
  assert.ok(b.ready);
  while (!g.version && g.clock < 210) tick(g);
  assert.equal(g.version, 1);
  assert.equal(g.feature, b.name);
});
test("no pickup across gaps, local projection works without cloud", () => {
  const g = factory();
  delete g.tiles[15].belt;
  g.cpu[0] = 0;
  for (let i = 0; i < 40; i++) tick(g);
  assert.equal(g.projections.length, 0);
  g.tiles[48].k = "Server";
  while (g.clock < 120) tick(g);
  assert.equal(g.projections[0].source, 48);
  assert.ok(g.tiles[14].b.parts.length);
  assert.ok(!g.tiles[17].b);
  g.tiles[15].belt = 0;
  delete g.tiles[18].belt;
  while (g.clock < 165) tick(g);
  assert.equal(g.tiles[17].b.parts.length, 0);
  assert.equal(g.version, 0);
});
test("legacy rooms retain cargo", () => {
  const g = factory();
  g.tiles[21].k = "Repo";
  g.tiles[24].k = "Live";
  const b = (g.tiles[21].b = { parts: [], done: [], bugs: [] });
  migrate(g);
  migrate(g);
  assert.equal(g.tiles[21].k, "QA");
  assert.equal(g.tiles[24].k, "Repo");
  assert.equal(g.tiles[21].b, b);
});
test("QA waits without an agent and rechecks detectable defects", () => {
  const g = factory();
  delete g.tiles[44].k;
  const b = (g.tiles[21].b = { parts: [], bugs: [0], done: [0], rank: 1 });
  for (let i = 0; i < 40; i++) tick(g);
  assert.equal(g.tiles[21].b, b);
  assert.ok(!b.ready);
  g.tiles[44].k = "Agent";
  for (let i = 0; i < 26; i++) tick(g);
  assert.deepEqual(b.bugs, []);
  assert.ok(!b.ready);
  assert.deepEqual(b.parts, [0]);
  assert.ok(b.failed);
  assert.equal(g.version, 0);
});
test("complexity sets one stable defect roll per original ticket", () => {
  assert.ok(defectChance(1) < defectChance(2));
  assert.ok(defectChance(2) < defectChance(3));
  const g = factory();
  const rolls = [0.4, 0.4, 0.99];
  g.random = () => rolls.shift();
  until(g, () => !!g.tiles[15].b, 45);
  assert.equal(g.tiles[15].b.complexity, 1);
  assert.deepEqual(g.tiles[15].b.bugs, []);
  until(g, () => !!g.tiles[15].b && g.tiles[15].b.complexity === 2, 300);
  assert.equal(g.tiles[15].b.bugs.length, 1);
  assert.equal(rolls.length, 1);
});
test("automated rejection rides the inbound belts to Dev, then returns through QA and merges", () => {
  const g = factory();
  g.random = () => 0;
  until(g, () => !!g.tiles[15].b, 45);
  const b = g.tiles[15].b;
  until(g, () => b.failed, 200);
  assert.equal(g.version, 0);
  assert.equal(b.ready, false);
  assert.deepEqual(b.parts, [0]);
  const visited = new Set();
  while (!g.version && g.clock < 400) {
    for (const i of [20, 19, 18, 17]) if (g.tiles[i].b === b) visited.add(i);
    assert.equal(g.tiles.filter((t) => t.b === b || t.upper === b).length, 1);
    tick(g);
  }
  assert.equal(g.version, 1);
  // The ticket traverses every physical return tile before coding again.
  assert.deepEqual([...visited].sort((a, b) => a - b), [17, 18, 19, 20]);
  assert.equal(b.failed, false);
  assert.equal(b.ready, true);
  assert.equal(b.bugs.length, 0);
  assert.equal(g.feature, b.name);
});
test("blocked return waits in place and resumes without another QA roll", () => {
  const g = factory();
  let rolls = 0;
  g.random = () => (rolls++, 0);
  until(g, () => !!g.tiles[15].b, 45);
  const b = g.tiles[15].b;
  until(g, () => b.failed, 200);
  g.tiles[19].fire = 1000;
  until(g, () => g.tiles[20].b === b, 210);
  for (let n = 0; n < 35; n++) tick(g);
  assert.equal(g.tiles[20].b, b);
  assert.equal(g.version, 0);
  assert.equal(b.parts.length, 1);
  assert.equal(rolls, 1);
  assert.equal(rolls, g.serial);
  g.tiles[19].fire = 0;
  until(g, () => g.version === 1, 400);
  assert.equal(g.feature, b.name);
});
test("specialist test rejects once and sends affected work to Dev", () => {
  const g = factory();
  g.random = () => 0;
  g.cpu[1] = 1;
  g.tiles[19].k = "UI";
  until(g, () => !!g.tiles[15].b, 45);
  const b = g.tiles[15].b;
  until(g, () => b.failed, 100);
  assert.deepEqual(b.parts, [0]);
  assert.deepEqual(b.bugs, []);
  assert.equal(g.version, 0);
  until(g, () => g.version === 1, 400);
  assert.equal(b.complexity, 1);
  assert.equal(b.done.filter((x) => x === 0).length, 2);
});
test("a saved rejected ticket resumes its return and re-review", () => {
  const g = factory();
  g.random = () => 0;
  until(g, () => !!g.tiles[15].b, 45);
  until(g, () => g.tiles[20].b?.failed, 200);
  const saved = JSON.parse(JSON.stringify(g));
  assert.equal(saved.tiles[20].b.complexity, 1);
  assert.equal(saved.tiles[20].b.returning, true);
  until(saved, () => saved.version === 1, 400);
  assert.equal(saved.faults || 0, 0);
});
test("a player carries rejected work back to Dev and reviews it again", () => {
  const g = fresh();
  g.app = "Loop";
  g.random = () => 0;
  const p = { i: 27, dir: 3, xp: [0, 0, 0], timer: 0 };
  g.p.push(p);
  input(g, p, "take");
  const b = p.b;
  assert.equal(b.complexity, 1);
  const workAt = (i, count) => {
    p.i = i;
    p.dir = 3;
    input(g, p, "act");
    for (let n = 0; n < count; n++) tick(g);
  };
  workAt(30, 15);
  assert.equal(b.parts.length, 0);
  workAt(34, 10);
  assert.equal(b.failed, true);
  assert.equal(context(g, p)[2], "Drop · Next Dev");
  assert.equal(g.version, 0);
  workAt(30, 12);
  assert.equal(b.parts.length, 0);
  assert.equal(b.failed, true);
  workAt(34, 10);
  assert.equal(b.ready, true);
  assert.equal(b.failed, false);
  p.i = 37;
  p.dir = 3;
  input(g, p, "use");
  assert.equal(g.version, 1);
});
for (const [app, roll, fails] of [
  ["Loop", 0, true],
  ["Loop", 0.99, false],
  ["Till", 0, true],
]) {
  test(`${app} Patch ticket ${fails ? "fails and passes rework" : "passes"} after one roll`, () => {
    const g = fresh();
    g.app = app;
    g.users = 100;
    g.faults = 1;
    let rolls = 0;
    g.random = () => (rolls++, roll);
    const p = { i: 27, dir: 3, xp: [0, 0, 0], timer: 0 };
    g.p.push(p);
    input(g, p, "take");
    const b = p.b;
    const skill = app === "Loop" ? 0 : 1;
    assert.equal(b.name, "Patch");
    assert.equal(b.fix, true);
    assert.equal(b.complexity, 1);
    assert.deepEqual(b.bugs, fails ? [skill] : []);
    const workAt = (i, count) => {
      p.i = i;
      p.dir = 3;
      input(g, p, "act");
      for (let n = 0; n < count; n++) tick(g);
    };
    workAt(30, 15);
    workAt(34, 10);
    assert.equal(b.failed || false, fails);
    assert.equal(g.version, 0);
    if (fails) {
      assert.deepEqual(b.parts, [skill]);
      workAt(30, 12);
      assert.equal(b.failed, true);
      workAt(34, 10);
    }
    assert.equal(b.ready, true);
    assert.equal(b.failed, false);
    assert.equal(rolls, 1);
    p.i = 37;
    p.dir = 3;
    input(g, p, "use");
    assert.equal(g.version, 1);
    assert.equal(g.faults, 0);
  });
}
