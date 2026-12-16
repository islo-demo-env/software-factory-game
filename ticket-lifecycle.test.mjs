import test from "node:test";
import assert from "node:assert/strict";
import { fresh, makeTicket } from "./entities.mjs";
import { completeDevelopment, rejectTicket, approveTicket, markReleased, ticketState, needsReview, isReturning, isReviewed } from "./ticket-lifecycle.mjs";
import { dispatchAutomation, stepStationTile } from "./automation.mjs";
import { routeCargoTile } from "./conveyor.mjs";
import { stationIds } from "./world.mjs";

test("ticket lifecycle does not depend on physical location", () => {
  const game = fresh();
  game.random = () => 0;
  const ticket = makeTicket(game, "Profile", [0]);
  game.tiles[14].b = ticket;
  assert.equal(ticketState(ticket), "spec");
  completeDevelopment(ticket, 0);
  assert.equal(ticketState(ticket), "code");
  game.tiles[21].b = ticket;
  delete game.tiles[14].b;
  assert.equal(rejectTicket(ticket, [0]), true);
  assert.equal(ticketState(ticket), "rework");
  assert.equal(ticket.returning, true);
  completeDevelopment(ticket, 0);
  assert.equal(ticketState(ticket), "code");
  approveTicket(ticket);
  assert.equal(ticketState(ticket), "reviewed");
  assert.equal(ticket.returning, false);
  markReleased(ticket);
  assert.equal(ticketState(ticket), "released");
  assert.equal(game.tiles[21].b, ticket);
});

test("legacy rework already coded waits for QA rather than returning again", () => {
  const oldTicket = { parts: [], bugs: [], done: [0], failed: true, returning: false };
  assert.equal(ticketState(oldTicket), "code");
  assert.equal(needsReview(oldTicket), true);
  assert.equal(isReturning(oldTicket), false);
});

test("automation follows lifecycle state when legacy ready flags disagree", () => {
  const game = fresh();
  game.app = "Loop";
  game.tiles[44].k = "Agent";
  const ticket = { name: "Profile", parts: [], bugs: [], done: [0], state: "code", ready: true };
  game.tiles[stationIds.QA].b = ticket;
  dispatchAutomation(game);
  assert.equal(game.projections[0].target, stationIds.QA);
  ticket.state = "reviewed";
  ticket.ready = false;
  dispatchAutomation(game);
  assert.equal(game.projections[0].target, 44);
  game.tiles[stationIds.Repo].b = ticket;
  assert.equal(stepStationTile(game, game.tiles[stationIds.Repo], stationIds.Repo, 1), true);
  assert.equal(game.version, 1);
  assert.equal(ticket.state, "released");
});

test("conveyor uses lifecycle state for returns, QA stops, and Repo delivery", () => {
  const game = fresh();
  game.app = "Loop";
  const rejected = { parts: [0], bugs: [], done: [0], state: "rework", returning: false };
  game.tiles[19].belt = 0;
  game.tiles[19].b = rejected;
  routeCargoTile(game, game.tiles[19], 19);
  assert.equal(game.tiles[18].b, rejected);
  const awaitingReview = { parts: [], bugs: [], done: [0], state: "code", ready: true };
  game.tiles[stationIds.QA].b = awaitingReview;
  game.tiles[22].belt = 0;
  routeCargoTile(game, game.tiles[stationIds.QA], stationIds.QA);
  assert.equal(game.tiles[stationIds.QA].b, awaitingReview);
  const reviewed = { parts: [], bugs: [], done: [0], state: "reviewed", ready: false };
  game.tiles[23].belt = 0;
  game.tiles[23].b = reviewed;
  routeCargoTile(game, game.tiles[23], 23);
  assert.equal(game.tiles[stationIds.Repo].b, reviewed);
  assert.equal(isReviewed(reviewed), true);
});
