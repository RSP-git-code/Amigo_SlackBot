const assert = require('assert'); const cheer = require('../src/cheer'); const cards = require('../src/cards');
const first = () => 0, last = () => 0.999;
assert.strictEqual(cheer.situationOf('I am nervous about my presentation tomorrow'), 'presentation');
assert.strictEqual(cheer.situationOf('interview at 3pm'), 'interview'); assert.strictEqual(cheer.situationOf('so tired today'), 'tired');
assert.strictEqual(cheer.situationOf('the deadline is killing me'), 'deadline'); assert.strictEqual(cheer.situationOf('hello'), 'general');
for (const s of Object.keys(cheer.MOTIVATION)) for (const rng of [first, last]) { const c = cheer.make(s === 'general' ? 'hello' : s === 'presentation' ? 'my presentation' : s === 'sad' ? 'bad day' : s, rng); assert.ok(c.joke && c.motivation, s); }
const c = cheer.make('my interview tomorrow', first); assert.strictEqual(c.situation, 'interview'); assert.ok(/interview|ask|answer|honest/i.test(c.motivation), 'motivation fits the situation');
assert.ok(/😄/.test(cheer.format(c)) && /💪/.test(cheer.format(c)));
assert.ok(Object.values(cheer.JOKES).flat().every(j => j.length < 160) && Object.values(cheer.MOTIVATION).flat().every(m => m.length < 260));
// cue cards: one sentence is not enough, and the closing is a joke + a motivation instead of a generic line
assert.strictEqual(cards.buildCards('I gave you the presentation make the flash cards'), null);
const r = cards.buildCards('Q3 launch plan\nSignups are up 40% since the new onboarding\nSupport tickets doubled so we need two more agents'); assert.ok(r.cheer);
const last2 = cards.toBlocks(r).at(-1).text.text; assert.ok(/😄/.test(last2) && /💪/.test(last2) && !/You have got this/.test(last2));
console.log('cheer tests passed');
