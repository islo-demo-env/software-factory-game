export function createTransportRenderer({ box, label, arrows, ticketColor }) {
  function drawTrack(t, x, z) {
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
  }
  function drawCargo(t, x, z) {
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
  }
  return { drawTrack, drawCargo };
}
