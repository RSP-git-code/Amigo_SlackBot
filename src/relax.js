// Off-desk corner: guided breathing, a quiet timer, and a "step away" that pulls you out of your chair.
// No games on purpose: a break should mean leaving the screen. English only for now, no model, nothing stored.
const path = require('path'), fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- Breathing: one message that is edited every phase (chat.update only needs chat:write) ----
const PHASES = [['🌬️ *Breathe in…* through your nose', 4], ['🫧 *Hold…* gently', 4], ['😮‍💨 *Breathe out…* slowly through your mouth', 4], ['🫧 *Hold…* empty and calm', 4]];
const ROUNDS = 4;
const bar = (done, total) => '▰'.repeat(done) + '▱'.repeat(total - done);
function breathFrames(rounds = ROUNDS) {
  const f = [];
  for (let r = 1; r <= rounds; r++) PHASES.forEach(([text, secs]) => f.push({ text: `${text} (${secs})\nRound ${r} of ${rounds}  ${bar(r - 1, rounds)}`, secs }));
  return f;
}
async function runBreathing({ client, channel, say, phaseMs = 4000, rounds = ROUNDS }) {
  await say("Let's slow down together. 🌿 Box breathing, 4 rounds, about a minute. Get comfy, shoulders down. Starting…");
  await sleep(Math.min(phaseMs, 2500));
  const m = await client.chat.postMessage({ channel, text: '…' });
  for (const fr of breathFrames(rounds)) { await client.chat.update({ channel, ts: m.ts, text: fr.text }); await sleep(phaseMs); }
  await client.chat.update({ channel, ts: m.ts, text: `✨ *Done.* ${bar(rounds, rounds)}\nNotice your shoulders. Now go and stand up for a minute. 🚶` });
}

// ---- Quiet timer (Slack delivers the message, so it survives a bot restart) ----
const timerText = n => `⏲️ *${n}-minute timer is up!* 🎉 Stand up, water, one slow breath, then back in.`;

// ---- Latte break: only ever offered (after a break reminder / long meeting) or asked for, never forced ----
const STEP_AWAY_FINAL = '☕ *Lovely, enjoy it.* Leave the screen for 5-10 minutes: a short walk, a coffee, look at something far away. Nothing here needs you right now. 🌿';
const PAUSED = '⏸️ *Break paused.* Go and join, no stress. I moved it for you.';
const CAPTIONS = [
  'Espresso yourself, then take a break. ☕', 'You are doing a-latte great.', 'Do not let work brew trouble. Step away! 🌿',
  'Take a break, it is the best *blend* of productivity and peace.', 'Fun fact: "latte" is just the Italian word for milk. 🥛',
  'Fun fact: coffee beans are the seeds of a fruit called the coffee cherry. 🍒', 'Fun fact: the 20-20-20 rule: every 20 minutes, look 20 feet away for 20 seconds. 👀',
  'Fun fact: a short walk can give your creative thinking a real boost. 🚶', 'Life happens, coffee helps. ☕'
];
const pickCaption = (rng = Math.random) => CAPTIONS[Math.floor(rng() * CAPTIONS.length)];
const LATTE_GIF = path.join(__dirname, '..', 'assets', 'latte.gif');
const btn = (id, label, value, style) => ({ type: 'button', action_id: id, text: { type: 'plain_text', text: label }, ...(value ? { value } : {}), ...(style ? { style } : {}) });
const frameBlocks = (text, esc) => [{ type: 'section', text: { type: 'mrkdwn', text } }, ...(esc ? [{ type: 'actions', elements: [btn('esc_break', '⎋ Esc, I have to join')] }] : [])];
// The question that comes with every break / post-meeting reminder. Nobody is pushed off their desk.
const ASK = 'Want to step away for a few minutes?';
const ASK_MEETING = 'That sounded long. Take a 5-minute breather?';
const nudgeBlocks = (text, kind) => [{ type: 'section', text: { type: 'mrkdwn', text: text + '\\n' + (kind === 'meeting' ? ASK_MEETING : ASK) } },
  { type: 'actions', elements: [btn('break_yes', kind === 'meeting' ? '☕ Yes, 5-min breather' : '☕ Yes, step away', null, 'primary'), btn('break_no', 'Not now'), btn('postpone_break_15', '⏰ Postpone 15 min', '15')] }];
const NOT_NOW = 'Okay, no problem. 🙂 When would you like your break with me? Tap one, or just tell me, like \`break in 30\`.';
const notNowBlocks = () => [{ type: 'section', text: { type: 'mrkdwn', text: NOT_NOW } },
  { type: 'actions', elements: [btn('postpone_break_15', 'In 15 min', '15'), btn('postpone_break_30', 'In 30 min', '30'), btn('postpone_break_60', 'In 1 hour', '60'), btn('break_skip', 'Skip it today')] }];
const SKIPPED = 'Okay, no break reminder from me. 💛 Say \`break 30\` whenever you want one.';
async function runLatteBreak({ client, channel, gif = true, puns = true }) {
  const posted = await client.chat.postMessage({ channel, text: STEP_AWAY_FINAL, blocks: frameBlocks(STEP_AWAY_FINAL, true) });
  const dm = (posted && posted.channel) || channel; // uploads need the real DM id (D...), not a user id (U...)

  if (gif && fs.existsSync(LATTE_GIF)) {
    try { await client.filesUploadV2({ channel_id: dm, file: fs.readFileSync(LATTE_GIF), filename: 'latte.gif', title: 'Take a break ☕', ...(puns ? { initial_comment: pickCaption() } : {}) }); }
    catch (e) {
      const why = e.data?.error || e.message; console.warn('[latte] gif upload failed:', why);
      await client.chat.postMessage({ channel, text: /missing_scope|not_allowed|invalid_auth/.test(why) ? "I couldn't attach the animation: my Slack app is missing the *files:write* permission (add it under OAuth & Permissions, then Reinstall to Workspace). 🙏" : "I couldn't attach the animation this time (" + why + ').' }).catch(() => {});
    }
  }

}
module.exports = { ASK_MEETING, CAPTIONS, pickCaption, PAUSED, SKIPPED, NOT_NOW, ASK, frameBlocks, nudgeBlocks, notNowBlocks, runBreathing, breathFrames, timerText, runLatteBreak, STEP_AWAY_FINAL, sleep };
