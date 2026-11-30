// Glowcap Hollow — creatures: dusk hares and shade wolves.
//
// Hares are prey: they idle, hop away from the player, and drop
// raw meat when speared or snared. Wolves are the threat: they
// are planned at dusk, announced with a howl and a banner, spawn
// at the map edge in the direction the banner names, and hunt the
// player — but they will not step into a lit campfire's glow, and
// a torch's light makes them flinch. That telegraph is the
// counterplay: see them coming, get to the light, or fight.

import { WOLF_SPEED, WOLF_HP, WOLF_BITE, WOLF_BITE_COOLDOWN, HARE_SPEED, TILE } from './config.js';
import { addLog } from './log.js';
import { sfx } from './audio.js';
import { inFirelight } from './crafting.js';
import { isWalkable } from './world.js';

const DIRECTIONS = ['north', 'east', 'south', 'west'];

export function planWolfNight(game) {
  // More wolves each night: 2 on night one, up to 5 by night five.
  const night = Math.min(game.day, 5);
  game.wolfWave = 1 + night;
  game.wolfWarnT = 6;
  game.wolfDirection = DIRECTIONS[Math.floor(game.rng() * 4)];
  addLog(game, `Howls rise from the ${game.wolfDirection}. ${game.wolfWave} shade wolves are coming!`);
}

// Spawn one wolf of the night's wave at the named edge.
export function spawnWolf(game) {
  if (game.wolfWave <= 0) return;
  game.wolfWave -= 1;
  const p = game.player;
  const d = game.wolfDirection || 'north';
  let x;
  let y;
  const off = 320 + game.rng() * 160;
  if (d === 'north') { x = p.x + (game.rng() - 0.5) * 300; y = p.y - off; }
  else if (d === 'south') { x = p.x + (game.rng() - 0.5) * 300; y = p.y + off; }
  else if (d === 'east') { x = p.x + off; y = p.y + (game.rng() - 0.5) * 300; }
  else { x = p.x - off; y = p.y + (game.rng() - 0.5) * 300; }
  game.wolves.push({ x, y, hp: WOLF_HP, biteT: 0, state: 'hunt', flinchT: 0, growlT: 0 });
  sfx.howl(game);
}

export function updateWolves(game, dt) {
  const p = game.player;
  // Spawn the wave gradually through the night, one at a time.
  if (game.phase === 'night' && game.wolfWave > 0 && game.wolves.length < 3) {
    game.wolfSpawnT = (game.wolfSpawnT || 0) - dt;
    if (game.wolfSpawnT <= 0) {
      spawnWolf(game);
      game.wolfSpawnT = 7;
    }
  }
  for (const w of game.wolves) {
    w.biteT -= dt;
    w.flinchT -= dt;
    w.growlT -= dt;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    // A lit torch makes a wolf flinch and circle instead of closing in.
    const torchOut = p.torchT > 0 && dist < 110;
    const fireNear = inFirelight(game, w.x, w.y);
    if (w.flinchT > 0 || torchOut) {
      // Circle the player at a wary distance.
      const ang = Math.atan2(dy, dx) + Math.PI / 2;
      const tx = p.x + Math.cos(ang) * 120;
      const ty = p.y + Math.sin(ang) * 120;
      moveToward(game, w, tx, ty, WOLF_SPEED * 0.55, dt);
      continue;
    }
    if (fireNear) {
      // Wolves pace at the edge of the firelight, waiting for a mistake.
      moveToward(game, w, p.x, p.y, WOLF_SPEED * 0.4, dt);
      if (dist > 165) moveToward(game, w, p.x, p.y, WOLF_SPEED * 0.5, dt);
      continue;
    }
    if (dist > 34) {
      moveToward(game, w, p.x, p.y, WOLF_SPEED, dt);
    } else if (w.biteT <= 0) {
      w.biteT = WOLF_BITE_COOLDOWN;
      hurtPlayer(game, WOLF_BITE, 'A shade wolf bites you!');
      game.shake = 7;
      sfx.hurt(game);
    }
    if (w.growlT <= 0 && dist < 260) {
      w.growlT = 3 + game.rng() * 3;
      if (game.rng() < 0.4) sfx.howl(game);
    }
  }
  // Remove the dead (killed by spear) and count them.
  game.wolves = game.wolves.filter((w) => w.hp > 0);
}

function moveToward(game, e, tx, ty, speed, dt) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = e.x + (dx / d) * speed * dt;
  const ny = e.y + (dy / d) * speed * dt;
  if (isWalkable(game, nx, e.y)) e.x = nx;
  if (isWalkable(game, e.x, ny)) e.y = ny;
}

export function hurtPlayer(game, amount, why) {
  const p = game.player;
  p.health -= amount;
  p.hurtT = 0.5;
  game.damageTaken += amount;
  addLog(game, `${why} (-${amount} health)`);
  if (p.health <= 0) {
    p.health = 0;
    game.screen = 'dead';
    game.endReason = why;
    sfx.lose(game);
  }
}

export function updateHares(game, dt) {
  const p = game.player;
  for (const h of game.hares) {
    h.idleT -= dt;
    h.hopT -= dt;
    const dx = p.x - h.x;
    const dy = p.y - h.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 130 && h.state !== 'flee') {
      h.state = 'flee';
      h.dir = Math.atan2(-dy, -dx) + (game.rng() - 0.5) * 0.8;
      h.hopT = 0.7;
    }
    if (h.state === 'flee' && h.hopT > 0) {
      const nx = h.x + Math.cos(h.dir) * HARE_SPEED * dt;
      const ny = h.y + Math.sin(h.dir) * HARE_SPEED * dt;
      if (isWalkable(game, nx, h.y)) h.x = nx;
      if (isWalkable(game, h.x, ny)) h.y = ny;
      if (h.hopT <= 0) { h.state = 'idle'; h.idleT = 1 + game.rng() * 2; }
    } else if (h.state === 'idle' && h.idleT <= 0) {
      h.dir = game.rng() * Math.PI * 2;
      h.state = 'hop';
      h.hopT = 0.5;
    } else if (h.state === 'hop' && h.hopT > 0) {
      const nx = h.x + Math.cos(h.dir) * 45 * dt;
      const ny = h.y + Math.sin(h.dir) * 45 * dt;
      if (isWalkable(game, nx, h.y)) h.x = nx;
      if (isWalkable(game, h.x, ny)) h.y = ny;
    } else if (h.state === 'hop' && h.hopT <= 0) {
      h.state = 'idle';
      h.idleT = 1 + game.rng() * 3;
    }
  }
  // Keep the hollow populated: a new hare wanders in now and then.
  if (game.hares.length < 5 && game.rng() < dt * 0.05) {
    const spot = game.world.randomClearSpot(game.rng, 4);
    game.hares.push({ x: spot.x, y: spot.y, hp: 1, dir: 0, idleT: 1, hopT: 0, state: 'idle' });
  }
}
