// Glowcap Hollow — rendering the world.
//
// Everything is drawn with canvas primitives in one palette:
// moss greens and bark browns by day, deep blue dark with warm
// firelight pools at night. The camera follows Wren; a darkness
// overlay with radial light cut-outs makes the day/night cycle
// visible, and fog and rain draw over the top.

import { TILE, VIEW_W, VIEW_H, WORLD_W, WORLD_H, FIRE_RADIUS, TORCH_RADIUS } from './config.js';
import { lightLevel } from './daynight.js';
import { isFoggy, isRaining } from './weather.js';

const GRASS_A = '#5d8a3c';
const GRASS_B = '#527a35';
const FOREST_A = '#3f6b2e';
const FOREST_B = '#376128';
const GLADE_A = '#7ba24a';
const GLADE_B = '#6f9442';
const WATER_A = '#2e6f8e';
const WATER_B = '#2a6280';

// One reusable offscreen canvas for the night-darkness layer.
let darkLayer = null;
function getDarkLayer() {
  if (!darkLayer) {
    darkLayer = document.createElement('canvas');
    darkLayer.width = VIEW_W;
    darkLayer.height = VIEW_H;
  }
  return darkLayer;
}

export function renderWorld(ctx, game) {
  const cam = game.cam;
  const light = lightLevel(game);
  const t = game.time;

  // Ground tiles, with a two-tone checker for texture.
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = game.world.tiles[ty][tx];
      const px = tx * TILE - cam.x;
      const py = ty * TILE - cam.y;
      const checker = (tx + ty) % 2 === 0;
      if (tile === 2) {
        ctx.fillStyle = checker ? WATER_A : WATER_B;
        ctx.fillRect(px, py, TILE, TILE);
        // Shimmer lines on the pond.
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        const off = ((t * 14 + tx * 7 + ty * 13) % 32);
        ctx.moveTo(px + off - 8, py + 10 + (ty % 3) * 7);
        ctx.lineTo(px + off + 8, py + 10 + (ty % 3) * 7);
        ctx.stroke();
      } else if (tile === 1) {
        ctx.fillStyle = checker ? FOREST_A : FOREST_B;
        ctx.fillRect(px, py, TILE, TILE);
      } else if (tile === 3) {
        ctx.fillStyle = checker ? GLADE_A : GLADE_B;
        ctx.fillRect(px, py, TILE, TILE);
      } else {
        ctx.fillStyle = checker ? GRASS_A : GRASS_B;
        ctx.fillRect(px, py, TILE, TILE);
      }
      // Tufts of grass for texture.
      if (tile !== 2 && (tx * 7 + ty * 13) % 5 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 20); ctx.lineTo(px + 10, py + 13);
        ctx.moveTo(px + 16, py + 22); ctx.lineTo(px + 17, py + 14);
        ctx.moveTo(px + 24, py + 21); ctx.lineTo(px + 23, py + 15);
        ctx.stroke();
      }
    }
  }

  // Resources: trees, rocks, bushes, glowcaps, reeds.
  for (const r of game.world.resources) {
    if (!onScreen(game, r.x, r.y, 60)) continue;
    drawResource(ctx, game, r);
  }
  // Built things: campfires, walls, snares.
  for (const s of game.structures) drawStructure(ctx, game, s);
  // Hares, then wolves, then the player on top.
  for (const h of game.hares) drawHare(ctx, game, h);
  for (const w of game.wolves) drawWolf(ctx, game, w);
  drawPlayer(ctx, game);

  // Particles and floating numbers.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - cam.x - pt.size / 2, pt.y - cam.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x - cam.x, f.y - cam.y);
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;

  // Night darkness with warm pools of light, drawn on a separate
  // layer so cutting light holes never erases the world beneath.
  if (light < 0.95) {
    const layer = getDarkLayer();
    const lctx = layer.getContext('2d');
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'source-over';
    const dark = lctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, 60, VIEW_W / 2, VIEW_H / 2, 520);
    dark.addColorStop(0, `rgba(8,12,34,${(1 - light) * 0.25})`);
    dark.addColorStop(1, `rgba(8,12,34,${(1 - light) * 0.82})`);
    lctx.fillStyle = dark;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Cut light holes out of the darkness layer only.
    lctx.globalCompositeOperation = 'destination-out';
    cutLight(lctx, game, game.player.x, game.player.y, 150);
    if (game.player.torchT > 0) cutLight(lctx, game, game.player.x, game.player.y, TORCH_RADIUS);
    for (const s of game.structures) {
      if (s.kind === 'campfire' && s.lit) {
        cutLight(lctx, game, s.tx * TILE + 16, s.ty * TILE + 16, FIRE_RADIUS);
      }
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer, 0, 0);
    // Warm tint inside the firelight.
    ctx.globalCompositeOperation = 'lighter';
    for (const s of game.structures) {
      if (s.kind === 'campfire' && s.lit) {
        const g = ctx.createRadialGradient(
          s.tx * TILE + 16 - cam.x, s.ty * TILE + 16 - cam.y, 8,
          s.tx * TILE + 16 - cam.x, s.ty * TILE + 16 - cam.y, FIRE_RADIUS);
        g.addColorStop(0, 'rgba(255,150,50,0.30)');
        g.addColorStop(1, 'rgba(255,150,50,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
    }
    if (game.player.torchT > 0) {
      const px = game.player.x - cam.x;
      const py = game.player.y - cam.y;
      const g = ctx.createRadialGradient(px, py, 8, px, py, TORCH_RADIUS);
      g.addColorStop(0, 'rgba(255,170,70,0.22)');
      g.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Rain streaks and fog banks over everything.
  if (isRaining(game)) {
    ctx.strokeStyle = 'rgba(180,200,220,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const rx = ((i * 173 + t * 500) % (VIEW_W + 40)) - 20;
      const ry = (i * 97 + t * 700) % (VIEW_H + 40);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
    }
    ctx.stroke();
  }
  if (isFoggy(game)) {
    ctx.fillStyle = 'rgba(200,205,200,0.20)';
    for (let i = 0; i < 5; i++) {
      const fx = ((i * 311 + t * 12) % (VIEW_W + 400)) - 200;
      const fy = (i * 137) % VIEW_H;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 220, 46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function cutLight(ctx, game, wx, wy, radius) {
  const g = ctx.createRadialGradient(wx - game.cam.x, wy - game.cam.y, 10,
    wx - game.cam.x, wy - game.cam.y, radius);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(wx - game.cam.x, wy - game.cam.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function onScreen(game, x, y, pad) {
  return x > game.cam.x - pad && x < game.cam.x + VIEW_W + pad
    && y > game.cam.y - pad && y < game.cam.y + VIEW_H + pad;
}

function drawResource(ctx, game, r) {
  const px = r.x - game.cam.x;
  const py = r.y - game.cam.y;
  const sway = Math.sin(game.time * 1.4 + r.sway) * 1.5;
  if (r.kind === 'tree') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px - 4, py - 6, 8, 16);
    ctx.fillStyle = r.hp >= 3 ? '#2f6b2a' : r.hp === 2 ? '#3a7d33' : '#4a9440';
    ctx.beginPath();
    ctx.moveTo(px + sway, py - 34);
    ctx.lineTo(px - 16 + sway, py - 4);
    ctx.lineTo(px + 16 + sway, py - 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px + sway, py - 46);
    ctx.lineTo(px - 11 + sway, py - 22);
    ctx.lineTo(px + 11 + sway, py - 22);
    ctx.closePath();
    ctx.fill();
  } else if (r.kind === 'rock') {
    ctx.fillStyle = '#8d939c';
    ctx.beginPath();
    ctx.moveTo(px - 13, py + 8);
    ctx.lineTo(px - 10, py - 8);
    ctx.lineTo(px + 2, py - 13);
    ctx.lineTo(px + 13, py - 4);
    ctx.lineTo(px + 11, py + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9b0b8';
    ctx.beginPath();
    ctx.moveTo(px - 8, py - 6);
    ctx.lineTo(px + 1, py - 11);
    ctx.lineTo(px + 8, py - 5);
    ctx.lineTo(px - 1, py + 1);
    ctx.closePath();
    ctx.fill();
  } else if (r.kind === 'bush') {
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.arc(px - 8, py + 2, 9, 0, Math.PI * 2);
    ctx.arc(px + 8, py + 2, 9, 0, Math.PI * 2);
    ctx.arc(px, py - 6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f6d';
    for (const [bx, by] of [[-8, -2], [6, -8], [9, 3], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(px + bx, py + by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (r.kind === 'glowcap') {
    const pulse = 0.7 + Math.sin(game.time * 3 + r.sway) * 0.3;
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(px - 2, py - 2, 4, 12);
    ctx.fillStyle = `rgba(127,224,195,${pulse})`;
    ctx.beginPath();
    ctx.arc(px, py - 4, 9, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(px - 3, py - 8, 1.6, 0, Math.PI * 2);
    ctx.arc(px + 4, py - 6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (r.kind === 'reed') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (const ox of [-8, -2, 4, 9]) {
      ctx.beginPath();
      ctx.moveTo(px + ox, py + 10);
      ctx.quadraticCurveTo(px + ox + sway, py - 4, px + ox + sway * 1.6, py - 16);
      ctx.stroke();
    }
  }
}

function drawStructure(ctx, game, s) {
  const px = s.tx * TILE + 16 - game.cam.x;
  const py = s.ty * TILE + 16 - game.cam.y;
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#7a7d84';
    for (const [ox, oy] of [[-10, 6], [10, 6], [0, 9], [-5, -2], [6, -2]]) {
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px - 11, py + 2, 22, 3);
    ctx.fillRect(px - 11, py + 6, 22, 3);
    if (s.lit) {
      const fl = Math.sin(game.time * 9 + s.tx) * 3;
      ctx.fillStyle = '#ff7b2f';
      ctx.beginPath();
      ctx.moveTo(px, py - 20 - fl);
      ctx.quadraticCurveTo(px + 9, py - 6, px + 5, py + 4);
      ctx.quadraticCurveTo(px, py + 8, px - 5, py + 4);
      ctx.quadraticCurveTo(px - 9, py - 6, px, py - 20 - fl);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(px, py - 12 - fl * 0.6);
      ctx.quadraticCurveTo(px + 5, py - 2, px, py + 4);
      ctx.quadraticCurveTo(px - 5, py - 2, px, py - 12 - fl * 0.6);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(120,120,120,0.7)';
      ctx.beginPath();
      ctx.moveTo(px - 4, py - 8);
      ctx.lineTo(px + 4, py - 2);
      ctx.moveTo(px + 4, py - 8);
      ctx.lineTo(px - 4, py - 2);
      ctx.stroke();
    }
  } else if (s.kind === 'wall') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(px - 15, py - 12, 30, 22);
    ctx.fillStyle = '#a9743a';
    for (let i = 0; i < 3; i++) ctx.fillRect(px - 15 + i * 10, py - 12, 2, 22);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px - 15, py - 14, 30, 4);
  } else if (s.kind === 'snare') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, s.caught ? 6 : 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 11, py);
    ctx.lineTo(px - 18, py - 8);
    ctx.moveTo(px + 11, py);
    ctx.lineTo(px + 18, py - 8);
    ctx.stroke();
    if (s.caught) {
      ctx.fillStyle = '#e8d8b0';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath();
      ctx.arc(px - 2, py - 1, 1.2, 0, Math.PI * 2);
      ctx.arc(px + 3, py - 1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHare(ctx, game, h) {
  const px = h.x - game.cam.x;
  const py = h.y - game.cam.y;
  const hop = h.state === 'hop' || h.state === 'flee' ? Math.abs(Math.sin(game.time * 10)) * 4 : 0;
  ctx.fillStyle = '#c9b8a0';
  ctx.beginPath();
  ctx.ellipse(px, py - 4 - hop, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 8, py - 9 - hop, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9b8a0';
  ctx.beginPath();
  ctx.ellipse(px + 5, py - 18 - hop, 2.2, 6, -0.2, 0, Math.PI * 2);
  ctx.ellipse(px + 9, py - 18 - hop, 2.2, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2418';
  ctx.beginPath();
  ctx.arc(px + 10, py - 10 - hop, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawWolf(ctx, game, w) {
  const px = w.x - game.cam.x;
  const py = w.y - game.cam.y;
  const bob = Math.sin(game.time * 8 + w.x) * 1.5;
  // Body: dark slate with a pale belly, tail, ears, glowing eyes.
  ctx.fillStyle = '#3d4454';
  ctx.beginPath();
  ctx.ellipse(px, py - 6 + bob, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px - 16, py - 8 + bob);
  ctx.quadraticCurveTo(px - 30, py - 12 + bob, px - 28, py - 2 + bob);
  ctx.quadraticCurveTo(px - 20, py - 4 + bob, px - 16, py - 4 + bob);
  ctx.fill();
  const dir = game.player.x >= w.x ? 1 : -1;
  ctx.beginPath();
  ctx.arc(px + 15 * dir, py - 12 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px + 10 * dir, py - 18 + bob);
  ctx.lineTo(px + 13 * dir, py - 26 + bob);
  ctx.lineTo(px + 16 * dir, py - 17 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a93a6';
  ctx.beginPath();
  ctx.ellipse(px + 2, py - 1 + bob, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glowing red eyes — the tell at night.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(px + 17 * dir, py - 14 + bob, 1.8, 0, Math.PI * 2);
  ctx.arc(px + 12 * dir, py - 14 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Health pips above a wounded wolf.
  if (w.hp < 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(px - 12, py - 32, 24, 4);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(px - 12, py - 32, 24 * (w.hp / 3), 4);
  }
  // A red "!" when it is about to bite.
  if (w.biteT > 0.7) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', px, py - 36);
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const px = p.x - game.cam.x;
  const py = p.y - game.cam.y;
  const bob = p.moving ? Math.abs(Math.sin(game.time * 11)) * 2.5 : Math.sin(game.time * 2) * 0.8;
  const hurt = p.hurtT > 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(px, py + 12, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wren: green hooded cloak, warm scarf, boots.
  ctx.fillStyle = hurt ? '#c94f4f' : '#3f7d3a';
  ctx.beginPath();
  ctx.moveTo(px, py - 26 - bob);
  ctx.quadraticCurveTo(px - 11, py - 12 - bob, px - 9, py + 8);
  ctx.lineTo(px + 9, py + 8);
  ctx.quadraticCurveTo(px + 11, py - 12 - bob, px, py - 26 - bob);
  ctx.fill();
  ctx.fillStyle = hurt ? '#c94f4f' : '#35682f';
  ctx.beginPath();
  ctx.arc(px, py - 24 - bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8b0';
  ctx.beginPath();
  ctx.arc(px + p.facing * 3, py - 23 - bob, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f6d';
  ctx.fillRect(px - 7, py - 15 - bob, 14, 3);
  // Boots.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(px - 7, py + 8, 5, 4);
  ctx.fillRect(px + 2, py + 8, 5, 4);
  // Spear in hand, or torch glow.
  if (p.hasSpear) {
    const ang = Math.atan2(p.aimY, p.aimX);
    const swing = p.swingT > 0 ? Math.sin((0.25 - p.swingT) / 0.25 * Math.PI) * 1.1 : 0;
    const a = ang - 0.5 + swing;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * 4, py - 8 + Math.sin(a) * 4);
    ctx.lineTo(px + Math.cos(a) * 34, py - 8 + Math.sin(a) * 34);
    ctx.stroke();
    ctx.fillStyle = '#d8d3c3';
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * 34, py - 8 + Math.sin(a) * 34);
    ctx.lineTo(px + Math.cos(a) * 26 - Math.sin(a) * 4, py - 8 + Math.sin(a) * 26 + Math.cos(a) * 4);
    ctx.lineTo(px + Math.cos(a) * 26 + Math.sin(a) * 4, py - 8 + Math.sin(a) * 26 - Math.cos(a) * 4);
    ctx.closePath();
    ctx.fill();
  }
  if (p.torchT > 0) {
    const fl = Math.sin(game.time * 10) * 2;
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath();
    ctx.arc(px - p.facing * 14, py - 20 - bob + fl * 0.3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(px - p.facing * 14, py - 20 - bob + fl * 0.3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Aim tick.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(px + p.aimX * 22, py - 8 + p.aimY * 22, 2, 0, Math.PI * 2);
  ctx.fill();
}
