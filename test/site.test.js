const assert = require('assert'); const fs = require('fs'); const os = require('os'); const path = require('path'); const http = require('http');
const site = require('../src/site'); const { App } = require('@slack/bolt');
const get = (port, p) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port, path: p }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: d })); }).on('error', reject));

(async () => {
  // single workspace stays the default
  let o = site.appOptions({ SLACK_BOT_TOKEN: 'xoxb-test', SLACK_APP_TOKEN: 'xapp-test' }, { scopes: [], dataDir: os.tmpdir() });
  assert.strictEqual(o.distributed, false); assert.strictEqual(o.options.token, 'xoxb-test'); assert.strictEqual(o.options.clientId, undefined);

  // installation store: one record per workspace, deleted on uninstall, file readable by the owner only
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amigo-inst-')); const st = site.installationStore(dir);
  await st.storeInstallation({ team: { id: 'T1' }, bot: { token: 'xoxb-fake-1' }, user: { id: 'U1' } });
  await st.storeInstallation({ team: { id: 'T2' }, bot: { token: 'xoxb-fake-2' }, user: { id: 'U2' } });
  assert.strictEqual((await st.fetchInstallation({ teamId: 'T2' })).bot.token, 'xoxb-fake-2'); assert.strictEqual(st.count(), 2);
  await st.storeInstallation({ enterprise: { id: 'E1' }, team: { id: 'T9' }, isEnterpriseInstall: true, bot: { token: 'xoxb-fake-e' }, user: { id: 'U9' } });
  assert.strictEqual((await st.fetchInstallation({ enterpriseId: 'E1', isEnterpriseInstall: true })).bot.token, 'xoxb-fake-e');
  await st.deleteInstallation({ teamId: 'T1' }); await assert.rejects(() => st.fetchInstallation({ teamId: 'T1' }), /No installation/);
  assert.strictEqual(site.installationStore(dir).count(), 2, 'survives a restart');
  if (process.platform !== 'win32') assert.strictEqual(fs.statSync(path.join(dir, 'installations.json')).mode & 0o077, 0, 'token file is private');

  // pages
  const land = site.landingPage({ feedbackUrl: 'https://forms.gle/abc123' });
  assert.ok(land.includes('href="/slack/install"') && land.includes('https://forms.gle/abc123') && /not a therapist/i.test(land));
  assert.ok(!/<script|https?:\/\/(?!forms\.gle)/i.test(land), 'no scripts or external resources');
  assert.ok(!site.landingPage({ feedbackUrl: 'javascript:alert(1)' }).includes('javascript:'), 'unsafe feedback link is dropped');
  assert.ok(!site.landingPage({ feedbackUrl: 'https://x.com/"><script>' }).includes('<script>'));
  assert.ok(/forget/.test(site.privacyPage()) && /not saved or logged/.test(site.privacyPage()));
  assert.ok(site.welcomeText('https://forms.gle/abc123').includes('forms.gle') && !site.welcomeText().includes('undefined'));

  // Bolt in public-install mode: the real receiver serves the pages and starts OAuth with the right scopes
  const env = { SLACK_APP_TOKEN: 'xapp-1-test', SLACK_CLIENT_ID: '123.456', SLACK_CLIENT_SECRET: 'sec', SLACK_STATE_SECRET: 'state', AMIGO_FEEDBACK_URL: 'https://forms.gle/abc123' };
  o = site.appOptions(env, { scopes: ['chat:write', 'im:history'], dataDir: dir });
  assert.strictEqual(o.distributed, true); assert.strictEqual(o.options.token, undefined, 'no shared bot token in public mode');
  const app = new App(o.options); const server = app.receiver.httpServer; assert.ok(server, 'receiver exposes the HTTP server');
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  try {
    let r = await get(port, '/'); assert.strictEqual(r.status, 200); assert.ok(r.body.includes('Add to Slack')); assert.ok(/text\/html/.test(r.headers['content-type']));
    r = await get(port, '/privacy'); assert.strictEqual(r.status, 200);
    r = await get(port, '/healthz'); assert.strictEqual(r.body, 'ok');
    r = await get(port, '/nope'); assert.strictEqual(r.status, 404);
    r = await get(port, '/slack/install'); assert.strictEqual(r.status, 200); assert.ok(r.body.includes('slack.com/oauth/v2/authorize') && r.body.includes('client_id=123.456') && /scope=chat(%3A|:)write/.test(r.body), 'install page links to Slack with the app scopes');
    r = await get(port, '/slack/oauth_redirect?code=x&state=bad'); assert.ok(r.status >= 400, 'a forged state is rejected');
  } finally { server.close(); }
  console.log('site tests passed');
})().catch(e => { console.error(e); process.exit(1); });
