import { fresh, input, tick } from "./simulation.mjs";
import { plan, walkTo } from "./demo-navigation.mjs";
import { crewGoal, captions } from "./demo-planning.mjs";
import { stationIds } from "./world.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */

/** @param {boolean} [automated] @param {() => number} [random] @returns {Game} */
export function demo(automated = true, random) {
  const g = fresh();
  if (random) g.random = random;
  g.p.push(
    { id: 0, i: 40, dir: 0, xp: [0, 0, 0], timer: 0 },
    { id: 1, i: 41, dir: 0, xp: [0, 0, 0], timer: 0 },
  );
  if (automated) {
    Object.assign(g, { automated: true, auto: true, app: "Loop", clock: 35 });
    g.tiles[43].k = "Agent";
    g.tiles[46].k = "Agent";
    for (const i of [15, 16, 18, 19, 20, 22, 23]) g.tiles[i].belt = 0;
  }
  return g;
}

/** @param {Game} g */
function driveCrew(g) {
  for (const p of g.p) {
    if (p.hold || (g.elapsed ?? 0) % 3 !== p.id) continue;
    const [goal, target] = crewGoal(g, p);
    const move =
      goal === "walk" && target != null
        ? walkTo(g, p, target)
        : plan(g, p, goal, target);
    if (move) input(g, p, move);
  }
  g.elapsed = (g.elapsed ?? 0) + 1;
}
/** @param {Game} g */
export function play(g) {
  if (g.version >= 7 && g.restartAt != null && g.clock >= g.restartAt) {
    const random = g.random;
    for (const key of Object.keys(g)) Reflect.deleteProperty(g, key);
    Object.assign(g, demo(true, random));
    return;
  }
  if (g.version >= 7) {
    g.restartAt ??= g.clock + 45;
    g.caption = "Seven releases shipped · restarting soon";
    g.clock++;
    return;
  }
  if (g.automated) {
    if (g.lossPause) {
      if (--g.lossPause === 0) {
        const random = g.random;
        for (const key of Object.keys(g)) Reflect.deleteProperty(g, key);
        Object.assign(g, demo(false, random), {
          caption: "Starting over with a new product",
        });
      }
      return;
    }
    driveCrew(g);
    tick(g);
    if (!g.app) {
      g.p[1].i = 41;
      g.users = 0;
      g.lossPause = 30;
      g.caption = "Zero users · Round lost · Starting over";
    } else if (g.version) {
      // Stage a repository outage. The normal simulation handles churn and the pivot.
      g.tiles[stationIds.Repo].fire ||= 60;
      g.caption =
        "Repo breached · Losing users · Hold Space beside Repo to repair";
    } else {
      g.caption = g.tiles[stationIds.QA].b
        ? "Hologram reviewing at QA"
        : g.tiles[stationIds.Dev].b
          ? "Hologram coding at Dev"
          : g.tiles[22].b || g.tiles[23].b
            ? "QA passed · Conveyor delivering to Repo"
            : "Cloud agents online · Conveyors moving tickets";
    }
    return;
  }
  if (g.credits) {
    input(g, g.p[0], "upgrade2");
    g.caption = "Upgrading server capacity";
  } else {
    const [a] = crewGoal(g, g.p[0]);
    const [b] = crewGoal(g, g.p[1]);
    g.caption = `P1 ${captions[a] || "handing off code"} · P2 ${captions[b] || "receiving code"}`;
  }
  driveCrew(g);
  tick(g);
}
