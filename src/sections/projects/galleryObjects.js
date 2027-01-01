import {
  CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshMatcapMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Pixel rectangles in the approved 1280 × 720 previews. Relief panels sample
// the same texture as the main surface, with no reconstructed UI or text.
const compositions = {
  aarc: { kind: 'stand', face: [106, 55, 1136, 604], lift: [243, 145, 363, 460], yaw: -.39 },
  'shahm-law': { kind: 'folio', yaw: .38 },
  'dorina-pro': { kind: 'float', lift: [306, 145, 665, 525], yaw: -.42 },
  kneeguide: { kind: 'float', lift: [326, 195, 403, 279], yaw: .21 },
  tripsplit: { kind: 'ledger', face: [326, 133, 628, 496], lift: [470, 218, 342, 396], yaw: -.33 },
  'student-results': { kind: 'float', yaw: -.18 },
  terhal: { kind: 'folio', yaw: .19 },
  oqol: { kind: 'float', yaw: -.22 },
  codeduo: { kind: 'stand', yaw: .24 },
  social: { kind: 'float', face: [129, 132, 1022, 480], lift: [478, 165, 318, 415], yaw: -.3 },
};

// A small view-normal lighting lookup for the metal only. Broad light strips
// roll across the bevels as the model turns, without a PBR environment pass.
function metalMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const light = ctx.createLinearGradient(12, 0, 92, 138);
  ['#766589', '#e2dce7', '#686271', '#292631', '#a498aa', '#fffaff',
    '#776e80', '#3e394a', '#18151e', '#988aa9', '#483c5d'].forEach((color, i) =>
    light.addColorStop(i / 10, color));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 128, 128);
  const rim = ctx.createRadialGradient(64, 64, 32, 64, 64, 64);
  rim.addColorStop(0, 'transparent');
  rim.addColorStop(.85, '#b195ff50');
  rim.addColorStop(1, '#dbcaff');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function shadowMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  // Draw only the blurred shadow into the map. The caster stays outside.
  ctx.shadowColor = 'black';
  ctx.shadowOffsetX = 160;
  ctx.shadowBlur = 21;
  ctx.fillRect(-142, 18, 92, 92);
  return new CanvasTexture(canvas);
}

export function createGalleryKit() {
  const metal = metalMap();
  const shadow = shadowMap();
  const shell = new RoundedBoxGeometry(1, 1, .1, 2, .018);
  const plane = new PlaneGeometry();
  const alloy = new MeshMatcapMaterial({ matcap: metal });
  const graphite = new MeshMatcapMaterial({ color: 0x605b69, matcap: metal });
  const shade = new MeshBasicMaterial({ map: shadow, transparent: true, opacity: .34, depthWrite: false });
  const camera = new PerspectiveCamera(24, 1, .1, 30);

  function createObject(slug, image) {
    const { kind, face = [128, 86, 1024, 545], lift, yaw } = compositions[slug];
    const crop = ['shahm-law', 'dorina-pro'].includes(slug) ? [0, 0, 1280, 720] : face;
    const scene = new Scene();
    const body = new Group();
    scene.add(body);
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 2;
    texture.needsUpdate = true;
    const print = new MeshBasicMaterial({ map: texture, toneMapped: false });
    const faces = [];

    function block(parent, material, w, h, d, x, y, z) {
      const mesh = new Mesh(shell, material);
      mesh.scale.set(w, h, d / .1);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }
    function screen(parent, rect, w, h, depth, cutout) {
      const [x, y, width, height] = rect;
      // Leave a physical recess behind raised artwork instead of printing
      // the same controls twice when the camera can see around the panel.
      const columns = cutout ? [x, cutout[0], cutout[0] + cutout[2], x + width] : [x, x + width];
      const rows = cutout ? [y, cutout[1], cutout[1] + cutout[3], y + height] : [y, y + height];
      const geometry = new PlaneGeometry(w, h, columns.length - 1, rows.length - 1);
      const { position, uv } = geometry.attributes;
      rows.forEach((v, row) => columns.forEach((u, column) => {
        const i = row * columns.length + column;
        position.setXYZ(i, w * ((u - x) / width - .5), h * (.5 - (v - y) / height), 0);
        uv.setXY(i, u / image.naturalWidth, 1 - v / image.naturalHeight);
      }));
      if (cutout) {
        const indices = Array.from(geometry.index.array);
        indices.splice(4 * 6, 6); // middle quad in the 3 × 3 grid
        geometry.setIndex(indices);
      }
      faces.push(geometry);
      const mesh = new Mesh(geometry, print);
      mesh.position.z = depth;
      parent.add(mesh);
    }
    function contact(parent, w, h, x, y, z) {
      const mesh = new Mesh(plane, shade);
      mesh.scale.set(w, h, 1);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    const stand = kind === 'stand';
    const w = stand ? 4.95 : kind === 'ledger' ? 4.05 : 5.15;
    const h = w * crop[3] / crop[2];
    const display = new Group();
    body.add(display);
    display.position.y = stand ? .26 : .03;
    display.rotation.x = stand ? -.07 : -.16;
    block(display, alloy, w + .09, h + .09, .095, 0, 0, -.06);
    block(display, graphite, w + .058, h + .058, .045, 0, 0, -.016);
    screen(display, crop, w, h, .009, lift);

    if (stand) {
      block(body, graphite, .56, .9, .12, 0, -1.31, -.21).rotation.x = -.24;
      block(body, alloy, .49, .86, .11, 0, -1.32, -.19).rotation.x = -.24;
      block(body, graphite, 1.79, .055, .94, 0, -1.78, -.1);
      block(body, alloy, 1.82, .046, .97, 0, -1.74, -.1);
      contact(body, 2.99, 1.74, 0, -1.82, -.12).rotation.x = -Math.PI / 2;
    } else if (kind === 'folio' || kind === 'ledger') {
      // A second solid plate catches the key behind the editorial surface.
      const back = block(display, graphite, w + .16, h + .13, .09, -.04, -.05, -.32);
      back.rotation.z = kind === 'ledger' ? .09 : -.067;
      block(display, alloy, w - .1, .035, .19, 0, -h / 2 - .14, -.21).rotation.z = back.rotation.z;
    }
    let panel;
    if (lift) {
      panel = new Group();
      display.add(panel);
      const pw = w * lift[2] / crop[2];
      const ph = h * lift[3] / crop[3];
      const x = w * ((lift[0] + lift[2] / 2 - crop[0]) / crop[2] - .5);
      const y = h * (.5 - (lift[1] + lift[3] / 2 - crop[1]) / crop[3]);
      panel.position.set(x, y, .65);
      panel.scale.setScalar(stand ? 1.115 : 1.055);
      block(panel, alloy, pw + .045, ph + .045, .07, 0, 0, -.036);
      screen(panel, lift, pw, ph, .002);
      contact(display, pw * 1.62, ph * 1.6, x + .03, y - .045, .016);
    }

    return {
      draw(renderer, aspect, x, y, engage) {
        camera.aspect = aspect;
        camera.position.set(0, .85, Math.max(9.65, 6.38 / aspect / .425));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        body.rotation.set(-y * .095, yaw * (1 - engage * .6) + x * .28, stand ? 0 : -yaw * .19 + x * .04, 'YXZ');
        body.position.y = engage * .055;
        if (panel) {
          panel.position.z = .65 + engage * .36;
          panel.rotation.set(y * .06, -yaw * .53 - x * .15, 0);
        }
        renderer.render(scene, camera);
      },
      dispose() {
        faces.forEach(face => face.dispose());
        print.dispose();
        texture.dispose();
      }
    };
  }

  return {
    createObject,
    dispose() {
      [metal, shadow, shell, plane, alloy, graphite, shade].forEach(asset => asset.dispose());
    }
  };
}
