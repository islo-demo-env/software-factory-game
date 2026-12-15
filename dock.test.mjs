import { fresh, input, context } from "./server.mjs";
import test from "node:test";
import assert from "node:assert/strict";
function play() {
  const g = fresh(),
    p = { i: 40, dir: 3, xp: [0, 0, 0] };
  g.p.push(p);
  input(g, p, "Loop");
  function walk(seq) {
    for (let key of seq)
      input(g, p, key === " " ? "use" : String("dsaw".indexOf(key)));
  }
  return { g, p, walk };
}
test("Cable spool draws and unplugs underfoot", () => {
  const { g, p, walk } = play();
  walk("sssa w dd ");
  assert.ok([65, 66, 67].every((i) => g.tiles[i].wire));
  assert.equal(context(g, p)[0], "cut");
  walk(" ");
  assert.ok(!g.tiles[67].wire);
});
test("Dolly places a desk ahead and retrieves it from the side", () => {
  const { g, p, walk } = play();
  walk("sssd ww ");
  assert.equal(g.tiles[41].k, "Dev");
  walk(" ");
  assert.equal(p.load, "Dev");
  assert.ok(!g.tiles[41].k);
});
