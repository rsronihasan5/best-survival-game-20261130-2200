// Glowcap Hollow — weather.
//
// Three moods roll across the hollow: clear skies, soaking rain
// that chills you and dims your fire, and drifting fog that hides
// the wolves until they are close. Weather changes every 30–70
// seconds and is announced in the log.

import { addLog } from './log.js';

const KINDS = ['clear', 'clear', 'rain', 'fog'];

export function updateWeather(game, dt) {
  game.weatherTimer -= dt;
  if (game.weatherTimer > 0) return;
  game.weatherTimer = 30 + game.rng() * 40;
  const next = KINDS[Math.floor(game.rng() * KINDS.length)];
  if (next !== game.weather) {
    game.weather = next;
    if (next === 'rain') addLog(game, 'Rain sets in. It soaks you and gnaws at your fire.');
    else if (next === 'fog') addLog(game, 'Fog rolls through the hollow. Watch the treeline.');
    else addLog(game, 'The sky clears over the hollow.');
  }
  // Strength eases toward its target so changes feel gradual.
  const target = game.weather === 'clear' ? 0 : 1;
  game.weatherStrength += (target - game.weatherStrength) * 0.05;
}

export function isRaining(game) {
  return game.weather === 'rain' && game.weatherStrength > 0.3;
}

export function isFoggy(game) {
  return game.weather === 'fog' && game.weatherStrength > 0.3;
}
