const assert = require('assert'); const http = require('http'); const web = require('../src/web'); const br = require('../src/breather');
const get = (port, p) => new Promise(r => http.get({ host: '127.0.0.1', port, path: p }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => r({ status: res.statusCode, body: d, type: res.headers['content-type'] })); }));
(async () => {
  const server = web.start(0); await new Promise(r => server.on('listening', r)); const port = server.address().port;
  const ok = await get(port, '/breather?min=7'); assert.strictEqual(ok.status, 200); assert.ok(/text\/html/.test(ok.type));
  assert.ok(/Time for a breather/.test(ok.body) && /You've earned it/.test(ok.body) && /keydown/.test(ok.body) && /7:00/.test(ok.body), 'title, any-key close, countdown');
  assert.ok(/@keyframes/.test(ok.body) && !/https?:\/\/(?!localhost)/.test(ok.body.replace(/https?:\/\/www\.w3\.org[^"']*/g, '')), 'pure CSS, nothing loaded from outside');
  assert.ok((await get(port, '/breather?min=999')).body.includes('30:00'), 'minutes are clamped');
  assert.ok((await get(port, '/breather?min=<script>')).body.includes('5:00'), 'junk falls back to 5');
  assert.strictEqual((await get(port, '/secret')).status, 404);
  assert.strictEqual(server.address().address, '127.0.0.1', 'local only');
  server.close();
  assert.strictEqual(web.openInBrowser('https://evil.example/x'), false); assert.strictEqual(web.openInBrowser('http://localhost:3939/breather?min=5; calc'), false);
  assert.strictEqual(web.urlFor(3939, 5), 'http://localhost:3939/breather?min=5');
  br.setPageUrl('http://localhost:3939/breather?min=5'); assert.ok(JSON.stringify(br.breatherView({ frame: 'x' })).includes('open_breather_page')); br.setPageUrl(null);
  assert.ok(!JSON.stringify(br.breatherView({ frame: 'x' })).includes('open_breather_page'));
  console.log('breather page tests passed');
})().catch(e => { console.error(e); process.exit(1); });
