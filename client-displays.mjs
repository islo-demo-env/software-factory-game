import * as T from "./three.module.js";

export function createDisplays({
  scene,
  geo,
  ball,
  drum,
  dark,
  getGame,
  getBlackout,
}) {
  // Sample intact screen textures so each tear lasts only one frame.
  const signal = { value: -1 };
  function monitor(map) {
    const material = new T.MeshBasicMaterial({ map });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.signalFrame = signal;
      shader.fragmentShader =
        "uniform float signalFrame;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
 #include <map_fragment>
 if(signalFrame>=0.){
 vec2 uv=vMapUv;
 float row=floor(uv.y*52.);
 float noise=fract(sin(row*18.17+signalFrame*1.23)*4375.37);
 float tear=step(.76,noise);
 uv.x=fract(uv.x+(noise-.5)*(.013+.31*tear));
 vec3 rgb=texture2D(map,uv).rgb;
 rgb.r=texture2D(map,uv+vec2(.009+.015*tear,0.)).r;
 rgb.b=texture2D(map,uv-vec2(.009,0.)).b;
 float grain=fract(sin(dot(floor(uv*vec2(330.,130.)),vec2(12.7,78.2))+signalFrame)*4375.);
 diffuseColor.rgb=rgb*(.28+.12*sin(uv.y*410.))+grain*vec3(.027,.047,.063)+tear*grain*vec3(.095,.025,.065);
 }
 `,
        );
    };
    return material;
  }
  const displays = ["#62f5cd", "#ffc35c", "#72caff"].map((accent, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const panel = new T.Group();
    panel.position.set((i - 1) * 4.35, 1.76, -3.31);
    panel.rotation.x = -0.29;
    scene.add(panel);
    function frame(w, h, d, y, z, color) {
      const part = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
      part.scale.set(w, h, d);
      part.position.set(0, y, z);
      panel.add(part);
    }
    frame(4.19, 1.85, 0.22, 0, 0, 0x111e30);
    frame(4.08, 1.73, 0.05, 0, 0.12, 0x435975);
    frame(0.7, 0.036, 0.03, -0.869, 0.15, accent);
    const face = new T.Mesh(new T.PlaneGeometry(3.99, 1.62), monitor(map));
    face.position.z = 0.151;
    panel.add(face);
    let last;
    return (title, value, detail, ratio, warning = 0) => {
      const ink = warning ? "#ff797f" : accent;
      const key = [title, value, detail, ratio, warning].join("|");
      if (last === key) return;
      last = key;
      ctx.fillStyle = warning === 2 ? "#581323" : "#081829";
      ctx.fillRect(0, 0, 768, 300);
      ctx.fillStyle = ink;
      ctx.fillRect(28, 28, 17, 46);
      ctx.font = "bold 51px sans-serif";
      ctx.fillText(title, 65, 69);
      ctx.fillStyle = warning === 1 ? ink : "#f3fcff";
      ctx.font = "bold 116px sans-serif";
      ctx.fillText(value, 25, 190, 715);
      ctx.fillStyle = ink;
      ctx.font = "bold 53px sans-serif";
      ctx.fillText(detail, 30, 268, ratio == null ? 700 : 355);
      if (ratio != null)
        for (let j = 0; j < 12; j++) {
          ctx.fillStyle =
            j < ratio * 12 ? (ratio > 1 ? "#ff665d" : ink) : "#294157";
          ctx.fillRect(403 + j * 28, 226, 22, 43);
        }
      map.needsUpdate = true;
    };
  });
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Reuse one particle batch across all four edges of the user display.
  const sparks = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
    260,
  );
  sparks.frustumCulled = false;
  sparks.visible = false;
  scene.add(sparks);
  const sparkPose = new T.Object3D();
  for (let i = 0; i < 260; i++)
    sparks.setColorAt(i, new T.Color([0xff5522, 0xffb32b, 0xffef95][i % 3]));
  let declineStart = 0;
  function rainSparks(now) {
    const g = getGame();
    sparks.visible = !!declineStart && !reducedMotion.matches;
    if (!sparks.visible) return;
    const danger = Math.max(
      1 - g.users / declineStart,
      1 - Math.min(1, g.users / 10),
    );
    sparks.count = Math.round(18 + 240 * danger * danger);
    for (let i = 0; i < sparks.count; i++) {
      const burst = i % 3 !== 0;
      const seed = burst ? Math.floor(i / 12) : i;
      const age = (now * 0.001 * (0.9 + (seed % 7) * 0.08) + seed * 0.618) % 1;
      const kick = burst ? 0.7 + danger * 1.25 : 0;
      const drift = Math.sin(i * 73) * (0.7 + danger + kick);
      const size = (0.027 + danger * 0.015) * (1 - age * 0.8);
      const horizontal = i % 4 < 2,
        sign = i % 2 ? 1 : -1;
      const along = Math.sin(seed * 41 + (i % 4));
      const x = horizontal ? along * 1.97 : sign * 2.04;
      const y = horizontal ? sign * 0.86 : along * 0.83;
      const speed = 1.1 + kick + danger;
      const vx = horizontal ? drift * 0.5 : sign * speed;
      const vy = horizontal ? sign * speed : drift * 0.7;
      sparkPose.position.set(
        x + vx * age,
        1.8 + y * 0.96 + vy * age - 1.6 * age * age,
        -3.06 - y * 0.286 + age * (0.8 + danger + (i % 5) * 0.16),
      );
      sparkPose.rotation.set(-0.45, 0, -Math.atan2(vx, vy - 3.2 * age));
      sparkPose.scale.set(size, size * (3 + danger * 4), size);
      sparkPose.updateMatrix();
      sparks.setMatrixAt(i, sparkPose.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  }
  const alertRig = new T.Group();
  scene.add(alertRig);
  alertRig.rotation.x = -0.32;
  const alertCanvas = document.createElement("canvas");
  alertCanvas.width = 1024;
  alertCanvas.height = 192;
  const alertMap = new T.CanvasTexture(alertCanvas);
  alertMap.colorSpace = T.SRGBColorSpace;
  const alertFace = new T.Mesh(
    new T.PlaneGeometry(5.6, 1.05),
    monitor(alertMap),
  );
  alertRig.add(alertFace);
  function housing(parent, shape, x, y, z, w, h, d, color) {
    const m = new T.Mesh(
      shape,
      new T.MeshStandardMaterial({ color, metalness: 0.32, roughness: 0.4 }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  housing(alertRig, geo, 0, 0, -0.34, 6.08, 1.52, 0.53, 0x111e30);
  housing(alertRig, geo, 0, 0, -0.065, 5.87, 1.33, 0.11, 0x526781);
  for (const side of [-1, 1]) {
    housing(
      alertRig,
      geo,
      side * 1.95,
      -0.94,
      -0.32,
      0.32,
      0.78,
      0.34,
      0x36475d,
    );
    for (const sign of [-1, 1])
      housing(
        alertRig,
        ball,
        side * 2.87,
        sign * 0.59,
        0.005,
        0.075,
        0.075,
        0.05,
        0xb4c2cd,
      );
  }
  const beacons = [-1, 1].map((side) => {
    const mount = new T.Group();
    mount.position.x = side * 3.72;
    mount.rotation.x = 0.22;
    alertRig.add(mount);
    housing(mount, geo, -side * 0.34, -0.58, -0.18, 1.35, 0.2, 0.81, 0x37485d);
    housing(mount, drum, 0, -0.43, 0, 1.22, 0.22, 1.22, dark);
    housing(mount, drum, 0, -0.29, 0, 1.12, 0.1, 1.12, 0xabb9c8);
    const lens = housing(mount, drum, 0, 0.05, 0, 1, 0.62, 1, 0xed1422);
    const cap = housing(mount, ball, 0, 0.35, 0, 1, 0.77, 1, 0xed1422);
    cap.material.dispose();
    cap.material = lens.material;
    Object.assign(lens.material, {
      transparent: true,
      opacity: 0.53,
      depthWrite: false,
      roughness: 0.16,
    });
    const rotor = new T.Group();
    mount.add(rotor);
    const bulb = housing(
      rotor,
      ball,
      0,
      0.14,
      0.17,
      0.52,
      0.68,
      0.52,
      0xff591c,
    );
    housing(rotor, drum, 0, 0.1, 0, 0.29, 0.68, 0.29, 0xffb461);
    housing(mount, ball, -0.22, 0.43, 0.39, 0.11, 0.21, 0.07, 0xffdfcb);
    const lamp = new T.PointLight(0xff3610, 0, 4);
    lamp.position.set(0, 0.35, 0.64);
    mount.add(lamp);
    return { mount, bulb, lamp, rotor, lens };
  });
  let countdown = null,
    raisedAt = 0;
  function showCountdown(seconds) {
    if (countdown === seconds) return;
    if (countdown === null) raisedAt = performance.now();
    countdown = seconds;
    if (seconds === null) return;
    const c = alertCanvas.getContext("2d");
    c.fillStyle = "#ff7754";
    c.fillRect(0, 0, 1024, 192);
    c.fillStyle = "#400f20";
    c.fillRect(9, 9, 1006, 174);
    c.fillStyle = "#fff6e1";
    c.font = "bold 83px sans-serif";
    c.fillText("APP SHUTDOWN", 38, 126, 730);
    c.fillStyle = "#ffb765";
    c.font = "bold 134px monospace";
    c.fillText(seconds + "s", 820, 144, 178);
    alertMap.needsUpdate = true;
  }
  function animateAlert(now) {
    alertRig.visible = countdown !== null;
    if (!alertRig.visible) return;
    const elapsed = Math.max(0, now - raisedAt);
    const pop = (delay) => {
      const t = reducedMotion.matches
        ? 1
        : Math.min(1, Math.max(0, (elapsed - delay) / 480));
      return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    };
    const rise = pop(0);
    alertRig.position.set(0, 2.85 + 1.19 * rise, -3.4);
    alertRig.scale.y = Math.max(0.001, rise);
    beacons.forEach(({ mount, lamp, bulb, rotor, lens }, i) => {
      const lift = pop(100 + i * 90);
      mount.scale.setScalar(Math.max(0.001, lift));
      mount.position.y = (lift - 1) * 0.6;
      const pulse = reducedMotion.matches
        ? 1
        : 0.5 + 0.5 * Math.cos(elapsed * 0.008 + i * Math.PI);
      rotor.rotation.y = reducedMotion.matches
        ? 0
        : elapsed * 0.008 + i * Math.PI;
      lens.material.emissive.setHex(0xff1606);
      lens.material.emissiveIntensity = getBlackout() ? 0 : 0.12 + pulse * 0.85;
      bulb.material.emissive.setHex(0xff7020);
      bulb.material.emissiveIntensity = getBlackout() ? 0 : 0.25 + 2 * pulse;
      bulb.material.color.setRGB(
        0.36 + 0.64 * pulse,
        0.012 + 0.32 * pulse ** 3,
        0.012,
      );
      lamp.intensity = getBlackout() ? 0 : lift * (1 + 10 * pulse);
    });
  }
  function dashboards() {
    const g = getGame();
    const power = g.power ?? g.cpu[2],
      load = g.load || 1,
      goal = 10 * 2 ** g.level;
    displays[0](
      "RELEASE  /  V" + g.version,
      g.app || "Offline",
      g.feature || "MVP",
    );
    // Match the server's loss conditions so even the last user gets a warning.
    const losing =
      g.app &&
      (g.faults || power < load || g.tiles[24].fire || g.tiles[74].fire);
    const shutdown = losing && g.users > 0 && g.users <= 5;
    showCountdown(shutdown ? g.users : getBlackout() ? 0 : null);
    declineStart = losing ? Math.max(declineStart, g.users) : 0;
    const warning = !losing
      ? 0
      : reducedMotion.matches || g.clock % 10 < 5
        ? 1
        : 2;
    displays[1](
      losing
        ? "↓ ACTIVE USERS"
        : g.bonus
          ? "GUESTS +" + g.bonus + " / " + Math.ceil(g.remaining / 10) + "s"
          : "ACTIVE USERS",
      (g.users + (g.bonus || 0)).toLocaleString(),
      g.lossPause
        ? "Offline"
        : losing
          ? "Falling"
          : "Goal " +
            Intl.NumberFormat("en", { notation: "compact" }).format(goal),
      g.users / goal,
      warning,
    );
    displays[2](
      "LIVE COMPUTE",
      power + " / " + load,
      power < load ? "Overload" : "Capacity",
      load / Math.max(0.01, power),
    );
  }

  return {
    signal,
    monitor,
    reducedMotion,
    rainSparks,
    animateAlert,
    dashboards,
  };
}
