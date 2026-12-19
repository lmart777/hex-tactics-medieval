// ---------------------------------------------------------------------------
// Random battlefield generator. Each map rolls a landscape type and a season:
// river valleys, two rivers, a river across the field, open steppe, deep
// forest, highlands, lake districts and fenland.
// ---------------------------------------------------------------------------
'use strict';

const DEPLOY_COLS = 3;   // width of each side's deployment zone

// hills / forest / marsh: noise thresholds (lower = more of it)
// rivers: list of river kinds to carve; lakes: number of lakes
// hills / forest / marsh: share of the board (open fields stay dominant)
// rivers: list of river kinds to carve; lakes: number of lakes
const LANDSCAPES = [
  { id: 'valley',   name: 'River valley',      hills: 0.07, forest: 0.09, marsh: 0.03, rivers: ['ns'],          lakes: 0 },
  { id: 'twin',     name: 'Two rivers',        hills: 0.06, forest: 0.08, marsh: 0.03, rivers: ['ns', 'trib'],  lakes: 0 },
  { id: 'across',   name: 'River crossing',    hills: 0.07, forest: 0.09, marsh: 0.03, rivers: ['we'],          lakes: 0 },
  { id: 'steppe',   name: 'Open steppe',       hills: 0.03, forest: 0.02, marsh: 0.01, rivers: [],              lakes: 0, kurgans: 3 },
  { id: 'forest',   name: 'Forest borderland', hills: 0.05, forest: 0.22, marsh: 0.03, rivers: ['stream'],      lakes: 0 },
  { id: 'highland', name: 'Highlands',         hills: 0.20, forest: 0.07, marsh: 0.01, rivers: [],              lakes: 1 },
  { id: 'lakes',    name: 'Lake district',     hills: 0.06, forest: 0.08, marsh: 0.05, rivers: [],              lakes: 2 },
  { id: 'fens',     name: 'Fenland',           hills: 0.03, forest: 0.07, marsh: 0.10, rivers: ['ns'],          lakes: 1 },
];
const SEASONS = ['summer', 'summer', 'late summer', 'autumn', 'winter'];

const WATER = new Set(['river', 'lake', 'ford', 'bridge']);

function generateMap(seed) {
  // retry with a new seed until both deployment zones are connected
  for (let attempt = 0; attempt < 30; attempt++) {
    const m = tryGenerate(seed + attempt * 7919);
    if (m) return m;
  }
  return tryGenerate(seed, true);
}

function tryGenerate(seed, force = false) {
  const rand = mulberry32(seed);
  const land = LANDSCAPES[Math.floor(rand() * LANDSCAPES.length)];
  const season = SEASONS[Math.floor(rand() * SEASONS.length)];
  const noiseE = makeNoise(rand), noiseF = makeNoise(rand), noiseM = makeNoise(rand);
  const grid = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push({ c, r, t: 'plains', v: rand(), farm: false, owner: null });
    grid.push(row);
  }
  const at = (c, r) => grid[r][c];
  const freq = 0.22 + rand() * 0.14;

  // --- elevation & woods from layered noise; the landscape sets how much
  // of the board each covers, so open ground always dominates
  const total = ROWS * COLS;
  const elev = [], wood = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    elev.push({ c, r, v: noiseE(c * freq, r * freq) * 0.7 + noiseE(c * 0.7 + 50, r * 0.7) * 0.3 });
    wood.push({ c, r, v: noiseF(c * freq * 1.2, r * freq * 1.2) * 0.75 + noiseF(c * 0.9 + 9, r * 0.9) * 0.25 });
  }
  elev.sort((a, b) => b.v - a.v).slice(0, Math.round(total * land.hills)).forEach(h => { at(h.c, h.r).t = 'hills'; });
  wood.sort((a, b) => b.v - a.v).filter(h => at(h.c, h.r).t === 'plains')
    .slice(0, Math.round(total * land.forest)).forEach(h => { at(h.c, h.r).t = 'forest'; });
  // steppe burial mounds
  for (let i = 0; i < (land.kurgans || 0); i++) {
    const c = DEPLOY_COLS + Math.floor(rand() * (COLS - DEPLOY_COLS * 2)), r = Math.floor(rand() * ROWS);
    at(c, r).t = 'hills';
  }

  // --- lakes: blobs of 3-7 hexes with marshy shores
  const lakes = [];
  for (let i = 0; i < land.lakes; i++) {
    const c0 = DEPLOY_COLS + 2 + Math.floor(rand() * (COLS - DEPLOY_COLS * 2 - 4));
    const r0 = 1 + Math.floor(rand() * (ROWS - 2));
    const size = 3 + Math.floor(rand() * 3);
    const blob = [{ c: c0, r: r0 }];
    const inBlob = new Set([key(c0, r0)]);
    while (blob.length < size) {
      const b = blob[Math.floor(rand() * blob.length)];
      const nbs = neighbors(b.c, b.r).filter(n => n.c >= DEPLOY_COLS + 1 && n.c < COLS - DEPLOY_COLS - 1 && !inBlob.has(key(n.c, n.r)));
      if (!nbs.length) break;
      const n = nbs[Math.floor(rand() * nbs.length)];
      blob.push(n); inBlob.add(key(n.c, n.r));
    }
    for (const b of blob) at(b.c, b.r).t = 'lake';
    for (const b of blob) for (const n of neighbors(b.c, b.r)) {
      const h = at(n.c, n.r);
      if (h.t !== 'lake' && rand() < 0.25) h.t = 'marsh';
    }
    lakes.push(blob);
  }

  // --- rivers
  const rivers = [];
  for (const kind of land.rivers) {
    let path = null;
    if (kind === 'ns' || kind === 'stream') path = carveNS(rand, at);
    else if (kind === 'we') path = carveWE(rand, at);
    else if (kind === 'trib' && rivers.length) path = carveTributary(rand, at, rivers[0]);
    if (!path || path.length < 3) continue;
    for (const h of path) if (at(h.c, h.r).t !== 'bridge' && at(h.c, h.r).t !== 'ford') at(h.c, h.r).t = 'river';
    rivers.push(path);
  }
  for (const path of rivers) {
    placeCrossings(rand, at, path, path.length > 10 ? (rand() < 0.5 ? 3 : 4) : 2);
  }

  // --- marshes along banks and in low pockets (fixed share of the board)
  const waterSet = h => h.t === 'river' || h.t === 'lake';
  const bog = [];
  for (let r = 0; r < ROWS; r++) for (let c = DEPLOY_COLS; c < COLS - DEPLOY_COLS; c++) {
    const h = at(c, r);
    if (h.t !== 'plains' && h.t !== 'forest') continue;
    const nearWater = neighbors(c, r).some(nb => waterSet(at(nb.c, nb.r)));
    bog.push({ h, v: noiseM(c * 0.4, r * 0.4) + (nearWater ? 0.3 : 0) + rand() * 0.15 });
  }
  const already = grid.flat().filter(h => h.t === 'marsh').length;
  bog.sort((a, b) => b.v - a.v).slice(0, Math.max(0, Math.round(total * land.marsh) - already)).forEach(b => { b.h.t = 'marsh'; });
  // crossings need dry approaches so guns can use them too
  for (const path of rivers) for (const p of path) {
    const t = at(p.c, p.r).t;
    if (t !== 'ford' && t !== 'bridge') continue;
    for (const n of neighbors(p.c, p.r)) if (at(n.c, n.r).t === 'marsh') at(n.c, n.r).t = 'plains';
  }

  // --- villages: two per side plus one in the middle, spaced apart
  const villages = [];
  const okVillage = h => h.t === 'plains' || h.t === 'forest' || h.t === 'hills';
  const placeVillage = (cMin, cMax) => {
    for (let tries = 0; tries < 300; tries++) {
      const vc = cMin + Math.floor(rand() * (cMax - cMin + 1));
      const vr = 1 + Math.floor(rand() * (ROWS - 2));
      const h = at(vc, vr);
      if (!okVillage(h)) continue;
      if (villages.some(v => hexDist(v.c, v.r, vc, vr) < 4)) continue;
      h.t = 'village';
      villages.push({ c: vc, r: vr });
      return;
    }
  };
  const mid = Math.floor(COLS / 2);
  placeVillage(DEPLOY_COLS + 1, mid - 3);
  placeVillage(DEPLOY_COLS + 1, mid - 3);
  placeVillage(mid + 2, COLS - DEPLOY_COLS - 2);
  placeVillage(mid + 2, COLS - DEPLOY_COLS - 2);
  placeVillage(mid - 3, mid + 2);
  for (const v of villages) for (const nb of neighbors(v.c, v.r)) {
    const h = at(nb.c, nb.r);
    if (h.t === 'plains' && rand() < 0.7) h.farm = true;
  }

  // deployment zones: no marsh
  for (let r = 0; r < ROWS; r++) for (const c of [0, 1, 2, COLS - 1, COLS - 2, COLS - 3]) {
    if (at(c, r).t === 'marsh') at(c, r).t = 'plains';
  }

  const map = { seed, grid, rivers, lakes, villages, landscape: land, season };
  if (!force && !connected(map)) return null;
  return map;
}

// river flowing north to south through the middle third
function carveNS(rand, at) {
  const path = [];
  const lo = DEPLOY_COLS + 3, hi = COLS - DEPLOY_COLS - 4;
  let c = lo + Math.floor(rand() * (hi - lo + 1)), r = 0, lastSide = false;
  while (r < ROWS) {
    path.push({ c, r });
    if (!lastSide && rand() < 0.16) {
      const nc = c + (rand() < 0.5 ? -1 : 1);
      if (nc >= lo && nc <= hi) { c = nc; lastSide = true; continue; }
    }
    lastSide = false;
    const downs = ODD_R_DIRS[r & 1].filter(([, dr]) => dr === 1).map(([dc]) => c + dc).filter(nc => nc >= lo && nc <= hi);
    c = downs[Math.floor(rand() * downs.length)] ?? c;
    r += 1;
  }
  return path;
}

// river flowing west to east across the whole field
function carveWE(rand, at) {
  const path = [];
  let r = 4 + Math.floor(rand() * (ROWS - 8)), c = 0;
  let steps = 0;
  while (c < COLS && steps++ < 80) {
    path.push({ c, r });
    const roll = rand();
    if (roll < 0.25 && r > 2) {        // drift north-east
      const [dc] = ODD_R_DIRS[r & 1][1]; c += dc; r -= 1;
    } else if (roll < 0.5 && r < ROWS - 3) { // drift south-east
      const [dc] = ODD_R_DIRS[r & 1][5]; c += dc; r += 1;
    } else c += 1;
  }
  return path;
}

// tributary from the north or south edge that joins the main river
function carveTributary(rand, at, main) {
  const fromTop = rand() < 0.5;
  const side = rand() < 0.5 ? -1 : 1;
  const mainRow = fromTop ? main.slice(0, Math.ceil(main.length / 2)) : main.slice(Math.floor(main.length / 2));
  const joinAt = mainRow[Math.floor(rand() * mainRow.length)];
  let c = Math.max(DEPLOY_COLS + 1, Math.min(COLS - DEPLOY_COLS - 2, joinAt.c + side * (4 + Math.floor(rand() * 2))));
  let r = fromTop ? 0 : ROWS - 1;
  const mainSet = new Set(main.map(h => key(h.c, h.r)));
  const path = [];
  for (let steps = 0; steps < 40; steps++) {
    if (mainSet.has(key(c, r))) break;
    path.push({ c, r });
    const j = neighbors(c, r).find(n => mainSet.has(key(n.c, n.r)));
    if (j) { path.join = j; break; }
    // step towards the junction
    const opts = neighbors(c, r).filter(n => !path.some(p => p.c === n.c && p.r === n.r));
    opts.sort((a, b) => hexDist(a.c, a.r, joinAt.c, joinAt.r) - hexDist(b.c, b.r, joinAt.c, joinAt.r) + (rand() - 0.5) * 0.8);
    if (!opts.length) break;
    ({ c, r } = opts[0]);
  }
  return path;
}

// A crossing works only where the river runs straight through the hex, so
// there is dry land on both banks next to it.
function crossingOk(at, path, i) {
  const h = path[i], prev = path[i - 1], next = path[i + 1];
  if (!prev || !next) return false;
  const ring = ODD_R_DIRS[h.r & 1].map(([dc, dr]) => ({ c: h.c + dc, r: h.r + dr }));
  const idx = p => ring.findIndex(n => n.c === p.c && n.r === p.r);
  const a = idx(prev), b = idx(next);
  if (a < 0 || b < 0) return false;
  const gap = (b - a + 6) % 6;
  if (gap < 2 || gap > 4) return false; // prev and next touch: a bend
  const dry = n => inBounds(n.c, n.r) && !WATER.has(at(n.c, n.r).t);
  const arc1 = [], arc2 = [];
  for (let k = 1; k < gap; k++) arc1.push(ring[(a + k) % 6]);
  for (let k = 1; k < 6 - gap; k++) arc2.push(ring[(b + k) % 6]);
  return arc1.some(dry) && arc2.some(dry);
}

function placeCrossings(rand, at, path, n) {
  const ok = [];
  for (let i = 1; i < path.length - 1; i++) if (crossingOk(at, path, i)) ok.push(i);
  if (!ok.length) return;
  const chosen = [];
  for (let k = 0; k < n; k++) {
    const target = (k + 0.5) * path.length / n;
    const cand = ok.filter(i => chosen.every(j => Math.abs(i - j) >= 3))
      .sort((x, y) => Math.abs(x - target) - Math.abs(y - target));
    if (cand.length) chosen.push(cand[0]);
  }
  const bridgeIdx = Math.floor(rand() * chosen.length);
  chosen.forEach((i, k) => { const h = path[i]; at(h.c, h.r).t = k === bridgeIdx ? 'bridge' : 'ford'; });
}

// infantry can walk from the west edge to the east edge
function connected(map) {
  const pass = (c, r) => TERRAIN[map.grid[r][c].t].cost.inf < 99;
  const seen = new Set();
  const q = [];
  for (let r = 0; r < ROWS; r++) if (pass(0, r)) { q.push({ c: 0, r }); seen.add(key(0, r)); }
  while (q.length) {
    const h = q.pop();
    if (h.c === COLS - 1) return true;
    for (const n of neighbors(h.c, h.r)) {
      const k = key(n.c, n.r);
      if (!seen.has(k) && pass(n.c, n.r)) { seen.add(k); q.push(n); }
    }
  }
  return false;
}

function isDeployHex(side, c) {
  return side === 0 ? c < DEPLOY_COLS : c >= COLS - DEPLOY_COLS;
}
