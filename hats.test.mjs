import test from "node:test";
import assert from "node:assert/strict";
import {
  HAT_NAMES, HAT_PARTS,
  hatForPlayer,
} from "./hats.mjs";
import * as T from "three";
import {
  PLAYER_TAG_HEIGHT, PLAYER_PROMPT_HEIGHT,
  projectedHatTop, projectedSpriteBounds, playerLabelHeights,
} from "./player-labels.mjs";

test("ten named hats have distinct modeled silhouettes", () => {
  assert.equal(HAT_NAMES.length, 10);
  assert.equal(HAT_PARTS.length, 10);
  assert.equal(new Set(HAT_NAMES).size, 10);
  const signatures = new Set();
  for (const parts of HAT_PARTS) {
    assert.ok(parts.length >= 2);
    assert.ok(parts.some((p) => p.color === "main"));
    assert.ok(parts.every((p) => p.w > 0 && p.h > 0 && p.d > 0));
    assert.ok(parts.every((p) => p.y >= 1.2));
    // Use geometry and position, independent of color, to detect a recolor-only variant.
    const silhouette = parts.map(({ shape, x, y, z, w, h, d }) =>
      [shape, x, y, z, w, h, d].join(":"),
    ).join("|");
    assert.ok(!signatures.has(silhouette));
    signatures.add(silhouette);
  }
  assert.ok(HAT_PARTS[2].some((p) => p.w > 1)); // cowboy brim
  assert.ok(HAT_PARTS[3].some((p) => p.y + p.h / 2 > 1.7)); // top hat crown
  assert.ok(HAT_PARTS[9].some((p) => p.shape === "cone")); // wizard point
});

test("room assignments are stable, shared, varied and distinct across seats", () => {
  const styles = new Set();
  for (let room = 0; room < 30; room++) {
    const name = `game-${room}`;
    const hats = [0, 1, 2, 3].map((id) => hatForPlayer(name, id));
    assert.equal(new Set(hats).size, 4);
    assert.deepEqual(hats, [0, 1, 2, 3].map((id) => hatForPlayer(name, id)));
    hats.forEach((hat) => styles.add(hat));
  }
  assert.equal(styles.size, 10);
});

test("player sprites clear projected hat silhouettes through the gameplay camera", () => {
  const shapes = {
    sphere: new T.SphereGeometry(0.5, 20, 14),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    taper: new T.CylinderGeometry(0.38, 0.5, 1, 20),
    flare: new T.CylinderGeometry(0.32, 0.5, 1, 20),
    cone: new T.CylinderGeometry(0, 0.5, 1, 20),
    box: new T.BoxGeometry(),
  };
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 100);
  for (const aspect of [0.7, 1.7]) {
    camera.aspect = aspect;
    const distance = Math.max(16.5, 30 / aspect + 2.8);
    camera.position.set(0, distance * 0.72, distance * 0.694);
    camera.lookAt(0, 0, 0.15);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const [style, parts] of HAT_PARTS.entries()) {
      const root = new T.Group();
      const body = new T.Group();
      root.add(body);
      const hats = parts.map(({ shape, x, y, z, w, h, d }) => {
        const mesh = new T.Mesh(shapes[shape]);
        mesh.position.set(x, y, z);
        mesh.scale.set(w, h, d);
        body.add(mesh);
        return mesh;
      });
      for (const x of [-9, 0, 8])
        for (const z of [-3, 0, 3])
          for (const angle of [0, Math.PI / 2, Math.PI])
            for (const tilt of [0, 0.12]) {
              root.position.set(x, 0, z);
              root.rotation.y = angle;
              body.position.y = tilt ? 0.045 : 0;
              body.rotation.x = tilt;
              root.updateMatrixWorld(true);
              const hatTop = projectedHatTop(camera, hats);
              const { tagY, promptY } = playerLabelHeights(camera, hats, x, z);
              const tag = projectedSpriteBounds(camera, x, tagY, z, PLAYER_TAG_HEIGHT);
              const prompt = projectedSpriteBounds(camera, x, promptY, z, PLAYER_PROMPT_HEIGHT);
              assert.ok(tag.bottom > hatTop + 0.019, `hat ${style} at ${x},${z}`);
              assert.ok(prompt.bottom > tag.top + 0.019, `prompt for hat ${style}`);
              if (style === 3 && x === 0 && z === 0 && angle === 0 && tilt === 0)
                assert.ok(
                  projectedSpriteBounds(camera, x, 1.965, z, PLAYER_TAG_HEIGHT).bottom < hatTop,
                  "the previous world-height-only label overlaps the rear top-hat crown",
                );
            }
    }
  }
});
