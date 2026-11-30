// Glowcap Hollow — the world: terrain, trees, rocks, bushes,
// glowcap mushrooms and the pond, all grown from one seed.
//
// Tiles: 0 grass, 1 forest floor, 2 water, 3 clearing (spawn glade).
// Resources sit on tiles as objects with hit points: chop a tree
// three times and it falls into wood; mine a rock twice for stone;
// pick a berry bush for berries; pluck a glowcap for light.

import { WORLD_W, WORLD_H, TILE } from './config.js';
import { makeNoise, rollInt } from './rng.js';

export function generateWorld(rng) {
  const noise = makeNoise(rng, 16);
  const tiles = [];
  for (let y = 0; y < WORLD_H; y++) {
    const row = [];
    for (let x = 0; x < WORLD_W; x++) {
      const n = noise(x / 9, y / 9);
      const m = noise(x / 5 + 40, y / 5 + 40);
      let t = 0;
      if (n < 0.32) t = 2; // pond water
      else if (m > 0.58) t = 1; // deep forest floor
      row.push(t);
    }
    tiles.push(row);
  }
  // The spawn glade: a safe clearing near the middle.
  const cx = Math.floor(WORLD_W / 2);
  const cy = Math.floor(WORLD_H / 2);
  for (let y = cy - 3; y <= cy + 3; y++) {
    for (let x = cx - 3; x <= cx + 3; x++) {
      if (x > 0 && y > 0 && x < WORLD_W - 1 && y < WORLD_H - 1) tiles[y][x] = 3;
    }
  }
  const spawn = { x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2 };

  const resources = [];
  const addResource = (kind, tx, ty) => {
    resources.push({ kind, tx, ty, hp: kind === 'tree' ? 3 : kind === 'rock' ? 2 : 1,
      x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, sway: rng() * Math.PI * 2 });
  };
  // Scatter resources, never on water and never in the spawn glade.
  let tries = 0;
  const want = { tree: 90, rock: 46, bush: 34, glowcap: 26, reed: 30 };
  const kinds = Object.keys(want);
  while (kinds.some((k) => want[k] > 0) && tries < 6000) {
    tries++;
    const tx = rollInt(rng, 2, WORLD_W - 3);
    const ty = rollInt(rng, 2, WORLD_H - 3);
    if (tiles[ty][tx] === 2) continue;
    if (Math.abs(tx - cx) <= 4 && Math.abs(ty - cy) <= 4) continue;
    if (resources.some((r) => r.tx === tx && r.ty === ty)) continue;
    const kind = kinds.find((k) => want[k] > 0);
    // Forest floor favours trees and glowcaps; open grass favours the rest.
    if (tiles[ty][tx] === 1 && kind !== 'tree' && kind !== 'glowcap') continue;
    if (tiles[ty][tx] === 0 && kind === 'glowcap' && rng() < 0.6) continue;
    want[kind]--;
    addResource(kind, tx, ty);
  }

  return {
    tiles, resources, spawn,
    randomClearSpot(rngFn, margin) {
      for (let i = 0; i < 200; i++) {
        const tx = rollInt(rngFn, margin, WORLD_W - 1 - margin);
        const ty = rollInt(rngFn, margin, WORLD_H - 1 - margin);
        if (tiles[ty][tx] === 2) continue;
        if (resources.some((r) => r.tx === tx && r.ty === ty)) continue;
        return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
      }
      return { x: spawn.x + 80, y: spawn.y + 80 };
    },
  };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return 2;
  return world.tiles[ty][tx];
}

// Water and trees block walking; resources are solid too.
export function isWalkable(game, px, py) {
  if (tileAt(game.world, px, py) === 2) return false;
  for (const r of game.world.resources) {
    if (r.kind === 'tree' || r.kind === 'rock') {
      const dx = px - r.x;
      const dy = py - r.y;
      if (dx * dx + dy * dy < 20 * 20) return false;
    }
  }
  for (const s of game.structures) {
    if (s.kind === 'wall') {
      const dx = px - (s.tx * TILE + TILE / 2);
      const dy = py - (s.ty * TILE + TILE / 2);
      if (dx * dx + dy * dy < 20 * 20) return false;
    }
  }
  return true;
}

// The nearest resource of any gatherable kind within range.
export function nearestResource(game, px, py, range) {
  let best = null;
  let bestD = range * range;
  for (const r of game.world.resources) {
    const dx = r.x - px;
    const dy = r.y - py;
    const d = dx * dx + dy * dy;
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}
