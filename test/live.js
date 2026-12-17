const b = require('../src/brain');
(async () => { let i = 0; for (const m of ['hey!', 'yaar aaj bohot thak gaya', 'मुझे बहुत तनाव है', 'we shipped the release today!!', 'ugh this deadline is killing me', 'what languages can u speak']) { const t = Date.now(); const r = await b.respond(m, { id: 'u' + i++ }); console.log(`${m}\n  -> [${r.source}, ${r.lang}, ${Date.now()-t}ms] ${r.text}\n`); } })();
