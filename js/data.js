// ---------------------------------------------------------------------------
// Game data: eras, factions, terrain and the 50 unit types.
// ---------------------------------------------------------------------------
'use strict';

const BUDGET = 1000;          // fixed army budget (points)
const MAX_COPIES = 4;         // max copies of one unit type in an army
const TURN_LIMIT = 20;        // battle ends after this many turns
const ROUT_FRACTION = 1 / 3;  // army routs when its value drops to this share
const VILLAGE_POINTS = 100;   // points per village held at the turn limit

const ERAS = [
  { id: 'high',  name: 'High Middle Ages',  from: 1200, to: 1349, desc: 'Feudal hosts, mounted knights, crossbows and the Mongol storm.' },
  { id: 'late',  name: 'Late Middle Ages',  from: 1350, to: 1499, desc: 'Longbows, pike squares, the first bombards and the rise of the Ottomans.' },
  { id: 'ren',   name: 'Renaissance',       from: 1500, to: 1599, desc: 'Pike and shot, Landsknechts, tercios and winged hussars.' },
  { id: 'early', name: 'Early Modern',      from: 1600, to: 1700, desc: 'Musket volleys, cuirassiers, field artillery and the Swedish way of war.' },
];

// heraldry: field colour, charge colour and a simple charge pattern
const FACTIONS = [
  { id: 'POL', name: 'Kingdom of Poland',        from: 1200, to: 1700, color: '#a3232b', accent: '#efe6d2', arms: 'eagle',
    desc: 'Heavy knights in the Middle Ages, later the famous winged hussars and pancerni.' },
  { id: 'TEU', name: 'Teutonic Order',           from: 1200, to: 1525, color: '#e8e2d2', accent: '#1b1b1b', arms: 'cross',
    desc: 'Crusading monastic knights. Superb heavy cavalry, crossbows and early guns.' },
  { id: 'LIT', name: 'Grand Duchy of Lithuania', from: 1240, to: 1700, color: '#8c1d24', accent: '#e9e1cc', arms: 'doublecross',
    desc: 'Fast light horse from the eastern marches, boyar retinues and Polish allies.' },
  { id: 'HRE', name: 'Holy Roman Empire',        from: 1200, to: 1700, color: '#c9a23a', accent: '#1d1a16', arms: 'eagle',
    desc: 'Imperial knights, then Landsknechts, reiters and cuirassiers.' },
  { id: 'FRA', name: 'Kingdom of France',        from: 1200, to: 1700, color: '#23407a', accent: '#d9b44a', arms: 'lis',
    desc: 'The flower of chivalry, later the gendarmes and the first royal artillery train.' },
  { id: 'ENG', name: 'Kingdom of England',       from: 1200, to: 1700, color: '#ece5d3', accent: '#a0262b', arms: 'stgeorge',
    desc: 'Longbowmen and dismounted men-at-arms; later pike, musket and horse.' },
  { id: 'OTT', name: 'Ottoman Empire',           from: 1300, to: 1700, color: '#9e2a22', accent: '#efe6d2', arms: 'crescent',
    desc: 'Janissaries, sipahi horsemen, akinji raiders and enormous cannon.' },
  { id: 'MUS', name: 'Muscovy',                  from: 1300, to: 1700, color: '#7d1f1f', accent: '#d9b44a', arms: 'orthodox',
    desc: 'Mounted gentry archers, streltsy with berdysh axes and the walking fortress.' },
  { id: 'HOR', name: 'Golden Horde',             from: 1240, to: 1502, color: '#b8883a', accent: '#5a1a12', arms: 'tamga',
    desc: 'Mongol horse archers and lancers. Fast, deadly and hard to pin down.' },
  { id: 'HUN', name: 'Kingdom of Hungary',       from: 1200, to: 1700, color: '#a8262c', accent: '#efe6d2', arms: 'barry',
    desc: 'Knights and the original hussars, the Black Army and the hajduks.' },
  { id: 'SWI', name: 'Swiss Confederacy',        from: 1291, to: 1700, color: '#b3242a', accent: '#f1ece0', arms: 'swiss',
    desc: 'No cavalry to speak of, but the most feared pike and halberd infantry in Europe.' },
  { id: 'SPA', name: 'Castile and Spain',        from: 1200, to: 1700, color: '#a92b2b', accent: '#e6d9b8', arms: 'quarterly',
    desc: 'Almogavars of the Reconquista, then the tercios that dominated Europe.' },
  { id: 'SWE', name: 'Kingdom of Sweden',        from: 1300, to: 1700, color: '#2a4f8a', accent: '#e0b843', arms: 'nordic',
    desc: 'Disciplined musketeer brigades, aggressive cavalry and light regimental guns.' },
];

// Terrain. cost: movement points per unit category (99 = impassable)
// def: defence multiplier for a unit standing there
const TERRAIN = {
  plains:  { name: 'Open field', cost: { inf: 1, cav: 1, art: 1, cmd: 1 },  def: 1.00, desc: 'Open ground. Ideal for a cavalry charge.' },
  forest:  { name: 'Forest',     cost: { inf: 2, cav: 3, art: 3, cmd: 2 },  def: 1.35, desc: 'Cover for defenders. No charges into woods.' },
  hills:   { name: 'Hills',      cost: { inf: 2, cav: 2, art: 3, cmd: 2 },  def: 1.30, desc: 'High ground: better defence, +1 range for missile troops.' },
  marsh:   { name: 'Marsh',      cost: { inf: 3, cav: 4, art: 99, cmd: 3 }, def: 0.85, desc: 'Boggy ground. Slow going, no charges, no guns.' },
  lake:    { name: 'Lake',       cost: { inf: 99, cav: 99, art: 99, cmd: 99 }, def: 1.00, desc: 'Deep water. Impassable.' },
  river:   { name: 'River',      cost: { inf: 99, cav: 99, art: 99, cmd: 99 }, def: 1.00, desc: 'Impassable. Cross at fords or bridges.' },
  ford:    { name: 'Ford',       cost: { inf: 2, cav: 2, art: 3, cmd: 2 },  def: 0.75, desc: 'Shallow crossing. Units in the water fight badly.' },
  bridge:  { name: 'Bridge',     cost: { inf: 1, cav: 1, art: 1, cmd: 1 },  def: 0.90, desc: 'A narrow crossing point.' },
  village: { name: 'Village',    cost: { inf: 1, cav: 1, art: 1, cmd: 1 },  def: 1.50, desc: 'Objective. Strong defensive position. No charges.' },
};
const NO_CHARGE_TERRAIN = new Set(['forest', 'marsh', 'village', 'ford']);

const CATEGORIES = {
  cmd: 'Commanders',
  cav: 'Cavalry',
  inf: 'Infantry',
  art: 'Artillery',
};

const TRAIT_INFO = {
  charge:  'Charge: +40% melee attack after moving 2+ hexes over open ground.',
  antiCav: 'Anti-cavalry: +50% attack and defence against cavalry, ignores charges.',
  armored: 'Heavy armour: takes 30% less damage from missiles.',
  gun:     'Heavy gun: cannot fire after moving in the same turn.',
  fort:    'Wagon fort: cannot be charged, +25% defence everywhere.',
  aura:    'Leadership: friendly units in range get a bonus to attack and defence.',
};

// Unit definitions. hp is always 10 strength points except commanders.
// rng/ratk: missile range and missile attack (0 = melee only)
// icon: token artwork; f: factions that can field the unit; from/to: years
const UNITS = [
  // ---------------- Commanders (9) ----------------
  { id: 'king', cat: 'cmd', name: 'Warrior King', cost: 160, hp: 8, atk: 8, def: 8, rng: 0, ratk: 0, mv: 5, aura: 3, auraBonus: 0.25, max: 1,
    traits: ['aura', 'armored'], icon: 'crown', from: 1200, to: 1700, f: ['POL', 'FRA', 'ENG', 'HUN', 'SWE', 'SPA'],
    desc: 'The monarch takes the field in person. A huge boost to morale over a wide area.' },
  { id: 'lord', cat: 'cmd', name: 'Feudal Lord', cost: 90, hp: 6, atk: 7, def: 7, rng: 0, ratk: 0, mv: 5, aura: 2, auraBonus: 0.2,
    traits: ['aura', 'armored'], icon: 'banner', from: 1200, to: 1500, f: ['POL', 'LIT', 'HRE', 'FRA', 'ENG', 'HUN', 'SPA', 'SWE'],
    desc: 'A great magnate leading his banner of knights and retainers.' },
  { id: 'grandmaster', cat: 'cmd', name: 'Grand Master', cost: 120, hp: 7, atk: 8, def: 8, rng: 0, ratk: 0, mv: 5, aura: 2, auraBonus: 0.25, max: 1,
    traits: ['aura', 'armored'], icon: 'cross', from: 1200, to: 1525, f: ['TEU'],
    desc: 'Head of the Order, a veteran crusader who leads from the front.' },
  { id: 'hetman', cat: 'cmd', name: 'Hetman', cost: 110, hp: 6, atk: 6, def: 6, rng: 0, ratk: 0, mv: 6, aura: 3, auraBonus: 0.2,
    traits: ['aura'], icon: 'mace', from: 1500, to: 1700, f: ['POL', 'LIT'],
    desc: 'Supreme field commander of the Commonwealth, carrying the bulava mace.' },
  { id: 'khan', cat: 'cmd', name: 'Khan', cost: 120, hp: 6, atk: 7, def: 6, rng: 2, ratk: 5, mv: 6, aura: 3, auraBonus: 0.2, max: 1,
    traits: ['aura'], icon: 'horsetail', from: 1240, to: 1502, f: ['HOR'],
    desc: 'Descendant of Genghis, directing the tumens with drum and horsetail standard.' },
  { id: 'pasha', cat: 'cmd', name: 'Beylerbey Pasha', cost: 110, hp: 6, atk: 6, def: 6, rng: 0, ratk: 0, mv: 5, aura: 3, auraBonus: 0.2,
    traits: ['aura'], icon: 'horsetail', from: 1300, to: 1700, f: ['OTT'],
    desc: 'Governor-general of a province, commanding its sipahis and the sultan\'s troops.' },
  { id: 'captain', cat: 'cmd', name: 'Captain-General', cost: 95, hp: 6, atk: 6, def: 6, rng: 0, ratk: 0, mv: 4, aura: 2, auraBonus: 0.25,
    traits: ['aura'], icon: 'banner', from: 1300, to: 1700, f: ['SWI', 'SPA', 'FRA', 'HRE'],
    desc: 'A professional soldier who drills and leads mercenary companies.' },
  { id: 'voivode', cat: 'cmd', name: 'Boyar Voivode', cost: 90, hp: 6, atk: 6, def: 6, rng: 0, ratk: 0, mv: 5, aura: 2, auraBonus: 0.2,
    traits: ['aura', 'armored'], icon: 'mace', from: 1300, to: 1700, f: ['MUS', 'LIT'],
    desc: 'A noble regimental commander of the eastern hosts.' },
  { id: 'marshal', cat: 'cmd', name: 'Field Marshal', cost: 130, hp: 6, atk: 5, def: 6, rng: 0, ratk: 0, mv: 5, aura: 3, auraBonus: 0.3, max: 1,
    traits: ['aura'], icon: 'baton', from: 1600, to: 1700, f: ['SWE', 'HRE', 'FRA', 'SPA', 'ENG'],
    desc: 'A trained staff officer of the new model armies with a gift for combined arms.' },

  // ---------------- Cavalry (16) ----------------
  { id: 'knights', cat: 'cav', name: 'Knights', cost: 120, hp: 10, atk: 9, def: 7, rng: 0, ratk: 0, mv: 5,
    traits: ['charge', 'armored'], icon: 'lance', from: 1200, to: 1500, f: ['POL', 'LIT', 'HRE', 'FRA', 'ENG', 'HUN', 'SPA'],
    desc: 'Mail- and later plate-armoured lancers. Devastating in a charge on open ground.' },
  { id: 'teutonic', cat: 'cav', name: 'Knight Brothers', cost: 135, hp: 10, atk: 9, def: 8, rng: 0, ratk: 0, mv: 5,
    traits: ['charge', 'armored'], icon: 'lance', from: 1200, to: 1525, f: ['TEU'],
    desc: 'Professed brethren of the Order in white mantles. Disciplined and heavily armoured.' },
  { id: 'gendarmes', cat: 'cav', name: 'Gendarmes', cost: 140, hp: 10, atk: 10, def: 8, rng: 0, ratk: 0, mv: 5,
    traits: ['charge', 'armored'], icon: 'lance', from: 1445, to: 1600, f: ['FRA'],
    desc: 'The French royal ordonnance companies: the finest heavy horse of their day.' },
  { id: 'hussars', cat: 'cav', name: 'Winged Hussars', cost: 140, hp: 10, atk: 10, def: 6, rng: 0, ratk: 0, mv: 6,
    traits: ['charge'], icon: 'wings', from: 1500, to: 1700, f: ['POL', 'LIT'],
    desc: 'Lancers with long hollow kopia. Their charge broke armies many times their size.' },
  { id: 'lighthussar', cat: 'cav', name: 'Light Hussars', cost: 70, hp: 10, atk: 6, def: 4, rng: 0, ratk: 0, mv: 7,
    traits: ['charge'], icon: 'sabre', from: 1450, to: 1600, f: ['HUN', 'POL', 'HRE'],
    desc: 'Serbian and Hungarian light lancers. Fast raiders and pursuers.' },
  { id: 'sergeants', cat: 'cav', name: 'Mounted Sergeants', cost: 85, hp: 10, atk: 7, def: 5, rng: 0, ratk: 0, mv: 5,
    traits: ['charge'], icon: 'horse', from: 1200, to: 1450, f: ['HRE', 'FRA', 'ENG', 'TEU', 'HUN', 'SPA'],
    desc: 'Non-noble medium cavalry that supported the knights.' },
  { id: 'horsearchers', cat: 'cav', name: 'Horse Archers', cost: 80, hp: 10, atk: 4, def: 3, rng: 2, ratk: 5, mv: 7,
    traits: [], icon: 'bowhorse', from: 1200, to: 1700, f: ['HOR', 'OTT', 'MUS', 'HUN'],
    desc: 'Steppe riders with composite bows. Shoot, wheel away and shoot again.' },
  { id: 'mongollancers', cat: 'cav', name: 'Mongol Heavy Lancers', cost: 110, hp: 10, atk: 8, def: 6, rng: 0, ratk: 0, mv: 6,
    traits: ['charge', 'armored'], icon: 'lance', from: 1240, to: 1502, f: ['HOR'],
    desc: 'Lamellar-armoured shock cavalry that finished what the archers began.' },
  { id: 'sipahi', cat: 'cav', name: 'Sipahi', cost: 95, hp: 10, atk: 7, def: 5, rng: 0, ratk: 0, mv: 6,
    traits: ['charge'], icon: 'sabre', from: 1350, to: 1700, f: ['OTT'],
    desc: 'Ottoman timariot horsemen with lance, mace and bow.' },
  { id: 'akinji', cat: 'cav', name: 'Akinji Raiders', cost: 60, hp: 10, atk: 5, def: 3, rng: 1, ratk: 4, mv: 7,
    traits: [], icon: 'horse', from: 1350, to: 1600, f: ['OTT'],
    desc: 'Irregular border raiders. Cheap, very fast, fragile.' },
  { id: 'pomestnaya', cat: 'cav', name: 'Pomestnaya Cavalry', cost: 75, hp: 10, atk: 5, def: 4, rng: 2, ratk: 5, mv: 6,
    traits: [], icon: 'bowhorse', from: 1450, to: 1700, f: ['MUS'],
    desc: 'Mounted service gentry of Muscovy armed with bow and sabre.' },
  { id: 'pancerni', cat: 'cav', name: 'Pancerni', cost: 100, hp: 10, atk: 7, def: 6, rng: 1, ratk: 4, mv: 6,
    traits: ['charge'], icon: 'sabre', from: 1550, to: 1700, f: ['POL', 'LIT'],
    desc: 'Mail-clad medium cavalry with sabre, spear and bow.' },
  { id: 'reiters', cat: 'cav', name: 'Reiters', cost: 100, hp: 10, atk: 6, def: 6, rng: 1, ratk: 6, mv: 5,
    traits: ['armored'], icon: 'pistol', from: 1540, to: 1700, f: ['HRE', 'SWE', 'FRA', 'ENG'],
    desc: 'German pistoleers in black armour, firing wheel-lock pistols at close range.' },
  { id: 'cuirassiers', cat: 'cav', name: 'Cuirassiers', cost: 130, hp: 10, atk: 9, def: 8, rng: 0, ratk: 0, mv: 5,
    traits: ['charge', 'armored'], icon: 'horse', from: 1600, to: 1700, f: ['HRE', 'FRA', 'SWE', 'SPA', 'ENG'],
    desc: 'Three-quarter armoured heavy horse, the last heirs of the knights.' },
  { id: 'dragoons', cat: 'cav', name: 'Dragoons', cost: 85, hp: 10, atk: 5, def: 5, rng: 2, ratk: 5, mv: 6,
    traits: [], icon: 'musket', from: 1610, to: 1700, f: ['SWE', 'FRA', 'HRE', 'SPA', 'ENG', 'POL'],
    desc: 'Mounted musketeers who ride to battle and fire from the saddle or on foot.' },
  { id: 'litlight', cat: 'cav', name: 'Lithuanian Light Horse', cost: 70, hp: 10, atk: 5, def: 4, rng: 1, ratk: 4, mv: 7,
    traits: [], icon: 'horse', from: 1240, to: 1600, f: ['LIT', 'POL'],
    desc: 'Javelin-armed riders from the forests of the east, masters of feigned retreat.' },

  // ---------------- Infantry (18) ----------------
  { id: 'levy', cat: 'inf', name: 'Peasant Levy', cost: 20, hp: 10, atk: 3, def: 3, rng: 0, ratk: 0, mv: 4,
    traits: [], icon: 'flail', from: 1200, to: 1700, f: ['POL', 'LIT', 'HUN', 'MUS', 'TEU'],
    desc: 'Poorly armed farmers called up for war. Good for holding ground, little else.' },
  { id: 'spearmen', cat: 'inf', name: 'Feudal Spearmen', cost: 40, hp: 10, atk: 4, def: 5, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'spear', from: 1200, to: 1500, f: ['POL', 'LIT', 'HRE', 'FRA', 'ENG', 'HUN', 'MUS', 'TEU', 'SPA', 'SWE', 'SWI'],
    desc: 'Militia with spear and shield. A cheap screen against horsemen.' },
  { id: 'menatarms', cat: 'inf', name: 'Dismounted Men-at-Arms', cost: 90, hp: 10, atk: 7, def: 7, rng: 0, ratk: 0, mv: 3,
    traits: ['armored'], icon: 'sword', from: 1300, to: 1500, f: ['ENG', 'FRA', 'HRE', 'TEU'],
    desc: 'Knights fighting on foot in full plate with poleaxe and sword.' },
  { id: 'crossbow', cat: 'inf', name: 'Crossbowmen', cost: 60, hp: 10, atk: 3, def: 4, rng: 3, ratk: 6, mv: 4,
    traits: [], icon: 'crossbow', from: 1200, to: 1550, f: ['HRE', 'FRA', 'TEU', 'POL', 'LIT', 'HUN', 'SPA', 'SWI', 'SWE'],
    desc: 'Powerful bolts that punch through mail. Slow to reload but easy to train.' },
  { id: 'longbow', cat: 'inf', name: 'English Longbowmen', cost: 75, hp: 10, atk: 3, def: 3, rng: 4, ratk: 7, mv: 4,
    traits: [], icon: 'bow', from: 1280, to: 1550, f: ['ENG'],
    desc: 'Yeomen archers who won Crecy and Agincourt. Long range and a deadly rate of fire.' },
  { id: 'swisspike', cat: 'inf', name: 'Swiss Pikemen', cost: 95, hp: 10, atk: 7, def: 7, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'pike', from: 1400, to: 1600, f: ['SWI'],
    desc: 'Aggressive pike columns that attacked at the run. Nobody wanted to face them.' },
  { id: 'halberd', cat: 'inf', name: 'Halberdiers', cost: 70, hp: 10, atk: 7, def: 5, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'halberd', from: 1300, to: 1600, f: ['SWI', 'HRE', 'HUN'],
    desc: 'The halberd can hook a rider from his saddle and split his helmet.' },
  { id: 'landsknecht', cat: 'inf', name: 'Landsknechts', cost: 100, hp: 10, atk: 8, def: 6, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'pike', from: 1490, to: 1600, f: ['HRE'],
    desc: 'Flamboyant German mercenaries with pike and two-handed sword.' },
  { id: 'tercio', cat: 'inf', name: 'Tercio', cost: 140, hp: 10, atk: 7, def: 8, rng: 2, ratk: 5, mv: 3,
    traits: ['antiCav'], icon: 'pike', from: 1530, to: 1650, f: ['SPA'],
    desc: 'A great square of pikes ringed by arquebusiers. The backbone of Spanish power.' },
  { id: 'arquebus', cat: 'inf', name: 'Arquebusiers', cost: 65, hp: 10, atk: 3, def: 3, rng: 2, ratk: 7, mv: 4,
    traits: [], icon: 'musket', from: 1470, to: 1620, f: ['SPA', 'FRA', 'HRE', 'HUN', 'POL', 'SWI', 'ENG'],
    desc: 'Early matchlock gunners. Short range, but armour no longer protects.' },
  { id: 'musketeers', cat: 'inf', name: 'Musketeers', cost: 80, hp: 10, atk: 3, def: 3, rng: 3, ratk: 8, mv: 4,
    traits: [], icon: 'musket', from: 1580, to: 1700, f: ['SWE', 'HRE', 'FRA', 'SPA', 'POL', 'MUS', 'ENG'],
    desc: 'Heavy matchlock muskets fired in salvoes by ranks.' },
  { id: 'pikemen', cat: 'inf', name: 'Pikemen', cost: 70, hp: 10, atk: 5, def: 7, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'pike', from: 1550, to: 1700, f: ['SWE', 'HRE', 'FRA', 'ENG', 'SPA', 'SWI'],
    desc: 'The pike block that shelters the musketeers from enemy horse.' },
  { id: 'janissary', cat: 'inf', name: 'Janissaries', cost: 110, hp: 10, atk: 6, def: 5, rng: 2, ratk: 7, mv: 4,
    traits: [], icon: 'musket', from: 1380, to: 1700, f: ['OTT'],
    desc: 'The Sultan\'s elite standing infantry, first with bows, later with muskets.' },
  { id: 'azab', cat: 'inf', name: 'Azab Archers', cost: 45, hp: 10, atk: 3, def: 3, rng: 3, ratk: 5, mv: 4,
    traits: [], icon: 'bow', from: 1300, to: 1600, f: ['OTT'],
    desc: 'Light Anatolian foot archers, often placed in front to absorb the first blow.' },
  { id: 'streltsy', cat: 'inf', name: 'Streltsy', cost: 75, hp: 10, atk: 4, def: 4, rng: 2, ratk: 7, mv: 4,
    traits: [], icon: 'musket', from: 1550, to: 1700, f: ['MUS'],
    desc: 'Muscovite musketeers who rest their guns on a berdysh axe.' },
  { id: 'hajduk', cat: 'inf', name: 'Hajduks', cost: 70, hp: 10, atk: 5, def: 4, rng: 2, ratk: 6, mv: 4,
    traits: [], icon: 'musket', from: 1550, to: 1700, f: ['HUN', 'POL', 'LIT'],
    desc: 'Hungarian-style infantry with arquebus and sabre, tough and versatile.' },
  { id: 'billmen', cat: 'inf', name: 'Billmen', cost: 55, hp: 10, atk: 6, def: 5, rng: 0, ratk: 0, mv: 4,
    traits: ['antiCav'], icon: 'halberd', from: 1300, to: 1560, f: ['ENG'],
    desc: 'English foot with the hooked bill, stout companions of the archers.' },
  { id: 'almogavar', cat: 'inf', name: 'Almogavars', cost: 65, hp: 10, atk: 6, def: 4, rng: 1, ratk: 5, mv: 5,
    traits: [], icon: 'spear', from: 1250, to: 1400, f: ['SPA'],
    desc: 'Lightly equipped Iberian veterans who hurl javelins and close with short swords.' },

  // ---------------- Artillery (7) ----------------
  { id: 'springald', cat: 'art', name: 'Springald', cost: 70, hp: 10, atk: 1, def: 3, rng: 5, ratk: 6, mv: 2,
    traits: [], icon: 'engine', from: 1200, to: 1400, f: ['HRE', 'FRA', 'ENG', 'TEU', 'HOR', 'SPA', 'POL', 'HUN'],
    desc: 'A torsion engine shooting heavy bolts. Accurate and reusable on the field.' },
  { id: 'ribauld', cat: 'art', name: 'Ribauldequin', cost: 80, hp: 10, atk: 2, def: 3, rng: 3, ratk: 8, mv: 2,
    traits: [], icon: 'organ', from: 1340, to: 1500, f: ['HRE', 'FRA', 'ENG', 'HUN', 'POL', 'TEU', 'SWI'],
    desc: 'An organ gun of many small barrels fired in a single deadly volley.' },
  { id: 'bombard', cat: 'art', name: 'Bombard', cost: 110, hp: 10, atk: 1, def: 3, rng: 6, ratk: 10, mv: 1,
    traits: ['gun'], icon: 'cannon', from: 1350, to: 1500, f: ['OTT', 'HRE', 'FRA', 'ENG', 'HUN', 'TEU', 'POL', 'MUS', 'SPA', 'LIT'],
    desc: 'A huge wrought-iron gun. Slow and clumsy, but each stone ball tears through ranks.' },
  { id: 'greatgun', cat: 'art', name: 'Great Ottoman Cannon', cost: 150, hp: 10, atk: 1, def: 4, rng: 7, ratk: 12, mv: 1,
    traits: ['gun'], icon: 'cannon', from: 1450, to: 1700, f: ['OTT'],
    desc: 'Massive bronze guns of the Sultan\'s artillery corps.' },
  { id: 'culverin', cat: 'art', name: 'Field Culverin', cost: 120, hp: 10, atk: 1, def: 3, rng: 7, ratk: 9, mv: 2,
    traits: ['gun'], icon: 'cannon', from: 1480, to: 1700, f: ['SPA', 'FRA', 'HRE', 'ENG', 'SWE', 'POL', 'HUN', 'MUS', 'SWI', 'LIT'],
    desc: 'A long-barrelled bronze field gun with great range.' },
  { id: 'regimental', cat: 'art', name: 'Regimental Gun', cost: 80, hp: 10, atk: 2, def: 3, rng: 4, ratk: 7, mv: 3,
    traits: [], icon: 'lightgun', from: 1620, to: 1700, f: ['SWE', 'HRE', 'POL'],
    desc: 'Light 3-pounders that keep pace with the infantry. A Swedish innovation.' },
  { id: 'gulyay', cat: 'art', name: 'Gulyay-gorod', cost: 120, hp: 12, atk: 3, def: 8, rng: 4, ratk: 7, mv: 1,
    traits: ['fort'], icon: 'wagon', from: 1520, to: 1700, f: ['MUS'],
    desc: 'A walking fortress of wooden wall panels on wagons, bristling with guns.' },
];

const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]));

function factionAvailable(fac, era) { return fac.from <= era.to && fac.to >= era.from; }
// ---------------------------------------------------------------------------
// National doctrines: every nation modifies its units in its own way, so the
// same unit type fights differently under different banners.
// ---------------------------------------------------------------------------
const isMissile = u => u.rng > 0 && u.ratk >= u.atk;
const isFirearm = u => ['musket', 'pistol'].includes(u.icon) || u.id === 'janissary';
const DOCTRINES = {
  POL: { name: 'Noble Cavalry', desc: 'All cavalry +1 attack.',
    apply: u => { if (u.cat === 'cav') u.atk += 1; } },
  TEU: { name: 'Crusader Discipline', desc: 'All units +1 defence.',
    apply: u => { u.def += 1; } },
  LIT: { name: 'Forest Warfare', desc: 'Moves through forest at open-ground cost (cavalry 2). Mounted missile troops +1 missile attack.',
    apply: u => { u.forestWalk = true; if (u.cat === 'cav' && u.rng) u.ratk += 1; } },
  HRE: { name: 'Imperial Companies', desc: 'All infantry +1 attack.',
    apply: u => { if (u.cat === 'inf') u.atk += 1; } },
  FRA: { name: 'Furia Francese', desc: 'Cavalry charges hit for +70% instead of +40%. Artillery +1 range.',
    apply: u => { if (u.traits.includes('charge')) u.chargeBonus = 0.7; if (u.cat === 'art') u.rng += 1; } },
  ENG: { name: 'Massed Archery', desc: 'Missile infantry +1 range. Melee infantry +1 defence.',
    apply: u => { if (u.cat === 'inf') { if (isMissile(u)) u.rng += 1; else u.def += 1; } } },
  OTT: { name: 'Sultan\'s Arsenal', desc: 'Artillery +1 range and +2 missile attack.',
    apply: u => { if (u.cat === 'art') { u.rng += 1; u.ratk += 2; } } },
  MUS: { name: 'Endless Levies', desc: 'All units cost 15% less.',
    apply: u => { u.cost = Math.round(u.cost * 0.85 / 5) * 5; } },
  HOR: { name: 'Mongol Horde', desc: 'Cavalry +1 movement. Horse archers +1 range.',
    apply: u => { if (u.cat === 'cav') { u.mv += 1; if (u.rng) u.rng += 1; } } },
  HUN: { name: 'Border Warriors', desc: 'Cavalry +1 defence. Missile units +1 missile attack.',
    apply: u => { if (u.cat === 'cav') u.def += 1; if (isMissile(u) && u.cat !== 'art') u.ratk += 1; } },
  SWI: { name: 'Pike Push', desc: 'Anti-cavalry infantry +1 attack and +1 movement.',
    apply: u => { if (u.cat === 'inf' && u.traits.includes('antiCav')) { u.atk += 1; u.mv += 1; } } },
  SPA: { name: 'Tercio Veterans', desc: 'All infantry +1 defence. Firearms +1 missile attack.',
    apply: u => { if (u.cat === 'inf') u.def += 1; if (isFirearm(u)) u.ratk += 1; } },
  SWE: { name: 'Gustavian Reforms', desc: 'All cavalry gains Charge. Artillery +1 movement and +1 range.',
    apply: u => { if (u.cat === 'cav' && !u.traits.includes('charge')) u.traits.push('charge'); if (u.cat === 'art') { u.mv += 1; u.rng += 1; } } },
};

const _natCache = new Map();
function natUnit(id, facId) {
  const k = id + '@' + facId;
  if (!_natCache.has(k)) {
    const base = UNIT_BY_ID[id];
    const u = { ...base, traits: base.traits.slice() };
    if (DOCTRINES[facId]) DOCTRINES[facId].apply(u);
    _natCache.set(k, u);
  }
  return _natCache.get(k);
}

function unitsFor(facId, era) {
  return UNITS.filter(u => u.f.includes(facId) && u.from <= era.to && u.to >= era.from).map(u => natUnit(u.id, facId));
}
