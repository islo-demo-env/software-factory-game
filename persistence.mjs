import fs from "node:fs";
import { fresh, migrate } from "./entities.mjs";
import { ticketState } from "./ticket-lifecycle.mjs";

export const SAVE_VERSION = 2;

/** Upgrade legacy saves in place while retaining their tile and cargo objects. */
export function migrateSave(game) {
  const defaults = fresh();
  for (const [key, value] of Object.entries(defaults))
    if (game[key] === undefined) game[key] = value;
  migrate(game);
  if ((game.saveVersion ?? 0) < SAVE_VERSION) {
    for (const tile of game.tiles)
      for (const cargo of [tile.b, tile.upper])
        if (cargo && !cargo.state) cargo.state = ticketState(cargo);
    game.saveVersion = SAVE_VERSION;
  }
  return game;
}

export function serializeSave(game) {
  return JSON.stringify({ ...game, p: [], saveVersion: SAVE_VERSION });
}

export function parseSave(data) {
  return migrateSave(JSON.parse(data));
}

export function loadSave(path) {
  return fs.existsSync(path) ? parseSave(fs.readFileSync(path, "utf8")) : migrateSave(fresh());
}

export function writeSave(path, game) {
  fs.writeFileSync(path, serializeSave(game));
}
