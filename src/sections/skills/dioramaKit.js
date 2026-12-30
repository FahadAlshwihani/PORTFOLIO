import {
  Box3, BoxGeometry, CatmullRomCurve3, CurvePath, CylinderGeometry, Group, InstancedMesh, LineCurve3,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, TubeGeometry, Vector3,
} from 'three';

// A low-segment bevel with true planar faces, unlike rounded UI boxes.
function bevelBox() {
  const geometry = new BoxGeometry(1, 1, 1, 3, 3, 3);
  const { position, normal } = geometry.attributes;
  const p = new Vector3(), core = new Vector3(), edge = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).multiplyScalar(3);
    for (const axis of ['x', 'y', 'z']) p[axis] = Math.abs(p[axis]) > 1.1 ? Math.sign(p[axis]) * .5 : Math.sign(p[axis]) * .433;
    core.copy(p).clampScalar(-.417, .417);
    edge.subVectors(p, core).normalize();
    p.copy(core).addScaledVector(edge, .083);
    position.setXYZ(i, p.x, p.y, p.z);
    normal.setXYZ(i, edge.x, edge.y, edge.z);
  }
  return geometry;
}

export function createExpertiseAssets() {
  const geometries = {
    box: new BoxGeometry(), bevel: bevelBox(), disk: new CylinderGeometry(.5, .5, 1, 28),
    cap: new CylinderGeometry(.44, .5, 1, 28), pin: new CylinderGeometry(.5, .5, 1, 10),
  };
  const metals = {
    graphite: [0x41444d, .36, .35], satin: [0x23252c, .53, .21], rail: [0x9298a8, .34, .50],
    chamfer: [0x595f71, .34, .43], aluminum: [0xc1c8d3, .31, .48], black: [0x101116, .67, .1],
    board: [0x343743, .59, .25], lavender: [0xb19ddb, .42, .24], trace: [0x937eb1, .40, .31],
    copper: [0xbf9c73, .39, .42], screen: [0x191c2b, .35, .18], tile: [0x404861, .48, .16],
  };
  const materials = Object.fromEntries(Object.entries(metals).map(([name, [color, roughness, metalness]]) => [
    name, new MeshStandardMaterial({ color, roughness, metalness }),
  ]));
  Object.assign(materials, {
    glass: new MeshStandardMaterial({ color: 0x969fc3, roughness: .21, metalness: .22, opacity: .15, transparent: true, depthWrite: false }),
    pixel: new MeshBasicMaterial({ color: 0xb8a5db }), dim: new MeshBasicMaterial({ color: 0x6e668f }),
    white: new MeshBasicMaterial({ color: 0xe6d7ff }), green: new MeshBasicMaterial({ color: 0x9ad8a2 }),
    contact: new MeshBasicMaterial({ color: 0x101116, opacity: .30, transparent: true, depthWrite: false }),
  });
  return { geometries, materials, dispose() {
    Object.values(geometries).forEach(g => g.dispose());
    Object.values(materials).forEach(m => m.dispose());
  } };
}

// Batch rigid detail per moving assembly and material. Only mechanically
// independent parts get their own groups, not every vent, pixel or screw.
export function makeKit(root, { geometries, materials }) {
  const batches = new Map(), disposable = [], transform = new Object3D(), moving = new Set([root]);
  const group = (parent = root, x = 0, y = 0, z = 0) => {
    const child = new Group();
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };
  function part(parent, kind, x, y, z, w, h, d, rz = 0, shape = 'box', rx = 0) {
    if (!batches.has(parent)) batches.set(parent, new Map());
    const variants = batches.get(parent), key = `${kind}:${shape}`;
    if (!variants.has(key)) variants.set(key, []);
    transform.position.set(x, y, z);
    transform.rotation.set(rx, 0, rz);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    variants.get(key).push(transform.matrix.clone());
  }
  const bevel = (p, m, x, y, z, w, h, d, rz) => part(p, m, x, y, z, w, h, d, rz, 'bevel');
  const cylinder = (p, m, x, y, z, w, h, d = w, shape = 'disk', rx = 0) => part(p, m, x, y, z, w, h, d, 0, shape, rx);
  const screw = (p, x, y, z) => cylinder(p, 'rail', x, y, z, .046, .018, .046, 'pin', Math.PI / 2);
  const lamp = (p, color, x, y, z, size = .045) => {
    const mesh = new Mesh(geometries.box, materials[color]);
    mesh.position.set(x, y, z);
    mesh.scale.set(size, size, size * .55);
    p.add(mesh);
    return mesh;
  };
  const cable = (p, points, color = 'trace', radius = .019) => {
    const curve = new CatmullRomCurve3(points.map(v => new Vector3(...v)));
    const geometry = new TubeGeometry(curve, Math.max(8, points.length * 4), radius, 5, false);
    p.add(new Mesh(geometry, materials[color]));
    disposable.push(geometry);
    return curve;
  };
  function packet(curve, color = 'white', parent = root, token = false) {
    const mesh = lamp(parent, color, 0, 0, 0, .085), target = new Vector3();
    mesh.scale.set(...(token ? [.20,.068,.24] : [.065,.065,.145]));
    curve.getLengths();
    return (p, visible = true) => {
      mesh.visible = visible;
      if (!visible) return;
      // CurvePath may return a new point; its segment curves do not accept the output argument.
      const point = token ? curve.getPoint(p) : curve.getPointAt(p, mesh.position);
      if (point !== mesh.position) mesh.position.copy(point);
      const tangent = token ? curve.getTangent(p, target) : curve.getTangentAt(p, target);
      if (token) mesh.rotation.y = Math.atan2(tangent.x,tangent.z);
      else mesh.lookAt(parent.localToWorld(target.copy(tangent).add(mesh.position)));
    };
  }
  // An inset channel with metal lips and an indexed token, on the same
  // coordinates: the work item can never cut across the machine housings.
  function track(parent, points, rim = 'rail') {
    const path = new CurvePath();
    for (let i=1; i<points.length; i++) {
      const [x,z] = points[i-1], [u,v] = points[i];
      const length = Math.hypot(u-x,v-z);
      const node = group(parent,(x+u)/2,-.61,(z+v)/2);
      node.rotation.y = Math.atan2(u-x,v-z);
      part(node,'black',0,0,0,.28,.075,length+.09);
      for (const side of [-1,1]) part(node,rim,side*.152,.046,0,.038,.042,length+.09);
      for (let j=.12; j<length; j+=.17) part(node,'graphite',0,.05,j-length/2,.20,.018,.026);
      path.add(new LineCurve3(new Vector3(x,-.495,z),new Vector3(u,-.495,v)));
    }
    return path;
  }
  // A miniature chassis is more legible with feet, a gasket seam and a lip.
  function plinth(p, x, y, z, w, d) {
    bevel(p, 'graphite', x, y, z, w, .17, d);
    bevel(p, 'chamfer', x, y + .10, z, w - .06, .07, d - .06);
    for (const u of [-1, 1]) for (const v of [-1, 1]) bevel(p, 'black', x + u * (w / 2 - .17), y - .12, z + v * (d / 2 - .14), .21, .09, .19);
    part(p,'contact',x,y-.138,z,w*.91,.012,d*.88);
  }
  function finish() {
    const assemblies = new Map(), relative = new Matrix4(), chain = new Matrix4();
    root.updateMatrixWorld(true);
    for (const [parent, variants] of batches) {
      let assembly = parent;
      while (!moving.has(assembly)) assembly = assembly.parent;
      if (!assemblies.has(assembly)) assemblies.set(assembly, new Map());
      const combined = assemblies.get(assembly);
      chain.copy(assembly.matrixWorld).invert().multiply(parent.matrixWorld);
      for (const [key, transforms] of variants) {
        if (!combined.has(key)) combined.set(key, []);
        const dst = combined.get(key);
        for (const m of transforms) dst.push(relative.multiplyMatrices(chain, m).clone());
      }
    }
    for (const [parent, variants] of assemblies) for (const [key, transforms] of variants) {
      const [color, shape] = key.split(':');
      const mesh = new InstancedMesh(geometries[shape], materials[color], transforms.length);
      transforms.forEach((m, index) => mesh.setMatrixAt(index, m));
      mesh.computeBoundingBox();
      parent.add(mesh);
      disposable.push(mesh);
    }
    batches.clear();
  }
  return { group, part, bevel, cylinder, screw, lamp, cable, packet, track, plinth, finish,
    moving: (...parts) => parts.forEach(p => moving.add(p)), dispose: () => disposable.forEach(r => r.dispose()) };
}

const angles = [-1, -.5, 0, .5, 1];
const corner = new Vector3(), instance = new Matrix4(), world = new Matrix4();

// Gather real per-mesh bounds in the camera plane throughout mechanical travel
// and the supported viewing angles. Work in CSS/aspect space, not framebuffer
// pixels. Extra conservative margin covers sampling gaps and status packets.
export function framingEnvelope(root, camera, pose) {
  const depths = [];
  for (const open of [0, .25, .5, .75, 1]) for (const time of [0, 2.8, 7.7]) {
    pose(open, 0, 0, time);
    root.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);
    const points = [];
    root.traverse(object => {
      if (!object.isMesh) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      if (object.isInstancedMesh) {
        // Disjoint pieces can share a material batch. Its aggregate AABB
        // includes empty corners that the camera need not reserve room for.
        for (let i = 0; i < object.count; i++) {
          object.getMatrixAt(i, instance);
          world.multiplyMatrices(object.matrixWorld, instance);
          addCorners(object.geometry.boundingBox, world, points);
        }
      } else {
        addCorners(object.geometry.boundingBox, object.matrixWorld, points);
      }
    });
    depths.push(points);
  }
  const projected = new Box3();
  camera.updateMatrixWorld();
  for (const x of angles) for (const y of angles) {
    pose(0, x, y, 0);
    root.updateMatrix();
    for (const corners of depths) for (const p of corners) {
      projected.expandByPoint(corner.copy(p).applyMatrix4(root.matrix).applyMatrix4(camera.matrixWorldInverse));
    }
  }
  const { min, max } = projected;
  return { x: (max.x + min.x) / 2, y: (max.y + min.y) / 2, width: max.x - min.x, height: max.y - min.y };
}

function addCorners(box, matrix, points) {
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    points.push(new Vector3(x, y, z).applyMatrix4(matrix));
  }
}

export function frameCamera(camera, bounds, width, height) {
  const aspect = width / height;
  // 4% inset on each limiting edge covers unsampled hinge/angle intervals.
  const half = Math.max(bounds.height, bounds.width / aspect) / 1.84;
  camera.left = bounds.x - half * aspect;
  camera.right = bounds.x + half * aspect;
  camera.bottom = bounds.y - half;
  camera.top = bounds.y + half;
  camera.updateProjectionMatrix();
}
