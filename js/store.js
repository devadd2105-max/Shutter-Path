// All progress lives in this browser. Pure functions take `now` so they can be tested.
export const KEY = 'shutterpath.v1';
export const DAY = 86400000;
export const fresh = () => ({ xp: 0, days: {}, done: {}, doneAt: {}, review: {}, work: {}, name: '', prefs: null });
export const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function streak(s, now = Date.now()) {
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  if (!s.days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not done yet: the streak is still alive
  let n = 0; while (s.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function addXp(s, n, now = Date.now()) { s.xp += n; const k = dayKey(now); s.days[k] = (s.days[k] || 0) + n; }
// Spaced repetition: a missed question returns after 0, 1, 3, 7 days; four correct reviews retire it.
const GAPS = [0, 1, 3, 7];
export function missed(s, qid, now = Date.now()) { s.review[qid] = { box: 0, due: now }; }
export function reviewed(s, qid, ok, now = Date.now()) {
  const r = s.review[qid]; if (!r) return;
  if (!ok) return missed(s, qid, now);
  r.box++; if (r.box >= GAPS.length) delete s.review[qid]; else r.due = now + GAPS[r.box] * DAY;
}
export const dueReviews = (s, now = Date.now()) => Object.keys(s.review).filter((k) => s.review[k].due <= now);
export const passedWork = (s, uid) => !!s.work[uid]?.passed;

export function load(storage, key = KEY) {
  try { return { ...fresh(), ...JSON.parse(storage.getItem(key) || '{}') }; } catch { return fresh(); }
}
export function save(storage, s, key = KEY) { try { storage.setItem(key, JSON.stringify(s)); return true; } catch { return false; } }
