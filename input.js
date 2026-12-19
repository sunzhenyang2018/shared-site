import * as THREE from './vendor/three.module.min.js';

// Dimensions are in millimetres until the vertices enter a shared buffer.
// All plastics, legends and recesses on each device share one draw call.
class Shell {
  positions = [];
  colors = [];
  uvs = [];
  indices = [];

  vertex(x, y, z, color, u = 0.01, v = 0.99) {
    this.positions.push(x * .001, y * .001, z * .001);
    this.colors.push(color.r, color.g, color.b);
    this.uvs.push(u, v);
    return this.positions.length / 3 - 1;
  }

  // Loft successive rounded rectangles. Rows are [height, width, depth,
  // corner radius, color]. A sloping datum keeps the keybed and keys aligned.
  loft(x, z, slope, rows, tile, steps = 3) {
    const count = (steps + 1) * 4;
    const bottom = this.positions.length / 3;
    const top = bottom + (rows.length - 1) * count;
    const point = (dx, dy, dz, color, incline = slope) => {
      const u = tile ? (tile.index % 16 + .5 + dx / tile.w) / 16 : .01;
      const v = tile ? 1 - (Math.floor(tile.index / 16) + .5 + dz / tile.d) / 8 : .99;
      return this.vertex(x + dx, dy + incline * dz, z + dz, color, u, v);
    };
    rows.forEach(([y, w, d, r, paint, incline], layer) => {
      const color = new THREE.Color(paint);
      const start = bottom + layer * count;
      for (let corner = 0; corner < 4; corner++) {
        const cx = (corner === 0 || corner === 3 ? -1 : 1) * (w / 2 - r);
        const cz = (corner < 2 ? -1 : 1) * (d / 2 - r);
        for (let j = 0; j <= steps; j++) {
          const angle = (corner + 2 + j / steps) * Math.PI / 2;
          const i = point(cx + r * Math.cos(angle), y, cz + r * Math.sin(angle), color, incline);
          if (layer) {
            const k = start + (i + 1 - start) % count;
            this.indices.push(i - count, i, k, i - count, k, k - count);
          }
        }
      }
    });
    const base = point(0, rows[0][0], 0, new THREE.Color(rows[0][4]));
    const last = rows[rows.length - 1];
    const cap = point(0, last[0], 0, new THREE.Color(last[4]));
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      this.indices.push(base, bottom + i, bottom + j, cap, top + j, top + i);
    }
  }

  finish(name, map = null) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const group = new THREE.Group();
    group.name = name;
    const plastic = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .65 });
    const mesh = new THREE.Mesh(geometry, plastic);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return group;
  }
}

function makeLegends() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  let index = 0; // tile zero is plain white for the chassis
  function label(text, w, d, options = {}) {
    if (!text) return;
    index++;
    ctx.save();
    ctx.translate((index % 16) * 128 + 64, Math.floor(index / 16) * 128 + 64);
    ctx.scale(128 / w, 128 / d);
    ctx.fillStyle = '#292623';
    const lines = text.split('|');
    const centered = options.center || /^[←→↑↓]$/.test(text);
    ctx.textAlign = centered ? 'center' : 'left';
    lines.forEach((line, i) => {
      const size = options.size || (line.length === 1 ? 4.6 : 3.4);
      ctx.font = `bold ${size}px Arial, sans-serif`;
      const dy = centered ? 0 : lines.length === 2 ? (i ? 2.7 : -2.7) : -2.1;
      ctx.fillText(line, centered ? 0 : 3.35 - w / 2, dy, w - 6.6);
    });
    ctx.restore();
    return { index, w, d };
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { label, map };
}

const ivory = 0xece5d1;
const taupe = 0xb3ab99;
const bone = 0xded6c1;
const seam = 0x544e44;
const plate = 0x383633;
const pitch = 19;
const deck = z => 18 - .065 * z;
const rows = [-55, -26, -7, 12, 31, 50];

export function makeKeyboard() {
  const shell = new Shell();
  const { label, map } = makeLegends();
  // Split case, with a narrow dark parting line between the upper and lower shell.
  shell.loft(0, 0, 0, [
    [0, 443, 164, 5, seam], [.8, 448, 168, 5, taupe],
    [6.9, 458, 178, 5, taupe], [7.5, 458, 178, 5, seam],
    [8.6, 457, 177, 5, seam]
  ], null, 6);
  shell.loft(0, 0, -.065, [
    [8.2, 457, 177, 5, seam, 0], [9.1, 460, 180, 5, bone, 0],
    [16.6, 460, 180, 5, bone], [17.7, 459, 179, 4.5, bone],
    [18, 457, 177, 4, bone]
  ], null, 6);

  function bank(col, row, span, n = 1) {
    const x = (col + span / 2 - 11.5) * pitch;
    const z = rows[row] + (n - 1) * pitch / 2;
    const w = pitch * span, d = pitch * n, h = deck(z);
    shell.loft(x, z, -.065, [
      [h - .25, w + 3.3, d + 3.3, 2.4, taupe],
      [h + .48, w + 1.8, d + 1.8, 1.9, seam],
      [h + .61, w + .25, d + .25, 1.4, plate]
    ]);
  }
  bank(0, 0, 1);
  for (const x of [2, 6.5, 11]) bank(x, 0, 4);
  bank(0, 1, 15, 4);
  bank(0, 5, 1.5);
  bank(2.5, 5, 10);
  bank(13.5, 5, 1.5);
  bank(15.5, 0, 3);
  bank(15.5, 1, 3, 2);
  bank(16.5, 4, 1);
  bank(15.5, 5, 3);
  bank(19, 1, 4, 5);

  function key(col, row, text, units = 1, paint = ivory, tall = 1) {
    const x = (col + units / 2 - 11.5) * pitch;
    const z = rows[row] + (tall - 1) * pitch / 2;
    const w = pitch * units - 1, d = pitch * tall - 1;
    const slope = [-.11, -.105, -.085, -.06, -.025, .015][row];
    const base = deck(z);
    const h = base + [14.74, 14.25, 13.8, 13.55, 13.95, 14.6][row];
    const shade = new THREE.Color(paint).multiplyScalar(.64);
    // Recessed skirt, taper, softened shoulder and shallow dish.
    shell.loft(x, z, slope, [
      [base + .2, w - .3, d - .3, 1.4, plate],
      [base + 1.6, w, d, 1.45, shade],
      [h - 1.4, w - 3.3, d - 3.8, 1.65, paint],
      [h - .38, w - 3.95, d - 4.4, 1.65, paint],
      [h, w - 5.3, d - 5.6, 1.5, paint],
      [h - (text ? .4 : -.32), w - 10, d - 7, 1.2, paint]
    ], label(text, w, d), 2);
    if (text === 'F' || text === 'J' || text === '5') {
      shell.loft(x, z + 4, slope, [
        [h - .64 + 4 * slope, 6, 1.2, .5, paint],
        [h + .12 + 4 * slope, 5.3, .8, .4, paint]
      ]);
    }
  }
  function line(x, row, names, paint = ivory) {
    names.forEach((s, i) => key(x + i, row, s, 1, paint));
  }
  key(0, 0, 'Esc', 1, 0xe16442);
  for (let i = 0; i < 12; i++) {
    key(2 + i + Math.floor(i / 4) * .5, 0, 'F' + (i + 1), 1, i >= 4 && i < 8 ? taupe : ivory);
  }
  line(0, 1, ['~|\u0060', '!|1', '@|2', '#|3', '$|4', '%|5', '^|6', '&|7', '*|8', '(|9', ')|0', '_|-', '+|=']);
  key(13, 1, 'Backspace', 2, taupe);
  key(0, 2, 'Tab', 1.5, taupe);
  line(1.5, 2, [...'QWERTYUIOP', '{|[', '}|]']);
  key(13.5, 2, '¦|\\', 1.5);
  key(0, 3, 'Caps Lock', 1.75, taupe);
  line(1.75, 3, [...'ASDFGHJKL', ':|;', '"|\'']);
  key(12.75, 3, 'Enter', 2.25, taupe);
  key(0, 4, 'Shift', 2.25, taupe);
  line(2.25, 4, [...'ZXCVBNM', '<|,', '>|.', '?|/']);
  key(12.25, 4, 'Shift', 2.75, taupe);
  key(0, 5, 'Ctrl', 1.5, taupe);
  key(2.5, 5, 'Alt', 1.5, taupe);
  key(4, 5, '', 7);
  key(11, 5, 'Alt', 1.5, taupe);
  key(13.5, 5, 'Ctrl', 1.5, taupe);

  line(15.5, 0, ['Print Scr|SysRq', 'Scroll|Lock', 'Pause|Break'], taupe);
  line(15.5, 1, ['Insert', 'Home', 'Page|Up'], taupe);
  line(15.5, 2, ['Delete', 'End', 'Page|Down'], taupe);
  key(16.5, 4, '↑', 1, taupe);
  line(15.5, 5, ['←', '↓', '→'], taupe);
  line(19, 1, ['Num|Lock', '/', '*', '−'], taupe);
  line(19, 2, ['7|Home', '8|↑', '9|PgUp']);
  line(19, 3, ['4|←', '5', '6|→']);
  line(19, 4, ['1|End', '2|↓', '3|PgDn']);
  key(22, 2, '+', 1, taupe, 2);
  key(22, 4, 'Enter', 1, taupe, 2);
  key(19, 5, '0|Ins', 2);
  key(21, 5, '.|Del');

  // Moulded ID plate and three lock indicators.
  function inlay(x, z, width, depth, text, paint, size) {
    const y = deck(z);
    shell.loft(x, z, -.065, [
      [y - .2, width, depth, 1.6, seam],
      [y + .5, width - .7, depth - .7, 1.4, taupe],
      [y + .84, width - 1.3, depth - 1.3, 1.2, paint]
    ], label(text, width, depth, { center: true, size }));
  }
  inlay(-202, -77, 34, 11, '▰  TX–101', ivory, 4.1);
  inlay(180.5, -55, 76, 19, '', bone);
  for (const [i, text] of ['Num Lock', 'Caps Lock', 'Scroll Lock'].entries()) {
    const x = 157 + i * 23.5;
    const h = deck(-59);
    shell.loft(x, -59, -.065, [
      [h + .75, 6, 3.4, .65, seam], [h + 1.25, 5.2, 2.6, .45, 0x283128],
      [h + 1.5, 4.3, 1.8, .35, i ? 0x435346 : 0x9cee75]
    ]);
    const y = deck(-51.5);
    shell.loft(x, -51.5, -.065, [
      [y + .8, 23, 6, .3, bone], [y + .94, 23, 6, .3, bone]
    ], label(text, 23, 6, { center: true, size: 2.7 }));
  }
  return shell.finish('TX–101', map);
}

export function makeMouse() {
  const shell = new Shell();
  shell.loft(0, 0, 0, [
    [0, 60, 101, 14, seam], [1.5, 63, 104, 14, taupe],
    [6.8, 64, 105, 14.5, taupe], [7.4, 64, 105, 14.5, seam],
    [8.1, 63.5, 104.5, 14.5, seam], [9.1, 65, 106, 15, bone],
    [13.8, 65, 106, 15, bone], [14.1, 64, 105, 14.5, bone]
  ], null, 12);

  // A curved crown with recessed seams. Extra samples near the seams give
  // each switch its own rounded edge while preserving the arch at the palm.
  const side = [.011, .021, .042, .07, .2, .34, .5, .65, .78, .86, .88, .9, .915, .94, .97, .99, 1];
  const columns = [...side.map(x => -x).reverse(), 0, ...side];
  const levels = [-53, -52.8, -52, -51, -50.6, -50, -49.4, -48.5, -47,
    -44, -41, -38, -32, -26, -20, -14, -10, -8, -7.2, -6.8, -6, -5, -4, -2,
    2, 7, 12, 17, 22, 27, 32, 36, 38, 41, 44, 47, 49, 51, 52, 52.8, 53];
  const plastic = new THREE.Color(bone);
  const button = new THREE.Color(ivory);
  const dark = new THREE.Color(seam);
  for (const [row, z] of levels.entries()) {
    const edge = Math.max(0, Math.abs(z) - 38);
    const half = 17.5 + Math.sqrt(225 - edge * edge);
    const arch = Math.max(0, 1 - ((z - 12) / (z < 12 ? 65 : 41)) ** 2);
    for (const [col, u] of columns.entries()) {
      const t = Math.abs(u);
      const depth = Math.min((t - .02) * half, (.9 - t) * half, z + 50, -6.8 - z);
      const groove = Math.abs(depth) < .5 || (t === 0 && z >= -50 && z <= -6.8);
      const rise = 19.2 * (arch * (1 - u ** 4)) ** .49;
      const y = 13.8 + rise + (groove ? -1.1 : depth > .7 ? .34 : 0);
      const a = shell.vertex(u * half, y, z, groove ? dark : depth > .1 ? button : plastic);
      if (row && col) {
        const b = a - columns.length;
        shell.indices.push(b - 1, a - 1, b, b, a - 1, a);
      }
    }
  }
  return shell.finish('Two-button mouse');
}
