// Live voice probe (downloads models on first run): speaks a sentence, then transcribes it back.
const v = require('../src/voice');
(async () => {
  console.time('speak');
  const mp3 = await v.speak('Big moments make everyone nervous, it means you care. 💛 Try this now: breathe in for four, hold four, out for four.');
  console.timeEnd('speak'); console.log('mp3 bytes', mp3.length);
  require('fs').writeFileSync(require('os').tmpdir() + '/amigo-test.mp3', mp3);
  console.time('listen'); const t = await v.transcribe(mp3); console.timeEnd('listen'); console.log('heard:', t);
})().catch(e => { console.error('ERR', e); process.exit(1); });
