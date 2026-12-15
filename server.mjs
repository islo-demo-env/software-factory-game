import http from "node:http";
import fs from "node:fs";

export const server = http.createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (
    !["index.html", "three.module.js", "three.core.js", "client.js"].includes(
      name,
    )
  )
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    name.endsWith("js") ? "text/javascript" : "text/html",
  );
  res.end(
    fs.readFileSync(
      name.startsWith("three.") ? "node_modules/three/build/" + name : name,
    ),
  );
});
const dirs = [1, 13, -1, -13],
  skills = ["UI", "Logic", "Auth"];
function next(i, d) {
  let n = i + dirs[d];
  return n >= 0 && n < 91 && Math.abs((n % 13) - (i % 13)) <= 1 ? n : -1;
}
function fresh() {
  let g = {
    tiles: Array.from({ length: 91 }, () => ({})),
    p: [],
    users: 1,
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
    [21, "Repo"],
    [24, "Live"],
    [69, "Cloud"],
    [74, "DB"],
  ])
    g.tiles[i].k = k;
  return g;
}
function ticket(g) {
  let m = g.app === "Loop",
    n = g.serial++ % 3;
  return {
    name: (m ? ["Profile", "Photos", "Chat"] : ["Cart", "Checkout", "Refund"])[
      n
    ],
    parts: (m ? [[0], [0, 1], [2, 0]] : [[1], [2, 1], [1, 2]])[n],
    bugs: [],
    done: [],
  };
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
    if (b.bugs.includes(2)) infect(g, g.tiles[21]);
  }
  if (b.fix) g.faults = Math.max(0, g.faults - 1);
  g.log = "Shipped " + b.name;
  if (g.version === 4) infect(g, g.tiles[21]);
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
      p.xp[s]++;
      b.done.push(s);
      g.log = skills[s] + " complete • " + b.name;
    }
  } else if (t.k === "Repo" && !b.parts.length) {
    if (++p.timer >= 10) {
      p.timer = 0;
      let found = b.bugs.filter((x) => p.xp[x] >= b.rank);
      b.parts.push(...found);
      b.bugs = b.bugs.filter((x) => !found.includes(x));
      b.ready = !found.length;
      g.log = found.length
        ? "Review failed • return to Dev"
        : b.rank > 0 && b.done.some((x) => p.xp[x] < b.rank)
          ? "Low expertise • test before shipping"
          : "Ready to ship";
    }
  } else if (t.k === "Live" && b.ready && !g.tiles[74].fire) {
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
  let k = tools[i - 78];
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
    i < 78 &&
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
function context(g, p) {
  let i = p.i,
    t = g.tiles[i],
    k = dock(g, i),
    b = p.b;
  let near = [p.dir, 0, 1, 2, 3].map((d) => next(i, d)).filter((n) => n >= 0);
  let target = near.find((n) => g.tiles[n].fire && g.tiles[n].k);
  if (p.load) {
    if (i >= 78) return ["return", i, "Return " + p.load];
    if (["Cable", "Belt", "Bridge"].includes(p.load))
      return ["route", i, (p.routing ? "Finish " : "Start ") + p.load];
    if (["Reject", "Switch"].includes(p.load))
      return ["rule", i, "Set " + p.load];
    let n = next(i, p.dir);
    return free(g, n)
      ? ["place", n, "Place " + p.load]
      : ["wait", i, "Need clear space ahead"];
  }
  if (!b && t.wire) return ["cut", i, "Unplug"];
  if (target != null) return ["repair", target, "Hold to repair", 25];
  if (b) {
    let goal = b.dirty
      ? "DB"
      : b.parts.length
        ? "Dev"
        : !b.ready
          ? "Repo"
          : g.tiles[74].fire
            ? "DB"
            : "Live";
    let n = near.find((j) => g.tiles[j].k === goal);
    if (n != null) {
      if (b.dirty) return ["discard", n, "Discard"];
      if (goal === "Live") return ["ship", n, "Deploy"];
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
  if (t.high != null || t.belt != null) return ["remove", i, "Lift belt"];
  for (let n of near) {
    let u = g.tiles[n];
    if (u.b || u.k === "Inbox") return ["take", n, "Get ticket"];
    if (u.k === "Cloud") return ["cloud", n, "Shift compute"];
    if (u.k && ![17, 21, 24, 74].includes(n)) return ["move", n, "Move " + u.k];
  }
  return ["wait", i, "Go to Inbox or Dock"];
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
    case "ship":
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
  if (!g.app) {
    if (["Loop", "Till"].includes(a) && a !== g.last) {
      g.app = a;
      g.log = "Collect a ticket at Inbox";
      g.users = 1;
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
    let n = next(p.i, p.dir),
      u = g.tiles[n];
    if (!u || u.k) return;
    if (u.b && u.belt != null) {
      let v = dirs
        .map((_, j) => g.tiles[next(n, j)])
        .find((v) => v && !v.k && !v.b && v.belt == null);
      if (!v) return;
      v.b = u.b;
      delete u.b;
    }
    if (p.routing) {
      if (n >= 78) return;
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
        ? {
            name: "Patch",
            parts: [g.app === "Loop" ? 0 : 1],
            fix: true,
            bugs: [],
            done: [],
          }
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
  let T = g.tiles;
  for (let p of g.p)
    if (p.hold) {
      let action = context(g, p);
      if (!action[3] || action[1] !== next(p.i, p.dir)) {
        p.hold = false;
        p.timer = 0;
      } else work(g, p, T[action[1]]);
    }
  let agents = T.filter((t) => t.k === "Agent").length;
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
      if (t.k === "Inbox" && !b && agents && !t.fire && g.clock % 40 === 0)
        t.b = ticket(g);
      if (b && !t.fire) {
        if (
          t.k === "Agent" &&
          g.cpu[0] &&
          b.parts.length &&
          g.clock % (5 * Math.max(1, Math.ceil(agents / g.cpu[0]))) === 0
        ) {
          let s = b.parts.shift();
          b.done.push(s);
          b.rank = 1 + ((agents - 1) % 3);
          if (Math.random() < Math.min(0.85, 0.25 + agents * 0.1))
            b.bugs.push(s);
        }
        let s = skills.indexOf(t.k);
        if (s >= 0 && g.cpu[1] && b.bugs.includes(s)) {
          b.bugs = b.bugs.filter((x) => x !== s);
          b.parts.push(s);
          b.ready = false;
        }
        if (t.k === "Repo" && !b.parts.length) b.ready = true;
        if (t.k === "Live" && b.ready && !T[74].fire) {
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
          : item.parts.length && t.reject != null
            ? t.reject
            : t.belt;
        if (t.k) {
          if (
            (t.k === "Agent" && item.parts.length && !t.fire) ||
            (skills.includes(t.k) && !g.cpu[1])
          )
            continue;
          dir = dirs.findIndex((_, j) => T[next(i, j)]?.belt === j);
        }
        let n = T[next(i, dir)];
        if (!n || n.fire) continue;
        if (high && n.high != null) {
          if (n.upper) continue;
          n.upper = item;
        } else if (!deliver(g, n, item)) continue;
        item.moved = g.clock;
        delete t[slot];
      }
    });
  if (g.clock % 10 === 0) {
    let load =
      1 + Math.floor(Math.log10(g.users) * (g.app === "Loop" ? 1.3 : 1));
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

export { fresh, tick, input, tools, context, dock };
