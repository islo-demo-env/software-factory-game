import { next } from "./world.mjs";

export function infect(g, t) {
  if (!t.fire) {
    t.fire = 60;
    g.log =
      "BREACH • Cut cables and remove tainted cargo. Hold action to restore.";
  }
}

export function stepIncidentTile(g, t, i) {
  const T = g.tiles;
      if (t.fire) {
        if (--t.fire <= 0) {
          t.fire = 60;
          for (let j = 0; j < 4; j++) {
            let n = T[next(i, j)];
            if (n && (t.wire || t.k) && (n.wire || n.k) && (n.wire || t.wire))
              infect(g, n);
          }
        }
        if (t.b) t.b.dirty = true;
      }
}
