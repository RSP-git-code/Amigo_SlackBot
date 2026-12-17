// Meeting flashcards: turn rough notes into ready-to-hold cue cards (open, key points, likely questions, close, calm card)
// plus a few coaching notes. Rule-based on purpose: instant, private, no model, nothing stored.
const cheerUp = require('./cheer');
const WPM = 130;
const FILLERS = /\b(um+|uh+|erm|basically|actually|you know|kind of|sort of|like,|literally|honestly)\b/gi;
const HEDGES = /\b(i think|maybe|perhaps|sorry|i guess|just|a bit|hopefully|probably)\b/gi;
const STRONG_ASK = /\b(approv\w+|sign[- ]?off|decision|decide|go-ahead|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|end of|\d))/i;
const ASK = /\b(need|ask|approve|approval|decision|decide|please|request|want you to|next step|sign[- ]?off|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d))/i;
const BRIDGES = ['Which brings me to…', 'Next…', 'So what does that mean?', 'Here is the important part…', 'And that leads to…'];
const QUESTIONS = ['Why now, and what happens if we do nothing?', 'What is the biggest risk, and how will we know it is working?', 'What exactly do you need from us, and by when?'];
const wc = s => (s.match(/\S+/g) || []).length;
const trim = (s, n) => { const w = s.split(/\s+/); return w.length <= n ? s : w.slice(0, n).join(' ') + '…'; };
const cleanLead = s => s.replace(/^[\s\-*•\d.)]+/, '').replace(/^(so|and|also|then|first(?:ly)?|second(?:ly)?|third(?:ly)?|finally|basically|okay|ok)[,\s]+/i, '').replace(/^(i think|i want to say|we should|i will talk about|i'?ll talk about|talk about)\s+/i, '').trim();
const cue = s => trim(cleanLead(s).split(/[,;:—–]| because | which | so that /i)[0].trim(), 9).replace(/[.!?]+$/, '');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function split(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let topic = null, body = lines;
  if (lines.length >= 3 && wc(lines[0]) <= 8 && !/[.!?]$/.test(lines[0]) && !/^[-*•\d]/.test(lines[0])) { topic = lines[0].replace(/:$/, ''); body = lines.slice(1); }
  let points = body.length >= 2 ? body : body.join(' ').split(/(?<=[.!?])\s+|;\s+/);
  points = points.map(p => p.replace(/^[\s\-*•\d.)]+/, '').trim()).filter(p => wc(p) >= 3);
  return { topic, points };
}

// -> { topic, cards: [{ title, lines[] }], coach: [string], minutes }
function buildCards(text) {
  const { topic: t, points: all } = split(text);
  if (all.length < 2) return null; // one sentence is not enough to build cards from
  const points = all.slice(0, 5), extra = all.length - points.length;
  const topic = t || cue(points[0]);
  const words = wc(text), minutes = Math.max(1, Math.round(words / WPM * 10) / 10);
  const cards = [];
  cards.push({ title: '🎬 Open', lines: [`Say: "Thanks for the time. In the next ${Math.max(2, Math.round(minutes))} minutes I'll cover *${topic}*, and end with what I need from you."`, 'Pause for one breath before the first word.'] });
  points.forEach((p, i) => cards.push({ title: `📌 Point ${i + 1} of ${points.length}`, lines: [`*${cap(cue(p))}*`, `In your words: ${trim(cleanLead(p), 28)}`, `Bridge: _${BRIDGES[i % BRIDGES.length]}_`] }));
  const num = text.match(/\b\d[\d,.]*\s*(?:%|k|m|x|crore|lakh|users|days|weeks|months|hours)?/i);
  const qs = [...QUESTIONS]; if (num && wc(num[0]) && /\d/.test(num[0])) qs.unshift(`Where does the number *${num[0].trim()}* come from?`);
  cards.push({ title: '❓ Likely questions', lines: qs.slice(0, 4).map((q, i) => `${i + 1}. ${q}`).concat('Tip: answer in one sentence, then stop.') });
  const ask = [...all].reverse().find(p => STRONG_ASK.test(p)) || [...all].reverse().find(p => ASK.test(p));
  cards.push({ title: '🎯 Close', lines: [`Recap: ${points.slice(0, 3).map(p => cue(p).toLowerCase()).join(' · ')}.`, ask ? `The ask: *${trim(cleanLead(ask), 22)}*` : 'The ask: *[add what you need + by when]*', 'End with: "Thank you. Happy to take questions."'] });
  cards.push({ title: '🌿 Calm card', lines: ['Feet flat, shoulders down. One slow breath: in 4, hold 4, out 4. You know this material.'] });

  const coach = [];
  if (words > 450) coach.push(`That is about ${Math.round(minutes)} min of talking. Trim to 3 to 5 points so people remember them.`);
  else coach.push(`About ${minutes < 1 ? 'under a minute' : `${Math.round(minutes)} min`} spoken at a normal pace. Good length.`);
  const f = (text.match(FILLERS) || []).length, h = (text.match(HEDGES) || []).length;
  if (f + h >= 3) coach.push(`Watch the softeners (${f + h} like "just", "I think", "basically"). Cut them and say it plainly.`);
  if (!num) coach.push('Add one concrete number or example. It makes a point stick.');
  if (!ask) coach.push('I could not find a clear ask. Finish with exactly what you need and by when.');
  if (extra > 0) coach.push(`You gave me ${all.length} points, I used the first 5. Which ${extra} can wait for the Q&A?`);
  return { topic, cards, coach: coach.slice(0, 3), minutes, words, cheer: cheerUp.make(`${topic} ${text}`) };
}

function toBlocks({ topic, cards, coach, cheer }) {
  const blocks = [{ type: 'header', text: { type: 'plain_text', text: `🃏 Cue cards: ${topic}`.slice(0, 150) } },
    { type: 'context', elements: [{ type: 'mrkdwn', text: 'Ready to hold. Screenshot them or keep this chat open. I do not save your notes.' }] }];
  for (const c of cards) blocks.push({ type: 'divider' }, { type: 'section', text: { type: 'mrkdwn', text: `*${c.title}*\n${c.lines.join('\n')}`.slice(0, 2900) } });
  blocks.push({ type: 'divider' }, { type: 'section', text: { type: 'mrkdwn', text: `*🎤 Coach notes*\n${coach.map(c => '• ' + c).join('\n')}\n\nRehearse once out loud, then say \`breathe\` before you start.${cheer ? '\n\n' + cheerUp.format(cheer) : ''}` } });
  return blocks;
}
const ENTER = 'Send me your meeting or presentation notes and I will turn them into cue cards. 🃏 Bullet points are great, one per line, with an optional title on the first line. Say `done` to cancel.\n_Example:_\n`Q3 launch plan`\n`Signups are up 40% since the new onboarding`\n`Support tickets doubled so we need two more agents`\n`I need approval for the hires by Friday`';
module.exports = { buildCards, toBlocks, ENTER, split };
