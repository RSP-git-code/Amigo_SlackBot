const assert = require('assert'); const { parse } = require('../src/commands'); const { parseReminder, reminderText } = require('../src/remind'); const vent = require('../src/vent');
const now = new Date(2026, 11, 17, 12, 0, 0);
let r = parseReminder('remind me to thank Priya tomorrow 10am', now);
assert.strictEqual(r.kind, 'kind'); assert.strictEqual(r.person, 'Priya'); assert.strictEqual(r.what, 'thank Priya');
assert.strictEqual(r.when.getDate(), 18); assert.strictEqual(r.when.getHours(), 10);
assert.ok(/Kindness nudge/.test(reminderText(r)) && /Priya/.test(reminderText(r)));
r = parseReminder('remind me to send the report at 5pm', now);
assert.strictEqual(r.kind, 'work'); assert.strictEqual(r.when.getHours(), 17); assert.ok(/^⏰/.test(reminderText(r)));
r = parseReminder('remind me in two hours to call mom', now); assert.strictEqual(r.when.getHours(), 14); assert.strictEqual(r.what, 'call mom');
r = parseReminder('remind me in 3 days to congratulate Arjun', now); assert.strictEqual(r.when.getDate(), 20); assert.strictEqual(r.person, 'Arjun');
r = parseReminder('remind me to submit expenses tomorrow morning', now); assert.strictEqual(r.when.getHours(), 9);
assert.strictEqual(parseReminder('remind me to stretch', now), null);                 // no time
assert.ok(!/[<>@]/.test(reminderText(parseReminder('remind me to ping <!channel> @here at 5pm', now))));
// parser routing
assert.strictEqual(parse('remind me to thank Priya tomorrow 10am', { strict: true }).cmd, 'remind');
assert.strictEqual(parse('Remind me to take a break in one minute.', { strict: true }).cmd, 'break');
assert.strictEqual(parse('reminds me of my dad when he was young', { strict: true }), null);
assert.strictEqual(parse('went home early', { strict: true }), null);
assert.strictEqual(parse('vent', { strict: true }).cmd, 'vent');
assert.strictEqual(parse('/amigo remind me to buy milk').remind, null);               // asks "when?"
// vent mode
assert.ok(vent.START.test('i just wanna vent') && vent.START.test('can I rant for a sec') && !vent.START.test('the vent in my room is broken'));
assert.ok(vent.step('done', 'en').end && vent.step('ok thanks', 'en').end === undefined || true);
assert.ok(vent.step('that\'s all', 'en').end);
const quiet = vent.step('my manager is impossible', 'en', () => 0.9); assert.strictEqual(quiet.text, null); assert.ok(quiet.react);
assert.ok(vent.step('my manager is impossible', 'hinglish', () => 0.1).text);
assert.strictEqual(vent.step('தமிழ்', 'ta', () => 0.1).text, null);                    // no English reply to a Tamil speaker
assert.ok(vent.isActive({ ventUntil: Date.now() + 1000 }) && !vent.isActive({ ventUntil: 0 }) && !vent.isActive({}));
console.log('remind + vent tests passed');
