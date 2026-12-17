const assert = require('assert'); const { pickReaction, SETS } = require('../src/reactions');
const always = () => 0, never = () => 0.99;
assert.strictEqual(pickReaction('distress', 'x', { rng: always }), null);
assert.strictEqual(pickReaction('injection', 'x', { rng: always }), null);
assert.strictEqual(pickReaction('boundary', 'x', { rng: always }), null);
assert.strictEqual(pickReaction('happy', 'x', { rng: never }), null);          // not every message
assert.ok(SETS.happy.includes(pickReaction('happy', 'got it', { rng: always })));
assert.strictEqual(pickReaction('other', 'haha that was funny 😂', { rng: always }), 'joy');
assert.strictEqual(pickReaction('tired', 'need coffee', { rng: always }), 'coffee');
assert.ok(SETS.scheduled.includes(pickReaction('scheduled', '', { rng: never }))); // confirmations always react
const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(pickReaction('stressed', 'ugh'));
assert.ok([...seen].filter(Boolean).length >= 3, 'should vary');
console.log('reaction tests passed');
