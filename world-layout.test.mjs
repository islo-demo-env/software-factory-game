import test from "node:test";
import assert from "node:assert/strict";
import { floor, street } from "./world-layout.mjs";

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
