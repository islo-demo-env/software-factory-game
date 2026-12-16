import path from "node:path";
import {
  tick,
  applyAction,
  context,
  dock,
  kiosks,
  tools,
} from "./simulation.mjs";
import { hatForPlayer } from "./hats.mjs";
import { loadSave, writeSave } from "./persistence.mjs";
/** @typedef {import("./game-types.mjs").Game} Game */
/** @typedef {import("./game-types.mjs").Player} Player */
/** @typedef {{game: Game, clients: Set<import("ws").WebSocket>, file: string}} Room */

/** @param {string} id @param {string} saveDir @returns {Room} */
export function createRoom(id, saveDir) {
  const file = path.join(saveDir, `save-${id}.json`);
  return { game: loadSave(file), clients: new Set(), file };
}

/** @param {Room} room */
export function saveRoom(room) {
  writeSave(room.file, room.game);
}

/** @param {Game} game @param {string} roomId @param {Player[]} local @returns {boolean} */
export function joinSeat(game, roomId, local) {
  const id = [0, 1, 2, 3].find(
    (seat) => !game.p.some((player) => player.id === seat),
  );
  if (id == null) return false;
  const player = {
    id,
    hat: hatForPlayer(roomId, id),
    i: 40 + id,
    dir: 3,
    tool: 0,
    xp: game.skills?.[id] || [0, 0, 0],
    timer: 0,
  };
  local.push(player);
  game.p.push(player);
  (game.skills ??= {})[id] = player.xp;
  return true;
}

/** @param {Game} game @param {Player[]} local */
export function leaveSeats(game, local) {
  for (const player of local) {
    (game.skills ??= {})[player.id] = player.xp;
    if (player.b) {
      const tile = game.tiles.find(
        (tile) => !tile.b && !tile.k && tile.belt == null,
      );
      if (tile) tile.b = player.b;
    }
    const index = game.p.indexOf(player);
    if (index >= 0) game.p.splice(index, 1);
  }
}

/** @param {Game} game @param {string} roomId @param {Player[]} local @param {unknown} message @returns {boolean} */
export function handleRoomMessage(game, roomId, local, message) {
  const [seat, action] = String(message).split(":");
  if (!/^(join|use|stop|[0-3]|upgrade[012])$/.test(action)) return false;
  if (action === "join") return joinSeat(game, roomId, local);
  if (!/^[0-3]$/.test(seat) || !local[Number(seat)]) return false;
  return applyAction(game, local[Number(seat)].id, action);
}

/** @param {Game} game @param {number[]} localIds */
export function roomFrame(game, localIds) {
  return {
    ...game,
    kiosks: game.app ? {} : kiosks,
    dock: tools.map((_, index) => dock(game, 91 + index)),
    actions: game.p.map((player) => context(game, player)),
    local: localIds,
    tools,
  };
}

/** @param {Room} room */
export function tickRoom(room) {
  tick(room.game);
}
