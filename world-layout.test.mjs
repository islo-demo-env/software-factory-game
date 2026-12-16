import test from "node:test";
import assert from "node:assert/strict";
import { floor, street } from "./world-layout.mjs";
import { floorX, floorZ, next, walkNext, stationIds, kiosks, tools } from "./world.mjs";
import { fresh, makeTicket } from "./entities.mjs";

test("shared map and factories retain original tile IDs", () => {
  const game = fresh();
  for (const [name, tile] of Object.entries(stationIds))
    assert.equal(game.tiles[tile].k, name);
  assert.deepEqual(kiosks, { 44: "Loop", 47: "Till" });
  assert.equal(tools.length, 11);
  assert.deepEqual([floorX(14), floorZ(14)], [-5, -2]);
  assert.equal(next(12, 0), -1);
  assert.equal(walkNext(39, 2), 99);
  assert.equal(walkNext(99, 0), 39);
  game.random = () => 0;
  assert.deepEqual(makeTicket(game, "Spec", [0]).bugs, [0]);
});

test("the factory and side rooms rest on the sidewalk", () => {
  const pavement = street.y + street.sidewalkCenterY + street.sidewalkThickness / 2;
  const factoryBase = floor.centerY - floor.factoryThickness / 2;
  const sideRoomBase = floor.centerY - floor.sideRoomThickness / 2;
  assert.ok(Math.abs(pavement - factoryBase) < 0.03);
  assert.ok(Math.abs(pavement - sideRoomBase) < 0.03);
  assert.ok(pavement < -0.11, "sidewalk must stay below the play tiles");
});

test("street traffic remains near player scale", () => {
  const playerHeight = 1.34;
  const busHeight = street.busScale[1] * (0.64 + 0.035);
  const carHeight = street.carScale[1] * (0.56 + 0.035);
  for (const height of [busHeight, carHeight]) {
    assert.ok(height > playerHeight * 0.8);
    assert.ok(height < playerHeight * 1.5);
  }
});
