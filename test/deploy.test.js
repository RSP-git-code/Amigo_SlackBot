const assert = require('assert'); const { execFileSync } = require('child_process'); const path = require('path');
const run = (env, code) => execFileSync(process.execPath, ['-e', code], { cwd: path.join(__dirname, '..'), env: { ...process.env, ...env }, encoding: 'utf8' }).trim();
const cfg = env => JSON.parse(run(env, "const b=require('./src/brain');console.log(JSON.stringify(b.config))"));
let c = cfg({ AMIGO_VOICE: 'false', AMIGO_BREATHER_PAGE: 'off', AMIGO_BREATHER_AUTOOPEN: '0', AMIGO_DAILY_CAP: '10' });
assert.strictEqual(c.voice, false); assert.strictEqual(c.breather_page, false); assert.strictEqual(c.breather_autoopen, false); assert.strictEqual(c.daily_nudge_cap, 10);
c = cfg({ AMIGO_VOICE: 'true', AMIGO_DAILY_CAP: 'lots' }); assert.strictEqual(c.voice, true); assert.strictEqual(c.daily_nudge_cap, require('../config.json').daily_nudge_cap, 'a bad cap value is ignored');
const os = require('os'), fs = require('fs'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amigo-'));
run({ AMIGO_DATA_DIR: dir }, "require('./src/store').set('U1',{nickname:'x'})"); assert.ok(fs.existsSync(path.join(dir, 'users.json')), 'data goes to AMIGO_DATA_DIR');
console.log('deploy config tests passed');
