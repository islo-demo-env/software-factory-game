import { fresh, tick, input, context } from "./server.mjs";
import test from "node:test";
import assert from "node:assert/strict";
function play() {
  const g = fresh(),
    p = { i: 40, dir: 3, xp: [0, 0, 0] };
  g.p.push(p);
  walk("ddd aaa");
  function walk(seq) {
    for (let key of seq)
      input(g, p, key === " " ? "use" : String("dsaw".indexOf(key)));
  }
  return { g, p, walk };
}
test("Cable spool draws and unplugs underfoot", () => {
  const { g, p, walk } = play();
  walk("aawwaa ddssdss dd ");
  assert.ok([65, 66, 67].every((i) => g.tiles[i].wire));
  assert.equal(context(g, p)[0], "cut");
  walk(" ");
  assert.ok(!g.tiles[67].wire);
});
test("Dolly places a desk ahead and retrieves it from the side", () => {
  const { g, p, walk } = play();
  walk("aaww ssdd ");
  assert.equal(g.tiles[41].k, "Dev");
  walk(" ");
  assert.equal(p.load, "Dev");
  assert.ok(!g.tiles[41].k);
});
for (const [step, hold, duration, bonus] of [
  ["w", 20, 600, 5],
  ["s", 35, 300, 10],
]) {
  test("Timed guests via " + step, () => {
    const { g, p, walk } = play();
    g.users = 10;
    g.cpu[2] = 5;
    walk("d".repeat(13) + step + " ");
    for (let i = 0; i < hold; i++) tick(g);
    assert.equal(g.bonus, bonus);
    assert.equal(context(g, p)[0], "wait");
    for (let i = 0; i < duration; i++) tick(g);
    assert.equal(g.bonus, 0);
    assert.equal(g.users, 10);
  });
}
test("Kiosks require proximity and a pivot excludes the failed app", () => {
  const g = fresh(),
    p = { i: 40, dir: 0 };
  g.p.push(p);
  input(g, p, "use");
  assert.ok(!g.app);
  p.i = 46;
  input(g, p, "use");
  assert.equal(g.app, "Till");
  g.users = 1;
  g.faults = 1;
  for (let i = 0; i < 10; i++) tick(g);
  p.i = 46;
  input(g, p, "use");
  assert.ok(!g.app);
  p.i = 43;
  input(g, p, "use");
  assert.equal(g.app, "Loop");
});
