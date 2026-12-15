import { drawLayer, drawNeedle, grainTile, layer, lin } from './_kit/index.js';

// Coordenadas de una foto frontal ampliada. Escala roja retroiluminada sobre fondo negro, detrás de un frente de acrílico.
const VIEW = { x: -93.5, y: -129, width: 3260, height: 930 };   // encuadre
const S = 1.15;                                               // resolución del fondo
const DX = [0, 1564];                                         // origen de cada vúmetro
const WX0 = 52, WX1 = 1457, WY0 = 20, WY1 = 594;              // ventana
const PX = 774, PY = 705, LEN = 511;                          // pivote bajo la ventana; largo fijo
const TAN = [[-70, -1.215], [-60, -1.175], [-53, -1.14], [-50, -1.03], [-43, -.811], [-40, -.692], [-33, -.406], [-30, -.311], [-23, -.124], [-20, -.049], [-13, .16], [-10, .28], [-3, .577], [0, .747], [3, 1.005], [4.8, 1.18], [6, 1.21]];
const WMAJ = [-1.14, -.811, -.406, -.124, .16, .579, .749, 1.008, 1.181];
const WMIN = [-1.03, -.945, -.889, -.845, -.69, -.55, -.496, -.444, -.31, -.228, -.193, -.158, -.045, .052, .093, .137, .284, .376, .453, .509, .685, .896, 1.113];
const DMAJ = [-1.194, -1.03, -.692, -.311, -.049, .28, .575, .745, 1], DMIN = [-1.142, -.948, -.815, -.554, -.403, -.231, -.126, .049, .157, .375, 1.175];
const WL = [['0.001', 195.5], ['0.01', 362.5], ['0.1', 570.5], ['1', 710], ['10', 855.5], ['100', 1066], ['200', 1154.5], ['400', 1281.5], ['600', 1373.5]];
const DL = [['∞', 349], ['–50', 408], ['–40', 527], ['–30', 663], ['–20', 755], ['–10', 871], ['–3', 975], ['0', 1039], ['+3', 1125]];
const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif';

// toda la serigrafía luminosa en una pasada, para poder repetirla como brillo, núcleo y reflejo
function print(c, side, col, grow, ink = col) {             // ink: color del texto, si difiere del de las marcas
  c.strokeStyle = col; c.fillStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const ray = (t, ya, yb, w) => { c.lineWidth = w + grow; c.beginPath(); c.moveTo(PX + t * (PY - ya), ya); c.lineTo(PX + t * (PY - yb), yb); c.stroke(); };
  const txt = (s, x, base, size, k = 1.14, w = 700) => { c.save(); c.translate(x, base); c.scale(k, 1); c.font = `${w} ${size}px ${FONT}`; c.letterSpacing = '.4px'; if (grow > 0) { c.lineWidth = grow; c.strokeText(s, 0, 0); } c.fillText(s, 0, 0); c.restore(); };
  WMAJ.forEach(t => ray(t, 229, 317, 4.6)); WMIN.forEach(t => ray(t, 262, 317, 2.6));
  DMAJ.forEach((t, i) => ray(t, 373, 387, i ? 4.6 : 8)); DMIN.forEach(t => ray(t, 373, 387, 2.4));
  WL.forEach(([s, x]) => txt(s, x, 212, 35.5)); DL.forEach(([s, x]) => txt(s, x, 360, 24.5, 1.16));
  txt('POWER/WATTS 8Ω', 770, 131, 35.5, 1.2, 500); txt('dB', 771, 447, 36, 1.12, 500); txt(side, 771, 496, 35.5, 1.12, 500);
}

function panel(c, x, w) {                                      // frente: se dibuja también fuera del encuadre para llenar la pantalla
  const band = (y0, y1, stops) => { c.fillStyle = lin(c, 0, y0, 0, y1, stops); c.fillRect(x, y0, w, y1 - y0); };
  band(-4000, -84, [[0, '#0d0c0b'], [.9, '#131210'], [.985, '#1d1b18'], [1, '#26231f']]);
  band(-84, -57, [[0, '#000'], [.7, '#060505'], [1, '#0d0b09']]);
  band(-37, 612, [[0, '#050505'], [.06, '#0f0e0d'], [.5, '#131211'], [1, '#0c0b0a']]);
  band(612, 715, [[0, '#15120f'], [.05, '#2b2622'], [.6, '#3a332d'], [1, '#443b33']]);
  band(731, 752, [[0, '#050404'], [.5, '#0b0a09'], [1, '#2e2a25']]);
  band(752, 5000, [[0, '#1b1917'], [.015, '#141311'], [.06, '#0f0e0d'], [1, '#080807']]);
}
function brass(c, y0, y1, a) {                                 // canto pulido del acrílico: toma la luz de los vúmetros
  c.fillStyle = lin(c, 0, y0, 0, y1, [[0, `rgba(226,206,166,${a})`], [.16, `rgba(150,124,84,${a})`], [.55, `rgba(176,148,100,${a})`], [.9, `rgba(206,180,132,${a})`], [1, `rgba(90,72,48,${a})`]]);
}

function paintPlate(q) {
  // luz tenue que los vúmetros dejan sobre el panel y la repisa
  DX.forEach(dx => {
    const x = dx + 755;
    [[300, 900, .5, .055], [640, 1150, .13, .17]].forEach(([y, r, sy, a]) => {
      q.save(); q.beginPath(); q.rect(VIEW.x, y > 600 ? 612 : -37, VIEW.width, y > 600 ? 103 : 649); q.clip(); q.translate(x, y); q.scale(1, sy);
      const g = q.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,74,34,${a})`); g.addColorStop(.5, `rgba(220,60,30,${a * .42})`); g.addColorStop(1, 'rgba(200,50,30,0)');
      q.fillStyle = g; q.fillRect(-r, -r, 2 * r, 2 * r); q.restore();
    });
  });
  DX.forEach((dx, i) => {
    q.save(); q.translate(dx, 0);
    const w = WX1 - WX0, h = WY1 - WY0;
    q.fillStyle = lin(q, 0, WY0, 0, WY1, [[0, '#030303'], [.4, '#080706'], [1, '#0a0807']]); q.fillRect(WX0, WY0, w, h + 14);
    q.save(); q.beginPath(); q.rect(WX0, WY0, w, h); q.clip();
    // pared interior: la ventana tiene profundidad
    [[WX0, 1], [WX1, -1]].forEach(([x, d]) => { q.fillStyle = lin(q, x, 0, x + d * 62, 0, [[0, 'rgba(58,36,26,.55)'], [.5, 'rgba(34,21,16,.5)'], [.94, 'rgba(20,12,9,.5)'], [.95, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); q.fillRect(d > 0 ? x : x - 62, WY0, 62, h); });
    q.fillStyle = lin(q, 0, WY0, 0, WY0 + 34, [[0, 'rgba(40,24,18,.6)'], [.85, 'rgba(12,8,6,.5)'], [1, 'rgba(0,0,0,0)']]); q.fillRect(WX0, WY0, w, 34);
    // halo rojo en el fondo, reflejo fantasma en el vidrio, y la escala: borde rojo con núcleo naranja
    q.save(); q.translate(770, 300); q.scale(1, .34); const g = q.createRadialGradient(0, 0, 0, 0, 0, 700); g.addColorStop(0, 'rgba(255,50,22,.15)'); g.addColorStop(.6, 'rgba(220,36,20,.06)'); g.addColorStop(1, 'rgba(200,30,20,0)'); q.fillStyle = g; q.fillRect(-720, -900, 1440, 1800); q.restore();
    const side = i ? 'RIGHT' : 'LEFT';
    q.save(); q.globalAlpha = .07; q.translate(7, -13); print(q, side, '#ff3a22', 0); q.restore();
    q.save(); q.shadowColor = 'rgba(255,34,12,.5)'; q.shadowBlur = 16; print(q, side, '#e8301a', 1.8); q.restore();
    print(q, side, '#ff3418', 1.2); print(q, side, '#ff8238', -1.6, '#ff5f2c');
    // reja iluminada de abajo
    for (let k = 0; k < 162; k++) {
      const x = 139 + k * 7.69, u = (x - 139) / 1238, dim = 1 - .55 * Math.exp(-(((u - .55) / .07) ** 2));
      q.fillStyle = `rgba(${226 - 22 * u | 0},${146 + 18 * u | 0},${132 - 30 * u | 0},${.82 * dim})`; q.fillRect(x, 535, 4.5, 22);
      q.fillStyle = `rgba(255,214,180,${.28 * dim})`; q.fillRect(x, 535, 4.5, 2.2);
    }
    [566, 575, 583].forEach((y, k) => { q.fillStyle = `rgba(150,108,84,${.16 + k * .05})`; q.fillRect(WX0 + 8 + k * 3, y, w - 16 - k * 6, 2); });
    q.restore();
    // cantos del acrílico
    q.strokeStyle = 'rgba(120,78,58,.55)'; q.lineWidth = 2; q.strokeRect(WX0, WY0, w, h);
    q.fillStyle = lin(q, WX0, 0, WX1, 0, [[0, 'rgba(200,150,120,.25)'], [.07, 'rgba(246,206,170,.95)'], [.5, 'rgba(255,222,188,1)'], [.93, 'rgba(246,206,170,.95)'], [1, 'rgba(200,150,120,.25)']]); q.fillRect(WX0, WY1 - 2, w, 3.4);
    [WX0, WX1].forEach(x => { const y = 200; q.fillStyle = lin(q, 0, y - 70, 0, y + 110, [[0, 'rgba(255,60,30,0)'], [.45, 'rgba(255,66,34,.75)'], [1, 'rgba(255,60,30,0)']]); q.fillRect(x - 1.6, y - 70, 3.2, 180); });
    q.restore();
  });
  // indicadores de la repisa
  [['PROTECTION', 1159.5, 0], ['STEREO', 1531.5, 1], ['MONO', 1905.5, 0]].forEach(([s, x, on]) => {
    q.save(); q.fillStyle = '#070605'; q.fillRect(x - 129, 636, 258, 13);
    if (on) { q.shadowColor = 'rgba(30,255,70,.8)'; q.shadowBlur = 26; q.fillStyle = lin(q, 0, 638, 0, 648, [[0, '#7dff7a'], [.4, '#1dea2c'], [1, '#12c522']]); } else q.fillStyle = lin(q, 0, 638, 0, 647, [[0, '#8d8378'], [.3, '#5d554d'], [1, '#3c3630']]);
    q.fillRect(x - 127, 638, 254, 9); q.restore();
    q.fillStyle = '#c9bfb2'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.save(); q.translate(x, 680); q.scale(1.22, 1); q.font = `500 17.5px ${FONT}`; q.letterSpacing = '.5px'; q.fillText(s, 0, 0); q.restore();
  });
}

const NEEDLE = { scale: TAN, pivot: [PX, PY], length: LEN, width: 4.4, color: [[0, '#fff0d8'], [.3, '#f3dcbc'], [1, '#dcbd98']], clip: { x0: WX0, y0: WY0, x1: WX1, y1: WY1 - 1 } };

export default {
  name: 'Sony TA-N77ES',
  order: 50,
  view: VIEW,
  motion: { type: 'needle', stiffness: 320 },
  setup() {
    return {
      grain: grainTile(384, () => { const v = Math.random() < .5 ? 255 : 0; return [v, v * .93, v * .85, Math.random() * (v ? 13 : 34)]; }),
      plate: layer(VIEW, S, paintPlate)
    };
  },
  draw(c, { db }, { grain, plate }) {
    const X = -9000, W = 21000;
    panel(c, X, W);
    c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(X, -4000, W, 3916); c.fillRect(X, -37, W, 5000);
    brass(c, -57, -37, 1); c.fillRect(X, -57, W, 20); brass(c, 715, 731, .95); c.fillRect(X, 715, W, 16);
    c.fillStyle = 'rgba(30,18,14,.38)'; c.fillRect(WX1, -57, 159, 20);                                    // entre las dos ventanas llega menos luz
    c.fillStyle = lin(c, -700, 0, 3773, 0, [[0, 'rgba(0,0,0,.72)'], [.2, 'rgba(0,0,0,.12)'], [.5, 'rgba(0,0,0,0)'], [.8, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.72)']]); c.fillRect(X, -57, W, 20); c.fillRect(X, 715, W, 16);
    drawLayer(c, plate, VIEW);
    DX.forEach((dx, i) => { c.save(); c.translate(dx, 0); drawNeedle(c, NEEDLE, db[i]); c.restore(); });
    // reflejo tenue del ambiente en el acrílico
    c.save(); c.beginPath(); c.rect(X, -37, W, 752); c.clip();
    c.beginPath(); c.moveTo(700, -37); c.lineTo(1500, -37); c.lineTo(1120, 715); c.lineTo(320, 715); c.closePath();
    c.fillStyle = lin(c, 700, -37, 1337, 285, [[0, 'rgba(255,240,225,0)'], [.5, 'rgba(255,240,225,.03)'], [1, 'rgba(255,240,225,0)']]); c.fill(); c.restore();
  }
};
