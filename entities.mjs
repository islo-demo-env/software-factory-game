import { stationIds } from "./world.mjs";

export function fresh() {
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
  for (const [k, i] of Object.entries(stationIds))
    g.tiles[i].k = k;
  return g;
}
export function migrate(g) {
  while (g.tiles.length < 121) g.tiles.push({});
  if (g.tiles[24].k === "Live") {
    g.tiles[21].k = "QA";
    g.tiles[24].k = "Repo";
    if (g.tiles[21].fire && !g.tiles[24].fire) {
      g.tiles[24].fire = g.tiles[21].fire;
      delete g.tiles[21].fire;
    }
  }
}
export const qaOdds = { base: 0.1, perPart: 0.2, cap: 0.85 };
export function defectChance(complexity) {
  return Math.max(
    0,
    Math.min(1, qaOdds.cap, qaOdds.base + qaOdds.perPart * complexity),
  );
}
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
export function ticket(g) {
  const m = g.app === "Loop",
    n = g.serial++ % 3;
  return makeTicket(
    g,
    (m ? ["Profile", "Photos", "Chat"] : ["Cart", "Checkout", "Refund"])[n],
    (m ? [[0], [0, 1], [2, 0]] : [[1], [2, 1], [1, 2]])[n],
  );
}
