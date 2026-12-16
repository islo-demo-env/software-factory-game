import { fresh } from "./entities.mjs";
import { infect } from "./incidents.mjs";
import { markReleased } from "./ticket-lifecycle.mjs";
import { stationIds } from "./world.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Ticket} Ticket */

/** @param {Game} g @param {Ticket} b */
export function release(g, b) {
  markReleased(b);
  g.version++;
  g.feature = b.name;
  g.users += Math.max(9, Math.ceil(g.users * 0.65));
  if (b.bugs.length) {
    g.faults = (g.faults || 0) + 1;
    if (b.bugs.includes(2)) infect(g, g.tiles[stationIds.Repo]);
  }
  if (b.fix) g.faults = Math.max(0, (g.faults ?? 0) - 1);
  g.log = "Merged and live • " + b.name;
  if (g.version === 4) infect(g, g.tiles[stationIds.Repo]);
  if (g.users >= 10 * 2 ** g.level) {
    g.level++;
    g.credits++;
    g.log = "Milestone! Pick a free upgrade";
  }
}

/** @param {Game} g */
export function stepEconomy(g) {
  const T = g.tiles;
  let load =
    1 +
    Math.floor(
      Math.log10(g.users + (g.bonus || 0)) * (g.app === "Loop" ? 1.3 : 1),
    );
  let power = g.cpu[2] + T.filter((t) => t.k === "Server" && !t.fire).length;
  g.power = power;
  g.load = load;
  if (
    g.faults ||
    power < load ||
    T[stationIds.Repo].fire ||
    T[stationIds.DB].fire
  )
    g.users -= Math.ceil(g.users * 0.025);
  if (g.users <= 0) {
    let old = g.app,
      players = g.p;
    const random = g.random;
    Object.assign(g, fresh(), {
      last: old,
      app: null,
      faults: 0,
      feature: null,
      p: players,
      auto: false,
      tests: false,
      racks: false,
    });
    if (random) g.random = random;
    players.forEach((p) => {
      delete p.b;
      delete p.load;
      p.routing = false;
      p.i = 40;
      p.hold = false;
    });
  }
}
