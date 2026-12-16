import { dirs, skills, next } from "./world.mjs";
import { infect } from "./incidents.mjs";
import {
  needsDevelopment,
  isReturning,
  isReviewed,
} from "./ticket-lifecycle.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Tile} Tile */
/** @typedef {import("./game-types.mjs").Ticket} Ticket */

/** @param {Game} g @param {Tile} t @param {Ticket} b @returns {boolean} */
function deliver(g, t, b) {
  if (t.b || t.fire) return false;
  if (b.dirty) infect(g, t);
  t.b = b;
  return true;
}

/** @param {Game} g @param {Tile} t @param {number} i */
export function routeCargoTile(g, t, i) {
  const T = g.tiles;
  for (let slot of /** @type {Array<"b" | "upper">} */ (["b", "upper"])) {
    let item = t[slot];
    if (!item || item.moved === g.clock) continue;
    let high = slot === "upper" || t.lift;
    let dir = high
      ? t.high
      : isReturning(item) && t.reject != null
        ? t.reject
        : isReturning(item) && t.belt != null
          ? (t.belt + 2) % 4
          : t.belt;
    if (t.k) {
      if (
        t.fire ||
        t.k === "Repo" ||
        (t.k === "Dev" && needsDevelopment(item)) ||
        (t.k === "QA" && !isReviewed(item) && !isReturning(item)) ||
        (skills.includes(t.k) && !g.cpu[1])
      )
        continue;
      dir =
        isReturning(item) && t.k !== "Dev"
          ? (t.reject ??
            dirs.findIndex((_, j) => T[next(i, j)]?.belt === (j + 2) % 4))
          : dirs.findIndex((_, j) => T[next(i, j)]?.belt === j);
    }
    if (dir == null) continue;
    let n = T[next(i, dir)];
    if (!n || n.fire) continue;
    if (high && n.high != null) {
      if (n.upper) continue;
      n.upper = item;
    } else if (
      n.k === "Agent" ||
      (n.k === "QA" && needsDevelopment(item)) ||
      (n.k === "Repo" && !isReviewed(item)) ||
      !deliver(g, n, item)
    )
      continue;
    item.moved = g.clock;
    delete t[slot];
  }
}
