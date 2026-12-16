import { stationIds } from "./world.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Ticket} Ticket */

/** @returns {Game} */
export function fresh() {
  /** @type {Game} */
  let g = {
    tiles: Array.from({ length: 121 }, () => ({})),
    projections: [],
    p: [],
    users: 1,
    bonus: 0,
    remaining: 0,
    cooldown: 0,
    peak: 1,
    version: 0,
    clock: 0,
    cpu: [1, 1, 2],
    credits: 0,
    level: 0,
    log: "Choose a product",
    serial: 0,
  };
  for (const [k, i] of Object.entries(stationIds)) g.tiles[i].k = k;
  return g;
}
/** @param {Game} g */
export function migrate(g) {
  while (g.tiles.length < 121) g.tiles.push({});
  if (g.tiles[stationIds.Repo].k === "Live") {
    g.tiles[stationIds.QA].k = "QA";
    g.tiles[stationIds.Repo].k = "Repo";
    if (g.tiles[stationIds.QA].fire && !g.tiles[stationIds.Repo].fire) {
      g.tiles[stationIds.Repo].fire = g.tiles[stationIds.QA].fire;
      delete g.tiles[stationIds.QA].fire;
    }
  }
}
export const qaOdds = { base: 0.1, perPart: 0.2, cap: 0.85 };
/** @param {number} complexity @returns {number} */
export function defectChance(complexity) {
  return Math.max(
    0,
    Math.min(1, qaOdds.cap, qaOdds.base + qaOdds.perPart * complexity),
  );
}
/** @param {Game} g @param {string} name @param {number[]} parts @param {Partial<Ticket>} [extra] @returns {Ticket} */
export function makeTicket(g, name, parts, extra = {}) {
  const chance = defectChance(parts.length),
    roll = g.random?.() ?? Math.random();
  return {
    name,
    parts: [...parts],
    state: "spec",
    complexity: parts.length,
    bugs:
      roll < chance ? [parts[Math.floor((roll / chance) * parts.length)]] : [],
    done: [],
    ...extra,
  };
}
/** @param {Game} g @returns {Ticket} */
export function ticket(g) {
  const m = g.app === "Loop",
    n = g.serial++ % 3;
  return makeTicket(
    g,
    (m ? ["Profile", "Photos", "Chat"] : ["Cart", "Checkout", "Refund"])[n],
    (m ? [[0], [0, 1], [2, 0]] : [[1], [2, 1], [1, 2]])[n],
  );
}
