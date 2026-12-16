import { walkNext, kiosks } from "./world.mjs";
import { context } from "./simulation.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Player} Player */

// Search for a tile where the ordinary interaction button performs our goal.
/** @param {Game} g @param {Player} p @param {string} goal @param {number} [target] @returns {string | undefined} */
export function plan(g, p, goal, target) {
  const seen = new Set([p.i]);
  /** @type {Array<[number, string | null]>} */
  const queue = [[p.i, null]];
  for (const [i, first] of queue) {
    const action = context(g, { ...p, i });
    if (action[0] === goal && (target == null || action[1] === target))
      return first ?? "use";
    for (let d = 0; d < 4; d++) {
      const n = walkNext(i, d);
      if (n < 0 || seen.has(n) || g.tiles[n].k || (!g.app && kiosks[n]))
        continue;
      seen.add(n);
      queue.push([n, first ?? String(d)]);
    }
  }
}
/** @param {Game} g @param {Player} p @param {number} target @returns {string | undefined} */
export function walkTo(g, p, target) {
  if (p.i === target) return;
  const seen = new Set([p.i]);
  /** @type {Array<[number, string | null]>} */
  const queue = [[p.i, null]];
  for (const [i, first] of queue) {
    for (let d = 0; d < 4; d++) {
      const n = walkNext(i, d);
      if (n < 0 || seen.has(n) || g.tiles[n].k || (!g.app && kiosks[n]))
        continue;
      if (n === target) return first ?? String(d);
      seen.add(n);
      queue.push([n, first ?? String(d)]);
    }
  }
}
