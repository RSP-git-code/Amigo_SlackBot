// Tiny JSON store for per-user settings (prototype-grade; see README assumptions).
const fs = require('fs');
const path = require('path');
const FILE = path.join(process.env.AMIGO_DATA_DIR || path.join(__dirname, '..', 'data'), 'users.json'); // AMIGO_DATA_DIR: a mounted volume when hosted
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db, null, 2)); };
const get = id => db[id] || {};
const set = (id, patch) => { db[id] = { ...db[id], ...patch }; save(); return db[id]; };
const today = () => new Date().toISOString().slice(0, 10);
// Daily cap on proactive (scheduled) nudges per user.
function tryConsumeNudge(id, cap) {
  const u = get(id);
  const used = u.nudgeDay === today() ? u.nudgeCount || 0 : 0;
  if (used >= cap) return false;
  set(id, { nudgeDay: today(), nudgeCount: used + 1 });
  return true;
}
// Give one back when the scheduling call failed, so errors never eat the daily allowance.
function refundNudge(id) { const u = get(id); if (u.nudgeDay === today() && u.nudgeCount > 0) set(id, { nudgeCount: u.nudgeCount - 1 }); }
module.exports = { get, set, tryConsumeNudge, refundNudge };
