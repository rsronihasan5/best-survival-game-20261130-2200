// Glowcap Hollow — entry point and game loop.
//
// Boots the canvas, wires input, runs the fixed-step update and
// the render, and routes keys: Enter starts, P pauses, H helps,
// C crafts, E gathers, Q eats, F lights a torch, R restarts.
// The loop clamps its delta so a backgrounded tab never jumps
// the clock forward by minutes.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, TILE } from './config.js';
import { createGame, resetGame } from './state.js';
import { attachInput, pressed } from './input.js';
import { updatePlayer, useAction, lightTorch } from './player.js';
import { updateDayNight, wonYet } from './daynight.js';
import { updateWeather } from './weather.js';
import { updateWolves, updateHares } from './entities.js';
import { updateStructures } from './crafting.js';
import { tryAttack } from './combat.js';
import { tryCraft } from './crafting.js';
import { eatFood } from './inventory.js';
import { updateParticles } from './particles.js';
import { renderWorld } from './render.js';
import { renderHud } from './hud.js';
import { renderTitle, renderPaused, renderHelp, renderDead, renderWon } from './menus.js';
import { applyScene } from './shots.js';
import { computeScore } from './scoring.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = createGame();
attachInput(game, canvas);
window.__game = game; // play-test hook: the harness reads state live.

// A ?scene= name stages a real state for screenshots.
const scene = new URLSearchParams(window.location.search).get('scene');
applyScene(game, scene);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  update(game, dt);
  render(game);
  // Drop any press no screen consumed, so a tap on the title
  // screen never fires an action once the game starts.
  if (game.justPressed) game.justPressed.clear();
  requestAnimationFrame(frame);
}

function update(game, dt) {
  // Global keys work on every screen.
  if (pressed(game, 'm')) game.muted = !game.muted;
  if (game.screen === 'title') {
    if (pressed(game, 'enter') || pressed(game, ' ')) {
      game.screen = 'playing';
      game.log.unshift('Day 1. Gather while the sun is up — the wolves come at dusk.');
      sfx.dawn(game);
    }
    return;
  }
  if (game.screen === 'dead' || game.screen === 'won') {
    if (pressed(game, 'r')) resetGame(game);
    return;
  }
  if (pressed(game, 'p')) {
    game.screen = game.screen === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (game.screen === 'paused') return;
  if (pressed(game, 'h')) { game.helpOpen = !game.helpOpen; return; }
  if (game.helpOpen) return;

  // Craft menu keys.
  if (pressed(game, 'c') || pressed(game, 'escape')) game.craftOpen = !game.craftOpen;
  if (game.craftOpen) {
    const ids = ['campfire', 'torch', 'spear', 'wall', 'snare', 'bandage'];
    ids.forEach((id, i) => { if (pressed(game, String(i + 1))) tryCraft(game, id); });
    if (game.mouse.clicked) game.mouse.clicked = false;
    return;
  }

  // Actions.
  if (pressed(game, 'e') || pressed(game, ' ')) useAction(game);
  if (pressed(game, 'q')) eatFood(game);
  if (pressed(game, 'f')) lightTorch(game);
  if (game.mouse.clicked) {
    game.mouse.clicked = false;
    tryAttack(game);
  }

  updateDayNight(game, dt);
  updateWeather(game, dt);
  updatePlayer(game, dt);
  updateWolves(game, dt);
  updateHares(game, dt);
  updateStructures(game, dt);
  updateParticles(game, dt);

  // Camera follows the player, clamped to the world.
  const p = game.player;
  const tx = p.x - VIEW_W / 2;
  const ty = p.y - VIEW_H / 2;
  game.cam.x += (tx - game.cam.x) * Math.min(1, dt * 6);
  game.cam.y += (ty - game.cam.y) * Math.min(1, dt * 6);
  game.cam.x = Math.max(0, Math.min(WORLD_W * TILE - VIEW_W, game.cam.x));
  game.cam.y = Math.max(0, Math.min(WORLD_H * TILE - VIEW_H, game.cam.y));
  if (game.shake > 0) {
    game.shake -= dt * 20;
    game.cam.x += (Math.random() - 0.5) * game.shake;
    game.cam.y += (Math.random() - 0.5) * game.shake;
  }

  // Win: dawn after the fifth night.
  if (wonYet(game) && game.screen === 'playing') {
    game.screen = 'won';
    game.score = computeScore(game);
    sfx.win(game);
  }
  game.score = computeScore(game);
}

function render(game) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#1d2b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'title') {
    // The title is a scene: the hollow at dawn behind the words.
    renderWorld(ctx, game);
    renderTitle(ctx, game);
  } else {
    renderWorld(ctx, game);
    renderHud(ctx, game);
    if (game.screen === 'paused') renderPaused(ctx, game);
    else if (game.helpOpen) renderHelp(ctx, game);
    else if (game.screen === 'dead') renderDead(ctx, game);
    else if (game.screen === 'won') renderWon(ctx, game);
  }
  // Hurt flash.
  if (game.player.hurtT > 0 && game.screen === 'playing') {
    ctx.fillStyle = `rgba(200,30,30,${game.player.hurtT * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}

requestAnimationFrame(frame);
