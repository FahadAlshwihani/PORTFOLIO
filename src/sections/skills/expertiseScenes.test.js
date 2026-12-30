import { Matrix4, Vector3 } from 'three';
import { createExpertiseAssets, createExpertiseScene } from './expertiseScenes';
import { frameCamera } from './dioramaKit';

const ids = ['web', 'backend', 'deployment', 'business'];

test.each(ids)('%s stays inside both card scissor aspects across mechanical and pointer travel', id => {
  const assets = createExpertiseAssets();
  const model = createExpertiseScene(id, assets);
  const geometry = new Matrix4(), transform = new Matrix4(), projection = new Matrix4(), p = new Vector3();
  let furthest = 0;
  try {
    for (const width of [235, 650]) {
      frameCamera(model.camera, model.bounds, width, 145);
      projection.multiplyMatrices(model.camera.projectionMatrix, model.camera.matrixWorldInverse);
      // Intentionally use different rotation/travel samples than the envelope.
      for (const [x, y] of [[-1,-1], [-.83,.74], [-1,1], [.69,.87], [1,-1], [1,1], [0,0]]) {
        for (const travel of [0,.12,.36,.62,.87,1]) for (const time of [.85,2.55,3.42,6.15,7.45,8.92]) {
          model.update(time, travel, x, y);
          model.scene.updateMatrixWorld(true);
          model.scene.traverseVisible(object => {
            if (!object.isMesh) return;
            const box = object.geometry.boundingBox;
            for (let i = 0; i < (object.isInstancedMesh ? object.count : 1); i++) {
              geometry.copy(object.matrixWorld);
              if (object.isInstancedMesh) { object.getMatrixAt(i, transform); geometry.multiply(transform); }
              geometry.premultiply(projection);
              for (const a of [box.min.x, box.max.x]) for (const b of [box.min.y, box.max.y]) for (const c of [box.min.z, box.max.z]) {
                p.set(a,b,c).applyMatrix4(geometry);
                furthest = Math.max(furthest, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
              }
            }
          });
        }
      }
    }
    expect(furthest).toBeLessThan(.98);
  } finally {
    model.dispose();
    assets.dispose();
  }
});
