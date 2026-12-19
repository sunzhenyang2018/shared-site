import * as THREE from './vendor/three.module.min.js';

// All profiles are in millimetres in the instrument's front elevation.
function outline(x, y, curves) {
  const shape = new THREE.Shape();
  shape.moveTo(x, y);
  for (const p of curves) {
    if (p.length === 2) shape.lineTo(...p);
    else shape.bezierCurveTo(...p);
  }
  shape.closePath();
  return shape;
}

// Millimetres in the front elevation. The waist on the treble side sits lower.
const body = outline(0, 11, [
  [-58, 15, -93, 30, -124, 64],
  [-162, 104, -165, 154, -144, 198],
  [-129, 233, -107, 266, -99, 296],
  [-85, 342, -144, 394, -124, 469],
  [-116, 502, -99, 521, -85, 502],
  [-75, 490, -82, 437, -63, 420],
  [-51, 408, -32, 411, -20, 430],
  [20, 431], [21, 396],
  [21, 379, 22, 365, 43, 357],
  [73, 337, 100, 364, 104, 397],
  [108, 427, 121, 420, 130, 397],
  [144, 366, 128, 308, 112, 266],
  [95, 216, 123, 191, 158, 133],
  [191, 76, 160, 25, 117, 13],
  [85, 3, 47, 8, 0, 11]
]);

const guard = outline(-29, 385, [
  [-30, 338], [30, 338], [30, 352],
  [47, 330, 94, 332, 108, 389],
  [114, 419, 128, 396, 125, 366],
  [123, 310, 91, 269, 103, 215],
  [78, 212, 56, 202, 51, 177],
  [26, 187, -13, 198, -44, 194],
  [-79, 192, -84, 238, -69, 269],
  [-48, 314, -28, 331, -56, 387],
  [-67, 414, -39, 406, -29, 385]
]);

const plate = outline(52, 176, [
  [57, 201, 78, 211, 103, 214],
  [103, 190, 135, 158, 152, 120],
  [162, 97, 163, 74, 143, 80],
  [122, 83, 90, 146, 52, 176]
]);

const head = outline(-19, 930, [
  [-21, 943, -29, 942, -39, 946],
  [-50, 949, -50, 956, -48, 968],
  [-14, 1126], [-1, 1170, 63, 1148, 49, 1108],
  [47, 1093, 29, 1090, 23, 1077],
  [14, 1059, 41, 1009, 43, 985],
  [39, 977, 26, 980, 23, 957], [19, 930]
]);

// A small environment for the polished lacquer, machines and control plate.
// Window strips stay fixed in the room as the player moves around the bass.
function reflections() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const light = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [v, color] of [[0, '#646257'], [.38, '#272729'], [.46, '#5c5349'],
    [.52, '#1a1815'], [.57, '#a29e96'], [.67, '#3a3027'], [1, '#100e0c']]) {
    light.addColorStop(v, color);
  }
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#fff4d3';
  for (let i = 0; i < 4; i++) ctx.fillRect(242 + i * 22, 45, 19, 81);
  ctx.fillStyle = '#d2e4ff';
  ctx.fillRect(446, 61, 8, 92);
  ctx.fillRect(459, 61, 14, 92);
  ctx.fillRect(311, 36, 125, 8);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}

function maple(bounds, envMap, isHead) {
  const [x, y, w, h] = bounds;
  const canvas = document.createElement('canvas');
  canvas.width = isHead ? 512 : 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h,
    -x * canvas.width / w, (y + h) * canvas.height / h);
  ctx.fillStyle = isHead ? '#f2ab59' : '#f4b969';
  ctx.fillRect(x, -y - h, w, h);
  let seed = 849;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < w * 2; i++) {
    const u = x + random() * w, bend = Math.sin(u / 13) * 3;
    ctx.beginPath();
    ctx.moveTo(u, -y);
    ctx.bezierCurveTo(u + bend, -y - h * 0.45, u - bend, -y - h * 0.6, u, -y - h);
    ctx.lineWidth = 0.15 + random() ** 4 * 1.8;
    ctx.strokeStyle = random() > 0.43 ? 'rgba(130,60,8,.10)' : 'rgba(255,239,163,.23)';
    ctx.stroke();
  }
  if (isHead) {
    ctx.translate(32, -987);
    ctx.rotate(-1.69);
    ctx.fillStyle = '#42311c';
    ctx.font = 'bold italic 19px "Snell Roundhand", cursive';
    ctx.fillText('Fender', 0, 0, 51);
    ctx.font = 'bold 5px sans-serif';
    ctx.fillText('JAZZ BASS', 54, -1, 30);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: .41, envMap, envMapIntensity: .95 });
}

function slab(shape, z, depth, bevel, bounds) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: bevel > 3 ? 5 : 2, curveSegments: 9
  });
  geo.translate(0, 0, z + bevel);
  if (bounds) {
    const [x, y, w, h] = bounds;
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, (position.getX(i) - x) / w, (position.getY(i) - y) / h);
    }
  }
  return geo;
}

export function makeBass() {
  const bass = new THREE.Group();
  bass.name = 'Jazz Bass';
  const envMap = reflections();
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.43 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .62, envMap, envMapIntensity: 1.7 });
  const chrome = 0xe0e4e7, shadow = 0x505059, black = 0x211c1c, bone = 0xffedc7;
  // Batch static parts by finish so the four strings, twenty frets and hardware
  // render in two calls alongside the individually textured wood surfaces.
  const batches = new Map();
  function add(geometry, color, material = solid) {
    if (!batches.has(material)) batches.set(material, { position: [], normal: [], uv: [], color: [], index: [] });
    const batch = batches.get(material);
    const first = batch.position.length / 3;
    const { position, normal, uv } = geometry.attributes;
    const tint = new THREE.Color(color);
    for (let i = 0; i < position.count; i++) {
      batch.position.push(position.getX(i) / 1000, position.getY(i) / 1000, position.getZ(i) / 1000);
      batch.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (!material.vertexColors) batch.uv.push(uv.getX(i), uv.getY(i));
      else batch.color.push(tint.r, tint.g, tint.b);
    }
    const indices = geometry.index?.array;
    for (let i = 0; i < (indices?.length ?? position.count); i++) {
      batch.index.push(first + (indices ? indices[i] : i));
    }
  }
  function box(x, y, z, w, h, d, color, mat = solid) {
    add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, mat);
  }
  function disk(x, y, z, radius, height, color, mat = metal) {
    add(new THREE.CylinderGeometry(radius, radius, height, 16)
      .rotateX(Math.PI / 2).translate(x, y, z), color, mat);
  }
  function rod(a, b, radius, color = chrome) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const center = start.clone().lerp(end, 0.5);
    const geo = new THREE.CylinderGeometry(radius, radius, start.distanceTo(end), 8);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), end.sub(start).normalize()));
    add(geo.translate(center.x, center.y, center.z), color, metal);
  }
  function screw(x, y, z) {
    disk(x, y, z, 2.35, 1.1, chrome);
    box(x, y, z + 0.58, 3.4, 0.65, 0.2, shadow);
    box(x, y, z + 0.58, 0.65, 3.4, 0.2, shadow);
  }
  const lacquer = new THREE.MeshStandardMaterial({
    color: 0x101013, roughness: .16, envMap, envMapIntensity: 1.05
  });
  add(slab(body, -22, 44, 8), black, lacquer);
  // Three-ply pickguard. The wider white middle layer leaves a thin pinstripe.
  add(slab(guard, 22, 1, .4), black);
  add(slab(guard, 23, .9, .35).scale(1.024, 1.013, 1).translate(0, -3.8, 0), 0xf9f6eb);
  add(slab(guard, 23.9, 1.1, .38), 0x242529);
  for (const [x, y] of [[-48, 395], [-40, 332], [-60, 275], [-51, 216],
    [45, 185], [94, 219], [103, 280], [116, 338], [117, 386], [46, 347]]) {
    screw(x, y, 25);
  }

  // The 34-inch scale runs from the bridge saddles to a slim 38 mm nut.
  const bridge = 66, nut = bridge + 864;
  add(new THREE.CylinderGeometry(19, 31, 594, 20, 1, false, Math.PI / 2, Math.PI)
    .scale(1, 1, .72).translate(0, 633, 25), 0xe8a04e);
  const headBounds = [-55, 925, 113, 230];
  add(slab(head, 7, 17, 1.5, headBounds), bone, maple(headBounds, envMap, true));
  const board = outline(-31, 342, [
    [-19, nut], [19, nut], [31, 342],
    [31, 337, 29, 335, 24, 335], [-24, 335],
    [-29, 335, -31, 337, -31, 342]
  ]);
  const boardBounds = [-33, 333, 66, 600];
  add(slab(board, 24, 9.5, .6, boardBounds), bone, maple(boardBounds, envMap, false));
  // Reuse the instrument's contours for forgiving picking around narrow parts.
  const edges = [];
  for (const [shape, z] of [[body, .022], [board, .034], [head, .024]]) {
    const points = shape.getPoints(6).map(p => new THREE.Vector3(p.x / 1000, p.y / 1000, z));
    for (let i = 1; i < points.length; i++) edges.push([points[i - 1], points[i]]);
  }
  bass.userData.edgePoint = (ray, margin) => {
    const localRay = ray.clone().applyMatrix4(new THREE.Matrix4().copy(bass.matrixWorld).invert());
    const candidate = new THREE.Vector3(), closest = new THREE.Vector3();
    let best = margin * margin;
    for (const [a, b] of edges) {
      const distance = localRay.distanceSqToSegment(a, b, undefined, candidate);
      if (distance < best) {
        closest.copy(candidate);
        best = distance;
      }
    }
    return best < margin * margin ? bass.localToWorld(closest) : null;
  };
  box(0, nut, 34, 39, 4, 4, bone);
  let previous = nut;
  for (let i = 1; i <= 20; i++) {
    const y = bridge + (nut - bridge) * 2 ** (-i / 12);
    const w = 19 + (nut - y) * .0203;
    rod([-w, y, 33.6], [w, y, 33.6], 1.05);
    if ([3, 5, 7, 9, 12, 15, 17, 19].includes(i)) {
      for (const x of (i === 12 ? [-11, 11] : [0])) {
        disk(x, (y + previous) / 2, 33.57, 3.55, .2, 0x191611, solid);
      }
    }
    previous = y;
  }

  // Two straight single coils. Each string passes between a pair of pole pieces.
  for (const [y, halfWidth] of [[145, 45], [231, 43]]) {
    const cover = outline(-halfWidth, -8, [
      [-halfWidth, 8], [halfWidth, 8], [halfWidth, -8]
    ]);
    add(slab(cover, 22, 10.5, 1.8).translate(0, y, 0), 0x100f11);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        disk(s * 20, y + t * 9, 27, 5, 9, black, solid);
        screw(s * 20, y + t * 9, 31.5);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * (19 - (y - bridge) * 9 / (nut - bridge));
      for (const offset of [-4.4, 4.4]) disk(x + offset, y, 32.8, 2.65, 1.2, chrome);
    }
  }

  box(0, 64, 23, 84, 43, 2, chrome, metal);
  box(0, 44, 28, 84, 3.5, 10, chrome, metal);
  for (const s of [-1, 1]) box(s * 41, 65, 26, 2, 40, 6, chrome, metal);
  for (let i = 0; i < 5; i++) screw((i - 2) * 19, 50, 24.5);
  const key = outline(0, -4, [
    [-4, -4], [-4, -16, -17, -16, -17, -7],
    [-27, -8, -27, 9, -17, 7], [-17, 16, -4, 16, -4, 4], [0, 4]
  ]);
  for (let i = 0; i < 4; i++) {
    const bx = (i - 1.5) * 19, by = bridge - 3 + i * 1.6;
    const nx = (i - 1.5) * 10;
    const tx = -21 + i * 10, ty = 967 + i * 46;
    rod([bx - 9, by, 30.8], [bx + 9, by, 30.8], 6.75);
    rod([bx, 44, 28], [bx, by, 28], 1.7, shadow);
    for (const side of [-1, 1]) disk(bx + side * 5, by, 35.2, 1.3, 2, shadow);
    // Cloverleaf keys and inline winding posts.
    edges.push([new THREE.Vector3(tx, ty, 0).multiplyScalar(.001),
      new THREE.Vector3(tx - 56, ty + 13, 0).multiplyScalar(.001)]);
    disk(tx, ty, 4, 11, 9, shadow);
    rod([tx, ty, 1], [tx - 34, ty + 8, 1], 3.7);
    add(slab(key, 0, 2, .7).rotateZ(-.218).translate(tx - 33, ty + 7.5, 0), chrome, metal);
    disk(tx, ty, 25, 10, 2, shadow);
    disk(tx, ty, 26.4, 9, 1.4, chrome);
    disk(tx, ty, 31, 5.4, 10, chrome);
    box(tx, ty, 36.2, 9.6, 1.3, .6, shadow);
    const gauge = 1.32 - i * .24;
    rod([bx, 44, 31], [bx, by, 37.8], gauge);
    rod([bx, by, 37.8], [nx, nut + 2, 36.5], gauge);
    rod([nx, nut + 2, 36.5], [tx + 5, ty, 31], gauge);
  }
  disk(10, 1006, 34, 9.2, 2.6, chrome);
  screw(10, 1006, 35.4);

  // Curved chrome plate with volume, volume, tone and a recessed jack.
  add(slab(plate, 22, 2.8, 1), chrome, metal);
  for (const [x, y, radius] of [[80, 189, 11.6], [99, 160, 11.6], [119, 133, 9.4]]) {
    disk(x, y, 26, radius + 1, 2.4, shadow);
    disk(x, y, 33.2, radius, 13, 0x0e0f11, solid);
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9;
      disk(x + radius * Math.cos(a), y + radius * Math.sin(a), 33, .68, 11.5, 0x373639, solid);
    }
    disk(x, y, 39.8, radius - .9, 1, 0x18191b, solid);
    box(x - radius * .6, y, 40.4, radius * .66, 1.55, .3, bone);
  }
  disk(140, 103, 26, 8.5, 2.6, chrome);
  disk(140, 103, 27.8, 6.3, 2.6, shadow);
  disk(140, 103, 29.2, 3.6, .7, 0x060604, solid);
  screw(82, 203, 24.9);
  screw(148, 88, 24.9);
  rod([-97, 513, 0], [-97, 525, 0], 4);
  rod([0, 5, 0], [0, -5, 0], 4);

  for (const [material, batch] of batches) {
    const geometry = new THREE.BufferGeometry();
    for (const key of ['position', 'normal', 'uv', 'color']) {
      if (batch[key].length) geometry.setAttribute(key,
        new THREE.Float32BufferAttribute(batch[key], key === 'uv' ? 2 : 3));
    }
    geometry.setIndex(batch.index);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    bass.add(mesh);
  }
  return bass;
}
