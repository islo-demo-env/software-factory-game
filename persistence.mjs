import fs from "node:fs";
import { fresh, migrate } from "./entities.mjs";
import { ticketState } from "./ticket-lifecycle.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */

export const SAVE_VERSION = 2;

/** Upgrade legacy saves in place while retaining their tile and cargo objects.
 * @param {Game} game @returns {Game}
 */
export function migrateSave(game) {
  const defaults = fresh();
  for (const [key, value] of Object.entries(defaults))
    if (Reflect.get(game, key) === undefined) Reflect.set(game, key, value);
  migrate(game);
  if ((game.saveVersion ?? 0) < SAVE_VERSION) {
    for (const tile of game.tiles)
      for (const cargo of [tile.b, tile.upper])
        if (cargo && !cargo.state) cargo.state = ticketState(cargo);
    game.saveVersion = SAVE_VERSION;
  }
  return game;
}

/** @param {Game} game @returns {string} */
export function serializeSave(game) {
  return JSON.stringify({ ...game, p: [], saveVersion: SAVE_VERSION });
}

/** @param {string} data @returns {Game} */
export function parseSave(data) {
  return migrateSave(JSON.parse(data));
}

/** @param {string} path @returns {Game} */
export function loadSave(path) {
  return fs.existsSync(path)
    ? parseSave(fs.readFileSync(path, "utf8"))
    : migrateSave(fresh());
}

/** @param {string} path @param {Game} game */
export function writeSave(path, game) {
  fs.writeFileSync(path, serializeSave(game));
}
