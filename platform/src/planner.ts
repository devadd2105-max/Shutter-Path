// Builds a personal learning plan. Pure functions, so the same code runs in tests and on the server.
export type Competency = 'exposure' | 'focus' | 'composition' | 'lighting' | 'colour' | 'lenses' | 'gear' | 'genre' | 'editing' | 'ethics' | 'portfolio';
export interface Lesson { id: string; title: string; topics: string[]; competency: Competency; needsManual: boolean; objective: string; minutes: number }
export interface Assignment { id: string; title: string; photos: number; minutes: number; needsManual: boolean }
export interface Level { level: number; title: string; lessons: Lesson[]; assignments: Assignment[] }
export interface Evidence { competency: Competency; source: 'quiz' | 'ai' | 'instructor'; score: number /* 0 to 1 */ }
export interface Learner {
  equipment: 'phone' | 'manual-camera';
  minutesPerWeek: number;
  genres: string[]; // genre lesson titles the learner cares about
  placement: Record<number, number>; // level -> share of placement questions right
  startLevel?: number; // the learner can always overrule the recommendation
  doneLessons: string[];
  doneAssignments: string[];
  evidence: Evidence[];
}
export const PASS_PLACEMENT = 0.8, WEAK = 0.6;
const TRUST = { quiz: 1, ai: 1, instructor: 3 } as const; // a person's judgement outweighs a model's

/** First level the placement quiz did not show the learner already knows. */
export function recommendedStart(placement: Record<number, number>): number {
  for (let n = 1; n <= 7; n++) if ((placement[n] ?? 0) < PASS_PLACEMENT) return n;
  return 7;
}

/** Knowledge comes from quizzes; practical skill only from assessed photographs. They are never merged. */
export function competencies(evidence: Evidence[]) {
  const out: Record<string, { knowledge: number | null; practical: number | null; items: number }> = {};
  for (const c of new Set(evidence.map((e) => e.competency))) {
    const mine = evidence.filter((e) => e.competency === c);
    const mean = (list: Evidence[]) => list.length ? list.reduce((s, e) => s + e.score * TRUST[e.source], 0) / list.reduce((s, e) => s + TRUST[e.source], 0) : null;
    out[c] = { knowledge: mean(mine.filter((e) => e.source === 'quiz')), practical: mean(mine.filter((e) => e.source !== 'quiz')), items: mine.length };
  }
  return out;
}

/** Weak means at least two pieces of evidence, so one bad day does not label anyone. */
export function weakSpots(evidence: Evidence[]): Competency[] {
  const all = competencies(evidence);
  const low = (c: string) => Math.min(all[c].knowledge ?? 1, all[c].practical ?? 1);
  return (Object.keys(all) as Competency[]).filter((c) => all[c].items >= 2 && low(c) < WEAK).sort((a, b) => low(a) - low(b));
}

export interface Step { kind: 'lesson' | 'assignment' | 'extra-practice'; id: string; title: string; level: number; minutes: number; note?: string }

export function plan(course: Level[], learner: Learner): { startLevel: number; steps: Step[]; weeks: Step[][] } {
  const startLevel = learner.startLevel ?? recommendedStart(learner.placement);
  const steps: Step[] = [];
  const manualNote = (needs: boolean) => needs && learner.equipment === 'phone' ? 'Needs manual controls: use your phone\'s Pro mode or a manual camera app, or study it now and shoot later.' : undefined;
  for (const c of weakSpots(learner.evidence)) {
    const lesson = course.flatMap((l) => l.lessons.map((x) => ({ ...x, level: l.level }))).find((x) => x.competency === c && learner.doneLessons.includes(x.id));
    if (lesson) steps.push({ kind: 'extra-practice', id: lesson.id, title: `Practise again: ${lesson.title}`, level: lesson.level, minutes: 20, note: `Recent results show ${c} needs work.` });
  }
  for (const level of course) {
    if (level.level < startLevel) continue;
    let lessons = level.lessons;
    if (level.level === 6 && learner.genres.length) lessons = lessons.filter((l) => learner.genres.includes(l.title)); // others stay open to browse
    for (const l of lessons) if (!learner.doneLessons.includes(l.id)) steps.push({ kind: 'lesson', id: l.id, title: l.title, level: level.level, minutes: l.minutes, note: manualNote(l.needsManual) });
    for (const a of level.assignments) if (!learner.doneAssignments.includes(a.id)) steps.push({ kind: 'assignment', id: a.id, title: a.title, level: level.level, minutes: a.minutes, note: manualNote(a.needsManual) });
  }
  // skipping a level on a quiz result does not prove practical skill: offer its assignments to confirm it
  for (const level of course) if (level.level < startLevel) for (const a of level.assignments) if (!learner.doneAssignments.includes(a.id)) steps.push({ kind: 'assignment', id: a.id, title: a.title, level: level.level, minutes: a.minutes, note: 'Optional: shoot this to show the practical skill for a level you skipped.' });
  const budget = Math.max(30, learner.minutesPerWeek), weeks: Step[][] = [];
  let used = budget + 1;
  for (const s of steps) {
    if (used + s.minutes > budget) { weeks.push([]); used = 0; } // a long task gets a week to itself
    weeks[weeks.length - 1].push(s); used += s.minutes;
  }
  return { startLevel, steps, weeks };
}
