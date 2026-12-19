// ---------------------------------------------------------------------------
// Rendering: painted terrain, heraldry and unit counters.
// Everything is drawn procedurally on canvas, no image assets needed.
// ---------------------------------------------------------------------------
'use strict';

// colour palettes per season
const PALETTES = {
  summer: {
    base: { plains: ['#8a8d52', '#7d834a'], forest: ['#5b6a38', '#4d5c30'], hills: ['#9a8e5e', '#8a7f52'], marsh: ['#6e7448', '#626a44'],
      river: ['#6f7449', '#666b44'], lake: ['#6f7449', '#666b44'], ford: ['#7d7a4e', '#727049'], bridge: ['#7f8350', '#757a4a'], village: ['#8f8a55', '#857f4e'] },
    tuft: ['rgba(60,70,25,0.35)', 'rgba(190,185,120,0.25)'],
    farm: ['rgba(196,170,90,0.55)', 'rgba(140,150,80,0.45)', 'rgba(130,100,60,0.45)', 'rgba(175,160,95,0.5)'],
    leaf: [['#8ea050', '#4e6630'], ['#7f9548', '#46602e']], leafDark: '#2a3a1a', conifer: ['#5d7440', '#1f2e17'],
    water: ['#3c5a63', '#4c6e76', 'rgba(120,155,160,0.45)'], bank: ['rgba(95,80,50,0.55)', 'rgba(120,110,70,0.6)'], snow: false,
  },
  'late summer': {
    base: { plains: ['#a09a5a', '#948f52'], forest: ['#66703c', '#586434'], hills: ['#ab9c64', '#9c8e58'], marsh: ['#7a7a4a', '#6e7046'],
      river: ['#8a8752', '#807d4c'], lake: ['#8a8752', '#807d4c'], ford: ['#928a55', '#88814f'], bridge: ['#958f56', '#8b8650'], village: ['#a29a5c', '#979055'] },
    tuft: ['rgba(90,80,30,0.35)', 'rgba(215,200,130,0.3)'],
    farm: ['rgba(214,184,96,0.6)', 'rgba(190,160,80,0.55)', 'rgba(140,105,60,0.45)', 'rgba(205,180,105,0.55)'],
    leaf: [['#9aa456', '#5a6a32'], ['#8c9a4c', '#4f622e']], leafDark: '#2f3c1c', conifer: ['#5f7042', '#22301a'],
    water: ['#3e5a60', '#4d6c70', 'rgba(130,160,160,0.45)'], bank: ['rgba(110,90,55,0.55)', 'rgba(140,125,80,0.6)'], snow: false,
  },
  autumn: {
    base: { plains: ['#8c8150', '#807748'], forest: ['#6a5a34', '#5c4f2e'], hills: ['#97845a', '#887650'], marsh: ['#6e6a44', '#646040'],
      river: ['#76704a', '#6c6744'], lake: ['#76704a', '#6c6744'], ford: ['#7f774c', '#757047'], bridge: ['#837a4e', '#79714a'], village: ['#8e8250', '#84794a'] },
    tuft: ['rgba(80,60,25,0.35)', 'rgba(200,170,110,0.25)'],
    farm: ['rgba(150,110,60,0.5)', 'rgba(120,90,50,0.5)', 'rgba(170,140,80,0.45)', 'rgba(110,85,55,0.5)'],
    leaf: [['#d29a45', '#8a4a1e'], ['#c0682c', '#7a3218'], ['#d8b84e', '#8a6a22'], ['#9a8a40', '#5a5026']], leafDark: '#3a2412', conifer: ['#4f6238', '#1d2a15'],
    water: ['#38525a', '#46646c', 'rgba(120,145,150,0.4)'], bank: ['rgba(90,70,45,0.55)', 'rgba(115,95,60,0.6)'], snow: false,
  },
  winter: {
    base: { plains: ['#d8dbd4', '#cdd1c9'], forest: ['#b4baae', '#a9b0a3'], hills: ['#e2e3dc', '#d6d8d0'], marsh: ['#b9bfb4', '#adb4a8'],
      river: ['#c8ccc4', '#bfc4bb'], lake: ['#c8ccc4', '#bfc4bb'], ford: ['#c6c9c0', '#bcc0b7'], bridge: ['#ced1c9', '#c5c9c0'], village: ['#d2d3ca', '#c8cac0'] },
    tuft: ['rgba(110,115,100,0.35)', 'rgba(255,255,255,0.4)'],
    farm: ['rgba(235,236,230,0.6)', 'rgba(200,200,190,0.5)', 'rgba(150,140,120,0.35)', 'rgba(225,225,215,0.55)'],
    leaf: [['#857a6c', '#4a4038'], ['#7a7264', '#433b33']], leafDark: '#2e2822', conifer: ['#4c5e48', '#18241a'],
    water: ['#3e5560', '#536e78', 'rgba(190,215,225,0.5)'], bank: ['rgba(150,150,140,0.55)', 'rgba(210,215,210,0.7)'], snow: true,
  },
};
let PAL = PALETTES.summer;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

// ---------------------------------------------------------------- textures
let _grain = null;
function grainCanvas() {
  if (_grain) return _grain;
  const g = document.createElement('canvas');
  g.width = g.height = 256;
  const x = g.getContext('2d');
  const img = x.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.random() * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  _grain = g;
  return g;
}

// ---------------------------------------------------------------- terrain
function renderTerrain(map, scale) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(MAP_PX_W * scale);
  cv.height = Math.round(MAP_PX_H * scale);
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const rand = mulberry32(map.seed * 7 + 3);
  const all = map.grid.flat();
  PAL = PALETTES[map.season] || PALETTES.summer;

  // backdrop around the board: dark tabletop
  ctx.fillStyle = '#2a2218';
  ctx.fillRect(0, 0, MAP_PX_W, MAP_PX_H);

  // 1. base colours, softly blended between neighbouring hexes
  const base = document.createElement('canvas');
  base.width = MAP_PX_W; base.height = MAP_PX_H;
  const bx = base.getContext('2d');
  bx.fillStyle = PAL.base.plains[1];
  bx.fillRect(0, 0, MAP_PX_W, MAP_PX_H);
  for (const h of all) {
    const p = hexCenter(h.c, h.r);
    const [a, b] = PAL.base[h.t];
    bx.fillStyle = h.v < 0.5 ? a : b;
    hexPath(bx, p.x, p.y, HEX_R + 1);
    bx.fill();
  }
  ctx.save();
  boardClip(ctx);
  ctx.clip();
  ctx.filter = 'blur(9px)';
  ctx.drawImage(base, 0, 0);
  ctx.filter = 'none';

  // 2. large-scale tonal variation and grain
  const nz = makeNoise(rand);
  for (let i = 0; i < 260; i++) {
    const x = rand() * MAP_PX_W, y = rand() * MAP_PX_H;
    const v = nz(x * 0.01, y * 0.01);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 40 + rand() * 50);
    const col = v > 0.5 ? '255,245,200' : '30,35,10';
    g.addColorStop(0, `rgba(${col},0.07)`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 100, y - 100, 200, 200);
  }
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = ctx.createPattern(grainCanvas(), 'repeat');
  ctx.fillRect(0, 0, MAP_PX_W, MAP_PX_H);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // grass tufts on open ground
  for (const h of all) {
    if (h.t !== 'plains' && h.t !== 'village' && h.t !== 'hills') continue;
    const p = hexCenter(h.c, h.r);
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * HEX_R * 0.9;
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      ctx.strokeStyle = rand() < 0.5 ? PAL.tuft[0] : PAL.tuft[1];
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 3, y - 2 - rand() * 3); ctx.stroke();
    }
  }

  // 3. farmland strips
  for (const h of all) if (h.farm) drawFarm(ctx, h, rand);
  // 4. hills
  for (const h of all) if (h.t === 'hills') drawHill(ctx, h, rand);
  // 5. marsh
  for (const h of all) if (h.t === 'marsh') drawMarsh(ctx, h, rand);
  // 6. lakes, then rivers with banks, fords and bridges
  drawLakes(ctx, map, rand);
  drawRiver(ctx, map, rand);
  // 7. trees (forests plus a few lone trees), drawn back to front
  const trees = [];
  for (const h of all) {
    const p = hexCenter(h.c, h.r);
    if (h.t === 'forest') {
      const n = 11 + Math.floor(rand() * 4);
      for (let i = 0; i < n; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * HEX_R * 0.78;
        trees.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, s: 6 + rand() * 4, conifer: rand() < (PAL.snow ? 0.7 : 0.3) });
      }
    } else if ((h.t === 'plains' && !h.farm && rand() < 0.12) || (h.t === 'hills' && rand() < 0.15)) {
      const a = rand() * Math.PI * 2, d = HEX_R * (0.4 + rand() * 0.35);
      trees.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, s: 5 + rand() * 3, conifer: rand() < 0.2 });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) drawTree(ctx, t, rand);
  // 8. villages
  for (const h of all) if (h.t === 'village') drawVillage(ctx, h, rand);

  // 9. hex grid
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(25,20,10,0.16)';
  for (const h of all) {
    if (h.t === 'lake') continue;
    const p = hexCenter(h.c, h.r);
    hexPath(ctx, p.x, p.y);
    ctx.stroke();
  }
  // deployment zone hint lines
  ctx.restore();

  // 10. vignette and board edge
  const vg = ctx.createRadialGradient(MAP_PX_W / 2, MAP_PX_H / 2, MAP_PX_H * 0.35, MAP_PX_W / 2, MAP_PX_H / 2, MAP_PX_W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(20,12,4,0.45)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, MAP_PX_W, MAP_PX_H);
  return cv;
}

// outline of the whole board (union of hexes approximated by their corners)
function boardClip(ctx) {
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = hexCenter(c, r);
    const k = hexCorners(p.x, p.y, HEX_R + 0.5);
    ctx.moveTo(k[0].x, k[0].y);
    for (let i = 1; i < 6; i++) ctx.lineTo(k[i].x, k[i].y);
    ctx.closePath();
  }
}

function drawFarm(ctx, h, rand) {
  const p = hexCenter(h.c, h.r);
  ctx.save();
  hexPath(ctx, p.x, p.y, HEX_R * 0.92);
  ctx.clip();
  ctx.translate(p.x, p.y);
  ctx.rotate(rand() * Math.PI);
  const cols = PAL.farm;
  let y = -HEX_R;
  while (y < HEX_R) {
    const w = 6 + rand() * 8;
    ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
    ctx.fillRect(-HEX_R, y, HEX_R * 2, w);
    // furrows
    ctx.strokeStyle = 'rgba(60,45,20,0.18)';
    ctx.lineWidth = 0.6;
    for (let fy = y + 1.5; fy < y + w; fy += 2) { ctx.beginPath(); ctx.moveTo(-HEX_R, fy); ctx.lineTo(HEX_R, fy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(50,40,20,0.35)';
    ctx.beginPath(); ctx.moveTo(-HEX_R, y); ctx.lineTo(HEX_R, y); ctx.stroke();
    y += w;
  }
  ctx.restore();
}

function drawHill(ctx, h, rand) {
  const p = hexCenter(h.c, h.r);
  const n = 1 + (rand() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const ox = (rand() - 0.5) * HEX_R * 0.5, oy = (rand() - 0.5) * HEX_R * 0.4;
    const rx = HEX_R * (0.62 - i * 0.15), ry = HEX_R * (0.45 - i * 0.1);
    const x = p.x + ox, y = p.y + oy;
    // shadow side
    ctx.fillStyle = 'rgba(45,38,18,0.25)';
    ctx.beginPath(); ctx.ellipse(x + 5, y + 4, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 2, x, y, rx * 1.05);
    if (PAL.snow) {
      g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.55, 'rgba(225,228,225,0.5)'); g.addColorStop(1, 'rgba(140,145,140,0.4)');
    } else {
      g.addColorStop(0, 'rgba(215,200,140,0.6)'); g.addColorStop(0.55, 'rgba(155,140,88,0.4)'); g.addColorStop(1, 'rgba(90,78,42,0.35)');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    // hachures down the slope
    ctx.strokeStyle = 'rgba(60,50,25,0.35)';
    ctx.lineWidth = 0.8;
    for (let a = 0.1; a < Math.PI; a += 0.22) {
      const sx = x + Math.cos(a) * rx * 0.75, sy = y + Math.sin(a) * ry * 0.75;
      const ex = x + Math.cos(a) * rx * 1.02, ey = y + Math.sin(a) * ry * 1.02;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    }
  }
}

function drawMarsh(ctx, h, rand) {
  const p = hexCenter(h.c, h.r);
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * HEX_R * 0.65;
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    const rx = 5 + rand() * 8, ry = 2.5 + rand() * 3.5;
    ctx.fillStyle = 'rgba(60,70,55,0.5)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, rx + 1.5, ry + 1.2, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(x, y - ry, x, y + ry);
    g.addColorStop(0, 'rgba(62,80,78,0.8)');
    g.addColorStop(1, 'rgba(105,122,110,0.8)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * HEX_R * 0.85;
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    const hgt = 3 + rand() * 5;
    ctx.strokeStyle = rand() < 0.5 ? 'rgba(70,75,30,0.8)' : 'rgba(140,135,70,0.8)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1, y - hgt / 2, x + (rand() - 0.5) * 3, y - hgt); ctx.stroke();
    if (rand() < 0.2) { ctx.fillStyle = 'rgba(70,45,25,0.9)'; ctx.fillRect(x - 0.8, y - hgt - 2, 1.6, 3); }
  }
}

function riverPoints(map, path) {
  const pts = path.map(h => hexCenter(h.c, h.r));
  const f = pts[0], s = pts[1] || f;
  const edgeStart = path[0].r === 0 || path[0].r === ROWS - 1 || path[0].c === 0 || path[0].c === COLS - 1;
  if (edgeStart) pts.unshift({ x: f.x + (f.x - s.x) * 1.6, y: f.y + (f.y - s.y) * 1.6 });
  const l = pts[pts.length - 1], m = pts[pts.length - 2] || l;
  if (path.join) pts.push(hexCenter(path.join.c, path.join.r));
  else pts.push({ x: l.x + (l.x - m.x) * 1.6, y: l.y + (l.y - m.y) * 1.6 });
  return pts;
}

function drawLakes(ctx, map, rand) {
  const W = PAL.water, B = PAL.bank;
  const layers = [[B[0], 1.16], [B[1], 1.04], [W[0], 0.96], [W[1], 0.89]];
  ctx.save();
  ctx.filter = 'blur(1.5px)';
  for (const [col, k] of layers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (const blob of map.lakes) for (const h of blob) {
      const p = hexCenter(h.c, h.r);
      ctx.moveTo(p.x + HEX_R * k, p.y);
      ctx.arc(p.x, p.y, HEX_R * k, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = PAL.snow ? 'rgba(235,245,250,0.5)' : 'rgba(200,220,215,0.25)';
  ctx.lineWidth = 1;
  for (const blob of map.lakes) for (const h of blob) {
    const p = hexCenter(h.c, h.r);
    for (let k = 0; k < 3; k++) {
      const x = p.x + (rand() - 0.5) * HEX_R, y = p.y + (rand() - 0.5) * HEX_R * 0.8;
      ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x, y - 2, x + 5, y); ctx.stroke();
    }
  }
}

function strokeSmooth(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const L = pts[pts.length - 1];
  ctx.lineTo(L.x, L.y);
  ctx.stroke();
}

function drawRiver(ctx, map, rand) {
  for (const path of map.rivers) drawOneRiver(ctx, map, path, rand);
}

function drawOneRiver(ctx, map, path, rand) {
  const W = PAL.water, B = PAL.bank;
  // jitter the centreline slightly so it does not look grid-bound
  const pts = riverPoints(map, path).map((p, i, a) => (i === 0 || i === a.length - 1) ? p
    : { x: p.x + (rand() - 0.5) * 8, y: p.y + (rand() - 0.5) * 6 });
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = B[0]; ctx.lineWidth = HEX_R * 1.25; strokeSmooth(ctx, pts);
  ctx.strokeStyle = B[1]; ctx.lineWidth = HEX_R * 1.0; strokeSmooth(ctx, pts);
  ctx.strokeStyle = W[0]; ctx.lineWidth = HEX_R * 0.78; strokeSmooth(ctx, pts);
  ctx.strokeStyle = W[1]; ctx.lineWidth = HEX_R * 0.55; strokeSmooth(ctx, pts);
  ctx.strokeStyle = W[2]; ctx.lineWidth = HEX_R * 0.22; strokeSmooth(ctx, pts);
  // ripples
  ctx.strokeStyle = 'rgba(200,220,215,0.25)';
  ctx.lineWidth = 1;
  for (let i = 1; i < pts.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const t = rand();
      const x = pts[i].x + (pts[i + 1].x - pts[i].x) * t + (rand() - 0.5) * HEX_R * 0.4;
      const y = pts[i].y + (pts[i + 1].y - pts[i].y) * t;
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x, y - 2, x + 4, y); ctx.stroke();
    }
  }
  ctx.restore();

  // crossings
  path.forEach((h, i) => {
    const t = map.grid[h.r][h.c].t;
    if (t !== 'ford' && t !== 'bridge') return;
    const p = hexCenter(h.c, h.r);
    const prev = i > 0 ? hexCenter(path[i - 1].c, path[i - 1].r) : { x: p.x, y: p.y - HEX_R };
    const next = path[i + 1] ? hexCenter(path[i + 1].c, path[i + 1].r) : { x: p.x, y: p.y + HEX_R };
    const flow = Math.atan2(next.y - prev.y, next.x - prev.x);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(flow + Math.PI / 2);
    if (t === 'ford') {
      const g = ctx.createLinearGradient(-HEX_R, 0, HEX_R, 0);
      g.addColorStop(0, 'rgba(160,145,100,0)');
      g.addColorStop(0.25, 'rgba(178,165,118,0.95)');
      g.addColorStop(0.75, 'rgba(178,165,118,0.95)');
      g.addColorStop(1, 'rgba(160,145,100,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, HEX_R * 0.95, HEX_R * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 22; k++) {
        const x = (rand() - 0.5) * HEX_R * 1.3, y = (rand() - 0.5) * HEX_R * 0.55;
        ctx.fillStyle = `rgba(${105 + rand() * 45},${100 + rand() * 40},${88 + rand() * 30},0.95)`;
        ctx.beginPath(); ctx.ellipse(x, y, 1.5 + rand() * 2, 1 + rand() * 1.5, rand() * 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(235,242,238,0.55)'; ctx.lineWidth = 1.1;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-HEX_R * 0.55, k * 5); ctx.quadraticCurveTo(0, k * 5 + 3, HEX_R * 0.55, k * 5); ctx.stroke(); }
    } else {
      const L = HEX_R * 0.78, W = HEX_R * 0.26;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-L + 3, -W + 4, L * 2, W * 2);
      const g = ctx.createLinearGradient(0, -W, 0, W);
      g.addColorStop(0, '#b7ab92'); g.addColorStop(0.5, '#9d917a'); g.addColorStop(1, '#7c715d');
      ctx.fillStyle = g;
      ctx.fillRect(-L, -W, L * 2, W * 2);
      ctx.strokeStyle = 'rgba(50,40,30,0.5)'; ctx.lineWidth = 0.7;
      for (let x = -L + 4; x < L; x += 4) { ctx.beginPath(); ctx.moveTo(x, -W); ctx.lineTo(x, W); ctx.stroke(); }
      ctx.fillStyle = '#6e6452';
      ctx.fillRect(-L, -W - 2, L * 2, 2.5); ctx.fillRect(-L, W - 0.5, L * 2, 2.5);
      ctx.strokeStyle = 'rgba(30,25,15,0.7)'; ctx.lineWidth = 1;
      ctx.strokeRect(-L, -W - 2, L * 2, W * 2 + 4);
    }
    ctx.restore();
  });
}

function drawTree(ctx, t, rand) {
  const { x, y, s } = t;
  ctx.fillStyle = 'rgba(20,25,8,0.38)';
  ctx.beginPath(); ctx.ellipse(x + s * 0.55, y + s * 0.45, s * 1.05, s * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  if (t.conifer) {
    const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.3, 1, x, y, s * 1.1);
    g.addColorStop(0, PAL.conifer[0]); g.addColorStop(1, PAL.conifer[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, rr = i % 2 ? s * 0.55 : s * 1.0;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    if (PAL.snow) { ctx.fillStyle = 'rgba(245,248,250,0.75)'; ctx.beginPath(); ctx.arc(x - s * 0.25, y - s * 0.3, s * 0.42, 0, Math.PI * 2); ctx.fill(); }
  } else {
    const blobs = 3 + Math.floor(rand() * 2);
    for (let i = 0; i < blobs; i++) {
      const bx = x + (rand() - 0.5) * s * 0.8, by = y + (rand() - 0.5) * s * 0.8, br = s * (0.6 + rand() * 0.3);
      const g = ctx.createRadialGradient(bx - br * 0.4, by - br * 0.45, 0.5, bx, by, br);
      const lc = PAL.leaf[Math.floor(rand() * PAL.leaf.length)];
      g.addColorStop(0, lc[0]);
      g.addColorStop(0.6, lc[1]);
      g.addColorStop(1, PAL.leafDark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      if (PAL.snow) { ctx.fillStyle = 'rgba(245,248,250,0.55)'; ctx.beginPath(); ctx.arc(bx - br * 0.3, by - br * 0.35, br * 0.45, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}

function drawVillage(ctx, h, rand) {
  const p = hexCenter(h.c, h.r);
  // dirt yard
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, HEX_R * 0.8);
  g.addColorStop(0, 'rgba(150,125,85,0.7)'); g.addColorStop(1, 'rgba(150,125,85,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, HEX_R * 0.8, 0, Math.PI * 2); ctx.fill();
  // garden plots
  for (let i = 0; i < 3; i++) {
    const a = rand() * Math.PI * 2, d = HEX_R * (0.45 + rand() * 0.2);
    ctx.save();
    ctx.translate(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); ctx.rotate(rand() * 3);
    ctx.fillStyle = 'rgba(95,110,50,0.6)'; ctx.fillRect(-6, -4, 12, 8);
    ctx.strokeStyle = 'rgba(70,50,25,0.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(-6, -4, 12, 8);
    ctx.restore();
  }
  const houses = [];
  // church
  houses.push({ x: p.x + (rand() - 0.5) * 6, y: p.y - 4 + (rand() - 0.5) * 6, w: 20, h: 10, rot: (rand() - 0.5) * 0.6, church: true });
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rand() * 0.5, d = HEX_R * (0.38 + rand() * 0.18);
    houses.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, w: 12 + rand() * 4, h: 7.5 + rand() * 2, rot: a + Math.PI / 2 + (rand() - 0.5) * 0.4 });
  }
  houses.sort((a, b) => a.y - b.y);
  for (const hs of houses) {
    ctx.save();
    ctx.translate(hs.x, hs.y);
    ctx.rotate(hs.rot);
    const tile = hs.church || rand() < 0.35;
    const light = tile ? '#a5533a' : '#b39558';
    const dark = tile ? '#6e3324' : '#7d6538';
    ctx.fillStyle = 'rgba(15,10,5,0.45)';
    ctx.fillRect(-hs.w / 2 + 2.5, -hs.h / 2 + 2.5, hs.w, hs.h);
    ctx.fillStyle = PAL.snow ? '#f2f3f0' : light; ctx.fillRect(-hs.w / 2, -hs.h / 2, hs.w, hs.h / 2);
    ctx.fillStyle = PAL.snow ? '#c9ccc8' : dark; ctx.fillRect(-hs.w / 2, 0, hs.w, hs.h / 2);
    ctx.strokeStyle = 'rgba(30,20,10,0.8)'; ctx.lineWidth = 0.7;
    ctx.strokeRect(-hs.w / 2, -hs.h / 2, hs.w, hs.h);
    ctx.beginPath(); ctx.moveTo(-hs.w / 2, 0); ctx.lineTo(hs.w / 2, 0); ctx.stroke();
    if (hs.church) {
      ctx.fillStyle = 'rgba(15,10,5,0.45)'; ctx.fillRect(hs.w / 2 - 1, -5 + 3, 9, 9);
      ctx.fillStyle = '#8d8676'; ctx.fillRect(hs.w / 2 - 3, -5, 9, 9);
      ctx.fillStyle = '#5a3a2a';
      ctx.beginPath(); ctx.moveTo(hs.w / 2 - 3, -5); ctx.lineTo(hs.w / 2 + 1.5, -0.5); ctx.lineTo(hs.w / 2 - 3, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(30,20,10,0.8)'; ctx.strokeRect(hs.w / 2 - 3, -5, 9, 9);
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- heraldry
function shieldPath(ctx, x, y, w) {
  const h = w * 1.15;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.lineTo(x + w / 2, y - h / 2);
  ctx.lineTo(x + w / 2, y);
  ctx.quadraticCurveTo(x + w / 2, y + h * 0.35, x, y + h / 2);
  ctx.quadraticCurveTo(x - w / 2, y + h * 0.35, x - w / 2, y);
  ctx.closePath();
}

function drawArms(ctx, fac, x, y, w) {
  const h = w * 1.15;
  ctx.save();
  shieldPath(ctx, x, y, w);
  ctx.fillStyle = fac.color;
  ctx.fill();
  ctx.clip();
  const A = fac.accent;
  ctx.fillStyle = A; ctx.strokeStyle = A;
  const t = w * 0.16;
  switch (fac.arms) {
    case 'cross': case 'stgeorge':
      ctx.fillRect(x - t / 2, y - h / 2, t, h); ctx.fillRect(x - w / 2, y - h * 0.12 - t / 2, w, t); break;
    case 'swiss':
      ctx.fillRect(x - t * 0.6, y - h * 0.3, t * 1.2, h * 0.5); ctx.fillRect(x - w * 0.3, y - h * 0.05 - t * 0.6, w * 0.6, t * 1.2); break;
    case 'nordic':
      ctx.fillRect(x - w * 0.15 - t / 2, y - h / 2, t, h); ctx.fillRect(x - w / 2, y - h * 0.08 - t / 2, w, t); break;
    case 'doublecross':
      ctx.fillRect(x - t / 2, y - h * 0.35, t, h * 0.75);
      ctx.fillRect(x - w * 0.22, y - h * 0.22, w * 0.44, t * 0.8); ctx.fillRect(x - w * 0.3, y - h * 0.02, w * 0.6, t * 0.8); break;
    case 'orthodox':
      ctx.fillRect(x - t / 2, y - h * 0.36, t, h * 0.76);
      ctx.fillRect(x - w * 0.14, y - h * 0.28, w * 0.28, t * 0.7);
      ctx.fillRect(x - w * 0.28, y - h * 0.12, w * 0.56, t * 0.8);
      ctx.save(); ctx.translate(x, y + h * 0.16); ctx.rotate(-0.35); ctx.fillRect(-w * 0.18, -t * 0.35, w * 0.36, t * 0.7); ctx.restore(); break;
    case 'barry':
      for (let i = 0; i < 8; i += 2) ctx.fillRect(x - w / 2, y - h / 2 + i * h / 8 + h / 8, w, h / 8); break;
    case 'quarterly':
      ctx.fillRect(x, y - h / 2, w / 2, h * 0.45); ctx.fillRect(x - w / 2, y - h * 0.05, w / 2, h * 0.6); break;
    case 'crescent':
      ctx.beginPath(); ctx.arc(x - w * 0.05, y - h * 0.05, w * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fac.color; ctx.beginPath(); ctx.arc(x + w * 0.04, y - h * 0.05, w * 0.21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = A; star(ctx, x + w * 0.2, y - h * 0.05, w * 0.09, w * 0.04, 5); break;
    case 'lis':
      fleur(ctx, x, y - h * 0.06, w * 0.5); break;
    case 'tamga':
      ctx.lineWidth = t * 0.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + h * 0.3); ctx.lineTo(x, y - h * 0.1);
      ctx.moveTo(x - w * 0.25, y - h * 0.3); ctx.quadraticCurveTo(x - w * 0.25, y - h * 0.05, x, y - h * 0.05);
      ctx.quadraticCurveTo(x + w * 0.25, y - h * 0.05, x + w * 0.25, y - h * 0.3);
      ctx.moveTo(x - w * 0.15, y + h * 0.15); ctx.lineTo(x + w * 0.15, y + h * 0.15); ctx.stroke(); break;
    case 'eagle':
      eagle(ctx, x, y - h * 0.04, w * 0.8); break;
  }
  ctx.restore();
  ctx.save();
  shieldPath(ctx, x, y, w);
  ctx.lineWidth = Math.max(1, w * 0.05);
  ctx.strokeStyle = 'rgba(25,18,8,0.85)';
  ctx.stroke();
  // sheen
  const sg = ctx.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
  sg.addColorStop(0, 'rgba(255,255,255,0.25)'); sg.addColorStop(0.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = sg; ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, R, r, n) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}

function fleur(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
  ctx.beginPath();
  ctx.moveTo(0, -55); ctx.bezierCurveTo(18, -35, 14, -10, 6, 10); ctx.lineTo(-6, 10); ctx.bezierCurveTo(-14, -10, -18, -35, 0, -55); ctx.fill();
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 6, 8); ctx.bezierCurveTo(d * 20, -30, d * 55, -20, d * 45, 5);
    ctx.bezierCurveTo(d * 40, -8, d * 25, -8, d * 18, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(d * 4, 25); ctx.quadraticCurveTo(d * 18, 40, d * 28, 50); ctx.lineTo(d * 18, 52); ctx.quadraticCurveTo(d * 8, 42, 0, 30); ctx.fill();
  }
  ctx.fillRect(-30, 10, 60, 12);
  ctx.restore();
}

function eagle(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
  ctx.beginPath();
  // body
  ctx.ellipse(0, 5, 11, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // head
  ctx.beginPath(); ctx.arc(4, -24, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(19, -22); ctx.lineTo(10, -19); ctx.fill();
  // wings with feather fingers
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 8, -8);
    ctx.quadraticCurveTo(d * 30, -32, d * 48, -26);
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(d * (46 - i * 4), -26 + 10 + i * 10);
      ctx.lineTo(d * (40 - i * 5), -26 + 8 + i * 10);
    }
    ctx.lineTo(d * 8, 14);
    ctx.closePath(); ctx.fill();
  }
  // tail and legs
  ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(0, 46); ctx.lineTo(8, 24); ctx.fill();
  ctx.fillRect(-16, 18, 6, 14); ctx.fillRect(10, 18, 6, 14);
  ctx.restore();
}

// ---------------------------------------------------------------- unit icons
// All icons are drawn in a 100x100 box centred on 0,0 and facing right.
const ICONS = {
  horse(ctx) {
    ctx.beginPath();
    ctx.moveTo(-30, 46);
    ctx.quadraticCurveTo(-34, 10, -22, -18);
    ctx.quadraticCurveTo(-16, -32, -8, -38);
    ctx.lineTo(-10, -52); ctx.lineTo(-1, -41);
    ctx.lineTo(4, -50); ctx.lineTo(6, -38);
    ctx.quadraticCurveTo(18, -32, 30, -6);
    ctx.quadraticCurveTo(40, 12, 36, 20);
    ctx.quadraticCurveTo(32, 28, 22, 24);
    ctx.quadraticCurveTo(12, 18, 6, 14);
    ctx.quadraticCurveTo(-2, 26, 6, 46);
    ctx.closePath();
    ctx.fill();
    // mane
    ctx.beginPath();
    ctx.moveTo(-22, -18); ctx.lineTo(-34, -10); ctx.lineTo(-26, -6); ctx.lineTo(-38, 4); ctx.lineTo(-30, 8); ctx.lineTo(-38, 20); ctx.lineTo(-30, 22);
    ctx.quadraticCurveTo(-33, 0, -22, -18); ctx.fill();
  },
  lance(ctx) {
    ctx.save(); ctx.translate(8, 4); ctx.scale(0.88, 0.88); ICONS.horse(ctx); ctx.restore();
    ctx.save(); ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, 50); ctx.lineTo(-40, -42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -56); ctx.lineTo(-34, -42); ctx.lineTo(-46, -42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-38, -40); ctx.lineTo(-14, -34); ctx.lineTo(-24, -28); ctx.lineTo(-12, -22); ctx.lineTo(-38, -24); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  wings(ctx) {
    ctx.save(); ctx.translate(8, 6); ctx.scale(0.85, 0.85); ICONS.horse(ctx); ctx.restore();
    ctx.save(); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = -2.6 + i * 0.22;
      const x0 = -26 + Math.cos(a) * 18, y0 = -20 + Math.sin(a) * 18;
      const x1 = -26 + Math.cos(a) * 34, y1 = -20 + Math.sin(a) * 34;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(-26, -20, 18, -2.7, -1.1); ctx.stroke();
    ctx.restore();
  },
  sabre(ctx) {
    ICONS.horse(ctx);
    ctx.save(); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, -44); ctx.quadraticCurveTo(-40, -12, -18, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-48, -36); ctx.lineTo(-36, -44); ctx.stroke();
    ctx.restore();
  },
  bowhorse(ctx) {
    ICONS.horse(ctx);
    ctx.save(); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-46, -46); ctx.quadraticCurveTo(-26, -40, -26, -18); ctx.quadraticCurveTo(-26, 2, -46, 8); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-46, -46); ctx.lineTo(-46, 8); ctx.stroke();
    ctx.restore();
  },
  pistol(ctx) {
    ICONS.horse(ctx);
    ctx.save();
    ctx.translate(-36, -34); ctx.rotate(-0.3);
    ctx.fillRect(-4, -4, 26, 7); ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-14, 10); ctx.lineTo(-6, 12); ctx.lineTo(2, 3); ctx.fill();
    ctx.restore();
  },
  musket(ctx) {
    ctx.save(); ctx.lineCap = 'round';
    for (const d of [-1, 1]) {
      ctx.save(); ctx.scale(d, 1); ctx.rotate(-0.75);
      ctx.fillRect(-44, -3, 70, 6);
      ctx.beginPath(); ctx.moveTo(-44, -3); ctx.lineTo(-58, -6); ctx.lineTo(-58, 9); ctx.lineTo(-30, 5); ctx.closePath(); ctx.fill();
      ctx.fillRect(-20, 3, 4, 7);
      ctx.restore();
    }
    ctx.restore();
  },
  spear(ctx) {
    ctx.save(); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(18, 48); ctx.lineTo(18, -36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -52); ctx.lineTo(26, -34); ctx.lineTo(10, -34); ctx.closePath(); ctx.fill();
    ctx.restore();
    shieldPath(ctx, -8, 6, 52); ctx.fill();
  },
  pike(ctx) {
    ctx.save(); ctx.lineWidth = 4;
    for (const x of [-22, 0, 22]) {
      ctx.beginPath(); ctx.moveTo(x, 50); ctx.lineTo(x, -38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, -54); ctx.lineTo(x + 6, -38); ctx.lineTo(x - 6, -38); ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(-34, 10, 68, 8);
    ctx.restore();
  },
  halberd(ctx) {
    ctx.save(); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(5, -38); ctx.lineTo(-5, -38); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -34); ctx.quadraticCurveTo(34, -36, 30, -12); ctx.quadraticCurveTo(18, -18, 2, -14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, -32); ctx.lineTo(-20, -26); ctx.lineTo(-2, -22); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  sword(ctx) {
    ctx.save();
    for (const d of [-1, 1]) {
      ctx.save(); ctx.rotate(d * 0.6);
      ctx.beginPath(); ctx.moveTo(-4, 22); ctx.lineTo(-4, -46); ctx.lineTo(0, -56); ctx.lineTo(4, -46); ctx.lineTo(4, 22); ctx.fill();
      ctx.fillRect(-16, 22, 32, 6); ctx.fillRect(-3, 28, 6, 16);
      ctx.beginPath(); ctx.arc(0, 48, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
  flail(ctx) {
    ctx.save(); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 52); ctx.lineTo(-10, -18); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-26, -18); ctx.lineTo(6, -18);
    for (const x of [-26, -10, 6]) { ctx.moveTo(x, -18); ctx.lineTo(x, -50); }
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(26, 52); ctx.lineTo(26, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -6); ctx.lineTo(40, -44); ctx.stroke();
    ctx.restore();
  },
  bow(ctx) {
    ctx.save(); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -50); ctx.quadraticCurveTo(34, -30, 30, 0); ctx.quadraticCurveTo(34, 30, -6, 50); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -50); ctx.lineTo(-18, 0); ctx.lineTo(-6, 50); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(44, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(40, -6); ctx.lineTo(40, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  crossbow(ctx) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.fillRect(-5, -30, 10, 80);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-44, -10); ctx.quadraticCurveTo(0, -42, 44, -10); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-44, -10); ctx.lineTo(0, 6); ctx.lineTo(44, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-6, -38); ctx.lineTo(6, -38); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  cannon(ctx) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-46, -12); ctx.lineTo(44, -20); ctx.lineTo(48, -18); ctx.lineTo(48, 0); ctx.lineTo(44, 2); ctx.lineTo(-46, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-46, -3, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, 10); ctx.lineTo(20, 4); ctx.lineTo(16, 14); ctx.lineTo(-44, 26); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-6, 26, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    for (let a = 0; a < Math.PI; a += Math.PI / 4) { ctx.beginPath(); ctx.moveTo(-6 + Math.cos(a) * 20, 26 + Math.sin(a) * 20); ctx.lineTo(-6 - Math.cos(a) * 20, 26 - Math.sin(a) * 20); ctx.stroke(); }
    ctx.restore();
  },
  lightgun(ctx) { ctx.save(); ctx.scale(0.8, 0.8); ICONS.cannon(ctx); ctx.restore(); },
  organ(ctx) {
    ctx.save();
    for (let i = 0; i < 5; i++) ctx.fillRect(-40, -34 + i * 9, 72, 6);
    ctx.fillRect(-44, -36, 8, 48);
    ctx.lineWidth = 5;
    for (const x of [-26, 22]) { ctx.beginPath(); ctx.arc(x, 30, 15, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillRect(-40, 12, 76, 6);
    ctx.restore();
  },
  engine(ctx) {
    ctx.save(); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.strokeRect(-36, -10, 72, 34);
    ctx.beginPath(); ctx.moveTo(-36, -10); ctx.lineTo(0, -40); ctx.lineTo(36, -10); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-50, 7); ctx.lineTo(48, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, 7); ctx.lineTo(44, 1); ctx.lineTo(44, 13); ctx.closePath(); ctx.fill();
    ctx.fillRect(-40, 24, 10, 20); ctx.fillRect(30, 24, 10, 20);
    ctx.restore();
  },
  wagon(ctx) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-46 + i * 24, -36, 20, 52);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-40 + i * 24, -24, 7, 5);
      ctx.restore(); ctx.save();
    }
    ctx.lineWidth = 5;
    for (const x of [-28, 28]) { ctx.beginPath(); ctx.arc(x, 30, 13, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  },
  crown(ctx) {
    ctx.beginPath();
    ctx.moveTo(-40, 22); ctx.lineTo(-44, -26); ctx.lineTo(-22, -4); ctx.lineTo(0, -36); ctx.lineTo(22, -4); ctx.lineTo(44, -26); ctx.lineTo(40, 22); ctx.closePath(); ctx.fill();
    ctx.fillRect(-42, 28, 84, 12);
    for (const [x, y] of [[-44, -30], [0, -42], [44, -30]]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); }
  },
  banner(ctx) {
    ctx.save(); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-30, 52); ctx.lineTo(-30, -48); ctx.stroke();
    ctx.beginPath(); ctx.arc(-30, -50, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-28, -44); ctx.quadraticCurveTo(10, -54, 44, -40); ctx.lineTo(30, -22); ctx.lineTo(44, -4);
    ctx.quadraticCurveTo(10, -16, -28, -6); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  cross(ctx) {
    ctx.beginPath();
    const arm = (rot) => {
      ctx.save(); ctx.rotate(rot);
      ctx.moveTo(-6, -8); ctx.lineTo(-20, -48); ctx.quadraticCurveTo(0, -42, 20, -48); ctx.lineTo(6, -8); ctx.closePath();
      ctx.restore();
    };
    for (let i = 0; i < 4; i++) arm(i * Math.PI / 2);
    ctx.fill();
    ctx.fillRect(-9, -9, 18, 18);
  },
  mace(ctx) {
    ctx.save(); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.rotate(0.5);
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, -22); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -34, 17, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(Math.cos(a) * 16 - 3, -34 + Math.sin(a) * 16 - 3, 6, 6); }
    ctx.restore();
  },
  horsetail(ctx) {
    ctx.save(); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(0, -34); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -42, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -32);
    ctx.bezierCurveTo(-30, -20, -28, 20, -16, 34); ctx.lineTo(-8, 22); ctx.lineTo(-4, 34); ctx.bezierCurveTo(8, 10, 10, -12, 4, -32); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -28, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
  baton(ctx) {
    ctx.save(); ctx.rotate(-0.7);
    ctx.fillRect(-52, -8, 104, 16);
    ctx.fillRect(-56, -10, 8, 20); ctx.fillRect(48, -10, 8, 20);
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    ctx.rotate(-0.7);
    for (const x of [-26, 0, 26]) star(ctx, x, 0, 6, 2.6, 5);
    ctx.restore();
  },
};

// ---------------------------------------------------------------- counters
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// draws a unit counter centred at x,y with the given size (px)
// opts: side (0 player, 1 enemy), hp, maxHp, spent, selected, general, flip
function drawCounter(ctx, def, fac, x, y, size, opts = {}) {
  const s = size, half = s / 2, r = s * 0.12;
  const side = opts.side ?? 0;
  ctx.save();
  if (opts.spent) ctx.globalAlpha = 0.72;
  // drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x - half + s * 0.06, y - half + s * 0.08, s, s, r);
  ctx.fill();
  // frame: gilded for the player, dark iron for the enemy
  const fg = ctx.createLinearGradient(x - half, y - half, x + half, y + half);
  if (side === 0) { fg.addColorStop(0, '#f3dc8e'); fg.addColorStop(0.5, '#b8902f'); fg.addColorStop(1, '#6e521a'); }
  else { fg.addColorStop(0, '#9a9a9a'); fg.addColorStop(0.5, '#4b4b4b'); fg.addColorStop(1, '#1b1b1b'); }
  ctx.fillStyle = fg;
  roundRect(ctx, x - half, y - half, s, s, r);
  ctx.fill();
  // face in faction colour
  const inset = s * 0.07;
  const g = ctx.createLinearGradient(x - half, y - half, x + half, y + half);
  g.addColorStop(0, shade(fac.color, 0.18));
  g.addColorStop(1, shade(fac.color, -0.35));
  ctx.fillStyle = g;
  roundRect(ctx, x - half + inset, y - half + inset, s - inset * 2, s - inset * 2, r * 0.7);
  ctx.fill();
  // cloth texture
  ctx.save();
  ctx.clip();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = ctx.createPattern(grainCanvas(), 'repeat');
  ctx.fillRect(x - half, y - half, s, s);
  ctx.restore();
  // icon
  const iconCol = luminance(fac.color) > 0.6 ? '#1d1a16' : fac.accent;
  ctx.save();
  ctx.translate(x, y - s * 0.06);
  const k = s / 100 * 0.56;
  ctx.scale(opts.flip ? -k : k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.save(); ctx.translate(3, 4); (ICONS[def.icon] || ICONS.banner)(ctx); ctx.restore();
  ctx.fillStyle = iconCol; ctx.strokeStyle = iconCol;
  (ICONS[def.icon] || ICONS.banner)(ctx);
  ctx.restore();
  // stats strip
  const stripH = s * 0.22;
  ctx.fillStyle = 'rgba(15,10,5,0.62)';
  ctx.fillRect(x - half + inset, y + half - inset - stripH, s - inset * 2, stripH);
  ctx.fillStyle = '#f1e7cf';
  ctx.font = `600 ${Math.round(s * 0.17)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const atkTxt = def.rng ? `${def.atk}(${def.ratk})` : `${def.atk}`;
  ctx.fillText(`${atkTxt}-${def.def}-${def.mv}`, x, y + half - inset - stripH / 2 + 0.5);
  // strength bar
  if (opts.hp !== undefined) {
    const frac = Math.max(0, opts.hp / opts.maxHp);
    const bw = s - inset * 2 - 4, bh = Math.max(2, s * 0.05);
    const by = y + half - inset - stripH - bh - 1;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - bw / 2, by, bw, bh);
    ctx.fillStyle = frac > 0.6 ? '#7fae4a' : frac > 0.3 ? '#d4a635' : '#c2412f';
    ctx.fillRect(x - bw / 2, by, bw * frac, bh);
  }
  // general's star
  if (opts.general) {
    ctx.fillStyle = '#f4d35e';
    ctx.strokeStyle = '#3a2a08';
    ctx.lineWidth = 1;
    star(ctx, x + half - s * 0.17, y - half + s * 0.17, s * 0.12, s * 0.05, 5);
    ctx.stroke();
  }
  // selection glow
  if (opts.selected) {
    ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 12;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
    roundRect(ctx, x - half - 2, y - half - 2, s + 4, s + 4, r);
    ctx.stroke();
  }
  ctx.restore();
}

// small helper to render a counter into its own canvas (for UI lists)
function counterCanvas(def, fac, size, side = 0) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = c.height = Math.round((size + 6) * dpr);
  c.style.width = c.style.height = (size + 6) + 'px';
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  drawCounter(x, def, fac, size / 2 + 1, size / 2 + 1, size, { side });
  return c;
}

function armsCanvas(fac, w) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const h = Math.ceil(w * 1.2) + 4;
  c.width = Math.round((w + 4) * dpr); c.height = Math.round(h * dpr);
  c.style.width = (w + 4) + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  drawArms(x, fac, w / 2 + 2, h / 2, w);
  return c;
}
