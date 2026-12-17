// Personal reminders: "remind me to send the report at 5pm" and kindness nudges like
// "remind me to thank Priya tomorrow 10am". Always scheduled as a DM to the user themself (never to a coworker).
const { parseWhen } = require('./when');
const NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, sixty: 60 };
const KIND_RE = /\b(thank\w*|appreciat\w*|congrat\w*|check(?:\s+in)?\s+(?:on|with)|say\s+hi|wish|apolog\w+|compliment|praise|kudos|well done)\b/i;
const PERSON_RE = /\b(?:thank|thanks|congratulate|congratulations\s+to|check(?:\s+in)?\s+(?:on|with)|appreciate|wish|apologi[sz]e\s+to|say\s+hi\s+to|message|text|call|ping)\s+(?:to\s+)?([A-Z][\w'’-]{1,20})/;
const TIME_PARTS = [
  /\bin\s+\d+(?:\.\d+)?\s*(?:days?|hours?|hrs?|h|mins?|minutes?|m)\b/gi,
  /\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi,
  /\bat\s+\d{1,2}(?::\d{2})?\b/gi,
  /\b\d{1,2}:\d{2}\b/g,
  /\b(?:tomorrow|tonight|today|next\s+week|this\s+(?:morning|afternoon|evening)|(?:in\s+the\s+)?(?:morning|afternoon|evening))\b/gi
];

function clean(s) { return s.replace(/[<>@`*_~]/g, '').replace(/\s+/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').replace(/\s+(at|by|on|in|for)$/i, '').trim(); }

function whenOf(s, now) {
  const days = s.match(/\bin\s+(\d+)\s*days?\b/i);
  const at = (d, h) => { d.setHours(h, 0, 0, 0); return d; };
  if (days) return at(new Date(now.getTime() + days[1] * 86400000), 9);
  if (/\bnext\s+week\b/i.test(s)) return at(new Date(now.getTime() + 7 * 86400000), 9);
  const w = parseWhen(s, now); if (w) return w.date;
  const d = new Date(now);
  if (/\btomorrow\b/i.test(s)) { d.setDate(d.getDate() + 1); return at(d, /evening/i.test(s) ? 18 : /afternoon/i.test(s) ? 14 : 9); }
  const slot = [[/\btonight\b/i, 20], [/\b(this\s+)?evening\b/i, 18], [/\b(this\s+)?afternoon\b/i, 14], [/\b(this\s+)?morning\b/i, 9]].find(([re]) => re.test(s));
  if (slot) { at(d, slot[1]); if (d <= now) d.setDate(d.getDate() + 1); return d; }
  return null;
}

// -> { what, when, kind: 'kind'|'work', person } or null. No time phrase = null (we need to know when).
function parseReminder(text, now = new Date()) {
  let s = text.replace(/^\s*(?:please\s+)?remind(?:er|ers)?(?:\s+me)?\s*:?\s*/i, '').replace(/^(?:to|about|that)\s+/i, '');
  s = s.replace(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty)\b(?=\s*(?:days?|hours?|hrs?|mins?|minutes?)\b)/gi, w => NUMW[w.toLowerCase()]);
  const date = whenOf(s, now);
  if (!date) return null;
  let what = s; for (const re of TIME_PARTS) what = what.replace(re, ' ');
  what = clean(what).replace(/^(?:to|about|that)\s+/i, '').slice(0, 120);
  if (!what) return null;
  const kind = KIND_RE.test(what) ? 'kind' : 'work';
  const person = (what.match(PERSON_RE) || [])[1] || null;
  return { what, when: date, kind, person };
}

// The DM Amigo will send to the user at the scheduled time.
function reminderText({ what, kind, person }) {
  if (kind !== 'kind') return `⏰ *Reminder:* ${what}`;
  const who = person || 'them';
  const starter = /thank|appreciat/i.test(what) ? `Try: "Hey ${person || 'there'}, thanks for what you did, it really helped me."`
    : /congrat/i.test(what) ? `Try: "Hey ${person || 'there'}, congratulations! You earned it."`
    : /check/i.test(what) ? `Try: "Hey ${person || 'there'}, how are you holding up? No need to reply fast."`
    : /apolog/i.test(what) ? `Try: "Hey ${person || 'there'}, I'm sorry about earlier. Can we reset?"`
    : `Try: "Hey ${person || 'there'}, I was thinking of you. Hope your day is going well."`;
  return `💛 *Kindness nudge:* you wanted to ${what}. A small message can make ${who === 'them' ? "someone's" : who + "'s"} whole day.\n${starter} (Your words are best, this is just a starter.)`;
}
module.exports = { parseReminder, reminderText };
