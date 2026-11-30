// Glowcap Hollow — the central game state.
//
// One plain object holds everything: the world, the player, the
// creatures, the clock, the weather, the inventory and the score.
// Every other module reads or updates this object and nothing else,
// so the whole game can be saved, reset or staged for a screenshot
// by touching one place.

import { mulberry32 } from './rng.js';
import { WORLD_SEED } from './config.js';
import { generateWorld } from './world.js';

export function createGame() {
  const rng = mulberry32(WORLD_SEED);
  const world = generateWorld(rng);
  const game = {
    rng,
    world,
    // Clock: seconds into the current day cycle, and which day it is.
    clock: 0,
    day: 1,
    phase: 'day', // day | dusk | night | dawn
    phaseT: 0, // seconds into the current phase
    // Weather: clear | rain | fog, with a strength 0..1.
    weather: 'clear',
    weatherStrength: 0,
    weatherTimer: 40,
    // The player, Wren the forager.
    player: {
      x: world.spawn.x,
      y: world.spawn.y,
      vx: 0,
      vy: 0,
      facing: 1, // -1 left, 1 right
      aimX: 1,
      aimY: 0,
      health: 100,
      hunger: 92,
      warmth: 100,
      attackCooldown: 0,
      swingT: 0, // swing animation timer
      hurtT: 0, // red flash timer after a bite
      hasSpear: false,
      torchT: 0, // seconds of torch light left, 0 = none
      moving: false,
    },
    // Inventory: item id -> count. Crafted tools live here too.
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, glowcap: 0, meat: 0, cooked: 0, torch: 0, spear: 0 },
    // Built things: {kind, tx, ty, ...} placed on the tile grid.
    structures: [],
    // Creatures: hares (prey) and shade wolves (threat).
    hares: [],
    wolves: [],
    // Floating damage/pickup numbers and particles.
    floaters: [],
    particles: [],
    // Event log lines shown in the HUD, newest first.
    log: [],
    // Screen flow: title | playing | paused | dead | won
    screen: 'title',
    // Wolf-night state: the telegraphed attack.
    wolfWave: 0, // wolves still to spawn this night
    wolfWarnT: 0, // seconds the warning banner has shown
    wolvesRepelled: 0,
    wolvesKilled: 0,
    haresCaught: 0,
    crafted: 0,
    gathered: 0,
    damageTaken: 0,
    score: 0,
    // Input snapshot, filled by input.js each frame.
    keys: {},
    mouse: { x: 0, y: 0, down: false, clicked: false },
    // Camera follows the player.
    cam: { x: 0, y: 0 },
    shake: 0,
    time: 0, // total seconds played
    muted: false,
    craftOpen: false,
    helpOpen: false,
    endReason: '',
  };
  spawnHares(game, 7);
  return game;
}

export function spawnHares(game, n) {
  for (let i = 0; i < n; i++) {
    const p = game.world.randomClearSpot(game.rng, 6);
    game.hares.push({
      x: p.x, y: p.y, hp: 1, dir: game.rng() * Math.PI * 2,
      idleT: 1 + game.rng() * 2, hopT: 0, state: 'idle',
    });
  }
}

// Put the game back to a fresh first morning.
export function resetGame(game) {
  const fresh = createGame();
  for (const k of Object.keys(game)) delete game[k];
  Object.assign(game, fresh);
  game.screen = 'playing';
}
