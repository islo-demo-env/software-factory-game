// @ts-check
/** @typedef {{ id: number, b?: { dirty?: boolean, parts: number[], ready?: boolean } }} CrewPlayer */
/** @typedef {{ app?: string | null, cooldown?: number, version: number, automated?: boolean, bonus?: number, tiles: { b?: unknown, fire?: number }[] }} PlanGame */

const handoff = 32;
const receiver = 33;
/** @param {PlanGame} g @param {CrewPlayer} p @returns {[string, number?]} */
export function crewGoal(g, p) {
  if (!g.app) return p.id === 0 ? ["launch"] : ["walk", receiver];
  if (p.id === 0) {
    if (p.b?.dirty) return ["discard", 74];
    if (p.b?.parts.length) return ["code", 17];
    if (p.b) return ["drop", handoff];
    return g.tiles[handoff].b ? ["walk", 27] : ["take", 14];
  }
  if (!g.cooldown && !p.b && (g.version === 2 || (g.automated && !g.bonus)))
    return ["stream", 116];
  if (!g.automated && g.tiles[24].fire) return ["repair", 24];
  if (p.b?.dirty) return ["discard", 74];
  if (p.b?.ready) return ["merge", 24];
  if (p.b?.parts.length) return ["code", 17];
  if (p.b) return ["review", 21];
  return g.tiles[handoff].b ? ["take", handoff] : ["walk", receiver];
}
export const captions = {
  launch: "Choosing an app",
  take: "Picking up a ticket",
  code: "Coding at Dev",
  review: "Reviewing at QA",
  merge: "Merging at Repo to go live",
  repair: "Restoring the repository",
  stream: "Livestreaming to attract users",
};
