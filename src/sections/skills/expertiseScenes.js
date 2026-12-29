import {
  AmbientLight, BoxGeometry, CylinderGeometry, DirectionalLight, Group, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, OrthographicCamera, Scene, Vector3,
} from 'three';

// Model space: X across the diagram, Y vertical, Z toward the viewer.
export function createExpertiseAssets() {
  const geometries = { box: new BoxGeometry(), cylinder: new CylinderGeometry(0.5, 0.5, 1, 24) };
  const palette = { shell: 0x30233d, trim: 0x8066a2, plate: 0x49385e, ink: 0xb9a2df, signal: 0xe4d1ff };
  const materials = Object.fromEntries(Object.entries(palette).map(([key, color]) => [
    key, new MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.2,
      ...(key === 'signal' ? { emissive: 0x8b62c0, emissiveIntensity: 0.75 } : {}) }),
  ]));
  return { geometries, materials, dispose() {
    Object.values(geometries).forEach(g => g.dispose());
    Object.values(materials).forEach(m => m.dispose());
  } };
}

export function createExpertiseScene(id, { materials, geometries }) {
  const scene = new Scene();
  scene.add(new AmbientLight(0xe4d1ff, 2.1));
  const key = new DirectionalLight(0xf2e7ff, 2.5);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const camera = new OrthographicCamera(-4, 4, 1.6, -1.6, 0.1, 40);
  camera.position.set(2.4, 3, 9);
  camera.lookAt(0, 0, 0);
  const root = new Group();
  scene.add(root);
  const batches = new Map();
  const instances = [];
  const layers = [];
  const indicators = [];
  const routes = [];
  const matrix = new Object3D();
  const box = (parent, kind, x, y, z, w, h, d, angle = 0, shape = 'box') => {
    if (!batches.has(parent)) batches.set(parent, {});
    const batch = batches.get(parent);
    const k = kind + ':' + shape;
    if (!batch[k]) batch[k] = [];
    matrix.position.set(x, y, z);
    matrix.rotation.set(0, 0, angle);
    matrix.scale.set(w, h, d);
    matrix.updateMatrix();
    batch[k].push(matrix.matrix.clone());
  };
  const panel = (group, x, y, z, w, h) => {
    box(group, 'trim', x, y, z, w, h, .12);
    box(group, 'shell', x, y, z + .065, w - .08, h - .08, .07);
  };
  const signal = (x, y, z, size = .11) => {
    const mesh = new Mesh(geometries.box, materials.signal);
    mesh.scale.setScalar(size);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  };
  const wire = (points, phase = 0, reverse = false) => {
    const nodes = points.map(v => new Vector3(...v));
    const lengths = [];
    let total = 0;
    nodes.forEach((a, index) => {
      const b = nodes[index + 1];
      if (!b) return;
      const length = a.distanceTo(b);
      const rail = new Mesh(geometries.box, materials.trim);
      rail.position.lerpVectors(a, b, .5);
      rail.scale.set(.035, .035, length);
      rail.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3().subVectors(b, a).normalize());
      root.add(rail);
      lengths.push(length);
      total += length;
    });
    routes.push({ nodes, lengths, total, phase, reverse, packet: signal(...points[0]) });
  };
  const light = (x, y, z, phase) => indicators.push({ mesh: signal(x, y, z, .1), phase });

  if (id === 'web') {
    const browser = new Group();
    const interfaceLayer = new Group();
    root.add(browser, interfaceLayer);
    layers.push(browser, interfaceLayer);
    panel(browser, -.73, .05, -.18, 3.34, 2.06);
    box(browser, 'plate', -.73, .78, -.054, 3.19, .41, .04);
    for (let i = 0; i < 3; i++) box(browser, 'ink', -2.17 + .14 * i, .79, -.017, .065, .065, .02);
    box(browser, 'ink', -.57, .78, -.018, 1.5, .064, .02);
    box(browser, 'plate', -1.95, -.1, -.052, .53, 1.34, .04);
    for (let i = 0; i < 4; i++) box(browser, 'trim', -1.95, .32 - .22 * i, -.02, .3, .044, .02);
    panel(interfaceLayer, -.18, -.15, .64, 1.76, 1.14);
    box(interfaceLayer, 'plate', -.57, -.16, .77, .62, .76, .06);
    for (let i = 0; i < 3; i++) box(interfaceLayer, 'ink', .22, .13 - i * .21, .78, .59 - i * .1, .06, .03);
    panel(root, 1.81, .03, -.45, 1.5, 1.43);
    for (let i = 0; i < 4; i++) box(root, i % 2 ? 'ink' : 'plate', 1.81, .44 - .24 * i, -.3, 1.12, .09, .028);
    wire([[.45, -.63, -.28], [.92, -.63, -.28], [1.15, -.35, -.28], [1.42, -.35, -.28]]);
  } else if (id === 'backend') {
    for (const y of [-.48, .48]) {
      panel(root, -2.02, y, -.1, 1.14, .54);
      box(root, 'ink', -2.06, y, .04, .65, .065, .03);
      wire([[-1.48, y, 0], [-1.13, y, 0], [-.8, 0, 0], [-.57, 0, 0]], y > 0 ? .52 : 0, y > 0);
    }
    box(root, 'trim', 0, 0, 0, 1.16, 1.26, 1.02);
    panel(root, 0, 0, .51, 1.01, 1.03);
    for (const x of [-.23, 0, .23]) light(x, 0, .65, .6 + x);
    wire([[.55, 0, 0], [1.06, 0, 0], [1.46, 0, 0]], .78);
    box(root, 'shell', 1.88, 0, 0, 1.34, 1.68, 1.34, 0, 'cylinder');
    for (let i = 0; i < 4; i++) box(root, i === 3 ? 'ink' : 'trim', 1.88, -.78 + i * .54, 0, 1.41, .12, 1.41, 0, 'cylinder');
  } else if (id === 'deployment') {
    box(root, 'trim', 0, 0, 0, 1.72, 2.32, 1.22);
    for (let i = 0; i < 4; i++) {
      const y = .78 - i * .51;
      panel(root, 0, y, .62, 1.54, .42);
      for (let j = 0; j < 6; j++) box(root, 'trim', -.55 + j * .13, y, .77, .032, .15, .026);
      light(.48, y, .78, i * .21);
      light(.61, y, .78, i * .21 + .16);
    }
    for (const x of [-1.93, 1.93]) {
      panel(root, x, -.75, .05, .85, .47);
      for (let i = -1; i <= 1; i++) box(root, 'ink', x + i * .18, -.75, .2, .068, .068, .035);
      wire([[x, -.75, -.15], [x * .73, -.75, -.15], [x * .52, -.33, -.15], [x * .4, -.33, -.15]], x < 0 ? 0 : .5);
    }
  } else {
    panel(root, -2.03, 0, 0, .9, .88);
    for (let i = 0; i < 3; i++) box(root, 'ink', -2.03, .2 - i * .18, .13, .5 - i * .08, .062, .04);
    box(root, 'trim', 0, 0, 0, .99, .99, .24, Math.PI / 4);
    box(root, 'plate', 0, 0, .13, .8, .8, .13, Math.PI / 4);
    light(0, 0, .24, .4);
    wire([[-1.57, 0, 0], [-.69, 0, 0]], 0);
    for (const y of [-.62, .62]) {
      wire([[.63, 0, 0], [1.02, 0, 0], [1.39, y, 0], [1.64, y, 0]], y > 0 ? .66 : .35);
      panel(root, 2.06, y, 0, .91, .71);
      box(root, 'ink', 1.97, y - .03, .16, .21, .06, .04, -.75);
      box(root, 'ink', 2.11, y + .025, .16, .33, .06, .04, .79);
      light(2.36, y + .18, .17, y > 0 ? .82 : .52);
    }
  }
  for (const [group, batchesByMaterial] of batches) {
    for (const [k, transforms] of Object.entries(batchesByMaterial)) {
      const [kind, shape] = k.split(':');
      const mesh = new InstancedMesh(geometries[shape], materials[kind], transforms.length);
      transforms.forEach((m, index) => mesh.setMatrixAt(index, m));
      group.add(mesh);
      instances.push(mesh);
    }
  }

  return { scene, camera, dispose: () => instances.forEach(mesh => mesh.dispose()), update(t, strength, x, y) {
    root.rotation.set(y * .105, x * .19, 0);
    root.position.y = Math.sin(t * 1.9) * strength * .085;
    if (layers.length) {
      layers[0].position.set(-strength * .15, strength * .095, 0);
      layers[1].position.set(strength * .18, -strength * .2, strength * .38);
    }
    for (const { mesh, phase } of indicators) {
      const step = (t * .85 + 1 - phase) % 1;
      mesh.scale.setScalar(.086 + strength * .09 * Math.max(0, 1 - step * 5));
    }
    for (const { packet, nodes, lengths, total, phase, reverse } of routes) {
      packet.visible = strength > .02;
      const progress = (t * .76 + phase) % 1;
      let distance = (reverse ? 1 - progress : progress) * total;
      let i = 0;
      while (i < lengths.length - 1 && distance > lengths[i]) distance -= lengths[i++];
      packet.position.lerpVectors(nodes[i], nodes[i + 1], distance / lengths[i]);
      packet.scale.setScalar(.105 * strength);
    }
  } };
}
