// Yamaha M-5000: dibujo y medidas comunes a las dos versiones. Los colores están en el archivo de cada una.
import { canvas, clamp, interp, lcg, lin } from './_kit/index.js';

const PX = 360, PY = 688, TY = 470;               // pivote del meter izquierdo y fila de referencia (coords de la foto)
// posición horizontal de cada dB sobre la fila de marcas (las marcas están equiespaciadas, no la escala)
const XT = [[-70,20],[-60,88],[-55,148],[-50,183.7],[-45,219.4],[-40,255],[-35,290.8],[-30,326.5],[-25,362],[-20,398],[-15,433.5],[-10,469],[-5,505],[-3,541],[0,577],[3,612],[6,650]];
const angle = db => Math.atan((interp(XT, db) - PX) / (PY - TY));
const onRay = (db, y) => PX + (PY - y) * Math.tan(angle(db));
const TICKS = [-55,-50,-45,-40,-35,-30,-25,-20,-15,-10,-5,-3,0,3];
const LABELS = [[-60,'-60'],[-50,'-50'],[-40,'-40'],[-30,'-30'],[-20,'-20'],[-10,'-10'],[-3,'-3'],[0,'0'],[3,'+3']];
const PLABELS = [[-50,'0.001'],[-40,'0.01'],[-30,'0.1'],[-20,'1'],[-10,'10'],[-3,'50'],[0,'100']];
const FONT = '"Avenir Next","Futura","Helvetica Neue",Arial,sans-serif';

// Luz de un foco, con los perfiles medidos en la foto de referencia.
// Vertical: color de la luz en cada altura. Horizontal: intensidad según la distancia al centro del vúmetro.
const FACE_T = 311, FACE_B = 640, PW = 1040, PH = FACE_B - FACE_T;
function renderPool(T) {
  const S = 2, pool = canvas(PW * S, PH * S), q = pool.getContext('2d'); q.scale(S, S);
  q.fillStyle = lin(q, 0, 0, 0, PH, T.light);
  q.fillRect(0, 0, PW, PH);
  const rn = lcg(11);      // vetas finas del cepillado
  for (let i = 0; i < 5200; i++) {
    const y = rn() * PH, x = rn() * PW - 100, l = 40 + rn() * 260;
    q.fillStyle = rn() < .5 ? `rgba(255,190,120,${(.01 + rn() * .07) * T.grain})` : `rgba(0,0,0,${(.03 + rn() * .16) * T.grain})`;
    q.fillRect(x, y, l, .5 + rn() * .6);
  }
  const H = [[0, 1], [100, .98], [150, .93], [205, .81], [260, .6], [315, .33], [370, .15], [430, .07], [520, 0]];
  const stops = [...H.slice(1).reverse().map(([d, a]) => [.5 - d / PW, a]), ...H.map(([d, a]) => [.5 + d / PW, a])];
  q.globalCompositeOperation = 'destination-in';
  q.fillStyle = lin(q, 0, 0, PW, 0, stops.map(([o, a]) => [o, `rgba(0,0,0,${a})`])); q.fillRect(0, 0, PW, PH);
  return pool;
}

// cepillado horizontal del aluminio
function renderBrush() {
  const tex = canvas(512, 512), t = tex.getContext('2d'), rnd = lcg(7);
  for (let i = 0; i < 1800; i++) {
    const y = rnd() * 512, x = rnd() * 512, l = 40 + rnd() * 320;
    t.strokeStyle = rnd() < .5 ? `rgba(255,255,255,${.03 + rnd() * .07})` : `rgba(0,0,0,${.015 + rnd() * .05})`;
    t.lineWidth = 1; t.beginPath(); t.moveTo(x, y); t.lineTo(x + l, y); t.stroke();
    if (x + l > 512) { t.beginPath(); t.moveTo(x - 512, y); t.lineTo(x + l - 512, y); t.stroke(); }
  }
  return tex;
}

function meter(c, T, cx, name, db) {
  c.save(); c.translate(cx - PX, 0);
  c.fillStyle = T.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `600 21px ${FONT}`; c.letterSpacing = '2px';
  c.fillText(name, 357, 411);
  c.letterSpacing = '0px'; c.font = `500 21px ${FONT}`;
  LABELS.forEach(([d, t]) => c.fillText(t, onRay(d, 451), 451));
  c.strokeStyle = T.base; c.lineWidth = 4; c.lineCap = 'butt';             // línea base
  c.beginPath(); c.moveTo(25, 496); c.lineTo(695, 496); c.stroke();
  c.strokeStyle = T.ink; c.lineWidth = 2.1;                                // marcas de dB
  TICKS.forEach(d => { c.beginPath(); c.moveTo(onRay(d, 462), 462); c.lineTo(onRay(d, 488), 488); c.stroke(); });
  c.font = `600 13px ${FONT}`;                                                 // escala de potencia
  PLABELS.forEach(([d, t]) => c.fillText(t, onRay(d, 531), 531));
  c.fillText('POWER', 95, 529); c.fillText('W/8Ω', 630, 529);
  c.lineWidth = 1.4;
  TICKS.forEach(d => { c.beginPath(); c.moveTo(onRay(d, 507), 507); c.lineTo(onRay(d, 517), 517); c.stroke(); });
  c.font = `600 20px ${FONT}`; c.fillText('dB', 360, 566);

  // aguja
  const th = angle(clamp(db, -70, 6)), s = Math.sin(th), co = Math.cos(th);
  const len = 351, len0 = 0;   // largo fijo, anclado al pivote
  const pt = (l, o = 0) => [PX + l * s + o, PY - l * co + o * .6];
  c.save();
  c.beginPath(); c.rect(-200, 200, 1000, 504); c.arc(PX, PY, 95, 0, 2 * Math.PI); c.clip('evenodd');
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(70,40,20,.2)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(...pt(len0, 4)); c.lineTo(...pt(len, 4)); c.stroke();
  c.shadowColor = 'rgba(255,70,20,.8)'; c.shadowBlur = 6;
  c.strokeStyle = T.needle; c.lineWidth = 2;
  c.beginPath(); c.moveTo(...pt(len0)); c.lineTo(...pt(len)); c.stroke();
  c.restore();
  c.restore();
}

// ventana (coordenadas pasadas de la foto a las del diseño)
function drawWindow(c, T, db, { pool, brush }) {
  const FL = -125, FR = 1626, WT = 239, FT = 273, FB = 688, WB = 726, CX = [360, 1141];
  const w = FR - FL;
  // marco: bisel superior e inferior
  c.fillStyle = T.frame; c.fillRect(FL - 8, WT, w + 16, WB - WT);
  c.fillStyle = lin(c, 0, WT, 0, FT, T.frameTop); c.fillRect(FL - 8, WT, w + 16, FT - WT);
  c.fillStyle = lin(c, 0, FB, 0, WB, T.frameBot); c.fillRect(FL - 8, FB, w + 16, WB - FB);
  // cara
  c.save(); c.beginPath(); c.rect(FL, FT, w, FB - FT); c.clip();
  c.fillStyle = lin(c, 0, FT, 0, FB, T.face); c.fillRect(FL, FT, w, FB - FT);
  c.globalAlpha = T.faceTexA; c.fillStyle = c.createPattern(brush, 'repeat'); c.fillRect(FL, FACE_T, w, FACE_B - FACE_T); c.globalAlpha = 1;
  c.globalCompositeOperation = T.lightMode;
  CX.forEach(x => {
    c.drawImage(pool, x - PW / 2, FACE_T, PW, PH);
    c.globalAlpha = T.edgeLight; c.drawImage(pool, 0, 0, pool.width, 40, x - PW / 2, 285, PW, 8);      // brillo en el canto del vidrio
    c.globalAlpha = T.stripLight; c.drawImage(pool, 0, 0, pool.width, 40, x - PW / 2, 276, PW, FACE_T - 276);
    c.globalAlpha = 1;
  });
  c.restore();
  // filo dorado del vidrio, más encendido sobre cada foco
  c.fillStyle = T.edge; c.fillRect(FL, FT - 1, w, 2);
  CX.forEach(x => { c.fillStyle = lin(c, x - 380, 0, x + 380, 0, [[0, `rgba(${T.edgeHot},0)`], [.5, `rgba(${T.edgeHot},.8)`], [1, `rgba(${T.edgeHot},0)`]]); c.fillRect(x - 380, FT - 1, 760, 2); });
  c.fillStyle = T.side; c.fillRect(FL, FACE_T, 1.5, FB - FACE_T); c.fillRect(FR - 1.5, FACE_T, 1.5, FB - FACE_T);

  meter(c, T, CX[0], 'LEFT', db[0]);
  meter(c, T, CX[1], 'RIGHT', db[1]);

  // repisa de vidrio
  c.fillStyle = lin(c, 0, FACE_B - 6, 0, FB, T.ledge);
  c.fillRect(FL, FACE_B - 6, w, FB - FACE_B + 6);
  c.save(); c.globalCompositeOperation = T.lightMode;
  CX.forEach(x => { c.globalAlpha = T.ledgeLight; c.drawImage(pool, 0, 10, pool.width, 60, x - PW / 2, FACE_B - 2, PW, 36); });
  c.restore();
  CX.forEach((x, i) => cap(c, T, x, i ? -1 : 1, FACE_B + 6, FB));
  // destellos de las lámparas en el borde de la repisa: [posición, ancho]
  [[[-222, 8], [-177, 14], [-148, 7], [-121, 16], [-67, 17], [-17, 18], [12, 8], [40, 14], [138, 17], [192, 10], [242, 13]],
   [[-240, 16], [-181, 22], [-121, 14], [-62, 18], [-12, 12], [24, 16], [64, 12], [120, 18], [174, 12]]].forEach((l, i) => l.forEach(([dx, ww]) => {
    const a = 1 - Math.abs(dx) / 340;
    c.save(); c.shadowColor = T.sparkGlow; c.shadowBlur = 5; c.fillStyle = `rgba(${T.spark},${a})`;
    c.beginPath(); c.ellipse(CX[i] + dx, FB - 7, ww / 2, 1.7, 0, 0, 7); c.fill(); c.restore();
  }));
  c.fillStyle = T.ledgeLine; c.fillRect(FL, FB - 1, w, 1.2);
}

// media cúpula: aro iluminado de un lado (dir) y cortado por la repisa, que desplaza la parte de abajo
function cap(c, T, x, dir, cutY, FB) {
  const R0 = 95;
  const arc = (top, h, sy, fill) => {
    c.save(); c.beginPath(); c.rect(x - 130, top, 260, h); c.clip();
    c.translate(x, FB); c.scale(dir, sy);
    c.beginPath(); c.arc(0, 0, R0, Math.PI, 2 * Math.PI); c.closePath(); c.fillStyle = fill; c.fill();
    c.shadowColor = T.ringGlow; c.shadowBlur = 9;
    c.beginPath(); c.arc(0, 0, R0, Math.PI, 2 * Math.PI); c.arc(0, 3, R0 - 6, 2 * Math.PI, Math.PI, true); c.closePath();   // más grueso arriba
    c.fillStyle = lin(c, -R0, 0, R0, 0, T.ring); c.fill();
    c.restore();
  };
  arc(FB - 130, cutY - FB + 130, 1, T.capTop);
  arc(cutY, FB - cutY, .74, T.capLow);
}

/** Skin for one version of the amplifier. `T` holds its colours; see yamaha-m5000-silver.js. */
export const yamahaM5000 = ({ name, order, colors: T }) => ({
  name,
  order,
  view: { x: -180, y: 190, width: 1860, height: 580 },
  motion: { type: 'needle', stiffness: 380 },
  setup: () => ({ pool: renderPool(T), brush: renderBrush() }),
  draw(c, { db }, art) {
    const X = -6000, W = 13440;
    // frente de aluminio cepillado
    c.fillStyle = lin(c, 0, 190, 0, 770, T.panel); c.fillRect(X, -3000, W, 6000);
    c.globalAlpha = T.texA; c.fillStyle = c.createPattern(art.brush, 'repeat'); c.fillRect(X, -3000, W, 6000); c.globalAlpha = 1;
    drawWindow(c, T, db, art);
  }
});
