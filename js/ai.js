// ---------------------------------------------------------------------------
// Computer opponent: army building, deployment and a greedy tactical AI that
// scores every reachable hex and every attack it could make from there.
// ---------------------------------------------------------------------------
'use strict';

function buildRandomArmy(facId, era, budget = BUDGET, existing = [], rand = Math.random) {
  const pool = unitsFor(facId, era);
  const army = existing.slice();
  let spent = army.reduce((s, id) => s + natUnit(id, facId).cost, 0);
  const count = id => army.filter(x => x === id).length;
  const canAdd = d => spent + d.cost <= budget && count(d.id) < (d.max ?? MAX_COPIES);
  const add = d => { army.push(d.id); spent += d.cost; };

  const cmds = pool.filter(u => u.cat === 'cmd').sort((a, b) => b.cost - a.cost);
  if (!army.some(id => natUnit(id, facId).cat === 'cmd') && cmds.length) {
    const pick = cmds.find(canAdd);
    if (pick) add(pick);
  }
  if (rand() < 0.35) { const extra = cmds.filter(canAdd).pop(); if (extra && budget - spent > 400) add(extra); }

  const weights = { inf: 0.48, cav: 0.34, art: 0.18 };
  let fails = 0;
  while (fails < 40) {
    let x = rand(), cat = 'inf';
    for (const [k, w] of Object.entries(weights)) { if (x < w) { cat = k; break; } x -= w; }
    const opts = pool.filter(u => u.cat === cat && canAdd(u));
    if (!opts.length) { fails++; continue; }
    // prefer better units a little: weight by cost
    const tot = opts.reduce((s, u) => s + Math.sqrt(u.cost), 0);
    let y = rand() * tot, chosen = opts[0];
    for (const u of opts) { y -= Math.sqrt(u.cost); if (y <= 0) { chosen = u; break; } }
    add(chosen);
  }
  return army;
}

function unitRole(u) {
  if (u.def.cat === 'cmd') return 'cmd';
  if (u.def.cat === 'art') return 'art';
  if (u.def.rng && u.def.ratk >= u.def.atk) return u.def.cat === 'cav' ? 'cavMissile' : 'missile';
  return u.def.cat === 'cav' ? 'cav' : 'melee';
}

function deployArmy(G, side) {
  const cols = side === 0 ? [2, 1, 0] : [COLS - 3, COLS - 2, COLS - 1];
  const mid = (ROWS - 1) / 2;
  const centreOut = [...Array(ROWS).keys()].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  const used = new Set();
  const free = (c, r, u) => !used.has(key(c, r)) && moveCost(G, u, c, r) < 99;
  const place = (u, c, r) => { u.c = c; u.r = r; used.add(key(c, r)); };
  const tryPlace = (u, colIdxs, rows) => {
    for (const ci of colIdxs) for (const r of rows) if (free(cols[ci], r, u)) { place(u, cols[ci], r); return true; }
    return false;
  };
  const mine = G.units.filter(u => u.side === side);
  const order = { melee: 0, cav: 1, missile: 2, cavMissile: 3, art: 4, cmd: 5 };
  mine.sort((a, b) => order[unitRole(a)] - order[unitRole(b)]);
  for (const u of mine) {
    const role = unitRole(u);
    let ok = false;
    if (role === 'melee') ok = tryPlace(u, [0], centreOut);
    else if (role === 'cav' || role === 'cavMissile') ok = tryPlace(u, [0, 1], centreOut);
    else if (role === 'missile') ok = tryPlace(u, [1, 0], centreOut);
    else ok = tryPlace(u, [2, 1], centreOut);
    if (!ok) tryPlace(u, [0, 1, 2], centreOut);
  }
}

// ----------------------------------------------------------------- tactics
function aiOrder(u) {
  return { art: 0, missile: 1, cavMissile: 2, melee: 3, cav: 4, cmd: 5 }[unitRole(u)];
}

function evalAttacks(G, u, c, r, movedDist, moved) {
  const save = { c: u.c, r: u.r, movedDist: u.movedDist, moved: u.moved };
  u.c = c; u.r = r; u.movedDist = movedDist; u.moved = moved;
  let best = null;
  for (const t of attackTargets(G, u, c, r, moved)) {
    const f = forecast(G, u, t.target, t.ranged);
    const tgt = t.target;
    let v = f.dmg / tgt.maxHp * tgt.def.cost - f.ret / u.maxHp * u.def.cost * (u.general ? 3 : 0.8);
    if (f.dmg >= tgt.hp) v += tgt.def.cost * 0.5;
    if (tgt.general) v += 40;
    if (!best || v > best.v) best = { v, ...t };
  }
  Object.assign(u, save);
  return best;
}

function positionScore(G, u, c, r) {
  const role = unitRole(u);
  const t = terrainAt(G, c, r);
  let s = (TERRAIN[t].def - 1) * 14;
  if (t === 'village') s += G.map.grid[r][c].owner === u.side ? 4 : 14;
  const enemies = enemiesOf(G, u.side);
  if (!enemies.length) return s;
  let dE = Infinity;
  for (const e of enemies) dE = Math.min(dE, hexDist(c, r, e.c, e.r));
  if (role === 'cmd') {
    const friends = friendsOf(G, u.side).filter(f => f.uid !== u.uid && hexDist(c, r, f.c, f.r) <= u.def.aura).length;
    s += friends * 6;
    if (dE <= 2) s -= 45;
    if (dE <= 1) s -= 80;
    s -= Math.max(0, dE - 5) * 2;
  } else if (role === 'missile' || role === 'art' || role === 'cavMissile') {
    const rng = u.def.rng + (t === 'hills' ? 1 : 0);
    s -= Math.abs(dE - rng) * 3;
    if (dE === 1) s -= 18;
  } else {
    s -= dE * 2.5;
  }
  return s;
}

function aiPlan(G, u) {
  const options = [{ c: u.c, r: u.r, path: [], movedDist: 0 }];
  for (const v of reachable(G, u).values()) options.push({ c: v.c, r: v.r, path: v.path, movedDist: v.path.length });
  let best = null;
  for (const o of options) {
    const moved = o.path.length > 0;
    let s = positionScore(G, u, o.c, o.r);
    const atk = evalAttacks(G, u, o.c, o.r, o.movedDist, moved || u.moved);
    // only take attacks worth making
    if (atk && atk.v > 0) s += atk.v;
    s += Math.random() * 0.5;
    if (!best || s > best.s) best = { s, ...o, attack: atk && atk.v > 0 ? atk : null };
  }
  return best;
}
