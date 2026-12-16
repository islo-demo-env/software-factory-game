import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "./entities.mjs";
import { release, stepEconomy } from "./economy.mjs";
import { stationIds } from "./world.mjs";

test("release incidents and economy use the shared Repo and DB stations", () => {
  const game = fresh();
  game.app = "Loop";
  game.users = 100;
  release(game, { name: "Auth", parts: [], bugs: [2], done: [2], ready: true });
  assert.equal(game.tiles[stationIds.Repo].fire, 60);
  assert.equal(game.faults, 1);
  game.faults = 0;
  game.tiles[stationIds.Repo].fire = 0;
  game.tiles[stationIds.DB].fire = 10;
  const users = game.users;
  stepEconomy(game);
  assert.ok(game.users < users);
});
