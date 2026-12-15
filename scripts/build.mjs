// Joins web/ and skins/ into a single HTML file without dependencies: dist/index.html.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import * as esbuild from 'esbuild';

import { SKINS_DIR, loadSkins } from './skins.mjs';

const at = path => fileURLToPath(new URL('../' + path, import.meta.url));

// "virtual:skins" is the list of every skin in the folder, so adding one does not require touching any other file
const skinsPlugin = skins => ({
  name: 'skins',
  setup(build) {
    build.onResolve({ filter: /^virtual:skins$/ }, () => ({ path: 'skins', namespace: 'skins' }));
    build.onLoad({ filter: /.*/, namespace: 'skins' }, () => ({
      resolveDir: SKINS_DIR,
      contents: skins.map(({ file }, i) => `import s${i} from './${file}';`).join('\n')
        + `\nexport default [${skins.map(({ id }, i) => `{ id: '${id}', ...s${i} }`).join(', ')}];`
    }));
  }
});

/** Returns the finished page: { html, skins }. */
export async function buildPage() {
  const skins = await loadSkins();
  const { outputFiles: [script] } = await esbuild.build({
    entryPoints: [at('web/main.js')], bundle: true, write: false, format: 'iife', target: 'es2020', charset: 'utf8',
    logLevel: 'silent', plugins: [skinsPlugin(skins)]
  });
  const parts = { '/* styles */': readFileSync(at('web/style.css'), 'utf8'), '/* script */': script.text };
  let html = readFileSync(at('web/index.html'), 'utf8');
  for (const [mark, text] of Object.entries(parts)) {
    if (!html.includes(mark)) throw new Error(`web/index.html lost its "${mark}" mark`);
    html = html.replace(mark, () => text);
  }
  return { html, skins };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { html, skins } = await buildPage();
    mkdirSync(at('dist'), { recursive: true });
    writeFileSync(at('dist/index.html'), html);
    console.log(`dist/index.html: ${skins.length} skins, ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
