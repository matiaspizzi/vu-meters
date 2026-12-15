import { rrect } from './_kit/index.js';

const N = 42, X0 = 140, SW = 25, GAP = 3.5, BH = 84;
const thr = i => -60 + i * (63 / (N - 1));
const col = d => d >= 0 ? '#ff3b30' : d >= -9 ? '#ff9f0a' : d >= -18 ? '#ffe135' : '#34e06b';
function bar(c, y, ch, db, peak) {
  c.font = '600 26px "Helvetica Neue",Arial,sans-serif'; c.fillStyle = '#9aa'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ch, 80, y + BH / 2);
  for (let i = 0; i < N; i++) {
    const d = thr(i), x = X0 + i * (SW + GAP), on = db >= d, pk = Math.abs(peak - d) < 63 / (N - 1) / 2 + .01 && peak > db;
    c.save();
    if (on || pk) { c.shadowColor = col(d); c.shadowBlur = 14; c.fillStyle = col(d); }
    else { c.fillStyle = 'rgba(255,255,255,.07)'; }
    rrect(c, x, y, SW, BH, 3); c.fill(); c.restore();
  }
}
export default {
  name: 'LED Bars',
  order: 100,
  view: { x: 0, y: 0, width: 1440, height: 600 },
  motion: { type: 'bars', stiffness: 1100 },
  draw(c, { db, peak }) {
    c.fillStyle = '#0b0d10'; c.fillRect(-6000, -3000, 13440, 6000);
    bar(c, 150, 'L', db[0], peak[0]);
    bar(c, 330, 'R', db[1], peak[1]);
    c.font = '500 18px "Helvetica Neue",Arial,sans-serif'; c.fillStyle = '#8a929a'; c.textAlign = 'center';
    [-60, -50, -40, -30, -20, -10, -3, 0, 3].forEach(d => {
      const i = (d + 60) / (63 / (N - 1)); c.fillText((d > 0 ? '+' : '') + d, X0 + i * (SW + GAP) + SW / 2, 458);
    });
    c.fillText('dB', 70, 458);
  }
};
