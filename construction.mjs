import { skills, tools } from "./world.mjs";

export function dock(g, i) {
  let k = tools[i - 91];
  if (
    (k === "Agent" && !g.auto) ||
    (skills.includes(k) && !g.tests) ||
    (k === "Server" && !g.racks)
  )
    return;
  return k;
}
export function free(g, i) {
  let t = g.tiles[i];
  return (
    i >= 0 &&
    i < 91 &&
    t &&
    !t.k &&
    !t.b &&
    !t.upper &&
    !t.wire &&
    t.belt == null &&
    t.high == null &&
    !g.p.some((q) => q.i === i)
  );
}

export function lay(t, k, d) {
  if (k === "Cable") t.wire = true;
  else if (k === "Bridge") t.high = d;
  else t.belt = d;
}
