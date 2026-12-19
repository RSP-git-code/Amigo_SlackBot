// Amigo: DMs, App Home, /amigo, "Take a break" shortcut + modal, scheduled nudges.
// Scopes: chat:write, im:history, commands. Nothing else.
const fs = require('fs');
const path = require('path');
try { for (const l of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}
const { App } = require('@slack/bolt');
const brain = require('./brain');
const store = require('./store');
const { parse, parseMinutes, naturalHelp, wantsCheer } = require('./commands');
const { pickReaction } = require('./reactions');
const { reminderText } = require('./remind');
const vent = require('./vent');
const relax = require('./relax');
const breather = require('./breather');
const web = require('./web');
const breatherUrl = () => web.urlFor(brain.config.breather_port || 3939, 5);
const cheer = require('./cheer');
const voice = require('./voice');
const voiceOn = uid => brain.config.voice !== false && store.get(uid).voice !== false; // on unless the user (or workspace config) turns it off

// Two ways to run: (1) one workspace, with a bot token in .env (default); (2) public distribution, where anyone can "Add to Slack" and each
// workspace gets its own token through OAuth (set SLACK_CLIENT_ID, SLACK_CLIENT_SECRET, SLACK_STATE_SECRET). Socket Mode works in both.
const site = require('./site');
const dataDir = process.env.AMIGO_DATA_DIR || path.join(__dirname, '..', 'data');
const SCOPES = ['chat:write', 'im:history', 'commands', 'reactions:write', 'files:write', ...(brain.config.voice !== false ? ['files:read'] : [])]; // files:write also sends the latte animation
const { distributed, feedbackUrl, installs, options } = site.appOptions(process.env, { scopes: SCOPES, dataDir });
const app = new App(options);
// When a workspace removes Amigo (or its token is revoked), forget that workspace's token.
if (distributed) {
  const gone = async ({ body }) => { await installs.deleteInstallation({ teamId: body.team_id, enterpriseId: body.enterprise_id, isEnterpriseInstall: !!body.is_enterprise_install }).catch(() => {}); console.log('[install] workspace token removed'); };
  app.event('app_uninstalled', gone); app.event('tokens_revoked', gone);
}

const NUDGES = [
  'Stretch your shoulders, sip some water, look away from the screen for 2 minutes. 🧘',
  'Stand up, roll your neck, and look at something far away for a bit. 👀',
  'Quick reset: water, a few deep breaths, maybe a short walk. 💧',
  'Step away for a moment. Your inbox will survive. ☕'
];
const pick = a => a[Math.floor(Math.random() * a.length)];
const LANGS = { english: 'en', en: 'en', hindi: 'hi', hi: 'hi', hinglish: 'hinglish' };

// Pre-filled Google Calendar event link: no Google permissions needed.
function calendarLink(postAtSec, minutes = 10, title = '☕ Break time (Amigo)') {
  const f = s => new Date(s * 1000).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, details: 'Stretch, water, look away from the screen.', dates: `${f(postAtSec)}/${f(postAtSec + minutes * 60)}` });
  return `<https://calendar.google.com/calendar/render?${q}|📅 Add to Google Calendar>`;
}
// Track scheduled messages so users can cancel them (chat.deleteScheduledMessage needs only chat:write).
function track(uid, r, post_at, kind = 'other') {
  const now = Date.now() / 1000;
  const list = (store.get(uid).sched || []).filter(s => s.post_at > now);
  list.push({ channel: r.channel, id: r.scheduled_message_id, post_at, kind });
  store.set(uid, { sched: list });
}
async function cancelAll(client, uid) {
  const now = Date.now() / 1000; let n = 0;
  for (const s of (store.get(uid).sched || []).filter(s => s.post_at > now)) { try { await client.chat.deleteScheduledMessage({ channel: s.channel, scheduled_message_id: s.id }); n++; } catch (e) { console.warn('cancel failed', e.data?.error || e.message); } }
  store.set(uid, { sched: [] }); return n;
}
const fmtTime = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
// Prep buddy: heads-up (T-30), calm-down moment (T-5), how-did-it-go (after).
async function scheduleEvent(client, uid, title, when) {
  const start = Math.floor(when.getTime() / 1000), now = Math.floor(Date.now() / 1000);
  if (start - now < 120) return { ok: false, msg: 'That is too soon for me to schedule, but you have got this! 💪' };
  if (start - now > 30 * 24 * 3600) return { ok: false, msg: 'That is more than a month away, ping me closer to it. 🙂' };
  if (!store.tryConsumeNudge(uid, brain.config.daily_nudge_cap)) return { ok: false, msg: "That's plenty of reminders for today. 🙂" };
  const plan = [
    [start - 30 * 60, `Heads-up: your *${title}* starts in 30 minutes. 💪 No need to cram, glance at your key points and grab some water.`, 'heads-up 30 min before'],
    [start - 5 * 60, `*${title}* in 5 minutes. 🌿 One-minute reset: breathe in 4, hold 4, out 4, hold 4, four rounds. You've prepared for this.`, 'a calm-down moment 5 min before'],
    [start + 45 * 60, `How did your *${title}* go? 🙌 Whatever happened, you showed up. Take 5: stretch, water, look away from the screen.`, 'a check-in 45 min after']
  ].filter(p => p[0] - now >= 60);
  try {
    for (const [t, text] of plan) { const r = await client.chat.scheduleMessage({ channel: uid, post_at: t, text }); track(uid, r, t); }
  } catch (e) { console.error('event schedule failed', e.data || e.message); store.refundNudge(uid); return { ok: false, msg: "I couldn't schedule that, sorry. Try again in a moment?" }; }
  const parts = plan.map(p => p[2]).join(', ');
  return { ok: true, msg: `Got it: *${title}* at *${fmtTime(when)}*. I'll send ${parts}. Say \`cancel\` to remove them. ${calendarLink(start, 60, '📅 ' + title)}` };
}
// Personal / kindness reminder: always a DM to the user themself (chat:write only).
async function scheduleReminder(client, uid, r) {
  const start = Math.floor(r.when.getTime() / 1000), now = Math.floor(Date.now() / 1000);
  if (start - now < 60) return { ok: false, msg: 'That is too soon for me to schedule, just do it now! 💪' };
  if (start - now > 30 * 24 * 3600) return { ok: false, msg: 'That is more than a month away, ping me closer to it. 🙂' };
  if (!store.tryConsumeNudge(uid, brain.config.daily_nudge_cap)) return { ok: false, msg: "That's plenty of reminders for today. 🙂" };
  try { const sr = await client.chat.scheduleMessage({ channel: uid, post_at: start, text: reminderText(r) }); track(uid, sr, start); }
  catch (e) { console.error('reminder schedule failed', e.data || e.message); store.refundNudge(uid); return { ok: false, msg: "I couldn't schedule that, sorry. Try again in a moment?" }; }
  const day = r.when.toDateString() === new Date().toDateString() ? '' : r.when.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ';
  return { ok: true, msg: `${r.kind === 'kind' ? '💛' : '⏰'} Done, I'll remind you to *${r.what}* on ${day}at *${fmtTime(r.when)}*. Say \`cancel\` to remove it. ${r.kind === 'work' ? calendarLink(start, 15, '⏰ ' + r.what) : ''}` };
}
// Schedule a DM nudge. Uses chat.scheduleMessage (covered by chat:write).
async function scheduleNudge(client, userId, minutes, kind) {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 480) return { ok: false, msg: 'Pick a number of minutes between 1 and 480.' };
  if (!store.tryConsumeNudge(userId, brain.config.daily_nudge_cap)) return { ok: false, msg: "That's plenty of reminders for today, let's not overdo it. 🙂" };
  const text = kind === 'meeting' ? `Long meeting done! 🧘 ${pick(NUDGES)}` : `Break time! ${pick(NUDGES)}`;
  const post_at = Math.floor(Date.now() / 1000) + Math.max(minutes * 60, 60); // Slack needs >= ~60s? keep a safe floor
  try {
    const blocks = relax.nudgeBlocks(text, kind);
    const sr = await client.chat.scheduleMessage({ channel: userId, post_at, text, blocks }); track(userId, sr, post_at, 'break');
    const cal = calendarLink(post_at);
    return { ok: true, msg: (kind === 'meeting' ? `Got it, I'll nudge you for a break ${minutes <= 1 ? 'in about a minute' : `in ${minutes} minutes`}. 🙌` : `Done, break reminder in ${Math.max(minutes, 1)} min. ☕`) + `  ${cal}` };
  } catch (e) { console.error('schedule failed', e.data || e.message); store.refundNudge(userId); return { ok: false, msg: "I couldn't schedule that, sorry. Try again in a moment?" }; }
}

// ---------- DMs ----------
// Per-user rate limit: keeps a spammer from hogging the local model or flooding the DM.
const hits = new Map();
function rateLimited(uid) {
  const now = Date.now(); const arr = (hits.get(uid) || []).filter(t => now - t < 30000); arr.push(now); hits.set(uid, arr);
  return arr.length > 8 ? (arr.length === 9 ? 'warn' : 'quiet') : false;
}
app.message(async ({ message, say, client, context }) => {
  // Voice clips: transcribed locally (Whisper), then treated like typed text. Audio is deleted right after. Users can turn it off with `voice off`.
  const clip = message.channel_type === 'im' && message.subtype === 'file_share' && !message.bot_id && message.user !== context.botUserId && (message.files || []).find(f => f.name !== 'amigo.mp3' && /^(audio|video)/.test(f.mimetype || '') || /audio|voice|slack_audio/i.test((f.subtype || '') + (f.name || '')));
  if (clip) {
    if (rateLimited(message.user)) return;
    if (!voiceOn(message.user)) return say("Voice is off for you, so I'm text-only. Type to me, or say \`voice on\` if you'd like to talk. 🙂");
    return handleVoiceClip({ message, clip, say, client });
  }
  // A presentation file sent in a DM: Amigo does not open or review it, it just meets the person where they are.
  const deck = message.channel_type === 'im' && message.subtype === 'file_share' && !message.bot_id && message.user !== context.botUserId && (message.files || []).find(f => /\.(pptx?|key|pdf|docx?)$/i.test(f.name || ''));
  if (deck) { if (rateLimited(message.user)) return; return say("Nice, that looks like a big one! 📑 I don't open files, and I'm not a slide reviewer, but I can help you walk in calm. Want a minute of breathing (`breathe`), something to make you smile (`cheer me up`), or a heads-up before it starts? Just tell me when, like \"presentation at 3pm\". 💛"); }
  if (message.channel_type !== 'im' || message.subtype || message.bot_id || !message.text) return;
  console.log('[dm] received, chars=' + message.text.length);
  const rl = rateLimited(message.user);
  if (rl === 'warn') return say("Whoa, one message at a time, friend! 😅 Give me a few seconds to catch up.");
  if (rl) return;
  try { await handleDm({ message, say, client }); } catch (e) { console.error('dm handler error', e); await say("Oops, I tripped over my own feet. 😅 Try that again?").catch(() => {}); }
});
// Best-effort: a missing scope or odd emoji name must never break the reply.
async function react(client, message, kind) {
  const name = pickReaction(kind, message.text);
  if (!name) return;
  try { await client.reactions.add({ channel: message.channel, timestamp: message.ts, name }); }
  catch (e) { if (!/already_reacted/.test(e.data?.error || '')) console.warn('[react]', e.data?.error || e.message); }
}
async function handleVoiceClip({ message, clip, say, client }) {
  const url = clip.url_private_download || clip.url_private;
  if (!url) return say("I can hear voice clips, but my Slack permission for files isn't switched on yet. Type to me for now. 🙂");
  try { await client.reactions.add({ channel: message.channel, timestamp: message.ts, name: 'headphones' }); } catch {}
  const note = await client.chat.postMessage({ channel: message.channel, text: '_Listening…_ 🎧' }).catch(() => null);
  let text = '', unsupported = false;
  try {
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + (client.token || process.env.SLACK_BOT_TOKEN) } });
    if (!res.ok || /text\/html/.test(res.headers.get('content-type') || '')) throw new Error('download blocked (files:read scope?)');
    const t = await voice.transcribeFull(Buffer.from(await res.arrayBuffer()));
    if (t.text && !voice.SUPPORTED.includes(t.language)) { unsupported = true; console.log('[voice] unsupported language:', t.language); } else text = t.text;
  } catch (e) { console.error('[voice] failed:', e.message); }
  finally { if (note && note.ts) await client.chat.delete({ channel: note.channel, ts: note.ts }).catch(() => {}); }
  if (unsupported) return say("I only understand voice in *English and Hindi* for now. 🎙️ Could you say it in one of those, or type it in any language?");
  if (!text) return say("Sorry, I couldn't catch that. 🙈 Could you try again a bit closer to the mic, or type it?");
  console.log('[voice] transcribed, chars=' + text.length);
  await say('🎧 _I heard:_ ' + text.slice(0, 300).replace(/[<>*_~\x60]/g, ''));
  return handleDm({ message: { ...message, text, viaVoice: true }, say, client });
}
// Speak a short reply (English only for now) and attach it as an audio clip. Text is always sent too.
async function speakReply(client, message, text, lang) {
  if (lang !== 'en' || !voiceOn(message.user)) return;
  try {
    const short = text.length > 220 ? text.slice(0, 220).replace(/[^.!?]*$/, '') || text.slice(0, 220) : text;
    const mp3 = await voice.speak(short); if (!mp3) return;
    await client.filesUploadV2({ channel_id: message.channel, file: mp3, filename: 'amigo.mp3', title: 'Amigo (voice)' });
  } catch (e) { console.warn('[voice] speak failed:', e.data?.error || e.message); }
}
async function handleDm({ message, say, client }) {
  const user = { ...store.get(message.user), id: message.user };
  // Vent mode: just listen. Distress still gets the proper care message.
  if (vent.isActive(user)) {
    if (brain.isDistress(message.text)) { const d = await brain.respond(message.text, user); return say(d.text); }
    const st = vent.step(message.text, brain.detectLanguage(message.text));
    if (st.end) { store.set(message.user, { ventUntil: 0 }); return say(st.text); }
    store.set(message.user, { ventUntil: vent.until() });
    try { await client.reactions.add({ channel: message.channel, timestamp: message.ts, name: st.react }); } catch (e) { console.warn('[react]', e.data?.error || e.message); }
    if (st.text) await say(st.text);
    return;
  }
  if (vent.START.test(message.text)) return execCommand({ cmd: 'vent', arg: message.text }, message.user, client, say, message.channel);
  // Plain-DM shortcuts: "braek 30", "call urself dost", "lang hindi" ...
  const cmdP = parse(message.text, { strict: true });
  if (cmdP) {
    await execCommand(cmdP, message.user, client, say, message.channel);
    const k = { break: 'scheduled', meeting: 'scheduled', event: 'scheduled', remind: 'scheduled', timer: 'scheduled', postpone: 'scheduled', call: 'nickname', cancel: 'cancelled' }[cmdP.cmd];
    if (k) await react(client, message, k);
    return;
  }
  // "Cheer me up": a joke plus a motivation that fits the situation (distress never gets a joke).
  if (wantsCheer(message.text) && !brain.isDistress(message.text)) { await say(cheer.format(cheer.make(message.text))); return; }
  // Plain-language ask for the breathing exercise (typed or spoken): "some deep breaths", "I want to calm down"
  if (naturalHelp(message.text).breathe) return execCommand({ cmd: 'breathe', arg: '' }, message.user, client, say, message.channel);
  // Natural-language break request: "remind me for a break in 30 min", "meeting ke baad break schedule kr dena"
  if (/\b(break|breather)\b/i.test(message.text) && /\b(remind|schedule|nudge|set|kr dena|kar dena|chahiye|please|pls)\b/i.test(message.text)) {
    const mins = parseMinutes(message.text);
    if (mins != null) {
      const r = await scheduleNudge(client, message.user, mins, /meeting/i.test(message.text) ? 'meeting' : 'break');
      await say(r.msg); if (r.ok) await react(client, message, 'scheduled'); return;
    }
    return say('Happy to! How long from now? Try `/amigo break 30` (or reply like "break in 30 min"), or use the *Take a break* shortcut. ☕');
  }
  // Slack gives bots no real typing indicator, so if the reply is slow show a short "typing" note and remove it afterwards.
  let typing = null;
  const timer = setTimeout(() => { typing = client.chat.postMessage({ channel: message.channel, text: '_Amigo is typing…_ ✍️' }).catch(() => null); }, 1200);
  let r;
  try { r = await brain.respond(message.text, user); }
  finally {
    clearTimeout(timer);
    const t = await typing; if (t && t.ts) await client.chat.delete({ channel: t.channel, ts: t.ts }).catch(() => {});
  }
  console.log(`[dm] lang=${r.lang} intent=${r.intent} via=${r.source}`);
  await say(r.text);
  await react(client, message, r.intent);
  if (message.viaVoice && r.source !== 'care') await speakReply(client, message, r.text, r.lang);
}

// ---------- App Home ----------
// Visible on/off switch for voice (same as typing \`voice on\` / \`voice off\`).
function voiceBlocks(userId) {
  if (brain.config.voice === false) return [{ type: 'section', text: { type: 'mrkdwn', text: '*Voice:* 🔇 off for this workspace' } }];
  const on = voiceOn(userId);
  return [{ type: 'section', text: { type: 'mrkdwn', text: on ? '*Voice:* 🎙️ *On*. Works in *English and Hindi only*; I speak back in English only. Send me a voice clip and I will listen. Audio is processed on the laptop running me and deleted right away.' : '*Voice:* 🔇 *Off*. I stay text-only and will not listen to clips.' },
    accessory: { type: 'button', action_id: 'toggle_voice', text: { type: 'plain_text', text: on ? 'Turn voice off' : 'Turn voice on' }, style: on ? undefined : 'primary' } }];
}
function homeView(userId) {
  const u = store.get(userId);
  const lang = u.language ? { en: 'English', hi: 'Hindi', hinglish: 'Hinglish', mr: 'Marathi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', kanglish: 'Kannada (English letters)', bn: 'Bengali', gu: 'Gujarati' }[u.language] : 'Auto (mirrors you)';
  const policy = brain.config.language_policy === 'english_only' ? 'English only (set by workspace)' : 'Any language';
  return { type: 'home', blocks: [
    { type: 'header', text: { type: 'plain_text', text: u.nickname ? `Hey, I'm ${u.nickname} (aka Amigo) 👋` : "Hey, I'm Amigo 👋" } },
    { type: 'section', text: { type: 'mrkdwn', text: 'Think of me as the friendly colleague who checks in, not another work tool. 🙂\n\n*What I do*\n• Chat in your language: English, Hindi, Hinglish, Marathi, Tamil, Telugu, Kannada, Bengali and Gujarati, and I can chat in many other languages too (Spanish, German, Japanese, Chinese and more, though I am still learning those)\n• Nudge you to take breaks, and help you stay calm before big moments like a presentation or board meeting\n\n*How I treat you*\n• I never message first. I only nudge when you ask me to.\n• I cannot see your channels, profile or calendar, so you tell me what is coming up.\n• I do not store what you say. Your workspace admins may be able to see DMs, as with any Slack chat.' } },
    { type: 'section', text: { type: 'mrkdwn', text: '*Need a mind-off?* 🌿' } },
    { type: 'actions', elements: [
      { type: 'button', action_id: 'relax_breathe', text: { type: 'plain_text', text: '🌬️ Breathe (1 min)' } },
      { type: 'button', action_id: 'relax_latte', text: { type: 'plain_text', text: '☕ Latte break' } },
      ] },
    ...voiceBlocks(userId),
    ...(feedbackUrl ? [{ type: 'actions', elements: [{ type: 'button', action_id: 'feedback_link', url: feedbackUrl, text: { type: 'plain_text', text: '💬 Give feedback' } }] }] : []),
    { type: 'context', elements: [{ type: 'mrkdwn', text: "I'm an AI friend, not a therapist. If things feel heavy, please talk to someone you trust or a professional." }] }
  ] };
}
const refreshHome = (client, userId) => client.views.publish({ user_id: userId, view: homeView(userId) }).catch(e => console.error('home', e.data || e.message));
app.action('relax_latte', async ({ ack, body, client }) => { await ack(); await openBreather(client, { trigger_id: body.trigger_id, uid: body.user.id }); });
app.action('modal_postpone', async ({ ack, body, client }) => {
  await ack(); const c = breatherCtl.get(body.view.id); if (c) c.stop = true;
  const m = await postponeBreak(client, body.user.id, 30);
  await client.views.update({ view_id: body.view.id, view: breather.breatherView({ note: relax.PAUSED + '\n' + m }) }).catch(e => console.warn('modal update', e.data?.error || e.message));
});
app.action('open_breather_page', async ({ ack }) => { await ack(); }); // link button: Slack opens the URL itself
app.action('modal_gif', async ({ ack, body, client }) => { await ack(); await playLatte(client, body.user.id); });
const reply = async (respond, client, uid, payload) => { try { await respond({ replace_original: true, ...payload }); } catch { await client.chat.postMessage({ channel: uid, ...payload }); } };
app.action('break_yes', async ({ ack, body, client, respond }) => { await ack(); await reply(respond, client, body.user.id, { text: '☕ Good call.' }); await openBreather(client, { trigger_id: body.trigger_id, uid: body.user.id, channel: body.channel?.id }); });
app.action('break_no', async ({ ack, body, client, respond }) => { await ack(); await reply(respond, client, body.user.id, { text: relax.NOT_NOW, blocks: relax.notNowBlocks() }); });
app.action('break_skip', async ({ ack, body, client, respond }) => { await ack(); await reply(respond, client, body.user.id, { text: relax.SKIPPED }); });
app.action('esc_break', async ({ ack, body, client, respond }) => { await ack(); const m = await postponeBreak(client, body.user.id, 30); await reply(respond, client, body.user.id, { text: relax.PAUSED + '\n' + m }); });
app.action(/^postpone_break/, async ({ ack, body, client, action, respond }) => { await ack(); const m = await postponeBreak(client, body.user.id, parseInt(action.value, 10) || 30); await reply(respond, client, body.user.id, { text: m }); });
app.action('relax_breathe', async ({ ack, body, client }) => { await ack(); await startBreathing(client, body.user.id); });
app.action('relax_timer', async ({ ack, body, client }) => { await ack(); const r = await startTimer(client, body.user.id, 5); await client.chat.postMessage({ channel: body.user.id, text: r.msg }); if (r.ok) refreshHome(client, body.user.id); });
app.action('toggle_voice', async ({ ack, body, client }) => {
  await ack();
  store.set(body.user.id, { voice: !voiceOn(body.user.id) });
  await refreshHome(client, body.user.id);
});
app.action('feedback_link', async ({ ack }) => { await ack(); }); // link button: Slack opens the URL itself
app.event('app_home_opened', async ({ event, client }) => { if (event.tab === 'home') await refreshHome(client, event.user); });

// ---------- /amigo ----------
const HELP = '*Amigo commands*\n• `/amigo meeting 60`: nudge me for a break after a meeting (minutes)\n• `/amigo break 30`: break reminder in N minutes\n• `/amigo call yourself <nickname>`: rename me (just for you)\n• `language hindi|marathi|tamil|telugu|kannada|kanglish|bengali|gujarati|english|hinglish|auto`\n• `prep board meeting at 3pm` (or just tell me: "I have a presentation at 3pm"): heads-up, calm-down moment and check-in\n• `remind me to send the report at 5pm`: a reminder just for you\n• `remind me to thank Priya tomorrow 10am`: a kindness nudge, sent to you (never to Priya)\n• `voice off` / `voice on`: send me voice clips (English or Hindi only) and I answer out loud too (English)\n• `cheer me up` (or `joke`): a clean joke plus a motivation that fits your situation, e.g. `cheer me up, presentation today`\n• `breathe`: a 1-minute guided breathing exercise\n• `esc` (or `postpone 45`): stop a break midway, I move it later and give you a calendar link\n• `latte`: a short latte-art break (I also offer it with break reminders, never push it)\n• `timer 5`: I ping you when the time is up\n• `vent`: I just listen, no advice, until you say `done`\n• `cancel`: remove all my pending reminders\n• `clear`: delete my messages in this chat and reset our conversation\n• `/amigo forget`: clear everything I know about you\n• `/amigo help`: this list';
// Delete Amigo's own messages in this DM (chat:write + im:history) and wipe short-term memory.
async function clearChat(client, channel, uid, say) {
  brain.clearHistory(uid);
  if (!channel || !channel.startsWith('D')) return say('Open your DM with me and say `clear` there. 🙂');
  try {
    const { user_id: botId } = await client.auth.test();
    let cursor, deleted = 0, scanned = 0;
    do {
      const h = await client.conversations.history({ channel, limit: 100, cursor });
      for (const m of h.messages) {
        scanned++;
        if ((m.user === botId || m.bot_id) && deleted < 100) { try { await client.chat.delete({ channel, ts: m.ts }); deleted++; } catch (e) { console.warn('delete failed', e.data?.error || e.message); } }
      }
      cursor = deleted < 100 && scanned < 400 ? h.response_metadata?.next_cursor : null;
    } while (cursor);
    await say(`Chat cleared 🧹 (${deleted} of my messages removed, and I forgot our recent conversation). To remove yours, use the ⋮ menu on a message (Slack doesn't let apps delete your messages).`);
  } catch (e) { console.error('clear failed', e.data || e.message); await say("I couldn't clear the chat, sorry. Try again in a moment?"); }
}

// ---- Off-desk corner: breathing, timer, step-away, (all in the user's DM; no extra scopes) ----
const breathing = new Set();
async function startBreathing(client, uid, channel) {
  const ch = channel && channel.startsWith('D') ? channel : uid;
  if (breathing.has(uid)) return;
  breathing.add(uid);
  try { await relax.runBreathing({ client, channel: ch, say: t => client.chat.postMessage({ channel: ch, text: t }) }); }
  catch (e) { console.error('breathing failed', e.data || e.message); }
  finally { breathing.delete(uid); }
}
const dmChannel = (uid, channel) => (channel && channel.startsWith('D') ? channel : uid);
const playLatte = (client, uid, channel) => relax.runLatteBreak({ client, channel: dmChannel(uid, channel), puns: brain.config.break_puns !== false })
  .catch(e => console.error('latte', e.data || e.message));
// The pop-up breather: a Slack modal over the screen (Esc closes it) showing the animated latte, plus a ping when 5 minutes are up.
// Modals need a trigger_id (a click), so typed commands fall back to the in-chat version.
// The pop-up breather: a Slack modal over the screen (Esc closes it) that draws a latte being poured, plus ONE ping when 5 minutes are up.
// Modals need a trigger_id (a click), so typed commands fall back to the in-chat version.
const breatherCtl = new Map(); // view_id -> { stop }
async function openBreather(client, { trigger_id, uid, channel }) {
  if (!trigger_id) return playLatte(client, uid, channel);
  // On a single-laptop demo the bot runs on the user's own computer, so the full-screen page can pop up straight away (breather_autoopen).
  if (brain.config.breather_page !== false && brain.config.breather_autoopen) web.openInBrowser(breatherUrl());
  let view_id;
  try { const o = await client.views.open({ trigger_id, view: breather.firstView() }); view_id = o.view.id; }
  catch (e) { console.warn('[breather] modal failed, using chat:', e.data?.error || e.message); return playLatte(client, uid, channel); }
  // one end-of-breather ping at a time (earlier ones are replaced), and it does not use up the daily reminder allowance
  const now = Date.now() / 1000, keep = [];
  for (const s of store.get(uid).sched || []) {
    if (s.kind === 'breather' && s.post_at > now) { try { await client.chat.deleteScheduledMessage({ channel: s.channel, scheduled_message_id: s.id }); } catch (e) { console.warn('cancel failed', e.data?.error || e.message); } } else keep.push(s);
  }
  store.set(uid, { sched: keep });
  const post_at = Math.floor(Date.now() / 1000) + 5 * 60;
  try { const sr = await client.chat.scheduleMessage({ channel: uid, post_at, text: "☕ *Breather's over.* Welcome back! 🌿 Ready when you are." }); track(uid, sr, post_at, 'breather'); }
  catch (e) { console.warn('[breather] end ping failed:', e.data?.error || e.message); }
  const ctl = { stop: false }; breatherCtl.set(view_id, ctl);
  breather.play(client, view_id, { shouldStop: () => ctl.stop }).finally(() => breatherCtl.delete(view_id));
}
// Esc / Postpone: move the break later. The pending break reminder is replaced, and a fresh calendar link comes with it.
async function postponeBreak(client, uid, minutes = 30) {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 480) minutes = 30;
  const now = Date.now() / 1000, keep = [];
  for (const s of store.get(uid).sched || []) {
    if (s.post_at > now && (s.kind === 'break' || s.kind === 'meeting' || s.kind === 'breather')) { try { await client.chat.deleteScheduledMessage({ channel: s.channel, scheduled_message_id: s.id }); } catch (e) { console.warn('cancel failed', e.data?.error || e.message); } }
    else keep.push(s);
  }
  store.set(uid, { sched: keep });
  const r = await scheduleNudge(client, uid, minutes, 'break');
  return r.ok ? `⏸️ No worries! ${r.msg.replace(/^Done, break reminder/, 'Break moved: reminder')}` : `⏸️ ${r.msg}`;
}
async function startTimer(client, uid, minutes) {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) return { ok: false, msg: 'Pick a timer between 1 and 120 minutes, like \`timer 5\`.' };
  if (!store.tryConsumeNudge(uid, brain.config.daily_nudge_cap)) return { ok: false, msg: "That's plenty of timers for today. 🙂" };
  const post_at = Math.floor(Date.now() / 1000) + Math.max(minutes * 60, 60);
  try { const sr = await client.chat.scheduleMessage({ channel: uid, post_at, text: relax.timerText(minutes) }); track(uid, sr, post_at); }
  catch (e) { console.error('timer failed', e.data || e.message); store.refundNudge(uid); return { ok: false, msg: "I couldn't set that timer, sorry. Try again in a moment?" }; }
  return { ok: true, msg: `⏲️ ${Math.max(minutes, 1)}-minute timer started. Phone down, screen off, I'll ping you when it's up. 🌿` };
}
async function execCommand(p, uid, client, say, channel) {
  switch (p.cmd) {
    case 'clear': return clearChat(client, channel, uid, say);
    case 'breathe': if (breathing.has(uid)) return say('Already breathing together. 🌿'); if (!channel || !channel.startsWith('D')) await say('Starting in our DM. 🌿'); return startBreathing(client, uid, channel);
    case 'postpone': { const msg = await postponeBreak(client, uid, p.minutes || 30); await say(msg); refreshHome(client, uid); return; }
    case 'latte': await playLatte(client, uid, channel); return;
    case 'cheer': return say(cheer.format(cheer.make(p.arg || '')));
    case 'timer': { if (p.minutes == null) return say('How many minutes? Try `timer 5`.'); const r = await startTimer(client, uid, p.minutes); await say(r.msg); if (r.ok) refreshHome(client, uid); return; }
    case 'voice': {
      if (brain.config.voice === false) return say('Voice is switched off for this workspace.');
      if (p.on === null) return say(`Voice is *${voiceOn(uid) ? 'on' : 'off'}*. Voice works in English and Hindi only (I speak back in English only). Send me a voice clip and I will listen and answer in a spoken voice too. \`voice off\` turns it off.`);
      store.set(uid, { voice: p.on }); await say(p.on ? 'Voice is on. 🎙️ Send me a voice clip any time, I listen on this laptop only and delete the audio right away.' : 'Voice is off. 🔇 I will not listen to clips or send audio, just text.'); return refreshHome(client, uid);
    }
    case 'vent': store.set(uid, { ventUntil: vent.until() }); return say(vent.ENTER[vent.L(brain.detectLanguage(p.arg || 'x'))] + (channel && !channel.startsWith('D') ? ' (Open our DM and type there.)' : ''));
    case 'remind': {
      if (!p.remind) return say('When should I remind you? Try `remind me to send the report at 5pm` or `remind me to thank Priya tomorrow 10am`.');
      const r = await scheduleReminder(client, uid, p.remind); await say(r.msg); if (r.ok) refreshHome(client, uid); return;
    }
    case 'event': {
      if (!p.when) return say('When is it? Try `prep board meeting at 3pm` or `prep presentation in 2 hours`.');
      const r = await scheduleEvent(client, uid, p.title, p.when); await say(r.msg); if (r.ok) refreshHome(client, uid); return;
    }
    case 'cancel': { const n = await cancelAll(client, uid); return say(n ? `Done, I cancelled ${n} pending reminder${n > 1 ? 's' : ''}. 🙂` : 'You have no pending reminders.'); }
    case 'meeting': case 'break': {
      if (p.minutes == null) return say(`How long from now? Try \`${p.cmd} 30\`.`);
      const r = await scheduleNudge(client, uid, p.minutes, p.cmd);
      await say(r.msg); if (r.ok) refreshHome(client, uid); return;
    }
    case 'call': {
      if (!p.nickname || /^(amigo)$/i.test(p.nickname)) { store.set(uid, { nickname: null }); await say(p.nickname ? 'Back to plain old Amigo. 🙂' : 'Nickname cleared. Tell me a new one with `call yourself dost`.'); return refreshHome(client, uid); }
      const nick = p.nickname.replace(/[<>*_~`@#:]/g, '').trim().slice(0, 20);
      if (!nick) return say('Try `call yourself dost`.');
      if (brain.hasBadWord(nick) || /^(admin|slackbot|channel|here|everyone)$/i.test(nick)) return say('Hmm, let\'s pick something kinder for me. 🙂 Try another nickname?');
      store.set(uid, { nickname: nick });
      await say(`Love it, I'm *${nick}* to you from now on! 🙌`); return refreshHome(client, uid);
    }
    case 'language': {
      if (!p.language) return say('Try `language hindi`, `english`, `hinglish` or `auto`.');
      store.set(uid, { language: p.language.value });
      await say(brain.config.language_policy === 'english_only' ? 'Saved. (This workspace is English-only, so I will reply in English.)' : `Done, language set to *${p.language.word}*. 🙂`); return refreshHome(client, uid);
    }
    case 'forget': brain.clearHistory(uid); store.set(uid, { nickname: null, language: null, ventUntil: 0 }); await say('All forgotten: your nickname, language and our recent conversation. Fresh start! 🌱'); return refreshHome(client, uid);
    default: return say(HELP);
  }
}
app.command('/amigo', async ({ command, ack, respond, client }) => {
  await ack();
  const p = parse(command.text) || { cmd: 'help', arg: '' };
  await execCommand(p, command.user_id, client, text => respond({ response_type: 'ephemeral', text }), command.channel_id);
});

// ---------- Shortcut + modal ----------
app.shortcut('take_break', async ({ shortcut, ack, client }) => {
  await ack();
  await client.views.open({ trigger_id: shortcut.trigger_id, view: {
    type: 'modal', callback_id: 'break_modal', title: { type: 'plain_text', text: 'Take a break' },
    submit: { type: 'plain_text', text: 'Remind me' }, close: { type: 'plain_text', text: 'Cancel' },
    blocks: [
      { type: 'input', block_id: 'kind', label: { type: 'plain_text', text: 'What just happened?' }, element: { type: 'static_select', action_id: 'v', initial_option: { text: { type: 'plain_text', text: 'A long meeting' }, value: 'meeting' }, options: [
        { text: { type: 'plain_text', text: 'A long meeting' }, value: 'meeting' }, { text: { type: 'plain_text', text: 'Just need a breather' }, value: 'break' }] } },
      { type: 'input', block_id: 'mins', label: { type: 'plain_text', text: 'Nudge me in how many minutes?' }, element: { type: 'static_select', action_id: 'v', initial_option: { text: { type: 'plain_text', text: '30 minutes' }, value: '30' }, options: ['1', '10', '30', '60', '90'].map(m => ({ text: { type: 'plain_text', text: `${m} minute${m === '1' ? '' : 's'}` }, value: m })) } }
    ] } });
});
app.view('break_modal', async ({ view, body, ack, client }) => {
  await ack();
  const v = view.state.values;
  const r = await scheduleNudge(client, body.user.id, parseInt(v.mins.v.selected_option.value, 10), v.kind.v.selected_option.value);
  await client.chat.postMessage({ channel: body.user.id, text: r.msg });
  if (r.ok) refreshHome(client, body.user.id);
});

process.on('unhandledRejection', e => console.error('unhandledRejection', e?.data || e?.message || e));
app.error(async e => console.error('bolt error', e?.message || e));
(async () => {
  if (distributed ? !process.env.SLACK_APP_TOKEN : (!process.env.SLACK_BOT_TOKEN || !process.env.SLACK_APP_TOKEN)) { console.error(distributed ? 'Missing SLACK_APP_TOKEN in .env' : 'Missing SLACK_BOT_TOKEN / SLACK_APP_TOKEN in .env'); process.exit(1); }
  await app.start();
  brain.warmup().then(ok => console.log(ok === null ? '[model] off: using built-in replies (no Ollama needed)' : ok ? '[ollama] warmed up' : '[ollama] NOT reachable: start Ollama (ollama serve) or English chat falls back to short canned replies'));
  if (brain.config.voice !== false) voice.warmup();
  if (brain.config.breather_page !== false) { web.start(brain.config.breather_port || 3939); breather.setPageUrl(breatherUrl()); }
  console.log('⚡ Amigo is running (Socket Mode' + (distributed ? ', public install on port ' + (parseInt(process.env.PORT, 10) || 3000) : ', single workspace') + '). Language policy:', brain.config.language_policy);
})();
