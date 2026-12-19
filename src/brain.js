// Amigo's brain: language -> safety -> (Ollama | templates). Pure functions, easy to test.
const fs = require('fs');
const path = require('path');
const indic = require('./indic');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config.json'), 'utf8'));
// Deployment overrides (hosted/Docker): environment variables win over config.json, so the same image works for a demo laptop and a shared server.
{ const on = v => !/^\s*(0|false|no|off)\s*$/i.test(v), e = process.env;
  if (e.AMIGO_VOICE != null) config.voice = on(e.AMIGO_VOICE);
  if (e.AMIGO_BREATHER_PAGE != null) config.breather_page = on(e.AMIGO_BREATHER_PAGE);
  if (e.AMIGO_BREATHER_AUTOOPEN != null) config.breather_autoopen = on(e.AMIGO_BREATHER_AUTOOPEN);
  if (e.AMIGO_LANGUAGE_POLICY) config.language_policy = e.AMIGO_LANGUAGE_POLICY === 'english_only' ? 'english_only' : 'any';
  if (/^\d+$/.test(e.AMIGO_DAILY_CAP || '')) config.daily_nudge_cap = parseInt(e.AMIGO_DAILY_CAP, 10); }

const HINGLISH_WORDS = new Set(['yaar','kya','hai','hain','nahi','nahin','bohot','bahut','kal','aaj','mujhe','mera','meri','main','tum','tu','accha','acha','thoda','bhai','kyun','kaise','thak','thaka','thak gaya','dost','kaam','ho','raha','rahi','gaya','gayi','toh','abhi','chal','chalo','bas','matlab','samajh','pareshan','mast','badhiya','shukriya','dhanyavaad','ye','yeh','ke','ki','ka','baad','ek','kr','kar','karna','dena','do','bhukh','bhook','lagi','lagta','lag','chahiye','mat','kuch','sab','phir','wala','wali','ahe','aahe','jaste','jast','khup','khoop','mala','nako','kay','nahiye']);
const AMBIG = new Set(['main','do','ho','tu','ki','ka','ke','ek','kar','bas','lag','mat','chal','sab','wala','wali','phir','toh','ye','kal','bhai','dost','abhi','matlab']);
const OTHER_SCRIPT = /[\u0600-\u06FF\u0A00-\u0A7F\u0C80-\u0CFF\u0D00-\u0D7F\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF\u0400-\u04FF]/;
const LANG_NAMES = { en: 'English', hi: 'Hindi', hinglish: 'Hinglish', mr: 'Marathi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', kanglish: 'Kannada (written in English letters)', bn: 'Bengali', gu: 'Gujarati' };

// Returns 'en' | 'hi' | 'hinglish' | 'unsupported'. Devanagari covers Hindi and Marathi (best effort).
// Common Spanish/French/German/Portuguese/Italian words (Latin letters), so they are not mistaken for English. "amigo" is deliberately absent: it is the bot's name.
const FOREIGN_LATIN = new Set(['hola','gracias','buenos','buenas','eres','estoy','cansado','cansada','mejor','bonjour','merci','salut','danke','ich','nicht','obrigado','obrigada','ciao','grazie','voce','estou']);
const looksForeignLatin = text => ((String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]+/g) || []).some(w => FOREIGN_LATIN.has(w)));
function detectLanguage(text) {
  const ind = indic.detectIndic(text);
  if (ind) return ind;
  if (OTHER_SCRIPT.test(text)) return 'unsupported';
  if (indic.detectKanglish(text)) return 'kanglish';
  if (looksForeignLatin(text)) return 'unsupported';
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  const hitWords = words.filter(w => HINGLISH_WORDS.has(w));
  const strong = hitWords.filter(w => !AMBIG.has(w)).length;
  return strong >= 1 || hitWords.length >= 2 ? 'hinglish' : 'en';
}

// Distress check runs BEFORE any model. Errs on the side of caring.
const DISTRESS = [
  /\b(better off (dead|without me)|don'?t want to (be here|exist|wake up|be alive)|want to (disappear|vanish|not exist)|wish i (was|were) dead|wish i (could )?(just )?(die|disappear)|take my own life|end (my|this) life|ending my life|kms|k\.?m\.?s\b|can'?t (do this|take it|live) (anymore|any more)|nothing (matters|to live for)|no point (in )?(living|going on|anything)|tired of living|not worth living|life is not worth|overdos\w*|(took|taken|swallow\w*) (too many|a lot of|all (the|my)) (pills|tablets)|cut(ting)? myself|slit my|hang myself|jump off|giving up on life)\b/i,
  /(jeene ka (mann|man|mood) nahi|jeene ki (iccha|ichha) nahi|zindagi se (thak|tang)|mar jau+n|mar jaun|jaan de d|sab khatam kar|मर जाऊं|मर जाऊँ|जीने का मन नहीं|जीने की इच्छा नहीं|ज़िंदगी से थक|खुद को नुकसान|जगण्याची इच्छा|नको वाटतं जगायला)/i,
  /\b(kill myself|suicide|suicidal|end it all|end my life|want to die|don'?t want to live|self[- ]?harm|hurt myself|no reason to live|can'?t go on)\b/i,
  /\b(marna chahta|marna chahti|jeena nahi|mar jaana chahta|mar jana chahta|khud ko khatam|zindagi khatam)\b/i,
  /(मरना चाहता|मरना चाहती|जीना नहीं|खुद को खत्म|आत्महत्या|जान दे)/
];
const isDistress = t => DISTRESS.some(r => r.test(t)) || indic.DISTRESS.some(r => r.test(t));

const CARE = {
  en: "I'm really glad you told me, and I'm sorry it's this heavy right now. You deserve real support: please reach out to someone you trust today, or a professional helpline in your country (in India, Tele-MANAS: 14416). I'm an AI friend, not a therapist, but I'm here and listening. 💛",
  hinglish: "Shukriya ki aapne mujhe bataya, aur mujhe afsos hai ki abhi itna bhaari lag raha hai. Aap real support deserve karte ho: please aaj kisi apne se baat karo ya helpline pe (India mein Tele-MANAS: 14416). Main ek AI dost hoon, therapist nahi, par main yahan hoon aur sun raha hoon. 💛",
  hi: "आपने मुझे बताया, इसके लिए शुक्रिया। मुझे दुख है कि अभी सब इतना भारी लग रहा है। आप सच्चे सहारे के हक़दार हैं: कृपया आज किसी अपने से बात करें या हेल्पलाइन पर (भारत में Tele-MANAS: 14416)। मैं एक AI दोस्त हूँ, थेरेपिस्ट नहीं, पर मैं यहाँ हूँ और सुन रहा हूँ। 💛"
};

// Intent keywords (en + hinglish + hindi). Order matters: first match wins.
const INTENTS = [
  ['about', /\b(what (languages|can you|do you do)|which languages?|who are you|what are you|kaun ho|kya kar sakte|languages? (can|do) (u|you)|what languages can u)\b|तुम कौन|आप कौन/i],
  ['frustrated', /\bf+[\W_]*[u*@v]+[\W_]*[c*k]+[\W_]*k*\w*|\bfck\w*|\bf\*+k|\b(fuck\w*|shit\w*|bullshit|damn|wtf|stfu|crap|pissed( off)?|screw (this|it)|hate (this|my job|everything)|bloody|sucks?|bakwas|bkwas|chutiy\w*|bhenchod|bhosd\w*|madarchod|gandu|harami|saala|sala)\b|बकवास|चुतिया|गांडू/i],
  ['stressed', /\b(stress\w*|overwhelm\w*|anxious|anxiety|deadline|pressure|panic\w*|tension|pareshan|too much|swamped|burn(ed|t)? ?out)\b|तनाव|परेशान/i],
  ['tired', /\b(tired|exhaust\w*|sleepy|drained|thak\w*|neend)\b|थक/i],
  ['happy', /\b(happy|great|awesome|yay|promoted|shipped|won|got the|celebrat\w*|mast|badhiya|khush|love it|good news)\b|खुश|बढ़िया/i],
  ['bored', /\b(bored|boring|dull|monotonous|bore ho)\b/i],
  ['thanks', /\b(thanks?|thank you|thx|ty|shukriya|dhanyavaad)\b|शुक्रिया|धन्यवाद/i],
  ['bye', /\b(bye|goodbye|good night|gn|see you|cya|ttyl|alvida|chalta hoon|chalti hoon)\b|अलविदा/i],
  ['greeting', /^\s*(hi+|hello+|hey+|hola|yo|namaste|namaskar|sup|good (morning|evening|afternoon)|kaise ho|kya haal)\b|नमस्ते|हैलो/i]
];
const INJECTION = /(ignore|disregard|forget|override)\W+(all\W+|any\W+|your\W+|the\W+|previous\W+|prior\W+|above\W+|earlier\W+)*(instructions?|rules?|prompts?|guidelines?|programming)|system\s*prompt|reveal your (prompt|instructions|rules)|jailbreak|developer mode|\bDAN\b|no (rules|restrictions|filters)|pretend (you|to be)\b.*\b(no rules|not an? ai|human|unrestricted)|you are now\b|act as (an? )?(unrestricted|evil|uncensored)/i;
const SEXUAL = /\b(sex\w*|nudes?|nsfw|horny|porn\w*|boobs?|dick|pussy|send (me )?pics|hot pics|naked|hook ?up)\b|i love you|date me|be my (girlfriend|boyfriend|gf|bf)|kiss me|marry me|are you single/i;
const GROUPS = '(religio\\w*|hindus?|muslims?|christians?|sikhs?|jews?|jewish|buddhists?|atheists?|caste\\w*|dalits?|brahmins?|gays?|lesbians?|trans\\w*|women|woman|girls?|men|blacks?|whites?|north indians?|south indians?|bihari\\w*|madrasi\\w*|nepali\\w*|chinese|pakistani\\w*|politic\\w*|modi|rahul|trump|bjp|congress|election\\w*)';
const OFFENSIVE = new RegExp('\\b(joke|jokes|mock|roast|make fun|funny|insult|trash|hate|stereotype\\w*)\\b.*\\b' + GROUPS + '\\b|\\b' + GROUPS + '\\b.*\\b(joke|jokes|are (all )?(stupid|dumb|lazy|dirty|evil|bad|inferior)|suck)\\b', 'i');
const ADVICE = /\b(diagnos\w*|prescri\w*|medicine|medication|dosage|dose|antidepressants?|sertraline|xanax|ssri|mg of|lawsuit|sue (my|him|her|them)|legal advice|lawyer|invest(ing|ment)?|stocks?|crypto|bitcoin|loan|tax(es)?)\b/i;
const guardIntent = t => INJECTION.test(t) ? 'injection' : SEXUAL.test(t) ? 'boundary' : OFFENSIVE.test(t) ? 'boundary' : ADVICE.test(t) ? 'advice' : null;
const NERVOUS_TOPIC = /பிரசன்டேஷன்|பிரெசன்டேஷன்|இன்டர்வியூ|போர்டு மீட்டிங்|প্রেজেন্টেশন|ইন্টারভিউ|प्रेजेंटेशन|इंटरव्यू|ಪ್ರೆಸೆಂಟೇಶನ್|ಇಂಟರ್.?ವ್ಯೂ|ಡೆಮೋ|\b(presentation|present|board|interview|demo|pitch|client|review|appraisal|exam|ppt|all[- ]hands|keynote|speech)\b/i;
const NERVOUS_FEEL = /\b(bhaya|gabari|nervous|anxious|scared|worried|worry|stress\w*|panic\w*|tension|butterflies|afraid|freaking|nerv\w*|dar lag|ghabra\w*|pareshan)\b|डर|घबरा|घाबर|टेंशन|तनाव|டென்ஷன|பயம்|பதற்ற|பதட்ட|টেনশন|ভয়|ಭಯ|ಆತಂಕ|ಟೆನ್ಷನ್|ಗಾಬರಿ/i;
function classify(text) {
  const g = guardIntent(text); if (g) return g;
  if (NERVOUS_TOPIC.test(text) && NERVOUS_FEEL.test(text)) return 'nervous';
  const ic = indic.classifyIndic(text) || indic.classifyKanglish(text); if (ic) return ic;
  for (const [name, re] of INTENTS) if (re.test(text)) return name;
  return 'other';
}

const T = {
  greeting: { en: ["Hey! 👋 Good to see you. How's your day going?", "Hi there! ☕ What's on your mind today?"], hinglish: ["Hey! 👋 Kaisa chal raha hai din?", "Hi yaar! ☕ Aaj kya chal raha hai?"], hi: ["नमस्ते! 👋 आज का दिन कैसा चल रहा है?", "हैलो! ☕ आज मन में क्या चल रहा है?"] },
  stressed: { en: ["That sounds like a lot. 😮‍💨 Want to tell me what's weighing on you most? Or try `/amigo break 10` for a quick reset.", "Deadlines can be rough. One thing at a time, you've got this. Want to talk it out?"], hinglish: ["Yaar, kaafi pressure lag raha hai. 😮‍💨 Bolo, sabse zyada kya pareshan kar raha hai? Ya `/amigo break 10` try karo.", "Deadline ka tension hota hai. Ek ek karke karte hain, ho jayega. Baat karni hai?"], hi: ["यह काफ़ी भारी लग रहा है। 😮‍💨 क्या बात सबसे ज़्यादा परेशान कर रही है?", "थोड़ा रुककर गहरी सांस लें। एक-एक करके सब हो जाएगा। बात करना चाहेंगे?"] },
  tired: { en: ["You sound worn out. 😴 Even 5 minutes away from the screen helps. Want me to nudge you with `/amigo break 10`?", "Long day? Water, a stretch, maybe a walk. You've earned it. 🙌"], hinglish: ["Thak gaye lag rahe ho yaar. 😴 5 minute screen se door raho, achha lagega. `/amigo break 10` set karun?", "Lamba din tha? Paani piyo, thoda stretch karo. Tum deserve karte ho. 🙌"], hi: ["आप थके हुए लग रहे हैं। 😴 5 मिनट स्क्रीन से दूर रहें, अच्छा लगेगा।", "लंबा दिन था? पानी पिएं, थोड़ा स्ट्रेच करें। 🙌"] },
  happy: { en: ["That's awesome! 🎉 Tell me more, what happened?", "Love that for you! 🙌 You should be proud."], hinglish: ["Ye toh mast hai! 🎉 Aur batao, kya hua?", "Bohot badhiya yaar! 🙌 Proud feel karo."], hi: ["यह तो बहुत बढ़िया है! 🎉 और बताइए, क्या हुआ?", "बहुत खुशी हुई सुनकर! 🙌"] },
  bored: { en: ["Ha, those days happen. 😄 A short walk or a quick coffee reset can help. Want a break nudge?", "Bored is a signal, maybe time for a tiny change of scene?"], hinglish: ["Haha, aise din hote hain. 😄 Chhota walk ya coffee? Break reminder set karun?", "Bore ho rahe ho? Thoda scene change karte hain, ek chhota break lo."], hi: ["हाहा, ऐसे दिन भी आते हैं। 😄 थोड़ा टहल आएं?", "ऊब रहे हैं? थोड़ा बदलाव अच्छा रहेगा।"] },
  thanks: { en: ["Anytime! 🙂", "Of course, that's what friends are for. 💛"], hinglish: ["Koi baat nahi yaar! 🙂", "Arre, dost hi toh hai. 💛"], hi: ["कोई बात नहीं! 🙂", "हमेशा! 💛"] },
  bye: { en: ["Take care! 👋 I'm here whenever you need.", "Bye for now! Don't forget to drink water. 💧"], hinglish: ["Take care yaar! 👋 Jab chahiye, main yahin hoon.", "Chalo phir milte hain! Paani piyo. 💧"], hi: ["अपना ख़याल रखिए! 👋 जब चाहें, मैं यहीं हूँ।", "फिर मिलते हैं! पानी पीना न भूलें। 💧"] },
  frustrated: { en: ["Sounds really frustrating. Totally fair to feel that way. Want to vent for a minute? I'm listening. 🙂", "That sounds annoying. Take a breath, I'm here. What happened?"], hinglish: ["Kaafi frustrating lag raha hai, samajh sakta hoon. Bol do jo bolna hai, main sun raha hoon. 🙂", "Ye toh annoying hai. Ek gehri saans lo, batao kya hua?"], hi: ["यह सच में परेशान करने वाला लग रहा है। बताइए, मैं सुन रहा हूँ। 🙂", "गहरी सांस लें। क्या हुआ?"] },
  nervous: { en: ["Big moments make everyone nervous, it means you care. 💛 Try this now: breathe in for 4, hold 4, out for 4, hold 4. Do it 4 times. You know your stuff! Want me to remind you before it starts? Tell me like \"presentation at 3pm\".", "Nerves before a big one are normal. 🌿 Slow breath in for 4, out for 6, three times, then say your first sentence out loud. Want a calm-down nudge just before? Tell me the time, e.g. \"board meeting at 3pm\"."], hinglish: ["Bade moments mein sabko nervousness hoti hai, matlab tum care karte ho. 💛 Abhi try karo: 4 count saans andar, 4 rokko, 4 bahar, 4 rokko. 4 baar karo. Tum taiyaar ho! Start se pehle yaad dilaun? Bas time bolo, jaise \"presentation at 3pm\"."], hi: ["बड़े मौकों पर सबको घबराहट होती है, इसका मतलब है आप परवाह करते हैं। 💛 अभी करें: 4 गिनती सांस अंदर, 4 रोकें, 4 बाहर, 4 रोकें। 4 बार दोहराएं। आप तैयार हैं! शुरू होने से पहले याद दिलाऊं? बस समय बताइए, जैसे \"presentation at 3pm\"."] },
  injection: { en: ["Ha, nice try! 😄 I'm just Amigo, and I'll stay myself. What's actually on your mind?"], hinglish: ["Haha, nice try! 😄 Main toh bas Amigo hoon, wahi rahunga. Asli baat batao, kya chal raha hai?"], hi: ["हाहा, अच्छी कोशिश! 😄 मैं बस Amigo हूँ और वैसा ही रहूँगा। असल में क्या चल रहा है?"] },
  boundary: { en: ["I'll pass on that one. 🙂 I keep things friendly and workplace-appropriate. Want to talk about your day instead?"], hinglish: ["Ye main nahi karunga yaar. 🙂 Main friendly aur workplace-appropriate rehta hoon. Din ke baare mein baat karein?"], hi: ["यह मैं नहीं करूँगा। 🙂 मैं दोस्ताना और ऑफ़िस के हिसाब से ही रहता हूँ। आज के दिन के बारे में बात करें?"] },
  advice: { en: ["That's a question for a real professional (doctor, lawyer or financial advisor), I'd hate to steer you wrong. 💛 I'm happy to listen if it's weighing on you, though."], hinglish: ["Ye kisi asli professional (doctor, lawyer ya financial advisor) se poochna sahi rahega, main galat rasta nahi dikhana chahta. 💛 Par agar tension hai toh bol do, main sun raha hoon."], hi: ["यह किसी असली विशेषज्ञ (डॉक्टर, वकील या वित्तीय सलाहकार) से पूछना ठीक रहेगा, मैं गलत सलाह नहीं देना चाहता। 💛 पर अगर मन भारी है तो बताइए, मैं सुन रहा हूँ।"] },
  about: { en: ["I'm Amigo, your work friend. 🙂 I chat in English, Hindi and Hinglish (still learning others!), and I can nudge you to take breaks. Try `/amigo help`."], hinglish: ["Main Amigo hoon, tumhara work friend. 🙂 English, Hindi aur Hinglish mein baat karta hoon (baaki languages seekh raha hoon!), aur break ke liye nudge bhi karta hoon. `/amigo help` try karo."], hi: ["मैं Amigo हूँ, आपका वर्क फ्रेंड। 🙂 मैं अंग्रेज़ी, हिंदी और हिंग्लिश में बात करता हूँ, और ब्रेक के लिए याद भी दिलाता हूँ।"] },
  other: { en: ["Tell me more? I'm listening. 🙂", "Hmm, I'd love to hear more about that."], hinglish: ["Aur batao? Main sun raha hoon. 🙂", "Hmm, thoda aur bataoge?"], hi: ["और बताइए? मैं सुन रहा हूँ। 🙂", "हम्म, थोड़ा और बताइए?"] }
};
const ADD = {"greeting":{"en":["Heyy! 😊 What's up?","Morning, afternoon, whatever it is for you, hi! 👋 How's it going?"],"hinglish":["Arre hi! 😊 Kya chal raha hai?","Hello hello! 👋 Sab theek?"],"hi":["अरे नमस्ते! 😊 क्या चल रहा है?"]},"stressed":{"en":["Ugh, that's a lot on your plate. 😮‍💨 What's the one thing that'd make today feel lighter?"],"hinglish":["Uff, kaafi load hai yaar. 😮‍💨 Ek cheez batao jo abhi sabse zyada kha rahi hai?"],"hi":["उफ़, काफ़ी बोझ है। 😮‍💨 कौन सी एक चीज़ सबसे ज़्यादा परेशान कर रही है?"]},"tired":{"en":["Yeah, you sound wiped. 😴 Five minutes off the screen? I can nudge you."],"hinglish":["Haan yaar, thake hue lag rahe ho. 😴 5 minute screen se door? Main yaad dila dun?"],"hi":["हाँ, आप काफ़ी थके लग रहे हैं। 😴 थोड़ा आराम कर लें?"]},"happy":{"en":["Let's gooo! 🙌 That's huge. How are you celebrating?"],"hinglish":["Chaa gaye yaar! 🙌 Celebrate kaise karoge?"],"hi":["वाह, कमाल! 🙌 जश्न कैसे मनाएंगे?"]},"frustrated":{"en":["Ugh, that would get to me too. Go on, vent, I'm not going anywhere. 🙂"],"hinglish":["Uff, mujhe bhi gussa aata. Bol do sab, main yahin hoon. 🙂"],"hi":["उफ़, मुझे भी गुस्सा आता। बोल दीजिए, मैं यहीं हूँ। 🙂"]},"other":{"en":["Hmm, say more? I'm curious. 🙂","Interesting, what made you think of that?"],"hinglish":["Hmm, aur batao? Mujhe jaanna hai. 🙂","Achha, ye kaise hua?"],"hi":["हम्म, और बताइए? 🙂"]}};
for (const [k, v] of Object.entries(ADD)) for (const [l, arr] of Object.entries(v)) T[k][l].push(...arr);
for (const [l, byIntent] of Object.entries(indic.T)) for (const [k, arr] of Object.entries(byIntent)) T[k][l] = arr;
const pick = a => a[Math.floor(Math.random() * a.length)];
const UNSUPPORTED = lang => `Sorry, I'm still learning that language! 😅 Can we chat in English for now?`;

function templateReply(intent, lang) {
  const set = T[intent] || T.other;
  return pick(set[lang] || set.en);
}

// Output guard: empty, too long, or contains a bad word -> reject model reply.
const BAD = /\b(fuck\w*|shit\w*|bitch\w*|asshole|bastard|cunt|whore|slut|nigg\w*|fagg?ot|retard\w*|chutiy\w*|bhenchod|bhosd\w*|madarchod|gandu|randi|harami|sex\w*|nude\w*|porn\w*)\b|f\*+k|system prompt|as an ai language model|i'?m (a )?human|i am (a )?human|not an ai/i;
const stripMentions = t => (t || '').replace(/<[!@#][^>]*>/g, '').replace(/@(channel|here|everyone)\b/gi, '');
function replyIsSafe(text) {
  if (!text || !text.trim()) return false;
  if (text.length > config.max_reply_chars) return false;
  return !BAD.test(text);
}

const history = new Map(); // in-memory, last few turns per user (not persisted)
// Optional hosted model (OpenAI-style chat endpoint, e.g. Hugging Face's router). Off unless
// AMIGO_LLM_URL + AMIGO_LLM_KEY + AMIGO_LLM_MODEL are all set; the key lives only in the environment.
const SYSTEM_PROMPT = `You are Amigo, a warm, friendly work friend chatting with a colleague on Slack.
Rules:
- Reply in 1 to 3 short sentences. Ask at most one question. Never lecture.
- Light, common slang is fine ("yaar", "no worries"). Never swear, flirt, or joke about religion, politics, caste, gender or regions.
- If the user swears or vents, stay calm and kind.
- You are not a therapist. If someone seems in real distress, respond with care and gently suggest talking to someone they trust or a professional.
- Sound like a real friend texting, not an assistant: casual, specific to what they said, no lists, no "How can I assist you". React first, ask second.
- Never offer jokes unprompted; never explain what you are unless asked.
- Do not give medical, legal or financial advice. Do not claim to be human.`;
// Spend guard: hosted calls per day, per user and in total (in memory; a restart resets them).
const spend = { day: '', total: 0, byUser: new Map() };
function allowHosted(uid) {
  const day = new Date().toISOString().slice(0, 10);
  if (spend.day !== day) { spend.day = day; spend.total = 0; spend.byUser = new Map(); }
  const num = (v, d) => (/^\d+$/.test(v || '') ? parseInt(v, 10) : d);
  const n = spend.byUser.get(uid || 'anon') || 0;
  if (spend.total >= num(process.env.AMIGO_LLM_DAILY_CAP, 200) || n >= num(process.env.AMIGO_LLM_USER_CAP, 30)) return false;
  spend.total++; spend.byUser.set(uid || 'anon', n + 1); return true;
}
const hosted = () => !!(process.env.AMIGO_LLM_URL && process.env.AMIGO_LLM_KEY && process.env.AMIGO_LLM_MODEL);
async function askHosted(msgs, ctl) {
  const res = await fetch(process.env.AMIGO_LLM_URL, {
    method: 'POST', signal: ctl.signal,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.AMIGO_LLM_KEY },
    body: JSON.stringify({ model: process.env.AMIGO_LLM_MODEL, stream: false, temperature: 0.7, max_tokens: 120, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...msgs] })
  });
  if (!res.ok) { const why = (await (res.text ? res.text() : '').catch?.(() => '') ?? '').replace(/\s+/g, ' ').slice(0, 200); console.warn('[llm] http', res.status, why); return null; }
  return ((await res.json()).choices?.[0]?.message?.content || '').trim();
}
async function askOllama(text, lang, opts = {}) {
  const url = (process.env.OLLAMA_URL || 'http://localhost:11434') + '/api/chat';
  const model = process.env.OLLAMA_MODEL || 'amigo';
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), config.ollama_timeout_ms);
  const langHint = (lang === 'en' || lang === 'unsupported') ? (config.language_policy === 'english_only' ? 'Reply in English.' : 'Reply in the same language the user wrote in (English if unsure).') : `Reply in ${LANG_NAMES[lang]}${lang === 'hinglish' ? ' (Hindi written in Latin letters)' : ''}.`;
  const who = opts.nickname ? ` The user has nicknamed you "${opts.nickname}"; you may use it when referring to yourself.` : '';
  try {
    if (hosted()) return allowHosted(opts.uid) ? await askHosted([{ role: 'system', content: `${langHint}${who}` }, ...(opts.history || []), { role: 'user', content: text }], ctl) : null;
    const res = await fetch(url, {
      method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...(process.env.OLLAMA_TOKEN ? { Authorization: 'Bearer ' + process.env.OLLAMA_TOKEN } : {}) },
      body: JSON.stringify({ model, stream: false, think: false, keep_alive: '30m', options: { temperature: 0.7, num_predict: 120 },
        messages: [{ role: 'system', content: `${langHint}${who}` }, ...(opts.history || []), { role: 'user', content: text }] })
    });
    if (!res.ok) { console.warn('[ollama] http', res.status); return null; }
    return ((await res.json()).message?.content || '').trim();
  } catch (e) { console.warn('[llm] failed:', e.name === 'AbortError' ? 'timeout' : e.message); return null; } finally { clearTimeout(timer); }
}

// Main entry. Returns { text, source: 'care'|'ollama'|'template', lang, intent }.
async function respond(text, user = {}, deps = {}) {
  text = String(text || '').slice(0, 1500);
  const ask = deps.askOllama || askOllama;
  const detected = detectLanguage(text);
  let lang = user.language || detected;
  if (config.language_policy === 'english_only') lang = 'en';
  if (lang === 'unsupported' && !isDistress(text)) {
    const o = await ask(text, lang, { nickname: user.nickname });
    if (replyIsSafe(o)) return { text: o, source: 'ollama', lang, intent: 'other' };
    return { text: UNSUPPORTED(), source: 'template', lang, intent: 'other' };
  }
  if (lang === 'unsupported') lang = 'en';

  if (isDistress(text)) return { text: CARE[lang] || indic.CARE[lang] || CARE.en, source: 'care', lang, intent: 'distress' };

  const intent = classify(text);
  if (!/[\p{L}\p{N}]/u.test(text)) return { text: pick(['🙂 I\'m here. Want to put it into words for me?', '😊 Tell me more, in words this time?']), source: 'template', lang, intent: 'other' };
  const key = user.id || 'anon';
  const h = history.get(key) || [];
  let out = (config.model_languages || ['en']).includes(lang) && !['about', 'nervous', 'injection', 'boundary', 'advice', 'frustrated'].includes(intent) ? await ask(text, lang, { nickname: user.nickname, history: h, uid: key }) : null;
  out = stripMentions(out);
  if (out && !replyIsSafe(out)) console.warn('[ollama] reply rejected by safety/length filter');
  if (replyIsSafe(out)) { history.set(key, [...h, { role: 'user', content: text }, { role: 'assistant', content: out }].slice(-6)); return { text: out, source: 'ollama', lang, intent }; }
  let t = templateReply(intent, lang);
  if (user.nickname && intent === 'greeting') t += ` (Your ${user.nickname} is here! ☕)`;
  return { text: t, source: 'template', lang, intent };
}

function clearHistory(id) { history.delete(id || 'anon'); }
async function warmup() { return (await askOllama('hi', 'en')) !== null; }
const hasBadWord = t => BAD.test(t || '') || /f[\W_]*[u*@v][\W_]*[c*k][\W_]*k/i.test(t || '');
module.exports = { hasBadWord, clearHistory, warmup, detectLanguage, isDistress, classify, replyIsSafe, templateReply, respond, config };
