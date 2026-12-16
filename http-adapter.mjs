import http from "node:http";
import fs from "node:fs";

export const server = http.createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (
    ![
      "index.html",
      "three.module.js",
      "three.core.js",
      "client.js",
      "hats.mjs",
      "player-labels.mjs",
      "world-layout.mjs",
      "world.mjs",
    ].includes(name)
  )
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    /\.(m?js)$/.test(name) ? "text/javascript" : "text/html",
  );
  res.end(
    fs.readFileSync(
      name.startsWith("three.") ? "node_modules/three/build/" + name : name,
    ),
  );
});
