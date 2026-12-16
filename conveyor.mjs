import { dirs, skills, next } from "./world.mjs";
import { infect } from "./incidents.mjs";

function deliver(g, t, b) {
  if (t.b || t.fire) return false;
  if (b.dirty) infect(g, t);
  t.b = b;
  return true;
}

export function routeCargoTile(g, t, i) {
  const T = g.tiles;
      for (let slot of ["b", "upper"]) {
        let item = t[slot];
        if (!item || item.moved === g.clock) continue;
        let high = slot === "upper" || t.lift;
        let dir = high
          ? t.high
          : item.returning && t.reject != null
            ? t.reject
            : item.returning && t.belt != null
              ? (t.belt + 2) % 4
              : t.belt;
        if (t.k) {
          if (
            t.fire ||
            t.k === "Repo" ||
            (t.k === "Dev" && item.parts.length) ||
            (t.k === "QA" && !item.ready && !item.returning) ||
            (skills.includes(t.k) && !g.cpu[1])
          )
            continue;
          dir =
            item.returning && t.k !== "Dev"
              ? (t.reject ??
                dirs.findIndex(
                  (_, j) => T[next(i, j)]?.belt === (j + 2) % 4,
                ))
              : dirs.findIndex((_, j) => T[next(i, j)]?.belt === j);
        }
        let n = T[next(i, dir)];
        if (!n || n.fire) continue;
        if (high && n.high != null) {
          if (n.upper) continue;
          n.upper = item;
        } else if (
          n.k === "Agent" ||
          (n.k === "QA" && item.parts.length) ||
          (n.k === "Repo" && !item.ready) ||
          !deliver(g, n, item)
        )
          continue;
        item.moved = g.clock;
        delete t[slot];
      }
}
