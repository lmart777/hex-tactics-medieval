# Banners & Bastions: Hex Tactics 1200–1700

A turn-based tactical wargame for the browser, set between the 13th and 17th centuries. Pick an era and a nation, spend a fixed war chest of **1000 points** on an army of commanders, cavalry, infantry and artillery, then fight the computer on a randomly generated hex battlefield with rivers, fords, bridges, woods, hills, marshes and villages.

No build step and no dependencies: everything is plain HTML, CSS and JavaScript, and all artwork (terrain, heraldry, unit counters) is painted procedurally on a canvas.

**Play in the browser:** https://claude.ai/artifact/6EUw7jby1kzHqeKF8Es4P6 (visible to the repo owner)

## How to play

Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari), or serve the folder with any static server, for example `python3 -m http.server`.

1. **Choose the era** (High Middle Ages, Late Middle Ages, Renaissance, Early Modern). It decides which nations and units are available.
2. **Choose your nation** and an opponent (or a random one).
3. **Muster your army** within 1000 points. You need at least one commander; the most senior one becomes your **General ★**. *Auto-fill* completes an army for you.
4. **Deploy** in the gold zone on the left. Click a unit, then a free hex to move it, or another unit to swap. *New map* rerolls the battlefield.
5. **Fight.** Click a unit to see where it can move (gold hexes) and whom it can attack (red ring = melee, orange ring = missiles). Hover an enemy to see a damage forecast. Press **End turn** (or `E`) when done.

## Rules

- **Turns:** you move first. Each unit may move once and then attack once; attacking ends its move.
- **Movement:** terrain costs movement points per unit type. Rivers are impassable except at fords and bridges. Entering a hex next to an enemy stops movement (zone of control).
- **Melee:** the defender strikes back if it survives. Each other friendly unit touching the target adds +10% (flanking, up to +30%).
- **Missiles:** shooting draws no return fire. Hills add +1 range. Heavy guns cannot fire after moving.
- **Charge:** cavalry with *charge* gets +40% after moving 2+ hexes over open ground; not into woods, marsh, villages or fords, and never against pikes (*anti-cavalry*) or wagon forts.
- **Terrain defence:** village ×1.5, woods ×1.35, hills ×1.3, open ×1.0, bridge ×0.9, marsh ×0.85, ford ×0.75.
- **Commanders** give +20–30% attack and defence to friendly units within their radius.
- **Damage:** `4.5 × A / (A + D) × (0.5 + 0.5 × strength left)` with ±25% luck. Units have 10 strength points (commanders 6–8).

### Victory conditions

1. **Decapitation:** the enemy General ★ is killed and the army flees.
2. **Rout:** an army drops to one third of its starting strength (in points).
3. **Nightfall:** after 20 turns the side with more victory points wins: 100 per village held plus the points of enemy strength destroyed.

## Units (50)

### Commanders (9)

| Unit | Cost | Atk | Missile (range) | Def | Move | Str | Abilities | Years | Nations |
|---|---|---|---|---|---|---|---|---|---|
| Warrior King | 160 | 8 | – | 8 | 5 | 8 | aura, armored | 1200–1700 | POL, FRA, ENG, HUN, SWE, SPA |
| Feudal Lord | 90 | 7 | – | 7 | 5 | 6 | aura, armored | 1200–1500 | POL, LIT, HRE, FRA, ENG, HUN, SPA, SWE |
| Grand Master | 120 | 8 | – | 8 | 5 | 7 | aura, armored | 1200–1525 | TEU |
| Hetman | 110 | 6 | – | 6 | 6 | 6 | aura | 1500–1700 | POL, LIT |
| Khan | 120 | 7 | 5 (2) | 6 | 6 | 6 | aura | 1240–1502 | HOR |
| Beylerbey Pasha | 110 | 6 | – | 6 | 5 | 6 | aura | 1300–1700 | OTT |
| Captain-General | 95 | 6 | – | 6 | 4 | 6 | aura | 1300–1700 | SWI, SPA, FRA, HRE |
| Boyar Voivode | 90 | 6 | – | 6 | 5 | 6 | aura, armored | 1300–1700 | MUS, LIT |
| Field Marshal | 130 | 5 | – | 6 | 5 | 6 | aura | 1600–1700 | SWE, HRE, FRA, SPA, ENG |

### Cavalry (16)

| Unit | Cost | Atk | Missile (range) | Def | Move | Str | Abilities | Years | Nations |
|---|---|---|---|---|---|---|---|---|---|
| Knights | 120 | 9 | – | 7 | 5 | 10 | charge, armored | 1200–1500 | POL, LIT, HRE, FRA, ENG, HUN, SPA, SWE |
| Knight Brothers | 135 | 9 | – | 8 | 5 | 10 | charge, armored | 1200–1525 | TEU |
| Gendarmes | 140 | 10 | – | 8 | 5 | 10 | charge, armored | 1445–1600 | FRA |
| Winged Hussars | 140 | 10 | – | 6 | 6 | 10 | charge | 1500–1700 | POL, LIT |
| Light Hussars | 70 | 6 | – | 4 | 7 | 10 | charge | 1450–1600 | HUN, POL, HRE |
| Mounted Sergeants | 85 | 7 | – | 5 | 5 | 10 | charge | 1200–1450 | HRE, FRA, ENG, TEU, HUN, SPA, SWE, POL |
| Horse Archers | 80 | 4 | 5 (2) | 3 | 7 | 10 | – | 1200–1700 | HOR, OTT, MUS, HUN |
| Mongol Heavy Lancers | 110 | 8 | – | 6 | 6 | 10 | charge, armored | 1240–1502 | HOR |
| Sipahi | 95 | 7 | – | 5 | 6 | 10 | charge | 1350–1700 | OTT |
| Akinji Raiders | 60 | 5 | 4 (1) | 3 | 7 | 10 | – | 1350–1600 | OTT |
| Pomestnaya Cavalry | 75 | 5 | 5 (2) | 4 | 6 | 10 | – | 1450–1700 | MUS |
| Pancerni | 100 | 7 | 4 (1) | 6 | 6 | 10 | charge | 1550–1700 | POL, LIT |
| Reiters | 100 | 6 | 6 (1) | 6 | 5 | 10 | armored | 1540–1700 | HRE, SWE, FRA, ENG |
| Cuirassiers | 130 | 9 | – | 8 | 5 | 10 | charge, armored | 1600–1700 | HRE, FRA, SWE, SPA, ENG |
| Dragoons | 85 | 5 | 5 (2) | 5 | 6 | 10 | – | 1610–1700 | SWE, FRA, HRE, SPA, ENG, POL |
| Lithuanian Light Horse | 70 | 5 | 4 (1) | 4 | 7 | 10 | – | 1240–1600 | LIT, POL |

### Infantry (18)

| Unit | Cost | Atk | Missile (range) | Def | Move | Str | Abilities | Years | Nations |
|---|---|---|---|---|---|---|---|---|---|
| Peasant Levy | 20 | 3 | – | 3 | 4 | 10 | – | 1200–1700 | POL, LIT, HRE, FRA, ENG, HUN, MUS, TEU, SPA, SWE |
| Feudal Spearmen | 40 | 4 | – | 5 | 4 | 10 | antiCav | 1200–1500 | POL, LIT, HRE, FRA, ENG, HUN, MUS, TEU, SPA, SWE, SWI |
| Dismounted Men-at-Arms | 90 | 7 | – | 7 | 3 | 10 | armored | 1300–1500 | ENG, FRA, HRE, TEU |
| Crossbowmen | 60 | 3 | 6 (3) | 4 | 4 | 10 | – | 1200–1550 | HRE, FRA, TEU, POL, LIT, HUN, SPA, SWI, SWE |
| English Longbowmen | 75 | 3 | 7 (4) | 3 | 4 | 10 | – | 1280–1550 | ENG |
| Swiss Pikemen | 95 | 7 | – | 7 | 4 | 10 | antiCav | 1400–1600 | SWI |
| Halberdiers | 70 | 7 | – | 5 | 4 | 10 | antiCav | 1300–1600 | SWI, HRE, HUN |
| Landsknechts | 100 | 8 | – | 6 | 4 | 10 | antiCav | 1490–1600 | HRE |
| Tercio | 140 | 7 | 5 (2) | 8 | 3 | 10 | antiCav | 1530–1650 | SPA |
| Arquebusiers | 65 | 3 | 7 (2) | 3 | 4 | 10 | – | 1470–1620 | SPA, FRA, HRE, HUN, POL, SWI, ENG, SWE |
| Musketeers | 80 | 3 | 8 (3) | 3 | 4 | 10 | – | 1580–1700 | SWE, HRE, FRA, SPA, POL, MUS, ENG, SWI, HUN |
| Pikemen | 70 | 5 | – | 7 | 4 | 10 | antiCav | 1550–1700 | SWE, HRE, FRA, ENG, SPA, SWI |
| Janissaries | 110 | 6 | 7 (2) | 5 | 4 | 10 | – | 1380–1700 | OTT |
| Azab Archers | 45 | 3 | 5 (3) | 3 | 4 | 10 | – | 1300–1600 | OTT |
| Streltsy | 75 | 4 | 7 (2) | 4 | 4 | 10 | – | 1550–1700 | MUS |
| Hajduks | 70 | 5 | 6 (2) | 4 | 4 | 10 | – | 1550–1700 | HUN, POL, LIT |
| Billmen | 55 | 6 | – | 5 | 4 | 10 | antiCav | 1300–1560 | ENG |
| Almogavars | 65 | 6 | 5 (1) | 4 | 5 | 10 | – | 1250–1400 | SPA |

### Artillery (7)

| Unit | Cost | Atk | Missile (range) | Def | Move | Str | Abilities | Years | Nations |
|---|---|---|---|---|---|---|---|---|---|
| Springald | 70 | 1 | 6 (4) | 3 | 2 | 10 | – | 1200–1400 | HRE, FRA, ENG, TEU, HOR, SPA, POL, HUN |
| Ribauldequin | 80 | 2 | 8 (2) | 3 | 2 | 10 | – | 1340–1500 | HRE, FRA, ENG, HUN, POL, TEU, SWI |
| Bombard | 110 | 1 | 10 (4) | 3 | 1 | 10 | gun | 1350–1500 | OTT, HRE, FRA, ENG, HUN, TEU, POL, MUS, SPA, LIT |
| Great Ottoman Cannon | 150 | 1 | 12 (5) | 4 | 1 | 10 | gun | 1450–1700 | OTT |
| Field Culverin | 120 | 1 | 9 (5) | 3 | 2 | 10 | gun | 1480–1700 | SPA, FRA, HRE, ENG, SWE, POL, HUN, MUS, SWI, LIT |
| Regimental Gun | 80 | 2 | 7 (3) | 3 | 3 | 10 | – | 1620–1700 | SWE, HRE, POL |
| Gulyay-gorod | 120 | 3 | 7 (3) | 8 | 1 | 12 | fort | 1520–1700 | MUS |

## Nations (13)

| Code | Nation | Years | Character |
|---|---|---|---|
| POL | Kingdom of Poland | 1200–1700 | Heavy knights in the Middle Ages, later the famous winged hussars and pancerni. |
| TEU | Teutonic Order | 1200–1525 | Crusading monastic knights. Superb heavy cavalry, crossbows and early guns. |
| LIT | Grand Duchy of Lithuania | 1240–1700 | Fast light horse from the eastern marches, boyar retinues and Polish allies. |
| HRE | Holy Roman Empire | 1200–1700 | Imperial knights, then Landsknechts, reiters and cuirassiers. |
| FRA | Kingdom of France | 1200–1700 | The flower of chivalry, later the gendarmes and the first royal artillery train. |
| ENG | Kingdom of England | 1200–1700 | Longbowmen and dismounted men-at-arms; later pike, musket and horse. |
| OTT | Ottoman Empire | 1300–1700 | Janissaries, sipahi horsemen, akinji raiders and enormous cannon. |
| MUS | Muscovy | 1300–1700 | Mounted gentry archers, streltsy with berdysh axes and the walking fortress. |
| HOR | Golden Horde | 1240–1502 | Mongol horse archers and lancers. Fast, deadly and hard to pin down. |
| HUN | Kingdom of Hungary | 1200–1700 | Knights and the original hussars, the Black Army and the hajduks. |
| SWI | Swiss Confederacy | 1291–1700 | No cavalry to speak of, but the most feared pike and halberd infantry in Europe. |
| SPA | Castile and Spain | 1200–1700 | Almogavars of the Reconquista, then the tercios that dominated Europe. |
| SWE | Kingdom of Sweden | 1300–1700 | Disciplined musketeer brigades, aggressive cavalry and light regimental guns. |

## Project layout

| File | Purpose |
|---|---|
| `index.html` | Page structure: setup, muster and battle screens |
| `css/style.css` | Parchment and wood board-game styling |
| `js/data.js` | Eras, nations, terrain and the 50 unit types (edit here to rebalance) |
| `js/hex.js` | Hex grid maths, seeded random numbers and noise |
| `js/mapgen.js` | Random battlefield generator |
| `js/render.js` | Painted terrain, heraldry and unit counters |
| `js/combat.js` | Movement, combat resolution and victory checks |
| `js/ai.js` | Computer army building, deployment and tactics |
| `js/game.js` | Game flow and user interface |
