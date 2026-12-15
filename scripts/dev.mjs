// Local server for working on the skins. The page is built again on every visit: edit, then reload the browser.
import { createServer } from 'node:http';

import { buildPage } from './build.mjs';

const port = Number(process.env.PORT) || 8000;
createServer(async (req, res) => {
  if (req.url.split('?')[0] !== '/') return res.writeHead(404).end();
  try {
    const { html } = await buildPage();
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
  } catch (e) {
    console.error(e.message);
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(e.message);
  }
}).on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Choose another one: PORT=8001 npm run dev` : e.message);
  process.exitCode = 1;
}).listen(port, 'localhost', async () => {
  console.log(`http://localhost:${port}/?demo            synthetic audio\nhttp://localhost:${port}/?skin=<id>&level=-20   one skin, needles held at -20 dB`);
  await buildPage().catch(e => console.error(e.message));
});
