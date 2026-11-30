// Glowcap Hollow — the inventory.
//
// Nine slots, plain counts. Food is eaten from here (Q for berries,
// click a slot or press its key), torches and spears are tools that
// are spent or carried, and everything else is crafting material.
// Wood is the contested resource: fuel or building, never both.

import { EAT_BERRY, EAT_MEAT, EAT_COOKED } from './config.js';
import { addLog } from './log.js';
import { sfx } from './audio.js';

export function addItem(game, id, n) {
  game.inv[id] = (game.inv[id] || 0) + n;
}

export function hasItems(game, cost) {
  return Object.entries(cost).every(([id, n]) => (game.inv[id] || 0) >= n);
}

export function takeItems(game, cost) {
  for (const [id, n] of Object.entries(cost)) game.inv[id] -= n;
}

// Eat the best food available: roast meat, then berries, then raw meat.
export function eatFood(game) {
  const p = game.player;
  if (p.hunger >= 100) { addLog(game, 'You are full already.'); return; }
  if (game.inv.cooked > 0) {
    game.inv.cooked -= 1;
    p.hunger = Math.min(100, p.hunger + EAT_COOKED);
    p.health = Math.min(100, p.health + 6);
    addLog(game, 'You eat roast meat. Warm and filling. (+42 hunger)');
    sfx.eat(game);
  } else if (game.inv.berry > 0) {
    game.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + EAT_BERRY);
    addLog(game, 'You eat a handful of berries. (+14 hunger)');
    sfx.eat(game);
  } else if (game.inv.meat > 0) {
    game.inv.meat -= 1;
    p.hunger = Math.min(100, p.hunger + EAT_MEAT);
    p.health = Math.max(1, p.health - 3);
    addLog(game, 'Raw meat settles badly. (+8 hunger, -3 health) Cook it next time.');
    sfx.eat(game);
  } else {
    addLog(game, 'Nothing to eat. Gather berries or hunt a hare.');
  }
}

// The hotbar order the HUD draws.
export const HOTBAR = ['wood', 'stone', 'fiber', 'berry', 'glowcap', 'meat', 'cooked', 'torch', 'spear'];
