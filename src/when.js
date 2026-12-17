// Tiny time parser: "in 2 hours", "at 3pm", "at 15:30", "tomorrow at 10". Uses the server clock (assumption).
const EVENT_WORDS = /(会议|開会|开会|演示|面试|汇报|会議|面接|プレゼン|मीटिंग|प्रेजेंटेशन|प्रेज़ेंटेशन|इंटरव्यू|बैठक|रिव्यू|board meeting|board|presentation|interview|demo|pitch|performance review|appraisal|review|client call|stand-?up|exam|1:1|one-on-one|all[- ]hands|meeting|call)/i;
function parseWhen(text, now = new Date()) {
  // relative, non-English: "2小时后", "30分钟后", "2 घंटे में", "45 मिनट में"
  const rel2 = text.match(/(\d+(?:\.\d+)?)\s*(小时|小時|時間|分钟|分鐘|分|घंटे|घंटा|मिनट|तास|मिनिटांनी)\s*(后|後|में|नंतर|बाद|नी)?/);
  if (rel2 && (rel2[3] || /分钟|分鐘/.test(rel2[2])) && !/\bin\s+\d/i.test(text)) { const hr = /小时|小時|時間|घंट|तास/.test(rel2[2]); return { date: new Date(now.getTime() + parseFloat(rel2[1]) * (hr ? 60 : 1) * 60000), kind: 'in' }; }
  const rel = text.match(/\bin\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|mins?|minutes?|m)\b/i);
  if (rel) { const n = parseFloat(rel[1]) * (/^h/i.test(rel[2]) ? 60 : 1); return { date: new Date(now.getTime() + n * 60000), kind: 'in' }; }
  let h, m = 0, ampm;
  let a = text.match(/(上午|下午|晚上|早上|午前|午後|शाम|सुबह|दोपहर)?\s*(\d{1,2})\s*(点|時|बजे|वाजता)(半)?/);
  if (a) { h = +a[2]; m = a[4] ? 30 : 0; if (/下午|晚上|午後|शाम|दोपहर/.test(a[1] || '') && h < 12) h += 12; else if (!a[1] && h >= 1 && h <= 7) h += 12; const d0 = new Date(now); d0.setHours(h, m, 0, 0); if (d0 <= now) d0.setDate(d0.getDate() + 1); return { date: d0, kind: 'at' }; }
  a = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (a) { h = +a[1]; m = +(a[2] || 0); ampm = a[3].toLowerCase(); }
  else if ((a = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/))) { h = +a[1]; m = +a[2]; }
  else if ((a = text.match(/\bat\s+(\d{1,2})\b/i))) { h = +a[1]; if (h >= 1 && h <= 7) ampm = 'pm'; }
  else return null;
  if (h > 23 || m > 59) return null;
  if (ampm === 'pm' && h < 12) h += 12; if (ampm === 'am' && h === 12) h = 0;
  const d = new Date(now); d.setHours(h, m, 0, 0);
  if (/\btomorrow\b/i.test(text)) d.setDate(d.getDate() + 1);
  else if (d <= now) d.setDate(d.getDate() + 1);
  return { date: d, kind: 'at' };
}
function eventTitle(text) { const m = text.match(EVENT_WORDS); return m ? m[1].toLowerCase() : 'meeting'; }
module.exports = { parseWhen, eventTitle, EVENT_WORDS };
