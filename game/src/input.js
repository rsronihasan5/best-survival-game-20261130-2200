// Glowcap Hollow — keyboard and mouse input.
//
// WASD / arrows move, E gathers and uses, mouse aims the spear,
// click swings it, 1–6 craft, Q eats berries, F lights a torch,
// C opens the craft menu, M mutes, P pauses, R restarts after death.

export function attachInput(game, canvas) {
  const keys = game.keys;
  // justPressed survives until the next frame consumes it, so a
  // quick tap between two frames is never lost.
  game.justPressed = new Set();
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    game.justPressed.add(e.key.toLowerCase());
    if (e.key === ' ') game.justPressed.add(' ');
  };
  const up = (e) => { keys[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    game.mouse.down = true;
    game.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { game.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// True once on the frame the key went down (edge trigger).
// Consumes the press from the queue input.js keeps.
export function pressed(game, key) {
  if (game.justPressed && game.justPressed.has(key)) {
    game.justPressed.delete(key);
    return true;
  }
  return false;
}

export function moveVector(game) {
  const k = game.keys;
  let x = 0;
  let y = 0;
  if (k.a || k.arrowleft) x -= 1;
  if (k.d || k.arrowright) x += 1;
  if (k.w || k.arrowup) y -= 1;
  if (k.s || k.arrowdown) y += 1;
  if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
  return { x, y };
}
