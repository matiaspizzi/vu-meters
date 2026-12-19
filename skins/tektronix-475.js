import { drawLayer, layer, lin, rrect } from './_kit/index.js';
import { bnc, dial, drawTraces, graticule, knob, label, lamp, screw } from './_scope.js';

// Tektronix 475 portable oscilloscope (1972). Coordinates are those of a straight front photo, 980 units wide.
// Channel 1 (left) is the upper trace and channel 2 (right) the lower one, as with VERT MODE on ALT.
const VIEW = { x: 22, y: 135, width: 980, height: 500 };
const SCREEN = { x0: 303, y0: 196, x1: 660, y1: 485 };
const DIV_Y = (SCREEN.y1 - SCREEN.y0) / 8;
const PANEL = '#c6c0b3', INK = '#2a2826';
const GLOW = [[9, 'rgba(90,255,230,.10)'], [4, 'rgba(150,255,240,.35)'], [1.6, '#f2fffd']];

const SKIRT = { colors: ['rgba(245,244,238,.95)', 'rgba(170,168,160,.95)'] };
const RED = ['#e0404a', '#8e1018'];

function volts(c, x, y, ch) {
  label(c, 'VOLTS/DIV', x, y - 70, 11, INK);
  dial(c, x, y, 54, ['5', '2', '1', '.5', '.2', '.1', '50', '20', '10', '5', '2'], -2.4, 2.4, { size: 9, color: INK });
  knob(c, x, y, 26, { body: ['#3c3d3e', '#101112'], ridges: 24, skirt: { r: 42, ...SKIRT }, cap: { r: 15, colors: RED }, pointer: { color: '#f4f4f0', from: 30, to: 41, width: 3 }, turn: -.9 + ch * .5 });
  label(c, 'VAR', x, y, 8, '#fff');
  label(c, 'AC', x - 34, y + 52, 9, INK); label(c, 'GND', x, y + 60, 9, INK); label(c, 'DC', x + 34, y + 52, 9, INK);
}

function buttons(c, x, y0, names, step) {
  c.fillStyle = '#3b3934'; rrect(c, x - 16, y0 - 16, 32, step * (names.length - 1) + 32, 3); c.fill();
  names.forEach((name, i) => {
    const y = y0 + i * step;
    c.fillStyle = lin(c, x, y - 11, x, y + 11, [[0, '#f1ebd6'], [1, '#c9c0a2']]); rrect(c, x - 12, y - 11, 24, 22, 2); c.fill();
    label(c, name, x, y, 6.5, INK, { weight: 700 });
  });
}

function lever(c, x, y, h, at) {
  c.fillStyle = '#4a4843'; rrect(c, x - 6, y - h / 2, 12, h, 5); c.fill();
  c.fillStyle = lin(c, x - 9, 0, x + 9, 0, [[0, '#f2f2ec'], [1, '#8f8f88']]); rrect(c, x - 9, y - h / 2 + at * (h - 20), 18, 20, 4); c.fill();
}

function paintPanel(c) {
  c.fillStyle = '#5c5a55'; c.fillRect(-9000, -9000, 18000, 18000);
  c.fillStyle = lin(c, 0, 135, 0, 632, [[0, '#d4cec1'], [1, '#b9b3a6']]); rrect(c, 22, 135, 978, 497, 14); c.fill();
  c.strokeStyle = '#8a857a'; c.lineWidth = 4; c.stroke();
  c.fillStyle = PANEL; c.fillRect(30, 143, 962, 481);

  // left: vertical section
  c.strokeStyle = '#8e897d'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(30, 372); c.lineTo(110, 372); c.moveTo(243, 160); c.lineTo(243, 560); c.stroke();
  label(c, '475', 182, 160, 24, INK, { weight: 800, style: 'italic' });
  label(c, 'OSCILLOSCOPE', 182, 177, 12, INK, { weight: 700 });
  label(c, 'TEK', 140, 160, 10, INK, { weight: 800, style: 'italic' });
  [['CH 1', 210, 265], ['CH 2', 435, 488]].forEach(([name, y, vy], ch) => {
    label(c, 'POSITION', 68, y - 43, 8, INK);
    knob(c, 68, y - 20, 14, { body: ['#55565a', '#16171a'], ridges: 18, pointer: { color: '#ddd', from: 3, to: 12, width: 2 }, turn: .3 });
    label(c, name, 68, y + 30, 13, INK, { weight: 800 });
    volts(c, 152, vy, ch);
    bnc(c, 75, vy + 75, 20);
    label(c, '1MΩ 20pF', 75, vy + 103, 7, INK);
  });
  c.fillStyle = 'rgba(0,0,0,.06)'; c.strokeStyle = INK; c.lineWidth = 1.5; rrect(c, 113, 343, 84, 54, 3); c.fill(); c.stroke();
  label(c, '100 or 20MHz BW', 155, 352, 7.5, INK); label(c, 'VERT', 178, 372, 9, INK, { weight: 800 }); label(c, 'MODE', 178, 385, 9, INK, { weight: 800 });
  c.fillStyle = '#ece6d2'; rrect(c, 120, 361, 36, 30, 2); c.fill(); label(c, 'TRIG', 138, 371, 6.5, INK); label(c, 'VIEW', 138, 381, 6.5, INK);
  buttons(c, 226, 298, ['CH 1', 'ALT', 'ADD', 'CHOP', 'CH 2'], 38);
  [['INVERT', 132], ['BEAM', 180]].forEach(([name, x]) => {
    c.fillStyle = lin(c, x, 572, x, 598, [[0, '#f1ebd6'], [1, '#c9c0a2']]); rrect(c, x - 16, 572, 32, 26, 2); c.fill();
    label(c, name, x, 585, 6.5, INK, { weight: 700 });
  });

  // centre: CRT bezel
  c.fillStyle = 'rgba(0,0,0,.2)'; rrect(c, 250, 150, 474, 406, 12); c.fill();
  c.fillStyle = lin(c, 0, 146, 0, 550, [[0, '#ece8de'], [1, '#d6d0c3']]); rrect(c, 246, 146, 472, 404, 12); c.fill();
  c.fillStyle = lin(c, 0, 170, 0, 520, [[0, '#cfc9bb'], [1, '#e8e3d7']]); rrect(c, 272, 168, 420, 354, 8); c.fill();
  c.fillStyle = '#26282a'; rrect(c, 290, 184, 383, 314, 6); c.fill();
  const glow = c.createRadialGradient(482, 330, 20, 482, 340, 260);
  glow.addColorStop(0, '#1b6670'); glow.addColorStop(1, '#0b3238');
  c.fillStyle = glow; c.fillRect(SCREEN.x0 - 4, SCREEN.y0 - 4, SCREEN.x1 - SCREEN.x0 + 8, SCREEN.y1 - SCREEN.y0 + 8);
  graticule(c, SCREEN, 10, 8, 'rgba(170,235,240,.42)', 1.2);
  label(c, '100', SCREEN.x0 + 8, SCREEN.y0 + 2 * DIV_Y - 7, 7, 'rgba(170,235,240,.6)', { align: 'left' });
  label(c, '0%', SCREEN.x0 + 8, SCREEN.y0 + 7 * DIV_Y - 7, 7, 'rgba(170,235,240,.6)', { align: 'left' });
  [[265, 163], [700, 163], [265, 532], [700, 532]].forEach(([x, y]) => screw(c, x, y, 8));

  // under the screen
  [['INTENSITY', 258], ['FOCUS', 336], ['SCALE ILLUM', 412]].forEach(([name, x], i) => {
    knob(c, x, 586, 16, { body: ['#4a4b4e', '#121315'], ridges: 20, pointer: { color: '#e8e8e8', from: 4, to: 14, width: 2.4 }, turn: -.5 + i * .6 });
    label(c, name, x + 14, 608, 8, INK);
  });
  [['ASTIG', 462], ['TRACE ROTATION', 505]].forEach(([name, x]) => {
    c.fillStyle = '#3a3936'; c.beginPath(); c.arc(x, 580, 7, 0, 2 * Math.PI); c.fill();
    label(c, name, x, 600, 7, INK);
  });
  c.fillStyle = lin(c, 556, 568, 556, 592, [[0, '#f1ebd6'], [1, '#c9c0a2']]); rrect(c, 541, 568, 30, 24, 2); c.fill(); label(c, 'X10', 556, 576, 6.5, INK); label(c, 'MAG', 556, 585, 6.5, INK);
  knob(c, 628, 594, 20, { body: ['#e6e3d8', '#8b877c'], ridges: 30, cap: { r: 9, colors: ['#3b3a37', '#111'] } });
  label(c, 'POSITION', 628, 621, 8, INK);
  c.fillStyle = '#2c2b28'; rrect(c, 698, 567, 92, 30, 15); c.fill();
  c.fillStyle = '#d7d2c4'; rrect(c, 712, 576, 64, 12, 6); c.fill();
  label(c, 'CALIBRATOR', 744, 556, 8, INK);

  // right: horizontal and triggering
  c.strokeStyle = '#8e897d'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(722, 160); c.lineTo(722, 560); c.moveTo(905, 160); c.lineTo(905, 600); c.stroke();
  label(c, 'DELAY TIME POSITION', 770, 155, 7.5, INK);
  knob(c, 770, 205, 40, { body: ['#f6f6f2', '#b9b8b2'], ridges: 50, skirt: { r: 44, colors: ['#d6d5cf', '#8e8d88'] }, cap: { r: 20, colors: ['#fafaf7', '#d2d1cb'] } });
  dial(c, 770, 205, 30, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], -2.7, 2.7, { size: 5.5, color: '#555', ticks: false });
  label(c, 'COUPLING', 845, 155, 7.5, INK); label(c, 'SOURCE', 888, 155, 7.5, INK);
  lever(c, 845, 210, 70, .2); lever(c, 888, 210, 70, .5);
  ['AC', 'LF REJ', 'HF REJ', 'DC'].forEach((t, i) => label(c, t, 832, 186 + i * 16, 6, INK, { align: 'right' }));
  ['NORM', 'CH 1', 'CH 2', 'EXT'].forEach((t, i) => label(c, t, 868, 186 + i * 16, 6, INK, { align: 'right' }));
  label(c, 'A AND B', 823, 256, 7.5, INK); label(c, 'TIME/DIV', 823, 266, 10, INK, { weight: 800 }); label(c, 'AND DELAY TIME', 823, 276, 7.5, INK);
  dial(c, 823, 352, 62, ['.5', '1', '2', '5', '10', '20', '50', '.1', '.2', '.5', '1', '2', '5'], -2.6, 2.6, { size: 7.5, color: INK });
  knob(c, 823, 352, 34, { body: ['#3d3e40', '#0f1011'], ridges: 30, skirt: { r: 54, ...SKIRT }, cap: { r: 17, colors: RED }, pointer: { color: '#f4f4f0', from: 38, to: 52, width: 3.5 }, turn: .35 });
  label(c, 'VAR', 823, 352, 8, '#fff');
  label(c, 'X10 MAG', 744, 270, 6.5, INK); lamp(c, 744, 284, 4, '#6b2a1c');
  label(c, 'READY', 892, 406, 6.5, INK); lamp(c, 892, 420, 4, '#3f2a20'); lamp(c, 892, 450, 5, '#ff7a3a');
  c.fillStyle = INK; rrect(c, 722, 372, 32, 160, 3); c.fill();
  label(c, 'HORIZ', 740, 380, 6.5, '#e8e3d7'); label(c, 'DISPLAY', 740, 389, 6.5, '#e8e3d7');
  buttons(c, 740, 412, ['A', 'MIX', 'A INT', 'B DLY'], 38);
  label(c, 'TRIG', 796, 420, 7.5, INK); label(c, 'MODE', 796, 430, 7.5, INK);
  buttons(c, 796, 456, ['AUTO', 'NORM', 'SINGL'], 40);
  label(c, 'COUPLING', 845, 425, 7.5, INK); label(c, 'SOURCE', 888, 425, 7.5, INK);
  lever(c, 845, 478, 70, .1); lever(c, 888, 478, 70, .3);
  label(c, 'A TRIG HOLDOFF', 852, 563, 7.5, INK);
  knob(c, 852, 592, 16, { body: ['#4a4b4e', '#121315'], ridges: 20, pointer: { color: '#e8e8e8', from: 4, to: 14, width: 2.4 }, turn: -1 });
  c.fillStyle = '#d8c98e'; c.fillRect(870, 598, 60, 16); label(c, '711177', 900, 606, 10, INK, { weight: 700, family: '"Courier New",monospace' });
  [['B DLY\'D TRIGGER', 145], ['A TRIGGER', 420]].forEach(([name, y]) => {
    label(c, name, 952, y + 10, 8, INK, { weight: 800 });
    label(c, 'LEVEL', 952, y + 28, 7.5, INK);
    knob(c, 955, y + 65, 22, { body: ['#ece9df', '#8c8a82'], ridges: 28, cap: { r: 11, colors: ['#f4f1e6', '#c0bdb2'] }, pointer: { color: INK, from: 2, to: 11, width: 3 }, turn: .4 });
    bnc(c, 955, y + 155, 20);
  });
  label(c, 'POWER', 950, 365, 8, INK, { weight: 800 });
  knob(c, 950, 385, 14, { body: ['#f2efe4', '#b2ae9f'], cap: { r: 9, colors: ['#ffffff', '#d6d2c4'] } });
}

export default {
  name: 'Tektronix 475',
  order: 120,
  view: VIEW,
  motion: { type: 'bars', stiffness: 1100 },
  setup() {
    return { panel: layer(VIEW, 2, paintPanel) };
  },
  draw(c, { wave }, { panel }) {
    c.fillStyle = '#5c5a55'; c.fillRect(-9000, -9000, 18000, 18000);
    drawLayer(c, panel, VIEW);
    c.save();
    c.beginPath(); c.rect(SCREEN.x0 - 4, SCREEN.y0 - 4, SCREEN.x1 - SCREEN.x0 + 8, SCREEN.y1 - SCREEN.y0 + 8); c.clip();
    drawTraces(c, wave, { screen: SCREEN, ys: [SCREEN.y0 + 2 * DIV_Y, SCREEN.y0 + 6 * DIV_Y], volts: 2 * DIV_Y, glow: GLOW });
    c.restore();
  }
};
