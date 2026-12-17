// Forgiving command parser: aliases, typos, loose phrasing. Used by /amigo and by plain DMs.
const { parseWhen, eventTitle, EVENT_WORDS } = require('./when');
const { parseReminder } = require('./remind');
const ALIASES = {
  event: ['prep', 'event', 'prepare', 'upcoming'],
  cancel: ['cancel', 'cancle', 'cancelall', 'unschedule'],
  break: ['break', 'brk', 'breik', 'braek', 'breake', 'rest', 'pause', 'breather'],
  meeting: ['meeting', 'meet', 'mtg', 'meetng', 'meetin', 'meetings'],
  call: ['call', 'rename', 'nickname', 'nick', 'name', 'be', 'calling', 'cal'],
  language: ['language', 'lang', 'langauge', 'launguage', 'bhasha'],
  forget: ['forget', 'forgot', 'erase', 'reset'],
  clear: ['clear', 'cls', 'clean', 'clearchat', 'wipe', 'cleanup'],
  help: ['help', 'hlp', 'halp', 'commands', 'menu', 'options', '?']
};
const SELF = new Set(['yourself', 'urself', 'yourselve', 'youself', 'you', 'u', 'ur', 'to', 'as', 'yourselfs', 'yrself', 'khud', 'apne', 'apneko']);
const STRONG_SELF = new Set(['yourself', 'urself', 'yourselve', 'youself', 'yrself', 'you', 'u', 'ur']);

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function canonical(word) {
  const w = word.toLowerCase().replace(/[^a-z?]/g, '');
  if (!w) return null;
  for (const [c, list] of Object.entries(ALIASES)) if (list.includes(w)) return c;
  if (w.length < 4) return null;
  for (const [c, list] of Object.entries(ALIASES)) for (const a of list) if (a.length >= 4 && lev(w, a) <= (a.length > 5 ? 2 : 1)) return c;
  return null;
}
// "30", "30 min", "in 1 hour", "half hour", "1.5 hours", "2 ghante" -> minutes or null
const BREAK_WORDS = /休息|休憩|休み|ブレイク|쉬|descanso|pausa|pause|pausa|перерыв|ब्रेक|विश्रांती|विश्राम|இடைவேளை|பிரேக்|బ్రేక్|ব্রেক|બ્રેક|ஓய்வு|విరామం|విశ్రాంతి|বিরতি|বিশ্রাম|વિરામ|આરામ|ಬ್ರೇಕ್|ವಿರಾಮ|ವಿಶ್ರಾಂತಿ|\bbreak\b/i;
const REMIND_WORDS = /提醒|叫我|リマインド|知らせ|通知|알려|recuerd|rappel|erinner|याद|आठवण|நினைவூட்|ஞாபகப்படுத்|நியாபக|గుర్తు|মনে করিয়ে|યાદ|ನೆನಪಿಸ|ನೆನಪು|nenapis|nenapu|remind|nudge|ping/i;
const NUMW = { a:1, an:1, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, fifteen:15, twenty:20, thirty:30, forty:40, sixty:60 };
function parseMinutes(s) {
  s = s.replace(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty)\b(?=\s*(?:-\s*)?(?:hours?|hrs?|mins?|minutes?)\b)/gi, w => NUMW[w.toLowerCase()]);
  if (/(ஒரு|ఒక|এক|એક|ಒಂದು)\s*(நிமிட|நிமிஷ|నిమిష|মিনিট|મિનિટ|ನಿಮಿಷ)/.test(s) || /\b(ondu|ond)\s+(nimisha|nimisa|minute)\b/i.test(s)) return 1;
  if (/\bhalf\s*(an?\s*)?(hour|hr)\b|\badha\s*ghanta\b|半小时|半時間|आधा घंटा/i.test(s)) return 30;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|ghante|ghanta|小时|小時|時間|घंटे|घंटा|तास|மணி|గంట|ঘণ্টা|કલાક|ಗಂಟೆ|gante|分钟|分鐘|分|分間|mins?|minutes?|m|मिनिट|मिनट|நிமிட\S*|நிமிஷ\S*|నిమిష\S*|মিনিট|મિનિટ|ನಿಮಿಷ\S*|nimisha)?/i);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (/^(h$|hour|hr|ghant|小时|小時|時間|घंट|तास|மணி|గంట|ঘণ্টা|કલાક|ಗಂಟೆ|gante)/i.test(m[2] || '')) n *= 60;
  return Math.round(n);
}
const LANGS = { english: 'en', en: 'en', hindi: 'hi', hi: 'hi', hinglish: 'hinglish', marathi: 'mr', tamil: 'ta', telugu: 'te', kannada: 'kn', kanglish: 'kanglish', bengali: 'bn', gujarati: 'gu', auto: null, default: null };
function parseLanguage(s) {
  for (const w of s.toLowerCase().split(/\W+/)) {
    if (w in LANGS) return { value: LANGS[w], word: w };
    for (const k of Object.keys(LANGS)) if (k.length > 3 && lev(w, k) <= 1) return { value: LANGS[k], word: k };
  }
  return null;
}
// Returns { cmd, arg, minutes?, nickname?, language? } or null.
// strict=true (plain DMs): only accept clear, short, command-shaped messages to avoid hijacking normal chat.
function parse(text, { strict = false } = {}) {
  const cm = text.match(/^\s*(?:\/amigo\s*)?(?:flash\s*cards?|cue\s*cards?|cards?|rehearse|practice)\s*:\s*([\s\S]+)$/i);
  if (cm) return { cmd: 'cards', arg: cm[1].trim() };
  const words = text.trim().replace(/^\/amigo\s*/i, '').split(/\s+/).filter(Boolean);
  if (!words.length) return { cmd: 'help', arg: '' };
  const w0 = words[0].toLowerCase().replace(/[^a-z]/g, '');
  if (['vent', 'venting', 'rant', 'ranting'].includes(w0)) return strict && words.length > 3 ? null : { cmd: 'vent', arg: words.slice(1).join(' ') };
  if (['cards', 'flashcards', 'flashcard', 'cuecards', 'cue', 'rehearse', 'practice'].includes(w0) && words.length <= 3) return { cmd: 'cards', arg: '' };
  if (['cheer', 'joke', 'jokes', 'motivate', 'motivation', 'pep'].includes(w0) && words.length <= 5) return { cmd: 'cheer', arg: words.slice(1).join(' ') };
  if (['breathe', 'breathing', 'breath', 'relax', 'calm', 'unwind'].includes(w0) && words.length <= 3) return { cmd: 'breathe', arg: '' };
  if (['esc', 'escape', 'postpone', 'snooze', 'delay', 'reschedule'].includes(w0) && words.length <= 4) { const rest = words.slice(1).join(' '); const m = rest ? parseMinutes(rest) : 30; if (rest && m == null && !/^(it|break|my break|the break|please|pls|now|later)$/i.test(rest)) return null; return { cmd: 'postpone', arg: '', minutes: m == null ? 30 : m }; }
  if (w0 === 'latte' && words.length <= 2) return { cmd: 'latte', arg: '' };
  if (w0 === 'timer' && words.length <= 4) { const m = parseMinutes(words.slice(1).join(' ')); return { cmd: 'timer', arg: '', minutes: m == null ? (words.length === 1 ? 5 : null) : m }; }
  if (['voice', 'audio'].includes(w0) && words.length <= 3) {
    const a = words.slice(1).join(' ').toLowerCase();
    return { cmd: 'voice', arg: a, on: /\b(off|no|stop|mute|disable|disabled|nahi|band)\b/.test(a) ? false : /\b(on|yes|enable|enabled|start|chalu)\b/.test(a) ? true : null };
  }
  if (/^remind(er|ers|me)?$/.test(w0)) {
    const full = words.join(' ');
    if (strict && words.length > 40) return null;
    if (strict && !(/^remind(er|ers)?$/.test(w0) && (words[1] || '').toLowerCase().replace(/[^a-z]/g, '') === 'me') && !/^reminders?$/.test(w0) && w0 !== 'remindme') return null;
    if (BREAK_WORDS.test(full)) { const minutes = parseMinutes(full); return minutes != null ? { cmd: 'break', arg: full, minutes } : strict ? null : { cmd: 'break', arg: full, minutes: null }; }
    const r = parseReminder(full);
    return r ? { cmd: 'remind', arg: full, remind: r } : strict ? null : { cmd: 'remind', arg: full, remind: null };
  }
  if (strict && words.length > 12) return null;
  const cmd = canonical(words[0]);
  if (!cmd) {
    // Free-form break request in any language: needs a number + break word (+ a remind word in plain DMs)
    const full = words.join(' ');
    const minutes = parseMinutes(full);
    if (minutes != null && BREAK_WORDS.test(full) && (!strict || REMIND_WORDS.test(full))) return { cmd: 'break', arg: full, minutes };
    const w = parseWhen(full);
    if (w && EVENT_WORDS.test(full) && (!strict || /(\b(i|i'?ve|my|we|have|got|mera|meri|mujhe)\b|我|私|があ|有个|有一个|मेरी|मेरा|मुझे|माझी|माझा|मला)/i.test(full))) return { cmd: 'event', arg: full, title: eventTitle(full), when: w.date };
    return null;
  }
  let rest = words.slice(1);
  const arg = rest.join(' ');
  if (cmd === 'event') { const w = parseWhen(arg); if (!w) return strict ? null : { cmd, arg, title: eventTitle(arg), when: null }; return { cmd, arg, title: eventTitle(arg), when: w.date }; }
  if (cmd === 'cancel') { const ok = rest.every(w => ['all', 'reminders', 'reminder', 'nudges', 'mine', 'everything', 'my'].includes(w.toLowerCase())); if (strict && !ok) return null; return { cmd, arg }; }
  if (cmd === 'meeting' && /\b(at|am|pm|tomorrow)\b|\d:\d\d|^in\b/i.test(arg)) { const w = parseWhen(arg); if (w) return { cmd: 'event', arg, title: 'meeting', when: w.date }; }
  if (cmd === 'break' || cmd === 'meeting') {
    const minutes = parseMinutes(arg);
    if (strict && minutes == null) return cmd === 'break' && !rest.length ? { cmd, arg, minutes: null } : null;
    return { cmd, arg, minutes };
  }
  if (cmd === 'call') {
    const first = words[0].toLowerCase();
    if (strict && !(['rename', 'nickname', 'nick'].includes(first) || STRONG_SELF.has((words[1] || '').toLowerCase()))) return null;
    while (rest.length > 1 && SELF.has(rest[0].toLowerCase())) rest.shift();
    if (words[0].toLowerCase() === 'be' && words.length === 1) return null;
    if (rest.length === 1 && SELF.has(rest[0].toLowerCase())) return { cmd, arg, nickname: null };
    const nick = rest.join(' ').replace(/^["'“‘]|["'”’]$/g, '').trim();
    if (strict && (!nick || (words[0].toLowerCase() === 'name' && words.length < 3))) return null;
    return { cmd, arg, nickname: nick || null };
  }
  if (cmd === 'language') { const l = parseLanguage(arg); if (strict && !l) return null; return { cmd, arg, language: l }; }
  if (cmd === 'forget') { if (strict && words.length > 2) return null; return { cmd, arg }; }
  if (cmd === 'clear') { const ok = rest.every(w => ['chat', 'all', 'the', 'this', 'history', 'messages', 'my', 'it'].includes(w.toLowerCase())); if (strict && !ok) return null; return { cmd, arg }; }
  if (cmd === 'help') { if (strict && words.length > 2) return null; return { cmd, arg }; }
  return null;
}
// Plain-language requests for the two prep helpers: "can you help me prepare, like flashcards", "I need some deep breaths".
// Returns { cards, breathe } flags (both false if nothing matched). Panic wording ("can't breathe") is left to the safety layer.
const PANIC_BREATH = /\b(can'?t|cannot|couldn'?t|hard to|trouble|difficulty|short of|out of)\s+(\w+\s+)?breath/i;
function naturalHelp(text) {
  const t = String(text || '');
  if (t.length > 300) return { cards: false, breathe: false };
  const cards = /\b(flash\s*-?cards?|cue\s*-?cards?|note\s*-?cards?)\b/i.test(t); // only when asked for by name; Amigo then asks for the notes
  const breathe = !PANIC_BREATH.test(t) && /\b(deep breaths?|breathing( exercise)?s?|breathe|box breathing|calm me down)\b/i.test(t);
  return { cards, breathe };
}
// "cheer me up", "tell me a joke", "I need some motivation": a joke plus a motivation that fits what they said.
const WANTS_CHEER = /\b(cheer (me )?up|cheer me|tell me a joke|a joke|make me laugh|motivate me|some motivation|need motivation|pep talk|boost my (mood|morale|confidence))\b/i;
const wantsCheer = t => String(t || '').length <= 400 && WANTS_CHEER.test(t);
module.exports = { parse, parseMinutes, canonical, naturalHelp, wantsCheer };
