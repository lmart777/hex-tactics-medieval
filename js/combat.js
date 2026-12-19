// ---------------------------------------------------------------------------
// Rules: movement, targeting, combat resolution and victory checks.
// The `G` object (game state) is created in game.js.
// ---------------------------------------------------------------------------
'use strict';

function unitAt(G, c, r) {
  return G.units.find(u => u.alive && u.c === c && u.r === r) || null;
}
function terrainAt(G, c, r) { return G.map.grid[r][c].t; }
function hasTrait(u, t) { return u.def.traits.includes(t); }
function enemiesOf(G, side) { return G.units.filter(u => u.alive && u.side !== side); }
function friendsOf(G, side) { return G.units.filter(u => u.alive && u.side === side); }

function moveCost(G, u, c, r) {
  const t = terrainAt(G, c, r);
  if (t === 'forest' && u.def.forestWalk) return u.def.cat === 'art' ? 2 : u.def.cat === 'cav' ? 2 : 1;
  return TERRAIN[t].cost[u.def.cat];
}

function inEnemyZoc(G, u, c, r) {
  return neighbors(c, r).some(nb => {
    const o = unitAt(G, nb.c, nb.r);
    return o && o.side !== u.side;
  });
}

// Dijkstra over the hex grid. Friendly units can be passed through but not
// stopped on; entering a hex next to an enemy ends movement (zone of control).
function reachable(G, u) {
  const out = new Map();
  if (u.moved) return out;
  const start = key(u.c, u.r);
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const open = [{ c: u.c, r: u.r, d: 0 }];
  while (open.length) {
    open.sort((a, b) => a.d - b.d);
    const cur = open.shift();
    const ck = key(cur.c, cur.r);
    if (cur.d > dist.get(ck)) continue;
    if (ck !== start && inEnemyZoc(G, u, cur.c, cur.r)) continue; // cannot move further
    for (const nb of neighbors(cur.c, cur.r)) {
      const occ = unitAt(G, nb.c, nb.r);
      if (occ && occ.side !== u.side) continue;
      const cost = moveCost(G, u, nb.c, nb.r);
      if (cost >= 99) continue;
      const nd = cur.d + cost;
      if (nd > u.def.mv) continue;
      const nk = key(nb.c, nb.r);
      if (dist.has(nk) && dist.get(nk) <= nd) continue;
      dist.set(nk, nd);
      prev.set(nk, ck);
      open.push({ c: nb.c, r: nb.r, d: nd });
    }
  }
  for (const [k, d] of dist) {
    if (k === start) continue;
    const [c, r] = k.split(',').map(Number);
    if (unitAt(G, c, r)) continue; // occupied by a friend
    const path = [];
    let p = k;
    while (p && p !== start) { path.unshift(p); p = prev.get(p); }
    out.set(k, { c, r, cost: d, path: path.map(s => s.split(',').map(Number)) });
  }
  return out;
}

function missileRange(G, u) {
  if (!u.def.rng) return 0;
  return u.def.rng + (terrainAt(G, u.c, u.r) === 'hills' ? 1 : 0);
}

function canShoot(u) {
  if (!u.def.rng) return false;
  if (hasTrait(u, 'gun') && u.moved) return false;
  return true;
}

// Targets this unit can attack from (c, r) right now.
// Returns [{ target, ranged }]
function attackTargets(G, u, c = u.c, r = u.r, hypotheticalMoved = u.moved) {
  if (u.attacked) return [];
  const res = [];
  const fake = { ...u, c, r, moved: hypotheticalMoved };
  const rng = missileRange(G, fake);
  for (const e of enemiesOf(G, u.side)) {
    const d = hexDist(c, r, e.c, e.r);
    if (d === 1) res.push({ target: e, ranged: false });
    else if (rng && d <= rng && canShoot(fake)) res.push({ target: e, ranged: true });
  }
  return res;
}

function auraBonus(G, u, c = u.c, r = u.r) {
  let best = 0;
  for (const f of friendsOf(G, u.side)) {
    if (f.uid === u.uid || !f.def.aura) continue;
    if (hexDist(c, r, f.c, f.r) <= f.def.aura) best = Math.max(best, f.def.auraBonus);
  }
  return best;
}

function strengthFactor(u) { return 0.5 + 0.5 * u.hp / u.maxHp; }

// Core strike: returns expected damage (before randomness) and notes.
function strikeValue(G, att, def, ranged, from, opts = {}) {
  const notes = [];
  const defT = terrainAt(G, def.c, def.r);
  let A = ranged ? att.def.ratk : att.def.atk;
  const aura = auraBonus(G, att, from.c, from.r);
  if (aura) { A *= 1 + aura; notes.push('leadership'); }
  const isCharge = !ranged && !opts.retaliation && hasTrait(att, 'charge') && (opts.movedDist ?? att.movedDist) >= 2 &&
    !NO_CHARGE_TERRAIN.has(defT) && !hasTrait(def, 'antiCav') && !hasTrait(def, 'fort');
  if (isCharge) { A *= 1 + (att.def.chargeBonus ?? 0.4); notes.push('charge'); }
  if (hasTrait(att, 'antiCav') && def.def.cat === 'cav') { A *= 1.5; notes.push('anti-cavalry'); }
  if (!ranged && att.def.cat === 'cav' && defT === 'forest') { A *= 0.8; notes.push('woods'); }
  if (!ranged && !opts.retaliation) {
    const support = neighbors(def.c, def.r).filter(nb => {
      const o = unitAt(G, nb.c, nb.r);
      return o && o.uid !== att.uid && o.side === att.side;
    }).length;
    if (support) { A *= 1 + 0.1 * Math.min(3, support); notes.push(`flank x${support}`); }
  }
  let D = def.def.def * TERRAIN[defT].def * (1 + auraBonus(G, def));
  if (hasTrait(def, 'antiCav') && att.def.cat === 'cav') D *= 1.5;
  if (hasTrait(def, 'fort')) D *= 1.25;
  let dmg = 4.5 * A / (A + D) * strengthFactor(att);
  if (ranged && hasTrait(def, 'armored')) { dmg *= 0.7; notes.push('armour'); }
  if (opts.retaliation) dmg *= 0.6;
  return { dmg, notes, charge: isCharge };
}

function forecast(G, att, def, ranged) {
  const s = strikeValue(G, att, def, ranged, att);
  let ret = 0;
  if (!ranged) {
    const hpAfter = Math.max(0, def.hp - s.dmg);
    if (hpAfter > 0) {
      const ghost = { ...def, hp: hpAfter };
      ret = strikeValue(G, ghost, att, false, def, { retaliation: true }).dmg;
    }
  }
  return { dmg: s.dmg, ret, notes: s.notes };
}

function rollDamage(expected, rand) {
  const v = expected * (0.75 + rand() * 0.5);
  const fl = Math.floor(v);
  return fl + (rand() < v - fl ? 1 : 0);
}

// Resolves an attack, mutating state. Returns a description for the log.
function resolveAttack(G, att, def, ranged) {
  const rand = Math.random;
  const s = strikeValue(G, att, def, ranged, att);
  const dmg = Math.min(def.hp, rollDamage(s.dmg, rand));
  def.hp -= dmg;
  let ret = 0;
  if (def.hp <= 0) { def.alive = false; def.hp = 0; }
  else if (!ranged) {
    const r = strikeValue(G, def, att, false, def, { retaliation: true });
    ret = Math.min(att.hp, rollDamage(r.dmg, rand));
    att.hp -= ret;
    if (att.hp <= 0) { att.alive = false; att.hp = 0; }
  }
  att.attacked = true;
  att.moved = true; // no moving after attacking
  return { dmg, ret, notes: s.notes, killed: !def.alive, lost: !att.alive, charge: s.charge };
}

function armyValue(G, side) {
  return friendsOf(G, side).reduce((s, u) => s + u.def.cost * u.hp / u.maxHp, 0);
}

function villagesHeld(G, side) {
  return G.map.villages.filter(v => G.map.grid[v.r][v.c].owner === side).length;
}

function battleScore(G, side) {
  const enemy = 1 - side;
  return villagesHeld(G, side) * VILLAGE_POINTS + Math.round(G.initialValue[enemy] - armyValue(G, enemy));
}

// Returns null while the battle goes on, otherwise { winner, reason }
function checkVictory(G, endOfTurn = false) {
  for (const side of [0, 1]) {
    const gen = G.units.find(u => u.side === side && u.general);
    if (gen && !gen.alive) return { winner: 1 - side, reason: `${G.sides[side].fac.name}'s general has fallen and the army flees the field.` };
  }
  for (const side of [0, 1]) {
    if (armyValue(G, side) <= G.initialValue[side] * ROUT_FRACTION + 0.01)
      return { winner: 1 - side, reason: `${G.sides[side].fac.name} has lost two thirds of its strength and is routed.` };
  }
  if (endOfTurn && G.turn > TURN_LIMIT) {
    const a = battleScore(G, 0), b = battleScore(G, 1);
    if (a === b) return { winner: -1, reason: `Night falls with the armies evenly matched (${a} : ${b}).` };
    return { winner: a > b ? 0 : 1, reason: `Night falls after ${TURN_LIMIT} turns. Victory points ${a} : ${b}.` };
  }
  return null;
}
