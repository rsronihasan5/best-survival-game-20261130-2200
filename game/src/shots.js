// Glowcap Hollow — screenshot scenes.
//
// ?scene=day|night|build|storm stages a real game state for the
// camera: the world is the same seeded hollow, the player, the
// inventory, the structures and the wolves are placed by the same
// code the game itself runs, and then the game plays on from
// there. Screenshots taken this way are real renders of the game,
// never composites. Default (no scene) starts on the title screen.

import { TILE } from './config.js';
import { addItem } from './inventory.js';
import { addLog } from './log.js';
import { tileAt } from './world.js';

function nearSpawn(game, dxTiles, dyTiles) {
  return { x: game.world.spawn.x + dxTiles * TILE, y: game.world.spawn.y + dyTiles * TILE };
}

function giveStarterKit(game) {
  addItem(game, 'wood', 14);
  addItem(game, 'stone', 9);
  addItem(game, 'fiber', 6);
  addItem(game, 'berry', 8);
  addItem(game, 'glowcap', 5);
  addItem(game, 'meat', 2);
  addItem(game, 'cooked', 1);
  addItem(game, 'torch', 1);
  addItem(game, 'spear', 1);
  game.player.hasSpear = true;
}

function buildCamp(game) {
  const s = game.world.spawn;
  const tx = Math.floor(s.x / TILE);
  const ty = Math.floor(s.y / TILE);
  game.structures.push({ kind: 'campfire', tx: tx + 1, ty: ty + 1, fuel: 50, lit: true });
  // A palisade ring around the fire, with a gap to walk through.
  const ring = [[-1, -1], [0, -1], [1, -1], [2, -1], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [-1, 2], [-1, 1]];
  for (const [dx, dy] of ring) {
    game.structures.push({ kind: 'wall', tx: tx + 1 + dx, ty: ty + 1 + dy });
  }
  game.structures.push({ kind: 'snare', tx: tx - 2, ty: ty + 2, sprung: false, caught: false });
}

function placeWolves(game, n, dist) {
  const p = game.player;
  const dirAngle = { north: -Math.PI / 2, east: 0, south: Math.PI / 2, west: Math.PI };
  const base = dirAngle[game.wolfDirection || 'north'];
  for (let i = 0; i < n; i++) {
    // Search nearby angles and distances for a land spot at a
    // readable distance — never stage a wolf in open water, and
    // never right on top of the player.
    let spot = null;
    const dists = [dist, dist + 30, dist - 30, dist + 60];
    const offs = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];
    outer:
    for (const d of dists) {
      for (const o of offs) {
        const a = base + (i - (n - 1) / 2) * 0.5 + o;
        const x = p.x + Math.cos(a) * d;
        const y = p.y + Math.sin(a) * d;
        if (tileAt(game.world, x, y) !== 2) { spot = { x, y }; break outer; }
      }
    }
    if (!spot) spot = { x: p.x + Math.cos(base) * dist, y: p.y + Math.sin(base) * dist };
    game.wolves.push({
      x: spot.x, y: spot.y,
      hp: 3, biteT: 0, state: 'hunt', flinchT: 0, growlT: 2,
    });
  }
}

export function applyScene(game, name) {
  if (!name) return;
  game.screen = 'playing';
  const p = game.player;
  if (name === 'day') {
    // Mid-morning gathering: full inventory, a hare nearby, a
    // berry bush and a tree in reach, campfire already built.
    game.clock = 30;
    game.phase = 'day';
    game.phaseT = 30;
    giveStarterKit(game);
    buildCamp(game);
    p.x = game.world.spawn.x + 2 * TILE;
    p.y = game.world.spawn.y + TILE;
    game.gathered = 12;
    game.crafted = 3;
    game.hares[0].x = p.x + 90;
    game.hares[0].y = p.y - 40;
    addLog(game, 'The tree falls. +3 wood.');
    addLog(game, 'You pick the bush clean. +4 berries.');
    addLog(game, 'Morning sun over the hollow. Gather while it lasts.');
  } else if (name === 'night') {
    // Deep night under attack: torch lit, fire burning, wolves
    // closing in from the north, warmth falling.
    game.clock = 105;
    game.phase = 'night';
    game.phaseT = 15;
    game.day = 2;
    giveStarterKit(game);
    buildCamp(game);
    p.x = game.world.spawn.x + TILE;
    p.y = game.world.spawn.y + TILE;
    p.torchT = 38;
    p.hunger = 64;
    p.warmth = 71;
    p.health = 82;
    game.gathered = 21;
    game.crafted = 5;
    game.wolfDirection = 'north';
    placeWolves(game, 3, 190);
    addLog(game, 'Night. Stay in the light.');
    addLog(game, 'Howls rise from the north. 3 shade wolves are coming!');
    addLog(game, 'Torch lit. Its glow pushes the dark back for 45 seconds.');
  } else if (name === 'build') {
    // Late afternoon at the camp: walls up, snare set, meat
    // roasting, craft menu open over the scene.
    game.clock = 62;
    game.phase = 'day';
    game.phaseT = 62;
    giveStarterKit(game);
    buildCamp(game);
    p.x = game.world.spawn.x;
    p.y = game.world.spawn.y + 2 * TILE;
    game.structures.find((s) => s.kind === 'snare').caught = true;
    game.craftOpen = true;
    game.gathered = 18;
    game.crafted = 6;
    addLog(game, 'Campfire built. Light + warmth. Wolves keep their distance.');
    addLog(game, 'Palisade wall built. Blocks wolves.');
    addLog(game, 'Your snare caught a dusk hare! +1 raw meat.');
  } else if (name === 'storm') {
    // Rainy dusk: fog, falling warmth, wolves at the treeline.
    game.clock = 82;
    game.phase = 'dusk';
    game.phaseT = 7;
    game.day = 3;
    game.weather = 'rain';
    game.weatherStrength = 1;
    giveStarterKit(game);
    buildCamp(game);
    p.x = game.world.spawn.x + TILE;
    p.y = game.world.spawn.y;
    p.torchT = 30;
    p.warmth = 58;
    p.hunger = 47;
    game.gathered = 30;
    game.crafted = 8;
    game.wolfDirection = 'east';
    game.wolfWarnT = 6;
    placeWolves(game, 2, 220);
    addLog(game, 'Rain sets in. It soaks you and gnaws at your fire.');
    addLog(game, 'Dusk falls. The wolves will come tonight — light a fire.');
  }
  // Center the camera on the staged player at once.
  game.cam.x = p.x - 480;
  game.cam.y = p.y - 300;
}
