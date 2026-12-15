import { brushedTile, canvas, clamp, drawLayer, layer, lin, rad, xorshift } from './_kit/index.js';

// Un solo instrumento con dos agujas sobre el mismo eje. El origen de coordenadas es ese eje.
const VIEW = { x: -875, y: -765, width: 1750, height: 1065 };  // encuadre
const FACE = { x: -410, y: -635, width: 820, height: 510 };    // carátula
const FRONT = { x: -380, y: -260, width: 760, height: 560 };   // perilla y tornillos
const S = 1.6;                                                // resolución del fondo
const R1 = 417.5, R2 = 325, LEN = 440;                        // arco de dB, arco de volts y largo de las agujas
const RING = { y: -232, r: 466 }, WIN = { y: -224, r: 401 };  // bisel y ventana
const deg = db => db <= -33 ? -52.2 : Math.min(26 + 2.375 * db, 53.5);      // 2,375° por dB; 0 dB = 1 V
const vdeg = v => v <= 0 ? -49.4 : deg(20 * Math.log10(v));
const at = (a, r) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a))];
const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif', INK = '#3a1c06';

// ventana: círculo cortado abajo por una ceja que rodea la perilla
const windowPath = () => {
  const p = new Path2D(), a0 = Math.asin(60 / WIN.r);
  p.arc(0, WIN.y, WIN.r, Math.PI - a0, a0);
  p.bezierCurveTo(394, -146, 386, -130, 362, -130);
  p.bezierCurveTo(250, -134, 212, -150, 168, -178); p.bezierCurveTo(112, -212, 54, -223, 0, -223);
  p.bezierCurveTo(-54, -223, -112, -212, -168, -178); p.bezierCurveTo(-212, -150, -250, -134, -362, -130);
  p.bezierCurveTo(-386, -130, -394, -146, -WIN.r * Math.cos(a0), WIN.y + 60); p.closePath(); return p;
};
// perilla: redonda arriba, rebajada abajo
const knob = (dy = 0, k = 1) => { const p = new Path2D(), r = 252 * k, y = 84 + dy; p.arc(0, y, r, Math.PI * 1.02, -Math.PI * .02); p.quadraticCurveTo(150 * k, y + 88 * k, 0, y + 88 * k); p.quadraticCurveTo(-150 * k, y + 88 * k, -r * Math.cos(Math.PI * .02), y - r * Math.sin(Math.PI * .02)); p.closePath(); return p; };

function arcText(c, s, r, mid, size, weight = 500, sp = 0) {   // texto sobre un arco, letra por letra
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const ws = [...s].map(ch => c.measureText(ch).width + sp), tot = ws.reduce((a, b) => a + b, 0); let x = -tot / 2;
  [...s].forEach((ch, i) => { const a = mid + (x + ws[i] / 2) / r * 180 / Math.PI; c.save(); c.translate(...at(a, r)); c.rotate(rad(a)); c.fillText(ch, 0, 0); c.restore(); x += ws[i]; });
}

function print(c) {
  const arc = (r, a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, rad(a - 90), rad(b - 90)); c.stroke(); };
  const tick = (a, r0, r1, w) => { c.strokeStyle = INK; c.lineWidth = w; c.beginPath(); c.moveTo(...at(a, r0)); c.lineTo(...at(a, r1)); c.stroke(); };
  c.fillStyle = INK; c.lineCap = 'butt';
  arcText(c, 'MODULOMETER', 514, 0, 43, 500, 2.5);
  c.textAlign = 'center'; c.font = `500 24px ${FONT}`; c.fillText('dB', 0, -487); c.fillText('Volt', 0, -380);
  // dB
  arc(R1 - 6, deg(0), deg(10), 12, '#d3200c');
  arc(R1, -49.4, deg(10) + .2, 2.6, INK);
  tick(-49.4, R1 - 1, R1 + 30, 2.6);
  for (let d = -32; d <= 10; d++) { const M = d % 5 === 0, red = d > 0; tick(deg(d), red ? R1 - 12 : R1, R1 + (M ? (d % 10 === 0 || d === 0 ? 31 : 22) : red ? 5 : 12), M ? 2.8 : 1.5); }
  [[-30, '-30'], [-25, '-25'], [-20, '-20'], [-15, '-15'], [-10, '-10'], [-5, '-5'], [0, '0'], [5, '+5'], [10, '+10']].forEach(([d, s]) => arcText(c, s, R1 + (d % 10 === 0 ? 36 : 29), deg(d), 24));
  arcText(c, '-∞', R1 + 35, -51.2, 24);
  // volts
  arc(R2, -49.4, vdeg(3), 2.6, INK); tick(-49.4, R2 - 1, R2 + 26, 2.6);
  [.05, .2, .3, .4, .6, .7, .8, .9, 1.5].forEach(v => tick(vdeg(v), R2, R2 + 11, 1.5));
  [[.1, '0.1'], [.5, '0.5'], [1, '1.0'], [2, '2.0'], [3, '3.0']].forEach(([v, s]) => { tick(vdeg(v), R2, R2 + 26, 2.8); arcText(c, s, R2 + 31, vdeg(v), 23); });
  arcText(c, '0', R2 + 31, -49.4, 23);
  // 0 dB ≙ 1 V
  c.font = `500 37px ${FONT}`; c.textAlign = 'center'; c.fillText('0dB', -46, -262); c.fillText('1V', 58, -262);
  c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(2, -266); c.lineTo(20, -266); c.moveTo(2, -272); c.lineTo(20, -272); c.moveTo(3, -279); c.lineTo(11, -287); c.lineTo(19, -279); c.stroke();
}

function renderFace() {                                        // carátula translúcida: la lámpara está abajo, detrás de la perilla
  const K = 1.6, cv = canvas(FACE.width * K, FACE.height * K);
  const q = cv.getContext('2d'), img = q.createImageData(cv.width, cv.height), D = img.data;
  const C = [[0, 240, 138, 6], [.17, 254, 162, 24], [.34, 255, 176, 66], [.52, 255, 193, 116], [.74, 255, 218, 170], [1, 255, 248, 230]];
  const rnd = xorshift(31337);
  for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) {
    const x = i / K - 410, y = j / K - 635, d = Math.hypot(x * .92, y + 190), rim = WIN.r - Math.hypot(x, y - WIN.y);
    let L = 1.04 * Math.exp(-Math.pow(d / 318, 1.6)) + .045;
    const edge = rim < 24 && y < -150;                         // pared del acrílico, vista como un aro más claro
    L += edge ? .10 : -.10 * Math.exp(-(rim - 24) / 26);
    L = clamp(L + (rnd() - .5) * .018, 0, 1);
    let k = 1; while (C[k][0] < L && k < C.length - 1) k++;
    const a = C[k - 1], b = C[k], f = (L - a[0]) / (b[0] - a[0]), o = (j * cv.width + i) * 4, m = 1 - .55 * Math.exp(-((rim - 24) ** 2) / 2.2) * (y < -150) - .35 * Math.exp(-Math.max(rim, 0) / 2.5);
    D[o] = (a[1] + (b[1] - a[1]) * f) * m; D[o + 1] = (a[2] + (b[2] - a[2]) * f) * m * (edge ? .97 : 1); D[o + 2] = (a[3] + (b[3] - a[3]) * f) * m * (edge ? .7 : 1); D[o + 3] = 255;
  }
  q.putImageData(img, 0, 0); q.scale(K, K); q.translate(410, 635); print(q);
  [[-330, -158], [330, -158]].forEach(([x, y]) => {            // tornillos de latón de la carátula
    const g = q.createRadialGradient(x - 5, y - 6, 1, x, y, 19); g.addColorStop(0, '#f2cf86'); g.addColorStop(.5, '#a8722a'); g.addColorStop(1, '#4e2c0a');
    q.fillStyle = g; q.beginPath(); q.arc(x, y, 18, 0, 7); q.fill(); q.strokeStyle = 'rgba(40,18,2,.8)'; q.lineWidth = 4; q.beginPath(); q.moveTo(x - 11, y + 8); q.lineTo(x + 11, y - 8); q.stroke();
  });
  return cv;
}

function ring() {                                              // bisel torneado, sombreado por píxel
  const N = 1120, K = 1.2, cv = canvas(N, N);
  const q = cv.getContext('2d'), img = q.createImageData(N, N), D = img.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5 - N / 2) / K, y = (j + .5 - N / 2) / K, r = Math.hypot(x, y); if (r > RING.r + 1) continue;
    const nx = x / r, ny = y / r, up = -ny, lit = Math.max(0, -nx * .35 + up * .94); let v;
    if (r > 448) { const t = (r - 448) / 18; v = 96 + 66 * lit + 70 * Math.pow(lit, 5) - 34 * Math.max(0, ny) - 26 * t; }          // costado que cae hacia el panel
    else if (r > 431) { v = 168 + 34 * up + 58 * Math.pow(lit, 4) + 26 * Math.pow(Math.max(0, nx * .8 - .1), 3); }                   // chaflán
    else v = 167 + 9 * up - 5 * nx + 8 * Math.exp(-(((r - 429) / 2) ** 2));                                                        // cara satinada
    v += (Math.random() - .5) * 5 + Math.sin(r * 9) * .7;
    const o = (j * N + i) * 4; D[o] = v * .985; D[o + 1] = v; D[o + 2] = v * 1.012; D[o + 3] = 255 * clamp((RING.r - r) * K + .5, 0, 1);
  }
  q.putImageData(img, 0, 0); return [cv, N / K];
}

function paintPlate(q, win) {
  // sombra del instrumento sobre el panel
  [[70, 18, .34], [26, 10, .38], [8, 4, .45]].forEach(([b, dy, a]) => { q.save(); q.shadowColor = `rgba(0,0,0,${a})`; q.shadowBlur = b * S; q.shadowOffsetY = dy * S; q.fillStyle = '#444'; q.beginPath(); q.arc(0, RING.y, RING.r - 4, 0, 7); q.fill(); q.restore(); });
  const [rg, sz] = ring(); q.drawImage(rg, -sz / 2, RING.y - sz / 2, sz, sz);
  q.strokeStyle = 'rgba(255,255,255,.5)'; q.lineWidth = 2.4; q.save(); q.translate(0, 1.6); q.stroke(win); q.restore();       // borde de la abertura
  q.strokeStyle = 'rgba(60,40,20,.55)'; q.lineWidth = 2; q.stroke(win);
}

function front(c, brush) {                                            // perilla y tornillos, por delante de la ventana
  [-297, 297].forEach(x => {
    const y = -46, r = 49;
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 22 * S; c.shadowOffsetY = 9 * S; c.fillStyle = '#777'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
    for (let a = 0; a < 72; a++) { const t = a / 72 * 2 * Math.PI, up = -Math.sin(t); c.strokeStyle = `rgb(${a % 2 ? 120 + 70 * up : 70 + 40 * up},${a % 2 ? 118 + 62 * up : 68 + 34 * up},${a % 2 ? 116 + 54 * up : 66 + 28 * up})`; c.lineWidth = 4.4; c.beginPath(); c.moveTo(x + Math.cos(t) * 43, y + Math.sin(t) * 43); c.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); c.stroke(); }
    const g = c.createLinearGradient(x - 30, y - 42, x + 26, y + 44); g.addColorStop(0, '#d2d3d4'); g.addColorStop(.5, '#a9abad'); g.addColorStop(1, '#8c8e90'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 44, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,186,120,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 45, x < 0 ? -1.5 : -2.6, x < 0 ? -.5 : -1.6); c.stroke();
  });
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 46 * S; c.shadowOffsetY = 18 * S; c.fillStyle = '#666'; c.fill(knob(6)); c.restore();
  // costado torneado: arriba toma el reflejo naranja de la ventana
  c.fillStyle = lin(c, 0, -170, 0, 180, [[0, '#e2a27c'], [.06, '#c9a08a'], [.2, '#c4c2c0'], [.6, '#b4b5b6'], [.85, '#6a6b6d'], [1, '#4c4d4f']]); c.fill(knob(0));
  c.save(); c.clip(knob(0)); c.fillStyle = lin(c, -252, 0, 252, 0, [[0, 'rgba(255,255,255,.35)'], [.07, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,0)'], [.94, 'rgba(255,255,255,.0)'], [1, 'rgba(255,255,255,.45)']]); c.fillRect(-260, -180, 520, 380); c.restore();
  const top = knob(2, .945);
  c.fillStyle = lin(c, -160, -160, 150, 170, [[0, '#b9bbbd'], [.45, '#a6a8aa'], [1, '#94969a']]); c.fill(top);
  c.save(); c.clip(top); c.globalAlpha = .55; c.fillStyle = c.createPattern(brush, 'repeat'); c.fillRect(-260, -180, 520, 380); c.restore();
  c.strokeStyle = lin(c, 0, -155, 0, 170, [[0, 'rgba(255,232,214,.9)'], [.35, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,.08)']]); c.lineWidth = 1.8; c.stroke(top);
}

export default {
  name: 'Nagra Modulometer (dual needle)',
  order: 70,
  view: VIEW,
  motion: { type: 'needle', stiffness: 430 },
  setup() {
    const win = windowPath();
    const brush = brushedTile({ seed: 4242, count: 6500, length: [60, 520], thickness: [.5, .9], light: ['255,255,255', .01, .05], dark: ['0,0,0', .008, .036] });
    return { win, brush, plate: layer(VIEW, S, q => paintPlate(q, win)), face: renderFace(), fore: layer(FRONT, S, q => front(q, brush)) };
  },
  draw(c, { db }, { win, brush, plate, face, fore }) {
    const X = -5000, W = 10000;
    // panel de aluminio cepillado
    c.fillStyle = lin(c, 0, -1500, 0, 1100, [[0, '#8b8c8e'], [.3, '#b3b4b6'], [.5, '#a5a6a8'], [.8, '#8d8e90'], [1, '#747577']]); c.fillRect(X, -4000, W, 8000);
    c.fillStyle = c.createPattern(brush, 'repeat'); c.fillRect(X, -4000, W, 8000);
    c.fillStyle = lin(c, -1500, 0, 1500, 0, [[0, 'rgba(0,0,0,.42)'], [.28, 'rgba(0,0,0,.06)'], [.42, 'rgba(255,255,255,.08)'], [.62, 'rgba(255,255,255,0)'], [.75, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,.46)']]); c.fillRect(X, -4000, W, 8000);
    drawLayer(c, plate, VIEW);
    c.save(); c.clip(win); drawLayer(c, face, FACE);
    for (let i = 0; i < 2; i++) {                              // las dos agujas, canal izquierdo y derecho, sobre el mismo eje
      const a = deg(db[i]) + (i ? .35 : -.35);              // apenas separadas en reposo para que se vean las dos
      c.strokeStyle = i ? '#4a1509' : '#1d0f06'; c.lineWidth = 4.2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...at(a, 120)); c.lineTo(...at(a, LEN)); c.stroke();
    }
    // espesor del bisel sobre la carátula y brillo del vidrio
    c.strokeStyle = 'rgba(70,30,4,.16)'; [26, 14, 6].forEach(w => { c.lineWidth = w; c.stroke(win); });
    c.fillStyle = lin(c, -260, -600, 120, -240, [[0, 'rgba(255,255,255,0)'], [.35, 'rgba(255,255,255,.10)'], [.6, 'rgba(255,255,255,.04)'], [.61, 'rgba(255,255,255,0)']]); c.fillRect(-410, -635, 820, 510);
    c.restore();
    drawLayer(c, fore, FRONT);
  }
};
