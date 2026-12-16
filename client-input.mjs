import * as T from "./three.module.js";

export function createInput({
  scene,
  cam,
  r,
  geo,
  monitor,
  ws,
  send,
  watching,
  colors,
  draw,
  onSnapshot,
}) {
  let g, mode;
  const screen = document.createElement("canvas");
  screen.width = 2048;
  screen.height = 320;
  const pen = screen.getContext("2d"),
    texture = new T.CanvasTexture(screen);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
  const deck = new T.Group();
  // Keep the interactive 3D console just inside the lower camera frustum.
  scene.add(cam);
  cam.add(deck);
  deck.rotation.x = -0.09;
  function positionDeck() {
    const depth = 8;
    const half = depth * Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    const scale = Math.min((half * cam.aspect) / 6.85, half * 0.169);
    deck.scale.setScalar(scale);
    deck.position.set(0, -half + 1.16 * scale, -depth);
  }
  positionDeck();
  addEventListener("resize", positionDeck);
  const casing = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: 0x435975 }),
  );
  casing.scale.set(13.1, 2.16, 0.2);
  deck.add(casing);
  const face = new T.Mesh(new T.PlaneGeometry(12.8, 2), monitor(texture));
  face.position.z = 0.105;
  deck.add(face);
  const raycast = new T.Raycaster();
  let actions = [],
    stamp = "",
    notice = "";
  function hit(e) {
    raycast.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      cam,
    );
    const uv = raycast.intersectObject(face)[0]?.uv;
    return (
      uv &&
      actions.find(
        (a) =>
          Math.abs(uv.x * 2048 - a.x) < a.w / 2 &&
          Math.abs((1 - uv.y) * 320 - a.y) < 37,
      )
    );
  }
  r.domElement.onpointermove = (e) =>
    (r.domElement.style.cursor = hit(e) ? "pointer" : "");
  r.domElement.onclick = (e) => hit(e)?.run();
  function drawDeck() {
    const crew = watching
      ? g.p.map(
          (p) =>
            `P${p.id + 1} · ${p.id === 0 ? "Code + handoff" : "Review + release"} · ${p.b?.name || "Empty"}`,
        )
      : g.p.map(
          (p, i) =>
            "P" +
            (p.id + 1) +
            " " +
            (p.load || g.actions[i][2]) +
            " · " +
            (p.b
              ? (p.b.dirty ? "⚠ " : p.b.failed ? "REJECTED " : "") +
                p.b.name +
                " " +
                (p.b.parts.map((x) => ["UI", "Logic", "Auth"][x]).join("+") ||
                  (p.b.ready ? "Merge" : "Review"))
              : "Empty") +
            " [" +
            p.xp.join("/") +
            "]",
        );
    const status =
      "Agents / Tests / Live   " +
      g.cpu.join(" / ") +
      "   ·   " +
      (g.faults || 0) +
      " bugs";
    const rejected =
      g.p.some((p) => p.b?.failed) ||
      g.tiles.some((t) => t.b?.failed || t.upper?.failed);
    const message =
      notice ||
      (watching
        ? "DEMO · " + (g.lossPause ? "App shutdown · Starting over" : g.caption)
        : !g.app
          ? g.last
            ? "Pivot · Choose the remaining kiosk"
            : "Walk beside Loop or Till and press Space"
          : g.p.some((p) => p.routing && g.local.includes(p.id))
            ? "Walk your route · Space to finish"
            : rejected
              ? "REJECTED • Return ticket to Dev, then recheck at QA"
              : g.version
                ? g.log
                : "Inbox → Dev → QA → Repo (Merge)");
    const controls = watching
      ? "AI players P1 + P2"
      : ["WASD + Space", "Arrows + Enter", "IJKL + U", "8456 + 7"]
          .slice(0, g.local.length)
          .join(" · ");
    const options = ["Agent holograms", "Test stations", "Server racks"].map(
      (s, i) =>
        [g.auto, g.tests, g.racks][i]
          ? "+1 " + ["Agent", "Testing", "Live"][i] + " compute"
          : s,
    );
    const key = JSON.stringify([
      crew,
      status,
      message,
      controls,
      mode,
      choice,
      options,
    ]);
    if (stamp === key) return;
    stamp = key;
    actions = [];
    pen.fillStyle = "#081829";
    pen.fillRect(0, 0, 2048, 320);
    function print(text, x, y, w, color = "#eefaff", size = 48) {
      pen.fillStyle = color;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.font = "bold " + size + "px sans-serif";
      pen.fillText(text, x, y, w);
    }
    function button(text, x, y, w, run, selected = false) {
      actions.push({ x, y, w, run });
      pen.fillStyle = selected ? "#ffbf58" : "#1a4863";
      pen.fillRect(x - w / 2, y - 36, w, 72);
      print(text, x, y, w - 32, selected ? "#111e30" : "#afffed", 43);
    }
    print("PATCH BAY", 174, 49, 300, "#68efcd");
    print(status, 697, 49, 690);
    button(watching ? "Exit demo" : "Watch demo", 1220, 49, 320, () => {
      const url = new URL(location.href);
      if (watching) url.searchParams.delete("demo");
      else url.searchParams.set("demo", "1");
      location.assign(url);
    });
    if (!watching) {
      button("Copy room link", 1580, 49, 365, async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          notice = "Room link copied";
        } catch {
          notice = "Copy the address from your browser";
        }
        setTimeout(() => (notice = ""), 2400);
      });
      button("+ Local", 1900, 49, 238, () => send("join"));
    }
    if (mode === "upgrade") {
      print(
        "Free upgrade · Move to choose and press Space",
        1024,
        133,
        1950,
        "#ffcf74",
      );
      options.forEach((s, i) =>
        button(s, 354 + i * 670, 221, 640, () => upgrade(i), i === choice),
      );
    } else {
      print(message, 1024, 132, 1970, "#ffcf74", 52);
      crew.forEach((s, i) =>
        print(
          s,
          ((i + 0.5) * 2048) / crew.length,
          204,
          2048 / crew.length - 24,
          colors[g.p[i].id],
        ),
      );
    }
    print(controls, 540, 288, 1020, "#cee1ff", 40);
    ["■ Spec", "■ Code", "■ Reviewed"].forEach((s, i) =>
      print(
        s,
        1200 + i * 300,
        288,
        282,
        ["#ffc340", "#78baff", "#42ff91"][i],
        40,
      ),
    );
    texture.needsUpdate = true;
  }
  function upgrade(i) {
    send("upgrade" + i);
    choice = 0;
  }
  ws.onmessage = (e) => {
    const next = JSON.parse(e.data);
    onSnapshot(next);
    g = next;
    mode = !watching && g.credits ? "upgrade" : "play";
    drawDeck();
    draw();
  };
  ws.onclose = () => {
    notice = "Disconnected · Reconnecting";
    if (g) drawDeck();
  };
  const keys = [
    ["d", "s", "a", "w", " "],
    ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Enter"],
    [..."lkjiu"],
    [..."65487"],
  ];
  let choice = 0;
  function key(e) {
    if (watching) return;
    let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.forEach((row, i) => {
      let j = row.indexOf(k);
      if (j < 0) return;
      e.preventDefault();
      if (e.type === "keyup") {
        if (j === 4) send("stop", i);
        return;
      }
      if (mode !== "play") {
        if (e.repeat || mode !== "upgrade") return;
        if (j === 4) upgrade(choice);
        else {
          choice = (choice + (j < 2 ? 1 : 2)) % 3;
          drawDeck();
        }
        return;
      }
      if (!e.repeat || j < 4) send(j === 4 ? "use" : String(j), i);
    });
  }
  onblur = () => keys.forEach((_, i) => send("stop", i));
  onkeydown = onkeyup = key;
}
