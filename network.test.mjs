import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { WebSocket } from "ws";
import { startNetwork } from "./network.mjs";
import { assetNames } from "./http-adapter.mjs";
import { parseSave } from "./persistence.mjs";

function frame(socket) {
  return new Promise((resolve, reject) => {
    socket.once("message", (data) => {
      try { resolve(JSON.parse(data)); } catch (error) { reject(error); }
    });
  });
}

test("HTTP assets, WebSocket seats, and save resume keep the room protocol", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "patch-bay-test-"));
  const network = startNetwork(0, directory, "127.0.0.1");
  const clients = [];
  try {
    await once(network.server, "listening");
    const port = network.server.address().port;
    const asset = await fetch(`http://127.0.0.1:${port}/world.mjs`);
    assert.equal(asset.status, 200);
    assert.match(await asset.text(), /stationIds/);
    for (const name of assetNames)
      assert.equal((await fetch(`http://127.0.0.1:${port}/${name}`)).status, 200, name);
    const sourceVersion = await (await fetch(`http://127.0.0.1:${port}/source-version`)).text();
    assert.equal((await fetch(`http://127.0.0.1:${port}/save-room-a.json`)).status, 404);
    const connect = async () => {
      const socket = new WebSocket(`ws://127.0.0.1:${port}/room-a`);
      clients.push(socket);
      await once(socket, "open");
      return socket;
    };
    const first = await connect();
    const firstFrame = await frame(first);
    assert.deepEqual(firstFrame.local, [0]);
    assert.equal(firstFrame.p[0].hat >= 0, true);
    const second = await connect();
    const secondFrame = await frame(second);
    assert.deepEqual(secondFrame.local, [1]);
    first.send("0:join");
    let joined;
    do { joined = await frame(first); } while (joined.local.length < 2);
    assert.deepEqual(joined.local, [0, 2]);
    assert.deepEqual(joined.p.map((player) => player.id), [0, 1, 2]);
    for (const action of ["0:0", "0:0", "0:0", "0:use"]) first.send(action);
    let launched;
    do { launched = await frame(first); } while (launched.app !== "Loop");
    const closed = clients.map((socket) => once(socket, "close"));
    for (const socket of clients) socket.close();
    await Promise.all(closed);
    const saved = parseSave(fs.readFileSync(path.join(directory, "save-room-a.json"), "utf8"));
    assert.deepEqual(saved.p, []);
    assert.equal(saved.saveVersion, 2);
    assert.equal(saved.app, "Loop");
    assert.deepEqual(saved.skills[0], [0, 0, 0]);
    assert.equal(await (await fetch(`http://127.0.0.1:${port}/source-version`)).text(), sourceVersion);
    const resumed = await connect();
    const resumeFrame = await frame(resumed);
    assert.equal(resumeFrame.app, "Loop");
    assert.equal(resumeFrame.p[0].hat, firstFrame.p[0].hat);
  } finally {
    for (const socket of clients) if (socket.readyState !== WebSocket.CLOSED) socket.terminate();
    await network.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
