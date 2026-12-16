// @ts-check
import { stationIds } from "./world.mjs";
import { needsDevelopment, isReviewed } from "./ticket-lifecycle.mjs";

/** @typedef {{ id: number, b?: import("./ticket-lifecycle.mjs").Ticket & { dirty?: boolean } }} CrewPlayer */
/** @typedef {{ app?: string | null, cooldown?: number, version: number, automated?: boolean, bonus?: number, tiles: { b?: unknown, fire?: number }[] }} PlanGame */

const handoff = 32;
const receiver = 33;
/** @param {PlanGame} g @param {CrewPlayer} p @returns {[string, number?]} */
export function crewGoal(g, p) {
  if (!g.app) return p.id === 0 ? ["launch"] : ["walk", receiver];
  if (p.id === 0) {
    if (p.b?.dirty) return ["discard", stationIds.DB];
    if (p.b && needsDevelopment(p.b)) return ["code", stationIds.Dev];
    if (p.b) return ["drop", handoff];
    return g.tiles[handoff].b ? ["walk", 27] : ["take", stationIds.Inbox];
  }
  if (!g.cooldown && !p.b && (g.version === 2 || (g.automated && !g.bonus)))
    return ["stream", 116];
  if (!g.automated && g.tiles[stationIds.Repo].fire)
    return ["repair", stationIds.Repo];
  if (p.b?.dirty) return ["discard", stationIds.DB];
  if (p.b && isReviewed(p.b)) return ["merge", stationIds.Repo];
  if (p.b && needsDevelopment(p.b)) return ["code", stationIds.Dev];
  if (p.b) return ["review", stationIds.QA];
  return g.tiles[handoff].b ? ["take", handoff] : ["walk", receiver];
}
/** @type {Record<string, string>} */
export const captions = {
  launch: "Choosing an app",
  take: "Picking up a ticket",
  code: "Coding at Dev",
  review: "Reviewing at QA",
  merge: "Merging at Repo to go live",
  repair: "Restoring the repository",
  stream: "Livestreaming to attract users",
};
