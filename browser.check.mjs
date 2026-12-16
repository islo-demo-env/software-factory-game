import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startNetwork } from "./network.mjs";

const saveDir = fs.mkdtempSync(path.join(os.tmpdir(), "patch-bay-browser-"));
const network = startNetwork(0, saveDir, "127.0.0.1");
let browser;
try {
  await once(network.server, "listening");
  const port = network.server.address().port;
  browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  for (const [route, expectedPlayers] of [
    ["/#browser-room", 1],
    ["/?demo=1#browser-demo", 2],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    const frames = [];
    const sent = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("websocket", (socket) => {
      socket.on("framereceived", (frame) => {
        try {
          frames.push(JSON.parse(frame.payload));
        } catch {
          /* protocol test below */
        }
      });
      socket.on("framesent", (frame) => sent.push(frame.payload));
    });
    await page.goto(`http://127.0.0.1:${port}${route}`);
    await page.waitForFunction(
      (count) => document.querySelectorAll("canvas").length >= count,
      1,
    );
    await page.waitForTimeout(600);
    assert.deepEqual(errors, [], route);
    assert.ok(
      frames.some((frame) => frame.p?.length === expectedPlayers),
      route,
    );
    assert.equal(
      await page.evaluate(
        () => !!document.querySelector("canvas")?.getContext("webgl2"),
      ),
      true,
      route,
    );
    if (expectedPlayers === 1) {
      await page.keyboard.press("KeyD");
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      assert.ok(sent.some((payload) => payload === "0:0"));
      assert.ok(sent.some((payload) => payload === "0:use"));
    }
    await page.close();
  }
  console.log("Browser gameplay and demo checks passed");
} finally {
  await browser?.close();
  await network.close();
  fs.rmSync(saveDir, { recursive: true, force: true });
}
