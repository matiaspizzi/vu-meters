import { drawLayer, layer, lin, rrect } from './_kit/index.js';
import { bnc, dial, drawTraces, graticule, knob, label, lamp } from './_scope.js';

// Hewlett-Packard 180A oscilloscope (1966) with its plug-ins: a 1801A dual-channel amplifier and a 1821A time base.
// Coordinates are those of a straight front photo, about 700 units wide. Channel A (left) is the upper trace.
const VIEW = { x: 100, y: 8, width: 740, height: 944 };
const SCREEN = { x0: 293, y0: 86, x1: 653, y1: 374 };      // 10 × 8 divisions of 36 units
const DIV = 36;
const PANEL = '#aeafa9', INK = '#1e1f1d', WHITE = '#f1f1ec';
const GLOW = [[10, 'rgba(110,255,120,.11)'], [4.4, 'rgba(160,255,160,.38)'], [1.8, '#efffe9']];
const SILVER = ['#f4f4f0', '#9d9d97'], BLACK = ['#3c3c3e', '#0c0c0d'];

const silver = (c, x, y, r, turn, cap) => knob(c, x, y, r, { body: SILVER, ridges: 0, cap, pointer: { color: INK, from: r * .3, to: r * .9, width: r * .14 }, turn });

function engraved(c, x0, y0, x1, y1) {
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x0, y0, x1 - x0, 2);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0, y0 + 2, x1 - x0, 1);
}

function volts(c, x, y, turn) {
  dial(c, x, y, 48, ['20', '10', '5', '2', '1', '.5', '.2', '.1', '50', '20', '10', '5'], -2.5, 2.5, { size: 9, color: INK });
  knob(c, x, y, 22, { body: BLACK, skirt: { r: 34, colors: ['#f6f6f2', '#a4a49e'] }, pointer: { color: WHITE, from: 4, to: 20, width: 6 }, turn });
}

function paintPanel(c) {
  c.fillStyle = '#3c3d3b'; c.fillRect(-9000, -9000, 18000, 18000);

  // mainframe
  c.fillStyle = '#7d7e79'; rrect(c, 112, 12, 716, 912, 8); c.fill();
  c.fillStyle = lin(c, 0, 18, 0, 462, [[0, '#b9bab4'], [1, '#a6a7a1']]); c.fillRect(124, 18, 696, 444);
  engraved(c, 124, 18, 820, 0);
  c.fillStyle = '#5c5d59'; c.fillRect(124, 462, 696, 20);
  [[240, 466], [700, 466]].forEach(([x, y]) => { c.fillStyle = '#d6d6d0'; c.fillRect(x, y, 30, 6); });

  // CRT bezel
  c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, 238, 58, 482, 358, 22); c.fill();
  c.fillStyle = lin(c, 0, 52, 0, 408, [[0, '#2c2c2c'], [1, '#121212']]); rrect(c, 234, 52, 478, 356, 22); c.fill();
  c.fillStyle = '#0b0b0b'; rrect(c, 264, 78, 418, 304, 10); c.fill();
  const face = c.createRadialGradient(473, 220, 20, 473, 230, 260);
  face.addColorStop(0, '#26362b'); face.addColorStop(1, '#141c17');
  c.fillStyle = face; rrect(c, 270, 82, 406, 296, 8); c.fill();
  graticule(c, SCREEN, 10, 8, 'rgba(205,215,195,.36)', 1.3);

  // left column
  [['INTENSITY', 94, -.6], ['FOCUS', 194, .3], ['SCALE', 294, .9]].forEach(([name, y, turn], i) => {
    label(c, name, 182, y - 40, 9, INK, { weight: 700 });
    silver(c, 182, y, 22, turn, i ? null : { r: 12, colors: ['#3a3a3a', '#0e0e0e'] });
  });
  label(c, 'TRACE', 214, 70, 6.5, INK); label(c, 'FIND', 214, 78, 6.5, INK);
  label(c, 'ASTIG', 222, 144, 7, INK); c.fillStyle = '#5a5a56'; c.beginPath(); c.arc(222, 158, 7, 0, 2 * Math.PI); c.fill();
  label(c, 'POWER', 170, 340, 9, INK, { weight: 700 });
  lamp(c, 156, 362, 7, '#46d07a');
  c.fillStyle = lin(c, 198, 350, 212, 376, [[0, '#f2f2ee'], [1, '#8a8a84']]); rrect(c, 198, 350, 14, 26, 4); c.fill();
  label(c, 'CALIBRATOR', 190, 396, 7.5, INK); label(c, '1 kHz  1V', 190, 404, 6, INK);
  [168, 216].forEach(x => { c.fillStyle = lin(c, x, 412, x, 432, [[0, '#e6d29c'], [1, '#8a7642']]); c.beginPath(); c.arc(x, 422, 10, 0, 2 * Math.PI); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x, 422, 3.5, 0, 2 * Math.PI); c.fill(); });

  // right column
  label(c, 'HORIZONTAL', 752, 34, 8, INK, { weight: 700 }); label(c, 'POSITION', 752, 44, 8, INK, { weight: 700 }); label(c, 'FINE', 784, 64, 6, INK);
  silver(c, 752, 98, 24, .4, { r: 11, colors: ['#ffffff', '#c6c6c0'] });
  label(c, 'MAGNIFIER', 752, 152, 8, INK, { weight: 700 }); label(c, 'X1   X5   X10', 752, 164, 6.5, INK);
  silver(c, 752, 194, 21, -.5);
  label(c, 'DISPLAY', 752, 252, 8, INK, { weight: 700 }); label(c, 'INT  EXT', 752, 264, 6.5, INK);
  silver(c, 752, 294, 21, .6);
  label(c, 'AC', 718, 360, 7, INK); label(c, 'DC', 760, 360, 7, INK);
  c.fillStyle = '#2a2a28'; rrect(c, 728, 355, 24, 10, 5); c.fill(); c.fillStyle = WHITE; rrect(c, 730, 352, 10, 16, 3); c.fill();
  label(c, 'EXT INPUT', 758, 388, 7, INK); bnc(c, 758, 418, 17);
  label(c, 'hp', 790, 444, 11, INK, { weight: 800, style: 'italic' }); label(c, '180A', 760, 446, 8, INK, { weight: 700 });

  // plug-in bay
  c.fillStyle = '#6d6e69'; c.fillRect(124, 482, 696, 436);
  [[132, 468], [474, 808]].forEach(([x0, x1]) => {
    c.fillStyle = lin(c, 0, 486, 0, 914, [[0, '#b5b6b0'], [1, '#a2a39d']]); c.fillRect(x0, 486, x1 - x0, 428);
    engraved(c, x0, 486, x1, 0);
  });
  c.fillStyle = '#0e0e0e'; c.fillRect(462, 568, 12, 210);

  // 1801A: dual-channel vertical amplifier
  [['A', 182], ['B', 424]].forEach(([ch, x], i) => {
    label(c, ch, x, 506, 12, INK, { weight: 800 }); label(c, 'POSITION', x, 524, 7.5, INK);
    silver(c, x, 562, 20, i ? -.3 : .5);
    label(c, 'POLARITY', x + (i ? -6 : 6), 612, 7, INK); label(c, '+UP   −UP', x + (i ? -6 : 6), 622, 6, INK);
    c.fillStyle = '#2a2a28'; rrect(c, x - 4, 632, 8, 26, 3); c.fill(); c.fillStyle = WHITE; rrect(c, x - 6, 632, 12, 12, 3); c.fill();
    label(c, 'CAL', x + (i ? -36 : 36), 668, 6.5, INK); c.fillStyle = '#5a5a56'; c.beginPath(); c.arc(x + (i ? -36 : 36), 682, 6, 0, 2 * Math.PI); c.fill();
    volts(c, i ? 388 : 208, 752, i ? .3 : -.6);
    label(c, 'AC   GND   DC', i ? 388 : 208, 818, 7, INK);
    c.fillStyle = '#2a2a28'; rrect(c, (i ? 388 : 208) - 24, 828, 48, 8, 4); c.fill(); c.fillStyle = WHITE; rrect(c, (i ? 388 : 208) - 4, 824, 12, 16, 3); c.fill();
    bnc(c, i ? 392 : 218, 874, 20);
  });
  label(c, 'VOLTS/CM', 298, 686, 10, INK, { weight: 700 });
  [258, 304, 350].forEach((x, i) => { label(c, ['DC BAL', 'GAIN', 'DC BAL'][i], x, 532, 6, INK); c.fillStyle = '#5a5a56'; c.beginPath(); c.arc(x, 548, 6, 0, 2 * Math.PI); c.fill(); });
  label(c, 'DISPLAY', 304, 588, 8, INK, { weight: 700 });
  dial(c, 304, 638, 40, ['A', 'B', 'ALT', 'CHOP', 'A+B'], -1.8, 1.8, { size: 7, color: INK, ticks: false });
  silver(c, 304, 638, 24, -.4, { r: 10, colors: ['#ffffff', '#c6c6c0'] });
  label(c, 'hp  1801A', 300, 900, 8, INK, { weight: 700 });

  // 1821A: time base and delayed generator
  label(c, 'MAIN', 514, 506, 8, INK, { weight: 700 }); lamp(c, 538, 506, 4, '#5a1a14');
  label(c, 'MIXED', 638, 506, 8, '#b4241c', { weight: 700 });
  label(c, 'DELAYED', 750, 506, 8, INK, { weight: 700 }); lamp(c, 722, 506, 4, '#ff5a2a');
  [['VERNIER', 514, 562, .2], ['VERNIER', 754, 562, -.4], ['TRIGGER LEVEL', 514, 704, .6], ['TRIGGER LEVEL', 754, 704, -.1]].forEach(([name, x, y, turn]) => {
    label(c, name, x, y - 30, 7, INK); silver(c, x, y, 18, turn);
  });
  label(c, 'TIME/CM', 638, 520, 10, INK, { weight: 700 });
  dial(c, 638, 598, 66, ['1', '.5', '.2', '.1', '50', '20', '10', '5', '2', '1', '.5', '.2', '.1'], -2.5, 2.5, { size: 8, color: INK });
  knob(c, 638, 598, 38, { body: BLACK, ridges: 34, skirt: { r: 52, colors: ['#f2f2ee', '#9a9a94'] }, cap: { r: 15, colors: ['#ff4b40', '#a0140e'] }, pointer: { color: WHITE, from: 40, to: 50, width: 4 }, turn: .5 });
  label(c, 'INTENS', 754, 604, 6.5, INK); label(c, 'RATIO', 754, 612, 6.5, INK);
  label(c, 'SWEEP MODE', 638, 676, 8, INK, { weight: 700 }); label(c, 'NORM   AUTO   SINGLE', 638, 688, 6.5, INK);
  label(c, 'EXT ÷10  EXT  LINE  INT', 638, 736, 6, INK);
  dial(c, 638, 794, 40, ['AC', 'ACF', 'HF', 'DC'], -1.5, 1.5, { size: 7, color: INK, ticks: false });
  silver(c, 638, 794, 26, .3, { r: 12, colors: ['#ffffff', '#c6c6c0'] });
  [['SLOPE', 514], ['SLOPE', 754]].forEach(([name, x]) => {
    label(c, name, x, 770, 7, INK); label(c, '+   −', x, 780, 6.5, INK);
    c.fillStyle = '#2a2a28'; rrect(c, x - 14, 788, 28, 8, 4); c.fill(); c.fillStyle = WHITE; rrect(c, x - 12, 784, 12, 16, 3); c.fill();
  });
  [['GATE', 544], ['SWEEP', 632], ['EXT TRIG', 724]].forEach(([name, x]) => { label(c, name, x, 846, 6.5, INK); bnc(c, x, 874, 18); });
  label(c, 'hp  1821A', 640, 900, 8, INK, { weight: 700 });

  // feet
  c.fillStyle = '#121212'; [[188, 268], [668, 748]].forEach(([x0, x1]) => { rrect(c, x0, 920, x1 - x0, 24, 4); c.fill(); });
}

export default {
  name: 'Hewlett-Packard 180A',
  order: 122,
  view: VIEW,
  motion: { type: 'bars', stiffness: 1100 },
  setup() {
    return { panel: layer(VIEW, 1.5, paintPanel) };
  },
  draw(c, { wave }, { panel }) {
    c.fillStyle = '#3c3d3b'; c.fillRect(-9000, -9000, 18000, 18000);
    drawLayer(c, panel, VIEW);
    c.save();
    rrect(c, 270, 82, 406, 296, 8); c.clip();
    drawTraces(c, wave, { screen: SCREEN, ys: [SCREEN.y0 + 2 * DIV, SCREEN.y0 + 6 * DIV], volts: 2 * DIV, glow: GLOW });
    c.restore();
  }
};
