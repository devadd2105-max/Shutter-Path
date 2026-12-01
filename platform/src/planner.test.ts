import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan, recommendedStart, competencies, weakSpots, type Learner, type Level } from './planner.ts';
const read = (f: string) => JSON.parse(readFileSync(new URL(`../curriculum/${f}`, import.meta.url), 'utf8'));
const course: Level[] = read('curriculum.json');
const base: Learner = { equipment: 'phone', minutesPerWeek: 60, genres: [], placement: {}, doneLessons: [], doneAssignments: [], evidence: [] };

test('every topic is taught by exactly one lesson', () => {
  const wanted = read('topics.json').flatMap((l: any) => l.topics.map((t: any) => t[0])).sort();
  assert.deepEqual(course.flatMap((l) => l.lessons.flatMap((x) => x.topics)).sort(), wanted);
});
test('every level has lessons and an assignment; ids are unique', () => {
  for (const l of course) assert.ok(l.lessons.length && l.assignments.length, l.title);
  for (const ids of [course.flatMap((l) => l.lessons.map((x) => x.id)), course.flatMap((l) => l.assignments.map((x) => x.id))]) assert.equal(new Set(ids).size, ids.length);
});
test('a beginner starts at level 1 and gets everything', () => {
  const p = plan(course, base);
  assert.equal(p.startLevel, 1);
  assert.equal(p.steps.filter((s) => s.kind === 'lesson').length, course.flatMap((l) => l.lessons).length);
});
test('placement skips known levels but a gap stops the skip', () => {
  assert.equal(recommendedStart({ 1: 0.9, 2: 1, 3: 0.4, 4: 1 }), 3);
  assert.equal(recommendedStart({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }), 7);
});
test('skipped levels keep their practical assignments as optional', () => {
  const p = plan(course, { ...base, placement: { 1: 1 } });
  assert.ok(!p.steps.some((s) => s.kind === 'lesson' && s.level === 1));
  assert.match(p.steps.find((s) => s.id === 'sharp-still')!.note!, /Optional/);
});
test('the learner can overrule the recommended start', () => {
  assert.equal(plan(course, { ...base, placement: { 1: 1, 2: 1 }, startLevel: 1 }).startLevel, 1);
});
test('quiz results never count as practical skill', () => {
  const c = competencies([{ competency: 'exposure', source: 'quiz', score: 1 }]);
  assert.equal(c.exposure.practical, null);
});
test('an instructor outweighs the AI', () => {
  const c = competencies([{ competency: 'focus', source: 'ai', score: 0.2 }, { competency: 'focus', source: 'instructor', score: 1 }]);
  assert.ok(c.focus.practical! > 0.7);
});
test('repeated weakness brings extra practice first; one result does not', () => {
  const bad = { competency: 'exposure' as const, source: 'ai' as const, score: 0.25 };
  assert.deepEqual(weakSpots([bad]), []);
  const p = plan(course, { ...base, doneLessons: ['2.1'], evidence: [bad, bad, { competency: 'composition', source: 'ai', score: 1 }] });
  assert.equal(p.steps[0].kind, 'extra-practice');
  assert.equal(p.steps[0].id, '2.1');
});
test('phone users are told which work needs manual controls', () => {
  assert.match(plan(course, base).steps.find((s) => s.id === '2.2')!.note!, /manual/);
  assert.equal(plan(course, { ...base, equipment: 'manual-camera' }).steps.find((s) => s.id === '2.2')!.note, undefined);
});
test('chosen genres narrow level 6 only', () => {
  const p = plan(course, { ...base, genres: ['Street', 'Macro and close-up'] });
  assert.deepEqual(p.steps.filter((s) => s.kind === 'lesson' && s.level === 6).map((s) => s.title), ['Street', 'Macro and close-up']);
});
test('weeks fit the time budget unless a single task is longer', () => {
  for (const w of plan(course, base).weeks) assert.ok(w.length === 1 || w.reduce((s, x) => s + x.minutes, 0) <= 60);
});
