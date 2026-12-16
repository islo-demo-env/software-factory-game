import { fresh, walkNext, context, input, tick, kiosks } from "./server.mjs";

export function demo(automated = true) {
  const g = fresh();
  g.p.push({ id: 0, i: 40, dir: 0, xp: [0, 0, 0], timer: 0 });
  if (automated) {
    Object.assign(g, { automated: true, auto: true, app: "Loop", clock: 35 });
    g.tiles[43].k = "Agent";
    g.tiles[46].k = "Agent";
    for (const i of [15, 16, 18, 19, 20, 22, 23]) g.tiles[i].belt = 0;
  }
  return g;
}

// Search for a tile where the ordinary interaction button performs our goal.
function plan(g, p, goal) {
  const seen = new Set([p.i]),
    queue = [[p.i, null]];
  for (const [i, first] of queue) {
    if (context(g, { ...p, i })[0] === goal) return first ?? "use";
    for (let d = 0; d < 4; d++) {
      const n = walkNext(i, d);
      if (n < 0 || seen.has(n) || g.tiles[n].k || (!g.app && kiosks[n]))
        continue;
      seen.add(n);
      queue.push([n, first ?? String(d)]);
    }
  }
}
const captions = {
  launch: "Choosing an app",
  take: "Picking up a ticket",
  code: "Coding at Dev",
  review: "Reviewing at QA",
  merge: "Merging at Repo to go live",
  repair: "Restoring the repository",
  stream: "Livestreaming to attract users",
};
export function play(g) {
  if (g.version >= 7 && g.clock >= g.restartAt) {
    for (const key of Object.keys(g)) delete g[key];
    Object.assign(g, demo());
  }
  if (g.automated) {
    if (g.lossPause) {
      if (--g.lossPause === 0) {
        for (const key of Object.keys(g)) delete g[key];
        Object.assign(g, demo(false), {
          caption: "Starting over with a new product",
        });
      }
      return;
    }
    tick(g);
    if (!g.app) {
      g.users = 0;
      g.lossPause = 30;
      g.caption = "Zero users · Round lost · Starting over";
    } else if (g.version) {
      // Stage a repository outage. The normal simulation handles churn and the pivot.
      g.tiles[24].fire ||= 60;
      g.caption =
        "Repo breached · Losing users · Hold Space beside Repo to repair";
    } else {
      g.caption = g.tiles[21].b
        ? "Hologram reviewing at QA"
        : g.tiles[17].b
          ? "Hologram coding at Dev"
          : g.tiles[22].b || g.tiles[23].b
            ? "QA passed · Conveyor delivering to Repo"
            : "Cloud agents online · Conveyors moving tickets";
    }
    return;
  }
  const p = g.p[0];
  if (g.version >= 7) {
    g.restartAt ??= g.clock + 45;
    g.caption = "Seven releases shipped · restarting soon";
  } else if (g.credits) {
    input(g, p, "upgrade2");
    g.caption = "Upgrading server capacity";
  } else if (!p.hold && !((g.elapsed ?? 0) % 3)) {
    const goal = !g.app
      ? "launch"
      : g.tiles[24].fire
        ? "repair"
        : g.version === 2 && !g.cooldown && !p.b
          ? "stream"
          : !p.b
            ? "take"
            : p.b.parts.length
              ? "code"
              : p.b.ready
                ? "merge"
                : "review";
    g.caption = captions[goal];
    const move = plan(g, p, goal);
    if (move) input(g, p, move);
  }
  g.elapsed = (g.elapsed ?? 0) + 1;
  tick(g);
}
