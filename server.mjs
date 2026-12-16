import http from "node:http";
import fs from "node:fs";

export const server = http.createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (
    ![
      "index.html",
      "three.module.js",
      "three.core.js",
      "client.js",
      "hats.mjs",
      "player-labels.mjs",
      "world-layout.mjs",
    ].includes(name)
  )
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    /\.(m?js)$/.test(name) ? "text/javascript" : "text/html",
  );
  res.end(
    fs.readFileSync(
      name.startsWith("three.") ? "node_modules/three/build/" + name : name,
    ),
  );
});
const dirs = [1, 13, -1, -13],
  skills = ["UI", "Logic", "Auth"],
  standardRoute = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
function next(i, d) {
  let n = i + dirs[d];
  return n >= 0 && n < 91 && Math.abs((n % 13) - (i % 13)) <= 1 ? n : -1;
}
// Keep original tile IDs so existing factories retain their layout.
export function walkNext(i, d) {
  if (i === 39 && d === 2) return 99;
  if (i === 51 && d === 0) return 112;
  if (i < 91) return next(i, d);
  if (i === 99 && d === 0) return 39;
  if (i === 112 && d === 2) return 51;
  const local = (i - 91) % 15,
    n = local + [1, 3, -1, -3][d];
  const dest = i - local + n;
  return n >= 0 &&
    n < 15 &&
    Math.abs((n % 3) - (local % 3)) <= 1 &&
    ![106, 107, 108, 109, 111, 118, 119, 120].includes(dest)
    ? dest
    : -1;
}
function fresh() {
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
  for (let [i, k] of [
    [14, "Inbox"],
    [17, "Dev"],
    [21, "QA"],
    [24, "Repo"],
    [69, "Cloud"],
    [74, "DB"],
  ])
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
function makeTicket(g, name, parts, extra = {}) {
  const chance = defectChance(parts.length),
    roll = g.random?.() ?? Math.random();
  return {
    name,
    parts: [...parts],
    complexity: parts.length,
    bugs:
      roll < chance ? [parts[Math.floor((roll / chance) * parts.length)]] : [],
    done: [],
    ...extra,
  };
}
function ticket(g) {
  const m = g.app === "Loop",
    n = g.serial++ % 3;
  return makeTicket(
    g,
    (m ? ["Profile", "Photos", "Chat"] : ["Cart", "Checkout", "Refund"])[n],
    (m ? [[0], [0, 1], [2, 0]] : [[1], [2, 1], [1, 2]])[n],
  );
}
function reject(b, found) {
  if (!found.length) return false;
  b.parts.push(...new Set(found));
  b.bugs = b.bugs.filter((x) => !found.includes(x));
  b.ready = false;
  b.failed = true;
  b.returning = true;
  return true;
}
function infect(g, t) {
  if (!t.fire) {
    t.fire = 60;
    g.log =
      "BREACH • Cut cables and remove tainted cargo. Hold action to restore.";
  }
}
function deliver(g, t, b) {
  if (t.b || t.fire) return false;
  if (b.dirty) infect(g, t);
  t.b = b;
  return true;
}
function release(g, b) {
  g.version++;
  g.feature = b.name;
  g.users += Math.max(9, Math.ceil(g.users * 0.65));
  if (b.bugs.length) {
    g.faults = (g.faults || 0) + 1;
    if (b.bugs.includes(2)) infect(g, g.tiles[24]);
  }
  if (b.fix) g.faults = Math.max(0, g.faults - 1);
  g.log = "Merged and live • " + b.name;
  if (g.version === 4) infect(g, g.tiles[24]);
  if (g.users >= 10 * 2 ** g.level) {
    g.level++;
    g.credits++;
    g.log = "Milestone! Pick a free upgrade";
  }
}
function work(g, p, t) {
  if (t.fire) {
    if (++p.timer >= 25) {
      t.fire = 0;
      delete t.b;
      p.timer = 0;
      g.log = t.k === "Repo" ? "Passwords rotated" : "Server restarted";
    }
    return;
  }
  let b = p.b;
  if (!b || b.dirty) return;
  let s = b.parts[0] ?? b.bugs.find((x) => p.xp[x] >= b.rank);
  if (t.k === "Dev" && s != null) {
    if (++p.timer >= Math.ceil(15 / (1 + p.xp[s] * 0.25))) {
      p.timer = 0;
      if (b.parts.length) b.parts.shift();
      else b.bugs.splice(b.bugs.indexOf(s), 1);
      if (!b.parts.length) b.returning = false;
      p.xp[s]++;
      b.done.push(s);
      g.log = skills[s] + " complete • " + b.name;
    }
  } else if (t.k === "QA" && !b.parts.length) {
    if (++p.timer >= 10) {
      p.timer = 0;
      let found = b.bugs.filter((x) => p.xp[x] >= (b.rank ?? 1));
      const failed = reject(b, found);
      if (!failed) {
        b.ready = true;
        b.failed = false;
        b.returning = false;
      }
      g.log = failed
        ? "Review failed • return to Dev"
        : b.rank > 0 && b.done.some((x) => p.xp[x] < b.rank)
          ? "Low expertise • test before shipping"
          : "Reviewed • Merge at Repo";
    }
  } else if (t.k === "Repo" && b.ready && !g.tiles[74].fire) {
    release(g, b);
    delete p.b;
  }
}

const tools = [
  "Cable",
  "Belt",
  "Dev",
  "Agent",
  "UI",
  "Logic",
  "Auth",
  "Server",
  "Bridge",
  "Reject",
  "Switch",
];
function dock(g, i) {
  let k = tools[i - 91];
  if (
    (k === "Agent" && !g.auto) ||
    (skills.includes(k) && !g.tests) ||
    (k === "Server" && !g.racks)
  )
    return;
  return k;
}
function free(g, i) {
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
const kiosks = { 44: "Loop", 47: "Till" };
function context(g, p) {
  let i = p.i,
    t = g.tiles[i],
    k = dock(g, i),
    b = p.b;
  let near =
    i >= 91
      ? []
      : [p.dir, 0, 1, 2, 3].map((d) => next(i, d)).filter((n) => n >= 0);
  if (!g.app) {
    const n = near.find((j) => kiosks[j] && kiosks[j] !== g.last);
    return n == null
      ? ["wait", i, "Walk beside an app kiosk"]
      : ["launch", n, "Launch " + kiosks[n]];
  }
  let target = near.find((n) => g.tiles[n].fire && g.tiles[n].k);
  if (p.load) {
    if (i >= 106) return ["wait", i, "Return to factory"];
    if (i >= 91) return ["return", i, "Return " + p.load];
    if (["Cable", "Belt", "Bridge"].includes(p.load))
      return ["route", i, (p.routing ? "Finish " : "Start ") + p.load];
    if (["Reject", "Switch"].includes(p.load))
      return ["rule", i, "Set " + p.load];
    let n = next(i, p.dir);
    return free(g, n)
      ? ["place", n, "Place " + p.load]
      : ["wait", i, "Need clear space ahead"];
  }
  if (i >= 106) {
    if (b) return ["wait", i, "Finish ticket first"];
    if (g.cooldown)
      return ["wait", i, "Available in " + Math.ceil(g.cooldown / 10) + "s"];
    if (i === 110) return ["meet", i, "Hold to meet", 20];
    if (i === 116) return ["stream", i, "Hold to stream", 35];
    return ["wait", i, "Stand on Meet or Stream"];
  }
  if (!b && t.wire) return ["cut", i, "Unplug"];
  if (target != null) return ["repair", target, "Hold to repair", 25];
  if (b) {
    let goal = b.dirty
      ? "DB"
      : b.parts.length
        ? "Dev"
        : !b.ready
          ? "QA"
          : g.tiles[74].fire
            ? "DB"
            : "Repo";
    let n = near.find((j) => g.tiles[j].k === goal);
    if (n != null) {
      if (b.dirty) return ["discard", n, "Discard"];
      if (goal === "Repo") return ["merge", n, "Merge"];
      return goal === "Dev"
        ? [
            "code",
            n,
            "Hold to code",
            Math.ceil(15 / (1 + p.xp[b.parts[0]] * 0.25)),
          ]
        : ["review", n, "Hold to review", 10];
    }
    return [t.b ? "wait" : "drop", i, "Drop · Next " + goal];
  }
  if (t.b) return ["take", i, "Pick up"];
  if (k) return ["load", i, "Take " + k];
  if (i >= 91) return ["wait", i, "Choose supplies"];
  if (t.high != null || t.belt != null) return ["remove", i, "Lift belt"];
  for (let n of near) {
    let u = g.tiles[n];
    if (u.b || u.k === "Inbox") return ["take", n, "Get ticket"];
    if (u.k === "Cloud") return ["cloud", n, "Shift compute"];
    if (u.k && ![17, 21, 24, 74].includes(n)) return ["move", n, "Move " + u.k];
  }
  return ["wait", i, "Inbox · Storage left · Meetings right"];
}
function lay(t, k, d) {
  if (k === "Cable") t.wire = true;
  else if (k === "Bridge") t.high = d;
  else t.belt = d;
}
function interact(g, p) {
  let [op, n] = context(g, p),
    t = g.tiles[n];
  if (n !== p.i) p.dir = dirs.indexOf(n - p.i);
  switch (op) {
    case "meet":
    case "stream":
      p.hold = true;
      p.timer = 0;
      break;
    case "load":
      p.load = dock(g, n);
      break;
    case "move":
      p.load = t.k;
      delete t.k;
      break;
    case "return":
      delete p.load;
      p.routing = false;
      break;
    case "place":
      t.k = p.load;
      delete p.load;
      break;
    case "route":
      lay(t, p.load, p.dir);
      if (p.routing) delete p.load;
      p.routing = !!p.load;
      break;
    case "rule":
      if (p.load === "Switch") t.lift = !t.lift;
      else t.reject = p.dir;
      delete p.load;
      break;
    case "remove":
      if (t.high != null) {
        if (t.upper) return;
        delete t.high;
        delete t.lift;
      } else {
        delete t.belt;
        delete t.reject;
      }
      break;
    case "cut":
      delete t.wire;
      t.fire = 0;
      break;
    case "merge":
      work(g, p, t);
      break;
    case "repair":
    case "code":
    case "review":
    case "cloud":
      input(g, p, "act");
      break;
    case "discard":
    case "drop":
    case "take":
      input(g, p, "take");
      break;
  }
}
function input(g, p, a) {
  if (!p) return;
  if (!g.app && !/^[0-3]$/.test(a)) {
    const [op, n] = context(g, p);
    if (a === "use" && op === "launch") {
      g.app = kiosks[n];
      g.users = 1;
      g.log = "Collect a ticket at Inbox";
    }
    return;
  }
  if (a.startsWith("upgrade") && g.credits) {
    let x = Number(a.slice(7));
    if ([0, 1, 2].includes(x)) {
      if ([g.auto, g.tests, g.racks][x]) {
        g.cpu[x]++;
        g.credits--;
        return;
      }
      g.credits--;
      if (x === 0) g.auto = true;
      if (x === 1) g.tests = true;
      if (x === 2) g.racks = true;
    }
    return;
  }
  if (a === "stop") {
    p.hold = false;
    p.timer = 0;
    return;
  }
  if (a === "use") return interact(g, p);
  let d = dirs[p.dir],
    i = next(p.i, p.dir),
    t = g.tiles[i],
    here = g.tiles[p.i];
  if (/^[0-3]$/.test(a)) {
    p.hold = false;
    p.timer = 0;
    p.dir = +a;
    let n = walkNext(p.i, p.dir),
      u = g.tiles[n];
    if (!u || u.k || (!g.app && kiosks[n] && kiosks[n] !== g.last)) return;
    if (u.b && u.belt != null) {
      let v = dirs
        .map((_, j) => g.tiles[next(n, j)])
        .find((v) => v && !v.k && !v.b && v.belt == null);
      if (!v) return;
      v.b = u.b;
      delete u.b;
    }
    if (p.routing) {
      if (n >= 91) return;
      lay(here, p.load, p.dir);
      lay(u, p.load, p.dir);
    }
    p.i = n;
    return;
  }
  if (a === "take") {
    let u = here.b ? here : t;
    if (p.b?.dirty && t?.k === "DB") {
      delete p.b;
      g.log = "Discarded contaminated cargo";
      return;
    }
    if (!p.b && u?.b) {
      p.b = u.b;
      delete u.b;
    } else if (!p.b && t?.k === "Inbox")
      p.b = g.faults
        ? makeTicket(g, "Patch", [g.app === "Loop" ? 0 : 1], { fix: true })
        : ticket(g);
    else if (p.b && !here.b) {
      here.b = p.b;
      delete p.b;
    }
    return;
  }
  if (a === "act" && t) {
    if (t.k === "Cloud" && !t.fire) {
      let j = p.pool ?? 0;
      g.cpu[j] += 1;
      g.cpu[(j + 2) % 3]--;
      p.pool = (j + 1) % 3;
      if (g.cpu.some((x) => x < 0)) {
        g.cpu[j]--;
        g.cpu[(j + 2) % 3]++;
      }
      return;
    }
    p.hold = true;
    p.timer = 0;
  }
}
function tick(g) {
  if (!g.app) return;
  g.clock++;
  if (g.cooldown) g.cooldown--;
  if (g.remaining && !--g.remaining) {
    g.bonus = 0;
    g.log = "Guest session ended";
  }

  let T = g.tiles;
  for (let p of g.p)
    if (p.hold) {
      let action = context(g, p);
      if (action[0] === "meet" || action[0] === "stream") {
        if (++p.timer >= action[3]) {
          const stream = action[0] === "stream";
          g.bonus = stream
            ? Math.max(10, g.users)
            : Math.max(5, Math.ceil(g.users / 2));
          g.remaining = stream ? 300 : 600;
          g.cooldown = g.remaining + 150;
          g.log = stream ? "Stream live" : "Client meeting";
          p.hold = false;
          p.timer = 0;
        }
        continue;
      }
      if (!action[3] || action[1] !== next(p.i, p.dir)) {
        p.hold = false;
        p.timer = 0;
      } else work(g, p, T[action[1]]);
    }
  // Projectors dispatch workers to stationary tickets. Only belts move cargo.
  const stations = (k) =>
    T.flatMap((t, i) => (t.k === k && !t.fire ? [i] : []));
  const pads = stations("Agent"),
    racks = stations("Server"),
    cloud = stations("Cloud")[0];
  const capacity = racks.length + (cloud == null ? 0 : g.cpu[0]);
  const jobs = [
    ...stations("QA").filter((i) => {
      const b = T[i].b;
      return b && !b.ready && !b.dirty && !b.parts.length;
    }),
    ...stations("Dev").filter((i) => T[i].b?.parts.length && !T[i].b.dirty),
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
  if (g.clock % 5 === 0)
    T.forEach((t, i) => {
      if (t.fire) {
        if (--t.fire <= 0) {
          t.fire = 60;
          for (let j = 0; j < 4; j++) {
            let n = T[next(i, j)];
            if (n && (t.wire || t.k) && (n.wire || n.k) && (n.wire || t.wire))
              infect(g, n);
          }
        }
        if (t.b) t.b.dirty = true;
      }
      let b = t.b;
      if (
        t.k === "Inbox" &&
        !b &&
        g.projections.length &&
        !t.fire &&
        !T.some(
          (u, j) => j !== i && standardRoute.has(j) && (u.b || u.upper),
        ) &&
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
              reject(b, [...b.bugs]);
              g.log = "QA rejected " + b.name + " • Return to Dev";
            } else {
              b.ready = true;
              b.failed = false;
              b.returning = false;
              g.log = "Reviewed • " + b.name;
            }
          } else {
            let s = b.parts.shift();
            b.done.push(s);
            b.rank = 1 + ((agents - 1) % 3);
            if (!b.parts.length) b.returning = false;
          }
        }
        let s = skills.indexOf(t.k);
        if (s >= 0 && g.cpu[1] && b.bugs.includes(s)) {
          reject(b, [s]);
          g.log = skills[s] + " test rejected " + b.name + " • Return to Dev";
        }

        if (t.k === "Repo" && b.ready && !T[74].fire) {
          release(g, b);
          delete t.b;
          return;
        }
      }
      for (let slot of ["b", "upper"]) {
        let item = t[slot];
        if (!item || item.moved === g.clock) continue;
        let high = slot === "upper" || t.lift;
        let dir = high
          ? t.high
          : item.returning && t.reject != null
            ? t.reject
            : item.returning && t.belt != null
              ? (t.belt + 2) % 4
              : t.belt;
        if (t.k) {
          if (
            t.fire ||
            t.k === "Repo" ||
            (t.k === "Dev" && item.parts.length) ||
            (t.k === "QA" && !item.ready && !item.returning) ||
            (skills.includes(t.k) && !g.cpu[1])
          )
            continue;
          dir =
            item.returning && t.k !== "Dev"
              ? (t.reject ??
                dirs.findIndex(
                  (_, j) => T[next(i, j)]?.belt === (j + 2) % 4,
                ))
              : dirs.findIndex((_, j) => T[next(i, j)]?.belt === j);
        }
        let n = T[next(i, dir)];
        if (!n || n.fire) continue;
        if (high && n.high != null) {
          if (n.upper) continue;
          n.upper = item;
        } else if (
          n.k === "Agent" ||
          (n.k === "QA" && item.parts.length) ||
          (n.k === "Repo" && !item.ready) ||
          !deliver(g, n, item)
        )
          continue;
        item.moved = g.clock;
        delete t[slot];
      }
    });
  if (g.clock % 10 === 0) {
    let load =
      1 +
      Math.floor(
        Math.log10(g.users + (g.bonus || 0)) * (g.app === "Loop" ? 1.3 : 1),
      );
    let power = g.cpu[2] + T.filter((t) => t.k === "Server" && !t.fire).length;
    g.power = power;
    g.load = load;
    if (g.faults || power < load || T[24].fire || T[74].fire)
      g.users -= Math.ceil(g.users * 0.025);
    if (g.users <= 0) {
      let old = g.app,
        players = g.p;
      Object.assign(g, fresh(), {
        last: old,
        app: null,
        faults: 0,
        feature: null,
        p: players,
        auto: false,
        tests: false,
        racks: false,
      });
      players.forEach((p) => {
        delete p.b;
        delete p.load;
        p.routing = false;
        p.i = 40;
        p.hold = false;
      });
    }
  }
}

export { kiosks, fresh, tick, input, tools, context, dock };
