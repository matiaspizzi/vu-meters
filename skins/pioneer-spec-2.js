import { brushedTile, canvas, drawLayer, drawNeedle, grainTile, layer, lin, rad, strokeText, xorshift } from './_kit/index.js';

// Coordenadas de una foto frontal ampliada; cada vúmetro repite las suyas con un corrimiento.
const VIEW = { x: -58, y: -70, width: 2840, height: 1000 };   // encuadre
const S = 1.3;                                                // resolución del fondo
const DX = [0, 1434], MID = 1362;                             // origen de cada vúmetro y eje del aparato
const A = { x0: 62, x1: 1228, y0: 80, y1: 712 }, B = { x0: 97, x1: 1193, y0: 115, y1: 652 };     // marco y escalón
const G = { x0: 116, x1: 1174, y0: 130, y1: 632 }, F = { x0: 158, x1: 1132, y0: 156, y1: 606 };  // vidrio y cara hundida
const PX = 645, PY = 738, LEN = 497;                          // pivote bajo la ventana; largo fijo
const TAN = [[-70, -1.045], [-50, -1.02], [-44, -.978], [-40, -.823], [-35, -.592], [-30, -.454], [-25, -.342], [-20, -.189], [-15, -.037], [-10, .116], [-5, .327], [-4, .379], [-3, .446], [-2, .51], [-1, .585], [0, .665], [1, .773], [2, .888], [3, 1.02], [6, 1.12]];
const CX = PX + 7, CR = 960, CY = 364 + CR;                   // el arco de la escala es más plano que el giro de la aguja
const INK = '#2a241a';
const arcY = x => CY - Math.sqrt(CR * CR - (x - CX) ** 2);
const hit = t => { let y = 390; for (let i = 0; i < 8; i++) y = arcY(PX + t * (PY - y)); return [PX + t * (PY - y), y]; };   // cruce de un rayo con el arco

function print(c) {
  c.strokeStyle = c.fillStyle = INK; c.lineCap = 'butt';
  const out = (t, l0, l1, w) => { const [x, y] = hit(t), n = Math.hypot(t, 1); c.lineWidth = w; c.beginPath(); c.moveTo(x + t / n * l0, y - l0 / n); c.lineTo(x + t / n * l1, y - l1 / n); c.stroke(); };
  const word = (s, x, y, w, h, lw, r = 0, asp = .86) => { c.save(); c.translate(x + 42, y); c.rotate(rad(r)); strokeText(c, s, -w / 2, w / 2, -h / 2, h, lw, asp); c.restore(); };
  const [xa] = hit(-.978), [xb] = hit(1.02);
  c.lineWidth = 5; c.beginPath(); c.arc(CX, CY, CR, Math.atan2(arcY(xa) - CY, xa - CX), Math.atan2(arcY(xb) - CY, xb - CX)); c.stroke();
  [-.978, -.535, -.31, 0, .251, .404, .675, 1.02].forEach(t => out(t, -2, 43, 3.6));
  [[-.823, 1], [-.592, 0], [-.454, 1], [-.342, 0], [-.189, 1], [-.037, 0], [.116, 1], [.327, 1], [.379, 0], [.446, 1], [.51, 0], [.585, 0], [.665, 1], [.773, 0], [.888, 0], [1.02, 1]].forEach(([t, m]) => out(t, -31, -17, m ? 4.2 : 2.4));
  [['0.01', 246, 355, 106, -23], ['0.1', 379, 318, 68, -13], ['1', 468, 301, 18, -8], ['10', 600, 293, 58, 0], ['50', 711, 299, 76, 5], ['250', 859, 326, 112, 13], ['500', 976, 363, 112, 21]].forEach(([s, x, y, w, r]) => word(s, x, y, w, 32, 3.7, r));
  [['40', 361, 447, 43, -14], ['30', 461, 427, 44, -8], ['20', 544, 419, 44, -3], ['10', 638, 417, 33, 2], ['5', 707, 422, 19, 5], ['3', 740, 427, 19, 7], ['0', 803, 438, 20, 11], ['3dB', 888, 461, 66, 17]].forEach(([s, x, y, w, r]) => word(s, x, y, w, 19, 2.5, r));
  c.fillRect(246 + 42, 479, 19, 2.6); c.fillRect(941 + 42, 481, 19, 2.6); c.fillRect(949.2 + 42, 472.8, 2.6, 19);
  word('WATTS', 600, 499, 142, 23, 3); word('8Ω', 600, 530, 52, 19, 2.6); word('PIONEER ELECTRONIC CORP.', 598, 587, 300, 11, 1.5, 0, .78);
}

// cara crema iluminada desde arriba por dos lámparas, calculada por píxel
function face() {
  const K = 1.5, w = (F.x1 - F.x0) * K, h = (F.y1 - F.y0) * K, cv = canvas(w, h);
  const q = cv.getContext('2d'), img = q.createImageData(w, h), D = img.data;
  const rnd = xorshift(777);
  const knee = v => v > 222 ? 222 + 33 * (1 - Math.exp((222 - v) / 33)) : v;
  for (let j = 0; j < h; j++) { const y = j / K; for (let i = 0; i < w; i++) {
    const x = i / K, W = F.x1 - F.x0, H = F.y1 - F.y0; let hot = 0;
    [[.29, 1], [.71, .88]].forEach(([u, p]) => { const a = (x - W * u) / 175, b = (y + 26) / 78; hot += p / (1 + a * a + b * b); });
    const wide = Math.exp(-y / 210), e = Math.min(x, W - x);
    const ao = (1 - .42 * Math.exp(-e / 26) - .12 * Math.exp(-e / 110)) * (1 - .34 * Math.exp(-y / 3)) * (1 - .16 * Math.exp(-(H - y) / 10)), n = (rnd() + rnd() - 1) * 3.4;
    const o = (j * w + i) * 4;
    D[o] = knee((203 + 48 * wide + 62 * hot) * ao) + n; D[o + 1] = knee((188 + 15 * wide + 25 * hot) * Math.pow(ao, 1.07)) + n; D[o + 2] = (152 - 14 * wide - 12 * hot) * Math.pow(ao, 1.18) + n; D[o + 3] = 255;
  } }
  q.putImageData(img, 0, 0); q.scale(K, K); q.translate(-F.x0, -F.y0); print(q); return cv;
}

function paintPlate(q, matte) {
  const f = face();
  const poly = (p, fill) => { q.beginPath(); p.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); q.fillStyle = fill; q.fill(); };
  // cuatro caras entre dos rectángulos: arriba, izquierda, derecha, abajo
  const walls = (a, b, c) => {
    poly([[a.x0, a.y0], [a.x1, a.y0], [b.x1, b.y0], [b.x0, b.y0]], lin(q, 0, a.y0, 0, b.y0, c[0])); poly([[a.x0, a.y0], [b.x0, b.y0], [b.x0, b.y1], [a.x0, a.y1]], lin(q, a.x0, 0, b.x0, 0, c[1]));
    poly([[a.x1, a.y0], [a.x1, a.y1], [b.x1, b.y1], [b.x1, b.y0]], lin(q, a.x1, 0, b.x1, 0, c[2])); poly([[a.x0, a.y1], [b.x0, b.y1], [b.x1, b.y1], [a.x1, a.y1]], lin(q, 0, a.y1, 0, b.y1, c[3]));
  };
  DX.forEach(dx => {
    q.save(); q.translate(dx, 0);
    [[34, 12, .42], [10, 4, .5]].forEach(([b, dy, a]) => { q.save(); q.shadowColor = `rgba(0,0,0,${a})`; q.shadowBlur = b * S; q.shadowOffsetY = dy * S; q.fillStyle = '#111'; q.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0); q.restore(); });
    // marco plástico negro: banda, escalón y pared profunda
    q.fillStyle = lin(q, 0, A.y0, 0, A.y1, [[0, '#26272a'], [.06, '#1a1b1d'], [.9, '#151517'], [1, '#1d1e20']]); q.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
    q.fillStyle = q.createPattern(matte, 'repeat'); q.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
    q.strokeStyle = 'rgba(150,154,164,.38)'; q.lineWidth = 2; q.strokeRect(A.x0 + 1, A.y0 + 1, A.x1 - A.x0 - 2, A.y1 - A.y0 - 2);
    walls(B, G, [[[0, '#050506'], [1, '#0a0a0b']], [[0, '#060607'], [1, '#0d0d0e']], [[0, '#060607'], [1, '#0e0e10']], [[0, '#4a4c50'], [.12, '#242528'], [1, '#121214']]]);
    walls(G, F, [[[0, '#020202'], [1, '#0a0907']], [[0, '#040404'], [.6, '#171410'], [1, '#4a3d24']], [[0, '#040404'], [.6, '#171410'], [1, '#4a3d24']], [[0, '#080808'], [.5, '#171411'], [1, '#3d3220']]]);
    q.drawImage(f, F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0);
    q.fillStyle = 'rgba(170,174,184,.34)'; q.fillRect(B.x0, B.y1 - 1, B.x1 - B.x0, 2);                                       // luz sobre el escalón
    // vidrio: reflejo suave en diagonal
    q.save(); q.beginPath(); q.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); q.clip(); q.beginPath(); q.moveTo(330, G.y0); q.lineTo(640, G.y0); q.lineTo(430, G.y1); q.lineTo(120, G.y1); q.closePath();
    q.fillStyle = lin(q, 330, G.y0, 586, 240, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.055)'], [1, 'rgba(255,255,255,0)']]); q.fill(); q.restore();
    // ficha de auriculares
    const jx = 645, jy = 846; q.save(); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 14 * S; q.shadowOffsetY = 5 * S; q.fillStyle = '#999'; q.beginPath(); q.arc(jx, jy, 47, 0, 7); q.fill(); q.restore();
    q.fillStyle = lin(q, jx - 30, jy - 46, jx + 26, jy + 46, [[0, '#f4f4f6'], [.45, '#b2b3b7'], [1, '#7d7e83']]); q.beginPath(); q.arc(jx, jy, 47, 0, 7); q.fill();
    q.fillStyle = lin(q, jx + 20, jy + 34, jx - 20, jy - 34, [[0, '#e6e6e9'], [.6, '#8a8b90'], [1, '#5c5d62']]); q.beginPath(); q.arc(jx, jy, 37, 0, 7); q.fill();
    const g = q.createRadialGradient(jx, jy + 7, 3, jx, jy, 29); g.addColorStop(0, '#1c1c1e'); g.addColorStop(1, '#020202'); q.fillStyle = g; q.beginPath(); q.arc(jx, jy, 28, 0, 7); q.fill();
    q.restore();
  });
  // luz de protección: base, sin el brillo
  q.strokeStyle = '#1c1c20'; strokeText(q, 'PROTECTION', MID - 113, MID + 113, 243, 19, 3.3, .88);
  q.save(); q.shadowColor = 'rgba(0,0,0,.45)'; q.shadowBlur = 12 * S; q.shadowOffsetY = 5 * S; q.fillStyle = '#aaa'; q.beginPath(); q.arc(MID, 370, 41, 0, 7); q.fill(); q.restore();
  q.fillStyle = lin(q, MID - 26, 332, MID + 24, 408, [[0, '#fafafb'], [.5, '#b9babd'], [1, '#86878c']]); q.beginPath(); q.arc(MID, 370, 41, 0, 7); q.fill();
  q.fillStyle = '#55565b'; q.beginPath(); q.arc(MID, 370, 28, 0, 7); q.fill();
}

const NEEDLE = { scale: TAN, pivot: [PX, PY], length: LEN, width: 3.8, color: '#17130d', clip: F };

export default {
  name: 'Pioneer SPEC-2',
  order: 80,
  view: VIEW,
  motion: { type: 'needle', stiffness: 280 },
  setup() {
    const matte = grainTile(256, () => [255, 255, 255, Math.random() * 11]);
    return {
      tile: brushedTile({ seed: 9090, count: 6500, length: [80, 620], thickness: [.5, .9], light: ['255,255,255', .01, .055], dark: ['30,32,40', .008, .036] }),
      plate: layer(VIEW, S, q => paintPlate(q, matte))
    };
  },
  draw(c, { db }, { tile, plate }) {
    const X = -9000, W = 21000;
    c.fillStyle = lin(c, 0, -1300, 0, 2100, [[0, '#8f9196'], [.3, '#bfc1c6'], [.48, '#cfd0d4'], [.62, '#bdbec3'], [1, '#85878c']]); c.fillRect(X, -8000, W, 17000);
    c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(X, -8000, W, 17000);
    c.fillStyle = lin(c, -1200, 0, 3924, 0, [[0, 'rgba(0,0,0,.4)'], [.25, 'rgba(0,0,0,.05)'], [.42, 'rgba(255,255,255,.10)'], [.6, 'rgba(255,255,255,0)'], [.76, 'rgba(0,0,0,.07)'], [1, 'rgba(0,0,0,.42)']]); c.fillRect(X, -8000, W, 17000);
    drawLayer(c, plate, VIEW);
    // la luz de protección se enciende cuando algún canal pasa el máximo de la escala
    const on = Math.max(db[0], db[1]) > 3, g = c.createRadialGradient(MID - 6, 362, 2, MID, 370, 25);
    g.addColorStop(0, on ? '#ffd0c4' : '#c43a34'); g.addColorStop(.4, on ? '#ff3a2a' : '#8c1714'); g.addColorStop(1, on ? '#e00d08' : '#4a0807');
    c.save(); if (on) { c.shadowColor = 'rgba(255,40,24,.95)'; c.shadowBlur = 40; } c.fillStyle = g; c.beginPath(); c.arc(MID, 370, 24, 0, 7); c.fill(); c.restore();
    DX.forEach((dx, i) => { c.save(); c.translate(dx, 0); drawNeedle(c, NEEDLE, db[i]); c.restore(); });
  }
};
