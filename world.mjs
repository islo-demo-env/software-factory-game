import { floor, street } from "./world-layout.mjs";

// @ts-check
/** Tile direction order matches the multiplayer wire protocol: right, down, left, up. */
export const dirs = [1, 13, -1, -13];
export const skills = ["UI", "Logic", "Auth"];
export const standardRoute = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
]);
/** @param {number} i @param {number} d @returns {number} */
export function next(i, d) {
  let n = i + dirs[d];
  return n >= 0 && n < 91 && Math.abs((n % 13) - (i % 13)) <= 1 ? n : -1;
}
// Keep original tile IDs so existing factories retain their layout.
/** @param {number} i @param {number} d @returns {number} */
export function walkNext(i, d) {
  if (i === 39 && d === 2) return 99;
  if (i === 51 && d === 0) return 112;
  if (i < 91) return next(i, d);
  if (i === 99 && d === 0) return 39;
  if (i === 112 && d === 2) return 51;
  const local = (i - 91) % 15,
    n = local + [1, 3, -1, -3][d];
  const dest = i - local + n;
  return n >= 0 &&
    n < 15 &&
    Math.abs((n % 3) - (local % 3)) <= 1 &&
    ![106, 107, 108, 109, 111, 118, 119, 120].includes(dest)
    ? dest
    : -1;
}
export const stationIds = Object.freeze({
  Inbox: 14,
  Dev: 17,
  QA: 21,
  Repo: 24,
  Cloud: 69,
  DB: 74,
});
/** @type {Readonly<Record<number, string>>} */
export const kiosks = Object.freeze({ 44: "Loop", 47: "Till" });
export const tools = Object.freeze([
  "Cable",
  "Belt",
  "Dev",
  "Agent",
  "UI",
  "Logic",
  "Auth",
  "Server",
  "Bridge",
  "Reject",
  "Switch",
]);
/** @param {number} i @returns {number} */
export function floorX(i) {
  return i < 91 ? (i % 13) - 6 : ((i - 91) % 3) + (i < 106 ? -9 : 7);
}
/** @param {number} i @returns {number} */
export function floorZ(i) {
  return i < 91 ? Math.floor(i / 13) - 3 : Math.floor(((i - 91) % 15) / 3) - 2;
}
export { floor, street };
