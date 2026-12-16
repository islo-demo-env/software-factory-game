export const HAT_NAMES = [
  "baseball cap",
  "pom-pom beanie",
  "cowboy hat",
  "top hat",
  "bucket hat",
  "beret",
  "hard hat",
  "visor",
  "bowler",
  "wizard hat",
];

// The room name is shared by every client. Adjacent seats get different hats,
// while the same player keeps their hat for the lifetime of the room.
/** @param {string} room @param {number} id @returns {number} */
export function hatForPlayer(room, id) {
  let hash = 0;
  for (const character of room)
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return (hash + id) % HAT_NAMES.length;
}

// Parts use head-local world units. +Z is the face; "main" is the outfit color.
// Distinct crown heights, brims and ornaments make the styles readable in motion.
/** @param {string} shape @param {number} x @param {number} y @param {number} z @param {number} w @param {number} h @param {number} d @param {string} [color] */
const part = (shape, x, y, z, w, h, d, color = "main") => ({
  shape,
  x,
  y,
  z,
  w,
  h,
  d,
  color,
});
export const HAT_PARTS = [
  [
    // baseball cap: shallow crown and forward bill
    part("sphere", 0, 1.315, -0.025, 0.72, 0.25, 0.63),
    part("sphere", 0, 1.255, 0.32, 0.58, 0.055, 0.4),
    part("sphere", 0, 1.36, 0.19, 0.11, 0.07, 0.035, "trim"),
  ],
  [
    // beanie: knit band and pom-pom
    part("sphere", 0, 1.35, -0.02, 0.71, 0.34, 0.66),
    part("cylinder", 0, 1.255, -0.02, 0.72, 0.1, 0.67, "trim"),
    part("sphere", 0, 1.56, -0.02, 0.18, 0.18, 0.18),
  ],
  [
    // cowboy: broad brim, raised sides and tapered crown
    part("sphere", 0, 1.275, -0.02, 1.12, 0.065, 0.88),
    part("taper", 0, 1.43, -0.03, 0.55, 0.29, 0.49),
    part("sphere", -0.49, 1.33, -0.02, 0.15, 0.12, 0.59),
    part("sphere", 0.49, 1.33, -0.02, 0.15, 0.12, 0.59),
    part("cylinder", 0, 1.34, -0.03, 0.56, 0.045, 0.5, "trim"),
  ],
  [
    // top hat: tall straight crown
    part("sphere", 0, 1.28, -0.02, 0.91, 0.055, 0.76),
    part("cylinder", 0, 1.53, -0.02, 0.59, 0.47, 0.53),
    part("cylinder", 0, 1.35, -0.02, 0.6, 0.07, 0.54, "trim"),
  ],
  [
    // bucket: sloping crown and downward rim
    part("flare", 0, 1.36, -0.02, 0.66, 0.29, 0.6),
    part("flare", 0, 1.24, -0.02, 0.91, 0.12, 0.79),
    part("cylinder", 0, 1.39, -0.02, 0.59, 0.025, 0.54, "trim"),
  ],
  [
    // beret: broad, tilted soft disk and stem
    part("sphere", 0.12, 1.35, -0.04, 0.89, 0.18, 0.78),
    part("sphere", -0.08, 1.28, -0.02, 0.62, 0.1, 0.6),
    part("cylinder", 0.13, 1.47, -0.04, 0.06, 0.13, 0.06, "trim"),
  ],
  [
    // hard hat: helmet shell, projecting peak and top ridge
    part("sphere", 0, 1.34, -0.04, 0.75, 0.28, 0.67),
    part("sphere", 0, 1.24, 0.07, 0.84, 0.05, 0.85),
    part("box", 0, 1.48, -0.04, 0.09, 0.07, 0.55, "trim"),
    part("box", 0, 1.31, 0.31, 0.23, 0.08, 0.055, "light"),
  ],
  [
    // visor: open top and forward shade
    part("cylinder", 0, 1.275, -0.02, 0.72, 0.1, 0.66),
    part("sphere", 0, 1.255, 0.34, 0.67, 0.05, 0.43),
    part("sphere", 0, 1.29, 0.22, 0.45, 0.035, 0.12, "trim"),
  ],
  [
    // bowler: round crown and narrow upturned brim
    part("sphere", 0, 1.37, -0.02, 0.7, 0.31, 0.63),
    part("sphere", 0, 1.27, -0.02, 0.87, 0.065, 0.76),
    part("cylinder", 0, 1.3, -0.02, 0.69, 0.045, 0.62, "trim"),
  ],
  [
    // wizard: wide brim and unmistakable point
    part("sphere", 0, 1.27, -0.02, 1.03, 0.06, 0.87),
    part("cone", 0.02, 1.52, -0.04, 0.67, 0.49, 0.61),
    part("cylinder", 0, 1.32, -0.02, 0.7, 0.06, 0.65, "light"),
  ],
];
