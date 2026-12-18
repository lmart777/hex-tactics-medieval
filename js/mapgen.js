// ---------------------------------------------------------------------------
// Random battlefield generator: hills, forests, a river with crossings,
// marshes along the banks and villages as objectives.
// ---------------------------------------------------------------------------
'use strict';

const DEPLOY_COLS = 3;   // width of each side's deployment zone

function generateMap(seed) {
  const rand = mulberry32(seed);
  const noiseE = makeNoise(rand);
  const noiseF = makeNoise(rand);
  const noiseM = makeNoise(rand);
  const grid = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push({ c, r, t: 'plains', v: rand(), farm: false, owner: null });
    grid.push(row);
  }
  const at = (c, r) => grid[r][c];

  // --- elevation & woods from layered noise
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const e = noiseE(c * 0.28, r * 0.28) * 0.7 + noiseE(c * 0.7 + 50, r * 0.7) * 0.3;
      const f = noiseF(c * 0.33, r * 0.33) * 0.75 + noiseF(c * 0.9 + 9, r * 0.9) * 0.25;
      if (e > 0.64) at(c, r).t = 'hills';
      else if (f > 0.6) at(c, r).t = 'forest';
    }
  }

  // --- river flowing roughly north to south through the middle third
  const river = [];
  let c = 7 + Math.floor(rand() * (COLS - 14));
  let r = 0;
  let lastSide = 0;
  while (r < ROWS) {
    river.push({ c, r });
    at(c, r).t = 'river';
    // mostly flow downwards, sometimes meander sideways once
    if (rand() < 0.18 && lastSide === 0) {
      const dir = rand() < 0.5 ? -1 : 1;
      const nc = c + dir;
      if (nc >= DEPLOY_COLS + 3 && nc < COLS - DEPLOY_COLS - 3) { c = nc; lastSide = dir; continue; }
    }
    lastSide = 0;
    const downs = ODD_R_DIRS[r & 1].filter(([, dr]) => dr === 1).map(([dc]) => c + dc)
      .filter(nc => nc >= DEPLOY_COLS + 3 && nc < COLS - DEPLOY_COLS - 3);
    c = downs[Math.floor(rand() * downs.length)] ?? c;
    r += 1;
  }

  // --- crossings: one bridge and two or three fords spread along the river
  const n = river.length;
  const nCross = rand() < 0.5 ? 3 : 4;
  const crossIdx = [];
  for (let i = 0; i < nCross; i++) {
    const base = Math.floor((i + 0.5) * n / nCross);
    const jitter = Math.floor((rand() - 0.5) * 2);
    crossIdx.push(Math.max(0, Math.min(n - 1, base + jitter)));
  }
  const bridgeAt = Math.floor(rand() * crossIdx.length);
  crossIdx.forEach((idx, i) => { const h = river[idx]; at(h.c, h.r).t = i === bridgeAt ? 'bridge' : 'ford'; });

  // --- marshes on the river banks and in low noise pockets
  const riverSet = new Set(river.map(h => key(h.c, h.r)));
  for (let r2 = 0; r2 < ROWS; r2++) {
    for (let c2 = DEPLOY_COLS; c2 < COLS - DEPLOY_COLS; c2++) {
      const h = at(c2, r2);
      if (h.t !== 'plains' && h.t !== 'forest') continue;
      const nearRiver = neighbors(c2, r2).some(nb => riverSet.has(key(nb.c, nb.r)));
      const m = noiseM(c2 * 0.4, r2 * 0.4);
      if ((nearRiver && rand() < 0.22) || m > 0.78) h.t = 'marsh';
    }
  }

  // --- villages: two per side plus one near the river, spaced apart
  const villages = [];
  const okVillage = (h) => h.t === 'plains' || h.t === 'forest' || h.t === 'hills';
  const placeVillage = (cMin, cMax) => {
    for (let tries = 0; tries < 200; tries++) {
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

  // farmland around villages (visual only)
  for (const v of villages) {
    for (const nb of neighbors(v.c, v.r)) {
      const h = at(nb.c, nb.r);
      if (h.t === 'plains' && rand() < 0.7) h.farm = true;
    }
  }

  // deployment zones: keep them usable (no marsh, at most a few woods)
  for (let r2 = 0; r2 < ROWS; r2++) {
    for (const c2 of [0, 1, 2, COLS - 1, COLS - 2, COLS - 3]) {
      const h = at(c2, r2);
      if (h.t === 'marsh') h.t = 'plains';
    }
  }

  return { seed, grid, river, villages };
}

function isDeployHex(side, c) {
  return side === 0 ? c < DEPLOY_COLS : c >= COLS - DEPLOY_COLS;
}
