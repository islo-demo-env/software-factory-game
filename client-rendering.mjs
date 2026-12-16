import * as T from "./three.module.js";

export function createRendering(scene) {
  const geo = new T.BoxGeometry(),
    materials = {},
    labels = new Map(),
    group = new T.Group();
  scene.add(group);
  function box(x, y, z, w, h, d, c) {
    let m = new T.Mesh(
      geo,
      (materials[c] ??= new T.MeshStandardMaterial({ color: c })),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = y > 0.08;
    m.receiveShadow = true;
    modelParent.add(m);
    return m;
  }
  function label(x, y, z, text, color = "#fff", width = 1) {
    let key = text + color;
    if (labels.size > 350) {
      for (let m of labels.values()) {
        m.map.dispose();
        m.dispose();
      }
      labels.clear();
    }
    if (!labels.has(key)) {
      let c = document.createElement("canvas");
      c.width = 512;
      c.height = 96;
      let ctx = c.getContext("2d");
      ctx.fillStyle = "#10192f";
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = color;
      ctx.font = "bold 64px monospace";
      ctx.textAlign = "center";
      ctx.fillText(text, 256, 70, 490);
      let map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      labels.set(key, new T.SpriteMaterial({ map, depthTest: false }));
    }
    let s = new T.Sprite(labels.get(key));
    s.scale.set(width, width * (width <= 1 ? 0.29 : 0.22), 1);
    s.position.set(x, y, z);
    s.renderOrder = 10;
    group.add(s);
    return s;
  }
  const colors = ["#59f2bf", "#ffac51", "#ca91ff", "#6fd3ff"],
    arrows = "→↓←↑";
  const ball = new T.SphereGeometry(0.5, 20, 14),
    drum = new T.CylinderGeometry(0.5, 0.5, 1, 24),
    hatTaper = new T.CylinderGeometry(0.38, 0.5, 1, 20),
    hatFlare = new T.CylinderGeometry(0.32, 0.5, 1, 20),
    hatCone = new T.CylinderGeometry(0, 0.5, 1, 20);
  function oval(x, y, z, w, h, d, c, shape = ball) {
    const m = box(x, y, z, w, h, d, c);
    m.geometry = shape;
    return m;
  }
  const dark = 0x17293e,
    ivory = 0xfff3d5,
    mint = 0x4affd3;
  let modelParent = group;
  function setModelParent(parent) {
    modelParent = parent;
  }
  return {
    geo,
    group,
    box,
    label,
    oval,
    ball,
    drum,
    hatTaper,
    hatFlare,
    hatCone,
    colors,
    arrows,
    dark,
    ivory,
    mint,
    setModelParent,
  };
}
