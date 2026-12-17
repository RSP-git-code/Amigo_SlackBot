// Vent mode: Amigo mostly just listens. No advice, no model, nothing saved. Auto-ends after 30 quiet minutes.
const MINUTES = 30;
const DONE = /^\s*(done|stop|end|exit|enough|finished|that'?s (it|all)|i'?m (done|good|ok(ay)?)|ok(ay)? (done|thanks|thank you)|bas|ho gaya|khatam)\b[\s.!]*$/i;
const START = /\b(?:i\s+)?(?:wanna|want to|need to|have to|let me|can i|could i|i'?d like to|lemme)\s+(?:just\s+)?(?:vent|rant)\b|\bvent(?:ing)?\s+(?:mode|time)\b|\bjust\s+(?:vent|rant)\b/i;
const LISTEN = {
  en: ['I\'m listening.', 'That sounds really frustrating.', 'Mm, go on. 🫂', 'Ugh, that\'s a lot.', 'I hear you.', 'That\'s not fair on you.', 'Keep going, I\'m here.'],
  hinglish: ['Main sun raha hoon. 🫂', 'Ye toh sach mein frustrating hai.', 'Haan, bolte raho.', 'Uff, kaafi hai ye.', 'Samajh sakta hoon.', 'Tumhare saath galat hua yaar.'],
  hi: ['मैं सुन रहा हूँ। 🫂', 'यह सच में परेशान करने वाला है।', 'हाँ, बोलते रहिए।', 'मैं समझ सकता हूँ।']
};
const ENTER = {
  en: 'Vent mode is on. 🫂 Say whatever you like, as messy as you want. I won\'t give advice unless you ask, I\'ll mostly just listen, and I won\'t keep any of it. Type `done` when you\'re finished.',
  hinglish: 'Vent mode on hai. 🫂 Jo dil mein hai bolo, bina filter ke. Main advice nahi dunga, bas sunuunga, aur kuch save nahi hoga. Jab ho jaye toh `done` likh dena.',
  hi: 'वेंट मोड चालू है। 🫂 जो मन में है बेझिझक कहिए। मैं सलाह नहीं दूँगा, बस सुनूँगा, और कुछ सेव नहीं होगा। पूरा होने पर `done` लिखिए।'
};
const EXIT = {
  en: 'Thanks for trusting me with that. 💛 Hope it feels a little lighter. Want a 5-minute break reminder? Just say `break 5`.',
  hinglish: 'Bharosa karne ke liye thanks. 💛 Umeed hai thoda halka lag raha hoga. 5 minute ka break reminder chahiye? `break 5` bol do.',
  hi: 'भरोसा करने के लिए धन्यवाद। 💛 उम्मीद है थोड़ा हल्का लग रहा होगा। 5 मिनट के ब्रेक का रिमाइंडर चाहिए? `break 5` लिखिए।'
};
const L = lang => (lang === 'hinglish' || lang === 'hi' ? lang : 'en');
const isActive = u => !!(u && u.ventUntil && u.ventUntil > Date.now());
const until = () => Date.now() + MINUTES * 60000;
// What to do with a message while venting. Returns { end } | { text?, react }.
function step(text, lang, rng = Math.random) {
  if (DONE.test(text)) return { end: true, text: EXIT[L(lang)] };
  // Only sometimes answer in words; mostly a reaction, so it feels like being listened to, not interviewed.
  const speak = rng() < 0.4 || text.length > 280;
  const pool = ['en', 'hinglish', 'hi'].includes(lang) ? LISTEN[L(lang)] : null;
  return { text: speak && pool ? pool[Math.floor(rng() * pool.length)] : null, react: ['hugging_face', 'ear', 'face_exhaling', 'heart', 'pray'][Math.floor(rng() * 5)] };
}
module.exports = { START, ENTER, EXIT, DONE, isActive, until, step, L, MINUTES };
