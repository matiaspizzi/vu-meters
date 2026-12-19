// Shared by the oscilloscope skins: the trace, the graticule and the usual front panel parts.
import { lin } from './_kit/index.js';

export const SHOWN = 960;      // samples across ten divisions: 2 ms per division at 48 kHz

/** First rising zero crossing of `w`, so that a steady tone stands still on the screen. */
export function trigger(w) {
  for (let i = 1; i < w.length - SHOWN; i++) if (w[i - 1] < 0 && w[i] >= 0) return i;
  return 0;
}

/**
 * Draws both channels of `wave` across `screen` ({ x0, x1 }), the left one centred on `ys[0]` and the right one on `ys[1]`.
 * A sample of 1, the digital maximum, rises `volts` units. `glow` is [[line width, color], ...], widest first.
 * Clip to the screen before calling it.
 */
export function drawTraces(c, wave, { screen, ys, volts, glow }) {
  const from = trigger(wave[0]), step = (screen.x1 - screen.x0) / (SHOWN - 1);
  c.save();
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  ys.forEach((y, ch) => {
    const w = wave[ch];
    c.beginPath();
    for (let i = 0; i < SHOWN; i++) {
      const v = Math.max(-6, Math.min(6, w[from + i])) || 0;
      i ? c.lineTo(screen.x0 + i * step, y - v * volts) : c.moveTo(screen.x0, y - v * volts);
    }
    glow.forEach(([width, color]) => { c.lineWidth = width; c.strokeStyle = color; c.stroke(); });
  });
  c.restore();
}

/** Graticule of `nx` × `ny` divisions over `screen` ({ x0, y0, x1, y1 }), with minor ticks on the centre lines. */
export function graticule(c, screen, nx, ny, color, width) {
  const { x0, y0, x1, y1 } = screen, dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, tick = Math.min(dx, dy) / 12;
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  for (let i = 0; i <= nx; i++) { c.moveTo(x0 + i * dx, y0); c.lineTo(x0 + i * dx, y1); }
  for (let i = 0; i <= ny; i++) { c.moveTo(x0, y0 + i * dy); c.lineTo(x1, y0 + i * dy); }
  for (let i = 1; i < nx * 5; i++) { const x = x0 + i * dx / 5; c.moveTo(x, cy - tick); c.lineTo(x, cy + tick); }
  for (let i = 1; i < ny * 5; i++) { const y = y0 + i * dy / 5; c.moveTo(cx - tick, y); c.lineTo(cx + tick, y); }
  c.stroke();
}

const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); };

/**
 * A round knob seen from the front, `r` units across its body.
 *   body     [top, bottom] colors of the body          ridges   number of grip ridges, or 0
 *   skirt    { r, colors: [top, bottom] }, a wider disc under the body
 *   cap      { r, colors: [top, bottom] }, a smaller disc on top, such as a red VAR knob
 *   pointer  { color, from, to, width }: radii of the index line      turn  its angle, in radians from the top
 */
export function knob(c, x, y, r, { body = ['#3a3a3a', '#0e0e0e'], ridges = 0, skirt, cap, pointer, turn = 0 } = {}) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,.35)'; circle(c, x + r * .06, y + r * .12, (skirt?.r ?? r) * 1.03); c.fill();
  if (skirt) { c.fillStyle = lin(c, x, y - skirt.r, x, y + skirt.r, [[0, skirt.colors[0]], [1, skirt.colors[1]]]); circle(c, x, y, skirt.r); c.fill(); }
  c.fillStyle = lin(c, x, y - r, x, y + r, [[0, body[0]], [1, body[1]]]); circle(c, x, y, r); c.fill();
  if (ridges) {
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = Math.max(.5, r * .05); c.beginPath();
    for (let i = 0; i < ridges; i++) {
      const a = i * 2 * Math.PI / ridges;
      c.moveTo(x + r * .86 * Math.cos(a), y + r * .86 * Math.sin(a)); c.lineTo(x + r * .99 * Math.cos(a), y + r * .99 * Math.sin(a));
    }
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = Math.max(.5, r * .04); circle(c, x, y, r * .97); c.stroke();
  if (cap) { c.fillStyle = lin(c, x, y - cap.r, x, y + cap.r, [[0, cap.colors[0]], [1, cap.colors[1]]]); circle(c, x, y, cap.r); c.fill(); }
  if (pointer) {
    const s = Math.sin(turn), k = -Math.cos(turn);
    c.strokeStyle = pointer.color; c.lineWidth = pointer.width ?? r * .12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + pointer.from * s, y + pointer.from * k); c.lineTo(x + pointer.to * s, y + pointer.to * k); c.stroke();
  }
  c.restore();
}

/** BNC input connector. */
export function bnc(c, x, y, r) {
  c.save();
  c.fillStyle = lin(c, x, y - r, x, y + r, [[0, '#f2f2ee'], [.5, '#9a9a96'], [1, '#55554f']]); circle(c, x, y, r); c.fill();
  c.fillStyle = lin(c, x, y - r * .7, x, y + r * .7, [[0, '#6a6a66'], [1, '#d8d8d2']]); circle(c, x, y, r * .7); c.fill();
  c.fillStyle = '#1a1a18'; circle(c, x, y, r * .42); c.fill();
  c.fillStyle = '#c8b27a'; circle(c, x, y, r * .12); c.fill();
  c.restore();
}

/** Slotted screw head. */
export function screw(c, x, y, r) {
  c.save();
  c.fillStyle = lin(c, x, y - r, x, y + r, [[0, '#ecece6'], [1, '#7c7c76']]); circle(c, x, y, r); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = r * .22;
  c.beginPath(); c.moveTo(x - r * .7, y - r * .25); c.lineTo(x + r * .7, y + r * .25); c.stroke();
  c.restore();
}

/** Indicator lamp. */
export function lamp(c, x, y, r, color) {
  c.save();
  c.fillStyle = '#222'; circle(c, x, y, r * 1.35); c.fill();
  c.shadowColor = color; c.shadowBlur = r * 2; c.fillStyle = color; circle(c, x, y, r); c.fill();
  c.restore();
}

/** Scale of numbers around a knob: `labels` spread from angle `a0` to `a1` (radians from the top) at radius `r`. */
export function dial(c, x, y, r, labels, a0, a1, { size, color, ticks = true }) {
  c.save();
  c.font = `600 ${size}px "Helvetica Neue",Arial,sans-serif`; c.fillStyle = c.strokeStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = size * .12;
  labels.forEach((text, i) => {
    const a = a0 + (a1 - a0) * i / Math.max(1, labels.length - 1), s = Math.sin(a), k = -Math.cos(a);
    if (text !== '') c.fillText(text, x + r * s, y + r * k);
    if (ticks) { c.beginPath(); c.moveTo(x + (r - size * 1.1) * s, y + (r - size * 1.1) * k); c.lineTo(x + (r - size * .6) * s, y + (r - size * .6) * k); c.stroke(); }
  });
  c.restore();
}

/** Panel lettering. `weight` and `style` as in CSS. */
export function label(c, text, x, y, size, color, { align = 'center', weight = 600, style = '', family = '"Helvetica Neue",Arial,sans-serif' } = {}) {
  c.save();
  c.font = `${style} ${weight} ${size}px ${family}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(text, x, y);
  c.restore();
}
