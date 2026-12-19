// Public distribution helpers: where each workspace's bot token is kept, plus the small "store page" (landing, privacy, install result).
// Static HTML only: no scripts, no trackers, no external resources.
const fs = require('fs');
const path = require('path');

// ---- installation store: one record per workspace (or Enterprise Grid org), kept in a file readable only by the app user ----
function installationStore(dir) {
  const file = path.join(dir, 'installations.json');
  let db = {};
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const save = () => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(db, null, 2), { mode: 0o600 }); };
  const key = ({ teamId, enterpriseId, isEnterpriseInstall }) => (isEnterpriseInstall && enterpriseId ? 'E:' + enterpriseId : 'T:' + teamId);
  return {
    storeInstallation: async inst => { db[key({ teamId: inst.team && inst.team.id, enterpriseId: inst.enterprise && inst.enterprise.id, isEnterpriseInstall: inst.isEnterpriseInstall })] = inst; save(); },
    fetchInstallation: async q => { const i = db[key(q)]; if (!i) throw new Error('No installation found for this workspace'); return i; },
    deleteInstallation: async q => { delete db[key(q)]; save(); },
    count: () => Object.keys(db).length
  };
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => (/^https?:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : null);
const CSS = `*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI",system-ui,sans-serif;background:#0f1530;color:#fff4e2;line-height:1.55}
main{max-width:720px;margin:0 auto;padding:48px 22px 64px}h1{font-size:44px;margin:0 0 6px}h2{margin:34px 0 8px;font-size:22px}p,li{color:#e7dccb}
.tag{font-size:20px;color:#ffd66b;margin:0 0 22px}a{color:#9ec2ff}ul{padding-left:20px}
.btn{display:inline-block;margin:6px 10px 6px 0;padding:13px 22px;border-radius:10px;font-weight:700;text-decoration:none;color:#0f1530;background:#ffd66b}
.btn.alt{background:transparent;color:#fff4e2;border:2px solid #5a6aa8}.note{border-left:4px solid #5a6aa8;padding:2px 14px;color:#c9c0b3}footer{margin-top:40px;font-size:14px;color:#9aa3c7}`;
const shell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;
const feedbackBtn = f => (safeUrl(f) ? `<a class="btn alt" href="${esc(safeUrl(f))}" rel="noopener">Give feedback</a>` : '');

function landingPage({ feedbackUrl } = {}) {
  return shell('Amigo, a work friend on Slack', `
<h1>Amigo ☕</h1><p class="tag">A work friend on Slack. Quiet until you invite it.</p>
<a class="btn" href="/slack/install">Add to Slack</a>${feedbackBtn(feedbackUrl)}
<h2>What it does</h2><ul>
<li>Chats like a colleague who checks in, in English, Hindi, Hinglish, Marathi, Tamil, Telugu, Kannada, Bengali and Gujarati.</li>
<li>Opt-in break reminders, a guided one-minute breathing exercise, a quiet timer and an off-screen coffee break.</li>
<li>Prep buddy for big moments: a heads-up, a calm-down moment and a check-in. Cheer me up for a clean joke and a motivation that fits.</li>
<li>Vent mode where it only listens, and kindness nudges that remind <em>you</em> to thank a coworker. It never messages anyone else.</li></ul>
<h2>How it treats you</h2><ul>
<li>It never messages first. It only nudges when you ask it to.</li>
<li>It only reads direct messages sent to it. No channels, no profile, no calendar.</li>
<li>It keeps a small settings record (nickname, language, reminder counts), not your chat history. Send <code>forget</code> to clear it.</li></ul>
<p class="note">Amigo is an experimental AI friend, not a therapist or an emergency service. The care message it shows lists India's Tele-MANAS (14416), 988 for the US and Canada, Samaritans (116 123) for the UK and Ireland, Lifeline (13 11 14) for Australia, and findahelpline.com for everywhere else.</p>
<h2>After installing</h2><p>Open <strong>Apps, Amigo</strong> in Slack and send <code>help</code>. The Home tab has the buttons.</p>
<footer><a href="/privacy">Privacy</a> · Free, open source prototype</footer>`);
}
function privacyPage({ feedbackUrl } = {}) {
  return shell('Amigo privacy', `
<h1>Privacy</h1><p class="tag">What Amigo reads, keeps and does not keep.</p>
<h2>What Amigo reads</h2><p>Only the direct messages you send to Amigo (and the commands and button clicks you use). It does not read channels or other people's messages, and it does not ask for your profile or calendar.</p>
<h2>What Amigo keeps</h2><ul>
<li>Per workspace: the access token Slack gives the app at install, stored on the server that runs Amigo.</li>
<li>Per person: nickname, language choice, your daily reminder count and the IDs of reminders you scheduled. That is all.</li>
<li>Your messages are not saved or logged. Short-term conversation memory lives in the server's memory only and is wiped by <code>clear</code> or <code>forget</code>.</li></ul>
<h2>Where messages are processed</h2><p>Replies are produced on the same server by a small local language model and by hand-written rules. Message text is not sent to an external AI service.</p>
<h2>Your controls</h2><ul><li><code>forget</code> clears what Amigo keeps about you.</li><li><code>cancel</code> removes your pending reminders.</li><li>Removing the app from your workspace deletes that workspace's stored token.</li></ul>
<h2>Limits</h2><p>Workspace owners and admins may be able to see direct messages under Slack's own rules. Amigo is a prototype, not medical or crisis support.</p>
<p>${feedbackBtn(feedbackUrl)} <a class="btn alt" href="/">Back</a></p>`);
}
const installedPage = () => shell('Amigo installed', '<h1>Amigo is installed ✅</h1><p class="tag">Open Slack, then <strong>Apps, Amigo</strong>, and send <code>help</code>. I have also sent you a hello there.</p><a class="btn" href="slack://open">Open Slack</a>');
const failedPage = () => shell('Install did not finish', '<h1>That did not work</h1><p class="tag">The install was cancelled or expired. You can try again.</p><a class="btn" href="/slack/install">Try again</a>');

// Routes for Bolt's receiver (served next to the OAuth routes).
function routes({ feedbackUrl } = {}) {
  const html = body => (req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); res.end(body()); };
  return [
    { path: '/', method: ['GET'], handler: html(() => landingPage({ feedbackUrl })) },
    { path: '/privacy', method: ['GET'], handler: html(() => privacyPage({ feedbackUrl })) },
    { path: '/healthz', method: ['GET'], handler: (req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); } }
  ];
}
const welcomeText = feedbackUrl => "Hi, I'm Amigo. 👋 I'm a friendly work friend: I never message first, I only nudge when you ask. Send me `help` to see what I can do, or just say hi. I'm an AI, not a therapist, and I only read the messages you send me here." + (safeUrl(feedbackUrl) ? ` If you have a minute, I'd love your feedback: ${safeUrl(feedbackUrl)}` : '');
// Options for Bolt's App. Single workspace (a bot token in the environment) unless the OAuth credentials are set (public distribution).
function appOptions(env, { scopes, dataDir } = {}) {
  const distributed = !!(env.SLACK_CLIENT_ID && env.SLACK_CLIENT_SECRET && env.SLACK_STATE_SECRET);
  const feedbackUrl = safeUrl(env.AMIGO_FEEDBACK_URL);
  if (!distributed) return { distributed, feedbackUrl, installs: null, options: { token: env.SLACK_BOT_TOKEN, appToken: env.SLACK_APP_TOKEN, socketMode: true } };
  const installs = installationStore(dataDir);
  return { distributed, feedbackUrl, installs, options: {
    appToken: env.SLACK_APP_TOKEN, socketMode: true,
    clientId: env.SLACK_CLIENT_ID, clientSecret: env.SLACK_CLIENT_SECRET, stateSecret: env.SLACK_STATE_SECRET, scopes,
    installationStore: installs,
    customRoutes: routes({ feedbackUrl }),
    installerOptions: {
      port: parseInt(env.PORT, 10) || 3000, directInstall: false,
      callbackOptions: {
        success: async (installation, opts, req, res) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(installedPage());
          try { const { WebClient } = require('@slack/web-api'); await new WebClient(installation.bot.token).chat.postMessage({ channel: installation.user.id, text: welcomeText(feedbackUrl) }); } catch (e) { console.warn('[install] welcome DM failed:', (e.data && e.data.error) || e.message); }
          console.log('[install] new workspace installed (total ' + installs.count() + ')');
        },
        failure: (error, opts, req, res) => { console.warn('[install] failed:', error.code || error.message); res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(failedPage()); }
      }
    }
  } };
}
module.exports = { appOptions, installationStore, landingPage, privacyPage, installedPage, failedPage, routes, welcomeText, safeUrl };
