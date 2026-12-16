export const PLAYER_TAG_WIDTH = 0.86;
export const PLAYER_PROMPT_WIDTH = 2.35;
export const PLAYER_TAG_HEIGHT = PLAYER_TAG_WIDTH * 0.29;
export const PLAYER_PROMPT_HEIGHT = PLAYER_PROMPT_WIDTH * 0.22;
const SCREEN_GAP = 0.02; // normalized device coordinates, about six pixels at 600px high

// Project through the same camera matrices used for rendering. Mesh bounds are
// transformed first so facing direction, movement and body animation all count.
function projectedPoint(camera, x, y, z, model) {
  if (model) {
    const m = model.elements;
    [x, y, z] = [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
    ];
  }
  const v = camera.matrixWorldInverse.elements;
  const vx = v[0] * x + v[4] * y + v[8] * z + v[12];
  const vy = v[1] * x + v[5] * y + v[9] * z + v[13];
  const vz = v[2] * x + v[6] * y + v[10] * z + v[14];
  const p = camera.projectionMatrix.elements;
  return {
    numerator: p[1] * vx + p[5] * vy + p[9] * vz + p[13],
    denominator: p[3] * vx + p[7] * vy + p[11] * vz + p[15],
  };
}

export function projectedHatTop(camera, meshes) {
  let top = -Infinity;
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z]) {
          const point = projectedPoint(camera, x, y, z, mesh.matrixWorld);
          top = Math.max(top, point.numerator / point.denominator);
        }
  }
  return top;
}

export function projectedSpriteBounds(camera, x, y, z, height) {
  const point = projectedPoint(camera, x, y, z);
  // Sprites face the camera, so their vertical extent is in camera space.
  const half = camera.projectionMatrix.elements[5] * height / 2;
  return {
    bottom: (point.numerator - half) / point.denominator,
    top: (point.numerator + half) / point.denominator,
  };
}

function heightForBottom(camera, x, z, height, target) {
  const atZero = projectedPoint(camera, x, 0, z);
  const atOne = projectedPoint(camera, x, 1, z);
  const n = atOne.numerator - atZero.numerator;
  const d = atOne.denominator - atZero.denominator;
  const half = camera.projectionMatrix.elements[5] * height / 2;
  return (target * atZero.denominator - atZero.numerator + half) /
    (n - target * d);
}

export function playerLabelHeights(camera, hats, x, z) {
  const tagY = heightForBottom(
    camera, x, z, PLAYER_TAG_HEIGHT, projectedHatTop(camera, hats) + SCREEN_GAP,
  );
  const tagTop = projectedSpriteBounds(camera, x, tagY, z, PLAYER_TAG_HEIGHT).top;
  const promptY = heightForBottom(
    camera, x, z, PLAYER_PROMPT_HEIGHT, tagTop + SCREEN_GAP,
  );
  return { tagY, promptY };
}
