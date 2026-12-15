import { drawLayer, drawNeedle, layer, lin } from './_kit/index.js';

// 1. Measurements. Use the pixels of a straight front photo as coordinates: everything below is then read directly from it.
const VIEW = { x: 0, y: 0, width: 1800, height: 700 };              // part of the photo that fills the screen
const METER_X = [100, 950];                                        // left edge of each meter; the rest is measured from it
const WINDOW = { x0: 0, y0: 100, x1: 750, y1: 560 };
const PIVOT = [375, 700], LENGTH = 480;                            // the pivot may be hidden below the window

// Where each dB falls, as the tangent of the needle's angle. For a mark at (x, y): (x - pivotX) / (pivotY - y)
const SCALE = [[-62, -.82], [-50, -.72], [-40, -.52], [-30, -.28], [-20, 0], [-10, .3], [0, .62], [3, .74], [6, .82]];
const LABELS = [-50, -40, -30, -20, -10, 0, 3];
const NEEDLE = { scale: SCALE, pivot: PIVOT, length: LENGTH, width: 4, color: '#1a1512', clip: WINDOW };

// 2. Artwork that never changes: painted once, in setup().
function paintPlate(c) {
  METER_X.forEach((x, i) => {
    c.save(); c.translate(x, 0);
    c.fillStyle = lin(c, 0, WINDOW.y0, 0, WINDOW.y1, [[0, '#fff3d6'], [1, '#e3cfa0']]);
    c.fillRect(WINDOW.x0, WINDOW.y0, WINDOW.x1 - WINDOW.x0, WINDOW.y1 - WINDOW.y0);
    c.font = '500 26px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3;
    SCALE.filter(([db]) => LABELS.includes(db)).forEach(([db, t]) => {
      const n = Math.hypot(t, 1), at = r => [PIVOT[0] + r * t / n, PIVOT[1] - r / n];      // point on that ray, r away from the pivot
      c.strokeStyle = c.fillStyle = db > 0 ? '#c22a14' : '#2a2018';
      c.beginPath(); c.moveTo(...at(LENGTH - 20)); c.lineTo(...at(LENGTH + 10)); c.stroke();
      c.fillText((db > 0 ? '+' : '') + db, ...at(LENGTH + 24));
    });
    c.fillStyle = '#2a2018'; c.fillText(i ? 'RIGHT' : 'LEFT', 375, 400);
    c.restore();
  });
}

// 3. The skin itself.
export default {
  name: 'Template',
  view: VIEW,
  motion: { type: 'needle', stiffness: 300 },
  setup() {
    return { plate: layer(VIEW, 1.5, paintPlate) };
  },
  draw(c, { db }, { plate }) {
    c.fillStyle = '#15130f'; c.fillRect(-9000, -9000, 20000, 20000);      // front panel: goes past the view to fill any screen
    drawLayer(c, plate, VIEW);
    METER_X.forEach((x, i) => { c.save(); c.translate(x, 0); drawNeedle(c, NEEDLE, db[i]); c.restore(); });
  }
};
