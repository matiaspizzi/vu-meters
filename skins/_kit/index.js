// Drawing helpers shared by the skins. Nothing here touches the DOM until it is called.
export { strokeText } from './stroke-text.js';

export const rad = d => d * Math.PI / 180;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Piecewise linear interpolation. `points` is [[x, y], ...] in ascending x; values outside it take the nearest end. */
export function interp(points, x) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return points[points.length - 1][1];
}

/** Adds a rounded rectangle path to `c`. */
export function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Linear gradient. `stops` is [[offset, color], ...]. */
export function lin(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

/* ---------- canvases prepared once, inside setup() ---------- */

export function canvas(width, height) {
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  return cv;
}

/** Paints the rectangle `view` ({ x, y, width, height }, in skin coordinates) on its own canvas, at `scale` pixels per unit. */
export function layer(view, scale, paint) {
  const cv = canvas(view.width * scale, view.height * scale), c = cv.getContext('2d');
  c.scale(scale, scale); c.translate(-view.x, -view.y);
  paint(c);
  return cv;
}

/** Draws a canvas made by layer() back in its place. */
export const drawLayer = (c, cv, view) => c.drawImage(cv, view.x, view.y, view.width, view.height);

/** Square tile of film grain. `pixel` returns the [r, g, b, a] of each pixel. */
export function grainTile(size, pixel) {
  const cv = canvas(size, size), c = cv.getContext('2d'), img = c.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) img.data.set(pixel(), i);
  c.putImageData(img, 0, 0);
  return cv;
}

/**
 * Seamless 1024×512 tile of brushed metal: `count` horizontal scratches, half light and half dark.
 * Each of `length` and `light` / `dark` (after its 'r,g,b') is [minimum, variation], and so is `thickness`.
 */
export function brushedTile({ seed, count, length, thickness, light, dark }) {
  const cv = canvas(1024, 512), c = cv.getContext('2d'), rnd = lcg(seed);
  for (let i = 0; i < count; i++) {
    const y = rnd() * 512, x = rnd() * 1024, l = length[0] + rnd() * length[1], [rgb, min, span] = rnd() < .5 ? light : dark;
    c.fillStyle = `rgba(${rgb},${min + rnd() * span})`;
    const h = thickness[0] + rnd() * thickness[1];
    c.fillRect(x, y, l, h);
    if (x + l > 1024) c.fillRect(x - 1024, y, l, h);
  }
  return cv;
}

/* ---------- repeatable random numbers, from 0 to 1 ---------- */

export const lcg = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const xorshift = seed => () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };

/* ---------- drawn on every frame ---------- */

/** Limits drawing to `area` ({ x0, y0, x1, y1 }) until the next restore(). */
export function clipTo(c, area) {
  c.beginPath(); c.rect(area.x0, area.y0, area.x1 - area.x0, area.y1 - area.y0); c.clip();
}

/**
 * Straight needle that turns on a fixed pivot and always keeps the same length.
 *   scale   [[dB, tangent of the angle], ...]: for a mark at (x, y), (x - pivotX) / (pivotY - y)
 *   pivot   [x, y]            length, width   in skin units
 *   color   a color, or gradient stops from the pivot to the tip
 *   clip    { x0, y0, x1, y1 }, the window the needle is seen through
 */
export function drawNeedle(c, { scale, pivot: [x, y], length, width, color, clip }, db) {
  const t = Math.atan(interp(scale, db)), tx = x + length * Math.sin(t), ty = y - length * Math.cos(t);
  c.save();
  if (clip) clipTo(c, clip);
  c.strokeStyle = Array.isArray(color) ? lin(c, x, y, tx, ty, color) : color;
  c.lineWidth = width; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  c.restore();
}
