import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { server } from "./http-adapter.mjs";
import { demo, play } from "./demo.mjs";
import { createRoom, saveRoom, joinSeat, leaveSeats, handleRoomMessage, roomFrame, tickRoom } from "./room-adapter.mjs";

/** Attach the WebSocket transport to the HTTP adapter. Rooms pause when empty. */
export function startNetwork(port = 8080, saveDir = process.cwd(), host) {
  const rooms = new Map();
  const sockets = new WebSocketServer({ server });
  sockets.on("connection", (socket, request) => {
    if (request.url === "/?demo") {
      const game = demo();
      const timer = setInterval(() => {
        play(game);
        if (socket.readyState === 1 && socket.bufferedAmount < 64000)
          socket.send(JSON.stringify(roomFrame(game, game.p.map((player) => player.id))));
      }, 100);
      socket.on("close", () => clearInterval(timer));
      return;
    }
    const id = request.url.slice(1);
    if (!/^[a-z0-9-]{1,32}$/i.test(id)) return socket.close();
    if (!rooms.has(id)) rooms.set(id, createRoom(id, saveDir));
    const room = rooms.get(id);
    const local = [];
    room.clients.add(socket);
    joinSeat(room.game, id, local);
    socket.on("message", (message) => handleRoomMessage(room.game, id, local, message));
    socket.on("close", () => {
      room.clients.delete(socket);
      leaveSeats(room.game, local);
      saveRoom(room);
      if (!room.clients.size) rooms.delete(id);
    });
    socket.frame = () => socket.send(JSON.stringify(roomFrame(room.game, local.map((player) => player.id))));
  });
  const timer = setInterval(() => {
    for (const room of rooms.values()) {
      tickRoom(room);
      for (const socket of room.clients) socket.frame();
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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) startNetwork();
