import path from "node:path";
import { tick, applyAction, context, dock, kiosks, tools } from "./simulation.mjs";
import { hatForPlayer } from "./hats.mjs";
import { loadSave, writeSave } from "./persistence.mjs";

export function createRoom(id, saveDir) {
  const file = path.join(saveDir, `save-${id}.json`);
  return { game: loadSave(file), clients: new Set(), file };
}

export function saveRoom(room) {
  writeSave(room.file, room.game);
}

export function joinSeat(game, roomId, local) {
  const id = [0, 1, 2, 3].find((seat) => !game.p.some((player) => player.id === seat));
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

export function leaveSeats(game, local) {
  for (const player of local) {
    (game.skills ??= {})[player.id] = player.xp;
    if (player.b) {
      const tile = game.tiles.find((tile) => !tile.b && !tile.k && tile.belt == null);
      if (tile) tile.b = player.b;
    }
    const index = game.p.indexOf(player);
    if (index >= 0) game.p.splice(index, 1);
  }
}

export function handleRoomMessage(game, roomId, local, message) {
  const [seat, action] = String(message).split(":");
  if (!/^(join|use|stop|[0-3]|upgrade[012])$/.test(action)) return false;
  if (action === "join") return joinSeat(game, roomId, local);
  if (!/^[0-3]$/.test(seat) || !local[Number(seat)]) return false;
  return applyAction(game, local[Number(seat)].id, action);
}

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

export function tickRoom(room) {
  tick(room.game);
}
