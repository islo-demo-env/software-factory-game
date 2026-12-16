import * as T from "./three.module.js";
import { street } from "./world.mjs";
import { HAT_PARTS } from "./hats.mjs";

// A separate streetscape below the play floor, batched by geometry.
export function createStreet({
  scene,
  geo,
  ball,
  drum,
  person,
  reducedMotion,
}) {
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
  slab(
    0,
    street.sidewalkCenterY,
    0,
    20.6,
    street.sidewalkThickness,
    10,
    paving,
  );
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
    } = person([0xf1aa55, 0x65ccc0, 0xe67985][i % 3], {
      id: i % 4,
      hat: i % HAT_PARTS.length,
    });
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
