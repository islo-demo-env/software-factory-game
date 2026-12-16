import * as T from "./three.module.js";

export function createCamera() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.1, 100),
    r = new T.WebGLRenderer({ antialias: true, alpha: true });
  document.body.append(r.domElement);
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  onresize = () => {
    cam.aspect = innerWidth / innerHeight;
    const distance = Math.max(16.5, 30 / cam.aspect + 2.8);
    cam.far = distance + 50;
    cam.position.set(0, distance * 0.72, distance * 0.694);
    cam.lookAt(0, 0, 0.15);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    r.setSize(innerWidth, innerHeight);
  };
  onresize();
  const sky = new T.HemisphereLight(0xffffff, 0xbac9ff, 2);
  scene.add(sky);
  let sun = new T.DirectionalLight(0xffedca, 2);
  sun.position.set(-4, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 });
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  return { scene, cam, r, sky, sun };
}
