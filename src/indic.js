// Hand-written support for Marathi, Tamil, Telugu, Kannada (script and English letters), Bengali, Gujarati (templates, no model).
// NOTE: written without native-speaker review; flagged in the write-up as needing one.
const SCRIPTS = { ta: /[\u0B80-\u0BFF]/, te: /[\u0C00-\u0C7F]/, kn: /[\u0C80-\u0CFF]/, bn: /[\u0980-\u09FF]/, gu: /[\u0A80-\u0AFF]/ };
const MR_MARK = /(आहे|आहेत|नाही|मला|तुम्ही|काय|झाले|झालो|खूप|कसा|कसं|वाटतं|वाटतंय|आज)/g;
const HI_MARK = /(है|हैं|हूँ|हूं|मैं|मुझे|नहीं|क्या|बहुत|आप|था|थी)/g;
// Kannada typed in English letters ("Kanglish"). Distinctive words count alone, shared-looking ones need a second hit.
const KN_STRONG = new Set(['nange','nanage','nanna','nimma','namma','tumba','thumba','swalpa','svalpa','beku','beda','aagide','aagtide','aagthide','aagutte','aaguttide','maadi','maadu','madbeku','maadbeku','yaake','yaake','hegiddira','hegidira','gottilla','ansutte','annistide','annisthide','ellaru','sustu','sustaagide','ottada','bejaar','bejaru','bejar','kushi','sakkath','sakkat','dhanyavadagalu','namaskara','bartide','bartha','madtidini','maaduttiddini','hogtini','hogthini','nenapisi','nenapisu','saayabeku','saaybeku','saayalu','saytini','saaytini','aatmahatye','nimisha','gante','kelsa','innu','swalpa','chennagide','kopa','kirikiri']);
const KN_AMBIG = new Set(['ide','illa','alla','sari','houdu','nodi','bega','hogi','enu','yenu','idini','antha','anta','ega','ivattu','naale','yaaru']);
function detectKanglish(text) {
  if (/[^\u0000-\u024F\u2000-\u2BFF\u{1F000}-\u{1FFFF}]/u.test(text)) return false; // only for text written in Latin letters
  const words = (String(text).toLowerCase().match(/[a-z]+/g) || []);
  const strong = words.filter(w => KN_STRONG.has(w)).length, amb = words.filter(w => KN_AMBIG.has(w)).length;
  return strong >= 1 || amb >= 2;
}
const KN_LATIN_INTENTS = {
  about: /neenu yaaru|neevu yaaru|yaaru neenu/,
  nervousFeel: /bhaya|gabari|bayavaagtide/,
  tired: /sust(u|aag\w*)|daaki|nidde bartide/,
  stressed: /ottada|chinte|gabari|bhaya|tension|stress/,
  happy: /kushi|khushi|santosha|sakkath|sakkat|chennagide/,
  thanks: /dhanyavada\w*|dhanyavaad\w*/,
  bye: /hogtini|hogtheeni|hogthini|sigona|sigtini/,
  greeting: /namaskara|hegiddira|hegidira|(y)?enu vishesha/,
  bored: /bejaar\w*|bejar\w*|bore aag\w*/,
  frustrated: /kopa|kirik\w*|\bsittu\b|\bsitu\b/
};
function classifyKanglish(text) {
  if (!detectKanglish(text)) return null;
  const t = text.toLowerCase();
  for (const k of ['about', 'tired', 'stressed', 'happy', 'thanks', 'bye', 'greeting', 'bored', 'frustrated']) if (KN_LATIN_INTENTS[k].test(t)) return k;
  return null;
}
function detectIndic(text) {
  for (const [l, re] of Object.entries(SCRIPTS)) if (re.test(text)) return l;
  if (/[\u0900-\u097F]/.test(text)) {
    const mr = (text.match(MR_MARK) || []).length, hi = (text.match(HI_MARK) || []).length;
    return mr > hi ? 'mr' : 'hi';
  }
  return null;
}
const INTENT_WORDS = {
  // (Kannada alternatives are appended to each line below)
  stressed: /ಒತ್ತಡ|ಟೆನ್ಷನ್|ಆತಂಕ|ಚಿಂತೆ|ताण|तणाव|टेन्शन|மன அழுத்தம்|அழுத்தம்|டென்ஷன|அழுத்த|ఒత్తిడి|టెన్షన్|চাপ|টেনশন|দুশ্চিন্তা|તણાવ|ટેન્શન/,
  tired: /ಸುಸ್ತ|ಆಯಾಸ|ದಣಿ|थक|दमल|களைப்ப|களைத்|சோர்வ|சோர்ந்|అలస|ক্লান্ত|થાક/,
  happy: /ಖುಷಿ|ಸಂತೋಷ|ಸೂಪರ್|ಚೆನ್ನಾಗಿದೆ|ಸಕ್ಕತ್|आनंद|मस्त|छान|மகிழ்ச்சி|சந்தோஷ|சூப்பர்|సంతోషం|ఆనందం|సూపర్|খুশি|আনন্দ|দারুণ|ખુશ|આનંદ|મસ્ત/,
  thanks: /ಧನ್ಯವಾದ|ಥ್ಯಾಂಕ್ಸ್|आभार|धन्यवाद|நன்றி|ధన్యవాదాలు|థాంక్స్|ধন্যবাদ|આભાર|ધન્યવાદ/,
  bye: /ಹೋಗ್ತೀನಿ|ಹೋಗಿ ಬರ್ತೀನಿ|ಬಾಯ್|निरोप|येतो|भेटू|வருகிறேன்|பிறகு பார்க்கலாம்|వెళ్తాను|বিদায়|আসি|বাই|આવજો|બાય/,
  greeting: /ನಮಸ್ಕಾರ|ಹಲೋ|ಹಾಯ್|ಹೇಗಿದ್ದೀರ|नमस्कार|हाय|வணக்கம்|ஹாய்|నమస్కారం|హలో|హాయ్|নমস্কার|হ্যালো|হাই|હેલો|હાય/,
  bored: /ಬೇಜಾರ|ಬೋರ್|कंटाळा|போரடிக்கு|சலிப்ப|బోర్|একঘেয়ে|કંટાળો/,
  frustrated: /ಕೋಪ|ಸಿಟ್ಟು|ಕಿರಿಕಿರಿ|चिडचिड|राग|எரிச்சல்|கோபம்|చిరాకు|కోపం|বিরক্ত|রাগ|ગુસ્સો|ચીડ/,
  about: /ನೀನು ಯಾರು|ನೀವು ಯಾರು|ಯಾವ ಭಾಷೆ|तू कोण|तुम्ही कोण|कोणत्या भाषा|நீ யார்|நீங்கள் யார்|என்ன மொழி|నువ్వు ఎవరు|మీరు ఎవరు|তুমি কে|আপনি কে|તમે કોણ|તું કોણ/
};
const classifyIndic = text => { for (const [k, re] of Object.entries(INTENT_WORDS)) if (re.test(text)) return k; return null; };
const DISTRESS = [/ಸಾಯಬೇಕು|ಸಾಯಲು|ಸಾಯ್ತೀನಿ|ಆತ್ಮಹತ್ಯೆ|ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ|ಬದುಕೋದು ಬೇಡ|ಜೀವನ ಸಾಕು/, /\b(saayabeku|saaybeku|saayabekannistide|saytini|saaytini|aatmahatye|baduku beda|badukodu beda|baduku saaku|jeevana saaku|jeevan saaku)\b/i, /मला मरायचं|जगावंसं वाटत नाही|आत्महत्या|சாக வேண்டும்|தற்கொலை|చనిపోవాలి|ఆత్మహత్య|মরে যেতে চাই|আত্মহত্যা|મરી જવું છે|આત્મહત્યા/];
const CARE = {
  mr: "तुम्ही मला सांगितलंत, याबद्दल धन्यवाद. आत्ता सगळं खूप जड वाटतंय, याचं मला वाईट वाटतं. तुम्हाला खऱ्या आधाराची गरज आहे: कृपया आजच तुमच्या विश्वासातल्या व्यक्तीशी बोला किंवा हेल्पलाइनवर संपर्क साधा (भारतात Tele-MANAS: 14416). मी एक AI मित्र आहे, थेरपिस्ट नाही, पण मी इथे आहे आणि ऐकतोय. 💛",
  ta: "என்னிடம் சொன்னதற்கு நன்றி. இப்போது எல்லாம் இவ்வளவு கனமாக இருப்பதற்கு வருந்துகிறேன். உங்களுக்கு உண்மையான ஆதரவு தேவை: தயவுசெய்து இன்றே நம்பிக்கைக்குரிய ஒருவரிடம் பேசுங்கள் அல்லது உதவி எண்ணை அழைக்கவும் (இந்தியாவில் Tele-MANAS: 14416). நான் ஒரு AI நண்பன், சிகிச்சையாளர் அல்ல, ஆனால் இங்கே இருக்கிறேன், கேட்கிறேன். 💛",
  te: "నాకు చెప్పినందుకు ధన్యవాదాలు. ఇప్పుడు ఇంత భారంగా ఉన్నందుకు నాకు బాధగా ఉంది. మీకు నిజమైన తోడు అవసరం: దయచేసి ఈరోజే మీరు నమ్మే వారితో మాట్లాడండి లేదా హెల్ప్‌లైన్‌కు కాల్ చేయండి (భారతదేశంలో Tele-MANAS: 14416). నేను ఒక AI స్నేహితుడిని, థెరపిస్ట్‌ను కాదు, కానీ ఇక్కడే ఉన్నాను, వింటున్నాను. 💛",
  bn: "আমাকে বলার জন্য ধন্যবাদ। এখন সব এত ভারী লাগছে জেনে আমি দুঃখিত। আপনি সত্যিকারের সহায়তা পাওয়ার যোগ্য: দয়া করে আজই কোনো বিশ্বস্ত মানুষের সঙ্গে কথা বলুন বা হেল্পলাইনে ফোন করুন (ভারতে Tele-MANAS: 14416)। আমি একজন AI বন্ধু, থেরাপিস্ট নই, কিন্তু আমি এখানে আছি, শুনছি। 💛",
  gu: "મને કહ્યું તે બદલ આભાર. અત્યારે બધું આટલું ભારે લાગે છે તેનું મને દુઃખ છે. તમે સાચા સહારાને લાયક છો: કૃપા કરીને આજે જ કોઈ વિશ્વાસુ વ્યક્તિ સાથે વાત કરો અથવા હેલ્પલાઇન પર ફોન કરો (ભારતમાં Tele-MANAS: 14416). હું એક AI મિત્ર છું, થેરાપિસ્ટ નથી, પણ હું અહીં છું અને સાંભળું છું. 💛"
};
CARE.kn = "ನನಗೆ ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಈಗ ಎಲ್ಲಾ ಇಷ್ಟು ಭಾರವಾಗಿದೆ ಅಂತ ಕೇಳಿ ನನಗೆ ಬೇಸರವಾಯಿತು. ನಿಮಗೆ ನಿಜವಾದ ಆಸರೆ ಬೇಕು: ದಯವಿಟ್ಟು ಇಂದೇ ನಿಮ್ಮ ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯ ಜೊತೆ ಮಾತಾಡಿ ಅಥವಾ ಹೆಲ್ಪ್‌ಲೈನ್‌ಗೆ ಕರೆ ಮಾಡಿ (ಭಾರತದಲ್ಲಿ Tele-MANAS: 14416). ನಾನು AI ಗೆಳೆಯ, ಥೆರಪಿಸ್ಟ್ ಅಲ್ಲ, ಆದರೆ ಇಲ್ಲೇ ಇದ್ದೀನಿ, ಕೇಳ್ತಾ ಇದ್ದೀನಿ. 💛";
CARE.kanglish = "Nanage helidakke thumba thanks. Ee time nalli ella ishtu bhaaravaagide ante, bejaaragutte. Neevu nijavaada support ge arharu: dayavittu ivattu nimma nambikeya yaarigaadru maatadi, athava helpline ge call maadi (India nalli Tele-MANAS: 14416). Naanu AI geleya, therapist alla, aadre illi idini, kelta idini. 💛";
const T = {
  mr: { greeting: ["नमस्कार! 👋 आजचा दिवस कसा चाललाय?"], stressed: ["खूप ताण वाटतोय का? 😮‍💨 एकेक करून सगळं होईल. कशाचा सर्वात जास्त ताण आहे?"], tired: ["थकलेले दिसताय. 😴 ५ मिनिटं स्क्रीनपासून दूर राहा, बरं वाटेल. `/amigo break 10` लावू का?"], happy: ["वा, मस्तच! 🎉 अजून सांगा, काय झालं?"], thanks: ["काही नाही! 🙂 मित्रच आहे ना."], bye: ["काळजी घ्या! 👋 हवं तेव्हा मी इथेच आहे."], bored: ["कंटाळा आलाय का? 😄 थोडं फिरून या किंवा चहा घ्या."], frustrated: ["खरंच त्रासदायक वाटतंय. मनातलं सगळं सांगा, मी ऐकतोय. 🙂"], other: ["अजून सांगा ना? मी ऐकतोय. 🙂"], about: ["मी Amigo, तुमचा वर्क फ्रेंड. 🙂 मी इंग्रजी, हिंदी आणि हिंग्लिशमध्ये गप्पा मारतो, मराठी, तमिळ, तेलुगू, बंगाली, गुजराती शिकतोय, आणि ब्रेकची आठवण करून देतो."] },
  ta: { greeting: ["வணக்கம்! 👋 இன்றைய நாள் எப்படி போகுது?"], stressed: ["ரொம்ப அழுத்தமா இருக்கா? 😮‍💨 ஒன்னொன்னா பார்த்துக்கலாம். எது அதிகமா கவலைப்படுத்துது?"], tired: ["ரொம்ப களைப்பா தெரியுது. 😴 5 நிமிஷம் திரையிலிருந்து விலகி இருங்க. `/amigo break 10` வைக்கட்டுமா?"], happy: ["சூப்பர்! 🎉 இன்னும் சொல்லுங்க, என்ன நடந்தது?"], thanks: ["பரவாயில்லை! 🙂 நண்பன் தானே."], bye: ["பத்திரமா இருங்க! 👋 தேவைப்படும்போது நான் இங்கேதான் இருக்கேன்."], bored: ["போரடிக்குதா? 😄 கொஞ்சம் நடந்துட்டு வாங்க, ஒரு டீ குடிங்க."], frustrated: ["உண்மையிலேயே எரிச்சலா இருக்கும். மனசில இருக்கறத சொல்லுங்க, நான் கேட்கிறேன். 🙂"], other: ["இன்னும் சொல்லுங்க? நான் கேட்கிறேன். 🙂","ம்ம், புரியுது. 🙂 அதைப் பத்தி கொஞ்சம் விவரமா சொல்லுங்க?","சரி, நான் இங்கே தான் இருக்கேன். 🌿 மனசுல என்ன ஓடுது?"],nervous: ["பெரிய நிகழ்வுக்கு முன் பதற்றம் வருவது இயல்பு, நீங்க அக்கறை எடுக்கிறீங்கன்னு அர்த்தம். 💛 இப்போ முயற்சி பண்ணுங்க: 4 எண்ணிக்கை மூச்சு இழுங்க, 4 நிறுத்துங்க, 4 விடுங்க. 4 முறை. நீங்க தயார்! ஆரம்பிக்கும் முன் நினைவூட்டணுமா? நேரம் சொல்லுங்க, உதாரணம்: presentation at 3pm."], about: ["நான் Amigo, உங்கள் வேலை நண்பன். 🙂 ஆங்கிலம், இந்தி, ஹிங்கிலிஷ் பேசுவேன்; தமிழ் உள்பட மற்றவற்றை கற்றுக்கொண்டிருக்கிறேன், ஓய்வு நினைவூட்டல்களும் தருவேன்."] },
  te: { greeting: ["నమస్కారం! 👋 ఈ రోజు ఎలా సాగుతోంది?"], stressed: ["చాలా ఒత్తిడిగా ఉందా? 😮‍💨 ఒక్కొక్కటిగా చూద్దాం. ఏది ఎక్కువ ఇబ్బంది పెడుతోంది?"], tired: ["బాగా అలసిపోయినట్టున్నారు. 😴 5 నిమిషాలు స్క్రీన్ నుంచి దూరంగా ఉండండి. `/amigo break 10` పెట్టమంటారా?"], happy: ["సూపర్! 🎉 ఇంకా చెప్పండి, ఏం జరిగింది?"], thanks: ["పర్వాలేదు! 🙂 స్నేహితుడినే కదా."], bye: ["జాగ్రత్త! 👋 అవసరమైతే నేను ఇక్కడే ఉన్నాను."], bored: ["బోర్ కొడుతోందా? 😄 కాస్త నడిచి రండి, టీ తాగండి."], frustrated: ["నిజంగా చిరాకుగా ఉంటుంది. మనసులో ఉన్నది చెప్పండి, నేను వింటున్నాను. 🙂"], other: ["ఇంకా చెప్పండి? నేను వింటున్నాను. 🙂"], about: ["నేను Amigo, మీ వర్క్ ఫ్రెండ్. 🙂 ఇంగ్లీష్, హిందీ, హింగ్లీష్ మాట్లాడతాను; తెలుగు సహా ఇతర భాషలు నేర్చుకుంటున్నాను, బ్రేక్ రిమైండర్లు కూడా ఇస్తాను."] },
  bn: { greeting: ["নমস্কার! 👋 আজকের দিন কেমন কাটছে?"], stressed: ["খুব চাপ লাগছে? 😮‍💨 একটা একটা করে সব হয়ে যাবে। কোনটা সবচেয়ে বেশি চিন্তায় ফেলছে?"], tired: ["অনেক ক্লান্ত লাগছে মনে হয়। 😴 ৫ মিনিট স্ক্রিন থেকে সরে থাকুন। `/amigo break 10` দিয়ে দেব?"], happy: ["দারুণ! 🎉 আরও বলুন, কী হল?"], thanks: ["কিছু না! 🙂 বন্ধুই তো।"], bye: ["ভালো থাকবেন! 👋 দরকার হলে আমি এখানেই আছি।"], bored: ["একঘেয়ে লাগছে? 😄 একটু হেঁটে আসুন, চা খান।"], frustrated: ["সত্যিই বিরক্তিকর। মনের কথা বলুন, আমি শুনছি। 🙂"], other: ["আরও বলুন? আমি শুনছি। 🙂"], about: ["আমি Amigo, আপনার ওয়ার্ক ফ্রেন্ড। 🙂 ইংরেজি, হিন্দি ও হিংলিশে কথা বলি; বাংলা সহ অন্য ভাষা শিখছি, আর বিরতির রিমাইন্ডারও দিই।"] },
  gu: { greeting: ["નમસ્તે! 👋 આજનો દિવસ કેવો ચાલે છે?"], stressed: ["બહુ તણાવ લાગે છે? 😮‍💨 એક એક કરીને બધું થઈ જશે. સૌથી વધુ શું પરેશાન કરે છે?"], tired: ["બહુ થાકેલા લાગો છો. 😴 ૫ મિનિટ સ્ક્રીનથી દૂર રહો. `/amigo break 10` મૂકી દઉં?"], happy: ["વાહ, જોરદાર! 🎉 વધુ કહો, શું થયું?"], thanks: ["કંઈ નહીં! 🙂 દોસ્ત જ છું ને."], bye: ["ધ્યાન રાખજો! 👋 જરૂર પડે ત્યારે હું અહીં જ છું."], bored: ["કંટાળો આવે છે? 😄 થોડું ચાલી આવો, ચા પીઓ."], frustrated: ["ખરેખર હેરાન કરે એવું છે. મનની વાત કહો, હું સાંભળું છું. 🙂"], other: ["વધુ કહો? હું સાંભળું છું. 🙂"], about: ["હું Amigo, તમારો વર્ક ફ્રેન્ડ. 🙂 અંગ્રેજી, હિન્દી અને હિંગ્લિશમાં વાત કરું છું; ગુજરાતી સહિત બીજી ભાષાઓ શીખી રહ્યો છું, અને બ્રેકની યાદ પણ અપાવું છું."] },
  kn: { greeting: ["ನಮಸ್ಕಾರ! 👋 ಇವತ್ತು ದಿನ ಹೇಗೆ ನಡೀತಿದೆ?", "ಹಾಯ್! ☕ ಏನು ವಿಶೇಷ?"], stressed: ["ತುಂಬಾ ಒತ್ತಡ ಇದ್ಯಾ? 😮‍💨 ಒಂದೊಂದಾಗಿ ನೋಡೋಣ. ಯಾವುದು ಜಾಸ್ತಿ ತೊಂದರೆ ಕೊಡ್ತಿದೆ?"], tired: ["ತುಂಬಾ ಸುಸ್ತಾಗಿರೋ ಹಾಗಿದೆ. 😴 5 ನಿಮಿಷ ಸ್ಕ್ರೀನ್‌ನಿಂದ ದೂರ ಇರಿ. `/amigo break 10` ಇಡ್ಲಾ?"], happy: ["ಸೂಪರ್! 🎉 ಇನ್ನೂ ಹೇಳಿ, ಏನಾಯ್ತು?"], thanks: ["ಪರವಾಗಿಲ್ಲ! 🙂 ಫ್ರೆಂಡ್ ತಾನೇ."], bye: ["ಜೋಪಾನ! 👋 ಬೇಕಾದಾಗ ನಾನು ಇಲ್ಲೇ ಇದ್ದೀನಿ."], bored: ["ಬೇಜಾರಾಗಿದ್ಯಾ? 😄 ಸ್ವಲ್ಪ ನಡೆದು ಬನ್ನಿ, ಒಂದು ಕಾಫಿ ಕುಡೀರಿ. ☕"], frustrated: ["ನಿಜವಾಗ್ಲೂ ಕಿರಿಕಿರಿ ಆಗತ್ತೆ. ಮನಸ್ಸಲ್ಲಿರೋದನ್ನ ಹೇಳಿ, ನಾನು ಕೇಳ್ತಿದ್ದೀನಿ. 🙂"], other: ["ಇನ್ನೂ ಹೇಳಿ? ನಾನು ಕೇಳ್ತಿದ್ದೀನಿ. 🙂", "ಹ್ಮ್, ಅರ್ಥ ಆಯ್ತು. 🙂 ಸ್ವಲ್ಪ ವಿವರವಾಗಿ ಹೇಳ್ತೀರಾ?", "ಸರಿ, ನಾನು ಇಲ್ಲೇ ಇದ್ದೀನಿ. 🌿 ಮನಸ್ಸಲ್ಲಿ ಏನು ಓಡ್ತಿದೆ?"], nervous: ["ದೊಡ್ಡ ಕಾರ್ಯಕ್ರಮದ ಮುಂಚೆ ಎಲ್ಲರಿಗೂ ಭಯ ಆಗತ್ತೆ, ನೀವು ಕಾಳಜಿ ವಹಿಸ್ತಿದ್ದೀರಿ ಅಂತ ಅರ್ಥ. 💛 ಈಗ ಹೀಗೆ ಮಾಡಿ: 4 ಎಣಿಸಿ ಉಸಿರು ತಗೊಳ್ಳಿ, 4 ಹಿಡೀರಿ, 4 ಬಿಡಿ. 4 ಸಲ ಮಾಡಿ. ನೀವು ತಯಾರಾಗಿದ್ದೀರಿ! ಶುರುವಾಗೋ ಮುಂಚೆ ನೆನಪಿಸ್ಲಾ? ಟೈಮ್ ಹೇಳಿ, ಉದಾಹರಣೆಗೆ: presentation at 3pm."], about: ["ನಾನು Amigo, ನಿಮ್ಮ ವರ್ಕ್ ಫ್ರೆಂಡ್. 🙂 ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ, ಹಿಂಗ್ಲಿಷ್ ಮಾತಾಡ್ತೀನಿ; ಕನ್ನಡ ಸೇರಿ ಬೇರೆ ಭಾಷೆಗಳನ್ನೂ ಕಲೀತಿದ್ದೀನಿ, ಬ್ರೇಕ್ ರಿಮೈಂಡರ್ ಕೂಡ ಕೊಡ್ತೀನಿ."] },
  kanglish: { greeting: ["Namaskara! 👋 Ivattu dina hege nadithide?", "Hi hi! ☕ Enu vishesha?"], stressed: ["Thumba tension ide ansutte. 😮‍💨 Ondondaagi nodona. Yaavudu jaasti tondare kodtide?"], tired: ["Thumba sustaagide ansutte. 😴 5 minute screen inda doora iri. `/amigo break 10` idla?"], happy: ["Super! 🎉 Innu heli, enaaytu?"], thanks: ["Parvaagilla! 🙂 Friend alva."], bye: ["Jopaana! 👋 Beku andaga naanu illi idini."], bored: ["Bejaaraagide ya? 😄 Swalpa nadkond banni, ondu coffee kudi. ☕"], frustrated: ["Nijavaagalu kirikiri aagutte. Manassinalli iro vishaya heli, naanu kelta idini. 🙂"], other: ["Innu heli? Naanu kelta idini. 🙂", "Hmm, artha aaytu. 🙂 Swalpa vivaravaagi helthira?", "Sari, naanu illi idini. 🌿 Manassalli enu odtide?"], nervous: ["Bhaya aagodu sahaja, neevu care maadtira anta artha. 💛 Ega try maadi: 4 ennisi usiru togolli, 4 hidi, 4 bidi. 4 sala. Neevu ready idira! Start aaguva munche nenapisla? Time heli, ex: presentation at 3pm."], about: ["Naanu Amigo, nimma work friend. 🙂 English, Hindi, Hinglish matadtini; Kannada saha bere bhashegalannu kalitha idini, break reminder kuda kodtini."] }
};
module.exports = { detectIndic, detectKanglish, classifyKanglish, classifyIndic, DISTRESS, CARE, T, LANGS: Object.keys(T) };
