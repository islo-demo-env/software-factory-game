import test from "node:test";
import assert from "node:assert/strict";
import { fresh, makeTicket } from "./entities.mjs";
import { completeDevelopment, rejectTicket, approveTicket, markReleased, ticketState } from "./ticket-lifecycle.mjs";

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
