import { drawLayer, layer, lin, rrect } from './_kit/index.js';

// A bench oscilloscope with a green phosphor screen: the left channel on the upper trace, the right one on the lower trace.
// It draws `wave`, the real samples, instead of a needle; `db` is only used for the readouts.
const VIEW = { x: 0, y: 0, width: 1600, height: 1000 };
const SCREEN = { x0: 110, y0: 100, x1: 1110, y1: 900 };          // 10 × 8 divisions of 100 units
const DIV = 100;
const TRACES = [{ y: 300, label: 'CH1  L' }, { y: 700, label: 'CH2  R' }];
const VOLTS = 2 * DIV;            // a sample of 1, the digital maximum, rises two divisions
const SHOWN = 960;                // samples across the screen: 2 ms per division at 48 kHz
const KNOBS = [
  { x: 1260, y: 230, label: 'VOLTS/DIV', turn: -.6 }, { x: 1440, y: 230, label: 'TIME/DIV', turn: .4 },
  { x: 1260, y: 470, label: 'TRIG LEVEL', turn: 0 }, { x: 1440, y: 470, label: 'POSITION', turn: -.2 },
  { x: 1260, y: 710, label: 'INTENSITY', turn: .9 }, { x: 1440, y: 710, label: 'FOCUS', turn: .3 }
];
const PHOSPHOR = '#7dffb0', PANEL = '#33383d';
const LABEL = '500 22px "Helvetica Neue",Arial,sans-serif';

function paintPanel(c) {
  c.fillStyle = PANEL; c.fillRect(-9000, -9000, 18000, 18000);

  // bezel and screen
  c.fillStyle = '#121416'; rrect(c, SCREEN.x0 - 40, SCREEN.y0 - 40, SCREEN.x1 - SCREEN.x0 + 80, SCREEN.y1 - SCREEN.y0 + 80, 36); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 3; c.stroke();
  const glow = c.createRadialGradient(610, 500, 60, 610, 500, 640);
  glow.addColorStop(0, '#0d2a1c'); glow.addColorStop(1, '#030a06');
  c.fillStyle = glow; rrect(c, SCREEN.x0, SCREEN.y0, SCREEN.x1 - SCREEN.x0, SCREEN.y1 - SCREEN.y0, 18); c.fill();

  // graticule: divisions, and minor ticks on the centre lines
  c.strokeStyle = 'rgba(130,220,170,.16)'; c.lineWidth = 2; c.beginPath();
  for (let x = SCREEN.x0 + DIV; x < SCREEN.x1; x += DIV) { c.moveTo(x, SCREEN.y0); c.lineTo(x, SCREEN.y1); }
  for (let y = SCREEN.y0 + DIV; y < SCREEN.y1; y += DIV) { c.moveTo(SCREEN.x0, y); c.lineTo(SCREEN.x1, y); }
  c.stroke();
  c.strokeStyle = 'rgba(130,220,170,.3)'; c.beginPath();
  const cx = (SCREEN.x0 + SCREEN.x1) / 2, cy = (SCREEN.y0 + SCREEN.y1) / 2;
  for (let x = SCREEN.x0; x <= SCREEN.x1; x += DIV / 5) { c.moveTo(x, cy - 8); c.lineTo(x, cy + 8); }
  for (let y = SCREEN.y0; y <= SCREEN.y1; y += DIV / 5) { c.moveTo(cx - 8, y); c.lineTo(cx + 8, y); }
  c.stroke();

  // controls
  c.font = LABEL; c.textAlign = 'center'; c.textBaseline = 'middle';
  KNOBS.forEach(({ x, y, label, turn }) => {
    c.fillStyle = '#c9ced3'; c.fillText(label, x, y - 90);
    c.strokeStyle = 'rgba(220,225,230,.5)'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = -2.4 + i * .48;
      c.moveTo(x + 62 * Math.sin(a), y - 62 * Math.cos(a)); c.lineTo(x + 72 * Math.sin(a), y - 72 * Math.cos(a));
    }
    c.stroke();
    c.fillStyle = lin(c, x, y - 50, x, y + 50, [[0, '#5a6066'], [1, '#1b1e21']]);
    c.beginPath(); c.arc(x, y, 50, 0, 2 * Math.PI); c.fill();
    c.fillStyle = lin(c, x, y - 38, x, y + 38, [[0, '#2c3034'], [1, '#41474d']]);
    c.beginPath(); c.arc(x, y, 38, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = '#e8ecef'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 14 * Math.sin(turn), y - 14 * Math.cos(turn)); c.lineTo(x + 36 * Math.sin(turn), y - 36 * Math.cos(turn)); c.stroke();
  });

  // inputs and power
  [['CH1', 1260], ['CH2', 1440]].forEach(([name, x]) => {
    c.fillStyle = '#c9ced3'; c.fillText(name, x, 850);
    c.fillStyle = '#b8964a'; c.beginPath(); c.arc(x, 905, 26, 0, 2 * Math.PI); c.fill();
    c.fillStyle = '#16181a'; c.beginPath(); c.arc(x, 905, 12, 0, 2 * Math.PI); c.fill();
  });
  c.fillStyle = '#c9ced3'; c.textAlign = 'left'; c.fillText('2 ms/div   0.5 FS/div', SCREEN.x0, SCREEN.y1 + 70);
  c.fillStyle = '#7dffb0'; c.beginPath(); c.arc(SCREEN.x1 - 20, SCREEN.y1 + 70, 9, 0, 2 * Math.PI); c.fill();
}

function paintGlass(c) {
  c.fillStyle = lin(c, SCREEN.x0, SCREEN.y0, SCREEN.x1, SCREEN.y1, [[0, 'rgba(255,255,255,.07)'], [.35, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.02)']]);
  rrect(c, SCREEN.x0, SCREEN.y0, SCREEN.x1 - SCREEN.x0, SCREEN.y1 - SCREEN.y0, 18); c.fill();
}

// First rising zero crossing of the left channel, so that a steady tone stands still on the screen
function trigger(w) {
  for (let i = 1; i < w.length - SHOWN; i++) if (w[i - 1] < 0 && w[i] >= 0) return i;
  return 0;
}

function trace(c, w, from, y) {
  c.beginPath();
  for (let i = 0; i < SHOWN; i++) {
    const x = SCREEN.x0 + i * (SCREEN.x1 - SCREEN.x0) / (SHOWN - 1);
    const v = Math.max(-4.5, Math.min(4.5, w[from + i])) || 0;
    i ? c.lineTo(x, y - v * VOLTS) : c.moveTo(x, y - v * VOLTS);
  }
  [[12, 'rgba(60,255,140,.10)'], [5, 'rgba(90,255,160,.35)'], [2, '#dcffe9']].forEach(([width, color]) => {
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  });
}

export default {
  name: 'Oscilloscope',
  order: 110,
  view: VIEW,
  motion: { type: 'bars', stiffness: 1100 },
  setup() {
    return { panel: layer(VIEW, 1, paintPanel), glass: layer(VIEW, 1, paintGlass) };
  },
  draw(c, { db, wave }, { panel, glass }) {
    c.fillStyle = PANEL; c.fillRect(-9000, -9000, 18000, 18000);
    drawLayer(c, panel, VIEW);

    c.save();
    rrect(c, SCREEN.x0, SCREEN.y0, SCREEN.x1 - SCREEN.x0, SCREEN.y1 - SCREEN.y0, 18); c.clip();
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    const from = trigger(wave[0]);
    TRACES.forEach(({ y }, ch) => trace(c, wave[ch], from, y));
    c.globalCompositeOperation = 'source-over';
    c.font = '500 26px "Courier New",monospace'; c.fillStyle = PHOSPHOR; c.textBaseline = 'middle'; c.textAlign = 'left';
    TRACES.forEach(({ y, label }, ch) => {
      c.fillText(label, SCREEN.x0 + 24, y - 160);
      c.textAlign = 'right';
      c.fillText(db[ch] <= -61.5 ? '  -- dB' : `${db[ch].toFixed(1)} dB`, SCREEN.x1 - 24, y - 160);
      c.textAlign = 'left';
    });
    c.restore();

    drawLayer(c, glass, VIEW);
  }
};
