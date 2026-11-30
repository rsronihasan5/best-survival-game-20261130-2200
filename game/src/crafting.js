// Glowcap Hollow — crafting and building.
//
// Recipes turn gathered material into answers for dangers:
// a campfire for light and warmth, a torch to carry the light,
// a spear to fight back, palisade walls to hide behind, a snare
// that hunts while you sleep, a bandage that mends bites.
// Building happens on the tile in front of the player.

import { RECIPES, TILE, FIRE_FUEL_MAX } from './config.js';
import { hasItems, takeItems } from './inventory.js';
import { addLog } from './log.js';
import { sfx } from './audio.js';
import { tileAt } from './world.js';

export function tryCraft(game, id) {
  const r = RECIPES[id];
  if (!r) return false;
  if (!hasItems(game, r.cost)) {
    addLog(game, `Need more for ${r.name}: ` + Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(', ') + '.');
    return false;
  }
  const p = game.player;
  if (id === 'bandage') {
    takeItems(game, r.cost);
    p.health = Math.min(100, p.health + 25);
    game.crafted += 1;
    addLog(game, 'Bandage bound. +25 health.');
    sfx.craft(game);
    return true;
  }
  if (id === 'torch') {
    takeItems(game, r.cost);
    game.inv.torch += 1;
    game.crafted += 1;
    addLog(game, 'Torch wrapped and dipped. Press F to light it.');
    sfx.craft(game);
    return true;
  }
  if (id === 'spear') {
    takeItems(game, r.cost);
    game.inv.spear += 1;
    p.hasSpear = true;
    game.crafted += 1;
    addLog(game, 'Spear hafted and knapped. Click to swing it.');
    sfx.craft(game);
    return true;
  }
  // campfire, wall, snare are placed on the tile ahead of the player.
  const tx = Math.floor((p.x + p.aimX * 26) / TILE);
  const ty = Math.floor((p.y + p.aimY * 26) / TILE);
  if (tileAt(game.world, tx * TILE + 16, ty * TILE + 16) === 2) {
    addLog(game, 'Too wet to build there — that is open water.');
    return false;
  }
  if (game.structures.some((s) => s.tx === tx && s.ty === ty)) {
    addLog(game, 'Something already stands on that spot.');
    return false;
  }
  if (game.world.resources.some((r) => r.tx === tx && r.ty === ty)) {
    addLog(game, 'Clear that spot first — something grows there.');
    return false;
  }
  takeItems(game, r.cost);
  const s = { kind: id, tx, ty };
  if (id === 'campfire') { s.fuel = FIRE_FUEL_MAX; s.lit = true; }
  if (id === 'snare') { s.sprung = false; s.caught = false; }
  game.structures.push(s);
  game.crafted += 1;
  addLog(game, `${r.name} built. ${r.blurb}`);
  sfx.craft(game);
  return true;
}

// Feed one wood to the nearest lit campfire within reach.
export function feedFire(game) {
  const p = game.player;
  const fire = nearestFire(game, p.x, p.y, 70);
  if (!fire) return false;
  if (game.inv.wood < 1) { addLog(game, 'No wood to feed the fire.'); return false; }
  game.inv.wood -= 1;
  fire.fuel = Math.min(FIRE_FUEL_MAX, fire.fuel + 20);
  fire.lit = true;
  addLog(game, 'You feed the fire. It burns brighter.');
  sfx.fire(game);
  return true;
}

export function nearestFire(game, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const s of game.structures) {
    if (s.kind !== 'campfire') continue;
    const cx = s.tx * TILE + TILE / 2;
    const cy = s.ty * TILE + TILE / 2;
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

// Cook raw meat at a lit campfire: real food for the night.
export function cookAtFire(game) {
  const p = game.player;
  const fire = nearestFire(game, p.x, p.y, 70);
  if (!fire || !fire.lit) return false;
  if (game.inv.meat < 1) { addLog(game, 'No raw meat to cook. Hunt a hare first.'); return false; }
  game.inv.meat -= 1;
  game.inv.cooked += 1;
  addLog(game, 'Meat roasts over the fire. +1 roast meat.');
  sfx.fire(game);
  return true;
}

// Fire burns down; rain hurries it. An unlit fire can be re-lit
// with a torch or by feeding it wood.
export function updateStructures(game, dt) {
  for (const s of game.structures) {
    if (s.kind !== 'campfire') continue;
    if (!s.lit) continue;
    s.fuel -= dt * (game.weather === 'rain' ? 1.8 : 1);
    if (s.fuel <= 0) {
      s.fuel = 0;
      s.lit = false;
      addLog(game, 'Your campfire has gone out. Feed it wood to relight it.');
    }
  }
}

// Is this point inside any lit fire's glow?
export function inFirelight(game, x, y) {
  for (const s of game.structures) {
    if (s.kind !== 'campfire' || !s.lit) continue;
    const cx = s.tx * TILE + TILE / 2;
    const cy = s.ty * TILE + TILE / 2;
    const dx = cx - x;
    const dy = cy - y;
    if (dx * dx + dy * dy < 150 * 150) return true;
  }
  return false;
}
