// Glowcap Hollow — sound, synthesized live with WebAudio.
//
// No audio files ship with the game: every sound is a small
// oscillator or noise burst built here — chop thocks, pickup plips,
// the wolf howl, fire crackle, a daybreak chime. M toggles mute.

let ctx = null;
let master = null;

function audioCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(game, freq, dur, type, vol, slideTo) {
  if (game.muted) return;
  try {
    const c = audioCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g);
    g.connect(master);
    o.start();
    o.stop(c.currentTime + dur);
  } catch (e) { /* audio is decoration; never break the game */ }
}

function noiseBurst(game, dur, vol, low) {
  if (game.muted) return;
  try {
    const c = audioCtx();
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low || 1200;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  } catch (e) { /* audio is decoration */ }
}

export const sfx = {
  chop(game) { noiseBurst(game, 0.09, 0.5, 700); tone(game, 140, 0.08, 'square', 0.18, 70); },
  pickup(game) { tone(game, 660, 0.09, 'sine', 0.25, 990); },
  eat(game) { tone(game, 300, 0.07, 'triangle', 0.3, 180); setTimeout(() => tone(game, 260, 0.07, 'triangle', 0.25, 150), 90); },
  craft(game) { tone(game, 520, 0.08, 'triangle', 0.25); setTimeout(() => tone(game, 780, 0.12, 'triangle', 0.25), 80); },
  hurt(game) { tone(game, 110, 0.25, 'sawtooth', 0.3, 55); noiseBurst(game, 0.15, 0.3, 500); },
  swing(game) { noiseBurst(game, 0.12, 0.25, 2400); },
  wolfHit(game) { tone(game, 200, 0.1, 'square', 0.25, 90); },
  howl(game) {
    // A rising then falling howl: two detuned sines sliding down.
    if (game.muted) return;
    try {
      const c = audioCtx();
      const t = c.currentTime;
      [0, 0.03].forEach((det, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(420 + i * 20, t);
        o.frequency.linearRampToValueAtTime(640, t + 0.5);
        o.frequency.exponentialRampToValueAtTime(280, t + 1.4);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + 1.6);
      });
    } catch (e) { /* decoration */ }
  },
  fire(game) { noiseBurst(game, 0.25, 0.12, 900); },
  dawn(game) { tone(game, 523, 0.3, 'sine', 0.2); setTimeout(() => tone(game, 659, 0.3, 'sine', 0.2), 140); setTimeout(() => tone(game, 784, 0.45, 'sine', 0.22), 280); },
  win(game) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(game, f, 0.4, 'triangle', 0.25), i * 150)); },
  lose(game) { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(game, f, 0.4, 'triangle', 0.2), i * 170)); },
};
