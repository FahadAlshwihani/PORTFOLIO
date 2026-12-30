import { DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene } from 'three';
import { createExpertiseAssets, framingEnvelope, makeKit } from './dioramaKit';
import { backendModel, businessModel, deploymentModel, webModel } from './dioramaModels';

export { createExpertiseAssets };

const models = {
  web: [webModel, [2.8, 2.25, 9]],
  backend: [backendModel, [2.25, 4.4, 8]],
  deployment: [deploymentModel, [3.9, 2.65, 9]],
  business: [businessModel, [1.75, 5.25, 7.5]],
};

export function createExpertiseScene(id, assets) {
  const scene = new Scene();
  scene.add(new HemisphereLight(0xe5e9f7, 0x8c7e98, 1.85));
  for (const [color, intensity, position] of [
    [0xf5f5ff, 3.50, [-4, 7, 6]],
    [0xc6d0ea, 1.15, [4, 2, 5]],
    [0xcbb5fe, 2.35, [2, 4, -5]],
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
    root.rotation.set(y * .16, x * .24, 0);
    animate(open, t);
  }
  const bounds = framingEnvelope(root, camera, pose);
  pose(0, 0, 0, 0);
  return { scene, camera, bounds, dispose: kit.dispose, update: (t, amount, x, y) => pose(amount, x, y, t) };
}
