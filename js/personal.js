// What the dashboard shows for this learner. Pure functions so they can be tested.
import { UNITS, LESSON_LIST } from './content.js';
import { IDEAS } from './library.js';

export const START_UNIT = { new: 0, some: 2, confident: 4 };
export const defaults = { level: 'new', gear: 'phone', minutes: 60, genres: [] };
export const prefs = (state) => ({ ...defaults, ...(state.prefs || {}) });
export const LESSON_MINUTES = 10;

/** Lessons not yet done, beginning at the learner's starting chapter and wrapping to earlier ones. */
export function queue(state) {
  const from = START_UNIT[prefs(state).level] ?? 0;
  const order = [...UNITS.slice(from), ...UNITS.slice(0, from)];
  return order.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u, n: UNITS.indexOf(u) }))).filter((l) => !state.done[l.id]);
}
export const weekCount = (state, now = Date.now()) => Object.values(state.doneAt || {}).filter((t) => now - t < 7 * 86400000 && t <= now).length;
export const weekTarget = (state) => Math.max(1, Math.round(prefs(state).minutes / LESSON_MINUTES));
/** Ideas in the learner's genres first, then the general ones. */
export function ideasFor(state, n = 3) {
  const mine = prefs(state).genres;
  return [...IDEAS.filter((i) => mine.includes(i[2])), ...IDEAS.filter((i) => i[2] === 'any'), ...IDEAS].filter((v, i, a) => a.indexOf(v) === i).slice(0, n);
}
/** Lessons with questions waiting to be revisited, most missed first. */
export function revisit(state) {
  const count = {};
  for (const qid of Object.keys(state.review)) { const id = qid.split('#')[0]; count[id] = (count[id] || 0) + 1; }
  return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ lesson: LESSON_LIST.find((l) => l.id === id), n })).filter((x) => x.lesson);
}
