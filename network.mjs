import {
  migrate,
  kiosks,
  fresh,
  tick,
  input,
  tools,
  context,
  dock,
} from "./simulation.mjs";
import { WebSocketServer } from "ws";
import fs from "node:fs";
import { server } from "./http-adapter.mjs";
import { demo, play } from "./demo.mjs";
import { hatForPlayer } from "./hats.mjs";
server.listen(8080);
let rooms = new Map();
new WebSocketServer({ server }).on("connection", (ws, req) => {
  if (req.url === "/?demo") {
    const g = demo();
    const timer = setInterval(() => {
      play(g);
      if (ws.readyState === 1 && ws.bufferedAmount < 64000)
        ws.send(
          JSON.stringify({
            ...g,
            kiosks: g.app ? {} : kiosks,
            dock: tools.map((_, i) => dock(g, 91 + i)),
            actions: g.p.map((p) => context(g, p)),
            local: g.p.map((p) => p.id),
            tools,
          }),
        );
    }, 100);
    ws.on("close", () => clearInterval(timer));
    return;
  }
  let id = req.url.slice(1);
  if (!/^[a-z0-9-]{1,32}$/i.test(id)) return ws.close();
  let file = "save-" + id + ".json";
  if (!rooms.has(id))
    rooms.set(id, {
      g: fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : fresh(),
      clients: new Set(),
      file,
    });
  let r = rooms.get(id),
    g = r.g,
    local = [];
  migrate(g);
  r.clients.add(ws);
  function join() {
    let n = [0, 1, 2, 3].find((x) => !g.p.some((p) => p.id === x));
    if (n == null) return;
    let p = {
      id: n,
      hat: hatForPlayer(id, n),
      i: 40 + n,
      dir: 3,
      tool: 0,
      xp: g.skills?.[n] || [0, 0, 0],
      timer: 0,
    };
    local.push(p);
    g.p.push(p);
    (g.skills ??= {})[n] = p.xp;
  }
  join();
  ws.on("message", (msg) => {
    let [i, a] = String(msg).split(":");
    if (!/^(join|use|stop|[0-3]|upgrade[012])$/.test(a)) return;
    if (a === "join") join();
    else if (/^[0-3]$/.test(i) && a) input(g, local[i], a);
  });
  ws.on("close", () => {
    r.clients.delete(ws);
    for (let p of local) {
      (g.skills ??= {})[p.id] = p.xp;
      if (p.b) {
        let t = g.tiles.find((t) => !t.b && !t.k && t.belt == null);
        if (t) t.b = p.b;
      }
      g.p.splice(g.p.indexOf(p), 1);
    }
    save(r);
    if (!r.clients.size) rooms.delete(id);
  });
  ws.frame = () =>
    ws.send(
      JSON.stringify({
        ...g,
        kiosks: g.app ? {} : kiosks,
        dock: tools.map((_, i) => dock(g, 91 + i)),
        actions: g.p.map((p) => context(g, p)),
        local: local.map((p) => p.id),
        tools,
      }),
    );
});
function save({ file, g }) {
  fs.writeFileSync(file, JSON.stringify({ ...g, p: [] }));
}
setInterval(() => {
  for (let r of rooms.values()) {
    tick(r.g);
    for (let ws of r.clients) ws.frame();
    if (r.g.clock % 50 === 0) save(r);
  }
}, 100);
