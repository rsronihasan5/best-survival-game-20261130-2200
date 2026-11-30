// Glowcap Hollow — the screens around the game.
//
// The title screen is a scene, not a text wall: the hollow at
// dawn behind the title, with the goal and the controls. Pause,
// death and victory screens carry the score breakdown so the
// player sees exactly what earned their place.

import { VIEW_W, VIEW_H, NIGHTS_TO_WIN } from './config.js';
import { computeScore, scoreBreakdown } from './scoring.js';
import { lightLevel } from './daynight.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(10,14,26,${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function title(ctx, text, y, size, color) {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(text, VIEW_W / 2 + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
}

export function renderTitle(ctx, game) {
  dim(ctx, 0.35);
  title(ctx, 'GLOWCAP HOLLOW', 150, 52, '#ffe9a8');
  title(ctx, 'Survive five nights in the hollow', 190, 20, '#f2e6c8');
  const lines = [
    'Gather wood, stone, fiber, berries and glowcaps by day.',
    'Craft a campfire, a torch, a spear — and walls to hide behind.',
    'At dusk the shade wolves come. Light is safety: burn wood',
    'for warmth, or build with it. You cannot do both.',
    '',
    'WASD / arrows — move      E — gather, cook, feed the fire',
    'Mouse — aim      Click / Space — swing spear      Q — eat',
    'C — craft menu (1–6)      F — light torch      M — mute',
    '',
    'Survive all five nights to win.',
  ];
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  lines.forEach((l, i) => {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(l, VIEW_W / 2 + 1, 231 + i * 24 + 1);
    ctx.fillStyle = '#f2e6c8';
    ctx.fillText(l, VIEW_W / 2, 231 + i * 24);
  });
  const blink = Math.sin(game.time * 4) > 0;
  if (blink) title(ctx, 'Press ENTER to begin', 480, 22, '#ffd23f');
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#cbb98a';
  ctx.fillText('An original game. No network, no accounts, no purchases.', VIEW_W / 2, 520);
}

export function renderPaused(ctx, game) {
  dim(ctx, 0.55);
  title(ctx, 'PAUSED', 240, 40, '#f2e6c8');
  title(ctx, 'Press P to carry on', 290, 18, '#cbb98a');
}

export function renderHelp(ctx, game) {
  dim(ctx, 0.6);
  title(ctx, 'HOW TO SURVIVE', 120, 30, '#ffe9a8');
  const lines = [
    'DAY — gather: stand by a tree, rock, bush, glowcap or reed and press E.',
    'CRAFT (C, then 1–6) — campfire, torch, spear, wall, snare, bandage.',
    'FIRE — a lit campfire warms you and keeps wolves out of its glow.',
    'It burns wood: press E by it to feed it, or it goes out.',
    'FOOD — berries fill a little, roast meat (cook raw meat at a fire) a lot.',
    'Raw meat is a bad idea. Hares drop it: spear them, or set a snare at dusk.',
    'WOLVES — at dusk a banner names the direction they come from.',
    'Red arrows at the screen edge point at them. Fight with a spear,',
    'or hold a torch and stay in the firelight. Never fight in the dark.',
    'RAIN — chills you and eats your fire faster. FOG — hides the wolves.',
    '',
    'Goal: survive all five nights. Score counts nights first.',
  ];
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  lines.forEach((l, i) => {
    ctx.fillStyle = '#f2e6c8';
    ctx.fillText(l, 110, 165 + i * 25);
  });
  title(ctx, 'Press H to close', 520, 16, '#cbb98a');
}

function renderEnd(ctx, game, heading, color, sub) {
  dim(ctx, 0.6);
  title(ctx, heading, 130, 44, color);
  title(ctx, sub, 168, 18, '#f2e6c8');
  const rows = scoreBreakdown(game);
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  let y = 215;
  for (const r of rows) {
    ctx.fillStyle = '#f2e6c8';
    ctx.fillText(r.label, 250, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(r.value), 710, y);
    ctx.textAlign = 'left';
    y += 26;
  }
  ctx.strokeStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(250, y + 4);
  ctx.lineTo(710, y + 4);
  ctx.stroke();
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Total score', 250, y + 32);
  ctx.textAlign = 'right';
  ctx.fillText(String(computeScore(game)), 710, y + 32);
  ctx.textAlign = 'center';
  title(ctx, 'Press R to play again', 500, 18, '#cbb98a');
}

export function renderDead(ctx, game) {
  renderEnd(ctx, game, 'THE HOLLOW KEEPS YOU', '#ff9a8a', game.endReason || 'Your light went out.');
}

export function renderWon(ctx, game) {
  renderEnd(ctx, game, 'FIVE NIGHTS SURVIVED', '#aef2d0',
    `Dawn of day ${NIGHTS_TO_WIN + 1}. Wren walks out of the hollow, alive.`);
}
