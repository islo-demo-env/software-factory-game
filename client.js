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
  cam = new T.PerspectiveCamera(38, 1, 0.1, 100),
  r = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.append(r.domElement);
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap;
onresize = () => {
  cam.aspect = innerWidth / innerHeight;
  const distance = Math.max(13.8, 22 / cam.aspect + 2.8);
  cam.far = distance + 50;
  cam.position.set(0, distance * 0.72, distance * 0.694);
  cam.lookAt(0, 0, 0.15);
  cam.updateProjectionMatrix();
  r.setSize(innerWidth, innerHeight);
};
onresize();
scene.add(new T.HemisphereLight(0xffffff, 0xbac9ff, 2));
let sun = new T.DirectionalLight(0xffedca, 2);
sun.position.set(-4, 8, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 });
sun.shadow.normalBias = 0.025;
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
  m.castShadow = y > 0.08;
  m.receiveShadow = true;
  group.add(m);
  return m;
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
  s.scale.set(width, width * (width <= 1 ? 0.29 : 0.22), 1);
  s.position.set(x, y, z);
  s.renderOrder = 10;
  group.add(s);
}
const colors = ["#59f2bf", "#ffac51", "#ca91ff", "#6fd3ff"],
  arrows = "→↓←↑";
const ball = new T.SphereGeometry(0.5, 20, 14),
  drum = new T.CylinderGeometry(0.5, 0.5, 1, 24);
function oval(x, y, z, w, h, d, c, shape = ball) {
  const m = box(x, y, z, w, h, d, c);
  m.geometry = shape;
  return m;
}
const dark = 0x17293e,
  ivory = 0xfff3d5,
  mint = 0x4affd3;
function person(x, z, c, p) {
  const skin = [0xffb180, 0x995230, 0xe5a277, 0xc57a46][p.id],
    hair = [0x432332, 0x241622, 0x872f20, 0x322131][p.id];
  oval(x, 0.027, z, 0.86, 0.026, 0.66, 0x354860);
  oval(x, 0.55, z, 0.49, 0.57, 0.34, c);
  oval(x, 0.94, z, 0.6, 0.62, 0.55, skin);
  oval(x, 1.1, z - 0.06, 0.67, 0.43, 0.59, hair);
  for (let side of [-1, 1]) {
    const a = side;
    oval(x + a * 0.29, 0.94, z, 0.108, 0.16, 0.13, skin);
    oval(x + a * 0.256, 1.06, z + 0.09, 0.119, 0.22, 0.16, hair);
    oval(x + a * 0.108, 0.965, z + 0.252, 0.053, 0.088, 0.044, dark);
    oval(x + a * 0.108, 1.04, z + 0.241, 0.091, 0.027, 0.034, hair);
    oval(x + a * 0.25, 0.61, z, 0.166, 0.25, 0.21, c);
    oval(
      x + a * 0.26,
      0.45,
      z + (p.hold ? 0.21 : 0.075),
      0.147,
      0.19,
      0.165,
      skin,
    );
    oval(x + a * 0.115, 0.259, z, 0.19, 0.37, 0.22, dark);
    oval(x + a * 0.12, 0.113, z + 0.045, 0.206, 0.159, 0.319, ivory);
  }
  oval(x, 0.92, z + 0.277, 0.08, 0.071, 0.064, skin);
  oval(x, 0.857, z + 0.253, 0.091, 0.027, 0.024, hair);
  oval(x - 0.11, 1.188, z + 0.17, 0.42, 0.2, 0.24, hair).rotation.z = 0.32;
  oval(x, 1.306, z - 0.055, 0.34, 0.058, 0.28, c);
  box(x, 0.6, z + 0.17, 0.055, 0.22, 0.022, dark);
  box(x + 0.084, 0.587, z + 0.16, 0.093, 0.087, 0.03, ivory);
  if (p.b) box(x, 0.5, z + 0.28, 0.39, 0.26, 0.065, 0xffbd35);
}
function machine(x, z, k, c) {
  box(x, 0.05, z, 0.94, 0.1, 0.88, dark);
  if (k === "DB") {
    for (let j = 0; j < 3; j++) {
      oval(x, 0.21 + j * 0.27, z, 0.76, 0.235, 0.76, 0x7261bc, drum);
      oval(x, 0.32 + j * 0.27, z, 0.75, 0.04, 0.75, 0xbfa6ff, drum);
      box(x, 0.21 + j * 0.27, z + 0.38, 0.14, 0.05, 0.03, mint);
    }
  } else if (["Server", "Cloud", "Repo"].includes(k)) {
    box(x, 0.53, z, 0.73, 0.92, 0.61, k === "Repo" ? 0x406db9 : dark);
    for (let i = 0; i < 4; i++) {
      box(x, 0.23 + i * 0.2, z + 0.32, 0.63, 0.158, 0.05, 0x253750);
      box(
        x - 0.18,
        0.23 + i * 0.2,
        z + 0.351,
        0.18,
        0.044,
        0.01,
        i % 2 ? mint : 0xffac48,
      );
    }
    for (let j = -2; j <= 2; j++)
      box(x + j * 0.105, 1, z, 0.052, 0.02, 0.4, dark);
  } else if (k === "Inbox") {
    box(x, 0.32, z, 0.78, 0.48, 0.64, c);
    for (let j = 0; j < 3; j++) {
      box(x, 0.55 + j * 0.08, z, 0.6, 0.07, 0.42, ivory).rotation.y = j * 0.14;
    }
    box(x, 0.36, z + 0.33, 0.48, 0.094, 0.035, dark);
  } else if (k === "Live") {
    oval(x, 0.22, z, 0.85, 0.29, 0.85, dark, drum);
    oval(x, 0.38, z, 0.74, 0.07, 0.74, mint, drum);
    oval(x, 0.62, z, 0.19, 0.53, 0.19, ivory, drum);
    oval(x, 0.91, z, 0.41, 0.39, 0.41, 0xff6940);
  } else {
    box(x, 0.33, z, 0.78, 0.5, 0.62, c);
    box(x, 0.6, z, 0.92, 0.082, 0.76, ivory);
    box(x, 0.855, z - 0.185, 0.71, 0.42, 0.106, dark);
    for (let j = 0; j < 3; j++)
      box(
        x - 0.095 + j * 0.042,
        0.96 - j * 0.096,
        z - 0.122,
        0.34 - j * 0.055,
        0.045,
        0.015,
        j === 1 ? 0xffb548 : mint,
      );
    for (let j = 0; j < 3; j++)
      box(x, 0.65, z + 0.1 + j * 0.067, 0.47, 0.035, 0.05, dark);
    oval(x + 0.34, 0.675, z + 0.17, 0.095, 0.06, 0.15, dark);
  }
}

const displays = ["#62f5cd", "#ffc35c", "#72caff"].map((accent, i) => {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Group();
  panel.position.set((i - 1) * 4.35, 1.34, -3.31);
  panel.rotation.x = -0.29;
  scene.add(panel);
  function frame(w, h, d, y, z, color) {
    const part = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
    part.scale.set(w, h, d);
    part.position.set(0, y, z);
    panel.add(part);
  }
  frame(4.19, 1.85, 0.22, 0, 0, 0x111e30);
  frame(4.08, 1.73, 0.05, 0, 0.12, 0x435975);
  frame(0.7, 0.036, 0.03, -0.869, 0.15, accent);
  const face = new T.Mesh(
    new T.PlaneGeometry(3.99, 1.62),
    new T.MeshBasicMaterial({ map }),
  );
  face.position.z = 0.151;
  panel.add(face);
  let last;
  return (title, value, detail, ratio) => {
    const key = [title, value, detail, ratio].join("|");
    if (last === key) return;
    last = key;
    ctx.fillStyle = "#081829";
    ctx.fillRect(0, 0, 768, 300);
    ctx.fillStyle = accent;
    ctx.fillRect(28, 28, 17, 46);
    ctx.font = "bold 51px sans-serif";
    ctx.fillText(title, 65, 69);
    ctx.fillStyle = "#f3fcff";
    ctx.font = "bold 116px sans-serif";
    ctx.fillText(value, 25, 190, 715);
    ctx.fillStyle = accent;
    ctx.font = "bold 53px sans-serif";
    ctx.fillText(detail, 30, 268, ratio == null ? 700 : 355);
    if (ratio != null)
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle =
          j < ratio * 12 ? (ratio > 1 ? "#ff665d" : accent) : "#294157";
        ctx.fillRect(403 + j * 28, 226, 22, 43);
      }
    map.needsUpdate = true;
  };
});
function dashboards() {
  const power = g.power ?? g.cpu[2],
    load = g.load || 1,
    goal = 10 * 2 ** g.level;
  displays[0](
    "RELEASE  /  V" + g.version,
    g.app || "Offline",
    g.feature || "MVP",
  );
  displays[1](
    "ACTIVE USERS",
    g.users.toLocaleString(),
    "Goal " + Intl.NumberFormat("en", { notation: "compact" }).format(goal),
    g.users / goal,
  );
  displays[2](
    "LIVE COMPUTE",
    power + " / " + load,
    power < load ? "Overload" : "Capacity",
    load / Math.max(0.01, power),
  );
}

function draw() {
  group.clear();
  for (let side of [-1, 1]) {
    box(side * 6.67, 0.19, 0, 0.26, 0.65, 7.3, dark);
    box(side * 6.67, 0.54, 0, 0.28, 0.07, 7.3, 0xefa945);
  }
  for (let j = -6; j <= 6; j++) {
    box(j, -0.27, 3.71, 0.78, 0.26, 0.05, 0x455973);
    box(j, 0.81, -3.72, 0.15, 1.95, 0.29, dark);
  }
  box(0, 1.09, -3.89, 13.6, 2.62, 0.24, 0x425871);
  box(0, 2.42, -3.85, 13.6, 0.084, 0.28, 0x77efe4);

  box(0, -0.32, 0, 13.4, 0.45, 7.4, 0x283551);
  box(0, 0.4, -3.68, 13.4, 1, 0.24, 0x263650);
  dashboards();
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
      t.fire ? 0xef5162 : i % 2 ? 0x859bad : 0x8196a9,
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
      machine(x, z, t.k, c);
      label(x, 1.34, z, t.k, t.fire ? "#ff6969" : "#fff");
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
          2.09,
          z,
          ["Space", "Enter", "U", "7"][seat] + " · " + hint,
          c,
          2.35,
        );
    }
    person(x, z, c, p);
    label(
      x,
      1.59,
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
