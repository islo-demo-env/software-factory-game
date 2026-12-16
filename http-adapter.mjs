import http from "node:http";
import fs from "node:fs";

export const assetNames = Object.freeze([
  "index.html",
  "client.js",
  "client-camera.mjs",
  "client-connection.mjs",
  "client-rendering.mjs",
  "client-characters.mjs",
  "client-stations.mjs",
  "client-transport.mjs",
  "client-effects.mjs",
  "client-displays.mjs",
  "client-street.mjs",
  "client-input.mjs",
  "world.mjs",
  "world-layout.mjs",
  "hats.mjs",
  "player-labels.mjs",
  "three.module.js",
  "three.core.js",
]);
const assets = new Map(
  assetNames.map((name) => [
    name,
    new URL(
      name.startsWith("three.")
        ? `./node_modules/three/build/${name}`
        : `./${name}`,
      import.meta.url,
    ),
  ]),
);

export const server = http.createServer((request, response) => {
  const name =
    new URL(request.url ?? "/", "http://localhost").pathname.slice(1) ||
    "index.html";
  if (name === "source-version") {
    try {
      const version = [...assets.values()]
        .map((asset) => {
          const stat = fs.statSync(asset);
          return `${stat.mtimeMs}:${stat.size}`;
        })
        .join("|");
      response.setHeader("Content-Type", "text/plain");
      return response.end(version);
    } catch {
      return response.writeHead(503).end();
    }
  }
  const asset = assets.get(name);
  if (!asset) return response.writeHead(404).end();
  try {
    const data = fs.readFileSync(asset);
    response.setHeader(
      "Content-Type",
      name.endsWith(".html") ? "text/html" : "text/javascript",
    );
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});
