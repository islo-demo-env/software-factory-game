import { skills, tools } from "./world.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Tile} Tile */

/** @param {Game} g @param {number} i @returns {string | undefined} */
export function dock(g, i) {
  let k = tools[i - 91];
  if (
    (k === "Agent" && !g.auto) ||
    (skills.includes(k) && !g.tests) ||
    (k === "Server" && !g.racks)
  )
    return;
  return k;
}
/** @param {Game} g @param {number} i @returns {boolean} */
export function free(g, i) {
  let t = g.tiles[i];
  return (
    i >= 0 &&
    i < 91 &&
    t &&
    !t.k &&
    !t.b &&
    !t.upper &&
    !t.wire &&
    t.belt == null &&
    t.high == null &&
    !g.p.some((q) => q.i === i)
  );
}

/** @param {Tile} t @param {string} k @param {number} d */
export function lay(t, k, d) {
  if (k === "Cable") t.wire = true;
  else if (k === "Bridge") t.high = d;
  else t.belt = d;
}
