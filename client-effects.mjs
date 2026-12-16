import * as T from "./three.module.js";
import { floorX, floorZ } from "./world.mjs";

export function createEffects({
  scene,
  geo,
  ball,
  drum,
  getGame,
  reducedMotion,
}) {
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
    const g = getGame();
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

  return { project, storageLight, lamp, tube };
}
