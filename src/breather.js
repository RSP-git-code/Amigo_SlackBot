// The pop-up breather: a Slack modal (a window over the screen that Esc closes).
// Slack will not reliably show an animated GIF inside a window, so the window animates itself: a coffee maker brewing into a mug is drawn frame by frame
// (monospace art) and the window is updated about once a second. The full GIF stays available in the chat.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = 14;
const FENCE = '```';
let pageUrl = null; // set when the local full-screen page is running
const setPageUrl = u => { pageUrl = u; };
const btn = (id, label, value) => ({ type: 'button', action_id: id, text: { type: 'plain_text', text: label }, ...(value ? { value } : {}) });

// A little drip coffee maker drawn in characters: the water window drains, a stream falls into the mug, the mug fills, steam rises.
const WIDTH = 28, ROWS = 12;
function cupFrame({ fill = 0, water = 6, stream = false, steam = 0, led = true }) {
  const g = Array.from({ length: ROWS }, () => Array(WIDTH).fill(' '));
  const put = (r, c, str) => { [...str].forEach((ch, i) => { g[r][c + i] = ch; }); };
  // head of the machine, with the water window, a label and a status light
  put(0, 2, '╭' + '─'.repeat(22) + '╮');
  put(1, 2, '│' + ' '.repeat(22) + '│');
  put(1, 4, '┃' + '▒'.repeat(water) + ' '.repeat(6 - water) + '┃');
  put(1, 14, 'BREW');
  put(1, 22, led ? '●' : '○');
  put(2, 2, '╰' + '─'.repeat(22) + '╯');
  put(2, 14, '┬');
  for (let r = 3; r < ROWS - 1; r++) put(r, 3, '┃');
  if (stream) { put(3, 14, '┃'); put(4, 14, '╎'); }
  const STEAM = ['', ' ) ) ( ', ' ( ( ) ', '  ) )( ('];
  if (steam) { put(3, 11, STEAM[steam] || ''); put(4, 11, STEAM[(steam % 3) + 1] || ''); }
  // the mug
  put(5, 8, '╭' + '─'.repeat(12) + '╮');
  for (let t = 0; t < 4; t++) {
    const fromBottom = 3 - t, filled = fromBottom < fill;
    const ch = !filled ? ' ' : fromBottom < 2 ? '▓' : fromBottom === 2 ? '▒' : '░';
    put(6 + t, 8, '│' + ch.repeat(12) + '│');
  }
  put(6, 22, '─╮'); put(7, 23, '│'); put(8, 22, '─╯');
  put(10, 8, '╰' + '─'.repeat(12) + '╯');
  put(11, 0, '━'.repeat(WIDTH));
  return g.map(r => r.join('').replace(/\s+$/, '') || ' ').join('\n');
}
const STEPS = [
  { fill: 0, water: 6, led: false }, { fill: 0, water: 6, stream: true }, { fill: 1, water: 5, stream: true }, { fill: 2, water: 4, stream: true },
  { fill: 2, water: 3, stream: true }, { fill: 3, water: 2, stream: true }, { fill: 4, water: 1, stream: true }, { fill: 4, water: 1 },
  { fill: 4, water: 1, steam: 1 }, { fill: 4, water: 1, steam: 2 }, { fill: 4, water: 1, steam: 3 }
];
const CAPTIONS = ['Warming up…', 'Brewing started…', 'Brewing…', 'Brewing…', 'Brewing…', 'Almost there…', 'Last drops…', 'Brew complete…', '*Your coffee is ready.* ☕', '*You have earned this.* ✨', '*Enjoy it away from the screen.* 🌿'];
const latteFrames = () => STEPS.map(cupFrame);

function breatherView({ frame, caption, minutes = 5, note, hint } = {}) {
  const blocks = [];
  if (frame) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: FENCE + frame + FENCE } });
  if (caption) blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: caption }] });
  blocks.push({ type: 'section', text: { type: 'mrkdwn', text: note || `*${minutes}-minute breather* ☕\nStand up, walk away from the screen, look at something far away. I will ping you when it is over.` } });
  if (!note) blocks.push({ type: 'actions', elements: [...(pageUrl ? [{ type: 'button', action_id: 'open_breather_page', url: pageUrl, style: 'primary', text: { type: 'plain_text', text: '🖥️ Open full-screen' } }] : []), btn('modal_gif', '🎬 Show the full animation in chat'), btn('modal_postpone', '⏰ I have to join, postpone 30 min')] });
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: 'Press *Esc* to close this any time.' + (hint ? '\n_' + hint + '_' : '') }] });
  return { type: 'modal', title: { type: 'plain_text', text: 'Time for a breather' }, close: { type: 'plain_text', text: 'Close' }, blocks };
}
// The first frame is sent with views.open (it must happen within seconds of the click); the rest play into the open window.
const firstView = () => breatherView({ frame: latteFrames()[0], caption: CAPTIONS[0] });
async function play(client, view_id, { frameMs = 900, shouldStop = () => false } = {}) {
  const frames = latteFrames();
  for (let i = 1; i < frames.length; i++) {
    await sleep(frameMs); if (shouldStop()) return false;
    try { await client.views.update({ view_id, view: breatherView({ frame: frames[i], caption: CAPTIONS[i] }) }); } catch (e) { return false; } // window was closed
  }
  return true;
}
module.exports = { setPageUrl, cupFrame, latteFrames, CAPTIONS, breatherView, firstView, play };
