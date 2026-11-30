// Glowcap Hollow — the day/night cycle.
//
// Four phases make the rhythm that changes what is safe: a long
// bright day for gathering, a short dusk warning, a dangerous
// night when the shade wolves come, and a dawn that pays out the
// snares and starts the next day. Light level 0..1 drives the
// renderer's darkness overlay and the warmth drain.

import { DAY_LENGTH, DUSK_LENGTH, NIGHT_LENGTH, DAWN_LENGTH, CYCLE_LENGTH, NIGHTS_TO_WIN } from './config.js';
import { sfx } from './audio.js';
import { addLog } from './log.js';
import { planWolfNight } from './entities.js';

const PHASES = [
  { name: 'day', length: DAY_LENGTH },
  { name: 'dusk', length: DUSK_LENGTH },
  { name: 'night', length: NIGHT_LENGTH },
  { name: 'dawn', length: DAWN_LENGTH },
];

export function phaseIndex(game) {
  let t = game.clock;
  for (let i = 0; i < PHASES.length; i++) {
    if (t < PHASES[i].length) return i;
    t -= PHASES[i].length;
  }
  return 0;
}

export function updateDayNight(game, dt) {
  game.clock += dt;
  game.phaseT += dt;
  if (game.clock >= CYCLE_LENGTH) {
    game.clock -= CYCLE_LENGTH;
    game.day += 1;
    game.phaseT = 0;
    game.phase = 'day';
    addLog(game, `Day ${game.day} breaks over the hollow.`);
    sfx.dawn(game);
    resolveSnares(game);
  }
  const idx = phaseIndex(game);
  const next = PHASES[idx].name;
  if (next !== game.phase) {
    game.phase = next;
    game.phaseT = 0;
    if (next === 'dusk') {
      addLog(game, 'Dusk falls. The wolves will come tonight — light a fire.');
      sfx.howl(game);
      planWolfNight(game);
    } else if (next === 'night') {
      addLog(game, 'Night. Stay in the light.');
    } else if (next === 'dawn') {
      addLog(game, 'Dawn. The wolves melt back into the mist.');
      game.wolves.length = 0;
    }
  }
}

// 1 = full daylight, 0 = deep night. Dusk and dawn interpolate.
export function lightLevel(game) {
  switch (game.phase) {
    case 'day': return 1;
    case 'dusk': return 1 - (game.phaseT / DUSK_LENGTH) * 0.85;
    case 'night': return 0.12;
    case 'dawn': return 0.12 + (game.phaseT / DAWN_LENGTH) * 0.88;
    default: return 1;
  }
}

export function isNight(game) {
  return game.phase === 'night' || game.phase === 'dusk';
}

// A snare set before night may hold a hare by morning.
function resolveSnares(game) {
  for (const s of game.structures) {
    if (s.kind === 'snare' && !s.sprung) {
      if (game.rng() < 0.6) {
        s.sprung = true;
        s.caught = true;
        game.inv.meat += 1;
        game.haresCaught += 1;
        addLog(game, 'Your snare caught a dusk hare! +1 raw meat.');
      } else {
        s.sprung = true;
        addLog(game, 'Your snare is empty this morning.');
      }
    }
  }
}

export function wonYet(game) {
  return game.day > NIGHTS_TO_WIN;
}
