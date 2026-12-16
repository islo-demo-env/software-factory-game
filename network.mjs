import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { server } from "./http-adapter.mjs";
import { demo, play } from "./demo.mjs";
import {
  createRoom,
  saveRoom,
  joinSeat,
  leaveSeats,
  handleRoomMessage,
  roomFrame,
  tickRoom,
} from "./room-adapter.mjs";
/** @typedef {import("./room-adapter.mjs").Room} Room */
/** @typedef {import("./game-types.mjs").Player} Player */

/** Attach the WebSocket transport to the HTTP adapter. Rooms pause when empty. */
/** @param {number} [port] @param {string} [saveDir] @param {string} [host] */
export function startNetwork(port = 8080, saveDir = process.cwd(), host) {
  /** @type {Map<string, Room>} */
  const rooms = new Map();
  /** @type {Map<import("ws").WebSocket, () => void>} */
  const frames = new Map();
  const sockets = new WebSocketServer({ server });
  sockets.on("connection", (socket, request) => {
    if (request.url === "/?demo") {
      const game = demo();
      const timer = setInterval(() => {
        play(game);
        if (socket.readyState === 1 && socket.bufferedAmount < 64000)
          socket.send(
            JSON.stringify(
              roomFrame(
                game,
                game.p.map((player) => player.id),
              ),
            ),
          );
      }, 100);
      socket.on("close", () => clearInterval(timer));
      return;
    }
    const id = request.url?.slice(1) ?? "";
    if (!/^[a-z0-9-]{1,32}$/i.test(id)) return socket.close();
    let room = rooms.get(id);
    if (!room) {
      room = createRoom(id, saveDir);
      rooms.set(id, room);
    }
    /** @type {Player[]} */
    const local = [];
    room.clients.add(socket);
    joinSeat(room.game, id, local);
    socket.on("message", (message) =>
      handleRoomMessage(room.game, id, local, message),
    );
    socket.on("close", () => {
      room.clients.delete(socket);
      frames.delete(socket);
      leaveSeats(room.game, local);
      saveRoom(room);
      if (!room.clients.size) rooms.delete(id);
    });
    frames.set(socket, () =>
      socket.send(
        JSON.stringify(
          roomFrame(
            room.game,
            local.map((player) => player.id),
          ),
        ),
      ),
    );
  });
  const timer = setInterval(() => {
    for (const room of rooms.values()) {
      tickRoom(room);
      for (const socket of room.clients) frames.get(socket)?.();
      if (room.game.clock % 50 === 0) saveRoom(room);
    }
  }, 100);
  server.listen(port, host);
  return {
    server,
    sockets,
    rooms,
    async close() {
      clearInterval(timer);
      for (const socket of sockets.clients) socket.terminate();
      await new Promise((resolve) => sockets.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  startNetwork();
