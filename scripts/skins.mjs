// Finds the skins and checks that each one follows the structure described in skins/README.md.
import { readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as esbuild from 'esbuild';

export const SKINS_DIR = fileURLToPath(new URL('../skins/', import.meta.url));
export const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const LAST = 1e9;      // place of the skins without "order"
const number = v => typeof v === 'number' && Number.isFinite(v);
const unknown = (value, known) => Object.keys(value).filter(k => !known.includes(k));
const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Returns the list of problems of a skin; empty when it is correct. */
export function problems(skin) {
  if (!isObject(skin)) return ['the file must have a default export with the skin object'];
  const list = [], need = (ok, text) => { if (!ok) list.push(text); };
  unknown(skin, ['name', 'order', 'view', 'motion', 'setup', 'draw']).forEach(k => list.push(`"${k}" is not part of the structure`));
  need(typeof skin.name === 'string' && skin.name.trim(), '"name" must be the text shown in the selector');
  need(skin.order === undefined || number(skin.order), '"order" must be a number, or be left out');
  if (!isObject(skin.view)) list.push('"view" must be { x, y, width, height }');
  else {
    need(['x', 'y', 'width', 'height'].every(k => number(skin.view[k])), '"view" needs x, y, width and height, all numbers');
    need(!(skin.view.width <= 0 || skin.view.height <= 0), '"view" width and height must be above zero');
    unknown(skin.view, ['x', 'y', 'width', 'height']).forEach(k => list.push(`"view.${k}" is not part of the structure`));
  }
  if (!isObject(skin.motion)) list.push('"motion" must be { type, stiffness }');
  else {
    need(['needle', 'bars'].includes(skin.motion.type), '"motion.type" must be "needle" or "bars"');
    need(number(skin.motion.stiffness) && skin.motion.stiffness > 0, '"motion.stiffness" must be a number above zero');
    unknown(skin.motion, ['type', 'stiffness']).forEach(k => list.push(`"motion.${k}" is not part of the structure`));
  }
  need(skin.setup === undefined || typeof skin.setup === 'function', '"setup" must be a function, or be left out');
  need(typeof skin.draw === 'function', '"draw" must be a function');
  return list;
}

// Joins each skin with the shared code it imports, always reading the files again: Node would keep the first version it saw.
async function compile(files, dir) {
  const { outputFiles } = await esbuild.build({
    entryPoints: files.map(f => dir + f), outdir: dir, bundle: true, write: false, format: 'esm', target: 'es2020', charset: 'utf8', logLevel: 'silent'
  });
  return outputFiles.map(f => f.text);
}

/** Loads every skin, in the order of the selector: [{ id, file, skin }]. Throws one Error that lists everything wrong. */
export async function loadSkins(dir = SKINS_DIR) {
  const errors = [], files = [], found = [], names = new Map();
  for (const entry of readdirSync(dir).sort()) {
    if (/^[_.]/.test(entry) || entry === 'README.md') continue;
    if (!entry.endsWith('.js')) errors.push(`${entry}: a skin is one .js file directly in this folder; the name of anything else must start with "_"`);
    else if (!ID.test(entry.slice(0, -3))) errors.push(`${entry}: the file name must use only lowercase letters, numbers and single hyphens`);
    else files.push(entry);
  }
  let code = [];
  try { code = await compile(files, dir); } catch (e) {
    if (!e.errors) throw e;
    for (const { text, location } of e.errors) errors.push(`${location ? `${basename(location.file)}:${location.line}:${location.column + 1}` : 'build'}: ${text}`);
  }
  for (const [i, text] of code.entries()) {
    const file = files[i];
    try {
      const { default: skin } = await import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`);
      const wrong = problems(skin);
      errors.push(...wrong.map(w => `${file}: ${w}`));
      if (wrong.length) continue;
      if (names.has(skin.name)) errors.push(`${names.get(skin.name)} and ${file}: both use the name "${skin.name}"`);
      names.set(skin.name, file);
      found.push({ id: file.slice(0, -3), file, skin });
    } catch (e) {
      const dom = e instanceof ReferenceError && /\b(document|window|Path2D|Image|ImageData|OffscreenCanvas|DOMMatrix)\b/.test(e.message);
      errors.push(`${file}: ${e?.message ?? e}${dom ? '. Create canvases and paths inside setup(), not when the file loads' : ''}`);
    }
  }
  if (!files.length && !errors.length) errors.push('there are no skins in the folder');
  if (errors.length) throw new Error('Some skins do not follow the structure (see skins/README.md):\n' + errors.map(e => '  skins/' + e).join('\n'));
  return found.sort((a, b) => (a.skin.order ?? LAST) - (b.skin.order ?? LAST) || a.skin.name.localeCompare(b.skin.name, 'en'));
}
