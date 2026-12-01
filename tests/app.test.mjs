import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, ASSIGNMENTS, LESSON_LIST } from '../js/content.js';
import * as S from '../js/store.js';
import { GOALS, START, stops, PICS, SHUTTERS, APERTURES, ISOS, KELVINS, thirdsHit } from '../js/sims.js';
import { CHECKS, judge, blocked } from '../js/judge.js';
import { makeSubmission, readSubmission, readFeedback, makeFeedback } from '../js/review.js';
import { analyze } from '../js/focal/analyze.js';
import { evaluate } from '../js/focal/checks.js';
import { landscape, blurImg } from '../js/focal/scenes.js';

test('every exercise is well formed', () => {
  assert.equal(new Set(LESSON_LIST.map((l) => l.id)).size, LESSON_LIST.length);
  for (const l of LESSON_LIST) for (const e of l.ex) {
    if (e.t === 'mc' || e.t === 'pick') { assert.ok(!e.wrong.includes(e.a), e.q); assert.equal(new Set(e.wrong).size, e.wrong.length, e.q); }
    if (e.t === 'pick') for (const k of [e.a, ...e.wrong]) assert.ok(PICS[k], k);
    if (e.t === 'tf') assert.equal(typeof e.a, 'boolean', e.q);
    if (e.t === 'match') for (const side of [0, 1]) assert.equal(new Set(e.pairs.map((p) => p[side])).size, e.pairs.length, e.q);
    if (e.t === 'order') assert.equal(new Set(e.items).size, e.items.length);
    if (e.t === 'sim') assert.ok(GOALS[e.goal], e.goal);
  }
  for (const u of UNITS) for (const s of ASSIGNMENTS[u.id].slots) for (const c of s.checks) assert.ok(CHECKS[c.k], c.k);
});
test('every simulator task can be solved and does not start solved', () => {
  for (const [id, g] of Object.entries(GOALS)) {
    const start = { ...START, ...(id === 'wb' ? { k: 6 } : {}) };
    assert.equal(g.test(start), false, id);
    let found = false;
    const range = (c, n) => (g.controls.includes(c) ? [...Array(n).keys()] : [start[c]]);
    for (const s of range('s', SHUTTERS.length)) for (const a of range('a', APERTURES.length)) for (const i of range('i', ISOS.length)) for (const k of range('k', KELVINS.length)) if (g.test({ s, a, i, k })) found = true;
    assert.ok(found, id);
  }
  assert.equal(stops({ ...START, s: START.s - 1 }), -1);
  assert.equal(stops({ ...START, a: START.a - 1 }), 1);
  assert.equal(stops({ ...START, i: START.i + 1 }), 1);
});
test('thirds tap accepts crossings only', () => { assert.ok(thirdsHit(0.34, 0.66)); assert.ok(!thirdsHit(0.5, 0.5)); assert.ok(!thirdsHit(0.02, 0.02)); });
test('streaks, hearts and review scheduling', () => {
  const s = S.fresh(), now = new Date(2026, 11, 10, 9).getTime();
  S.addXp(s, 10, now - 2 * S.DAY); S.addXp(s, 10, now - S.DAY);
  assert.equal(S.streak(s, now), 2); S.addXp(s, 10, now); assert.equal(S.streak(s, now), 3); assert.equal(S.streak(s, now + 3 * S.DAY), 0);
  S.loseHeart(s, now); S.loseHeart(s, now); assert.equal(s.hearts, 3); S.refill(s, now + S.HEART_MS); assert.equal(s.hearts, 4); S.refill(s, now + 99 * S.HEART_MS); assert.equal(s.hearts, 5);
  S.missed(s, 'q', now); assert.deepEqual(S.dueReviews(s, now), ['q']); S.reviewed(s, 'q', true, now); assert.deepEqual(S.dueReviews(s, now), []);
  for (let i = 0; i < 3; i++) S.reviewed(s, 'q', true, now); assert.equal(s.review.q, undefined);
});
test('units unlock in order', () => {
  const s = S.fresh(); assert.ok(S.lessonOpen(s, UNITS, 0, 0)); assert.ok(!S.lessonOpen(s, UNITS, 0, 1)); assert.ok(!S.unitOpen(s, UNITS, 1));
  for (const l of UNITS[0].lessons) s.done[l.id] = true; assert.ok(S.unitOpen(s, UNITS, 1)); assert.ok(S.workOpen(s, UNITS[0]));
});
test('assignment checks: blur blocks, missing camera data never does', () => {
  const sharp = evaluate(analyze(landscape({}))), soft = evaluate(analyze(blurImg(landscape({}), 6)));
  assert.equal(blocked(judge(ASSIGNMENTS.u1.slots[0], sharp, null)), false);
  assert.equal(blocked(judge(ASSIGNMENTS.u1.slots[0], soft, null)), true);
  for (const slot of ASSIGNMENTS.u2.slots) assert.equal(judge(slot, sharp, null)[0].status, 'unknown');
  assert.equal(judge(ASSIGNMENTS.u2.slots[0], sharp, { shutter: 1 / 1000 })[0].status, 'pass');
  assert.equal(judge(ASSIGNMENTS.u2.slots[0], sharp, { shutter: 1 / 60 })[0].status, 'fail');
  assert.equal(judge(ASSIGNMENTS.u2.slots[1], sharp, { shutter: 1 / 15 })[0].status, 'pass');
});
test('instructor files round trip and reject hostile content', () => {
  const work = { note: 'hi', photos: [{ label: 'a', img: 'data:image/jpeg;base64,AAAA', settings: '', results: [{ label: 'Sharpness', status: 'pass' }] }] };
  const sub = readSubmission(JSON.stringify(makeSubmission('Sam', 'u1', work, 5)));
  assert.equal(sub.photos.length, 1);
  const evil = readSubmission(JSON.stringify({ ...makeSubmission('x', 'u1', work), photos: [{ img: 'javascript:alert(1)' }, { img: 'data:image/jpeg;base64,AA" onerror="x' }] }));
  assert.equal(evil.photos.length, 0);
  const fb = readFeedback(JSON.stringify(makeFeedback(sub, [4, 9, 0, 'x'], 'ok', 'pass', 'T')));
  assert.deepEqual(fb.scores, [4, 4, 1, 1]);
  assert.throws(() => readFeedback('{"kind":"other"}')); assert.throws(() => readSubmission('{"kind":"shutterpath-submission","unit":"__proto__","photos":[]}'));
});
