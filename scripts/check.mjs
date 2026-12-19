// Checks every skin without a browser: its structure, and a trial run of setup() and draw() over the whole range on a simulated canvas.
import { loadSkins } from './skins.mjs';

// Canvas methods that only draw or change state, with the number of arguments a browser requires
const METHODS = {
  arc: 5, arcTo: 5, beginPath: 0, bezierCurveTo: 6, clearRect: 4, clip: 0, closePath: 0, drawImage: 3, ellipse: 7, fill: 0, fillRect: 4, fillText: 3,
  lineTo: 2, moveTo: 2, putImageData: 3, quadraticCurveTo: 4, rect: 4, reset: 0, resetTransform: 0, restore: 0, rotate: 1, roundRect: 4, save: 0, scale: 2,
  setLineDash: 1, setTransform: 0, stroke: 0, strokeRect: 4, strokeText: 3, transform: 6, translate: 2
};
const PATH = ['arc', 'arcTo', 'bezierCurveTo', 'closePath', 'ellipse', 'lineTo', 'moveTo', 'quadraticCurveTo', 'rect', 'roundRect'];
const RADII = { arc: [2], arcTo: [4], ellipse: [2, 3], createRadialGradient: [2, 5] };      // which arguments cannot be negative
const DEFAULTS = {
  direction: 'ltr', fillStyle: '#000000', filter: 'none', font: '10px sans-serif', fontKerning: 'auto', globalAlpha: 1, globalCompositeOperation: 'source-over',
  imageSmoothingEnabled: true, imageSmoothingQuality: 'low', letterSpacing: '0px', lineCap: 'butt', lineDashOffset: 0, lineJoin: 'miter', lineWidth: 1, miterLimit: 10,
  shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)', shadowOffsetX: 0, shadowOffsetY: 0, strokeStyle: '#000000', textAlign: 'start', textBaseline: 'alphabetic', wordSpacing: '0px'
};
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]+|[a-z-]+\(.+\))$/i;

const show = v => typeof v === 'string' ? `"${v.slice(0, 40)}"` : typeof v === 'object' && v ? '{…}' : String(v);
const invalid = v => v === undefined || (typeof v === 'number' && !Number.isFinite(v)) || (Array.isArray(v) && v.some(invalid));
function inspect(name, args, required = 0) {
  const call = `${name}(${args.map(show).join(', ')})`;
  if (args.length < required) throw new Error(`${call} needs at least ${required} arguments`);
  if ((name === 'fillText' || name === 'strokeText' ? args.slice(1) : args).some(invalid)) throw new Error(`${call} received a value that is not valid`);
  if (RADII[name]?.some(i => args[i] < 0)) throw new Error(`${call} received a negative radius`);
}
function inspectColor(where, color) {
  if (typeof color !== 'string' || !COLOR.test(color.trim()) || /NaN|undefined|Infinity/.test(color)) throw new Error(`${where}: ${show(color)} is not a color`);
}

let canvases = 0;
class Canvas {
  #context;
  width = 300; height = 150;
  constructor() { canvases++; this.#context = context(this); }
  getContext() { return this.#context; }
}
function inspectImage(name, image) {
  if (!(image instanceof Canvas)) throw new Error(`${name}() did not receive a canvas`);
  if (!(Math.trunc(image.width) > 0 && Math.trunc(image.height) > 0)) throw new Error(`${name}() received a canvas of ${image.width} × ${image.height}`);
}

const gradient = () => ({
  addColorStop(...args) {
    const [offset, color] = args;
    if (!(offset >= 0 && offset <= 1)) throw new Error(`addColorStop(${args.map(show).join(', ')}): the offset must be between 0 and 1`);
    inspectColor(`addColorStop(${offset})`, color);
  }
});
class Matrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  static { for (const m of ['inverse', 'multiply', 'rotate', 'scale', 'translate', 'multiplySelf', 'rotateSelf', 'scaleSelf', 'translateSelf']) this.prototype[m] = function () { return this; }; }
}
class Pixels {
  constructor(...args) {
    const given = typeof args[0] === 'object';
    [this.width, this.height] = (given ? [args[1], args[2] ?? args[0].length / 4 / args[1]] : args).map(Math.trunc);
    if (!(this.width > 0 && this.height > 0)) throw new Error(`image data of ${args.filter(a => typeof a !== 'object').join(' × ')} pixels`);
    this.data = given ? args[0] : new Uint8ClampedArray(this.width * this.height * 4);
  }
}

function context(canvas) {
  const c = { ...DEFAULTS, canvas }, stack = [];
  const state = () => Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, c[k]]));
  for (const [name, required] of Object.entries(METHODS)) c[name] = (...args) => {
    inspect(name, args, required);
    if (name === 'drawImage') inspectImage(name, args[0]);
    if (name === 'save') stack.push(state());
    if (name === 'reset') { stack.length = 0; Object.assign(c, DEFAULTS); }
    if (name === 'restore') { if (!stack.length) throw new Error('restore() without its save()'); Object.assign(c, stack.pop()); }
  };
  for (const [name, required] of [['createLinearGradient', 4], ['createRadialGradient', 6], ['createConicGradient', 3]]) c[name] = (...args) => { inspect(name, args, required); return gradient(); };
  c.createPattern = image => { inspectImage('createPattern', image); return { setTransform() {} }; };
  c.createImageData = (...args) => args.length === 1 ? new Pixels(args[0].width, args[0].height) : new Pixels(...args);
  c.getImageData = (x, y, width, height) => new Pixels(width, height);
  c.getTransform = () => new Matrix();
  c.getLineDash = () => [];
  c.isPointInPath = c.isPointInStroke = () => false;
  c.measureText = text => {
    const width = String(text).length * 10;
    return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, fontBoundingBoxAscent: 9, fontBoundingBoxDescent: 3 };
  };
  return new Proxy(c, {
    get(target, key) { return key === 'depth' ? stack.length : target[key]; },
    set(target, key, value) {
      if (invalid(value)) throw new Error(`${String(key)} = ${value} is not valid`);
      if (/^(fillStyle|strokeStyle|shadowColor)$/.test(key) && typeof value !== 'object') inspectColor(key, value);
      target[key] = value;
      return true;
    }
  });
}

class Path {
  constructor(path) { if (path === null || (arguments.length && path === undefined)) throw new Error(`new Path2D(${path})`); }
  addPath() {}
  static { for (const m of PATH) this.prototype[m] = (...args) => inspect(m, args, METHODS[m]); }
}

const notPromise = (name, value) => { if (typeof value?.then === 'function') { value.then(null, () => {}); throw new Error(`${name} cannot be async`); } return value; };

let failed = false;
try {
  const skins = await loadSkins();      // before simulating the browser: a skin cannot need it just to load
  Object.assign(globalThis, {
    DOMMatrix: Matrix, ImageData: Pixels, Path2D: Path,
    document: {
      createElement(tag) {
        if (tag !== 'canvas') throw new Error(`skins can only create canvases, not <${tag}>`);
        return new Canvas();
      }
    }
  });
  for (const { file, skin } of skins) {
    let where = 'setup()';
    try {
      const art = notPromise('setup()', skin.setup?.());
      const c = new Canvas().getContext('2d'), prepared = canvases, wave = [new Float32Array(2048), new Float32Array(2048)];
      for (let db = -62; db <= 6; db += .5) {
        where = `draw() at ${db} dB`;
        [db, -56 - db].forEach((d, ch) => wave[ch].forEach((_, i) => { wave[ch][i] = 10 ** (d / 20) * Math.SQRT2 * Math.sin(i / (7 + ch)); }));
        notPromise('draw()', skin.draw(c, { db: [db, -56 - db], peak: [Math.max(db, -20), 6], wave }, art));
        if (c.depth) throw new Error('save() without its restore()');
        if (canvases > prepared) throw new Error('creates a canvas on every frame; prepare it in setup()');
      }
      console.log(`ok     skins/${file}`);
    } catch (e) { failed = true; console.error(`FAILED skins/${file}: ${where}: ${e?.message ?? e}`); }
  }
} catch (e) { failed = true; console.error(e?.message ?? e); }
if (failed) process.exitCode = 1;
