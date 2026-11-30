// Glowcap Hollow — particles and floating text.
//
// Leaves drift off trees, embers rise from fires, hits burst
// into sparks, rain splashes. All visual: particles never
// change the game, so they may use Math.random freely.

export function burst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
      life: 0.4 + Math.random() * 0.4, max: 0.8, color, size: 2 + Math.random() * 3,
    });
  }
}

export function addFloater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color, life: 1.2 });
}

export function updateParticles(game, dt) {
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 120 * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const f of game.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  // Campfire embers rise while a fire burns.
  for (const s of game.structures) {
    if (s.kind === 'campfire' && s.lit && Math.random() < dt * 14) {
      game.particles.push({
        x: s.tx * 32 + 16 + (Math.random() - 0.5) * 14,
        y: s.ty * 32 + 10,
        vx: (Math.random() - 0.5) * 12, vy: -30 - Math.random() * 30,
        life: 0.7 + Math.random() * 0.5, max: 1.2, color: '#ffb347', size: 2,
      });
    }
  }
  // Fireflies drift at night over the grass.
  if ((game.phase === 'night' || game.phase === 'dusk') && Math.random() < dt * 6) {
    const p = game.player;
    game.particles.push({
      x: p.x + (Math.random() - 0.5) * 700,
      y: p.y + (Math.random() - 0.5) * 460,
      vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 12,
      life: 2.5, max: 2.5, color: '#aef2d0', size: 2.5,
    });
  }
}
