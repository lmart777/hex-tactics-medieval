// ---------------------------------------------------------------------------
// Game flow and user interface: setup -> muster -> deployment -> battle.
// ---------------------------------------------------------------------------
'use strict';

const $ = sel => document.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const FAC = Object.fromEntries(FACTIONS.map(f => [f.id, f]));
const sleep = ms => new Promise(res => setTimeout(res, ms));

const setup = { era: ERAS[1], playerFac: null, enemyFac: 'random', army: [], filter: 'all' };
let G = null;          // battle state
let view = null;       // canvas & render state

// =========================================================== SETUP SCREEN
function showScreen(id) {
  for (const s of ['setup', 'muster', 'battle']) $('#screen-' + s).classList.toggle('hidden', s !== id);
  $('#topbar-battle').classList.toggle('hidden', id !== 'battle');
}

function renderSetup() {
  $('#budget-hint').textContent = BUDGET;
  const eraList = $('#era-list');
  eraList.innerHTML = '';
  for (const era of ERAS) {
    const card = el('div', 'era-card' + (era === setup.era ? ' sel' : ''),
      `<b>${era.name}</b><span class="years">${era.from}–${era.to}</span><p>${era.desc}</p>`);
    card.onclick = () => { setup.era = era; setup.army = []; renderSetup(); };
    eraList.appendChild(card);
  }
  const facs = FACTIONS.filter(f => factionAvailable(f, setup.era));
  if (!setup.playerFac || !facs.some(f => f.id === setup.playerFac)) setup.playerFac = facs[0].id;
  const list = $('#faction-list');
  list.innerHTML = '';
  for (const f of facs) {
    const card = el('div', 'faction-card' + (f.id === setup.playerFac ? ' sel' : ''));
    card.appendChild(armsCanvas(f, 40));
    const n = unitsFor(f.id, setup.era).length;
    card.appendChild(el('div', '', `<b>${f.name}</b><p>${f.desc}</p><p><b class="doctrine">${DOCTRINES[f.id].name}:</b> ${DOCTRINES[f.id].desc}</p><p><i>${n} unit types in this era</i></p>`));
    card.onclick = () => { setup.playerFac = f.id; setup.army = []; renderSetup(); };
    list.appendChild(card);
  }
  const sel = $('#enemy-select');
  sel.innerHTML = '<option value="random">Random nation</option>' +
    facs.filter(f => f.id !== setup.playerFac).map(f => `<option value="${f.id}">${f.name}</option>`).join('');
  if (setup.enemyFac !== 'random' && (setup.enemyFac === setup.playerFac || !facs.some(f => f.id === setup.enemyFac))) setup.enemyFac = 'random';
  sel.value = setup.enemyFac;
  sel.onchange = () => { setup.enemyFac = sel.value; };
}

// =========================================================== MUSTER SCREEN
function armyCost() { return setup.army.reduce((s, id) => s + natUnit(id, setup.playerFac).cost, 0); }

function renderMuster() {
  const fac = FAC[setup.playerFac];
  $('#muster-title').textContent = `Muster: ${fac.name}, ${setup.era.name}`;
  const pool = unitsFor(fac.id, setup.era);
  const filters = $('#cat-filters');
  filters.innerHTML = '';
  for (const [k, label] of [['all', 'All'], ...Object.entries(CATEGORIES)]) {
    if (k !== 'all' && !pool.some(u => u.cat === k)) continue;
    const b = el('button', setup.filter === k ? 'sel' : '', label);
    b.onclick = () => { setup.filter = k; renderMuster(); };
    filters.appendChild(b);
  }
  const wrap = $('#unit-pool');
  wrap.innerHTML = '';
  const tbl = el('table');
  tbl.innerHTML = '<thead><tr><th></th><th>Unit</th><th class="num">Atk</th><th class="num">Missile</th><th class="num">Def</th><th class="num">Move</th><th class="num">Str</th><th>Abilities</th><th class="cost">Cost</th><th></th></tr></thead>';
  const body = el('tbody');
  const spent = armyCost();
  for (const cat of Object.keys(CATEGORIES)) {
    if (setup.filter !== 'all' && setup.filter !== cat) continue;
    const units = pool.filter(u => u.cat === cat);
    if (!units.length) continue;
    const cr = el('tr', 'cat-row'); cr.innerHTML = `<td colspan="10">${CATEGORIES[cat]}</td>`; body.appendChild(cr);
    for (const u of units) {
      const tr = el('tr', 'urow');
      const td0 = el('td'); td0.appendChild(counterCanvas(u, fac, 46)); tr.appendChild(td0);
      const owned = setup.army.filter(x => x === u.id).length;
      const max = u.max ?? MAX_COPIES;
      const traits = traitNames(u);
      tr.insertAdjacentHTML('beforeend',
        `<td><div class="name">${u.name}</div><div class="traits">${u.from}–${u.to}</div></td>
         <td class="num">${u.atk}</td><td class="num">${u.rng ? `${u.ratk} <small>(r${u.rng})</small>` : '–'}</td>
         <td class="num">${u.def}</td><td class="num">${u.mv}</td><td class="num">${u.hp}</td>
         <td class="traits">${traits}</td><td class="cost">${u.cost}</td>`);
      const tdB = el('td');
      const add = el('button', 'btn small', owned ? `+ (${owned})` : '+');
      add.disabled = spent + u.cost > BUDGET || owned >= max;
      add.onclick = (ev) => { ev.stopPropagation(); setup.army.push(u.id); renderMuster(); showUnitDetail(u); };
      tdB.appendChild(add); tr.appendChild(tdB);
      tr.onclick = () => showUnitDetail(u);
      body.appendChild(tr);
    }
  }
  tbl.appendChild(body);
  wrap.appendChild(tbl);

  // side panel
  const arms = $('#muster-arms');
  arms.innerHTML = '';
  arms.appendChild(armsCanvas(fac, 46));
  arms.appendChild(el('div', '', `<b>${fac.name}</b><br><small>${setup.era.name} (${setup.era.from}–${setup.era.to})</small><br><small><b>${DOCTRINES[fac.id].name}:</b> ${DOCTRINES[fac.id].desc}</small>`));
  $('#budget-text').textContent = `${spent} / ${BUDGET}`;
  $('#budget-bar').style.width = Math.min(100, spent / BUDGET * 100) + '%';

  const list = $('#army-list');
  list.innerHTML = '';
  if (!setup.army.length) list.appendChild(el('div', 'army-empty', 'Your army is empty. Add units from the list, or use Auto-fill.'));
  const general = pickGeneral(setup.army);
  const ids = [...new Set(setup.army)].sort((a, b) => Object.keys(CATEGORIES).indexOf(natUnit(a, setup.playerFac).cat) - Object.keys(CATEGORIES).indexOf(natUnit(b, setup.playerFac).cat) || natUnit(b, setup.playerFac).cost - natUnit(a, setup.playerFac).cost);
  for (const id of ids) {
    const u = natUnit(id, setup.playerFac);
    const n = setup.army.filter(x => x === id).length;
    const row = el('div', 'army-item');
    row.appendChild(counterCanvas(u, fac, 30));
    row.appendChild(el('span', 'grow', `${u.name}${id === general ? ' <span class="gen-star" title="General">★ General</span>' : ''}`));
    row.appendChild(el('span', 'qty', `×${n}`));
    row.appendChild(el('span', '', `${u.cost * n}`));
    const rm = el('button', 'btn small ghost', '−');
    rm.onclick = () => { setup.army.splice(setup.army.lastIndexOf(id), 1); renderMuster(); };
    row.appendChild(rm);
    list.appendChild(row);
  }
  const hasCmd = setup.army.some(id => natUnit(id, setup.playerFac).cat === 'cmd');
  const fighting = setup.army.filter(id => natUnit(id, setup.playerFac).cat !== 'cmd').length;
  $('#btn-to-battle').disabled = !hasCmd || fighting < 2;
  $('#muster-warning').textContent = !hasCmd ? 'You need at least one commander. The most senior one becomes your General: if he falls, the battle is lost.'
    : fighting < 2 ? 'Recruit at least two fighting units.' : '';
}

function traitNames(u) {
  const names = { charge: 'Charge', antiCav: 'Anti-cavalry', armored: 'Heavy armour', gun: 'Heavy gun', fort: 'Wagon fort', aura: `Leadership +${Math.round((u.auraBonus || 0) * 100)}% (r${u.aura})` };
  return u.traits.map(t => names[t]).join(', ');
}

function showUnitDetail(u) {
  const fac = FAC[setup.playerFac];
  const d = $('#unit-detail');
  d.innerHTML = '';
  const head = el('div', 'info-head');
  head.appendChild(counterCanvas(u, fac, 56));
  head.appendChild(el('div', '', `<b>${u.name}</b><small>${CATEGORIES[u.cat]} · ${u.cost} points</small>`));
  d.appendChild(head);
  d.appendChild(el('p', '', `<i>${u.desc}</i>`));
  for (const t of u.traits) d.appendChild(el('p', 'trait', '• ' + TRAIT_INFO[t]));
}

function pickGeneral(ids) {
  const cmds = ids.filter(id => UNIT_BY_ID[id].cat === 'cmd');
  if (!cmds.length) return null;
  return cmds.sort((a, b) => UNIT_BY_ID[b].cost - UNIT_BY_ID[a].cost)[0];
}

// =========================================================== BATTLE SETUP
let uidSeq = 1;
function makeUnit(id, side, isGeneral, facId) {
  const def = natUnit(id, facId);
  return { uid: uidSeq++, def, side, c: -1, r: -1, hp: def.hp, maxHp: def.hp, alive: true,
    moved: false, attacked: false, movedDist: 0, general: isGeneral };
}

function startBattle() {
  const facs = FACTIONS.filter(f => factionAvailable(f, setup.era) && f.id !== setup.playerFac);
  // for a random opponent prefer a nation whose colours differ from ours
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const pc = rgb(FAC[setup.playerFac].color);
  const distinct = facs.filter(f => Math.hypot(...rgb(f.color).map((v, i) => v - pc[i])) > 90);
  const choices = distinct.length ? distinct : facs;
  const enemyId = setup.enemyFac === 'random' ? choices[Math.floor(Math.random() * choices.length)].id : setup.enemyFac;
  const enemyArmy = buildRandomArmy(enemyId, setup.era);
  G = {
    era: setup.era,
    sides: [{ fac: FAC[setup.playerFac], army: setup.army.slice() }, { fac: FAC[enemyId], army: enemyArmy }],
    units: [], turn: 1, active: 0, phase: 'deploy', selected: null, log: [], busy: false, result: null,
  };
  G.sides.forEach((s, side) => {
    let genDone = false;
    const gen = pickGeneral(s.army);
    for (const id of s.army) {
      const isGen = !genDone && id === gen;
      if (isGen) genDone = true;
      G.units.push(makeUnit(id, side, isGen, s.fac.id));
    }
  });
  $('#log').innerHTML = '';
  G.initialValue = [0, 1].map(s => G.units.filter(u => u.side === s).reduce((t, u) => t + u.def.cost, 0));
  newMap();
  showScreen('battle');
  logSys(`${G.sides[0].fac.name} faces ${G.sides[1].fac.name}. Deploy your army in the gold zone, then begin the battle.`);
  updateTopbar();
  renderSidebar();
  requestAnimationFrame(fitBoard);
}

function newMap() {
  G.map = generateMap(Math.floor(Math.random() * 1e9));
  G.units.forEach(u => { u.c = -1; u.r = -1; });
  deployArmy(G, 0);
  deployArmy(G, 1);
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  view.terrain = renderTerrain(G.map, scale);
  view.scale = scale;
  draw();
}

// =========================================================== CANVAS
function initView() {
  const canvas = $('#board');
  view = { canvas, ctx: canvas.getContext('2d'), terrain: null, scale: 1, hover: null, anim: new Map(), floats: [], reach: null, targets: [] };
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', () => { view.hover = null; renderInfo(); draw(); });
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); select(null); });
  window.addEventListener('resize', fitBoard);
}

function fitBoard() {
  const { canvas } = view;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(MAP_PX_W * scale);
  canvas.height = Math.round(MAP_PX_H * scale);
  draw();
}

function eventHex(e) {
  const rect = view.canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * MAP_PX_W / rect.width;
  const y = (e.clientY - rect.top) * MAP_PX_H / rect.height;
  return pixelToHex(x, y);
}

function unitPos(u) {
  const a = view.anim.get(u.uid);
  return a || hexCenter(u.c, u.r);
}

function draw() {
  if (!view || !G || !view.terrain) return;
  const { ctx, canvas } = view;
  const s = canvas.width / MAP_PX_W;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.drawImage(view.terrain, 0, 0, MAP_PX_W, MAP_PX_H);

  // deployment zone
  if (G.phase === 'deploy') {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < DEPLOY_COLS; c++) {
      const p = hexCenter(c, r);
      hexPath(ctx, p.x, p.y, HEX_R - 1.5);
      ctx.fillStyle = 'rgba(240,200,90,0.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(240,210,120,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (let r = 0; r < ROWS; r++) for (let c = COLS - DEPLOY_COLS; c < COLS; c++) {
      const p = hexCenter(c, r);
      hexPath(ctx, p.x, p.y, HEX_R - 1.5);
      ctx.fillStyle = 'rgba(30,20,20,0.18)'; ctx.fill();
    }
  }

  // village ownership pennants
  for (const v of G.map.villages) {
    const owner = G.map.grid[v.r][v.c].owner;
    const p = hexCenter(v.c, v.r);
    const x = p.x + HEX_R * 0.48, y = p.y - HEX_R * 0.62;
    ctx.save();
    ctx.strokeStyle = '#2a1d0c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y - 4); ctx.stroke();
    ctx.fillStyle = owner === null ? '#d8cfb8' : G.sides[owner].fac.color;
    ctx.beginPath(); ctx.moveTo(x + 1, y - 4); ctx.lineTo(x + 16, y + 1); ctx.lineTo(x + 1, y + 7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = owner === null ? '#7a705c' : owner === 0 ? '#e6c35c' : '#222'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }

  // movement range
  const sel = G.selected;
  if (sel && view.reach && G.phase === 'battle') {
    for (const v of view.reach.values()) {
      const p = hexCenter(v.c, v.r);
      hexPath(ctx, p.x, p.y, HEX_R - 2);
      ctx.fillStyle = 'rgba(255,240,190,0.2)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,236,170,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  // selected hex
  if (sel) {
    const p = hexCenter(sel.c, sel.r);
    hexPath(ctx, p.x, p.y, HEX_R - 2);
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // hover & path preview
  const hv = view.hover;
  if (hv) {
    const p = hexCenter(hv.c, hv.r);
    hexPath(ctx, p.x, p.y, HEX_R - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
    const target = view.reach && view.reach.get(key(hv.c, hv.r));
    if (sel && target) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,235,160,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineCap = 'round';
      ctx.beginPath();
      const s0 = hexCenter(sel.c, sel.r); ctx.moveTo(s0.x, s0.y);
      for (const [c, r] of target.path) { const q = hexCenter(c, r); ctx.lineTo(q.x, q.y); }
      ctx.stroke();
      ctx.restore();
    }
  }

  // units, back to front
  const units = G.units.filter(u => u.alive || view.anim.has(u.uid)).sort((a, b) => unitPos(a).y - unitPos(b).y);
  for (const u of units) {
    const p = unitPos(u);
    const fac = G.sides[u.side].fac;
    const spent = G.phase === 'battle' && u.side === G.active && u.side === 0 && u.attacked;
    ctx.save();
    if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
    drawCounter(ctx, u.def, fac, p.x, p.y + (p.dy || 0), HEX_R * 1.3, {
      side: u.side, hp: u.hp, maxHp: u.maxHp, spent, selected: u === sel, general: u.general, flip: u.side === 1,
    });
    ctx.restore();
  }

  // attack targets
  if (sel && G.phase === 'battle') {
    for (const t of view.targets) {
      const p = hexCenter(t.target.c, t.target.r);
      ctx.save();
      ctx.strokeStyle = t.ranged ? '#ffb347' : '#ff4b3a';
      ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8;
      hexPath(ctx, p.x, p.y, HEX_R - 3);
      ctx.stroke();
      ctx.restore();
      drawTargetIcon(ctx, p.x + HEX_R * 0.55, p.y - HEX_R * 0.55, t.ranged);
    }
  }

  // floating combat text
  for (const f of view.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.font = `700 ${f.size || 20}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawTargetIcon(ctx, x, y, ranged) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,5,0.8)';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ranged ? '#ffb347' : '#ff6b5a'; ctx.lineWidth = 2;
  if (ranged) {
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke();
  }
  ctx.restore();
}

// =========================================================== ANIMATION
function animate(duration, step) {
  return new Promise(res => {
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / duration);
      step(t);
      draw();
      if (t < 1) requestAnimationFrame(tick); else res();
    };
    requestAnimationFrame(tick);
  });
}

async function animateMove(u, path) {
  let from = hexCenter(u.c, u.r);
  for (const [c, r] of path) {
    const to = hexCenter(c, r);
    await animate(110, t => {
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      view.anim.set(u.uid, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, dy: -Math.sin(t * Math.PI) * 3 });
    });
    from = to;
  }
  view.anim.delete(u.uid);
}

function addFloat(x, y, text, color, size) {
  view.floats.push({ x, y, text, color, size, life: 1 });
}

async function animateAttack(att, def, ranged, res) {
  const a = hexCenter(att.c, att.r), d = hexCenter(def.c, def.r);
  if (ranged) {
    // volley: a few streaks flying to the target
    await animate(320, t => {
      view.floats = view.floats.filter(f => !f.streak);
      for (let i = 0; i < 5; i++) {
        const tt = Math.max(0, Math.min(1, t * 1.3 - i * 0.07));
        const x = a.x + (d.x - a.x) * tt + (i - 2) * 3, y = a.y + (d.y - a.y) * tt - Math.sin(tt * Math.PI) * 30;
        view.floats.push({ streak: true, x, y, text: '•', color: att.def.cat === 'art' ? '#222' : '#f3e5c0', size: 12, life: tt < 1 ? 1 : 0 });
      }
    });
    view.floats = view.floats.filter(f => !f.streak);
  } else {
    await animate(160, t => view.anim.set(att.uid, { x: a.x + (d.x - a.x) * 0.35 * t, y: a.y + (d.y - a.y) * 0.35 * t }));
    await animate(160, t => view.anim.set(att.uid, { x: a.x + (d.x - a.x) * 0.35 * (1 - t), y: a.y + (d.y - a.y) * 0.35 * (1 - t) }));
    view.anim.delete(att.uid);
  }
  addFloat(d.x, d.y - 14, res.dmg ? `-${res.dmg}` : 'miss', res.dmg ? '#ff6b52' : '#ddd');
  if (res.charge) addFloat(a.x, a.y - 30, 'Charge!', '#ffe08a', 15);
  if (!ranged && res.ret) addFloat(a.x, a.y - 14, `-${res.ret}`, '#ff6b52');
  const fade = [];
  if (res.killed) fade.push(def);
  if (res.lost) fade.push(att);
  for (const u of fade) view.anim.set(u.uid, { ...hexCenter(u.c, u.r), alpha: 1 });
  await animate(650, t => {
    for (const f of view.floats) { f.y -= 0.6; f.life = 1 - t; }
    for (const u of fade) view.anim.set(u.uid, { ...hexCenter(u.c, u.r), alpha: 1 - t });
  });
  for (const u of fade) view.anim.delete(u.uid);
  view.floats = [];
  draw();
}

function showBanner(text) {
  const b = $('#banner');
  b.textContent = text;
  b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => b.classList.add('hidden'), 1400);
}

// =========================================================== INPUT
function onMouseMove(e) {
  const h = eventHex(e);
  const changed = (h && view.hover) ? (h.c !== view.hover.c || h.r !== view.hover.r) : h !== view.hover;
  if (!changed) return;
  view.hover = h;
  renderInfo();
  draw();
}

function select(u) {
  G.selected = u;
  if (u && G.phase === 'battle' && u.side === 0 && G.active === 0) {
    view.reach = reachable(G, u);
    view.targets = attackTargets(G, u);
  } else { view.reach = null; view.targets = []; }
  renderInfo();
  draw();
}

async function onClick(e) {
  if (!G || G.busy || G.result) return;
  const h = eventHex(e);
  if (!h) return;
  const u = unitAt(G, h.c, h.r);

  if (G.phase === 'deploy') {
    const sel = G.selected;
    if (u && u.side === 0) {
      if (sel && sel !== u) { // swap
        [sel.c, u.c] = [u.c, sel.c]; [sel.r, u.r] = [u.r, sel.r];
        select(null);
      } else select(sel === u ? null : u);
      return;
    }
    if (sel && !u && isDeployHex(0, h.c) && moveCost(G, sel, h.c, h.r) < 99) {
      sel.c = h.c; sel.r = h.r;
      select(null);
      return;
    }
    select(u || null);
    return;
  }

  if (G.active !== 0) return;
  const sel = G.selected;
  // attack
  if (sel && u && u.side === 1) {
    const t = view.targets.find(t => t.target === u);
    if (t) { await doAttack(sel, u, t.ranged); return; }
  }
  // move
  if (sel && !u && view.reach) {
    const dest = view.reach.get(key(h.c, h.r));
    if (dest) { await doMove(sel, dest); return; }
  }
  select(u || null);
}

async function doMove(u, dest) {
  G.busy = true;
  view.reach = null; view.targets = [];
  await animateMove(u, dest.path);
  u.c = dest.c; u.r = dest.r;
  u.moved = true;
  u.movedDist = dest.path.length;
  captureVillage(u);
  G.busy = false;
  if (u.side === 0) select(u);
}

function captureVillage(u) {
  const h = G.map.grid[u.r][u.c];
  if (h.t === 'village' && h.owner !== u.side) {
    h.owner = u.side;
    log(u.side, `Village taken by ${u.side === 0 ? "our" : "the enemy"} ${u.def.name}.`);
    renderSidebar();
  }
}

function unitName(u) { return `${u.side === 0 ? 'Our' : 'Enemy'} ${u.def.name}`; }

async function doAttack(att, def, ranged) {
  G.busy = true;
  view.reach = null; view.targets = [];
  const res = resolveAttack(G, att, def, ranged);
  await animateAttack(att, def, ranged, res);
  const how = ranged ? (att.def.cat === 'art' ? 'bombards' : 'shoots at') : (res.charge ? 'charges' : 'attacks');
  let msg = `${unitName(att)} ${how} ${def.def.name}: ${res.dmg} damage`;
  if (!ranged) msg += `, ${res.ret} in return`;
  if (res.notes.length) msg += ` (${res.notes.join(', ')})`;
  msg += '.';
  if (res.killed) msg += ` ${def.def.name} ${def.general ? 'has fallen! The general is dead!' : 'is destroyed.'}`;
  if (res.lost) msg += ` ${att.def.name} is wiped out.`;
  log(att.side, msg);
  G.busy = false;
  renderSidebar();
  if (G.selected && !G.selected.alive) G.selected = null;
  if (att.side === 0) select(att.alive ? att : null);
  return finishIfOver();
}

function finishIfOver(endOfTurn = false) {
  const v = checkVictory(G, endOfTurn);
  if (v) { endBattle(v); return true; }
  return false;
}

// =========================================================== TURNS
function updateTopbar() {
  const deploy = G.phase === 'deploy';
  $('#btn-newmap').classList.toggle('hidden', !deploy);
  $('#btn-start').classList.toggle('hidden', !deploy);
  $('#btn-endturn').classList.toggle('hidden', deploy);
  $('#btn-endturn').disabled = G.active !== 0 || G.busy;
  $('#turn-label').textContent = deploy ? 'Deployment' : `Turn ${Math.min(G.turn, TURN_LIMIT)} / ${TURN_LIMIT} · ${G.active === 0 ? 'Your move' : 'Enemy move'}`;
}

function beginBattle() {
  G.phase = 'battle';
  select(null);
  logSys('The battle begins.');
  startSideTurn(0);
}

function startSideTurn(side) {
  G.active = side;
  for (const u of G.units) if (u.side === side) { u.moved = false; u.attacked = false; u.movedDist = 0; }
  updateTopbar();
  renderSidebar();
  draw();
  showBanner(side === 0 ? `Turn ${G.turn}: Your move` : 'Enemy move');
  if (side === 1) setTimeout(runAI, 700);
}

async function endPlayerTurn() {
  if (G.phase !== 'battle' || G.active !== 0 || G.busy || G.result) return;
  select(null);
  startSideTurn(1);
}

async function runAI() {
  G.busy = true;
  updateTopbar();
  const order = friendsOf(G, 1).sort((a, b) => aiOrder(a) - aiOrder(b));
  for (const u of order) {
    if (!u.alive || G.result) continue;
    const plan = aiPlan(G, u);
    if (!plan) continue;
    if (plan.path.length) {
      await animateMove(u, plan.path);
      u.c = plan.c; u.r = plan.r; u.moved = true; u.movedDist = plan.path.length;
      captureVillage(u);
    }
    if (plan.attack && plan.attack.target.alive) {
      // re-validate the target from the new position
      const t = attackTargets(G, u).find(t => t.target === plan.attack.target);
      if (t) {
        G.busy = false;
        const over = await doAttack(u, t.target, t.ranged);
        G.busy = true;
        if (over) return;
      }
    }
    await sleep(120);
  }
  G.busy = false;
  // end of the full turn
  G.turn += 1;
  if (finishIfOver(true)) return;
  startSideTurn(0);
}

function endBattle(v) {
  G.result = v;
  G.busy = false;
  updateTopbar();
  const win = v.winner === 0, draw_ = v.winner === -1;
  const title = draw_ ? 'A Drawn Battle' : win ? 'Victory!' : 'Defeat';
  const lost = [0, 1].map(s => G.units.filter(u => u.side === s && !u.alive).length);
  logSys(`${title} ${v.reason}`);
  showModal(`
    <h2>${title}</h2>
    <p class="center"><i>${v.reason}</i></p>
    <ul>
      <li>Turns fought: ${Math.min(G.turn, TURN_LIMIT)}</li>
      <li>${G.sides[0].fac.name}: ${lost[0]} units lost, strength ${Math.round(armyValue(G, 0))} / ${G.initialValue[0]}, villages ${villagesHeld(G, 0)}</li>
      <li>${G.sides[1].fac.name}: ${lost[1]} units lost, strength ${Math.round(armyValue(G, 1))} / ${G.initialValue[1]}, villages ${villagesHeld(G, 1)}</li>
      <li>Victory points: ${battleScore(G, 0)} : ${battleScore(G, 1)}</li>
    </ul>
    <div class="modal-actions">
      <button class="btn ghost" id="m-view">View the field</button>
      <button class="btn ghost" id="m-rematch">Same armies, new field</button>
      <button class="btn primary" id="m-new">New campaign</button>
    </div>`);
  $('#m-view').onclick = hideModal;
  $('#m-rematch').onclick = () => { hideModal(); startBattle(); };
  $('#m-new').onclick = () => { hideModal(); showScreen('setup'); renderSetup(); };
}

// =========================================================== SIDEBAR
function log(side, msg) {
  G.log.push({ side, msg });
  const li = el('li', 'p' + side, msg);
  $('#log').appendChild(li);
  li.scrollIntoView({ block: 'nearest' });
}
function logSys(msg) {
  const li = el('li', 'sys', msg);
  $('#log').appendChild(li);
  li.scrollIntoView({ block: 'nearest' });
}

function renderSidebar() {
  const st = $('#army-status');
  st.innerHTML = '<h3>The armies</h3>';
  [0, 1].forEach(side => {
    const fac = G.sides[side].fac;
    const val = armyValue(G, side), init = G.initialValue[side];
    const row = el('div', 'side-row');
    row.appendChild(armsCanvas(fac, 30));
    const alive = friendsOf(G, side).length;
    const box = el('div', 'grow', `<b>${side === 0 ? 'You' : 'Enemy'}: ${fac.name}</b><br>
      <small>${alive} units · strength ${Math.round(val)} / ${init} · villages ${villagesHeld(G, side)} / ${G.map.villages.length}</small>
      <div class="bar ${side ? 'enemy' : ''}"><div style="width:${val / init * 100}%"></div></div>`);
    row.appendChild(box);
    st.appendChild(row);
  });
  st.appendChild(el('p', 'hint', `Battlefield: ${G.map.landscape.name}, ${G.map.season}.`));
  st.appendChild(el('p', 'hint', `Routs at ${Math.round(ROUT_FRACTION * 100)}% strength or if the General (★) falls.`));
  renderInfo();
}

function renderInfo() {
  const panel = $('#info-panel');
  if (!G) return;
  const hv = view.hover;
  const hovered = hv ? unitAt(G, hv.c, hv.r) : null;
  const u = hovered || G.selected;
  panel.innerHTML = '';
  if (u) {
    const fac = G.sides[u.side].fac;
    const head = el('div', 'info-head');
    head.appendChild(counterCanvas(u.def, fac, 52, u.side));
    head.appendChild(el('div', '', `<b>${u.def.name}${u.general ? ' ★' : ''}</b><small>${u.side === 0 ? 'Your' : 'Enemy'} ${CATEGORIES[u.def.cat].replace(/s$/, '').toLowerCase()} · ${fac.name}</small>`));
    panel.appendChild(head);
    panel.appendChild(el('div', 'stats',
      `<div><span>Attack</span><b>${u.def.atk}</b></div><div><span>Missile</span><b>${u.def.rng ? u.def.ratk + '/' + missileRange(G, u) : '–'}</b></div>` +
      `<div><span>Defence</span><b>${u.def.def}</b></div><div><span>Strength</span><b>${u.hp}/${u.maxHp}</b></div>`));
    const t = TERRAIN[terrainAt(G, u.c, u.r)];
    const aura = auraBonus(G, u);
    let status = `Move ${u.def.mv}. On ${t.name.toLowerCase()} (defence ×${t.def.toFixed(2)})`;
    if (aura) status += `, led by a commander (+${Math.round(aura * 100)}%)`;
    panel.appendChild(el('p', '', status + '.'));
    if (G.phase === 'battle' && u.side === 0) panel.appendChild(el('p', 'trait', u.attacked ? 'Has fought this turn.' : u.moved ? 'Has moved; may still attack.' : 'Ready to move and attack.'));
    for (const tr of u.def.traits) panel.appendChild(el('p', 'trait', '• ' + TRAIT_INFO[tr]));
    // attack forecast
    const sel = G.selected;
    if (hovered && sel && hovered.side === 1 && sel.side === 0) {
      const tg = view.targets.find(t => t.target === hovered);
      if (tg) {
        const f = forecast(G, sel, hovered, tg.ranged);
        panel.appendChild(el('div', 'forecast',
          `<b>${tg.ranged ? 'Volley' : 'Melee'} forecast</b><br>Your ${sel.def.name} deals about <b>${f.dmg.toFixed(1)}</b> damage` +
          (tg.ranged ? ' with no return fire.' : ` and takes about <b>${f.ret.toFixed(1)}</b> in return.`) +
          (f.notes.length ? `<br><small>Modifiers: ${f.notes.join(', ')}</small>` : '')));
      }
    }
  } else if (hv) {
    const h = G.map.grid[hv.r][hv.c];
    const t = TERRAIN[h.t];
    panel.appendChild(el('h3', '', t.name));
    panel.appendChild(el('p', '', t.desc));
    const cost = c => c >= 99 ? '–' : c;
    panel.appendChild(el('p', 'trait', `Movement cost: infantry ${cost(t.cost.inf)}, cavalry ${cost(t.cost.cav)}, artillery ${cost(t.cost.art)}. Defence ×${t.def.toFixed(2)}.`));
    if (h.t === 'village') panel.appendChild(el('p', 'trait', `Held by: ${h.owner === null ? 'nobody' : G.sides[h.owner].fac.name}. Worth ${VILLAGE_POINTS} victory points.`));
  } else {
    panel.appendChild(el('h3', '', G.phase === 'deploy' ? 'Deployment' : 'Orders'));
    panel.appendChild(el('p', '', G.phase === 'deploy'
      ? 'Click one of your units, then a free hex in the gold zone to move it, or another unit to swap places. Press <b>Begin battle</b> when ready.'
      : 'Click a unit to select it. Gold hexes show where it can move; red marks enemies in melee reach, orange marks targets for missiles. Each unit may move once and attack once per turn.'));
  }
}

// =========================================================== MODAL & RULES
function showModal(html) { $('#modal-card').innerHTML = html; $('#modal').classList.remove('hidden'); }
function hideModal() { $('#modal').classList.add('hidden'); }

function showRules() {
  showModal(`
    <h2>Rules of War</h2>
    <ul>
      <li><b>Turns.</b> You move first. Each unit may move once and then attack once. Attacking ends its move.</li>
      <li><b>Movement.</b> Terrain costs movement points (hover a hex to see them). Rivers can only be crossed at fords and bridges. Entering a hex next to an enemy stops movement (zone of control).</li>
      <li><b>Melee.</b> Attack an adjacent enemy. The defender strikes back if it survives. Every other friendly unit touching the target adds +10% (flanking, up to +30%).</li>
      <li><b>Missiles.</b> Archers, crossbows, guns and artillery shoot at range with no return fire. Hills add +1 range. Heavy guns cannot fire after moving. Missile troops fight poorly in melee.</li>
      <li><b>Charge.</b> Cavalry with Charge gets +40% after moving 2+ hexes, but not into woods, marsh, villages or fords, and never against pikes or wagon forts.</li>
      <li><b>Terrain.</b> Villages ×1.5 defence, woods ×1.35, hills ×1.3, marsh ×0.85, fords ×0.75.</li>
      <li><b>Commanders</b> give +20–30% attack and defence to friends within their radius. Your most senior commander is the <b>General ★</b>.</li>
      <li><b>Victory.</b> You win if the enemy General falls, or the enemy army drops to one third of its starting strength. After ${TURN_LIMIT} turns the side with more victory points wins: ${VILLAGE_POINTS} per village held plus the points of enemy strength destroyed.</li>
    </ul>
    <div class="modal-actions"><button class="btn primary" id="m-close">To arms!</button></div>`);
  $('#m-close').onclick = hideModal;
}

// =========================================================== WIRING
function init() {
  initView();
  renderSetup();
  $('#btn-to-muster').onclick = () => { showScreen('muster'); renderMuster(); };
  $('#btn-back').onclick = () => { showScreen('setup'); renderSetup(); };
  $('#btn-clear').onclick = () => { setup.army = []; renderMuster(); };
  $('#btn-autofill').onclick = () => { setup.army = buildRandomArmy(setup.playerFac, setup.era, BUDGET, setup.army); renderMuster(); };
  $('#btn-to-battle').onclick = startBattle;
  $('#btn-newmap').onclick = () => { if (G && G.phase === 'deploy') { select(null); newMap(); renderSidebar(); } };
  $('#btn-start').onclick = beginBattle;
  $('#btn-endturn').onclick = endPlayerTurn;
  $('#btn-help').onclick = showRules;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !G?.result) hideModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden')) hideModal(); else if (G) select(null); }
    if ((e.key === 'e' || e.key === 'E') && G && G.phase === 'battle') endPlayerTurn();
  });
}

document.addEventListener('DOMContentLoaded', init);
