// Glowcap Hollow — combat: the spear swing.
//
// Click (or Space) swings the spear in an arc toward the mouse.
// Wolves take hits and flinch; hares fall in one hit and drop
// meat. A swing that lands shows a hit spark and a floating
// number, so every hit reads instantly.

import { ATTACK_RANGE, ATTACK_ARC, ATTACK_COOLDOWN } from './config.js';
import { sfx } from './audio.js';
import { addFloater, burst } from './particles.js';
import { addLog } from './log.js';

export function tryAttack(game) {
  const p = game.player;
  if (!p.hasSpear) {
    addLog(game, 'Bare hands will not stop a wolf. Craft a spear: 3 wood, 2 stone.');
    return;
  }
  if (p.attackCooldown > 0) return;
  p.attackCooldown = ATTACK_COOLDOWN;
  p.swingT = 0.25;
  sfx.swing(game);
  let hitAny = false;
  for (const w of game.wolves) {
    if (inArc(game, w.x, w.y)) {
      w.hp -= 1;
      w.flinchT = 0.8;
      hitAny = true;
      burst(game, w.x, w.y, '#ff5a4e', 10);
      addFloater(game, w.x, w.y - 18, 'HIT!', '#ffb347');
      sfx.wolfHit(game);
      if (w.hp <= 0) {
        game.wolvesKilled += 1;
        game.wolvesRepelled += 1;
        addLog(game, 'You drive the spear home — the shade wolf breaks and runs!');
        burst(game, w.x, w.y, '#8a93a6', 16);
      } else {
        addLog(game, 'Your spear finds the wolf. It snarls and flinches.');
      }
    }
  }
  for (const h of game.hares) {
    if (inArc(game, h.x, h.y)) {
      h.hp = 0;
      hitAny = true;
      game.inv.meat += 1;
      addFloater(game, h.x, h.y - 14, '+1 meat', '#ff9a8a');
      addLog(game, 'A clean strike — the dusk hare is yours. +1 raw meat. Cook it at a fire.');
      burst(game, h.x, h.y, '#e8d8b0', 10);
      sfx.pickup(game);
    }
  }
  game.hares = game.hares.filter((h) => h.hp > 0);
  if (!hitAny) addLog(game, 'The spear cuts only air.');
}

function inArc(game, x, y) {
  const p = game.player;
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > ATTACK_RANGE + 14) return false;
  const ang = Math.atan2(dy, dx);
  const aim = Math.atan2(p.aimY, p.aimX);
  let diff = ang - aim;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < ATTACK_ARC / 2 + 0.3;
}
