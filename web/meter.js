// Moves the needles and draws the selected skin.
import { clamp } from '../skins/_kit/index.js';

export const FLOOR = -62, CEILING = 6;      // dB the skins receive: below the floor there is no scale, the ceiling is the mechanical stop
export const SAMPLES = 2048;      // samples per channel in `wave`: those of the analyser, about 43 ms
const RATE = 48000;               // of the synthetic wave; real audio keeps the rate of the input

// Each movement has two stages, so it stays smooth even at 30 frames per second: an envelope rounds off the measured
// level (attack and release, in seconds) and a damped spring gives the needle its mass. Softer: raise attack and release, or lower mass.
const MOTIONS = {
  needle: { attack: .018, release: .09, mass: .75, damping: .85 },
  bars: { attack: .0072, release: .036, mass: 1, damping: 1.1 }
};

export function createMeter(cv) {
  const c = cv.getContext('2d'), art = new Map();
  const db = [FLOOR, FLOOR], vel = [0, 0], env = [FLOOR, FLOOR], peak = [FLOOR, FLOOR], peakAt = [0, 0];
  const wave = [new Float32Array(SAMPLES), new Float32Array(SAMPLES)];
  let width = 0, height = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = innerWidth; height = innerHeight;
    cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
  }
  addEventListener('resize', resize); resize();

  function moveNeedle(ch, target, { type, stiffness }, dt) {
    const m = MOTIONS[type], k = stiffness * m.mass, friction = 2 * Math.sqrt(k) * m.damping;
    const n = Math.max(1, Math.ceil(dt / .003)), h = dt / n;      // short fixed steps: same travel at any refresh rate
    for (let i = 0; i < n; i++) {
      const tau = target > env[ch] ? m.attack : m.release;
      env[ch] += (target - env[ch]) * (1 - Math.exp(-h / tau));
      vel[ch] += (k * (env[ch] - db[ch]) - friction * vel[ch]) * h;
      db[ch] += vel[ch] * h;
    }
    if (db[ch] > CEILING) { db[ch] = CEILING; vel[ch] = Math.min(0, vel[ch]); }
    if (db[ch] < FLOOR) { db[ch] = FLOOR; vel[ch] = Math.max(0, vel[ch]); }
  }

  // Without real samples (demo, held level, Android app), a tone with a few harmonics whose RMS is the level of the needle
  function synthesize(now) {
    const t0 = now / 1000;
    for (let ch = 0; ch < 2; ch++) {
      const amp = 10 ** (db[ch] / 20) / .633, f = ch ? 164.8 : 110, w = wave[ch];
      for (let i = 0; i < SAMPLES; i++) {
        const p = 2 * Math.PI * f * (t0 + i / RATE);
        w[i] = amp * (.8 * Math.sin(p) + .35 * Math.sin(3 * p + .5) + .2 * Math.sin(5.03 * p));
      }
    }
  }

  return {
    /** Arrays the page fills with the latest samples of each channel, gain applied, before calling draw(skin, true). */
    wave,
    /** Moves both channels towards `levels` (dB) after `dt` seconds. */
    move(skin, levels, dt, now) {
      for (let ch = 0; ch < 2; ch++) {
        moveNeedle(ch, clamp(levels[ch], FLOOR, 8), skin.motion, dt);
        if (db[ch] >= peak[ch]) { peak[ch] = db[ch]; peakAt[ch] = now; }
        else if (now - peakAt[ch] > 1100) peak[ch] = Math.max(db[ch], peak[ch] - 30 * dt);
      }
    },
    /** Places both channels at `levels` at once, without movement. */
    place(levels) {
      for (let ch = 0; ch < 2; ch++) db[ch] = peak[ch] = clamp(levels[ch], FLOOR, CEILING);
    },
    draw(skin, live = false) {
      if (!live) synthesize(performance.now());
      if (!art.has(skin)) art.set(skin, skin.setup?.());          // heavy artwork is prepared once, the first time a skin is shown
      const { x, y, width: w, height: h } = skin.view, s = Math.min(width / w, height / h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, width, height);
      c.save();
      try {
        c.translate((width - w * s) / 2, (height - h * s) / 2); c.scale(s, s); c.translate(-x, -y);
        skin.draw(c, { db, peak, wave }, art.get(skin));
      } catch (e) { resize(); throw e; }      // setting the size again clears whatever clip or state the skin left behind
      c.restore();
    }
  };
}
