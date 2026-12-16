import { fresh, walkNext, context, input, tick, kiosks } from "./simulation.mjs";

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

// Search for a tile where the ordinary interaction button performs our goal.
function plan(g, p, goal, target) {
  const seen = new Set([p.i]),
    queue = [[p.i, null]];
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
function walkTo(g, p, target) {
  if (p.i === target) return;
  const seen = new Set([p.i]), queue = [[p.i, null]];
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
const handoff = 32;
const receiver = 33;
function crewGoal(g, p) {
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
function driveCrew(g) {
  for (const p of g.p) {
    if (p.hold || (g.elapsed ?? 0) % 3 !== p.id) continue;
    const [goal, target] = crewGoal(g, p);
    const move = goal === "walk" ? walkTo(g, p, target) : plan(g, p, goal, target);
    if (move) input(g, p, move);
  }
  g.elapsed = (g.elapsed ?? 0) + 1;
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
    const random = g.random;
    for (const key of Object.keys(g)) delete g[key];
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
        for (const key of Object.keys(g)) delete g[key];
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
