import * as T from "./three.module.js";
const $ = (id) => document.getElementById(id);
if (!location.hash) location.hash = Math.random().toString(36).slice(2, 12);
const ws = new WebSocket(
  (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/" +
    location.hash.slice(1),
);
const send = (a, i = 0) => ws.readyState === 1 && ws.send(i + ":" + a);
$("invite").onclick = () =>
  navigator.clipboard
    .writeText(location.href)
    .then(() => ($("invite").textContent = "Copied!"));
$("join").onclick = () => send("join");
let g, mode;
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 100),
  r = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.append(r.domElement);
cam.position.set(0, 15, 10);
cam.lookAt(0, 0, 0);
onresize = () => {
  let w = Math.max(15, (10 * innerWidth) / innerHeight),
    h = (w * innerHeight) / innerWidth;
  Object.assign(cam, {
    left: -w / 2,
    right: w / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  cam.updateProjectionMatrix();
  r.setSize(innerWidth, innerHeight);
};
onresize();
scene.add(new T.HemisphereLight(0xffffff, 0xbac9ff, 2));
let sun = new T.DirectionalLight(0xffedca, 2);
sun.position.set(-4, 8, 4);
scene.add(sun);
const geo = new T.BoxGeometry(),
  materials = {},
  labels = new Map(),
  group = new T.Group();
scene.add(group);
function box(x, y, z, w, h, d, c) {
  let m = new T.Mesh(
    geo,
    (materials[c] ??= new T.MeshStandardMaterial({ color: c })),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  group.add(m);
}
function label(x, y, z, text, color = "#fff", width = 1) {
  let key = text + color;
  if (labels.size > 350) {
    for (let m of labels.values()) {
      m.map.dispose();
      m.dispose();
    }
    labels.clear();
  }
  if (!labels.has(key)) {
    let c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    let ctx = c.getContext("2d");
    ctx.fillStyle = "#10192f";
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = color;
    ctx.font = "bold 64px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 70, 490);
    let map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    labels.set(key, new T.SpriteMaterial({ map, depthTest: false }));
  }
  let s = new T.Sprite(labels.get(key));
  s.scale.set(width, width * 0.22, 1);
  s.position.set(x, y, z);
  s.renderOrder = 10;
  group.add(s);
}
const colors = ["#59f2bf", "#ffac51", "#ca91ff", "#6fd3ff"],
  arrows = "→↓←↑";
function draw() {
  group.clear();
  box(0, -0.32, 0, 13.4, 0.45, 7.4, 0x283551);
  box(0, 0.4, -3.68, 13.4, 1, 0.24, 0x263650);
  label(
    -4,
    1,
    -3.65,
    (g.app || "NEW") + " / " + (g.feature || "MVP"),
    "#73ffd6",
    3.6,
  );
  label(0, 1, -3.65, g.users + " USERS", "#ffbf66", 3.4);
  label(
    4,
    1,
    -3.65,
    "LIVE " + (g.power ?? g.cpu[2]) + " / " + (g.load || 1),
    "#7ecfff",
    3.4,
  );
  g.tiles.forEach((t, i) => {
    let x = (i % 13) - 6,
      z = Math.floor(i / 13) - 3;
    box(
      x,
      -0.06,
      z,
      0.975,
      0.1,
      0.975,
      t.fire ? 0xef5162 : i % 2 ? 0x586c87 : 0x526781,
    );
    if (i >= 78) {
      let k = g.dock[i - 78];
      box(x, 0.02, z, 0.96, 0.09, 0.96, k ? 0xe69f41 : 0x344563);
      if (k) {
        box(x, 0.22, z, 0.55, 0.35, 0.5, 0xcb7943);
        box(x, 0.23, z, 0.12, 0.37, 0.52, 0xffcf81);
      }
      label(
        x,
        0.11,
        z + 0.32,
        k || (i === 89 ? "DOCK" : i === 90 ? "←" : "Locked"),
        k ? "#ffdc95" : "#a8b7cc",
        0.96,
      );
    }
    if (t.wire) box(x, 0.01, z, 0.96, 0.04, 0.96, 0xe89943);
    for (let [dir, y] of [
      [t.belt, 0.07],
      [t.high, 0.65],
    ])
      if (dir != null) {
        box(x, y, z, 0.94, 0.09, 0.94, 0x22334b);
        label(
          x,
          y + 0.1,
          z,
          arrows[dir] +
            (t.reject != null ? " !" + arrows[t.reject] : t.lift ? " ↑" : ""),
          "#81ede6",
          0.8,
        );
      }
    if (t.k) {
      let c = t.fire
        ? 0xff4058
        : t.k === "Dev"
          ? 0x26bda9
          : t.k === "Inbox"
            ? 0xf6aa35
            : 0x5878e7;
      box(x, 0.29, z, 0.88, 0.56, 0.8, c);
      box(x, 0.6, z, 0.78, 0.08, 0.74, 0xdfeeff);
      box(x, 0.8, z - 0.22, 0.62, 0.38, 0.12, 0x16253c);
      box(x, 0.81, z - 0.15, 0.49, 0.22, 0.02, c);
      label(x, 1.15, z, t.k, t.fire ? "#ff6969" : "#fff");
    }
    if (t.b || t.upper)
      box(
        x,
        t.upper ? 1 : t.k ? 1.04 : 0.26,
        z + 0.15,
        0.42,
        0.22,
        0.36,
        (t.b || t.upper).dirty ? 0xff3040 : 0xffd859,
      );
    if (t.fire)
      label(x, 0.6, z + 0.35, "! " + Math.ceil(t.fire / 10), "#ff7080", 0.7);
  });
  for (let p of g.p) {
    let x = (p.i % 13) - 6,
      z = Math.floor(p.i / 13) - 3,
      c = colors[p.id];
    let [op, n, hint, total] = g.actions[g.p.indexOf(p)],
      seat = g.local.indexOf(p.id);
    if (seat >= 0) {
      let tx = (n % 13) - 6,
        tz = Math.floor(n / 13) - 3;
      for (let d of [-0.47, 0.47]) {
        box(tx + d, 0.12, tz, 0.045, 0.055, 0.96, c);
        box(tx, 0.12, tz + d, 0.96, 0.055, 0.045, c);
      }
      if (p.load) {
        box(x, 0.17, z + 0.34, 0.82, 0.12, 0.44, 0xffbe4a);
        for (let a of [-0.3, 0.3])
          box(x + a, 0.09, z + 0.47, 0.15, 0.18, 0.15, 0x142033);
        box(x, 0.4, z + 0.4, 0.56, 0.41, 0.33, 0xc97c35);
      }
      if (p.hold && total) {
        for (let j = 0; j < 20; j++) {
          let angle = (j * Math.PI) / 10;
          box(
            x + 0.41 * Math.sin(angle),
            1,
            z - 0.41 * Math.cos(angle),
            0.1,
            0.08,
            0.1,
            j < (20 * p.timer) / total ? c : 0x253442,
          );
        }
      }
      if (op !== "wait")
        label(
          x,
          1.7,
          z,
          ["Space", "Enter", "U", "7"][seat] + " · " + hint,
          c,
          2.35,
        );
    }
    box(x, 0.32, z, 0.46, 0.55, 0.4, c);
    box(x, 0.75, z, 0.57, 0.42, 0.52, c);
    box(x, 0.77, z + 0.25, 0.46, 0.22, 0.06, 0x15253c);
    for (let a of [-1, 1]) {
      box(x + a * 0.11, 0.77, z + 0.29, 0.055, 0.09, 0.02, 0xffffff);
      box(x + a * 0.14, 0.09, z, 0.17, 0.15, 0.29, 0x15253c);
    }
    if (p.b) box(x, 0.45, z + 0.32, 0.34, 0.26, 0.18, 0xffd859);
    label(
      x,
      1.18,
      z,
      "P" + (p.id + 1) + arrows[p.dir] + (p.hold ? " " + p.timer : ""),
      c,
      0.86,
    );
  }
  r.render(scene, cam);
}
ws.onmessage = (e) => {
  g = JSON.parse(e.data);
  let m = !g.app ? "pick" : g.credits ? "upgrade" : "play";
  if (mode !== m) {
    mode = m;
    let menu = $("menu");
    menu.hidden = m === "play";
    menu.innerHTML =
      "<h1>" +
      (m === "pick"
        ? g.last
          ? "Time to pivot"
          : "Pick your first app"
        : "Choose a free upgrade") +
      "</h1>";
    for (let [a, title] of m === "pick"
      ? [
          ["Loop", "Loop • social feed / UI"],
          ["Till", "Till • payments / logic"],
        ]
      : [
          ["upgrade0", "Agent desks"],
          ["upgrade1", "Test stations"],
          ["upgrade2", "Server racks"],
        ]) {
      if (a === g.last) continue;
      let b = document.createElement("button");
      b.textContent =
        m === "upgrade" && [g.auto, g.tests, g.racks][+a.at(-1)]
          ? "+1 " + ["Agent", "Testing", "Live"][+a.at(-1)] + " compute"
          : title;
      b.onclick = () => send(a);
      b.style.margin = "5px";
      menu.append(b);
    }
  }
  if (m !== "play" && mode === m && !$("menu").contains(document.activeElement))
    $("menu").querySelector("button")?.focus();
  document.querySelector("small").textContent =
    ["WASD + Space", "Arrows + Enter", "IJKL + U", "8456 + 7"]
      .slice(0, g.local.length)
      .join("   /   ") + "   ·   Walk onto a gold dock bay for supplies";
  $("stats").textContent =
    "v" +
    g.version +
    "   •   Compute " +
    g.cpu.join(" / ") +
    "   Agents / Tests / Live   •   " +
    (g.faults || 0) +
    " bugs";
  $("msg").textContent = g.p.find((p) => p.load && g.local.includes(p.id))
    ?.routing
    ? "Walk your route • Space finishes the run"
    : g.version
      ? g.log + " · Supplies at the south dock"
      : "First release   /   Inbox → Dev → Repo → Live   ·   Walk beside a station";
  $("crew").innerHTML = g.p
    .map(
      (p) =>
        '<span style="color:' +
        colors[p.id] +
        '">P' +
        (p.id + 1) +
        " " +
        (p.load || g.actions[g.p.indexOf(p)][2]) +
        " • " +
        (p.b
          ? p.b.name +
            " " +
            (p.b.dirty ? "⚠ " : "") +
            (p.b.parts.map((x) => ["UI", "Logic", "Auth"][x]).join("+") ||
              (p.b.ready ? "Ship" : "Review"))
          : "Empty") +
        " [" +
        p.xp.join("/") +
        "]</span>",
    )
    .join("　");
  draw();
};
ws.onclose = () => ($("msg").textContent = "Disconnected • reload to resume");

const keys = [
  ["d", "s", "a", "w", " "],
  ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Enter"],
  [..."lkjiu"],
  [..."65487"],
];
let choice = 0;
function key(e) {
  let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.forEach((row, i) => {
    let j = row.indexOf(k);
    if (j < 0) return;
    e.preventDefault();
    if (e.type === "keyup") {
      if (j === 4) send("stop", i);
      return;
    }
    if (mode !== "play") {
      let buttons = [...$("menu").querySelectorAll("button")];
      if (!buttons.length || e.repeat) return;
      if (j === 4) {
        buttons[choice % buttons.length].click();
        choice = 0;
      } else {
        choice = (choice + (j < 2 ? 1 : -1) + buttons.length) % buttons.length;
        buttons[choice].focus();
      }
      return;
    }
    if (!e.repeat || j < 4) send(j === 4 ? "use" : String(j), i);
  });
}
onblur = () => keys.forEach((_, i) => send("stop", i));
onkeydown = onkeyup = key;
