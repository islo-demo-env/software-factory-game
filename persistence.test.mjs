import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "./entities.mjs";
import { SAVE_VERSION, parseSave, serializeSave } from "./persistence.mjs";

test("legacy room migration preserves layout, incident, and rejected cargo", () => {
  const old = fresh();
  old.app = "Loop";
  old.version = 4;
  old.tiles[21].k = "Repo";
  old.tiles[24].k = "Live";
  old.tiles[21].fire = 17;
  old.tiles[20].belt = 0;
  old.tiles[20].b = { name: "Profile", parts: [0], done: [0], bugs: [], failed: true, returning: true, moved: 55 };
  old.tiles[19].upper = { name: "Photos", parts: [], done: [0, 1], bugs: [], ready: true };
  old.tiles[18].b = { name: "Chat", parts: [], done: [2], bugs: [], failed: true, returning: false };
  const migrated = parseSave(JSON.stringify(old));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.tiles[21].k, "QA");
  assert.equal(migrated.tiles[24].k, "Repo");
  assert.equal(migrated.tiles[24].fire, 17);
  assert.equal(migrated.tiles[20].b.state, "rework");
  assert.equal(migrated.tiles[19].upper.state, "reviewed");
  assert.equal(migrated.tiles[18].b.state, "code");
  assert.equal(migrated.tiles[20].b.moved, 55);
  assert.equal(migrated.tiles[20].belt, 0);
  assert.deepEqual(parseSave(serializeSave(migrated)), migrated);
});

test("save serialization omits connected seats and keeps released progress", () => {
  const game = fresh();
  game.p.push({ id: 0, i: 40, xp: [2, 3, 4] });
  game.skills = { 0: [2, 3, 4] };
  game.version = 6;
  const restored = parseSave(serializeSave(game));
  assert.deepEqual(restored.p, []);
  assert.deepEqual(restored.skills, game.skills);
  assert.equal(restored.version, 6);
});
