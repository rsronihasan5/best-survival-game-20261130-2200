// Glowcap Hollow — the HUD, drawn in the same art as the world.
//
// Wooden panels with bark-brown borders: health, hunger and
// warmth bars; a day/time dial; the hotbar inventory; the event
// log; the wolf-warning banner; and red edge arrows pointing at
// wolves off-screen, so the camera shows the danger before it
// arrives.

import { VIEW_W, VIEW_H, RECIPES, ITEM_INFO, CYCLE_LENGTH, NIGHTS_TO_WIN } from './config.js';
import { HOTBAR } from './inventory.js';
import { computeScore } from './scoring.js';
import { lightLevel } from './daynight.js';

const PANEL = 'rgba(43,28,14,0.88)';
const PANEL_EDGE = '#8a5a2b';
const TEXT = '#f2e6c8';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.ceil(value)}`, x + 5, y + h - 4);
}

export function renderHud(ctx, game) {
  const p = game.player;
  // Top-left: the three meters.
  panel(ctx, 10, 10, 218, 74);
  bar(ctx, 20, 20, 198, 14, p.health / 100, '#c94f4f', 'HEALTH', p.health);
  bar(ctx, 20, 40, 198, 14, p.hunger / 100, '#e8a34c', 'HUNGER', p.hunger);
  bar(ctx, 20, 60, 198, 14, p.warmth / 100, '#5fb8d9', 'WARMTH', p.warmth);

  // Top-center: day and the sun/moon dial.
  panel(ctx, VIEW_W / 2 - 130, 10, 260, 44);
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${Math.min(game.day, NIGHTS_TO_WIN)} of ${NIGHTS_TO_WIN} — ${game.phase.toUpperCase()}`, VIEW_W / 2, 28);
  // Dial: a dot travels the arc as the cycle turns.
  const frac = game.clock / CYCLE_LENGTH;
  const dx = VIEW_W / 2 - 100 + frac * 200;
  ctx.strokeStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 100, 42);
  ctx.lineTo(VIEW_W / 2 + 100, 42);
  ctx.stroke();
  ctx.fillStyle = game.phase === 'night' ? '#e8e4d0' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(dx, 42, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEXT;
  ctx.font = '11px Georgia, serif';
  ctx.fillText('dawn', VIEW_W / 2 - 100, 38);
  ctx.fillText('dusk', VIEW_W / 2 + 100, 38);

  // Top-right: score and weather.
  panel(ctx, VIEW_W - 178, 10, 168, 44);
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${computeScore(game)}`, VIEW_W - 20, 28);
  ctx.font = '12px Georgia, serif';
  const wLabel = game.weather === 'rain' ? 'Rain — fire burns faster'
    : game.weather === 'fog' ? 'Fog — wolves hide in it' : 'Clear skies';
  ctx.fillText(wLabel, VIEW_W - 20, 45);

  // Bottom: hotbar inventory.
  const slot = 52;
  const total = HOTBAR.length * slot + 10;
  const bx = (VIEW_W - total) / 2;
  panel(ctx, bx, VIEW_H - 64, total, 54);
  HOTBAR.forEach((id, i) => {
    const x = bx + 5 + i * slot;
    const y = VIEW_H - 59;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, y, 48, 44);
    ctx.strokeStyle = '#6b4423';
    ctx.strokeRect(x + 0.5, y + 0.5, 47, 43);
    drawItemIcon(ctx, id, x + 24, y + 18);
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(game.inv[id] || 0), x + 44, y + 41);
    ctx.textAlign = 'left';
    ctx.font = '10px Georgia, serif';
    ctx.fillStyle = '#cbb98a';
    ctx.fillText(ITEM_INFO[id].name, x + 3, y + 12);
  });
  // Torch timer under the hotbar.
  if (p.torchT > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Torch burns: ${Math.ceil(p.torchT)}s`, VIEW_W / 2, VIEW_H - 70);
  }

  // Bottom-left: event log.
  ctx.textAlign = 'left';
  game.log.forEach((line, i) => {
    ctx.globalAlpha = 1 - i * 0.18;
    ctx.fillStyle = '#fff';
    ctx.font = '12px Georgia, serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    const y = VIEW_H - 84 - i * 17;
    ctx.strokeText(line, 14, y);
    ctx.fillText(line, 14, y);
  });
  ctx.globalAlpha = 1;

  // Wolf warning banner at dusk and while wolves hunt.
  if ((game.phase === 'dusk' && game.wolfWarnT > 0) || (game.phase === 'night' && game.wolves.length > 0)) {
    const msg = game.phase === 'dusk'
      ? `Wolves approach from the ${game.wolfDirection || 'north'} — get to your fire!`
      : `${game.wolves.length} shade ${game.wolves.length === 1 ? 'wolf' : 'wolves'} hunt you — stay in the light!`;
    ctx.font = 'bold 17px Georgia, serif';
    const w = ctx.measureText(msg).width + 30;
    panel(ctx, VIEW_W / 2 - w / 2, 64, w, 32);
    ctx.fillStyle = '#ff9a8a';
    ctx.textAlign = 'center';
    ctx.fillText(msg, VIEW_W / 2, 85);
  }

  // Red edge arrows point at wolves off-screen.
  for (const w of game.wolves) {
    const sx = w.x - game.cam.x;
    const sy = w.y - game.cam.y;
    if (sx > 0 && sx < VIEW_W && sy > 0 && sy < VIEW_H) continue;
    const cx = Math.max(24, Math.min(VIEW_W - 24, sx));
    const cy = Math.max(90, Math.min(VIEW_H - 90, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('WOLF', cx, cy + 22);
  }

  // Craft menu.
  if (game.craftOpen) renderCraftMenu(ctx, game);

  // Controls hint, first day only.
  if (game.day === 1 && game.phase === 'day' && game.time < 25) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD move · E gather / use · Click swing spear · C craft · Q eat · F torch · H help', VIEW_W / 2, VIEW_H - 78);
  }
}

function renderCraftMenu(ctx, game) {
  const w = 460;
  const h = 250;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Craft — what will you make?', VIEW_W / 2, y + 26);
  const ids = Object.keys(RECIPES);
  ids.forEach((id, i) => {
    const r = RECIPES[id];
    const ry = y + 48 + i * 32;
    const afford = Object.entries(r.cost).every(([k, v]) => (game.inv[k] || 0) >= v);
    ctx.fillStyle = afford ? TEXT : '#8a7a5a';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 16, ry);
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + '), x + w - 16, ry);
    ctx.textAlign = 'left';
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#cbb98a';
    ctx.fillText(r.blurb, x + 16, ry + 14);
  });
  ctx.fillStyle = '#cbb98a';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press 1–6 to craft · C or Esc to close', VIEW_W / 2, y + h - 12);
}

// Small canvas icons for each inventory item.
export function drawItemIcon(ctx, id, x, y) {
  if (id === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 9, y - 3, 18, 6);
    ctx.fillStyle = '#a9743a';
    ctx.fillRect(x - 9, y - 3, 18, 2);
  } else if (id === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 5); ctx.lineTo(x - 6, y - 6); ctx.lineTo(x + 3, y - 8); ctx.lineTo(x + 8, y + 2); ctx.lineTo(x + 6, y + 6);
    ctx.closePath(); ctx.fill();
  } else if (id === 'fiber') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (const ox of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + 8); ctx.lineTo(x + ox + 2, y - 8); ctx.stroke();
    }
  } else if (id === 'berry') {
    ctx.fillStyle = '#c94f6d';
    for (const [bx, by] of [[-5, 2], [4, -3], [5, 4]]) {
      ctx.beginPath(); ctx.arc(x + bx, y + by, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === 'glowcap') {
    ctx.fillStyle = '#7fe0c3';
    ctx.beginPath(); ctx.arc(x, y - 2, 8, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x - 2, y, 4, 7);
  } else if (id === 'meat') {
    ctx.fillStyle = '#d97b6c';
    ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.beginPath(); ctx.arc(x + 8, y - 4, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'cooked') {
    ctx.fillStyle = '#e8a34c';
    ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(x + 9, y - 5, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'torch') {
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 2, y - 2, 4, 10);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(x, y - 5, 6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'spear') {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 8); ctx.lineTo(x + 8, y - 8); ctx.stroke();
    ctx.fillStyle = '#d8d3c3';
    ctx.beginPath(); ctx.moveTo(x + 12, y - 12); ctx.lineTo(x + 5, y - 7); ctx.lineTo(x + 7, y - 5); ctx.closePath(); ctx.fill();
  }
}
