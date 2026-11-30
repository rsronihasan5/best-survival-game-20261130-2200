// Glowcap Hollow — the player: Wren the forager.
//
// Movement with collision, gathering (chop, mine, pick, pluck),
// and the three draining meters: hunger always falls, warmth
// falls fast at night and in rain and rises by a fire, health
// falls when hunger or warmth hits zero. Eating, cooking and
// fire are the answers.

import { PLAYER_SPEED, GATHER_RANGE, HUNGER_DRAIN, WARMTH_DRAIN_DAY,
  WARMTH_DRAIN_NIGHT, WARMTH_DRAIN_RAIN, STARVE_DAMAGE, FREEZE_DAMAGE,
  MAX_HEALTH, MAX_HUNGER, MAX_WARMTH, TORCH_SECONDS, TILE } from './config.js';
import { isWalkable, nearestResource, tileAt } from './world.js';
import { addItem } from './inventory.js';
import { inFirelight, feedFire, cookAtFire } from './crafting.js';
import { addLog } from './log.js';
import { sfx } from './audio.js';
import { moveVector } from './input.js';
import { addFloater, burst } from './particles.js';
import { isNight, lightLevel } from './daynight.js';

export function updatePlayer(game, dt) {
  const p = game.player;
  if (game.screen !== 'playing') return;

  // Movement.
  const mv = moveVector(game);
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
  // Aim follows the mouse so the spear swings where you point.
  const wx = game.cam.x + game.mouse.x;
  const wy = game.cam.y + game.mouse.y;
  const ax = wx - p.x;
  const ay = wy - p.y;
  const ad = Math.hypot(ax, ay) || 1;
  p.aimX = ax / ad;
  p.aimY = ay / ad;

  const nx = p.x + mv.x * PLAYER_SPEED * dt;
  const ny = p.y + mv.y * PLAYER_SPEED * dt;
  if (isWalkable(game, nx, p.y)) p.x = nx;
  if (isWalkable(game, p.x, ny)) p.y = ny;
  // Stay inside the hollow.
  p.x = Math.max(20, Math.min(64 * TILE - 20, p.x));
  p.y = Math.max(20, Math.min(64 * TILE - 20, p.y));

  p.attackCooldown -= dt;
  p.swingT -= dt;
  p.hurtT -= dt;
  if (p.torchT > 0) p.torchT -= dt;

  // The meters.
  p.hunger -= HUNGER_DRAIN * dt;
  if (p.hunger < 0) p.hunger = 0;
  let warmthDrain = WARMTH_DRAIN_DAY;
  if (isNight(game)) warmthDrain = WARMTH_DRAIN_NIGHT;
  if (game.weather === 'rain') warmthDrain += WARMTH_DRAIN_RAIN;
  if (inFirelight(game, p.x, p.y)) {
    p.warmth = Math.min(MAX_WARMTH, p.warmth + 14 * dt);
  } else {
    p.warmth -= warmthDrain * dt;
    if (p.warmth < 0) p.warmth = 0;
  }
  if (p.hunger <= 0) damageOverTime(game, STARVE_DAMAGE * dt, 'starving');
  if (p.warmth <= 0) damageOverTime(game, FREEZE_DAMAGE * dt, 'freezing');
  if (p.health > MAX_HEALTH) p.health = MAX_HEALTH;
  if (p.hunger > MAX_HUNGER) p.hunger = MAX_HUNGER;

  // Torch burns down.
  if (p.torchT > 0 && p.torchT - dt <= 0) addLog(game, 'Your torch sputters out.');
}

function damageOverTime(game, amount, kind) {
  const p = game.player;
  p.health -= amount;
  game.damageTaken += amount;
  if (p.health <= 0) {
    p.health = 0;
    game.screen = 'dead';
    game.endReason = kind === 'starving'
      ? 'You starved in the hollow.'
      : 'You froze in the dark.';
    sfx.lose(game);
  }
}

// E: gather what is near, feed a fire, or cook meat — the nearest
// useful action wins, and the log always says what happened.
export function useAction(game) {
  const p = game.player;
  const fire = nearestFireInReach(game);
  if (fire && fire.lit && game.inv.meat > 0) { cookAtFire(game); return; }
  if (fire && game.inv.wood > 0 && fire.fuel < 30) { feedFire(game); return; }
  const r = nearestResource(game, p.x, p.y, GATHER_RANGE);
  if (!r) {
    if (fire && !fire.lit) { relightFire(game, fire); return; }
    addLog(game, 'Nothing to gather here. Trees, rocks, bushes and glowcaps are out there.');
    return;
  }
  gatherResource(game, r);
}

function nearestFireInReach(game) {
  const p = game.player;
  let best = null;
  let bestD = 70 * 70;
  for (const s of game.structures) {
    if (s.kind !== 'campfire') continue;
    const cx = s.tx * TILE + TILE / 2;
    const cy = s.ty * TILE + TILE / 2;
    const d = (cx - p.x) ** 2 + (cy - p.y) ** 2;
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function relightFire(game, fire) {
  const p = game.player;
  if (p.torchT > 0 || game.inv.wood > 0) {
    if (game.inv.wood > 0) game.inv.wood -= 1;
    fire.lit = true;
    fire.fuel = 20;
    addLog(game, 'The campfire catches again.');
    sfx.fire(game);
  } else {
    addLog(game, 'The fire is out and you have no wood or torch to relight it.');
  }
}

function gatherResource(game, r) {
  const p = game.player;
  r.hp -= 1;
  sfx.chop(game);
  burst(game, r.x, r.y, r.kind === 'tree' ? '#8a5a2b' : r.kind === 'rock' ? '#9aa0a8' : '#7fe0c3', 8);
  if (r.hp > 0) {
    addLog(game, r.kind === 'tree' ? 'Thock. The tree shakes — one more chop.'
      : r.kind === 'rock' ? 'Clink. The rock cracks — one more strike.'
      : 'Almost — keep at it.');
    return;
  }
  // The resource is spent: remove it and pay out its yield.
  game.world.resources = game.world.resources.filter((x) => x !== r);
  game.gathered += 1;
  if (r.kind === 'tree') {
    addItem(game, 'wood', 3);
    addFloater(game, r.x, r.y, '+3 wood', '#e8c07a');
    addLog(game, 'The tree falls. +3 wood.');
  } else if (r.kind === 'rock') {
    addItem(game, 'stone', 3);
    addFloater(game, r.x, r.y, '+3 stone', '#cfd6dd');
    addLog(game, 'The rock splits. +3 stone.');
  } else if (r.kind === 'bush') {
    addItem(game, 'berry', 4);
    addFloater(game, r.x, r.y, '+4 berries', '#ff8fab');
    addLog(game, 'You pick the bush clean. +4 berries.');
  } else if (r.kind === 'glowcap') {
    addItem(game, 'glowcap', 2);
    addFloater(game, r.x, r.y, '+2 glowcap', '#7fe0c3');
    addLog(game, 'Glowcaps plucked, still glowing in your hand. +2 glowcap.');
  } else if (r.kind === 'reed') {
    addItem(game, 'fiber', 3);
    addFloater(game, r.x, r.y, '+3 fiber', '#e8d878');
    addLog(game, 'Reeds cut and stripped. +3 fiber.');
  }
}

// F: light a carried torch.
export function lightTorch(game) {
  const p = game.player;
  if (p.torchT > 0) { addLog(game, 'Your torch is already lit.'); return; }
  if (game.inv.torch < 1) { addLog(game, 'No torch to light. Craft one: 2 wood, 1 fiber, 1 glowcap.'); return; }
  game.inv.torch -= 1;
  p.torchT = TORCH_SECONDS;
  addLog(game, 'Torch lit. Its glow pushes the dark back for 45 seconds.');
  sfx.fire(game);
}
