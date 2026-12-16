import * as T from "./three.module.js";
import { HAT_PARTS, hatForPlayer } from "./hats.mjs";
import { playerLabelHeights } from "./player-labels.mjs";

export function createCharacters({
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
  ticketColor,
  getGame,
  cam,
}) {
  const actors = new Map();
  const yaw = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
  function addHat(style, outfit) {
    const shapes = {
      sphere: ball,
      cylinder: drum,
      taper: hatTaper,
      flare: hatFlare,
      cone: hatCone,
      box: geo,
    };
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
    setModelParent(root);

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
    setModelParent(body);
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
      setModelParent(arm);
      oval(0, -0.075, 0, 0.166, 0.25, 0.21, c);
      oval(0, -0.235, 0.035, 0.147, 0.19, 0.165, skin);
      setModelParent(leg);
      oval(0, -0.131, 0, 0.19, 0.37, 0.22, dark);
      oval(0, -0.277, 0.045, 0.206, 0.159, 0.319, ivory);
      setModelParent(body);
    }
    oval(x, 0.92, z + 0.277, 0.08, 0.071, 0.064, skin);
    oval(x, 0.857, z + 0.253, 0.091, 0.027, 0.024, hair);
    oval(x - 0.11, 1.188, z + 0.17, 0.42, 0.2, 0.24, hair).rotation.z = 0.32;
    const hats = addHat(p.hat ?? hatForPlayer(location.hash.slice(1), p.id), c);
    box(x, 0.6, z + 0.17, 0.055, 0.22, 0.022, dark);
    box(x + 0.084, 0.587, z + 0.16, 0.093, 0.087, 0.03, ivory);
    if (p.b) box(x, 0.5, z + 0.28, 0.39, 0.26, 0.065, ticketColor(p.b));
    setModelParent(group);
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
    const game = getGame();
    const station =
      (game.tiles[target]?.k || game.kiosks?.[target]) && target !== p.i;
    const facing = station
      ? Math.atan2(
          (target % 13) - (p.i % 13),
          Math.floor(target / 13) - Math.floor(p.i / 13),
        )
      : yaw[p.dir];
    Object.assign(actor, { ...person(c, p), p, tx: x, tz: z, facing });
  }
  function animateCharacters(now, dt) {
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
      a.stride +=
        (Number(distance > 0.01) - a.stride) * (1 - Math.exp(-dt * 24));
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
  }
  return { actors, person, updateActor, animateCharacters };
}
