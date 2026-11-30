// Glowcap Hollow — scoring.
//
// The score explains itself in the dossier and on the end screen:
// nights survived are worth the most, then wolves driven off,
// then hares, crafts and gathers, minus one point per point of
// damage taken. Surviving all five nights is the win.

import { SCORE, NIGHTS_TO_WIN } from './config.js';

export function computeScore(game) {
  const nights = Math.min(game.day - 1, NIGHTS_TO_WIN);
  const s = nights * SCORE.perNight
    + game.wolvesRepelled * SCORE.perWolfRepelled
    + game.wolvesKilled * SCORE.perWolfKilled
    + game.haresCaught * SCORE.perHare
    + game.crafted * SCORE.perCraft
    + game.gathered * SCORE.perGather
    + Math.round(game.damageTaken) * SCORE.perDamageTaken;
  return Math.max(0, s);
}

export function scoreBreakdown(game) {
  const nights = Math.min(game.day - 1, NIGHTS_TO_WIN);
  return [
    { label: `Nights survived (${nights} x ${SCORE.perNight})`, value: nights * SCORE.perNight },
    { label: `Wolves repelled (${game.wolvesRepelled} x ${SCORE.perWolfRepelled})`, value: game.wolvesRepelled * SCORE.perWolfRepelled },
    { label: `Wolves slain (${game.wolvesKilled} x ${SCORE.perWolfKilled})`, value: game.wolvesKilled * SCORE.perWolfKilled },
    { label: `Hares caught (${game.haresCaught} x ${SCORE.perHare})`, value: game.haresCaught * SCORE.perHare },
    { label: `Things crafted (${game.crafted} x ${SCORE.perCraft})`, value: game.crafted * SCORE.perCraft },
    { label: `Things gathered (${game.gathered} x ${SCORE.perGather})`, value: game.gathered * SCORE.perGather },
    { label: `Damage taken (${Math.round(game.damageTaken)} x ${SCORE.perDamageTaken})`, value: Math.round(game.damageTaken) * SCORE.perDamageTaken },
  ];
}
