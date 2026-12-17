// "Cheer me up": one clean joke plus a short motivation that fits the situation. Rule-based on purpose (instant, private, nothing stored).
// Used by the `cheer me up` / `joke` / `motivate me` requests and as the closing of the cue cards.
const SITUATIONS = [
  ['interview', /\b(interview|hr round|job offer|recruiter|screening|panel)\b|इंटरव्यू/i],
  ['presentation', /\b(present\w*|pitch|demo|keynote|speech|talk|all[- ]hands|ppt|slides?|board|client|review|appraisal)\b|प्रेजेंटेशन/i],
  ['deadline', /\b(deadline|due|overdue|behind|backlog|swamped|overwhelm\w*|too much|burn(ed|t)? ?out|sprint|release|launch)\b/i],
  ['tired', /\b(tired|exhaust\w*|drained|sleepy|worn out|long day|thak\w*)\b|थक/i],
  ['sad', /\b(sad|down|low|upset|bad day|rough day|demotivated|unmotivated|stuck|discouraged|bejaar\w*)\b/i],
  ['meeting', /\b(meeting|call|standup|stand-up|sync|1:1|one[- ]on[- ]one)\b/i]
];
const MOTIVATION = {
  presentation: [
    'You know this material better than anyone in the room, and the room wants you to do well. Nail the first sentence and the rest follows.',
    'Nerves mean you care, and caring shows up as preparation. Slow breath out, shoulders down, say the first line.',
    'Nobody will remember a stumble, they will remember a clear point. Pick the one thing you want them to take away and say it plainly.'
  ],
  interview: [
    'They already liked you enough to call. Now it is two people finding out if they fit. Answer one question at a time, and a pause to think is allowed.',
    'You do not need a perfect answer, you need an honest and specific one. A real example beats a polished line every time.',
    'You are interviewing them too. Be curious, ask your questions, and remember you bring something they need.'
  ],
  deadline: [
    'Big pile, small steps. Pick the one task that unblocks the rest, give it 25 focused minutes, then look again.',
    'You do not have to feel ready to begin. Start with the ugliest 10 minutes, momentum does the rest.',
    'Say out loud what is truly due first and what can wait. Half of the stress is the list in your head, so get it on paper.'
  ],
  tired: [
    'Rest is part of the work, not a reward for finishing it. Water, five minutes away from the screen, then one small thing.',
    'Tired is a signal, not a character flaw. Do the one thing that matters today and let the rest be tomorrow.'
  ],
  sad: [
    'Rough days do not cancel the good work you have already done. Be as kind to yourself as you would be to a teammate.',
    'You do not have to fix today, just get through the next hour. A short walk and a glass of water count as progress.'
  ],
  meeting: [
    'You do not have to win the meeting, just say the one thing you came to say, clearly. Everything else is a bonus.',
    'Ask the question you are afraid is silly. Someone else is wondering the same thing.'
  ],
  general: [
    'Small steps still count. You have handled hard days before and you are handling this one.',
    'Progress is not loud. Doing the next small thing is enough for today.',
    'You are doing better than you think. Take one breath, pick one thing, begin.'
  ]
};
const JOKES = {
  presentation: [
    'Why did the presenter bring a ladder? To reach the high points.',
    'Good news: nobody remembers slide 14. Better news: neither will you.',
    'A slide walks into a meeting and says: "Relax, I only have bullet points."'
  ],
  interview: [
    'Why did the candidate bring a ladder to the interview? They heard the position was a step up.',
    'Interviewer: "Where do you see yourself in five years?" Me: "Hopefully not still looking for the mute button."'
  ],
  deadline: [
    '"I love deadlines. I love the whooshing sound they make as they go by." (Douglas Adams)',
    'My to-do list and I have a lot in common: we both keep getting longer and neither is finished.'
  ],
  tired: [
    'I am not tired, I am just buffering.',
    'Coffee: because adulthood does not come with a snooze button.'
  ],
  sad: [
    'Why did the coffee file a police report? It got mugged.',
    'I asked my calendar for a free hour. It laughed in meetings.'
  ],
  meeting: [
    'This meeting could have been an email. This email could have been a nap.',
    'The best part of a meeting is the sound of everyone unmuting at the same time to say "No, you go ahead".'
  ],
  general: [
    'Why do programmers prefer dark mode? Because light attracts bugs.',
    'Why did the coffee file a police report? It got mugged.',
    'I would tell you a UDP joke, but you might not get it.',
    'I asked my calendar for a free hour. It laughed in meetings.'
  ]
};
const pick = (a, rng) => a[Math.floor(rng() * a.length)];
function situationOf(text) { const t = String(text || ''); for (const [name, re] of SITUATIONS) if (re.test(t)) return name; return 'general'; }
// -> { situation, joke, motivation }
function make(text, rng = Math.random) {
  const situation = situationOf(text);
  const jokes = [...(JOKES[situation] || []), ...(situation === 'general' ? [] : JOKES.general.slice(0, 2))];
  return { situation, joke: pick(jokes, rng), motivation: pick(MOTIVATION[situation], rng) };
}
const format = c => `😄 ${c.joke}\n\n💪 ${c.motivation}`;
module.exports = { make, format, situationOf, SITUATIONS, MOTIVATION, JOKES };
