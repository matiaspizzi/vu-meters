import { drawLayer, layer, lin, rrect } from './_kit/index.js';
import { bnc, dial, drawTraces, graticule, knob, label, lamp, screw } from './_scope.js';

// Tektronix 547 laboratory oscilloscope (1964), upper half: the round CRT, its controls and time base A.
// The plug-in and time base B below are left out. Coordinates are those of a straight front photo, 640 units wide.
const VIEW = { x: 195, y: 5, width: 640, height: 418 };
const CRT = [362, 200], TUBE = 118;
const DIV = 21;
const SCREEN = { x0: CRT[0] - 5 * DIV, y0: CRT[1] - 3 * DIV, x1: CRT[0] + 5 * DIV, y1: CRT[1] + 3 * DIV };      // 10 × 6 cm
const PANEL = '#dedcd4', INK = '#1d1d1f';
const GLOW = [[8, 'rgba(120,255,110,.12)'], [3.6, 'rgba(170,255,150,.4)'], [1.5, '#f1ffe9']];
const BLACK = ['#3a3a3c', '#0b0b0c'], RED = ['#ff4a50', '#a8121a'];

const small = (c, x, y, name, turn) => {
  knob(c, x, y, 17, { body: BLACK, ridges: 20, skirt: { r: 20, colors: ['#4b4b4e', '#151517'] }, pointer: { color: '#ddd', from: 6, to: 16, width: 2.4 }, turn });
  label(c, name, x, y - 32, 7, INK);
};

function sliders(c, x0, y, names) {
  names.forEach(([name, at], i) => {
    const x = x0 + i * 32;
    label(c, name, x, y - 42, 6.5, INK);
    c.fillStyle = '#2a2a2b'; rrect(c, x - 3, y - 30, 6, 60, 3); c.fill();
    c.fillStyle = lin(c, x - 8, 0, x + 8, 0, [[0, '#4a4a4c'], [1, '#0d0d0e']]); rrect(c, x - 7, y - 30 + at * 44, 14, 16, 3); c.fill();
  });
}

function box(c, x0, y0, x1, y1, title, size = 11) {
  c.strokeStyle = INK; c.lineWidth = 1.6; rrect(c, x0, y0, x1 - x0, y1 - y0, 8); c.stroke();
  c.font = `800 ${size}px "Helvetica Neue",Arial,sans-serif`;
  const w = c.measureText(title).width + 14, cx = (x0 + x1) / 2;
  c.fillStyle = PANEL; c.fillRect(cx - w / 2, y0 - 7, w, 14);
  label(c, title, cx, y0, size, INK, { weight: 800 });
}

function timeCm(c, x, y, title) {
  label(c, 'VARIABLE', x, y - 66, 6.5, '#c0262e', { weight: 800 }); label(c, title, x, y - 56, 8.5, INK, { weight: 800 });
  dial(c, x, y, 46, ['5', '2', '1', '.5', '.2', '.1', '50', '20', '10', '5', '2', '1'], -2.5, 2.5, { size: 7, color: INK });
  knob(c, x, y, 26, { body: BLACK, ridges: 26, skirt: { r: 34, colors: ['#3e3e40', '#0e0e0f'] }, cap: { r: 15, colors: RED }, pointer: { color: '#eee', from: 27, to: 34, width: 3 }, turn: -.4 });
  label(c, 'mSEC', x - 40, y - 26, 6, INK); label(c, 'SEC', x - 40, y + 30, 6, INK); label(c, 'μSEC', x + 42, y + 30, 6, INK);
}

function paintPanel(c) {
  c.fillStyle = '#4b5560'; c.fillRect(-9000, -9000, 18000, 18000);
  c.fillStyle = lin(c, 195, 0, 835, 0, [[0, '#9aa3ab'], [.02, PANEL], [.98, PANEL], [1, '#9aa3ab']]); rrect(c, 195, 5, 640, 800, 10); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(200, 8, 630, 2);

  // title
  label(c, 'TYPE 547 OSCILLOSCOPE', 368, 30, 15, INK, { weight: 800, style: 'italic' });
  c.fillStyle = '#c9c7bf'; rrect(c, 330, 40, 90, 11, 5); c.fill(); label(c, 'SERIAL', 375, 46, 7, '#555');
  c.fillStyle = '#c9c7bf'; rrect(c, 250, 40, 70, 11, 5); c.fill();
  lamp(c, 446, 46, 3.4, '#ff5a2a'); lamp(c, 470, 46, 3.4, '#8a2a1a');

  // CRT plate and round tube
  c.fillStyle = 'rgba(0,0,0,.12)'; rrect(c, 218, 58, 298, 292, 14); c.fill();
  c.fillStyle = lin(c, 0, 55, 0, 345, [[0, '#ecebe5'], [1, '#d2d0c7']]); rrect(c, 214, 55, 298, 290, 14); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1.5; c.stroke();
  [[235, 70], [490, 70], [240, 326], [488, 326]].forEach(([x, y]) => screw(c, x, y, 10));
  c.fillStyle = '#121212'; c.beginPath(); c.arc(...CRT, TUBE + 10, 0, 2 * Math.PI); c.fill();
  const face = c.createRadialGradient(CRT[0] - 30, CRT[1] - 40, 10, CRT[0], CRT[1], TUBE);
  face.addColorStop(0, '#2f7a2c'); face.addColorStop(.75, '#1b5419'); face.addColorStop(1, '#0c2a0b');
  c.fillStyle = face; c.beginPath(); c.arc(...CRT, TUBE, 0, 2 * Math.PI); c.fill();
  c.save(); c.beginPath(); c.arc(...CRT, TUBE, 0, 2 * Math.PI); c.clip();
  graticule(c, SCREEN, 10, 6, 'rgba(150,255,140,.22)', 1);
  c.restore();

  // controls under the tube
  [['INTENSITY', 255, .2], ['FOCUS', 312, -.3], ['ASTIGMATISM', 368, .6], ['SCALE ILLUM', 425, -.8], ['TRACE SEP.', 480, 0]].forEach(([name, x, turn]) => small(c, x, 386, name, turn));

  // time base A
  box(c, 518, 38, 772, 312, 'TIME BASE A');
  label(c, 'TRIGGERING LEVEL', 578, 60, 7.5, INK); label(c, '−    0    +', 578, 70, 7, INK);
  knob(c, 578, 103, 30, { body: BLACK, ridges: 28, skirt: { r: 34, colors: ['#3e3e40', '#0e0e0f'] }, pointer: { color: '#eee', from: 10, to: 30, width: 3 } });
  label(c, 'PULL FOR X10 RANGE INCREASE', 578, 147, 5, INK);
  label(c, 'TRIGGERING', 700, 52, 7.5, INK, { weight: 800 });
  sliders(c, 655, 105, [['MODE', .2], ['SLOPE', .6], ['COUPLING', 0], ['SOURCE', 0]]);
  ['AUTO', 'STABILITY', 'TRIG'].forEach((t, i) => label(c, t, 640, 85 + i * 12, 5.5, INK, { align: 'right' }));
  label(c, 'DC', 718, 148, 6, INK); label(c, 'EXT', 752, 140, 6, INK);
  timeCm(c, 575, 243, 'TIME/CM');
  box(c, 637, 160, 772, 312, 'HORIZONTAL DISPLAY', 8.5);
  label(c, 'B', 708, 205, 9, INK, { weight: 800 }); label(c, 'A', 685, 210, 9, INK, { weight: 800 }); label(c, 'ALT', 708, 214, 6, INK);
  lamp(c, 660, 194, 3, '#7a2a1c'); label(c, 'READY', 708, 186, 5.5, INK); lamp(c, 720, 196, 3, '#ff5a2a');
  knob(c, 708, 252, 28, { body: BLACK, ridges: 26, skirt: { r: 32, colors: ['#3e3e40', '#0e0e0f'] }, cap: { r: 15, colors: RED }, pointer: { color: '#eee', from: 25, to: 32, width: 3 }, turn: -.9 });
  label(c, 'SWEEP MAGNIFIER', 655, 296, 5.5, '#c0262e'); label(c, 'X1    X10', 708, 298, 6, INK);
  label(c, 'DLY\'D', 752, 278, 6, INK);

  // right edge: inputs
  c.fillStyle = '#b8b6ae'; c.beginPath(); c.arc(792, 52, 14, 0, 2 * Math.PI); c.fill();
  label(c, 'TEK', 792, 52, 7, INK, { weight: 800, style: 'italic' });
  label(c, 'TRIGGER', 795, 85, 7, INK); label(c, 'INPUT', 795, 94, 7, INK);
  bnc(c, 792, 114, 13);
  label(c, 'NORM', 790, 140, 5.5, INK);
  c.fillStyle = '#2a2a2b'; rrect(c, 787, 148, 8, 40, 3); c.fill(); c.fillStyle = '#111'; rrect(c, 784, 148, 14, 14, 3); c.fill();
  label(c, 'SINGLE', 790, 198, 5.5, INK); label(c, 'SWEEP', 790, 206, 5.5, INK); label(c, 'RESET', 790, 222, 5.5, INK);
  label(c, 'VAR 10-1', 790, 245, 6, INK); knob(c, 788, 260, 11, { body: BLACK });
  label(c, 'HORIZ', 790, 285, 6, INK); label(c, 'INPUT', 790, 293, 6, INK);
  [[790, 316], [790, 350]].forEach(([x, y]) => { c.fillStyle = '#121212'; c.beginPath(); c.arc(x, y, 10, 0, 2 * Math.PI); c.fill(); c.fillStyle = '#3a3a3a'; c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fill(); });

  // top of time base B, cut by the lower edge of the view
  box(c, 518, 322, 772, 700, 'MAIN TIME BASE (B)');
  label(c, 'TRIGGERING LEVEL', 573, 345, 7.5, INK);
  knob(c, 573, 393, 30, { body: BLACK, ridges: 28, skirt: { r: 34, colors: ['#3e3e40', '#0e0e0f'] }, pointer: { color: '#eee', from: 10, to: 30, width: 3 }, turn: .3 });
  label(c, 'TRIGGERING', 700, 337, 7.5, INK, { weight: 800 });
  sliders(c, 655, 392, [['MODE', .1], ['SLOPE', .5], ['COUPLING', .2], ['SOURCE', .4]]);
  label(c, 'TRIGGER', 790, 378, 6, INK); label(c, 'INPUT', 790, 386, 6, INK); bnc(c, 790, 405, 11);
}

function paintGlass(c) {
  const g = c.createRadialGradient(CRT[0] - 50, CRT[1] - 60, 5, CRT[0] - 30, CRT[1] - 40, TUBE * 1.1);
  g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(.5, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(...CRT, TUBE, 0, 2 * Math.PI); c.fill();
}

export default {
  name: 'Tektronix 547',
  order: 121,
  view: VIEW,
  motion: { type: 'bars', stiffness: 1100 },
  setup() {
    return { panel: layer(VIEW, 2, paintPanel), glass: layer(VIEW, 2, paintGlass) };
  },
  draw(c, { wave }, { panel, glass }) {
    c.fillStyle = '#4b5560'; c.fillRect(-9000, -9000, 18000, 18000);
    c.fillStyle = PANEL; c.fillRect(200, 400, 630, 9000);      // the panel goes on below the view, on tall screens
    drawLayer(c, panel, VIEW);
    c.save();
    c.beginPath(); c.arc(...CRT, TUBE, 0, 2 * Math.PI); c.clip();
    drawTraces(c, wave, { screen: SCREEN, ys: [CRT[1] - 1.5 * DIV, CRT[1] + 1.5 * DIV], volts: DIV, glow: GLOW });
    c.restore();
    drawLayer(c, glass, VIEW);
  }
};
