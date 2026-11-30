// Glowcap Hollow — the event log.
//
// Short lines the HUD shows, newest first, capped so the panel
// never grows. Every gather, craft, warning and catch is logged,
// so the player always knows what just happened and why.

export function addLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 5) game.log.length = 5;
}
