import { canvas, clamp, drawLayer, drawNeedle, layer, lin, strokeText, xorshift } from './_kit/index.js';

// Coordenadas en píxeles de la foto frontal de referencia. Cada meter usa coordenadas propias (la foto ampliada ×3).
const VIEW = { x: 161, y: 261, width: 1226, height: 322 };       // encuadre
const S = 3, OX = [225, 863], OY = 310;                       // resolución del fondo y origen de cada meter
const WIN = { x0: 35, x1: 1340, y0: 33, y1: 612 }, FLOOR = 603;  // ventana y línea del piso (coordenadas ×3)
const PX = 695, PY = 762, LEN = 715;                          // pivote escondido bajo la ventana; largo fijo
const TAN = [[-70, -1.215], [-60, -1.194], [-50, -.823], [-40, -.508], [-30, -.188], [-20, .14], [-10, .518], [0, 1.014], [3, 1.18], [6, 1.24]];
const WMIN = [-1.108, -1, -.716, -.642, -.42, -.32, -.087, .01, .254, .36, .653, .805];
const INK = 'rgba(12,38,76,.92)', GOLD = '#cfc7a0';
const LOGO = 'M18 1L7 7L0 16L11 33L14 51L14 191L9 222L26 242L35 239L49 226L42 204L43 55L44 46L57 34L70 36L80 51L81 178L78 226L96 242L101 241L115 226L109 208L109 169L109 46L114 38L123 34L140 38L146 46L147 108L146 204L140 221L141 226L158 242L162 243L180 226L173 200L173 59L175 37L184 28L184 21L162 7L153 5L131 21L123 23L110 18L92 6L83 4L61 21L48 27L42 24L31 5L22 0ZM903 4L881 24L887 51L887 178L884 226L903 241L923 221L916 195L916 143L920 131L938 127L958 134L961 147L960 178L960 204L955 221L956 226L973 241L993 226L990 200L989 134L1000 116L968 100L938 115L925 119L918 116L915 94L916 46L926 24L920 16ZM320 11L307 19L304 24L311 42L312 165L311 204L305 221L307 228L324 243L329 243L346 226L342 200L341 134L343 42L348 24L329 7ZM556 10L540 29L537 68L526 71L523 77L526 82L535 81L540 90L539 200L534 221L543 235L552 241L573 221L568 200L569 90L570 86L584 77L574 71L569 64L568 11L561 8ZM232 54L202 72L198 77L204 99L203 151L200 165L223 187L232 190L259 174L265 169L263 163L259 161L245 164L231 151L230 94L231 86L239 77L245 74L259 78L265 72ZM456 94L425 109L421 109L403 96L383 108L393 134L392 204L388 221L404 239L408 241L415 239L429 221L421 186L421 129L425 124L438 121L456 127L464 134L466 195L464 208L458 221L478 242L484 239L496 226L497 221L493 200L493 134L495 127L504 121L500 114L473 106ZM662 94L605 112L602 116L609 129L607 221L657 247L666 247L684 233L705 224L711 217L709 143L713 121ZM789 98L767 113L754 116L749 121L750 169L767 186L771 187L784 184L811 173L819 178L819 208L815 217L797 208L780 205L749 213L751 221L767 227L785 243L789 246L797 245L819 228L841 223L848 213L849 178L845 169L819 156L789 167L781 165L780 134L783 129L797 134L815 133L833 127L838 121L837 116L819 111ZM638 121L644 119L679 138L681 213L679 219L675 222L637 200Z';
const HELV = '"Helvetica Neue",Helvetica,Arial,sans-serif';

function printScale(c) {
  const ray = (t, ya, yb, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(PX + t * (PY - ya), ya); c.lineTo(PX + t * (PY - yb), yb); c.stroke(); };
  const hl = (x0, x1, y, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };
  c.strokeStyle = INK; c.lineCap = 'butt';
  hl(146, 1240, 300, 6); hl(170, 1219, 323, 6);
  ray(-1.194, 268, 349, 6); ray(1.18, 264, 302, 5); ray(1.18, 321, 349, 5);
  TAN.slice(2, 8).forEach(([, t]) => { ray(t, 270, 300, 5); ray(t, 323, 349, 5); });
  WMIN.forEach(t => ray(t, 280, 300, 3));
  [['.0027', 122, 297], ['.027', 370, 500], ['.27', 557, 648], ['2.7', 722, 815], ['27', 925, 998], ['270', 1128, 1241]].forEach(([s, a, b]) => strokeText(c, s, a, b, 211, 43, 5.2, .76));
  [['-60', 192, 255], ['-50', 322, 385], ['-40', 449, 512], ['-30', 580, 643], ['-20', 714, 776], ['-10', 868, 930], ['0', 1084, 1106]].forEach(([s, a, b]) => strokeText(c, s, a, b, 363, 26, 3.6, .8));
  strokeText(c, 'WATTS', 1008, 1180, 121, 36, 4.2, .74); strokeText(c, 'DECIBELS', 1003, 1183, 405, 28, 3.8, .62);
  strokeText(c, 'POWER OUTPUT', 495, 887, 492, 37, 4.6, .64);
  c.save(); c.translate(1283, 299); c.rotate(-.73); strokeText(c, '540', -38, 38, -14, 28, 3.8, .78); c.restore();
}

// cara translúcida iluminada desde atrás, calculada por píxel: lámparas, caída hacia los bordes y grano del difusor
function face() {
  const w = WIN.x1 - WIN.x0, h = WIN.y1 - WIN.y0, cv = canvas(w, h);
  const q = cv.getContext('2d'), img = q.createImageData(w, h), D = img.data;
  const rnd = xorshift(987654321);
  const COL = [[0, 2, 44, 100], [.25, 3, 84, 170], [.5, 8, 130, 224], [.72, 24, 164, 246], [.88, 62, 190, 254], [1, 112, 212, 255]];
  const FL = FLOOR - WIN.y0;
  for (let j = 0; j < h; j++) {
    const low = j > FL, y = low ? FL - (j - FL) * 5 : j;      // bajo la línea del piso se ve la cara reflejada, más oscura
    for (let i = 0; i < w; i++) {
      const e = Math.min(i, w - 1 - i), u = (i - w * .5) / (w * .52), v = (y - h * .60) / (h * .78);
      let L = 1.02 - .20 * Math.pow(Math.abs(u), 2.6) - .30 * v * v;
      [[.28, .5], [.72, .5]].forEach(([bx, p]) => { const a = (i - w * bx) / 230, b = (y - h * .58) / 190; L += .10 * p * 2 * Math.exp(-a * a - b * b) - .04; });
      L -= .30 * Math.exp(-e / 26) + .34 * Math.exp(-y / 46) + .10 * Math.exp(-y / 150);      // sombra del marco sobre la cara hundida
      L -= .38 * Math.exp(-e / 3.5) + .5 * Math.exp(-y / 4);
      if (low) L = L * .62 - .05; else if (FL - j < 3) L *= .45;
      L = clamp(L + (rnd() - .5) * .035, 0, 1);
      let k = 1; while (COL[k][0] < L && k < COL.length - 1) k++;
      const A = COL[k - 1], B = COL[k], f = (L - A[0]) / (B[0] - A[0]), o = (j * w + i) * 4;
      D[o] = A[1] + (B[1] - A[1]) * f; D[o + 1] = A[2] + (B[2] - A[2]) * f; D[o + 2] = A[3] + (B[3] - A[3]) * f; D[o + 3] = 255;
    }
  }
  q.putImageData(img, 0, 0); q.translate(-WIN.x0, -WIN.y0); printScale(q);
  return cv;
}

function paintPlate(q) {
  const f = face(), logo = new Path2D(LOGO);
  OX.forEach(ox => {
    const x = ox + WIN.x0 / 3, y = OY + WIN.y0 / 3, w = (WIN.x1 - WIN.x0) / 3, h = (WIN.y1 - WIN.y0) / 3;
    q.save(); q.fillStyle = '#0a2a52'; [[130, .22], [40, .28], [8, .25]].forEach(([b, a]) => { q.shadowColor = `rgba(24,112,220,${a})`; q.shadowBlur = b; q.fillRect(x, y, w, h); }); q.restore();   // halo sobre el vidrio
    q.fillStyle = '#01050c'; q.fillRect(x - 1, y - 1, w + 2, h + 2);
    q.drawImage(f, x, y, w, h);
  });
  // filete dorado serigrafiado detrás del vidrio, abierto abajo para el texto
  q.strokeStyle = GOLD; q.lineWidth = 1.7; q.beginPath(); q.moveTo(287, 559.5); q.lineTo(186, 559.5); q.lineTo(186, 285); q.lineTo(1362, 285); q.lineTo(1362, 559.5); q.lineTo(1260, 559.5); q.stroke();
  strokeText(q, 'DIGITAL DYNAMIC STEREO POWER AMPLIFIER MC7270', 297, 1250, 552, 15.4, 1.75, .8);
  // logo encendido
  q.save(); q.translate(720, 367); q.scale(.111, .111);
  q.fillStyle = '#2fe36a'; [[40, .30], [8, .35]].forEach(([b, a]) => { q.shadowColor = `rgba(30,230,90,${a})`; q.shadowBlur = b; q.fill(logo, 'evenodd'); });
  q.shadowBlur = 0; q.fillStyle = lin(q, 0, 0, 0, 247, [[0, '#43ee7c'], [.5, '#6bff9c'], [1, '#35e070']]); q.fill(logo, 'evenodd'); q.restore();
  q.fillStyle = '#c9c6b6'; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.font = `400 13px ${HELV}`; q.letterSpacing = '.3px'; q.fillText('POWER GUARD', 773.5, 441.5);
  q.font = `400 10.4px ${HELV}`; q.fillText('LEFT', 735, 476); q.fillText('RIGHT', 808.5, 476);
}

const GUARD_X = [735, 808.5];                                   // luces Power Guard
const NEEDLE = { scale: TAN, pivot: [PX, PY], length: LEN, width: 4.6, color: '#0a1c38', clip: { ...WIN, y1: FLOOR } };

export default {
  name: 'McIntosh MC7270',
  order: 40,
  view: VIEW,
  motion: { type: 'needle', stiffness: 300 },
  setup: () => ({ plate: layer(VIEW, S, paintPlate) }),
  draw(c, { db }, { plate }) {
    c.fillStyle = lin(c, 0, 60, 0, 800, [[0, '#040405'], [.35, '#08090b'], [.6, '#050506'], [1, '#020203']]); c.fillRect(-5000, -3000, 11560, 7000);   // vidrio negro
    drawLayer(c, plate, VIEW);
    for (let i = 0; i < 2; i++) {
      // se encienden cuando el nivel pasa el máximo de la escala
      const on = db[i] > 2.5;
      c.save(); if (on) { c.shadowColor = 'rgba(255,120,30,.95)'; c.shadowBlur = 16; } c.fillStyle = on ? '#ffb15a' : '#4b4c56'; c.fillRect(GUARD_X[i] - 6, 458.5, 12, 5); c.restore();
      c.save(); c.translate(OX[i], OY); c.scale(1 / 3, 1 / 3); drawNeedle(c, NEEDLE, db[i]); c.restore();
    }
    // reflejo muy tenue del ambiente en el vidrio
    const p = [[380, 0], [760, 0], [520, 900], [140, 900]];
    c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = lin(c, 380, 0, 735, 95, [[0, 'rgba(190,210,235,0)'], [.5, 'rgba(190,210,235,.035)'], [1, 'rgba(190,210,235,0)']]); c.fill();
  }
};
