const assert = require('assert');
process.env.AMIGO_LLM_URL = 'http://x/v1/chat/completions'; process.env.AMIGO_LLM_KEY = 'secret'; process.env.AMIGO_LLM_MODEL = 'm';
const brain = require('../src/brain'); let seen;
(async () => {
  global.fetch = async (u, o) => { seen = { u, auth: o.headers.Authorization, body: JSON.parse(o.body) }; return { ok: true, json: async () => ({ choices: [{ message: { content: 'hey, how is it going?' } }] }) }; };
  let r = await brain.respond('how is the weather going on your side', {});
  assert.strictEqual(r.text, 'hey, how is it going?'); assert.strictEqual(seen.auth, 'Bearer secret'); assert.strictEqual(seen.body.messages[0].role, 'system');
  seen = null; r = await brain.respond('I want to end my life', {}); assert.strictEqual(r.source, 'care'); assert.strictEqual(seen, null, 'distress never reaches the hosted model');
  global.fetch = async () => ({ ok: false, status: 500 }); r = await brain.respond('how is the weather going on your side', {});
  assert.strictEqual(r.source, 'template', 'provider failure falls back to templates');
  console.log('hosted model tests passed');
})();
