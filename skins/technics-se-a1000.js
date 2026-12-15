import { canvas, clamp, clipTo, drawNeedle, grainTile, lin, rrect, xorshift } from './_kit/index.js';

// Medidas tomadas de fotos frontales. Todas las líneas de la escala convergen en el pivote,
// que queda escondido debajo de la ventana; las posiciones van como tangente del ángulo.
const PY = 413.6, LEN = 215;                                  // pivote y largo de la aguja
const O = { x0: 54, x1: 1806, y0: 80, y1: 398 };              // abertura en el frente negro
const F = { x0: 192, x1: 1668, y0: 139, y1: 339 };            // cara de las escalas
const CX = [575, 1285];
const TAN = [[-70, -.88], [-60, -.862], [-50, -.81], [-40, -.692], [-30, -.411], [-20, 0], [-10, .372], [0, .661], [3, .822], [6, .87]];
const WATTS = [[-.81, '0.001', -13], [-.692, '0.01', 0], [-.411, '0.1', 0], [0, '1', 0], [.372, '10', 2], [.661, '100', 3], [.822, '200', 5]];
const WMIN = [-.763, -.742, -.716, -.612, -.541, -.477, -.428, -.29, -.216, -.155, -.084, -.024, .109, .209, .27, .327, .405, .453, .512, .564, .614, .74];
const DB = [[-.81, '-50', 1], [-.692, '-40', 4], [-.411, '-30', 0], [0, '-20', 0], [.372, '-10', 0], [.661, '0', 0], [.822, '+3', 0]];
const DMIN = [-.775, -.745, -.56, -.34, -.25, -.12, .085, .17, .28, .435, .49, .545, .59, .625, .735];
const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif';
const INK = 'rgba(38,28,24,.9)';

const wide = (c, t, x, y, size, k = 1.12, sp = .3) => {       // tipografía apenas ensanchada, como la serigrafía
  c.save(); c.translate(x, y); c.scale(k, 1); c.font = `400 ${size}px ${FONT}`; c.letterSpacing = sp + 'px'; c.fillText(t, 0, 0); c.restore();
};

// --- Relieve e iluminación, calculados por píxel una sola vez ---
// De afuera hacia adentro: pared inclinada (O→W), marco plano (W→C), chaflán redondeado (C→F) y cara blanca hundida (F).
const W = { x0: 84, x1: 1776, y0: 108, y1: 368 }, C = { x0: 158, x1: 1702, y0: 127, y1: 350 };
const LAMPS = [[250, .55], [480, 1], [760, .8], [1060, .85], [1370, 1], [1610, .6]];      // lámparas sobre el borde superior: [x, potencia]
const S = 2;

function renderPlate() {
  const w = (O.x1 - O.x0) * S, h = (O.y1 - O.y0) * S, cv = canvas(w, h);
  const q = cv.getContext('2d'), img = q.createImageData(w, h), D = img.data;
  const rnd = xorshift(1234567);
  const aa = d => clamp(.5 - d * S, 0, 1);
  const knee = v => v > 225 ? 225 + 30 * (1 - Math.exp((225 - v) / 30)) : v;      // las luces altas se comprimen en vez de quemarse
  const g = { d: 0, nx: 0, ny: 0 };
  const sdf = (R, r, x, y) => {                                // distancia a un rectángulo redondeado y dirección hacia afuera
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, sx = x < cx ? -1 : 1, sy = y < cy ? -1 : 1;
    const qx = Math.abs(x - cx) - (R.x1 - R.x0) / 2 + r, qy = Math.abs(y - cy) - (R.y1 - R.y0) / 2 + r;
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); g.d = l - r; g.nx = sx * qx / l; g.ny = sy * qy / l; }
    else if (qx > qy) { g.d = qx - r; g.nx = sx; g.ny = 0; } else { g.d = qy - r; g.nx = 0; g.ny = sy; }
    return g.d;
  };
  // luz de las lámparas por columna y por distancia al borde superior
  const lampX = new Float32Array(w);
  for (let i = 0; i < w; i++) { const x = O.x0 + i / S; let a = 0; LAMPS.forEach(([lx, p]) => { const u = (x - lx) / 120; a += p / (1 + u * u); }); lampX[i] = a; }
  const P = [214, 178, 126];                                   // plástico champán
  for (let j = 0; j < h; j++) {
    const y = O.y0 + (j + .5) / S, dy = Math.max(0, y - F.y0);
    const near = 1 / (1 + (dy / 17) ** 2), far = Math.exp(-dy / 100);
    for (let i = 0; i < w; i++) {
      const x = O.x0 + (i + .5) / S; let r, gg, b;
      const dF = sdf(F, 9, x, y), fnx = g.nx, fny = g.ny;
      const dC = sdf(C, 24, x, y), cny = g.ny;
      if (dF < 1) {                                            // cara: blanco grisáceo teñido por la luz ámbar
        const L = lampX[i], warm = near * (.14 + .17 * L) + far * (.34 + .18 * L);
        const side = Math.min(x - F.x0, F.x1 - x), bot = F.y1 - y;
        const ao = (1 - .42 * Math.exp(-side / 24) - .13 * Math.exp(-side / 110)) * (1 - .16 * Math.exp(-bot / 7)) * (1 - .30 * Math.exp(-dy / 1.6));
        const amb = .85 + .04 * (dy / 200);
        r = knee(243 * (amb + warm * .62) * ao); gg = knee(227 * (amb + warm * .25) * Math.pow(ao, 1.08)); b = 214 * (amb - warm * .07) * Math.pow(ao, 1.2);
      } else r = gg = b = 0;
      if (dF > -1) {
        let k;
        const dW = Math.max(W.x0 - x, x - W.x1, W.y0 - y, y - W.y1);
        if (dC < 0) {                                          // chaflán: el de abajo mira a la lámpara, el de arriba le da la espalda
          const t = dF / (dF - dC + .001);                     // 0 en la cara, 1 en el marco
          k = .76 + .30 * fny * (fny > 0 ? 1 : .95) - .05 * fnx;
          k *= .90 + .12 * t; k += (fny > -.3 ? .20 * Math.exp(-dy / 45) * lampX[i] * (1 - t) : 0);
          k *= 1 - .22 * Math.exp(-dF / 1.2);
        } else if (dW < 0) {                                   // marco plano
          k = .80 + .07 * (y - W.y0) / (W.y1 - W.y0) - .10 * Math.exp(dW / 5) - .05 * Math.exp(-dC / 10) * (cny < -.5 ? 1 : 0);
        } else {                                               // paredes: ingletes en las esquinas
          const tl = (W.x0 - x) / 30, tr = (x - W.x1) / 30, tt = (W.y0 - y) / 28, tb = (y - W.y1) / 30, m = Math.max(tl, tr, tt, tb);
          if (m === tb) k = .98 + .14 * tb; else if (m === tt) k = .60 + .16 * tt; else if (m === tl) k = .84 - .12 * tl; else k = .66 - .06 * tr;
          const o = [tl, tr, tt, tb].sort((a, z) => z - a); k -= .07 * Math.exp(-(o[0] - o[1]) * 14);       // arista entre paredes
          k *= 1 - .10 * Math.exp(-dW / 4);
        }
        k += .20 * Math.exp(-(dC * dC) / 1.6) * (.45 + .55 * cny);                                          // canto del chaflán
        const sat = clamp(1.12 - k, 0, .6), a = aa(-dF);       // las zonas en sombra viran a marrón
        const pr = P[0] * k * (1 - .02 * sat), pg = P[1] * k * (1 - .16 * sat), pb = P[2] * k * (1 - .34 * sat);
        r += (pr - r) * a; gg += (pg - gg) * a; b += (pb - b) * a;
      }
      const n = (rnd() + rnd() - 1) * 3.2, o = (j * w + i) * 4;                                             // grano fino: evita el aspecto de degradé
      D[o] = r + n; D[o + 1] = gg + n; D[o + 2] = b + n; D[o + 3] = 255;
    }
  }
  q.putImageData(img, 0, 0);
  q.scale(S, S); q.translate(-O.x0, -O.y0);
  scale(q, CX[0], 'LEFT POWER'); scale(q, CX[1], 'RIGHT POWER');
  wide(q, 'WIDE RANGE SCALE', 930, 312.5, 11); wide(q, 'OUTPUT POWER METER', 930, 327, 11);
  q.lineWidth = .7; q.beginPath(); q.moveTo(930 - 72, 319.5); q.lineTo(930 + 72, 319.5); q.stroke();
  return cv;
}

function body(c, { grain, plate }) {
  // frente negro satinado, con un brillo ancho y suave
  const X = -6000, B = 13860;
  c.fillStyle = lin(c, 0, -420, 0, 900, [[0, '#030303'], [.28, '#0a0a0b'], [.36, '#070708'], [.62, '#040404'], [.72, '#080809'], [.84, '#0c0c0d'], [1, '#030303']]); c.fillRect(X, -3000, B, 6480);
  c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(X, -3000, B, 6480);
  c.fillStyle = lin(c, 0, O.y1 + 6, 0, O.y1 + 70, [[0, 'rgba(255,190,110,.05)'], [1, 'rgba(255,190,110,0)']]); c.fillRect(O.x0, O.y1 + 6, O.x1 - O.x0, 64);    // luz que escapa
  // ranura entre el frente y el vidrio
  rrect(c, O.x0 - 8, O.y0 - 8, O.x1 - O.x0 + 16, O.y1 - O.y0 + 16, 5); c.fillStyle = '#020202'; c.fill();
  c.lineWidth = 1.4; c.strokeStyle = lin(c, 0, O.y0 - 8, 0, O.y1 + 8, [[0, 'rgba(0,0,0,.9)'], [.5, 'rgba(90,92,100,.14)'], [1, 'rgba(176,180,192,.28)']]); c.stroke();
  c.drawImage(plate, O.x0, O.y0, O.x1 - O.x0, O.y1 - O.y0);
}

function glass(c) {                                            // vidrio: cantos pulidos y reflejo tenue del ambiente
  const w = O.x1 - O.x0, h = O.y1 - O.y0;
  c.save(); clipTo(c, O);
  c.fillStyle = lin(c, 0, O.y0, 0, O.y0 + 9, [[0, 'rgba(255,240,214,.34)'], [.35, 'rgba(255,240,214,.10)'], [1, 'rgba(255,240,214,0)']]); c.fillRect(O.x0, O.y0, w, 9);
  c.fillStyle = lin(c, 0, O.y1 - 10, 0, O.y1, [[0, 'rgba(255,246,226,0)'], [.1, 'rgba(255,246,226,.30)'], [.7, 'rgba(255,246,226,.16)'], [1, 'rgba(60,40,20,.35)']]); c.fillRect(O.x0, O.y1 - 10, w, 10);
  c.fillStyle = 'rgba(40,24,10,.35)'; c.fillRect(O.x0, O.y0, 1.5, h); c.fillRect(O.x1 - 1.5, O.y0, 1.5, h);
  [[300, 250, .055], [640, 90, .035], [1500, 320, .04]].forEach(([x, ww, a]) => {
    const p = [[x, O.y0], [x + ww, O.y0], [x + ww - 150, O.y1], [x - 150, O.y1]];
    c.beginPath(); p.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath();
    const nx = 318 / 352, ny = 150 / 352, m = ww * nx;        // degradé perpendicular a la franja: sin bordes duros
    c.fillStyle = lin(c, x, O.y0, x + m * nx, O.y0 + m * ny, [[0, 'rgba(255,255,255,0)'], [.5, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]); c.fill();
  });
  c.restore();
}

function scale(c, cx, name) {
  const line = (t, ya, yb, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(cx + t * (PY - ya), ya); c.lineTo(cx + t * (PY - yb), yb); c.stroke(); };
  c.strokeStyle = INK; c.fillStyle = INK; c.lineCap = 'butt'; c.textAlign = 'center'; c.textBaseline = 'middle';
  WATTS.forEach(([t, s, dx]) => { line(t, 200.6, 274.5, 1.35); wide(c, s, cx + t * (PY - 200.6) + dx, 192, 12.5); });
  WMIN.forEach(t => line(t, 228, 274.5, .75));
  DB.forEach(([t, s, dx]) => { line(t, 294, 304, 1.4); wide(c, s, cx + t * (PY - 286) + dx, 286, 8.6); });
  DMIN.forEach(t => line(t, 294, 304, .7));
  wide(c, 'WATTS(8Ω)/dB', cx, 312.5, 11); wide(c, name, cx, 327, 11);
  c.lineWidth = .7; c.beginPath(); c.moveTo(cx - 45, 319.5); c.lineTo(cx + 45, 319.5); c.stroke();
}

const NEEDLE = { scale: TAN, length: LEN, width: 2, color: '#1a1512', clip: { ...F, y1: F.y1 - 1 } };
function needle(c, cx, db) {
  drawNeedle(c, { ...NEEDLE, pivot: [cx, PY] }, db);
  drawNeedle(c, { ...NEEDLE, pivot: [cx + .8, PY], width: .5, color: 'rgba(255,214,150,.28)' }, db);      // filo iluminado
}

export default {
  name: 'Technics SE-A1000',
  order: 30,
  view: { x: 0, y: 0, width: 1860, height: 478 },
  motion: { type: 'needle', stiffness: 380 },
  setup() {
    return {
      grain: grainTile(256, () => { const v = Math.random() < .5 ? 255 : 0; return [v, v, v, Math.random() * 5]; }),
      plate: renderPlate()
    };
  },
  draw(c, { db }, art) {
    body(c, art);
    needle(c, CX[0], db[0]); needle(c, CX[1], db[1]);
    glass(c);
  }
};
