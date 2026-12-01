// Instructor review works by exchanging files, so no server or accounts are needed.
// Everything read from a file is untrusted: it is validated here and escaped when shown.
export const RUBRIC = ['Met the brief', 'Technique', 'Composition', 'Light and colour'];
const str = (v, n = 600) => (typeof v === 'string' ? v.slice(0, n) : '');
export const safeImg = (v) => (typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 2e6 ? v : '');

export function makeSubmission(name, unit, work, now = Date.now()) {
  return { kind: 'shutterpath-submission', v: 1, id: `${unit}-${now}`, name: str(name, 60), unit, note: str(work.note), photos: work.photos.map((p) => ({ label: p.label, img: p.img, settings: p.settings, checks: p.results.map((r) => `${r.label}: ${r.status}`) })) };
}
export function readSubmission(text) {
  const o = JSON.parse(text);
  if (o?.kind !== 'shutterpath-submission' || !Array.isArray(o.photos) || !/^u[1-7]$/.test(o.unit)) throw new Error('Not a Shutterpath submission file.');
  return { id: str(o.id, 80), name: str(o.name, 60) || 'Unnamed learner', unit: o.unit, note: str(o.note), photos: o.photos.slice(0, 10).map((p) => ({ label: str(p?.label, 60), img: safeImg(p?.img), settings: str(p?.settings, 120), checks: (Array.isArray(p?.checks) ? p.checks : []).slice(0, 8).map((c) => str(c, 80)) })).filter((p) => p.img) };
}
export const makeFeedback = (sub, scores, comment, verdict, reviewer) => ({ kind: 'shutterpath-feedback', v: 1, id: sub.id, unit: sub.unit, scores, comment: str(comment, 2000), verdict, reviewer: str(reviewer, 60) });
export function readFeedback(text) {
  const o = JSON.parse(text);
  if (o?.kind !== 'shutterpath-feedback' || !/^u[1-7]$/.test(o.unit)) throw new Error('Not a Shutterpath feedback file.');
  return { id: str(o.id, 80), unit: o.unit, scores: RUBRIC.map((_, i) => Math.min(4, Math.max(1, Math.round(+o.scores?.[i]) || 1))), comment: str(o.comment, 2000), verdict: o.verdict === 'pass' ? 'pass' : 'redo', reviewer: str(o.reviewer, 60) || 'Your instructor' };
}
