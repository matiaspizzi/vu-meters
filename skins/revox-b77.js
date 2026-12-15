import { canvas, clipTo, drawLayer, drawNeedle, grainTile, layer, lin, rrect, xorshift } from './_kit/index.js';

// Coordenadas de una foto frontal del vúmetro original; el derecho repite las suyas corridas.
const VIEW = { x: -70, y: -186, width: 3012, height: 1720 };  // encuadre
const PLATE = { ...VIEW, height: 1990 };                      // más alto que el encuadre: en ventanas altas se ven las teclas enteras
const S = 1.15;                                               // resolución del fondo
const OFFSET = 12;                                            // el 0 VU del Revox está 12 dB por debajo del máximo digital
const DX = [0, 1376], F = { x0: 100, x1: 1396, y0: 97, y1: 745 };   // origen de cada vúmetro y carátula
const O = { x0: -16, x1: 2888, y0: 58, y1: 786 };             // abertura común en el panel
const PX = 748, PY = 993, LEN = 798;                          // pivote bajo la ventana; largo fijo
const TAN = [[-46, -1.033], [-30, -.93], [-20, -.823], [-15, -.656], [-10, -.369], [-7, -.108], [-6, -.005], [-5, .106], [-4, .201], [-3, .307], [-2, .413], [-1, .528], [0, .618], [1, .726], [2, .866], [3, 1.008], [5, 1.07]];
const CX = 752, CR = 1144, CY = 362 + CR;                     // arco de la escala, más plano que el giro de la aguja
const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif', INK = '#3a1408', RED = '#ff2412';
const arcY = x => CY - Math.sqrt(CR * CR - (x - CX) ** 2);

function print(c) {
  const txt = (s, x, y, size, col, k = 1.1, w = 400) => { c.save(); c.translate(x, y + size * .355); c.scale(k, 1); c.font = `${w} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
  const line = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const arc = (a, b, col) => { c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(CX, CY, CR, Math.atan2(arcY(a) - CY, a - CX), Math.atan2(arcY(b) - CY, b - CX)); c.stroke(); };
  c.lineCap = 'butt'; c.lineJoin = 'miter';
  arc(238, 1087, INK); arc(1104, 1268, RED);
  [[255, 388, 303], [328, 357, 374], [495, 307, 523], [674, 316, 680], [744, 311, 745], [820, 280, 815], [881, 318, 874], [950, 327, 938], [1014, 340, 999], [1081, 357, 1060]].forEach(([x, y, b]) => line(x, y, b, arcY(b), 8, INK));
  [[1152, 345, 1107], [1181, 390, 1155], [1248, 417, 1213], [1325, 420, 1265]].forEach(([x, y, b]) => line(x, y, b, arcY(b) + 2, 8, RED));
  c.fillStyle = INK; [[332, 480], [413, 451], [517, 423], [632, 405], [745, 398], [841, 401], [921, 409], [988, 422], [1042, 435], [1089, 448]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 5.2, 0, 7); c.fill(); });
  [['–20', 198, 340], ['–15', 306, 310], ['–10', 470, 257], ['–5', 803, 231]].forEach(([s, x, y]) => txt(s, x, y, 56, INK));
  txt('0', 1167, 298, 60, RED); txt('+3', 1329, 374, 56, RED);
  txt('VU', 208, 166, 60, INK, 1.18); txt('dB', 1274, 165, 60, INK, 1.14);
  txt('10', 351, 524, 42, INK); txt('50', 748, 445, 42, INK); txt('100%', 1073, 494, 42, INK, 1.06);
}

// plástico translúcido con la lámpara detrás del cubo: colores ajustados a los medidos en la foto
function face() {
  const K = 1.2, w = Math.round((F.x1 - F.x0) * K), h = Math.round((F.y1 - F.y0) * K), cv = canvas(w, h);
  const q = cv.getContext('2d'), img = q.createImageData(w, h), D = img.data;
  const rnd = xorshift(4711);
  for (let j = 0; j < h; j++) { const y = j / K + F.y0; for (let i = 0; i < w; i++) {
    const x = i / K + F.x0, dx = x - 770, dy = y - 490, L = Math.exp(-((dx / 400) ** 2) - ((dy / 235) ** 2)), M = Math.exp(-((dx / 820) ** 2) - ((dy / 520) ** 2));
    const e = Math.min(x - F.x0, F.x1 - x), t = y - F.y0, b = F.y1 - y;
    const ao = (1 - .40 * Math.exp(-e / 16) - .10 * Math.exp(-e / 70)) * (1 - .34 * Math.exp(-t / 10) - .06 * Math.exp(-t / 60)) * (1 - .26 * Math.exp(-b / 14)), n = (rnd() + rnd() - 1) * 5;
    const o = (j * w + i) * 4;
    D[o] = Math.min(255, (214 + 46 * M + 14 * L) * ao) + n; D[o + 1] = (76 + 40 * M + 54 * L) * Math.pow(ao, 1.25) + n; D[o + 2] = (19 + 8 * M + 12 * L) * Math.pow(ao, 1.3) + n * .6; D[o + 3] = 255;
  } }
  q.putImageData(img, 0, 0); q.scale(K, K); q.translate(-F.x0, -F.y0); print(q);
  // pie del mecanismo, visto a través del plástico
  q.fillStyle = 'rgba(96,22,4,.34)'; q.beginPath(); q.moveTo(F.x0, 731); q.lineTo(392, 731); q.lineTo(424, 746); q.lineTo(F.x0, 746); q.moveTo(F.x1, 733); q.lineTo(1112, 733); q.lineTo(1080, 746); q.lineTo(F.x1, 746); q.fill();
  return cv;
}

function hub(c) {                                              // cubo negro que tapa el eje del instrumento
  const x = 749, y = 571, g = c.createRadialGradient(x - 14, y - 18, 4, x, y, 66);
  g.addColorStop(0, '#4a2416'); g.addColorStop(.55, '#2b130b'); g.addColorStop(.92, '#1c0a05'); g.addColorStop(1, '#3c1407');
  c.save(); c.shadowColor = 'rgba(90,24,0,.6)'; c.shadowBlur = 12; c.fillStyle = g; c.beginPath(); c.arc(x, y, 65, 0, 7); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,160,80,.16)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 34, 0, 7); c.stroke();
}

function paintPlate(q) {
  const f = face();
  const label = (s, x, y, size, k, sp) => { q.save(); q.translate(x, y); q.scale(k, 1); q.font = `400 ${size}px ${FONT}`; q.letterSpacing = sp + 'px'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillStyle = '#cfd0cc'; q.fillText(s, 0, 0); q.restore(); };
  // luz naranja que se derrama alrededor de la abertura
  q.save(); q.shadowColor = 'rgba(255,110,30,.20)'; q.shadowBlur = 110; q.fillStyle = '#000'; q.fillRect(O.x0, O.y0, O.x1 - O.x0, O.y1 - O.y0); q.restore();
  q.fillStyle = '#060505'; q.fillRect(O.x0, O.y0, O.x1 - O.x0, O.y1 - O.y0);
  // cantos de la abertura: el izquierdo y el de abajo toman luz
  q.fillStyle = lin(q, O.x0, 0, O.x0 + 44, 0, [[0, '#4d4c4b'], [.2, '#b9b5ae'], [.55, '#e4dfd6'], [.85, '#8d8983'], [1, '#1a1817']]); q.fillRect(O.x0, O.y0 + 10, 44, O.y1 - O.y0 - 12);
  q.fillStyle = lin(q, O.x1 - 30, 0, O.x1, 0, [[0, '#0b0a0a'], [.6, '#2c2a29'], [1, '#4a4745']]); q.fillRect(O.x1 - 30, O.y0 + 6, 30, O.y1 - O.y0 - 8);
  q.fillStyle = lin(q, 0, O.y1 - 8, 0, O.y1 + 3, [[0, 'rgba(120,112,104,0)'], [.6, 'rgba(150,140,130,.5)'], [1, 'rgba(60,58,58,.2)']]); q.fillRect(O.x0, O.y1 - 8, O.x1 - O.x0, 11);
  DX.forEach((dx, i) => {
    q.save(); q.translate(dx, 0);
    // caja de acrílico ahumado con su pared interior
    q.fillStyle = lin(q, 0, 64, 0, 780, [[0, '#2a1a14'], [.03, '#140c09'], [.95, '#120a07'], [1, '#33190e']]); q.fillRect(F.x0 - 34, F.y0 - 33, F.x1 - F.x0 + 68, F.y1 - F.y0 + 66);
    q.strokeStyle = 'rgba(190,120,80,.28)'; q.lineWidth = 2; q.strokeRect(F.x0 - 33, F.y0 - 32, F.x1 - F.x0 + 66, F.y1 - F.y0 + 64);
    [[F.x0 - 16, 1], [F.x1 + 16, -1]].forEach(([x, d]) => { q.fillStyle = lin(q, x, 0, x + d * 18, 0, [[0, '#3a1208'], [1, '#8f3512']]); q.fillRect(d > 0 ? x : x - 18, F.y0 - 2, 18, F.y1 - F.y0 + 4); });
    q.fillStyle = lin(q, 0, F.y1, 0, F.y1 + 18, [[0, '#8a3210'], [1, '#2a0d05']]); q.fillRect(F.x0 - 2, F.y1, F.x1 - F.x0 + 4, 18);
    q.drawImage(f, F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0);
    q.restore();
    label(i ? 'RIGHT  CHANNEL' : 'LEFT  CHANNEL', dx + 716, -20, 80, 1.13, 1.5);
  });
  // teclas de transporte
  ['PAUSE', '<<', '>>', 'PLAY', 'STOP', 'REC'].forEach((s, i) => {
    const x = 32 + i * 466, y = 1401, w = 460, h = 372, rec = i === 5;
    label(s, x + 226, 1322, 70, 1.08, .5);
    q.fillStyle = '#070708'; q.fillRect(x - 8, y - 8, 480, h + 16);
    q.fillStyle = lin(q, 0, y, 0, y + h, rec ? [[0, '#8e3020'], [.1, '#7a2618'], [1, '#54170d']] : [[0, '#36383c'], [.1, '#2a2c2f'], [1, '#1a1b1d']]); q.fillRect(x, y, w, h);
    rrect(q, x + 42, y + 42, w - 84, h - 70, 18); q.fillStyle = lin(q, 0, y + 42, 0, y + h - 28, rec ? [[0, '#a03a27'], [.2, '#80291a'], [1, '#6b2013']] : [[0, '#45484d'], [.2, '#2e3034'], [1, '#232528']]); q.fill();
    q.strokeStyle = lin(q, 0, y + 42, 0, y + 190, [[0, rec ? 'rgba(255,186,160,.6)' : 'rgba(190,194,202,.55)'], [1, 'rgba(120,120,126,.05)']]); q.lineWidth = 5; q.stroke();
  });
}

const NEEDLE = { scale: TAN, pivot: [PX, PY], length: LEN, width: 9, color: '#4d0d06' };

export default {
  name: 'Revox B77',
  order: 90,
  view: VIEW,
  motion: { type: 'needle', stiffness: 170 },
  setup() {
    return {
      matte: grainTile(300, () => { const v = Math.random() < .5 ? 255 : 0; return [v, v, v, Math.random() * (v ? 9 : 26)]; }),
      plate: layer(PLATE, S, paintPlate)
    };
  },
  draw(c, { db }, { matte, plate }) {
    const X = -9000, W = 21000;
    c.fillStyle = lin(c, 0, -330, 0, 1900, [[0, '#15171a'], [.03, '#24272b'], [.3, '#2a2d31'], [.7, '#25282b'], [1, '#1a1c1f']]); c.fillRect(X, -330, W, 9000);
    c.fillStyle = c.createPattern(matte, 'repeat'); c.fillRect(X, -330, W, 9000);
    c.fillStyle = lin(c, 0, -1500, 0, -352, [[0, '#77777a'], [.7, '#a6a6a8'], [1, '#b9b9ba']]); c.fillRect(X, -9000, W, 8648);                  // chapa plateada de arriba
    c.fillStyle = c.createPattern(matte, 'repeat'); c.fillRect(X, -9000, W, 8648);
    c.fillStyle = lin(c, 0, -352, 0, -326, [[0, '#6a6a6c'], [.3, '#1b1c1e'], [1, '#101113']]); c.fillRect(X, -352, W, 26);
    drawLayer(c, plate, PLATE);
    DX.forEach((dx, i) => {
      c.save(); c.translate(dx, 0); clipTo(c, F);
      hub(c);
      drawNeedle(c, NEEDLE, db[i] + OFFSET);
      c.beginPath(); c.moveTo(430, F.y0); c.lineTo(900, F.y0); c.lineTo(640, F.y1); c.lineTo(170, F.y1); c.closePath();                          // reflejo del acrílico
      c.fillStyle = lin(c, 430, F.y0, 840, 262, [[0, 'rgba(255,232,206,0)'], [.5, 'rgba(255,220,180,.045)'], [1, 'rgba(255,232,206,0)']]); c.fill();
      c.restore();
    });
  }
};
