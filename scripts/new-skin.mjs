// npm run new-skin -- my-amplifier "My Amplifier"
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { ID, SKINS_DIR, loadSkins } from './skins.mjs';

const [id, name = id] = process.argv.slice(2);
const path = `${SKINS_DIR}${id}.js`;
if (!id || !ID.test(id)) fail('Usage: npm run new-skin -- <id> ["Name in the selector"]\nThe id becomes the file name: lowercase letters, numbers and single hyphens.');
else if (existsSync(path)) fail(`skins/${id}.js already exists.`);
else if ((await loadSkins().catch(() => [])).some(({ skin }) => skin.name === name)) fail(`The name "${name}" is already used by another skin.`);
else {
  writeFileSync(path, readFileSync(`${SKINS_DIR}_template.js`, 'utf8').replace("'Template'", () => JSON.stringify(name)));
  console.log(`Created skins/${id}.js\nRun "npm run dev" and open http://localhost:8000/?demo&skin=${id}`);
}
function fail(text) { console.error(text); process.exitCode = 1; }
