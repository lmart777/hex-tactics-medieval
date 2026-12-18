// ---------------------------------------------------------------------------
// Hex grid helpers: pointy-top hexes in "odd-r" offset layout.
// ---------------------------------------------------------------------------
'use strict';

const COLS = 20;
const ROWS = 14;
const HEX_R = 36;                       // hex radius in px
const HEX_W = Math.sqrt(3) * HEX_R;     // width of a pointy-top hex
const HEX_H = 2 * HEX_R;
const MAP_PAD = 24;
const MAP_PX_W = Math.ceil(COLS * HEX_W + HEX_W / 2 + MAP_PAD * 2);
const MAP_PX_H = Math.ceil((ROWS - 1) * HEX_R * 1.5 + HEX_H + MAP_PAD * 2);

function key(c, r) { return c + ',' + r; }
function inBounds(c, r) { return c >= 0 && r >= 0 && c < COLS && r < ROWS; }

function hexCenter(c, r) {
  return {
    x: MAP_PAD + HEX_W / 2 + c * HEX_W + (r & 1 ? HEX_W / 2 : 0),
    y: MAP_PAD + HEX_R + r * HEX_R * 1.5,
  };
}

function hexCorners(x, y, rad = HEX_R) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i - 30);
    pts.push({ x: x + rad * Math.cos(a), y: y + rad * Math.sin(a) });
  }
  return pts;
}

function hexPath(ctx, x, y, rad = HEX_R) {
  const p = hexCorners(x, y, rad);
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 6; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
}

const ODD_R_DIRS = [
  [[+1, 0], [0, -1], [-1, -1], [-1, 0], [-1, +1], [0, +1]],   // even rows
  [[+1, 0], [+1, -1], [0, -1], [-1, 0], [0, +1], [+1, +1]],   // odd rows
];

function neighbors(c, r) {
  const out = [];
  for (const [dc, dr] of ODD_R_DIRS[r & 1]) {
    const nc = c + dc, nr = r + dr;
    if (inBounds(nc, nr)) out.push({ c: nc, r: nr });
  }
  return out;
}

function toCube(c, r) {
  const x = c - (r - (r & 1)) / 2;
  const z = r;
  return { x, y: -x - z, z };
}

function hexDist(c1, r1, c2, r2) {
  const a = toCube(c1, r1), b = toCube(c2, r2);
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
}

// pixel -> hex (brute force over nearby cells is plenty fast at this size)
function pixelToHex(px, py) {
  let best = null, bd = Infinity;
  const rGuess = Math.round((py - MAP_PAD - HEX_R) / (HEX_R * 1.5));
  for (let r = rGuess - 1; r <= rGuess + 1; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!inBounds(c, r)) continue;
      const p = hexCenter(c, r);
      const d = (p.x - px) ** 2 + (p.y - py) ** 2;
      if (d < bd) { bd = d; best = { c, r }; }
    }
  }
  return bd <= HEX_R * HEX_R ? best : null;
}

// seeded PRNG so a map can be regenerated from its seed
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// smooth 2D value noise for terrain generation
function makeNoise(rand) {
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; vals[i] = rand(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const v = (x, y) => vals[perm[(perm[x & 255] + y) & 255]];
  const s = t => t * t * (3 - 2 * t);
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = s(x - xi), yf = s(y - yi);
    const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
