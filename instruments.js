import * as THREE from './vendor/three.module.min.js';

// Dimensions on the panel drawings are in millimetres. All scene nodes use metres.
const mm = .001;
const halfTurn = Math.PI;
const quarterTurn = halfTurn / 2;
const finish = (color, roughness = .58, metalness = 0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});
const rubber = finish(0x121012, .84);
const graphite = finish(0x242326, .47);
const chrome = finish(0xd4d1c6, .28, .55);
const ivory = finish(0xffedd0, .35);
const orange = finish(0xd34a1b, .4);

function mount(parent, geometry, material, x, y, z) {
  geometry.scale(mm, mm, mm);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x * mm, y * mm, z * mm);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, material, w, h, d, x, y, z) {
  return mount(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

// A subassembly with +Z out of the panel, +X right and +Y towards the top.
function panel(parent, x, y, z, tilt = 0) {
  const group = new THREE.Group();
  group.position.set(x * mm, y * mm, z * mm);
  group.rotation.x = tilt - quarterTurn;
  parent.add(group);
  return group;
}

function disc(parent, material, x, y, z, r, height, base = r, sides = 20) {
  const geo = new THREE.CylinderGeometry(r, base, height, sides);
  geo.rotateX(quarterTurn);
  return mount(parent, geo, material, x, y, z);
}

function extrude(shape, depth, bevel) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelEnabled: true, bevelSegments: 2,
    bevelSize: bevel, bevelThickness: bevel, curveSegments: 3
  });
  return geo.translate(0, 0, bevel - depth / 2);
}

// Profile coordinates run from the back of the instrument to its front.
function sideProfile(points, width, bevel) {
  const outline = new THREE.Shape(points.map(([z,y]) => new THREE.Vector2(-z, y)));
  return extrude(outline, width, bevel).rotateY(quarterTurn);
}

function print(w, h, density, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = .5;
  draw(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = finish(0xffffff, .51, .13);
  mat.map = map;
  return mat;
}

function walnut() {
  const mat = print(300, 150, 2, ctx => {
    ctx.fillStyle = '#8b4925';
    ctx.fillRect(0, 0, 300, 150);
    for (let n = -35; n < 480; n++) {
      const seed = Math.sin(n * 457.38);
      const y = n * .34;
      ctx.strokeStyle = seed > 0 ? '#ffb25e4a' : '#330f0888';
      ctx.lineWidth = .28 + .48 * Math.abs(seed);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(75, y + 7 * Math.sin(y * .1), 215, y - 15 * Math.sin(y * .08) + seed * 2, 300, y);
      ctx.stroke();
    }
  });
  mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
  mat.roughness = .35;
  return mat;
}

function text(ctx, message, x, y, size, ink, style = 'bold') {
  ctx.fillStyle = ink;
  ctx.font = style + ' ' + size + 'px Arial, sans-serif';
  ctx.fillText(message, x, y);
}

function tickMarks(ctx, x, y, radius, ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ink;
  for (let i = 0; i <= 20; i++) {
    ctx.save();
    ctx.rotate((i - 10) * .24);
    const long = i % 2 === 0;
    ctx.fillRect(-.33, -radius - (long ? 3.7 : 2.1), .66, long ? 3 : 1.4);
    ctx.restore();
  }
  ctx.restore();
}

function knob(parent, x, y, angle, r, color = graphite) {
  disc(parent, rubber, x, y, .8, r + 1.5, 2);
  disc(parent, chrome, x, y, 2.3, r + .2, 1.3, r + 1);
  disc(parent, color, x, y, 9, r * .91, 12.5, r, 24);
  disc(parent, color, x, y, 15.8, r * .78, 1.2, r * .91);
  const mark = color === ivory ? graphite : ivory;
  const stripe = box(parent, mark, 1.6, r * .72, .65,
    x + Math.sin(angle) * r * .48, y + Math.cos(angle) * r * .48, 16.45);
  stripe.rotation.z = -angle;
}

function lamp(parent, x, y, on) {
  disc(parent, chrome, x, y, 1, 3.25, 2.1, 3.9);
  const led = finish(0x941411, .2);
  led.emissive.setHex(0xff2109);
  led.emissiveIntensity = on ? 2.4 : .035;
  return mount(parent, new THREE.SphereGeometry(2.7, 12, 8), led, x, y, 1.7);
}

const dials = [
  // panel x, y, label, angle from noon, radius
  [36, 57, 'RANGE', -.72, 11], [84, 57, 'WAVE', .5, 11],
  [36, 119, 'TUNE', .03, 11], [84, 119, 'WAVE', 1.4, 11],
  [225, 57, 'CUTOFF', .7, 13], [272, 57, 'RESONANCE', -1.4, 11],
  [225, 119, 'CONTOUR', -.5, 11],
  [330, 57, 'ATTACK', -1.86, 11], [373, 57, 'DECAY', .95, 11],
  [330, 119, 'SUSTAIN', .32, 11], [373, 119, 'RELEASE', -.61, 11],
  [438, 80, 'VOLUME', -.2, 13]
];

function mainPanel(root) {
  const tilt = Math.atan2(75, 144);
  const height = Math.hypot(144, 75);
  const board = panel(root, -239, 139, -145, tilt);
  const ink = '#eadbbc', dark = '#232123';
  const sliders = [134, 155, 176];
  const printwork = print(478, height, 4, ctx => {
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 478, height);
    ctx.strokeStyle = ink;
    for (const [x, w, title] of [[6,108,'OSCILLATORS'],[119,73,'MIXER'],[198,101,'FILTER'],[304,96,'ENVELOPE']]) {
      ctx.strokeRect(x, 10, w, 142);
      ctx.fillStyle = ink;
      ctx.fillRect(x, 10, w, 12);
      text(ctx, title, x + w / 2, 16.5, 7, dark);
    }
    for (const [x, y, name, , r] of dials) {
      text(ctx, name, x, y - 24, 5.2, ink);
      tickMarks(ctx, x, y, r + 2, ink);
    }
    text(ctx, 'TRACKING', 272, 95, 5.2, ink);
    text(ctx, '⅓', 263, 139, 5.5, ink);
    text(ctx, '⅔', 281, 139, 5.5, ink);
    for (const [i, x] of sliders.entries()) {
      text(ctx, ['OSC 1','OSC 2','NOISE'][i], x, 33, 5, ink);
      for (let j = 0; j <= 10; j++) ctx.fillRect(x - 5.5, 46 + j * 9, 11, .6);
      ctx.fillStyle = '#090809';
      ctx.fillRect(x - 2.5, 43, 5, 96);
    }
    text(ctx, 'LYRA', 438, 22, 19, ink, 'italic 900');
    ctx.fillStyle = '#f27238';
    ctx.fillRect(411, 32, 54, 2.5);
    text(ctx, 'MODEL L-2', 438, 42, 6.5, ink);
    text(ctx, 'POWER', 438, 117, 5.2, ink);
  });
  const face = mount(board, new THREE.PlaneGeometry(478, height), printwork, 239, -height / 2, .12);
  face.castShadow = false;
  for (const [x, y, name, angle, r] of dials) {
    knob(board, x, -y, angle, r, name === 'CUTOFF' ? ivory : graphite);
  }
  for (const [i, x] of sliders.entries()) {
    const y = -[61, 78, 116][i];
    box(board, rubber, 2.5, 93, 1, x, -91, .5);
    box(board, i === 2 ? orange : ivory, 15, 9, 9, x, y, 5);
    box(board, rubber, 15, 1.2, .6, x, y, 9.5);
  }
  for (const [x, y, material, tilt] of [[263,119,ivory,-.19],[281,119,orange,.19],[446,134,orange,-.19]]) {
    box(board, rubber, 15, 26, 3, x, -y, 1.5);
    box(board, material, 12, 20, 7, x, -y, 5).rotation.x = tilt;
  }
  lamp(board, 425, -134, true);
  for (const x of [10,468]) for (const y of [6,156]) {
    disc(board, chrome, x, -y, .6, 2, .9, 2.5);
    box(board, graphite, 3, .55, .4, x, -y, 1.1).rotation.z = x * y;
  }
}

const isSharp = index => [0,1,3,4,5].includes(index % 7);
function keyboard(root) {
  const pitch = 28.5;
  const halfWidth = (pitch - 2.8) / 2;
  const black = finish(0x151417, .28);
  const start = 237 - pitch * 14;
  for (let i = 0; i < 14; i++) {
    const x = start + (i + .5) * pitch;
    const midi = 60 + 12 * Math.floor(i / 7) + [0,2,4,5,7,9,11][i % 7];
    const left = isSharp(i - 1) ? -5.2 : -halfWidth;
    const right = isSharp(i) ? 5.2 : halfWidth;
    const outline = new THREE.Shape();
    outline.moveTo(-halfWidth, 0);
    outline.lineTo(halfWidth, 0);
    outline.lineTo(halfWidth, 56);
    outline.lineTo(right, 56);
    outline.lineTo(right, 143);
    outline.lineTo(left, 143);
    outline.lineTo(left, 56);
    outline.lineTo(-halfWidth, 56);
    outline.closePath();
    const keyShape = extrude(outline, 21, .85).rotateX(-quarterTurn);
    const key = mount(root, keyShape, ivory, x, 38, 137);
    key.userData = {key: i, midi, black: false};
    if (isSharp(i)) {
      const sharp = sideProfile([[-5,32], [78,32], [74,61], [-5,61]], 15.5, 1.2);
      const raised = mount(root, sharp, black, x + pitch / 2, 0, 0);
      raised.userData = {key: i, midi: midi + 1, black: true};
    }
  }
}

function performanceSection(root) {
  const plate = panel(root, -201, 50, 68);
  const mark = print(72, 140, 4, ctx => {
    ctx.fillStyle = '#242225';
    ctx.fillRect(0, 0, 72, 140);
    const ink = '#eadbbc';
    text(ctx, 'GLIDE', 36, 10, 5.2, ink);
    text(ctx, 'PITCH', 21, 54, 5.2, ink);
    text(ctx, 'MOD', 51, 54, 5.2, ink);
    ctx.strokeStyle = ink;
    ctx.strokeRect(5, 43, 62, 89);
  });
  box(plate, graphite, 72, 140, 24, 0, 0, -12);
  mount(plate, new THREE.PlaneGeometry(72, 140), mark, 0, 0, .1);
  knob(plate, 0, 43, -1.4, 8.5);
  for (const x of [-15,15]) {
    box(plate, rubber, 20, 62, 1.5, x, -22, 1);
    const wheel = new THREE.CylinderGeometry(28, 28, 14, 28).rotateZ(quarterTurn);
    mount(plate, wheel, graphite, x, -22, -14);
    for (let n = -5; n <= 5; n++) {
      const a = .174 * n;
      const rib = box(plate, rubber, 14, 2, 2, x, -22 + Math.sin(a) * 28, Math.cos(a) * 28 - 14);
      rib.rotation.x = -a;
    }
  }
}

// Bake stationary trim into one draw call per finish. Keys and LEDs stay addressable.
function pack(root) {
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse(object => {
    if (!object.isMesh || object === root.userData.led || 'key' in object.userData) return;
    const material = object.material;
    if (!batches.has(material)) batches.set(material, []);
    const source = object.geometry;
    const geo = source.index ? source.toNonIndexed() : source;
    batches.get(material).push(geo.applyMatrix4(object.matrixWorld));
  });
  const led = root.userData.led;
  if (led) root.attach(led);
  for (const obj of [...root.children]) {
    if (obj !== led && !('key' in obj.userData)) obj.removeFromParent();
  }
  for (const [material, shapes] of batches) {
    const combined = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const attrs = shapes.map(shape => shape.getAttribute(name));
      const buffer = new Float32Array(attrs.reduce((n, a) => n + a.array.length, 0));
      let offset = 0;
      for (const {array} of attrs) {
        buffer.set(array, offset);
        offset += array.length;
      }
      combined.setAttribute(name, new THREE.BufferAttribute(buffer, attrs[0].itemSize));
    }
    const mesh = new THREE.Mesh(combined, material);
    mesh.receiveShadow = mesh.castShadow = true;
    root.add(mesh);
  }
  return root;
}

export function makeSynth() {
  const root = new THREE.Group();
  root.name = 'Lyra L-2';
  const shell = sideProfile([
    [-148,7],[148,7],[148,36],[140,36],[140,27],[-8,27],
    [-8,62],[-1,62],[-1,63],[-145,138],[-148,138]
  ], 478, .65);
  mount(root, shell, rubber, 0, 0, 0);
  const wood = walnut();
  for (const side of [-1,1]) {
    const cheek = sideProfile([
      [-147,9],[147,9],[147,49],[144,52],[5,52],[-2,68],[-140,140],[-147,140]
    ], 16, 2.5);
    const {position, uv} = cheek.attributes;
    for (let n = 0; n < position.count; n++) {
      const x = position.getX(n);
      uv.setXY(n, (position.getZ(n) + x * .64) / 300, (position.getY(n) + x * .35) / 150);
    }
    mount(root, cheek, wood, side * 247, 0, 0);
    for (const z of [-117,117]) {
      mount(root, new THREE.CylinderGeometry(14, 12, 7, 12), rubber, side * 209, 3.5, z);
    }
  }
  box(root, graphite, 478, 5, 5, 0, 63, -2);
  box(root, graphite, 478, 4, 4, 0, 138, -147);
  box(root, graphite, 478, 4, 9, 0, 36, 145);
  mainPanel(root);
  performanceSection(root);
  keyboard(root);
  return pack(root);
}

function enclosure(w, d, h, radius, bevel) {
  const a = w / 2 - bevel, b = d / 2 - bevel, r = radius - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.quadraticCurveTo(a, -b, a, -b + r);
  shape.lineTo(a, b - r);
  shape.quadraticCurveTo(a, b, a - r, b);
  shape.lineTo(-a + r, b);
  shape.quadraticCurveTo(-a, b, -a, b - r);
  shape.lineTo(-a, -b + r);
  shape.quadraticCurveTo(-a, -b, -a + r, -b);
  return extrude(shape, h, bevel).rotateX(-quarterTurn);
}

export function makePedal(kind) {
  const root = new THREE.Group();
  const drive = kind === 'drive';
  const color = drive ? '#efa622' : '#2090ac';
  const ink = drive ? '#382625' : '#fff2d9';
  root.name = drive ? 'Overdrive' : 'Tape echo';
  const paint = finish(color, .42, .17);
  mount(root, enclosure(78,123,4,6,1), rubber, 0, 2, 0);
  mount(root, enclosure(80,125,33,6,2.5), paint, 0, 20.5, 0);
  const top = panel(root, 0, 37, 0);
  const printwork = print(72, 117, 6, ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 72, 117);
    text(ctx, drive ? 'GAIN' : 'TIME', 18, 8, 5, ink);
    text(ctx, 'LEVEL', 54, 8, 5, ink);
    tickMarks(ctx, 18, 28, 12, ink);
    tickMarks(ctx, 54, 28, 12, ink);
    ctx.fillStyle = ink;
    ctx.fillRect(3, 58, 66, 1);
    ctx.fillRect(3, 73, 66, 1);
    text(ctx, drive ? 'OVERDRIVE' : 'TAPE ECHO', 36, 66, 10, ink, 'italic 900');
  });
  printwork.roughness = paint.roughness;
  printwork.metalness = paint.metalness;
  mount(top, new THREE.PlaneGeometry(72, 117), printwork, 0, 0, .08);
  knob(top, -18, 30.5, drive ? .82 : -.93, 10);
  knob(top, 18, 30.5, drive ? -.31 : .4, 10);
  root.userData.led = lamp(top, 0, 9, false);
  disc(top, rubber, 0, -35, 1, 13, 1.7);
  disc(top, chrome, 0, -35, 2, 12, 1.8);
  disc(top, chrome, 0, -35, 4, 10.2, 4, 10.2, 6);
  disc(top, graphite, 0, -35, 6, 7.8, 1.5);
  disc(top, chrome, 0, -35, 10, 6.6, 8);
  disc(top, chrome, 0, -35, 15, 8.2, 3, 8.4);
  for (const side of [-1,1]) {
    for (const y of [-54,54]) {
      disc(top, chrome, side * 32, y, .7, 2.2, 1.2, 2.6);
      box(top, graphite, 3.4, .6, .45, side * 32, y, 1.35).rotation.z = y * side;
    }
    const socket = new THREE.Group();
    socket.position.set(.04 * side, .021, -.019);
    socket.rotation.y = quarterTurn * side;
    root.add(socket);
    disc(socket, chrome, 0, 0, 1.5, 7, 3, 7, 6);
    disc(socket, rubber, 0, 0, 3, 4, 1);
  }
  return pack(root);
}
