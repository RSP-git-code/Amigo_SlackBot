const assert = require('assert'); const { parse } = require('../src/commands');
const t = (s, o, strict) => parse(s, { strict });
assert.strictEqual(t('braek 30').minutes, 30);
assert.strictEqual(t('brk in 1 hour').minutes, 60);
assert.strictEqual(t('break half hour').minutes, 30);
assert.strictEqual(t('meetng 60').cmd, 'meeting');
assert.strictEqual(t('call urself dost').nickname, 'dost');
assert.strictEqual(t('call yourself dost').nickname, 'dost');
assert.strictEqual(t('rename to dost').nickname, 'dost');
assert.strictEqual(t('nickname Buddy Boy').nickname, 'Buddy Boy');
assert.strictEqual(t('call yourself').nickname, null);
assert.strictEqual(t('lang hindi').language.value, 'hi');
assert.strictEqual(t('langauge hinglsh').language.value, 'hinglish');
assert.strictEqual(t('hlp').cmd, 'help');
assert.strictEqual(t('/amigo meeting 60').minutes, 60);
// strict (plain DM) must not hijack normal chat
for (const s of ['I need a break from this meeting honestly it was so long', 'call me later maybe', 'the name of my dog is rex', 'be happy', 'rest in peace', 'help me with my deadline please now', 'break'])
  if (s !== 'break') assert.strictEqual(parse(s, { strict: true }), null, s);
assert.strictEqual(parse('break', { strict: true }).minutes, null);
assert.strictEqual(parse('braek 30', { strict: true }).minutes, 30);
assert.strictEqual(parse('call urself dost', { strict: true }).nickname, 'dost');
console.log('command parser tests passed');
assert.strictEqual(parse('clear', { strict: true }).cmd, 'clear');
assert.strictEqual(parse('clear chat', { strict: true }).cmd, 'clear');
assert.strictEqual(parse('cls', { strict: true }).cmd, 'clear');
assert.strictEqual(parse('clear my schedule for tomorrow please', { strict: true }), null);
console.log('clear tests passed');

const P = (s, strict) => parse(s, { strict });
assert.strictEqual(P('请5分钟后提醒我休息一下。').cmd, 'break'); assert.strictEqual(P('请5分钟后提醒我休息一下。').minutes, 5);
assert.strictEqual(P('请5分钟后提醒我休息一下。', true).minutes, 5);
assert.strictEqual(P('2小时后提醒我休息').minutes, 120);
assert.strictEqual(P('10分後に休憩をリマインドして', true).minutes, 10);
assert.strictEqual(P('मुझे 15 मिनट बाद ब्रेक की याद दिलाना', true).minutes, 15);
assert.strictEqual(P('मला 20 मिनिटांनी ब्रेकची आठवण करून द्या', true).minutes, 20);
assert.strictEqual(P('我休息了5分钟', true), null); // statement, not a request
assert.strictEqual(P('我开会开累了，好想喝杯奶茶', true), null);
console.log('multilingual break tests passed');

(() => { const { parseWhen } = require('../src/when'); const now = new Date(2026, 11, 16, 10, 0, 0);
  assert.strictEqual(parseWhen('at 3pm', now).date.getHours(), 15);
  assert.strictEqual(parseWhen('at 3', now).date.getHours(), 15);
  assert.strictEqual(parseWhen('at 15:30', now).date.getMinutes(), 30);
  assert.strictEqual(parseWhen('in 2 hours', now).date.getHours(), 12);
  assert.strictEqual(parseWhen('tomorrow at 9am', now).date.getDate(), 17);
  assert.strictEqual(parseWhen('at 9am', now).date.getDate(), 17); // already passed today
  let e = parse('I have a board meeting at 3pm', { strict: true }); assert.strictEqual(e.cmd, 'event'); assert.strictEqual(e.title, 'board meeting');
  e = parse('prep presentation in 2 hours'); assert.strictEqual(e.cmd, 'event'); assert.strictEqual(e.title, 'presentation');
  e = parse('meeting at 4pm'); assert.strictEqual(e.cmd, 'event');
  assert.strictEqual(parse('meeting 60').cmd, 'meeting');
  assert.strictEqual(parse('braek 30').cmd, 'break');
  assert.strictEqual(parse('cancel', { strict: true }).cmd, 'cancel');
  assert.strictEqual(parse('cancel my lunch plans with sam tomorrow', { strict: true }), null);
  assert.strictEqual(parse('the meeting went well', { strict: true }), null);
  console.log('prep buddy tests passed'); })();
(() => { const E = s => parse(s, { strict: true });
  for (const s of ['मेरी प्रेजेंटेशन 3 बजे है', '我下午3点有个会议', '午後3時に会議があります', 'मेरी मीटिंग 2 घंटे में है', 'yaar meri board meeting 3pm pe hai']) assert.strictEqual(E(s)?.cmd, 'event', s);
  for (const s of ['2分钟后提醒我休息', '5 min baad break ka reminder dena', 'मुझे 5 मिनट बाद ब्रेक की याद दिलाना', '10分後に休憩をリマインドして', '5 நிமிடத்தில் இடைவேளைக்கு நினைவூட்டு']) assert.strictEqual(E(s)?.cmd, 'break', s);
  console.log('multilingual prep tests passed'); })();
{ const assert = require('assert'); const { parse } = require('../src/commands');
  assert.strictEqual(parse('voice off', { strict: true }).on, false); assert.strictEqual(parse('voice on', { strict: true }).on, true);
  assert.strictEqual(parse('voice', { strict: true }).on, null); assert.strictEqual(parse('voice of my team is loud today ok', { strict: true }), null);
  console.log('voice toggle tests passed'); }

(() => { const assert = require('assert'); const { parse } = require('../src/commands'); const p = x => parse(x, { strict: true });
  assert.strictEqual(p('5 ನಿಮಿಷ ಬ್ರೇಕ್ ನೆನಪಿಸಿ').minutes, 5);
  assert.strictEqual(p('ಒಂದು ನಿಮಿಷ ಬ್ರೇಕ್ ನೆನಪಿಸಿ').minutes, 1);
  assert.strictEqual(p('2 ಗಂಟೆ ಬ್ರೇಕ್ ನೆನಪಿಸಿ').minutes, 120);
  assert.strictEqual(p('remind me break 5 nimisha').minutes, 5);
  assert.strictEqual(p('1 gante break nenapisi').minutes, 60);
  assert.strictEqual(p('language kannada').language.value, 'kn');
  assert.strictEqual(p('lang kannad').language.value, 'kn');
  assert.strictEqual(p('language kanglish').language.value, 'kanglish');
  console.log('kannada command tests passed'); })();

(() => { const assert = require('assert'); const { naturalHelp } = require('../src/commands');
  let r = naturalHelp('can you make flashcards for my presentation'); assert.strictEqual(r.cards, true);
  assert.strictEqual(naturalHelp('can you help me prepare for my interview').cards, false); // only explicit flashcard words start the cards flow
  assert.strictEqual(naturalHelp('i need some deep breaths').breathe, true);
  assert.strictEqual(naturalHelp('flashcards and deep breaths please').cards && naturalHelp('flashcards and deep breaths please').breathe, true);
  assert.strictEqual(naturalHelp("i can't breathe").breathe, false); // panic wording goes to the safety layer, not a cheerful exercise
  assert.strictEqual(naturalHelp('I am out of breath after the stairs').breathe, false);
  assert.deepStrictEqual(naturalHelp('how was your day'), { cards: false, breathe: false });
  assert.strictEqual(naturalHelp('I prepared the presentation yesterday').cards, false);
  console.log('natural help tests passed'); })();

(() => { const assert = require('assert'); const { parse, wantsCheer } = require('../src/commands');
  assert.strictEqual(parse('cheer me up', { strict: true }).cmd, 'cheer'); assert.strictEqual(parse('joke', { strict: true }).cmd, 'cheer');
  assert.strictEqual(parse('motivate me', { strict: true }).cmd, 'cheer');
  for (const s of ['cheer me up', 'can you tell me a joke', 'I need some motivation before my presentation', 'make me laugh']) assert.ok(wantsCheer(s), s);
  assert.ok(!wantsCheer('how was your day')); assert.ok(!wantsCheer('x'.repeat(500) + ' cheer me up'));
  console.log('cheer command tests passed'); })();
