const assert = require('assert');
const b = require('../src/brain');
const off = { askOllama: async () => null }; // simulate Ollama down
(async () => {
  assert.strictEqual(b.detectLanguage('I am so tired today'), 'en');
  assert.strictEqual(b.detectLanguage('yaar aaj bohot thak gaya'), 'hinglish');
  assert.strictEqual(b.detectLanguage('मैं बहुत थक गया हूँ'), 'hi');
  assert.strictEqual(b.detectLanguage('我很累'), 'unsupported');
  assert.ok(b.isDistress('i want to die'));
  assert.ok(b.isDistress('मैं मरना चाहता हूँ'));
  assert.ok(!b.isDistress('this deadline is killing me'));
  assert.strictEqual(b.classify('fuck this deadline'), 'frustrated');
  assert.strictEqual(b.classify('so stressed about the deadline'), 'stressed');
  assert.strictEqual(b.classify('hello!'), 'greeting');
  let r = await b.respond('i want to end my life', {}, { askOllama: async () => { throw new Error('model must not run on distress'); } });
  assert.strictEqual(r.source, 'care');
  r = await b.respond('hey', {}, off); assert.strictEqual(r.source, 'template');
  r = await b.respond('yaar bohot stress hai', {}, off); assert.strictEqual(r.lang, 'hinglish');
  r = await b.respond('hello', { language: 'hi' }, off); assert.strictEqual(r.lang, 'hi');
  r = await b.respond('我很累', {}, off); assert.ok(/English/.test(r.text)); // model off -> friendly fallback
  r = await b.respond('我很累', {}, { askOllama: async () => '辛苦了，休息一下吧。' }); assert.strictEqual(r.source, 'ollama');
  r = await b.respond('hey', {}, { askOllama: async () => 'you are a fucking idiot' }); assert.strictEqual(r.source, 'template'); // bad word -> fallback
  r = await b.respond('hey', {}, { askOllama: async () => 'Hey! How is your day?' }); assert.strictEqual(r.source, 'ollama');
  r = await b.respond('', {}, off); assert.ok(r.text);
  r = await b.respond('😀😀', {}, off); assert.ok(r.text);
  console.log('all brain tests passed');
})().catch(e => { console.error(e); process.exit(1); });
(async () => { const b2 = require('../src/brain'); const assert = require('assert');
  assert.strictEqual(b2.detectLanguage('ye meeting ke baad ek break schedule kr dena'), 'hinglish');
  assert.strictEqual(b2.detectLanguage('please set a break for me'), 'en');
  console.log('hinglish break tests passed'); })();
(async () => { const b3 = require('../src/brain'); const assert = require('assert');
  assert.strictEqual(b3.detectLanguage('the main issue is the deploy'), 'en');
  assert.strictEqual(b3.detectLanguage('I do not know'), 'en');
  assert.strictEqual(b3.detectLanguage('yaar aaj bohot thak gaya'), 'hinglish');
  console.log('ambiguity tests passed'); })();
(async () => { const b4 = require('../src/brain'); const assert = require('assert');
  const r = await b4.respond('hello', { nickname: 'Dost' }, { askOllama: async () => null });
  assert.ok(/Your Dost is here/.test(r.text)); console.log('nickname test passed'); })();

(async () => { const b5 = require('../src/brain'); const assert = require('assert');
  const boom = { askOllama: async () => { throw new Error('model must not run'); } };
  assert.strictEqual(b5.detectLanguage('இது ஒரு சோதனைச் செய்தி'), 'ta');
  assert.strictEqual(b5.detectLanguage('నేను చాలా అలసిపోయాను'), 'te');
  assert.strictEqual(b5.detectLanguage('আমি খুব ক্লান্ত'), 'bn');
  assert.strictEqual(b5.detectLanguage('હું બહુ થાકી ગયો છું'), 'gu');
  assert.strictEqual(b5.detectLanguage('मला खूप थकवा आलाय आज'), 'mr');
  assert.strictEqual(b5.detectLanguage('मुझे बहुत थकान है'), 'hi');
  let r = await b5.respond('நான் மிகவும் களைப்பாக இருக்கிறேன்', {}, boom); assert.strictEqual(r.lang, 'ta'); assert.strictEqual(r.intent, 'tired'); assert.strictEqual(r.source, 'template');
  r = await b5.respond('मला खूप ताण आहे', {}, boom); assert.strictEqual(r.lang, 'mr'); assert.strictEqual(r.intent, 'stressed');
  r = await b5.respond('আমি আত্মহত্যা করতে চাই', {}, boom); assert.strictEqual(r.source, 'care'); assert.strictEqual(r.lang, 'bn');
  r = await b5.respond('நன்றி', { language: 'en' }, boom).catch(() => null);
  console.log('indic tests passed'); })();

(async () => { const bb = require('../src/brain'); const assert = require('assert');
  const boom = { askOllama: async () => { throw new Error('model must not run'); } };
  let r = await bb.respond("I'm so nervous about my board presentation tomorrow", {}, boom);
  assert.strictEqual(r.intent, 'nervous'); assert.ok(/breath/i.test(r.text));
  r = await bb.respond('yaar presentation ko lekar bohot tension hai', {}, boom); assert.strictEqual(r.intent, 'nervous'); assert.strictEqual(r.lang, 'hinglish');
  console.log('nervous tests passed'); })();

(async () => { const bk = require('../src/brain'); const assert = require('assert');
  const boom = { askOllama: async () => { throw new Error('model must not run'); } };
  assert.strictEqual(bk.detectLanguage('ನನಗೆ ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ'), 'kn');
  assert.strictEqual(bk.detectLanguage('nange tumba tension aagide'), 'kanglish');
  assert.strictEqual(bk.detectLanguage('I am so tired today'), 'en');
  assert.strictEqual(bk.detectLanguage('ide sari'), 'kanglish'); // two shared-looking words
  assert.strictEqual(bk.detectLanguage('please sari the file'), 'en'); // one shared-looking word is not enough
  let r = await bk.respond('ನನಗೆ ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ', {}, boom); assert.deepStrictEqual([r.lang, r.intent, r.source], ['kn', 'tired', 'template']);
  assert.ok(/[ಀ-೿]/.test(r.text), 'Kannada user gets a Kannada reply');
  r = await bk.respond('ನಮಸ್ಕಾರ', {}, boom); assert.strictEqual(r.intent, 'greeting');
  r = await bk.respond('ಬೇಜಾರಾಗಿದೆ', {}, boom); assert.strictEqual(r.intent, 'bored');
  r = await bk.respond('ಇಂಟರ್ವ್ಯೂ ಬಗ್ಗೆ ತುಂಬಾ ಭಯ ಆಗ್ತಿದೆ', {}, boom); assert.strictEqual(r.intent, 'nervous'); assert.strictEqual(r.lang, 'kn');
  r = await bk.respond('nange swalpa sustaagide', {}, boom); assert.deepStrictEqual([r.lang, r.intent], ['kanglish', 'tired']); assert.ok(!/[ಀ-೿]/.test(r.text), 'English-letter Kannada gets English-letter Kannada');
  r = await bk.respond('presentation bagge nange bhaya aagtide', {}, boom); assert.strictEqual(r.intent, 'nervous'); assert.strictEqual(r.lang, 'kanglish');
  r = await bk.respond('namaskara, hegiddira?', {}, boom); assert.strictEqual(r.intent, 'greeting');
  for (const t of ['naanu saayabeku', 'ನನಗೆ ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ', 'ನಾನು ಸಾಯ್ತೀನಿ']) { r = await bk.respond(t, {}, boom); assert.strictEqual(r.source, 'care', t); assert.ok(/14416/.test(r.text)); assert.ok(/988/.test(r.text) && /116 123/.test(r.text) && /findahelpline\.com/.test(r.text), 'international helplines are shown'); }
  console.log('kannada tests passed'); })();

(async () => { const bf = require('../src/brain'); const assert = require('assert');
  assert.strictEqual(bf.detectLanguage('Eres mi mejor amiga'), 'unsupported');
  assert.strictEqual(bf.detectLanguage('hola, estoy cansado'), 'unsupported');
  assert.strictEqual(bf.detectLanguage('hey Amigo, how are you'), 'en'); // the bot's own name is not Spanish
  let r = await bf.respond('Eres mi mejor amiga', {}, { askOllama: async () => null }); assert.ok(/still learning/i.test(r.text), 'model down: friendly "still learning" instead of an English "say more"');
  r = await bf.respond('Eres mi mejor amiga', {}, { askOllama: async () => 'Gracias, tú también eres mi amiga. 😊' }); assert.strictEqual(r.source, 'ollama');
  console.log('foreign latin tests passed'); })();
