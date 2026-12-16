import * as T from "./three.module.js";
import { createInput } from "./client-input.mjs";
import { createEffects } from "./client-effects.mjs";
import { createDisplays } from "./client-displays.mjs";
import { createCharacters } from "./client-characters.mjs";
import { createRendering } from "./client-rendering.mjs";
import { createTransportRenderer } from "./client-transport.mjs";
import { createStationRenderer } from "./client-stations.mjs";
import { createStreet } from "./client-street.mjs";
import { createCamera } from "./client-camera.mjs";
import { watching, ws, send } from "./client-connection.mjs";
import { floor, floorX, floorZ } from "./world.mjs";
import { PLAYER_TAG_WIDTH, PLAYER_PROMPT_WIDTH } from "./player-labels.mjs";
let g, mode;
const { scene, cam, r, sky, sun } = createCamera();
const {
  geo,
  group,
  box,
  label,
  oval,
  ball,
  drum,
  hatTaper,
  hatFlare,
  hatCone,
  colors,
  arrows,
  dark,
  ivory,
  mint,
  setModelParent,
} = createRendering(scene);
const { actors, person, updateActor, animateCharacters } = createCharacters({
  group,
  box,
  oval,
  setModelParent,
  ball,
  drum,
  hatTaper,
  hatFlare,
  hatCone,
  geo,
  dark,
  ivory,
  ticketColor: (cargo) => ticketColor(cargo),
  getGame: () => g,
  cam,
});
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
  for (const material of signMaterials)
    material.emissiveIntensity = blackout ? 0 : 0.65;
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
  animateCharacters(now, dt);
  if (g) r.render(scene, cam);
}

const machine = createStationRenderer({ box, oval, dark, drum, mint, ivory });
const { drawTrack, drawCargo } = createTransportRenderer({
  box,
  label,
  arrows,
  ticketColor: (cargo) => ticketColor(cargo),
});

let outageUntil = 0,
  blackout = false;
const { signal, monitor, reducedMotion, rainSparks, animateAlert, dashboards } =
  createDisplays({
    scene,
    geo,
    ball,
    drum,
    dark,
    getGame: () => g,
    getBlackout: () => blackout,
  });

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
const { project, storageLight, lamp, tube } = createEffects({
  scene,
  geo,
  ball,
  drum,
  getGame: () => g,
  reducedMotion,
});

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
    drawTrack(t, x, z);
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
    drawCargo(t, x, z);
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
        setModelParent(marker);
        marker.position.set(tx, 0, tz);
        for (let d of [-0.47, 0.47]) {
          box(d, 0.12, 0, 0.045, 0.055, 0.96, c);
          box(0, 0.12, d, 0.96, 0.055, 0.045, c);
        }
        setModelParent(group);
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
createInput({
  scene,
  cam,
  r,
  geo,
  monitor,
  ws,
  send,
  watching,
  colors,
  draw,
  onSnapshot(next) {
    if (g?.app && !next.app && next.last)
      outageUntil = performance.now() + 3000;
    g = next;
    blackout =
      !!g.lossPause || (!watching && !g.app && performance.now() < outageUntil);
    mode = !watching && g.credits ? "upgrade" : "play";
  },
});

const animateStreet = createStreet({
  scene,
  geo,
  ball,
  drum,
  person,
  reducedMotion,
});

r.setAnimationLoop(animate);
