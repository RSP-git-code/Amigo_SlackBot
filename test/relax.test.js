const assert = require('assert'); const relax = require('../src/relax'); const cards = require('../src/cards'); const { parse } = require('../src/commands');
(async () => {
  const calls = []; const client = { chat: { postMessage: async o => { calls.push(['post', o.text]); return { ts: '1', channel: o.channel.startsWith('U') ? 'D9' : o.channel }; }, update: async o => { calls.push(['update', o.text]); } }, filesUploadV2: async o => { assert.ok(/^D/.test(o.channel_id), 'upload needs a D... channel id'); calls.push(['upload', o.filename]); } };
  // breathing
  await relax.runBreathing({ client, channel: 'D1', say: async t => calls.push(['say', t]), phaseMs: 1, rounds: 2 });
  const up = calls.filter(c => c[0] === 'update'); assert.strictEqual(up.length, 2 * 4 + 1);
  assert.ok(/Breathe in/.test(up[0][1]) && /Done/.test(up.at(-1)[1]));
  // latte break: a message with an Esc button, then the animated GIF with an optional caption
  calls.length = 0; await relax.runLatteBreak({ client, channel: 'D1' });
  assert.ok(/enjoy it/.test(calls[0][1])); assert.deepStrictEqual(calls.at(-1), ['upload', 'latte.gif']);
  const gifPath = require('path').join(__dirname, '..', 'assets', 'latte.gif'); assert.ok(require('fs').existsSync(gifPath) && require('fs').statSync(gifPath).size > 100000, 'latte.gif is the full-size animation');
  calls.length = 0; await relax.runLatteBreak({ client, channel: 'U123' }); assert.deepStrictEqual(calls.at(-1), ['upload', 'latte.gif']); // button/Home path passes a user id
  const cap = []; const c2 = { ...client, filesUploadV2: async o => cap.push(o) };
  await relax.runLatteBreak({ client: c2, channel: 'D1', puns: true }); await relax.runLatteBreak({ client: c2, channel: 'D1', puns: false });
  assert.ok(cap[0].initial_comment && !('initial_comment' in cap[1]));
  assert.ok(relax.CAPTIONS.length >= 6 && relax.CAPTIONS.every(s => s.length < 110));
  // opt-in: every break / post-meeting reminder asks first, and No leads to scheduling, not nagging
  const nb = relax.nudgeBlocks('Break time!'); const ids = nb[1].elements.map(b => b.action_id);
  assert.ok(/step away/i.test(nb[0].text.text) && ids.includes('break_yes') && ids.includes('break_no') && new Set(ids).size === ids.length);
  const nn = relax.notNowBlocks(); assert.ok(/When would you like your break/.test(nn[0].text.text)); assert.ok(nn[1].elements.map(b => b.action_id).includes('break_skip'));
  assert.ok(new Set(nn[1].elements.map(b => b.action_id)).size === nn[1].elements.length, 'unique action ids (Slack rejects duplicates)');
  // pop-up breather (Slack modal) that animates itself frame by frame
  const br = require('../src/breather'); const frames = br.latteFrames();
  assert.ok(frames.length >= 8 && new Set(frames).size === frames.length, 'every frame is different');
  assert.ok(frames.every(f => f.split('\n').length === frames[0].split('\n').length), 'constant height so the window does not jump');
  assert.ok(frames[0].indexOf('▓') < 0 && /▓/.test(frames[4]) && /[()]/.test(frames.at(-1)), 'fills up, ends with steam');
  const v1 = br.breatherView({ frame: frames[3], caption: br.CAPTIONS[3] });
  assert.strictEqual(v1.type, 'modal'); assert.ok(v1.title.text.length <= 24); assert.ok(/Esc/.test(JSON.stringify(v1)));
  const aids = JSON.stringify(v1).match(/"action_id":"[a-z_]+"/g); assert.ok(aids.includes('"action_id":"modal_postpone"') && aids.includes('"action_id":"modal_gif"') && new Set(aids).size === aids.length);
  assert.ok(!JSON.stringify(br.breatherView({ note: 'moved' })).includes('modal_postpone'));
  const updates = []; const stub = { views: { update: async o => updates.push(o.view) } };
  assert.strictEqual(await br.play(stub, 'V1', { frameMs: 1 }), true); assert.strictEqual(updates.length, frames.length - 1);
  let stopAt = 0; assert.strictEqual(await br.play({ views: { update: async () => { stopAt++; } } }, 'V1', { frameMs: 1, shouldStop: () => stopAt >= 2 }), false);
  assert.strictEqual(await br.play({ views: { update: async () => { throw new Error('not_found'); } } }, 'V1', { frameMs: 1 }), false); // closed window ends it quietly
  const mb = relax.nudgeBlocks('Long meeting done!', 'meeting'); assert.ok(/5-minute breather/.test(mb[0].text.text) && /5-min breather/.test(mb[1].elements[0].text.text));
  assert.strictEqual(parse('latte', { strict: true }).cmd, 'latte'); assert.strictEqual(parse('stepaway 25', { strict: true }), null);
  assert.strictEqual(parse('esc', { strict: true }).cmd, 'postpone'); assert.strictEqual(parse('postpone 45', { strict: true }).minutes, 45); assert.strictEqual(parse('snooze 1 hour', { strict: true }).minutes, 60);
  assert.strictEqual(parse('postpone the release', { strict: true }), null);
  assert.ok(relax.timerText(5).includes('5-minute'));
  assert.strictEqual(parse('game', { strict: true }), null); assert.strictEqual(relax.gameMenu, undefined);
  // cue cards
  const r = cards.buildCards('Q3 launch plan\n- Signups are up 40% since the new onboarding\n- Support tickets doubled so we need two more agents\n- I need approval for the hires by Friday');
  assert.strictEqual(r.topic, 'Q3 launch plan'); const titles = r.cards.map(c => c.title).join('|');
  assert.ok(/Open/.test(titles) && /Point 3 of 3/.test(titles) && /Likely questions/.test(titles) && /Close/.test(titles) && /Calm/.test(titles));
  assert.ok(r.cards.find(c => /Close/.test(c.title)).lines.join(' ').includes('approval for the hires by Friday'));
  assert.ok(r.cards.find(c => /questions/.test(c.title)).lines[0].includes('40%'));
  assert.ok(cards.toBlocks(r).length > 8 && cards.toBlocks(r).every(b => !b.text || b.text.text.length < 3000));
  assert.ok(/no clear ask|clear ask/i.test(cards.buildCards('Roadmap\nwe shipped login\nwe fixed search bugs\nwe added dark mode').coach.join(' ')));
  assert.strictEqual(cards.buildCards('hi'), null); assert.strictEqual(cards.buildCards('ok thanks'), null);
  // routing
  assert.strictEqual(parse('cards', { strict: true }).cmd, 'cards'); assert.strictEqual(parse('flashcards', { strict: true }).cmd, 'cards');
  assert.ok(parse('cards: Plan\na b c\nd e f', { strict: true }).arg.includes('\n'));
  assert.strictEqual(parse('practice makes perfect doesn\'t it', { strict: true }), null);
  assert.strictEqual(parse('breathe', { strict: true }).cmd, 'breathe'); assert.strictEqual(parse('timer 7', { strict: true }).minutes, 7);
  console.log('relax + cue cards tests passed');
})().catch(e => { console.error(e); process.exit(1); });
