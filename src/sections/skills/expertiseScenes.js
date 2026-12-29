import { DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene } from 'three';
import { createExpertiseAssets, framingEnvelope, makeKit } from './dioramaKit';
import { backendModel, businessModel, deploymentModel, webModel } from './dioramaModels';

export { createExpertiseAssets };

const models = {
  web: [webModel, [3.4, 2.8, 9]],
  backend: [backendModel, [2.65, 4.85, 8]],
  deployment: [deploymentModel, [3.65, 2.9, 9]],
  business: [businessModel, [2.2, 5.65, 7.5]],
};

export function createExpertiseScene(id, assets) {
  const scene = new Scene();
  scene.add(new HemisphereLight(0xcdd1e5, 0x827697, 1.6));
  for (const [color, intensity, position] of [
    [0xf1f3ff, 3.15, [-4, 7, 6]],
    [0xb2bdde, .95, [4, 2, 5]],
    [0xbda1fa, 2.25, [2, 4, -5]],
  ]) {
    const light = new DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }
  const root = new Group();
  scene.add(root);
  const [build, eye] = models[id];
  const camera = new OrthographicCamera(-4, 4, 2, -2, .1, 30);
  camera.position.set(...eye);
  camera.lookAt(0, 0, 0);
  const kit = makeKit(root, assets);
  const animate = build(root, kit);
  kit.finish();
  function pose(open, x, y, t) {
    root.rotation.set(y * .20, x * .275, 0);
    animate(open, t);
  }
  const bounds = framingEnvelope(root, camera, pose);
  pose(0, 0, 0, 0);
  return { scene, camera, bounds, dispose: kit.dispose, update: (t, amount, x, y) => pose(amount, x, y, t) };
}
