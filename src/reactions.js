// Emoji reactions: a quiet way for Amigo to say "I heard you" without adding another wall of text.
// Reacts only to the user's own DM (needs the reactions:write scope). Never on distress or guardrail hits.
const SETS = {
  greeting: ['wave', 'smile', 'sunny'],
  bye: ['wave', 'seedling', 'sparkles'],
  thanks: ['blush', 'pray', 'smiling_face_with_3_hearts', 'sparkles'],
  happy: ['tada', 'raised_hands', 'partying_face', 'sparkles', 'star2'],
  tired: ['sleeping', 'face_exhaling', 'battery', 'hugging_face'],
  stressed: ['hugging_face', 'face_exhaling', 'ocean', 'muscle'],
  nervous: ['four_leaf_clover', 'muscle', 'fist', 'dizzy'],
  bored: ['eyes', 'thinking_face', 'bulb'],
  frustrated: ['hugging_face', 'face_exhaling', 'headphones'],
  about: ['wave', 'blush'],
  other: ['eyes', 'thinking_face', 'ear', 'speech_balloon'],
  scheduled: ['white_check_mark', 'alarm_clock', 'ok_hand'],
  nickname: ['sparkles', 'smile', 'tada'],
  cancelled: ['ok_hand', 'white_check_mark']
};
// What the user's own emoji / words suggest, checked before the intent set.
const CUES = [
  [/😂|🤣|\blol\b|\blmao\b|\bhaha+/i, ['joy', 'laughing', 'sweat_smile']],
  [/\bcoffee\b|\btea\b|☕|\bchai\b|奶茶|コーヒー|ラテ/i, ['coffee', 'tea', 'sparkles']],
  [/\bpizza\b|\blunch\b|\bdinner\b|\bsnack\b|खाना|\bbhukh\b/i, ['pizza', 'yum', 'fork_and_knife']],
  [/\bweekend\b|\bholiday\b|\bvacation\b|\bleave\b|छुट्टी/i, ['palm_tree', 'sunglasses', 'tada']],
  [/\b(promotion|promoted|got the job|offer|passed|cleared|selected)\b/i, ['tada', 'partying_face', 'trophy', 'raised_hands']],
  [/\b(deadline|due)\b/i, ['hourglass_flowing_sand', 'muscle']],
  [/\bsorry\b/i, ['hugging_face', 'blush']]
];
const NEVER = new Set(['distress', 'injection', 'boundary', 'advice']);
const pick = (a, rng) => a[Math.floor(rng() * a.length)];

// kind: a brain intent, or 'scheduled' | 'nickname' | 'cancelled' for command outcomes.
// Returns an emoji name (no colons) or null. `rate` keeps it from reacting to every single message.
function pickReaction(kind, text = '', { rng = Math.random, rate = 0.7 } = {}) {
  if (NEVER.has(kind)) return null;
  if (['scheduled', 'nickname', 'cancelled'].includes(kind)) return pick(SETS[kind], rng);
  if (rng() > rate) return null;
  for (const [re, set] of CUES) if (re.test(text) && ['other', 'happy', 'bored', 'tired', 'stressed', 'greeting', 'thanks'].includes(kind)) return pick(set, rng);
  return pick(SETS[kind] || SETS.other, rng);
}
module.exports = { pickReaction, SETS };
