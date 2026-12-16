export function createStationRenderer({ box, oval, dark, drum, mint, ivory }) {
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
        box(x, 0.55 + j * 0.08, z, 0.6, 0.07, 0.42, ivory).rotation.y =
          j * 0.14;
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

  return machine;
}
