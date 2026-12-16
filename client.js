import * as T from "./three.module.js";
import { floor, street } from "./world-layout.mjs";
import { HAT_PARTS, hatForPlayer } from "./hats.mjs";
import { PLAYER_TAG_WIDTH, PLAYER_PROMPT_WIDTH, playerLabelHeights } from "./player-labels.mjs";
if (!location.hash) location.hash = Math.random().toString(36).slice(2, 12);
const watching = new URLSearchParams(location.search).has("demo");
const ws = new WebSocket(
  (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/" +
    (watching ? "?demo" : location.hash.slice(1)),
);
const send = (a, i = 0) => ws.readyState === 1 && ws.send(i + ":" + a);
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
  const distance = Math.max(16.5, 30 / cam.aspect + 2.8);
  cam.far = distance + 50;
  cam.position.set(0, distance * 0.72, distance * 0.694);
  cam.lookAt(0, 0, 0.15);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  r.setSize(innerWidth, innerHeight);
};
onresize();
const sky = new T.HemisphereLight(0xffffff, 0xbac9ff, 2);
scene.add(sky);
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
  modelParent.add(m);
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
  return s;
}
const colors = ["#59f2bf", "#ffac51", "#ca91ff", "#6fd3ff"],
  arrows = "→↓←↑";
const ball = new T.SphereGeometry(0.5, 20, 14),
  drum = new T.CylinderGeometry(0.5, 0.5, 1, 24),
  hatTaper = new T.CylinderGeometry(0.38, 0.5, 1, 20),
  hatFlare = new T.CylinderGeometry(0.32, 0.5, 1, 20),
  hatCone = new T.CylinderGeometry(0, 0.5, 1, 20);
function oval(x, y, z, w, h, d, c, shape = ball) {
  const m = box(x, y, z, w, h, d, c);
  m.geometry = shape;
  return m;
}
const dark = 0x17293e,
  ivory = 0xfff3d5,
  mint = 0x4affd3;
let modelParent = group;
const actors = new Map();
const yaw = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
function addHat(style, outfit) {
  const shapes = { sphere: ball, cylinder: drum, taper: hatTaper, flare: hatFlare, cone: hatCone, box: geo };
  const palette = { main: outfit, trim: dark, light: ivory };
  const meshes = [];
  for (const { shape, x, y, z, w, h, d, color } of HAT_PARTS[style]) {
    const m = box(x, y, z, w, h, d, palette[color]);
    m.geometry = shapes[shape];
    meshes.push(m);
  }
  return meshes;
}
function person(c, p) {
  const x = 0,
    z = 0,
    root = new T.Group(),
    limbs = [];
  group.add(root);
  modelParent = root;

  const skin = [0xffb180, 0x995230, 0xe5a277, 0xc57a46][p.id],
    hair = [0x432332, 0x241622, 0x872f20, 0x322131][p.id];
  oval(x, 0.027, z, 0.86, 0.026, 0.66, 0x354860);
  if (p.load) {
    box(x, 0.17, z + 0.34, 0.82, 0.12, 0.44, 0xffbe4a);
    for (let a of [-0.3, 0.3])
      box(x + a, 0.09, z + 0.47, 0.15, 0.18, 0.15, 0x142033);
    box(x, 0.4, z + 0.4, 0.56, 0.41, 0.33, 0xc97c35);
  }

  const body = new T.Group();
  root.add(body);
  modelParent = body;
  oval(x, 0.55, z, 0.49, 0.57, 0.34, c);
  oval(x, 0.94, z, 0.6, 0.62, 0.55, skin);
  oval(x, 1.1, z - 0.06, 0.67, 0.43, 0.59, hair);
  for (let side of [-1, 1]) {
    const a = side;
    oval(x + a * 0.29, 0.94, z, 0.108, 0.16, 0.13, skin);
    oval(x + a * 0.256, 1.06, z + 0.09, 0.119, 0.22, 0.16, hair);
    oval(x + a * 0.108, 0.965, z + 0.252, 0.053, 0.088, 0.044, dark);
    oval(x + a * 0.108, 1.04, z + 0.241, 0.091, 0.027, 0.034, hair);
    const arm = new T.Group(),
      leg = new T.Group();
    limbs.push({ arm, leg, a });
    body.add(arm, leg);
    arm.position.set(a * 0.25, 0.67, 0);
    leg.position.set(a * 0.115, 0.39, 0);
    modelParent = arm;
    oval(0, -0.075, 0, 0.166, 0.25, 0.21, c);
    oval(0, -0.235, 0.035, 0.147, 0.19, 0.165, skin);
    modelParent = leg;
    oval(0, -0.131, 0, 0.19, 0.37, 0.22, dark);
    oval(0, -0.277, 0.045, 0.206, 0.159, 0.319, ivory);
    modelParent = body;
  }
  oval(x, 0.92, z + 0.277, 0.08, 0.071, 0.064, skin);
  oval(x, 0.857, z + 0.253, 0.091, 0.027, 0.024, hair);
  oval(x - 0.11, 1.188, z + 0.17, 0.42, 0.2, 0.24, hair).rotation.z = 0.32;
  const hats = addHat(p.hat ?? hatForPlayer(location.hash.slice(1), p.id), c);
  box(x, 0.6, z + 0.17, 0.055, 0.22, 0.022, dark);
  box(x + 0.084, 0.587, z + 0.16, 0.093, 0.087, 0.03, ivory);
  if (p.b) box(x, 0.5, z + 0.28, 0.39, 0.26, 0.065, ticketColor(p.b));
  modelParent = group;
  return { root, body, limbs, hats };
}

function updateActor(p, c, x, z, target) {
  const actor = actors.get(p.id) ?? {
    x,
    z,
    angle: yaw[p.dir],
    phase: 0,
    stride: 0,
  };
  actors.set(p.id, actor);
  const station = (g.tiles[target]?.k || g.kiosks?.[target]) && target !== p.i;
  const facing = station
    ? Math.atan2(
        (target % 13) - (p.i % 13),
        Math.floor(target / 13) - Math.floor(p.i / 13),
      )
    : yaw[p.dir];
  Object.assign(actor, { ...person(c, p), p, tx: x, tz: z, facing });
}
const ticketColor = (b) =>
  b.dirty
    ? 0xff3040
    : b.failed
      ? 0xff704d
      : b.parts.length
        ? 0xffc340
        : b.ready
          ? 0x42ff91
          : 0x549aff;
const holograms = [];
const glow = (color, opacity) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
const shell = glow(0x41ecff, 0.76),
  glass = glow(0x032d65, 0.94),
  light = glow(0xeaffff, 0.98);
const cone = new T.CylinderGeometry(0.24, 0.035, 1, 16, 1, true),
  ray = glow(0x42deff, 0.17);
const up = new T.Vector3(0, 1, 0),
  origin = new T.Vector3(),
  delta = new T.Vector3();
function robot(pad) {
  const root = new T.Group(),
    beam = new T.Mesh(cone, ray);
  scene.add(root, beam);
  root.position.set(floorX(pad), 1, floorZ(pad));
  function part(shape, material, x, y, z, w, h, d) {
    const m = new T.Mesh(shape, material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    root.add(m);
  }
  part(ball, shell, 0, 0.21, 0, 0.73, 0.57, 0.54);
  part(ball, glass, 0, 0.22, 0.17, 0.59, 0.37, 0.32);
  part(drum, shell, 0, -0.18, 0, 0.42, 0.32, 0.38);
  part(drum, light, 0, 0.52, 0, 0.03, 0.22, 0.03);
  part(ball, shell, 0, 0.65, 0, 0.13, 0.13, 0.13);
  for (const side of [-1, 1]) {
    part(ball, light, 0.115 * side, 0.24, 0.32, 0.075, 0.13, 0.042);
    part(ball, shell, 0.31 * side, -0.14, 0, 0.15, 0.32, 0.19);
  }
  for (let i = 0; i < 3; i++)
    part(
      drum,
      shell,
      0,
      -0.4 - i * 0.075,
      0,
      0.37 - i * 0.1,
      0.022,
      0.37 - i * 0.1,
    );
  return { root, beam };
}
function project(now, dt) {
  const list = g?.projections ?? [];
  while (holograms.length < list.length)
    holograms.push(robot(list[holograms.length].pad));
  holograms.forEach(({ root, beam }, i) => {
    const a = list[i];
    root.visible = beam.visible = !!a;
    if (!a) return;
    const phase = now * 0.003 + i * 3,
      f = 1 - Math.exp(-6 * dt),
      pos = root.position;
    pos.x += (floorX(a.target) + 0.44 - pos.x) * f;
    pos.z += (floorZ(a.target) + 0.47 - pos.z) * f;
    pos.y = 1.65 + 0.09 * Math.sin(phase);
    root.rotation.y = 0.32 * Math.sin(phase * 0.65);
    origin.set(floorX(a.source), 1, floorZ(a.source));
    delta.subVectors(pos, origin);
    beam.position.lerpVectors(origin, pos, 0.5);
    beam.scale.y = delta.length();
    beam.quaternion.setFromUnitVectors(up, delta.normalize());
  });
}
let lastFrame = performance.now();
function animate(now) {
  storageLight(now);
  signal.value = blackout
    ? reducedMotion.matches
      ? 1
      : Math.floor(now / 110)
    : -1;
  sun.intensity = blackout ? 0 : 2;
  sky.intensity = blackout ? 0.075 : 2;
  for (const material of signMaterials) material.emissiveIntensity = blackout ? 0 : 0.65;
  if (blackout) {
    lamp.intensity = 0;
    tube.material.color.setHex(0x111825);
  }

  animateStreet(now);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  project(now, dt);
  rainSparks(now);
  animateAlert(now);
  for (const a of actors.values()) {
    const dx = a.tx - a.x,
      dz = a.tz - a.z,
      distance = Math.hypot(dx, dz);
    const step = Math.min(distance, dt * Math.max(8, distance * 12));
    if (distance) {
      a.x += (dx * step) / distance;
      a.z += (dz * step) / distance;
    }
    const heading = distance > 0.05 ? Math.atan2(dx, dz) : a.facing;
    const delta = heading - a.angle;
    a.angle +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 22));
    a.root.position.set(a.x, 0, a.z);
    a.marker?.position.lerp(a.goal, 1 - Math.exp(-dt * 22));
    a.root.rotation.y = a.angle;
    a.phase += step * 6;
    a.stride += (Number(distance > 0.01) - a.stride) * (1 - Math.exp(-dt * 24));
    const gait = Math.sin(a.phase) * a.stride;
    a.body.position.y = 0.045 * Math.abs(gait);
    a.body.rotation.x = a.p.hold ? 0.12 : 0.05 * a.stride;
    a.root.updateMatrixWorld(true);
    const { tagY, promptY } = playerLabelHeights(cam, a.hats, a.x, a.z);
    a.tag?.position.set(a.x, tagY, a.z);
    a.prompt?.position.set(a.x, promptY, a.z);
    for (const { arm, leg, a: side } of a.limbs) {
      leg.rotation.x = side * gait * 0.62;
      arm.rotation.x = a.p.hold
        ? -1.42 + side * Math.sin(now * 0.018) * 0.24
        : a.p.load || a.p.b
          ? -1.02
          : -side * gait * 0.6;
    }
  }
  if (g) r.render(scene, cam);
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
  } else if (k === "Agent") {
    oval(x, 0.2, z, 0.84, 0.23, 0.84, dark, drum);
    oval(x, 0.33, z, 0.66, 0.05, 0.66, 0x41ecff, drum);
    oval(x, 0.37, z, 0.45, 0.05, 0.45, dark, drum);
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

// Sample intact screen textures so each tear lasts only one frame.
let outageUntil = 0,
  blackout = false;
const signal = { value: -1 };
function monitor(map) {
  const material = new T.MeshBasicMaterial({ map });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.signalFrame = signal;
    shader.fragmentShader =
      "uniform float signalFrame;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 if(signalFrame>=0.){
 vec2 uv=vMapUv;
 float row=floor(uv.y*52.);
 float noise=fract(sin(row*18.17+signalFrame*1.23)*4375.37);
 float tear=step(.76,noise);
 uv.x=fract(uv.x+(noise-.5)*(.013+.31*tear));
 vec3 rgb=texture2D(map,uv).rgb;
 rgb.r=texture2D(map,uv+vec2(.009+.015*tear,0.)).r;
 rgb.b=texture2D(map,uv-vec2(.009,0.)).b;
 float grain=fract(sin(dot(floor(uv*vec2(330.,130.)),vec2(12.7,78.2))+signalFrame)*4375.);
 diffuseColor.rgb=rgb*(.28+.12*sin(uv.y*410.))+grain*vec3(.027,.047,.063)+tear*grain*vec3(.095,.025,.065);
 }
 `,
      );
  };
  return material;
}
const displays = ["#62f5cd", "#ffc35c", "#72caff"].map((accent, i) => {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Group();
  panel.position.set((i - 1) * 4.35, 1.76, -3.31);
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
  const face = new T.Mesh(new T.PlaneGeometry(3.99, 1.62), monitor(map));
  face.position.z = 0.151;
  panel.add(face);
  let last;
  return (title, value, detail, ratio, warning = 0) => {
    const ink = warning ? "#ff797f" : accent;
    const key = [title, value, detail, ratio, warning].join("|");
    if (last === key) return;
    last = key;
    ctx.fillStyle = warning === 2 ? "#581323" : "#081829";
    ctx.fillRect(0, 0, 768, 300);
    ctx.fillStyle = ink;
    ctx.fillRect(28, 28, 17, 46);
    ctx.font = "bold 51px sans-serif";
    ctx.fillText(title, 65, 69);
    ctx.fillStyle = warning === 1 ? ink : "#f3fcff";
    ctx.font = "bold 116px sans-serif";
    ctx.fillText(value, 25, 190, 715);
    ctx.fillStyle = ink;
    ctx.font = "bold 53px sans-serif";
    ctx.fillText(detail, 30, 268, ratio == null ? 700 : 355);
    if (ratio != null)
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle =
          j < ratio * 12 ? (ratio > 1 ? "#ff665d" : ink) : "#294157";
        ctx.fillRect(403 + j * 28, 226, 22, 43);
      }
    map.needsUpdate = true;
  };
});
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
// Reuse one particle batch across all four edges of the user display.
const sparks = new T.InstancedMesh(
  geo,
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  }),
  260,
);
sparks.frustumCulled = false;
sparks.visible = false;
scene.add(sparks);
const sparkPose = new T.Object3D();
for (let i = 0; i < 260; i++)
  sparks.setColorAt(i, new T.Color([0xff5522, 0xffb32b, 0xffef95][i % 3]));
let declineStart = 0;
function rainSparks(now) {
  sparks.visible = !!declineStart && !reducedMotion.matches;
  if (!sparks.visible) return;
  const danger = Math.max(
    1 - g.users / declineStart,
    1 - Math.min(1, g.users / 10),
  );
  sparks.count = Math.round(18 + 240 * danger * danger);
  for (let i = 0; i < sparks.count; i++) {
    const burst = i % 3 !== 0;
    const seed = burst ? Math.floor(i / 12) : i;
    const age = (now * 0.001 * (0.9 + (seed % 7) * 0.08) + seed * 0.618) % 1;
    const kick = burst ? 0.7 + danger * 1.25 : 0;
    const drift = Math.sin(i * 73) * (0.7 + danger + kick);
    const size = (0.027 + danger * 0.015) * (1 - age * 0.8);
    const horizontal = i % 4 < 2,
      sign = i % 2 ? 1 : -1;
    const along = Math.sin(seed * 41 + (i % 4));
    const x = horizontal ? along * 1.97 : sign * 2.04;
    const y = horizontal ? sign * 0.86 : along * 0.83;
    const speed = 1.1 + kick + danger;
    const vx = horizontal ? drift * 0.5 : sign * speed;
    const vy = horizontal ? sign * speed : drift * 0.7;
    sparkPose.position.set(
      x + vx * age,
      1.8 + y * 0.96 + vy * age - 1.6 * age * age,
      -3.06 - y * 0.286 + age * (0.8 + danger + (i % 5) * 0.16),
    );
    sparkPose.rotation.set(-0.45, 0, -Math.atan2(vx, vy - 3.2 * age));
    sparkPose.scale.set(size, size * (3 + danger * 4), size);
    sparkPose.updateMatrix();
    sparks.setMatrixAt(i, sparkPose.matrix);
  }
  sparks.instanceMatrix.needsUpdate = true;
}
const alertRig = new T.Group();
scene.add(alertRig);
alertRig.rotation.x = -0.32;
const alertCanvas = document.createElement("canvas");
alertCanvas.width = 1024;
alertCanvas.height = 192;
const alertMap = new T.CanvasTexture(alertCanvas);
alertMap.colorSpace = T.SRGBColorSpace;
const alertFace = new T.Mesh(new T.PlaneGeometry(5.6, 1.05), monitor(alertMap));
alertRig.add(alertFace);
function housing(parent, shape, x, y, z, w, h, d, color) {
  const m = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ color, metalness: 0.32, roughness: 0.4 }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
housing(alertRig, geo, 0, 0, -0.34, 6.08, 1.52, 0.53, 0x111e30);
housing(alertRig, geo, 0, 0, -0.065, 5.87, 1.33, 0.11, 0x526781);
for (const side of [-1, 1]) {
  housing(alertRig, geo, side * 1.95, -0.94, -0.32, 0.32, 0.78, 0.34, 0x36475d);
  for (const sign of [-1, 1])
    housing(
      alertRig,
      ball,
      side * 2.87,
      sign * 0.59,
      0.005,
      0.075,
      0.075,
      0.05,
      0xb4c2cd,
    );
}
const beacons = [-1, 1].map((side) => {
  const mount = new T.Group();
  mount.position.x = side * 3.72;
  mount.rotation.x = 0.22;
  alertRig.add(mount);
  housing(mount, geo, -side * 0.34, -0.58, -0.18, 1.35, 0.2, 0.81, 0x37485d);
  housing(mount, drum, 0, -0.43, 0, 1.22, 0.22, 1.22, dark);
  housing(mount, drum, 0, -0.29, 0, 1.12, 0.1, 1.12, 0xabb9c8);
  const lens = housing(mount, drum, 0, 0.05, 0, 1, 0.62, 1, 0xed1422);
  const cap = housing(mount, ball, 0, 0.35, 0, 1, 0.77, 1, 0xed1422);
  cap.material.dispose();
  cap.material = lens.material;
  Object.assign(lens.material, {
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
    roughness: 0.16,
  });
  const rotor = new T.Group();
  mount.add(rotor);
  const bulb = housing(rotor, ball, 0, 0.14, 0.17, 0.52, 0.68, 0.52, 0xff591c);
  housing(rotor, drum, 0, 0.1, 0, 0.29, 0.68, 0.29, 0xffb461);
  housing(mount, ball, -0.22, 0.43, 0.39, 0.11, 0.21, 0.07, 0xffdfcb);
  const lamp = new T.PointLight(0xff3610, 0, 4);
  lamp.position.set(0, 0.35, 0.64);
  mount.add(lamp);
  return { mount, bulb, lamp, rotor, lens };
});
let countdown = null,
  raisedAt = 0;
function showCountdown(seconds) {
  if (countdown === seconds) return;
  if (countdown === null) raisedAt = performance.now();
  countdown = seconds;
  if (seconds === null) return;
  const c = alertCanvas.getContext("2d");
  c.fillStyle = "#ff7754";
  c.fillRect(0, 0, 1024, 192);
  c.fillStyle = "#400f20";
  c.fillRect(9, 9, 1006, 174);
  c.fillStyle = "#fff6e1";
  c.font = "bold 83px sans-serif";
  c.fillText("APP SHUTDOWN", 38, 126, 730);
  c.fillStyle = "#ffb765";
  c.font = "bold 134px monospace";
  c.fillText(seconds + "s", 820, 144, 178);
  alertMap.needsUpdate = true;
}
function animateAlert(now) {
  alertRig.visible = countdown !== null;
  if (!alertRig.visible) return;
  const elapsed = Math.max(0, now - raisedAt);
  const pop = (delay) => {
    const t = reducedMotion.matches
      ? 1
      : Math.min(1, Math.max(0, (elapsed - delay) / 480));
    return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  };
  const rise = pop(0);
  alertRig.position.set(0, 2.85 + 1.19 * rise, -3.4);
  alertRig.scale.y = Math.max(0.001, rise);
  beacons.forEach(({ mount, lamp, bulb, rotor, lens }, i) => {
    const lift = pop(100 + i * 90);
    mount.scale.setScalar(Math.max(0.001, lift));
    mount.position.y = (lift - 1) * 0.6;
    const pulse = reducedMotion.matches
      ? 1
      : 0.5 + 0.5 * Math.cos(elapsed * 0.008 + i * Math.PI);
    rotor.rotation.y = reducedMotion.matches
      ? 0
      : elapsed * 0.008 + i * Math.PI;
    lens.material.emissive.setHex(0xff1606);
    lens.material.emissiveIntensity = blackout ? 0 : 0.12 + pulse * 0.85;
    bulb.material.emissive.setHex(0xff7020);
    bulb.material.emissiveIntensity = blackout ? 0 : 0.25 + 2 * pulse;
    bulb.material.color.setRGB(
      0.36 + 0.64 * pulse,
      0.012 + 0.32 * pulse ** 3,
      0.012,
    );
    lamp.intensity = blackout ? 0 : lift * (1 + 10 * pulse);
  });
}
function dashboards() {
  const power = g.power ?? g.cpu[2],
    load = g.load || 1,
    goal = 10 * 2 ** g.level;
  displays[0](
    "RELEASE  /  V" + g.version,
    g.app || "Offline",
    g.feature || "MVP",
  );
  // Match the server's loss conditions so even the last user gets a warning.
  const losing =
    g.app && (g.faults || power < load || g.tiles[24].fire || g.tiles[74].fire);
  const shutdown = losing && g.users > 0 && g.users <= 5;
  showCountdown(shutdown ? g.users : blackout ? 0 : null);
  declineStart = losing ? Math.max(declineStart, g.users) : 0;
  const warning = !losing
    ? 0
    : reducedMotion.matches || g.clock % 10 < 5
      ? 1
      : 2;
  displays[1](
    losing
      ? "↓ ACTIVE USERS"
      : g.bonus
        ? "GUESTS +" + g.bonus + " / " + Math.ceil(g.remaining / 10) + "s"
        : "ACTIVE USERS",
    (g.users + (g.bonus || 0)).toLocaleString(),
    g.lossPause
      ? "Offline"
      : losing
        ? "Falling"
        : "Goal " +
          Intl.NumberFormat("en", { notation: "compact" }).format(goal),
    g.users / goal,
    warning,
  );
  displays[2](
    "LIVE COMPUTE",
    power + " / " + load,
    power < load ? "Overload" : "Capacity",
    load / Math.max(0.01, power),
  );
}

function floorX(i) {
  return i < 91 ? (i % 13) - 6 : ((i - 91) % 3) + (i < 106 ? -9 : 7);
}
function floorZ(i) {
  return i < 91 ? Math.floor(i / 13) - 3 : Math.floor(((i - 91) % 15) / 3) - 2;
}
// Raised five-row lettering on a steel backplate.
const glyphs = {
  S: [7, 4, 7, 1, 7],
  T: [7, 2, 2, 2, 2],
  O: [7, 5, 5, 5, 7],
  R: [6, 5, 6, 5, 5],
  A: [2, 5, 7, 5, 5],
  G: [7, 4, 5, 5, 7],
  E: [7, 4, 6, 4, 7],
  M: [17, 27, 21, 17, 17],
  I: [7, 2, 2, 2, 7],
  N: [9, 13, 11, 9, 9],
};
const signMaterials = [];
function roomSign(x, title, color) {
  const sign = new T.Group();
  scene.add(sign);
  sign.position.set(x, 1.33, -2.38);
  sign.rotation.x = -0.26;
  const plate = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: 0x101c2e }),
  );
  plate.scale.set(2.92, 0.91, 0.14);
  sign.add(plate);
  let pixels = [],
    col = 0;
  for (const ch of title) {
    const width = ch === "M" ? 5 : ch === "N" ? 4 : 3;
    glyphs[ch].forEach((row, y) => {
      for (let j = 0; j < width; j++)
        if (row & (1 << (width - 1 - j))) pixels.push([col + j, 2 - y]);
    });
    col += width + 1;
  }
  const letters = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
    }),
    pixels.length,
  );
  const pitch = 2.64 / (col - 1);
  pixels.forEach(([u, v], i) =>
    letters.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(pitch, 0.121, 0.09)
        .setPosition((u - (col - 2) / 2) * pitch, v * 0.12, 0.115),
    ),
  );
  sign.add(letters);
  signMaterials.push(letters.material);
}
roomSign(-8, "STORAGE", 0xffb347);
roomSign(8, "MEETINGS", 0x66ebff);
const lamp = new T.PointLight(0xffdfab, 6, 3.5);
lamp.position.set(-8, 1.85, -0.35);
const tube = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffefc6 }));
tube.position.set(-8, 0.81, -2.39);
tube.scale.set(2.3, 0.075, 0.13);
scene.add(lamp, tube);
let nextDip = performance.now() + 12000;
function storageLight(now) {
  const elapsed = now - nextDip;
  const dim = !reducedMotion.matches && elapsed >= 0 && elapsed < 240;
  lamp.intensity = dim ? 0.35 : 6;
  tube.material.color.setHex(dim ? 0x665641 : 0xffefc6);
  if (elapsed >= 240) nextDip = now + 16000 + Math.random() * 24000;
}

function draw() {
  group.clear();
  for (let side of [-1, 1]) {
    const x = side * 8,
      accent = side < 0 ? 0xffbc56 : 0x7be4ed;
    box(x, floor.centerY, 0, 3.15, floor.sideRoomThickness, 5.25, dark);
    box(x, 0.92, -2.58, 3.2, 2, 0.18, dark);
    box(x, 1.96, -2.58, 3.2, 0.08, 0.2, accent);
    box(side * 9.58, 0.39, 0, 0.16, 0.87, 5.2, dark);
    box(side * 9.58, 0.86, 0, 0.18, 0.07, 5.2, accent);
    for (const sign of [-1, 1]) {
      box(side * 6.54, 0.34, sign * 2, 0.14, 0.81, 3, dark);
      box(side * 6.54, 0.78, sign * 2, 0.16, 0.08, 3, accent);
    }
  }
  box(8, 0.43, -2, 1.92, 0.8, 0.32, dark);
  box(8, 0.5, -1.82, 1.75, 0.55, 0.05, 0x55cbda);
  for (let x of [7, 9]) {
    box(x, 0.25, -1, 0.57, 0.42, 0.6, 0x265781);
    box(x, 0.58, -1.24, 0.57, 0.45, 0.12, 0x265781);
  }
  box(8, 0.4, 2, 1.96, 0.12, 0.64, 0xb97948);
  for (let x of [7.3, 8.7]) box(x, 0.22, 2, 0.1, 0.44, 0.45, dark);
  box(8, 0.7, 2, 0.64, 0.48, 0.2, dark);
  oval(8, 0.73, 1.87, 0.19, 0.19, 0.12, 0xff5454);
  for (let j = -6; j <= 6; j++) {
    box(j, -0.27, 3.71, 0.78, 0.26, 0.05, 0x455973);
    box(j, 0.81, -3.72, 0.15, 1.95, 0.29, dark);
  }
  box(0, 1.3, -3.89, 13.6, 3.04, 0.24, 0x425871);
  box(0, 2.84, -3.85, 13.6, 0.084, 0.28, 0x77efe4);

  box(0, floor.centerY, 0, 13.4, floor.factoryThickness, 7.4, 0x283551);
  box(0, 0.4, -3.68, 13.4, 1, 0.24, 0x263650);
  dashboards();
  g.tiles.forEach((t, i) => {
    let x = floorX(i),
      z = floorZ(i);
    box(
      x,
      -0.06,
      z,
      0.975,
      0.1,
      0.975,
      t.fire ? 0xef5162 : i % 2 ? 0x859bad : 0x8196a9,
    );
    const app = g.kiosks?.[i];
    if (app && app !== g.last) {
      const loop = app === "Loop",
        color = loop ? "#63ffcd" : "#ffb550";
      box(x, 0.12, z, 0.89, 0.24, 0.83, dark);
      box(x, 0.26, z, 0.84, 0.06, 0.8, color);
      box(x, 0.56, z, 0.52, 0.62, 0.38, 0x384962);
      box(x, 0.88, z, 0.91, 0.14, 0.63, color);
      box(x, 1.22, z - 0.13, 0.96, 0.72, 0.18, dark);
      box(x, 1.22, z - 0.025, 0.84, 0.6, 0.04, color);
      if (loop) {
        oval(x - 0.1, 1.28, z + 0.04, 0.4, 0.29, 0.08, dark);
        oval(x + 0.12, 1.13, z + 0.05, 0.34, 0.25, 0.08, dark);
      } else {
        box(x, 1.22, z + 0.04, 0.61, 0.38, 0.05, dark);
        box(x, 1.29, z + 0.08, 0.58, 0.07, 0.02, color);
      }
      label(x, 1.95, z, app, color, 1.65);
      label(
        x,
        0.39,
        z + 0.45,
        loop ? "Social / UI" : "Pay / Logic",
        color,
        1.72,
      );
    }
    if (i === 110 || i === 116) {
      box(x, 0.022, z, 0.96, 0.06, 0.96, i === 110 ? 0x26bda9 : 0xe56372);
      label(x, 0.13, z + 0.32, i === 110 ? "Meet" : "Stream", "#ffffff", 1.13);
    }
    if (i >= 91 && i < 102) {
      let k = g.dock[i - 91];
      box(x, 0.02, z, 0.96, 0.09, 0.96, k ? 0xe69f41 : 0x344563);
      if (k) {
        box(x, 0.22, z, 0.55, 0.35, 0.5, 0xcb7943);
        box(x, 0.23, z, 0.12, 0.37, 0.52, 0xffcf81);
      }
      label(x, 0.11, z + 0.32, k || "Locked", k ? "#ffdc95" : "#a8b7cc", 0.96);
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
    for (const item of [t.b, t.upper])
      if (item) {
        box(
          x,
          item === t.upper ? 1 : t.k ? 1.04 : 0.26,
          z + 0.15,
          0.42,
          0.22,
          0.36,
          ticketColor(item),
        );
        if (item.failed)
          label(
            x,
            item === t.upper ? 1.22 : t.k ? 1.29 : 0.48,
            z + 0.2,
            "REJECTED",
            "#ffddd0",
            0.73,
          );
      }
    if (t.fire)
      label(x, 0.6, z + 0.35, "! " + Math.ceil(t.fire / 10), "#ff7080", 0.7);
  });
  for (const a of g.projections ?? []) {
    if (a.progress == null) continue;
    const x = floorX(a.target),
      z = floorZ(a.target) + 0.59;
    box(x, 2.46, z, 1.53, 0.18, 0.08, 0x0b1a32);
    const w = 1.44 * a.progress;
    if (w > 0)
      box(
        x - 0.72 + w / 2,
        2.46,
        z + 0.05,
        w,
        0.12,
        0.07,
        a.review ? 0x42ff91 : 0x41ecff,
      );
    label(x, 2.75, z, a.review ? "Reviewing" : "Coding", "#fff", 1.28);
  }
  for (let p of g.p) {
    let x = floorX(p.i),
      z = floorZ(p.i),
      c = colors[p.id];
    let [op, n, hint, total] = g.actions[g.p.indexOf(p)],
      seat = g.local.indexOf(p.id);
    updateActor(p, c, x, z, n);
    const actor = actors.get(p.id);
    actor.prompt = null;
    if (seat >= 0 && op !== "wait" && mode === "play") {
      let tx = floorX(n),
        tz = floorZ(n);
      const marker = (actor.marker ??= new T.Group());
      if (!marker.children.length) {
        modelParent = marker;
        marker.position.set(tx, 0, tz);
        for (let d of [-0.47, 0.47]) {
          box(d, 0.12, 0, 0.045, 0.055, 0.96, c);
          box(0, 0.12, d, 0.96, 0.055, 0.045, c);
        }
        modelParent = group;
      }
      group.add(marker);
      actor.goal = new T.Vector3(tx, 0, tz);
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
      actor.prompt = label(
        x,
        0,
        z,
        watching
          ? "AI · " + hint
          : ["Space", "Enter", "U", "7"][seat] + " · " + hint,
        c,
        PLAYER_PROMPT_WIDTH,
      );
    } else actor.marker = null;
    actor.tag = label(
      x,
      0,
      z,
      "P" + (p.id + 1) + (p.hold ? " " + p.timer : ""),
      c,
      PLAYER_TAG_WIDTH,
    );
  }
  if (blackout)
    for (const child of group.children)
      if (child.isSprite) child.visible = false;
  for (const id of actors.keys())
    if (!g.p.some((p) => p.id === id)) actors.delete(id);
}
const screen = document.createElement("canvas");
screen.width = 2048;
screen.height = 320;
const pen = screen.getContext("2d"),
  texture = new T.CanvasTexture(screen);
texture.colorSpace = T.SRGBColorSpace;
texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
const deck = new T.Group();
// Keep the interactive 3D console just inside the lower camera frustum.
scene.add(cam);
cam.add(deck);
deck.rotation.x = -0.09;
function positionDeck() {
  const depth = 8;
  const half = depth * Math.tan(T.MathUtils.degToRad(cam.fov / 2));
  const scale = Math.min((half * cam.aspect) / 6.85, half * 0.169);
  deck.scale.setScalar(scale);
  deck.position.set(0, -half + 1.16 * scale, -depth);
}
positionDeck();
addEventListener("resize", positionDeck);
const casing = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x435975 }));
casing.scale.set(13.1, 2.16, 0.2);
deck.add(casing);
const face = new T.Mesh(new T.PlaneGeometry(12.8, 2), monitor(texture));
face.position.z = 0.105;
deck.add(face);
const raycast = new T.Raycaster();
let actions = [],
  stamp = "",
  notice = "";
function hit(e) {
  raycast.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  const uv = raycast.intersectObject(face)[0]?.uv;
  return (
    uv &&
    actions.find(
      (a) =>
        Math.abs(uv.x * 2048 - a.x) < a.w / 2 &&
        Math.abs((1 - uv.y) * 320 - a.y) < 37,
    )
  );
}
r.domElement.onpointermove = (e) =>
  (r.domElement.style.cursor = hit(e) ? "pointer" : "");
r.domElement.onclick = (e) => hit(e)?.run();
function drawDeck() {
  const crew = watching
    ? g.p.map((p) =>
        `P${p.id + 1} · ${p.id === 0 ? "Code + handoff" : "Review + release"} · ${p.b?.name || "Empty"}`,
      )
    : g.p.map(
    (p, i) =>
      "P" +
      (p.id + 1) +
      " " +
      (p.load || g.actions[i][2]) +
      " · " +
      (p.b
        ? (p.b.dirty ? "⚠ " : p.b.failed ? "REJECTED " : "") +
          p.b.name +
          " " +
          (p.b.parts.map((x) => ["UI", "Logic", "Auth"][x]).join("+") ||
            (p.b.ready ? "Merge" : "Review"))
        : "Empty") +
      " [" +
      p.xp.join("/") +
      "]",
  );
  const status =
    "Agents / Tests / Live   " +
    g.cpu.join(" / ") +
    "   ·   " +
    (g.faults || 0) +
    " bugs";
  const rejected =
    g.p.some((p) => p.b?.failed) ||
    g.tiles.some((t) => t.b?.failed || t.upper?.failed);
  const message =
    notice ||
    (watching
      ? "DEMO · " + (g.lossPause ? "App shutdown · Starting over" : g.caption)
      : !g.app
        ? g.last
          ? "Pivot · Choose the remaining kiosk"
          : "Walk beside Loop or Till and press Space"
        : g.p.some((p) => p.routing && g.local.includes(p.id))
          ? "Walk your route · Space to finish"
          : rejected
            ? "REJECTED • Return ticket to Dev, then recheck at QA"
          : g.version
            ? g.log
            : "Inbox → Dev → QA → Repo (Merge)");
  const controls = watching
    ? "AI players P1 + P2"
    : ["WASD + Space", "Arrows + Enter", "IJKL + U", "8456 + 7"]
        .slice(0, g.local.length)
        .join(" · ");
  const options = ["Agent holograms", "Test stations", "Server racks"].map(
    (s, i) =>
      [g.auto, g.tests, g.racks][i]
        ? "+1 " + ["Agent", "Testing", "Live"][i] + " compute"
        : s,
  );
  const key = JSON.stringify([
    crew,
    status,
    message,
    controls,
    mode,
    choice,
    options,
  ]);
  if (stamp === key) return;
  stamp = key;
  actions = [];
  pen.fillStyle = "#081829";
  pen.fillRect(0, 0, 2048, 320);
  function print(text, x, y, w, color = "#eefaff", size = 48) {
    pen.fillStyle = color;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = "bold " + size + "px sans-serif";
    pen.fillText(text, x, y, w);
  }
  function button(text, x, y, w, run, selected = false) {
    actions.push({ x, y, w, run });
    pen.fillStyle = selected ? "#ffbf58" : "#1a4863";
    pen.fillRect(x - w / 2, y - 36, w, 72);
    print(text, x, y, w - 32, selected ? "#111e30" : "#afffed", 43);
  }
  print("PATCH BAY", 174, 49, 300, "#68efcd");
  print(status, 697, 49, 690);
  button(watching ? "Exit demo" : "Watch demo", 1220, 49, 320, () => {
    const url = new URL(location.href);
    if (watching) url.searchParams.delete("demo");
    else url.searchParams.set("demo", "1");
    location.assign(url);
  });
  if (!watching) {
    button("Copy room link", 1580, 49, 365, async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        notice = "Room link copied";
      } catch {
        notice = "Copy the address from your browser";
      }
      setTimeout(() => (notice = ""), 2400);
    });
    button("+ Local", 1900, 49, 238, () => send("join"));
  }
  if (mode === "upgrade") {
    print(
      "Free upgrade · Move to choose and press Space",
      1024,
      133,
      1950,
      "#ffcf74",
    );
    options.forEach((s, i) =>
      button(s, 354 + i * 670, 221, 640, () => upgrade(i), i === choice),
    );
  } else {
    print(message, 1024, 132, 1970, "#ffcf74", 52);
    crew.forEach((s, i) =>
      print(
        s,
        ((i + 0.5) * 2048) / crew.length,
        204,
        2048 / crew.length - 24,
        colors[g.p[i].id],
      ),
    );
  }
  print(controls, 540, 288, 1020, "#cee1ff", 40);
  ["■ Spec", "■ Code", "■ Reviewed"].forEach((s, i) =>
    print(
      s,
      1200 + i * 300,
      288,
      282,
      ["#ffc340", "#78baff", "#42ff91"][i],
      40,
    ),
  );
  texture.needsUpdate = true;
}
function upgrade(i) {
  send("upgrade" + i);
  choice = 0;
}
ws.onmessage = (e) => {
  const next = JSON.parse(e.data);
  if (g?.app && !next.app && next.last) outageUntil = performance.now() + 3000;
  g = next;
  blackout =
    !!g.lossPause || (!watching && !g.app && performance.now() < outageUntil);

  mode = !watching && g.credits ? "upgrade" : "play";
  drawDeck();
  draw();
};
ws.onclose = () => {
  notice = "Disconnected · Reconnecting";
  if (g) drawDeck();
};
const keys = [
  ["d", "s", "a", "w", " "],
  ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Enter"],
  [..."lkjiu"],
  [..."65487"],
];
let choice = 0;
function key(e) {
  if (watching) return;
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
      if (e.repeat || mode !== "upgrade") return;
      if (j === 4) upgrade(choice);
      else {
        choice = (choice + (j < 2 ? 1 : 2)) % 3;
        drawDeck();
      }
      return;
    }
    if (!e.repeat || j < 4) send(j === 4 ? "use" : String(j), i);
  });
}
onblur = () => keys.forEach((_, i) => send("stop", i));
onkeydown = onkeyup = key;

// Compare served sources so save files and ordinary game ticks never reload the room.
async function previewSource() {
  const files = await Promise.all(
    ["/", "/client.js", "/world-layout.mjs", "/hats.mjs", "/player-labels.mjs"].map(async (path) => {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) throw new Error("Preview unavailable");
      return response.text();
    }),
  );
  if (!files[0].includes("client.js") || !files[1].includes("three.module.js"))
    throw new Error("Waiting for game server");
  return files.join("\0");
}
let initialSource, pendingSource;
async function watchPreview() {
  try {
    const source = await previewSource();
    initialSource ??= source;
    if (
      ws.readyState === WebSocket.CLOSED ||
      (source !== initialSource && source === pendingSource)
    ) {
      location.reload();
      return;
    }
    pendingSource = source;
  } catch {
    // A server restart can briefly interrupt both HTTP and the game socket.
    pendingSource = undefined;
  }
  setTimeout(watchPreview, 1500);
}
if (/^#[a-z0-9-]{1,32}$/i.test(location.hash)) watchPreview();

// A separate streetscape below the play floor, batched by geometry.
function createStreet() {
  const city = new T.Group();
  scene.add(city);
  city.position.y = street.y;
  const material = new T.MeshBasicMaterial();
  const batches = new Map();
  function part(parent, x, y, z, w, h, d, color, shape = geo) {
    const m = new T.Object3D();
    parent.add(m);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    batch(m, shape, color);
    return m;
  }
  function batch(m, shape, color) {
    const parts = batches.get(shape) || [];
    parts.push([m, new T.Color(color).lerp(new T.Color(0x101727), 0.83)]);
    batches.set(shape, parts);
  }
  const slab = (...args) => part(city, ...args);
  const asphalt = 0x394562,
    paving = 0x748398,
    ink = 0x141f34,
    paint = 0xdbd2ad;
  slab(0, -0.1, 0, 100, 0.15, 60, asphalt);
  slab(0, street.sidewalkCenterY, 0, 20.6, street.sidewalkThickness, 10, paving);
  slab(0, 0.12, 4.96, 20.6, 0.06, 0.08, paint);
  slab(0, 0, 10.6, 100, 0.22, 2.4, paving);
  for (let i = -20; i <= 20; i++) {
    slab(i * 2.4, 0, 7.2, 1.25, 0.02, 0.09, paint);
    slab(i, 0.13, 4.34, 0.018, 0.015, 1.25, asphalt);
    slab(i * 2, 0, -7.2, 1.1, 0.02, 0.05, paint);
  }
  for (let i = 0; i < 8; i++)
    slab(5, 0, 5.35 + i * 0.53, 1.65, 0.015, 0.28, paint);
  for (let i = -12; i <= 12; i++) {
    const x = i * 2.6,
      h = street.skylineBaseHeight + ((i * i) % 5) * street.skylineStepHeight;
    slab(x, h / 2, -9, 2.48, h, 2.7, i % 2 ? 0x435674 : 0x34455c);
    slab(x, h, -9, 2.55, 0.12, 2.8, paving);
    slab(x + 0.4, h + 0.14, -9, 0.75, 0.3, 0.55, asphalt);
    for (let j = -2; j <= 2; j++)
      slab(
        x + j * 0.43,
        h - 0.42,
        -7.63,
        0.25,
        0.38,
        0.04,
        (i + j) % 3 ? ink : 0xeab972,
      );
  }
  for (const z of [-4.85, 9.95])
    for (let i = -5; i <= 5; i++) {
      const x = i * 3.1;
      slab(x, 0.43, z, 0.1, 0.86, 0.1, ink);
      slab(x, 1, z, 0.95, 1.1, 0.94, 0x32766b, ball);
      slab(x + 0.24, 1.23, z, 0.64, 0.7, 0.7, 0x45977b, ball);
      slab(x - 1, 0.66, z, 0.05, 1.32, 0.05, ink);
      slab(x - 1, 1.35, z, 0.28, 0.18, 0.28, 0xffcf79, drum);
    }
  const movers = [];
  for (let lane = 0; lane < 3; lane++) {
    const dir = lane === 1 ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      const bus = i === 0,
        L = bus ? 2.48 : 1.18;
      const car = new T.Group();
      // A player is 1.34 units tall. Cars are 3.1 units long and buses 7.2.
      car.scale.fromArray(bus ? street.busScale : street.carScale);
      city.add(car);
      car.rotation.y = dir < 0 ? Math.PI : 0;
      car.position.z = [6.1, 8.3, -6.1][lane];
      const color = [0xf5ad42, 0x4fa7cc, 0xdd6255, 0xcddbea, 0x58caa8][i];
      const add = (...args) => part(car, ...args);
      add(0, 0.016, 0, L + 0.1, 0.02, 0.74, ink);
      add(0, 0.22, 0, L, 0.26, 0.62, color);
      add(-0.05, 0.43, 0, L - 0.45, bus ? 0.35 : 0.21, 0.56, ink);
      add(
        -0.05,
        bus ? 0.64 : 0.56,
        0,
        L - 0.49,
        0.07,
        0.59,
        bus ? paint : color,
      );
      if (bus)
        for (let j = -4; j <= 4; j++)
          add(j * 0.23, 0.47, 0, 0.034, 0.3, 0.59, color);
      for (const side of [-1, 1]) {
        add(L / 2, 0.24, side * 0.22, 0.04, 0.09, 0.12, 0xffefaa);
        for (const end of [-1, 1])
          add(
            end * (L / 2 - 0.24),
            0.13,
            side * 0.3,
            0.22,
            0.22,
            0.1,
            ink,
            ball,
          );
      }
      movers.push((t) => {
        car.position.x =
          dir *
          (((t * (lane === 1 ? 4.1 : 3.35) + i * 10 + 17 + lane * 14) % 50) -
            25);
      });
    }
  }
  for (let i = 0; i < 15; i++) {
    const dir = i % 2 ? 1 : -1;
    const {
      root: walker,
      body,
      limbs,
    } = person([0xf1aa55, 0x65ccc0, 0xe67985][i % 3], { id: i % 4, hat: i % HAT_PARTS.length });
    city.add(walker);
    walker.rotation.y = (dir * Math.PI) / 2;
    walker.position.set(0, 0.12, [4.04, 4.63, 10.6, 11.22, -4][i % 5]);
    walker.traverse((m) => {
      if (m.isMesh) batch(m, m.geometry, m.material.color);
    });
    movers.push((t) => {
      walker.position.x = dir * (((t * 0.94 + i * 7.37) % 32) - 16);
      const gait = Math.sin(t * 6 + i);
      body.position.y = 0.045 * Math.abs(gait);
      for (const { arm, leg, a } of limbs) {
        leg.rotation.x = a * gait * 0.62;
        arm.rotation.x = -a * gait * 0.6;
      }
    });
  }
  const meshes = [];
  for (const [shape, parts] of batches) {
    const mesh = new T.InstancedMesh(shape, material, parts.length);
    mesh.frustumCulled = false;
    parts.forEach(([, color], i) => mesh.setColorAt(i, color));
    scene.add(mesh);
    meshes.push([mesh, parts]);
  }
  city.removeFromParent();
  return (now) => {
    movers.forEach((move) => move(reducedMotion.matches ? 0 : now / 1000));
    city.updateMatrixWorld();
    for (const [mesh, parts] of meshes) {
      parts.forEach(([obj], i) => mesh.setMatrixAt(i, obj.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
const animateStreet = createStreet();

r.setAnimationLoop(animate);
