import { skills, standardRoute, stationIds } from "./world.mjs";
import { ticket } from "./entities.mjs";
import {
  completeDevelopment,
  rejectTicket,
  approveTicket,
  needsDevelopment,
  needsReview,
  isReviewed,
} from "./ticket-lifecycle.mjs";
import { release } from "./economy.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Tile} Tile */

/** @param {Game} g @returns {number} */
export function dispatchAutomation(g) {
  const T = g.tiles;
  // Projectors dispatch workers to stationary tickets. Only belts move cargo.
  /** @param {string} k */
  const stations = (k) =>
    T.flatMap((t, i) => (t.k === k && !t.fire ? [i] : []));
  const pads = stations("Agent"),
    racks = stations("Server"),
    cloud = stations("Cloud")[0];
  const capacity = racks.length + (cloud == null ? 0 : g.cpu[0]);
  const jobs = [
    ...stations("QA").filter((i) => {
      const b = T[i].b;
      return b && needsReview(b) && !b.dirty;
    }),
    ...stations("Dev").filter(
      (i) => T[i].b && needsDevelopment(T[i].b) && !T[i].b.dirty,
    ),
  ];
  const agents = pads.length;
  const previous = g.projections || [];
  // Finish assigned work before dispatching idle workers, with QA first.
  const waiting = new Set(jobs);
  const retained = new Map();
  for (const a of previous)
    if (pads.includes(a.pad) && waiting.delete(a.target))
      retained.set(a.pad, a);
  g.projections = capacity
    ? pads.map((pad, j) => {
        const old = retained.get(pad);
        const target = old?.target ?? waiting.values().next().value ?? pad;
        waiting.delete(target);
        const source = racks[j % capacity] ?? cloud;
        if (target === pad) return { pad, target, source };
        const review = T[target].k === "QA";
        const duration = (review ? 14 : 12) * Math.ceil(agents / capacity);
        const since = old?.since ?? g.clock;
        const progress = Math.max(
          0,
          Math.min(1, (g.clock - since - 6) / duration),
        );
        return { pad, target, source, since, progress, review };
      })
    : [];
  return agents;
}

/** @param {Game} g @param {Tile} t @param {number} i @param {number} agents @returns {boolean} */
export function stepStationTile(g, t, i, agents) {
  const T = g.tiles;
  let b = t.b;
  if (
    t.k === "Inbox" &&
    !b &&
    g.projections.length &&
    !t.fire &&
    !T.some((u, j) => j !== i && standardRoute.has(j) && (u.b || u.upper)) &&
    g.clock % 40 === 0
  )
    t.b = ticket(g);
  if (b && !t.fire) {
    const worker = g.projections.find((a) => a.target === i && a.pad !== i);
    if (worker?.progress === 1) {
      worker.since = g.clock - 6;
      if (worker.review) {
        // Each detectable defect needs another pass. Higher ranks still need specialist tests.
        if (b.bugs.length && g.cpu[1] >= (b.rank ?? 1)) {
          rejectTicket(b, [...b.bugs]);
          g.log = "QA rejected " + b.name + " • Return to Dev";
        } else {
          approveTicket(b);
          g.log = "Reviewed • " + b.name;
        }
      } else {
        let s = b.parts[0];
        completeDevelopment(b, s);
        b.rank = 1 + ((agents - 1) % 3);
      }
    }
    let s = skills.indexOf(t.k ?? "");
    if (s >= 0 && g.cpu[1] && b.bugs.includes(s)) {
      rejectTicket(b, [s]);
      g.log = skills[s] + " test rejected " + b.name + " • Return to Dev";
    }

    if (t.k === "Repo" && isReviewed(b) && !T[stationIds.DB].fire) {
      release(g, b);
      delete t.b;
      return true;
    }
  }
  return false;
}
