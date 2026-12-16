import test from "node:test";
import assert from "node:assert/strict";
import { fresh, migrate, tick } from "./server.mjs";
function factory() {
  const g = fresh();
  g.app = "Loop";
  g.auto = true;
  g.tiles[44].k = "Agent";
  for (const i of [15, 16, 18, 19, 20, 22, 23]) g.tiles[i].belt = 0;
  return g;
}
test("Cloud robot codes at Dev, belts deliver to QA and Repo merges", () => {
  const g = factory();
  while (g.clock < 40) tick(g);
  const b = g.tiles[15].b;
  assert.ok(b.parts.length);
  while (g.clock < 55) tick(g);
  assert.equal(g.projections[0].source, 69);
  assert.equal(g.tiles[17].b, b);
  while (!g.tiles[18].b && g.clock < 80) tick(g);
  assert.equal(g.tiles[18].b, b);
  assert.equal(b.parts.length, 0);
  assert.ok(!b.ready);
  while (!g.tiles[22].b && g.clock < 110) tick(g);
  assert.equal(g.tiles[22].b, b);
  assert.ok(b.ready);
  while (!g.version && g.clock < 130) tick(g);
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
