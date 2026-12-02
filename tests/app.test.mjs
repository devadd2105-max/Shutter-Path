const CHAPTER_LESSONS = 29;
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, ASSIGNMENTS, LESSON_LIST } from '../js/content.js';
import * as S from '../js/store.js';
import * as A from '../js/accounts.js';
import * as P from '../js/personal.js';
import { PALETTES, colourOfDay } from '../js/colours.js';
import { depthOfField, equivalent, shutterText } from '../js/optics.js';
import { GUIDES, IDEAS } from '../js/library.js';
import { blurDisc, angleOfView, airyDisc, pixelPitch, stopsBetween, falloff, direction, head, shadowed, namePattern, LIGHT_PRESETS, defects, SENSOR_SIZES } from '../js/physics.js';
import * as E from '../js/engine.js';
import { sunAltitude, lightTimes } from '../js/solar.js';
import * as Pix from '../js/pictures.js';
import { SCENARIOS, scoreScenario } from '../js/scenarios.js';
import { MISSIONS, PROJECTS as TASKS, spin } from '../js/bank.js';
import { toIcs, portfolioPage, shotPlan } from '../js/create.js';
import { quote, printSize, storage as storageNeed, search, buildIndex } from '../js/work.js';
import { exposureError, flashDistance } from '../js/labs.js';
import { changes } from '../js/edit.js';
import { PAGES } from '../js/hub.js';
import { rule500, npf, trailPixels, handheld, isoFor, footprint, waterGain } from '../js/simulators.js';
import { invoiceTotal, invoicePage, ledger } from '../js/records.js';
import { remember, toggleMark } from '../js/space.js';
import { examBank, specSearch, GAMUTS, area } from '../js/almanac.js';
import { FREE, forecastRows } from '../js/online.js';
import { dueSoon, loopSteps, readBackup, summary, monthly, TEMPLATES } from '../js/hq.js';
import { fresh } from '../js/store.js';
import * as Cloud from '../js/cloud.js';
import { address, mailto } from '../js/contact.js';
import { CLOUD } from '../js/cloud-config.js';
import { measure, advise, recurring, evolution } from '../js/measure.js';
import { analyse, paletteMatch, notes, adjust, NEUTRAL, cropRect, ROUNDS } from '../js/lab.js';
import { level, quests, badges, heat, quizQuestion, playToday, roll, DICE } from '../js/dashboard.js';
import { GLOSSARY } from '../js/library.js';
import { THEME_PHOTOS, PROJECTS, LEVELS, TIMELINE, ERAS } from '../js/galleries.js';
import { PHOTOS } from '../js/photos.js';
import { GOALS, START, stops, PICS, SHUTTERS, APERTURES, ISOS, KELVINS, thirdsHit } from '../js/sims.js';
import { CHECKS, judge, blocked } from '../js/judge.js';
import { makeSubmission, readSubmission, readFeedback, makeFeedback } from '../js/review.js';
import { STORIES, storyOfDay, parsePicture, commonsSrc } from '../js/daily.js';
import { NEWS, NEWS_CHECKED, PUBLICATIONS } from '../js/news.js';
import { notices, unread, reminderIcs } from '../js/notify.js';
import { MASTERS, GENRE_GROUPS, MIXED, EXAMPLES, ageAt } from '../js/study.js';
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
test('streaks and review scheduling', () => {
  const s = S.fresh(), now = new Date(2026, 11, 10, 9).getTime();
  S.addXp(s, 10, now - 2 * S.DAY); S.addXp(s, 10, now - S.DAY);
  assert.equal(S.streak(s, now), 2); S.addXp(s, 10, now); assert.equal(S.streak(s, now), 3); assert.equal(S.streak(s, now + 3 * S.DAY), 0);
  S.missed(s, 'q', now); assert.deepEqual(S.dueReviews(s, now), ['q']); S.reviewed(s, 'q', true, now); assert.deepEqual(S.dueReviews(s, now), []);
  for (let i = 0; i < 3; i++) S.reviewed(s, 'q', true, now); assert.equal(s.review.q, undefined);
});
test('the plan follows experience, time and interests', () => {
  const s = S.fresh(), now = Date.now();
  assert.equal(P.queue(s)[0].id, 'u1l1'); assert.equal(P.queue(s).length, CHAPTER_LESSONS);
  s.prefs = { level: 'some', minutes: 120, genres: ['macro'] };
  assert.equal(P.queue(s)[0].id, 'u3l1'); assert.equal(P.queue(s).length, CHAPTER_LESSONS); assert.equal(P.weekTarget(s), 12);
  assert.equal(P.ideasFor(s)[0][2], 'macro'); assert.equal(P.ideasFor(S.fresh())[0][2], 'any');
  s.doneAt = { u1l1: now - 1000, u1l2: now - 8 * S.DAY }; assert.equal(P.weekCount(s, now), 1);
  s.review = { 'u2l1#1': {}, 'u2l1#2': {}, 'u1l1#1': {}, 'gone#1': {} };
  assert.deepEqual(P.revisit(s).map((r) => [r.lesson.id, r.n]), [['u2l1', 2], ['u1l1', 1]]);
});
test('depth of field and equivalent exposure', () => {
  const r = depthOfField(50, 2.8, 3, 0.03); // 50 mm, f/2.8, 3 m, full frame
  assert.ok(Math.abs(r.near - 2.73) < 0.02, r.near); assert.ok(Math.abs(r.far - 3.33) < 0.02, r.far); assert.ok(Math.abs(r.hyperfocal - 29.8) < 0.1);
  assert.equal(depthOfField(24, 8, 10, 0.03).far, Infinity);
  assert.deepEqual(equivalent(4, 1 / 250, [2.8, 4, 5.6]).map((x) => shutterText(x.seconds)), ['1/500 s', '1/250 s', '1/125 s']);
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
test('profiles: sign up, wrong passcode, separate progress, old progress moves over', async () => {
  const m = {}, store = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
  store.setItem(A.OLD_KEY, '{"xp":50}');
  const one = await A.signUp(store, { name: 'Ann', pass: 'secret1' });
  assert.equal(S.load(store, A.progressKey(one.id)).xp, 50); assert.equal(store.getItem(A.OLD_KEY), null);
  assert.ok(!JSON.stringify(m).includes('secret1'));
  await assert.rejects(A.signUp(store, { name: 'ann', pass: 'secret2' }));
  await assert.rejects(A.signUp(store, { name: 'Bob', pass: '123' }));
  const two = await A.signUp(store, { name: 'Bob', pass: 'secret2', role: 'instructor' });
  assert.equal(S.load(store, A.progressKey(two.id)).xp, 0);
  A.signOut(store); assert.equal(A.currentUser(store), null);
  await assert.rejects(A.signIn(store, one.id, 'wrong!!')); assert.equal(A.currentUser(store), null);
  await A.signIn(store, one.id, 'secret1'); assert.equal(A.currentUser(store).name, 'Ann');
  A.removeProfile(store, one.id); assert.equal(store.getItem(A.progressKey(one.id)), null);
});
test('every unit and field guide has a credited photograph', () => {
  for (const key of [...UNITS.map((u) => u.id), ...GUIDES.map((g) => g.photo), 'cover']) assert.ok(PHOTOS[key]?.author && PHOTOS[key].licence && PHOTOS[key].page, key);
});
test('colour of the day changes daily and holds through the day', () => {
  assert.equal(colourOfDay(new Date(2026, 11, 1, 0, 5)), colourOfDay(new Date(2026, 11, 1, 23, 55)));
  assert.notEqual(colourOfDay(new Date(2026, 11, 1)), colourOfDay(new Date(2026, 11, 2)));
  for (const p of PALETTES) assert.ok(p.name && p.task && p.colours.length === 4 && p.colours.every(([n, h]) => n && /^#[0-9a-f]{6}$/.test(h)), p.name);
});
test('photo of the day: complete stories, rotating daily', () => {
  assert.equal(storyOfDay(new Date(2026, 11, 1, 0, 5)), storyOfDay(new Date(2026, 11, 1, 23, 55)));
  assert.notEqual(storyOfDay(new Date(2026, 11, 1)), storyOfDay(new Date(2026, 11, 2)));
  for (const p of STORIES) assert.ok(p.file && p.title && /^\d{4}$/.test(p.year) && p.who && p.story && p.look, p.title);
  assert.ok(commonsSrc('A b.jpg', 640).endsWith('A%20b.jpg?width=640'));
});
test('the live picture needs Wikimedia addresses and a licence', () => {
  const image = { thumbnail: { source: 'https://upload.wikimedia.org/a.jpg' }, file_page: 'https://commons.wikimedia.org/wiki/File:A.jpg', artist: { text: '<i>Ann</i>' }, license: { type: 'CC0', url: 'javascript:alert(1)' } };
  const pic = parsePicture({ image }); assert.equal(pic.artist, 'Ann'); assert.equal(pic.licenceUrl, '');
  assert.equal(parsePicture({}), null);
  assert.equal(parsePicture({ image: { ...image, thumbnail: { source: 'https://evil.example/a.jpg' } } }), null);
  assert.equal(parsePicture({ image: { ...image, license: {} } }), null);
});
test('news entries are dated, linked and not newer than the check date', () => {
  for (const n of NEWS) assert.ok(n.title && n.summary && n.from && n.url.startsWith('https://') && n.date <= NEWS_CHECKED, n.title);
  assert.deepEqual([...NEWS].sort((a, b) => b.date.localeCompare(a.date)).map((n) => n.url), NEWS.map((n) => n.url));
  for (const [, , url] of PUBLICATIONS) assert.ok(url.startsWith('https://'));
});
test('longest streak and calendar', () => {
  const s = S.fresh(), at = (d, m = 10) => new Date(2026, m, d, 12).getTime();
  assert.equal(S.longestStreak(s), 0);
  for (const t of [at(30, 9), at(31, 9), at(1), at(2), at(9)]) S.addXp(s, 1, t); // runs across a month boundary
  assert.equal(S.longestStreak(s), 4);
  const cells = S.monthCells(s, 2026, 10);
  assert.equal(cells.indexOf(cells.find((c) => c)), 6); // 1 November 2026 is a Sunday
  assert.equal(cells.filter((c) => c?.active).length, 3);
});
test('notifications follow progress and the reminder file repeats daily', () => {
  const s = S.fresh(), now = new Date(2026, 11, 10, 9).getTime(), ids = () => notices(s, { now }).map((n) => n.id.split(':')[0]);
  assert.deepEqual(ids(), ['photo', 'news']);
  S.addXp(s, 10, now - S.DAY); assert.ok(ids().includes('streak'));
  S.addXp(s, 10, now); assert.ok(!ids().includes('streak'));
  for (const l of UNITS[0].lessons) s.done[l.id] = true; assert.ok(ids().includes('assign'));
  assert.ok(notices(s, { now, due: 2 }).some((n) => n.title === '2 questions ready to revisit'));
  const list = notices(s, { now }); s.seen[list[0].id] = 1; assert.equal(unread(s, list).length, list.length - 1);
  const ics = reminderIcs('07:30', 'https://example.test/', new Date(now));
  assert.ok(ics.includes('DTSTART:20261210T073000\r\n') && ics.includes('RRULE:FREQ=DAILY'));
  assert.throws(() => reminderIcs('25:00', 'x'));
});
test('every photographer has a genre, correct years and a signature work', () => {
  const genres = GENRE_GROUPS.map((g) => g[0]);
  for (const m of MASTERS) { assert.ok(genres.includes(m[3]) && m[6] && m[9], m[0]); assert.ok(ageAt(m[4], m[5]) > 30, m[0]); }
  for (const g of genres) assert.ok(MASTERS.some((m) => m[3] === g), g);
  assert.equal(ageAt('1912-11-30', '2006-03-07'), 93); assert.equal(ageAt('1923-12-03', '2013-11-26'), 89); assert.equal(ageAt('1931-10-08', '2016-10-08'), 85);
});
test('every photographer card has a picture, and the mixed order covers everyone once', () => {
  assert.deepEqual([...MIXED].sort(), MASTERS.map((m) => m[0]).sort());
  for (const m of MASTERS) {
    if (m[8]) { assert.ok(!EXAMPLES[m[0]], m[0]); continue; }
    const e = EXAMPLES[m[0]]; assert.ok(e && e[0] && e[1] && e[2] && e[3].startsWith('https://'), m[0]);
  }
});
test('library pictures: five per colour theme, every project and timeline entry credited', () => {
  for (const p of PALETTES) { const shots = THEME_PHOTOS[p.name]; assert.equal(shots?.length, 5, p.name); for (const x of shots) assert.ok(x[0] && x[1] && /^(CC0|CC BY|public domain)/.test(x[2]), x[0]); assert.equal(new Set(shots.map((x) => x[0])).size, 5, p.name); }
  assert.deepEqual(Object.keys(PROJECTS).sort(), IDEAS.map((i) => i[0]).sort());
  for (const [title, [level, file, author, licence, steps]] of Object.entries(PROJECTS)) assert.ok(LEVELS.some((l) => l[0] === level) && file && author && licence && steps.length === 4, title);
  const years = TIMELINE.map((t) => parseInt(t[0], 10)); assert.deepEqual(years, [...years].sort((a, b) => a - b));
  for (const t of TIMELINE) { assert.ok(ERAS[t[4]], t[0]); if (t[5]) assert.ok(t[6] && t[7] && t[8], t[0]); }
});
test('the PDF cheat sheets exist', async () => {
  const { readFileSync } = await import('node:fs');
  for (const id of ['all', 'scenes', 'exposure', 'composition', 'editing']) assert.equal(readFileSync(new URL(`../assets/cheatsheet-${id}.pdf`, import.meta.url)).subarray(0, 5).toString(), '%PDF-');
});
test('dashboard figures come from real progress, and a new day resets play', () => {
  const s = S.fresh(), now = new Date(2026, 11, 1, 12).getTime();
  assert.equal(level(0).n, 1); assert.equal(level(250).n, 3); assert.equal(level(250).into, 50);
  assert.deepEqual(quests(s, now).map((q) => q[1]), [false, false, false]);
  assert.ok(badges(s, now).every((b) => !b[2]));
  s.done.u1l1 = true; s.doneAt.u1l1 = now; S.addXp(s, 20, now);
  const p = playToday(s, now); p.quiz = 1; p.found = ['#a', '#b'];
  assert.deepEqual(quests(s, now).map((q) => q[1]), [true, true, true]);
  assert.ok(badges(s, now)[0][2]);
  const cells = heat(s, 12, now); assert.equal(cells.length, 84); assert.equal(cells.find((c) => c.key === S.dayKey(now)).points, 20); assert.equal(new Date(`${cells[0].key}T12:00:00`).getDay(), 1);
  assert.equal(playToday(s, now + S.DAY).quiz, 0);
});
test('every quiz question has three different answers including the right one, and the dice stay in range', () => {
  for (let i = 0; i < GLOSSARY.length; i++) { const q = quizQuestion(i); assert.equal(new Set(q.options).size, 3, q.term); assert.ok(q.options.includes(q.answer), q.term); }
  for (const r of [() => 0, () => 0.9999]) roll(r).forEach(([, v], i) => assert.ok(DICE[i][1].includes(v)));
});
test('photo lab sums: histogram, clipping, colours and palette match', () => {
  const px = (list) => new Uint8ClampedArray(list.flatMap((c) => [...c, 255]));
  const data = px([[255, 255, 255], [0, 0, 0], [200, 40, 40], [200, 40, 40]]), s = analyse(data);
  assert.equal(s.hist.reduce((a, b) => a + b), 4); assert.equal(s.white, 0.25); assert.equal(s.black, 0.25);
  assert.equal(s.colours[0].hex, '#c82828'); assert.equal(s.colours[0].share, 0.5);
  assert.equal(paletteMatch(data, ['#c82828']), 0.5);
  assert.ok(notes(s).some((n) => n.includes('pure white')));
  assert.match(notes(analyse(px([[120, 120, 120]])))[0], /No large areas/);
});
test('editing leaves a neutral edit unchanged and moves the right way', () => {
  const data = new Uint8ClampedArray([100, 120, 140, 255]);
  assert.deepEqual([...adjust(data, NEUTRAL)], [...data]);
  assert.ok(adjust(data, { exposure: 1 })[0] > 100); assert.ok(adjust(data, { exposure: -1 })[0] < 100);
  const warm = adjust(data, { warmth: 50 }); assert.ok(warm[0] > 100 && warm[2] < 140);
  const grey = adjust(data, { saturation: -100 }); assert.equal(grey[0], grey[1]); assert.equal(grey[1], grey[2]);
});
test('crops stay inside the picture and keep the chosen shape', () => {
  for (const ratio of [0, 1, 0.8, 1.5, 16 / 9]) for (const zoom of [1, 3]) for (const at of [0, 0.5, 1, 2, -1]) {
    const r = cropRect(900, 600, { ratio, zoom, x: at, y: at });
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 900.001 && r.y + r.h <= 600.001, `${ratio} ${zoom} ${at}`);
    assert.ok(Math.abs(r.w / r.h - (ratio || 1.5)) < 1e-9);
  }
});
test('each guessing round has three different answers', () => {
  for (const [kind, q, choices, why] of ROUNDS) { assert.ok(kind && q && why); assert.equal(new Set(choices.map((c) => c[1])).size, 3, kind); }
});
test('optics behind the experiments behave as a camera should', () => {
  assert.equal(blurDisc(85, 2, 3, 3), 0);
  assert.ok(blurDisc(85, 1.4, 2, 8) > blurDisc(85, 8, 2, 8)); assert.ok(blurDisc(135, 2.8, 2, 8) > blurDisc(50, 2.8, 2, 8));
  assert.ok(Math.abs(angleOfView(50) - 39.6) < 0.1); assert.ok(angleOfView(14) > angleOfView(200));
  assert.ok(Math.abs(airyDisc(8) - 10.74) < 0.01); assert.ok(Math.abs(pixelPitch(24, SENSOR_SIZES['Full frame']) - 6) < 0.01);
  assert.equal(stopsBetween(4, 1), 2); assert.equal(falloff(100, 2), 25);
});
test('the lighting model: shadows fall away from the light and patterns are named', () => {
  assert.equal(head(0.99, 0), null); assert.ok(head(0, -0.06) > head(0.25, -0.06));
  const side = direction(60, 0), x = -0.12, y = -0.08;
  assert.ok(shadowed(x, y, head(x, y), side), 'the nose shades the far cheek');
  assert.ok(!shadowed(-x, y, head(-x, y), side), 'the near cheek is lit');
  for (const [name, [a, e]] of Object.entries(LIGHT_PRESETS)) { assert.equal(namePattern(a, e), name); assert.equal(namePattern(-a, e), name); }
});
test('lens faults: none leaves the picture alone, vignetting darkens corners', () => {
  const w = 9, hgt = 9, data = new Uint8ClampedArray(w * hgt * 4).fill(200);
  assert.deepEqual([...defects(data, w, hgt, {})].slice(0, 3), [200, 200, 200]);
  const v = defects(data, w, hgt, { vignette: 1 }); assert.ok(v[0] < 40); assert.equal(v[(4 * w + 4) * 4], 200);
});

const learner = (p) => { const s = fresh(); E.saveProfile(s, { ...E.emptyProfile(), ...p }); return s; };
const BEGINNER = { experience: 'beginner', interests: ['portrait'] };
const SPORTS = { experience: 'intermediate', interests: ['sport'], cameras: [{ brand: 'Canon', model: 'R6 II' }], lenses: [{ min: 70, max: 200, f: 2.8 }] };
const LANDSCAPE = { experience: 'advanced', interests: ['landscape'], cameras: [{ brand: 'Sony', model: 'A7' }], lenses: [{ min: 16, max: 35, f: 4 }], extras: ['tripod'] };
const PRO = { experience: 'professional', interests: ['events'], cameras: [{ brand: 'Nikon' }], lenses: [{ min: 24, max: 70, f: 2.8 }], extras: ['flash'], learning: 'theory' };
test('different photographers get different paths, recommendations and settings', () => {
  const people = [BEGINNER, SPORTS, LANDSCAPE, PRO].map(learner);
  const paths = people.map((s) => E.pathway(s).slice(0, 5).map((x) => x.id).join());
  assert.equal(new Set(paths).size, 4);
  assert.equal(new Set(people.map((s) => E.recommend(s).map((r) => r.kind + r.href).join())).size, 4);
  for (const s of people) { for (const r of E.recommend(s)) assert.ok(r.why, r.title); for (const x of E.pathway(s)) assert.ok(x.why); }
  assert.notDeepEqual(E.settingsFor('football', people[0]).notes, E.settingsFor('football', people[1]).notes);
});
test('changing the profile changes what is recommended; new users get defaults', () => {
  const s = fresh(); assert.equal(E.profile(s).experience, 'beginner'); assert.ok(E.pathway(s).length > 20); assert.equal(E.pathway(s)[0].id, 'u1l1');
  const before = E.pathway(s)[0].id; E.saveProfile(s, { ...E.emptyProfile(), goals: ['light'] });
  assert.notEqual(E.pathway(s)[0].id, before); assert.equal(E.skillOfLesson(E.pathway(s)[0].id), 'light');
});
test('weaknesses come from answers, mastery needs evidence, and tracking can be turned off', () => {
  const s = fresh(); for (let i = 0; i < 4; i++) E.record(s, 'motion', false);
  assert.equal(E.weaknesses(s)[0].id, 'motion'); assert.equal(E.skillOfLesson(E.pathway(s)[0].id), 'motion'); assert.ok(E.quiz(s).questions.length);
  assert.deepEqual(E.quiz(s).skills, ['motion']);
  for (let i = 0; i < 10; i++) E.record(s, 'motion', true);
  assert.equal(E.weaknesses(s).length, 0); assert.notEqual(E.competency(s, 'motion').level, 'mastered');
  for (const l of E.skillById('motion').lessons) s.done[l] = true;
  assert.equal(E.competency(s, 'motion').level, 'mastered'); assert.ok(!E.pathway(s).some((x) => x.skill === 'motion'));
  const off = { ...fresh(), track: false }; E.record(off, 'motion', false); assert.equal(off.stats, undefined);
  E.resetRecommendations(s); assert.equal(E.competency(s, 'motion').answers, 0); assert.ok(s.done.u2l2);
});
test('equipment limits what is offered and the settings are physically consistent', () => {
  const items = [{ id: 'a', needs: ['tele'] }, { id: 'b', needs: ['flash'] }, { id: 'c' }];
  assert.deepEqual(E.rank(learner(BEGINNER), items).map((i) => i.id), ['c']);
  assert.ok(E.rank(learner(SPORTS), items).some((i) => i.id === 'a'));
  const r = E.settingsFor('football', learner(SPORTS)); assert.equal(r.aperture, 'f/2.8'); assert.equal(r.shutter, '1/1000 s'); assert.ok(r.iso > 800 && r.iso < 3200);
  assert.ok(E.settingsFor('moon', learner(SPORTS)).iso <= 200);
});
test('coach answers by level and admits what it does not know', () => {
  const a = E.coach(learner(BEGINNER), 'How do I blur the background with aperture?'), b = E.coach(learner(PRO), 'How do I blur the background with aperture?');
  assert.equal(a.skill, 'depth'); assert.notEqual(a.text, b.text);
  assert.equal(E.coach(fresh(), 'what is the weather').understood, false);
  assert.ok(E.coach(fresh(), 'settings for a concert').settings);
});
test('photo measurements find clipping and soft pictures, and patterns recur', () => {
  const w = 48, hh = 48, flat = new Uint8ClampedArray(w * hh * 4).fill(255), m = measure(flat, w, hh), r = advise(m);
  assert.ok(m.white > 0.9); assert.ok(r.tips.some((t) => t.id === 'clipped-high')); assert.ok(r.tips.some((t) => t.id === 'soft'));
  assert.ok(advise(m, { shutter: 1 / 10, focal: 100 }).tips.some((t) => t.id === 'slow'));
  const sharp = new Uint8ClampedArray(w * hh * 4).map((_, i) => (i % 4 === 3 ? 255 : (Math.floor(i / 4) % 2) * 200 + 20));
  assert.ok(advise(measure(sharp, w, hh)).scores.Focus > r.scores.Focus);
  const shots = [r, r, r, r].map((x) => ({ ...x }));
  assert.ok(recurring(shots)[0].n >= 2); assert.equal(evolution(shots)[0].before, evolution(shots)[0].after);
});

test('sun position: noon is high, midnight is low, and golden hours frame the day', () => {
  assert.ok(sunAltitude(new Date(Date.UTC(2026, 2, 20, 12, 0)), 0, 0) > 85);
  assert.ok(sunAltitude(new Date(Date.UTC(2026, 2, 20, 0, 0)), 0, 0) < -85);
  const times = lightTimes(2026, 12, 1, 1.35, 103.82, 8).filter((x) => x[0] === 'golden');
  assert.equal(times.length, 2); assert.ok(times[0][1] > 360 && times[0][2] < 480); assert.ok(times[1][1] > 1050 && times[1][2] < 1180);
});
test('picture processing does what its name says', () => {
  const d = new Uint8ClampedArray([200, 40, 40, 255, 40, 40, 200, 255]);
  assert.deepEqual([...Pix.isolate(d, 0)].slice(0, 3), [200, 40, 40]); const g = Pix.isolate(d, 0); assert.ok(g[4] === g[5] && g[5] === g[6]);
  assert.deepEqual([...Pix.applyCurve(d, Pix.curve([0, 64, 128, 192, 255]))], [...d]);
  assert.ok(Pix.balance(d, 0.5)[0] > d[0]); const m = Pix.mono(d, 1, 0, 0); assert.equal(m[0], 200);
  assert.ok(Pix.dodge(d, 2, 1, 0.25, 0.5, 1, -1)[0] < 200);
  const dark = new Uint8ClampedArray(1024 * 4).map((_, i) => (i % 4 === 3 ? 255 : i / 16));
  assert.ok(new Set(Pix.recover(dark, 6, 14)).size > new Set(Pix.recover(dark, 6, 8)).size);
});
test('every scenario has one best answer per step and scores correctly', () => {
  for (const s of SCENARIOS) { assert.ok(E.skillById(s.skill), s.id); for (const [q, choices] of s.steps) assert.equal(choices.filter((c) => c[1] === 2).length, 1, q); assert.deepEqual(scoreScenario(s, s.steps.map((x) => x[1].findIndex((c) => c[1] === 2))), { got: s.steps.length * 2, max: s.steps.length * 2 }); }
});
test('missions, tools and links all point somewhere real', () => {
  const ids = (list) => list.map((x) => x.id);
  for (const list of [MISSIONS, TASKS]) assert.equal(new Set(ids(list)).size, list.length);
  for (const m of MISSIONS) assert.ok(E.skillById(m.skill), m.id);
  const known = new Set(Object.entries(PAGES).flatMap(([base, p]) => p.groups.flatMap(([, l]) => l.map((x) => `${base}/${x.id}`))));
  for (const [base, p] of Object.entries(PAGES)) { const all = p.groups.flatMap(([, l]) => ids(l)); assert.equal(new Set(all).size, all.length, base); }
  for (const s of E.SKILLS) for (const t of s.tools) assert.ok(known.has(t) || t.startsWith('studio/'), t);
  assert.ok(Object.values(spin(() => 0)).every(Boolean));
});
test('planner, calendar and portfolio export are safe and sensible', () => {
  const p = shotPlan(fresh(), { subject: 'match day', genre: 'sport' }); assert.ok(p.shots.length >= 4); assert.equal(p.settings.scene.id, 'indoor');
  const ics = toIcs([{ title: 'a;b\nc', date: '2026-12-05' }, { title: 'no date', date: '' }]); assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1); assert.ok(ics.includes('SUMMARY:a\\;b c'));
  const html = portfolioPage('<script>', 'x', [{ thumb: 'javascript:alert(1)', caption: '"><img onerror=1>' }]);
  assert.ok(!html.includes('<script>') && !html.includes('javascript:') && !html.includes('<img onerror'));
});
test('sums for money, prints, storage, flash, exposure, edits and search', () => {
  assert.deepEqual(quote({ hours: 2, edit: 2, rate: 10, travel: 5, costs: 5, margin: 100 }), { base: 50, total: 100 });
  assert.equal(printSize(3000, 3000, 300)[0], 25.4); assert.equal(storageNeed({ shots: 100, mb: 10, shoots: 2, copies: 3 }), 6);
  assert.equal(flashDistance(28, 2.8, 100), 10); assert.equal(Math.round(exposureError(2, 3, 0) - exposureError(2, 3, 1)), -1);
  assert.ok(changes({ mean: 50, contrast: 30, warmth: 0, white: 0, black: 0, sharp: 100 }, { mean: 90, contrast: 30, warmth: 0, white: 0, black: 0, sharp: 100 }).includes('Brighter overall'));
  const index = buildIndex([{ name: 'Lighting detective', href: 'explore/lightspot', blurb: '' }]);
  assert.ok(search(index, 'lighting detective').length); assert.equal(search(index, '').length, 0); assert.ok(search(index, 'aperture').some((x) => x.kind === 'Lesson'));
});

test('new simulator sums', () => {
  assert.equal(rule500(20, 1), 25); assert.ok(npf(20, 2.8, 4) < rule500(20, 1)); assert.ok(trailPixels(30, 24, 4) > trailPixels(10, 24, 4));
  assert.equal(handheld(100, 1, 0), 0.01); assert.equal(handheld(100, 1, 2), 0.04);
  assert.equal(Math.round(isoFor(8, 2.8, 1 / 500)), 1531);
  assert.deepEqual(footprint(100, 10).map(Math.round), [132, 88]);
  const [r, g, b] = waterGain(10); assert.ok(r < g && g < b);
});
test('invoices, ledger, bookmarks, exam and licence filter', () => {
  assert.deepEqual(invoiceTotal([{ qty: 2, price: 50 }], 10), { sub: 100, tax: 10, total: 110.00000000000001 });
  assert.ok(!invoicePage({ from: '<script>', to: '', number: '1', date: '', lines: [{ item: '<img onerror=1>', qty: 1, price: 1 }], tax: 0, notes: '' }).includes('<img'));
  const s = fresh(); s.records = { income: [{ amount: '100' }], expenses: [{ amount: '30' }] }; assert.equal(ledger(s).profit, 70); assert.equal(ledger(s).owed, 100);
  assert.equal(toggleMark(s, 'know/myths', 'M'), true); assert.equal(toggleMark(s, 'know/myths', 'M'), false);
  remember(s, 'javascript:alert(1)', 'x'); assert.ok(!(s.recent || []).length);
  assert.ok(examBank().length >= 20); for (const p of examBank()) assert.ok(p.options.includes(p.answer), p.q);
  for (const ok of ['CC0', 'CC BY 4.0', 'CC BY-SA 3.0', 'Public domain']) assert.ok(FREE.test(ok), ok);
  for (const no of ['Fair use', 'CC BY-NC 4.0', 'CC BY-ND 2.0', '']) assert.ok(!FREE.test(no), no);
  const rows = forecastRows({ daily: { time: ['d'], sunrise: ['2026-12-02T06:48'], sunset: ['2026-12-02T18:50'], precipitation_probability_max: [1], wind_speed_10m_max: [2] }, hourly: { time: ['2026-12-02T18:00'], cloud_cover: [40] } });
  assert.equal(rows[0].cloud, 40); assert.equal(rows[0].sunset, '18:50');
});

test('headquarters: deadlines, learning loop, monthly report and project summary', () => {
  const s = fresh(), now = new Date(2026, 11, 1, 12).getTime();
  s.shoots = [{ title: 'Match', date: '2026-12-05' }, { title: 'Later', date: '2027-03-01' }]; s.records = { rentals: [{ item: 'Lens', due: '2026-11-30' }] };
  const due = dueSoon(s, now); assert.deepEqual(due.map((d) => d.text), ['Return: Lens', 'Shoot: Match']); assert.ok(due[0].late);
  s.shots = [{ date: '2026-12-01', tips: [{ id: 'slow', skill: 'motion', text: 'Slow shutter.' }], scores: {} }];
  const l = loopSteps(s); assert.equal(l.skill.id, 'motion'); assert.equal(l.steps.length, 7); assert.ok(l.steps[0][2]); assert.match(l.why, /Slow shutter/);
  assert.equal(monthly(s, '2026-12').photos, 1);
  for (const t of Object.values(TEMPLATES)) assert.ok(E.skillById(t.skill) && t.steps.length > 4);
  assert.match(summary({ name: 'n', type: 'Sports', goal: '', deadline: '', place: '', shots: '', notes: '', steps: ['a'], done: [0], kit: ['k'] }), /\[x\] a/);
});
test('backups are checked and cannot smuggle markup or prototype changes', () => {
  assert.throws(() => readBackup('{"app":"other","state":{}}')); assert.throws(() => readBackup('nonsense')); assert.throws(() => readBackup('{"app":"shutterpath","state":[]}'));
  const s = readBackup('{"app":"shutterpath","state":{"name":"<img src=x onerror=\\"a\\">","__proto__":{"bad":1},"done":{}}}');
  assert.ok(!/[<>"]/.test(s.name)); assert.equal({}.bad, undefined); assert.ok(!Object.hasOwn(s, '__proto__'));
});

test('camera look-up links stay on PetaPixel and encode what was typed', () => {
  const u = new URL(specSearch(' a&b "<x>" '));
  assert.equal(u.hostname, 'www.google.com'); assert.equal(u.searchParams.get('q'), 'site:petapixel.com/pixelmeter a&b "<x>"'); assert.deepEqual([...u.searchParams.keys()], ['q']);
});

test('wider colour spaces cover larger triangles than sRGB', () => {
  const k = (n) => area(GAMUTS[n]) / area(GAMUTS.sRGB);
  assert.equal(Math.round(k('Display P3') * 100), 136); assert.ok(k('Adobe RGB') > 1.3); assert.ok(k('Rec. 2020') > k('Display P3'));
});

test('cloud save accepts only browser-safe keys', () => {
  const jwt = (role) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;
  assert.ok(Cloud.usableKey('sb_publishable_abc-123'));
  assert.ok(Cloud.usableKey(jwt('anon')));
  assert.ok(!Cloud.usableKey('sb_secret_abc'));
  assert.ok(!Cloud.usableKey(jwt('service_role')));
  assert.ok(!Cloud.usableKey(''));
  assert.ok(CLOUD.key === '' || Cloud.usableKey(CLOUD.key), 'the committed key must be public');
});

test('automatic cloud save never overwrites a copy changed elsewhere', async () => {
  const mem = {}, calls = [], old = { fetch: globalThis.fetch, ls: globalThis.localStorage };
  globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  Cloud.use('t');
  mem['shutterpath.cloud:t'] = JSON.stringify({ access: 'a', refresh: 'r', expires: Date.now() + 3600e3, id: 'u1', auto: true, seen: '2026-12-01T10:00:00+00:00' });
  globalThis.fetch = async (url, o) => { calls.push([url, o.method]); return { ok: true, status: 200, text: async () => '[]' }; };
  try {
    assert.equal(await Cloud.autoUpload({ xp: 1 }), false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1], 'PATCH');
    assert.match(calls[0][0], /updated_at=eq\.2026-12-01T10%3A00%3A00%2B00%3A00/);
    assert.equal(JSON.parse(mem['shutterpath.cloud:t']).auto, false);
    await assert.rejects(Cloud.autoUpload({ big: 'x'.repeat(Cloud.MAX_SAVE) }), /Too large/);
  } finally { globalThis.fetch = old.fetch; globalThis.localStorage = old.ls; }
});

async function withServer(session, respond, run) {
  const mem = {}, calls = [], old = { fetch: globalThis.fetch, ls: globalThis.localStorage };
  globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  Cloud.use('s');
  if (session) mem['shutterpath.cloud:s'] = JSON.stringify(session);
  globalThis.fetch = async (url, o) => { calls.push([url, o.method, o]); const [status, body] = await respond(url, o, calls.length); return { ok: status < 400, status, text: async () => JSON.stringify(body) }; };
  try { await run({ calls, saved: () => JSON.parse(mem['shutterpath.cloud:s'] || 'null') }); } finally { globalThis.fetch = old.fetch; globalThis.localStorage = old.ls; }
}
const live = (extra = {}) => ({ access: 'a', refresh: 'r', expires: Date.now() + 3600e3, id: 'u1', auto: true, ...extra });

test('a wrong password shows the server message and stores nothing', async () => {
  await withServer(null, () => [400, { error_description: 'Invalid login credentials' }], async ({ saved }) => {
    await assert.rejects(Cloud.signIn('a@b.co', 'nope-nope'), /Invalid login/);
    assert.equal(saved(), null);
  });
});

test('an unreachable server is reported plainly', async () => {
  await withServer(null, () => { throw new TypeError('offline'); }, async () => {
    await assert.rejects(Cloud.signIn('a@b.co', 'password-1'), /Could not reach the server/);
  });
});

test('an old sign-in is refreshed, and a refused refresh signs out', async () => {
  await withServer(live({ expires: 0 }), (url) => (url.includes('refresh_token') ? [200, { access_token: 'new', refresh_token: 'r2', expires_in: 3600 }] : [200, []]), async ({ calls, saved }) => {
    assert.equal(await Cloud.remote(), null);
    assert.equal(calls[1][2].headers.Authorization, 'Bearer new');
    assert.equal(saved().refresh, 'r2');
  });
  await withServer(live({ expires: 0 }), () => [400, { msg: 'revoked' }], async ({ saved }) => {
    await assert.rejects(Cloud.remote(), /expired/);
    assert.equal(saved(), null);
  });
});

test('two quick automatic saves do not look like another device', async () => {
  let version = 'v0';
  await withServer(live({ seen: 'v0' }), async (url) => {
    await new Promise((r) => setTimeout(r, 20));
    if (!url.includes(`updated_at=eq.${version}`)) return [200, []];
    version = `v${+version.slice(1) + 1}`;
    return [200, [{ updated_at: version }]];
  }, async ({ saved }) => {
    assert.deepEqual(await Promise.all([Cloud.autoUpload({ n: 1 }), Cloud.autoUpload({ n: 2 })]), [true, true]);
    assert.equal(saved().seen, 'v2');
  });
});

test('pausing keeps the sign-in but stops automatic saving', async () => {
  await withServer(live(), () => [200, []], async ({ saved }) => { Cloud.pause(); assert.equal(saved().auto, false); assert.equal(saved().access, 'a'); });
});

test('contact links go to the founder with a subject', () => {
  assert.equal(address(), 'framesbydeva@gmail.com');
  assert.match(mailto('A question'), /^mailto:framesbydeva@gmail\.com\?subject=Shutterpath%3A%20A%20question$/);
});

import { goalMet, holdExposure, CAMERA_GOALS, LIGHT_LEVELS } from '../js/labs.js';
import { makeBurst, FIXES } from '../js/games.js';
import { lostStops, levelsPerStop, ndTime, longTime, toHsl, toRgb, harmony, grade, busyEdges, timelapse } from '../js/fieldcraft.js';
import { WEEKS, SYLLABUS, ELSEWHERE, filterResources, weeksDone, COMPOSING, LIGHT_TERMS } from '../js/guides.js';
import { RESOURCES, CHECKED } from '../js/resources.js';
import { explainExif } from '../js/measure.js';
import { sunPosition } from '../js/solar.js';
import { pairs } from '../js/you.js';

test('every camera challenge can be met indoors and in the evening; bright sun blocks slow shutters', () => {
  const solve = (g, ev) => { for (let a = 0; a < 7; a++) for (let s = 0; s < 8; s++) for (let i = 0; i < 8; i++) if (goalMet(g, a, s, i, ev)) return true; return false; };
  for (const g of Object.keys(CAMERA_GOALS).filter((k) => k !== 'free')) { assert.ok(solve(g, 10), g); assert.ok(LIGHT_LEVELS.some(([ev]) => solve(g, ev)), g); }
  assert.equal(solve('motion', 15), false);
  const held = holdExposure({ a: 3, s: 1, i: 1 }, 's', 10); assert.equal(held.s, 1); assert.notEqual(held.i, 1);
});
test('range, ND, time-lapse and colour sums', () => {
  assert.deepEqual(lostStops(14, 12, 0), { highlights: 1, shadows: 1 }); assert.deepEqual(lostStops(10, 12, 0), { highlights: 0, shadows: 0 }); assert.deepEqual(lostStops(12, 12, 2), { highlights: 2, shadows: 0 });
  assert.deepEqual(levelsPerStop(14, 3), [8192, 4096, 2048]);
  assert.equal(ndTime(1 / 60, 6), 64 / 60); assert.equal(longTime(128), '2 min 8 s'); assert.deepEqual(timelapse(60, 10, 25), { frames: 250, interval: 14.4 });
  assert.deepEqual(toRgb(toHsl([200, 100, 50])).map(Math.round), [200, 100, 50]);
  assert.deepEqual(harmony(350, 'Complementary'), [350, 170]);
  const px = new Uint8ClampedArray([200, 100, 50, 255]); assert.deepEqual([...grade(px, {})], [...px]);
});
test('edge check marks detail at the border and leaves a plain frame alone', () => {
  const w = 120, h = 80, plain = new Uint8ClampedArray(w * h * 4).fill(120);
  assert.equal(busyEdges(plain, w, h).busy.length, 0);
  const busy = plain.slice(); for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if ((x + y) % 2) busy.fill(255, (y * w + x) * 4, (y * w + x) * 4 + 3);
  assert.ok(busyEdges(busy, w, h).busy.some((c) => c.x === 0 && c.y === 0));
});
test('a burst has exactly one keeper and every fault has a fix', () => {
  for (let n = 0; n < 50; n++) { const f = makeBurst(); assert.equal(f.filter((x) => x.best).length, 1); for (const x of f) assert.equal(x.best, x.eyes && !x.soft && !x.intruder && x.smile === 1); }
  assert.equal(Object.keys(FIXES).length, 8);
});
test('class, syllabus, terms and library point at things that exist', () => {
  const lessons = new Set(LESSON_LIST.map((l) => l.id)), routes = new Set([...Object.entries(PAGES).flatMap(([b, p]) => p.groups.flatMap(([, l]) => l.map((x) => `${b}/${x.id}`))), 'studio/edit']);
  for (const [, ls, tools] of WEEKS) { for (const l of ls) assert.ok(lessons.has(l), l); for (const t of tools) assert.ok(routes.has(t), t); }
  for (const [, , ls, tools] of SYLLABUS) { for (const l of ls) assert.ok(lessons.has(l), l); for (const t of tools) assert.ok(routes.has(t), t); }
  assert.equal(SYLLABUS.length, 12); assert.equal(COMPOSING.length, 25); assert.equal(LIGHT_TERMS.length, 25); assert.equal(weeksDone({ course: { 0: { done: true }, 1: { note: 'x' } } }), 1);
  const names = new Set(RESOURCES.map((r) => r[0])); for (const k of Object.keys(CHECKED)) assert.ok(names.has(k), k);
  for (const [n, , u] of RESOURCES) assert.ok(u === '' || (u.startsWith('https://') && !/utm_|images\.openai/.test(u)), n);
  for (const [, list] of ELSEWHERE) for (const [n, u] of list) assert.ok(u.startsWith('https://'), n);
  assert.ok(filterResources('strobist').length); assert.ok(filterResources('', 'Lighting').length > 5); assert.equal(filterResources('zzzz').length, 0);
});
test('camera data explanation, practice pairs and sun bearing', () => {
  assert.equal(explainExif(null).length, 0); assert.deepEqual(explainExif({ shutter: 1 / 1000, aperture: 2, iso: 6400, focal: 85 }).map((r) => r.value), ['1/1000 s', 'f/2', '6400', '85 mm']);
  assert.equal(pairs([{ tag: 'Street', id: 1 }, { tag: '', id: 2 }, { tag: 'Street', id: 3 }])[0][2].id, 3); assert.equal(pairs([{ tag: 'Night' }]).length, 0);
  const morning = sunPosition(new Date(Date.UTC(2026, 11, 1, 0, 0)), 1.35, 103.82), evening = sunPosition(new Date(Date.UTC(2026, 11, 1, 10, 0)), 1.35, 103.82);
  assert.ok(morning.azimuth > 90 && morning.azimuth < 135, String(morning.azimuth)); assert.ok(evening.azimuth > 225 && evening.azimuth < 270, String(evening.azimuth));
});

// ---- curriculum: the mapping is checked against what really exists
import * as CU from '../js/curriculum.js';
import { findTool } from '../js/hub.js';
const textOf = (id) => JSON.stringify(LESSON_LIST.find((l) => l.id === id)?.ex || '');
test('twelve modules, each with real lessons, tools, practical work and a test', () => {
  assert.equal(CU.MODULES.length, 12);
  for (const m of CU.MODULES) {
    assert.ok(m.lessons.length >= 3, m.id);
    assert.ok(CU.testPool(m).length >= CU.TEST_SIZE, `${m.id} needs ${CU.TEST_SIZE} test questions`);
    assert.ok(m.topics.length >= 4, m.id);
    for (const id of m.lessons) assert.ok(LESSON_LIST.find((l) => l.id === id), `${m.id} lesson ${id}`);
    for (const h of [...m.experiment, ...m.practise, ...m.reference]) assert.ok(findTool(h), `${m.id} tool ${h}`);
    const ids = CU.assignmentIds(m); assert.ok(CU.hasTask(m) !== ids.length > 0, `${m.id} has one kind of practical`);
    for (const u of ids) assert.ok(CU.ASSIGN[u], `${m.id} assignment ${u}`);
    assert.ok(m.reflect.length > 10);
  }
});
test('every topic a module claims is really taught in the lesson it names', () => {
  for (const m of CU.MODULES) for (const [name, id, re] of m.topics) assert.ok(re.test(textOf(id)), `${m.id}: "${name}" not found in ${id}`);
});
test('every lesson belongs to a module and no lesson id repeats', () => {
  const placed = new Set(CU.MODULES.flatMap((m) => m.lessons));
  for (const l of LESSON_LIST) assert.ok(placed.has(l.id), `${l.id} is in no module`);
  assert.equal(LESSON_LIST.length, 51);
});
test('new curriculum lessons are real: enough questions, answers among the options, no empty text', () => {
  for (const l of LESSON_LIST.filter((x) => x.unit.extra)) {
    assert.ok(l.ex.filter((e) => e.t !== 'info').length >= 5, `${l.id} is thin`);
    for (const e of l.ex) {
      if (e.t === 'mc') { assert.ok(e.a && e.wrong.length >= 2 && !e.wrong.includes(e.a) && e.why, `${l.id} ${e.q}`); }
      if (e.t === 'tf') assert.equal(typeof e.a, 'boolean');
      if (e.t === 'match') assert.ok(e.pairs.length >= 3);
      if (e.t === 'order') assert.ok(e.items.length >= 3);
      if (e.t === 'info') assert.ok(e.text.length > 60);
    }
  }
});
test('every tool is connected to the course or is a workspace page', () => {
  const lost = [];
  for (const [base, p] of Object.entries(PAGES)) for (const [, list] of p.groups) for (const x of list) if (base !== 'space' && !['create', 'know', 'explore'].includes(base) && !CU.connections(`${base}/${x.id}`, x.lessons || []).length) lost.push(`${base}/${x.id}`);
  assert.deepEqual(lost, []);
});
test('progress is worked out from what was done, and the three kinds stay separate', () => {
  const s = S.fresh(), m = CU.byN(1), now = Date.now();
  assert.equal(CU.next(s).href, 'lesson/u1l1');
  assert.equal(CU.progress(s, m).complete, false);
  for (const id of m.lessons) s.done[id] = true;
  let p = CU.progress(s, m); assert.ok(p.learned); assert.equal(p.complete, false); assert.equal(p.practicalDone, false);
  assert.equal(CU.next(s).kind, 'experiment');
  CU.cur(s).tried['explore/focal'] = now; assert.equal(CU.next(s).kind, 'create');
  s.work = { u1: { passed: true } }; assert.equal(CU.progress(s, m).practicalDone, false, 'both assignments are needed');
  s.work.u5 = { passed: true }; assert.ok(CU.progress(s, m).practicalDone); assert.equal(CU.next(s).kind, 'assess');
  CU.recordTest(s, m, 5, 10); assert.equal(CU.progress(s, m).test.passed, false);
  CU.recordTest(s, m, 8, 10); assert.ok(CU.progress(s, m).test.passed); assert.equal(CU.next(s).kind, 'reflect');
  CU.recordTest(s, m, 2, 10); assert.ok(CU.progress(s, m).test.passed, 'a worse retake does not undo a pass');
  CU.cur(s).reflect.m1 = { text: 'It was the focus.', at: now }; assert.ok(CU.progress(s, m).complete);
  assert.equal(CU.next(s).m.n, 2);
});
test('testing out needs a higher score and does not skip the practical work', () => {
  const s = S.fresh(), m = CU.byN(2);
  CU.recordTest(s, m, 8, 10, { testOut: true }); let p = CU.progress(s, m);
  assert.equal(p.test.testedOut, false); assert.ok(p.test.passed);
  CU.recordTest(s, m, 9, 10, { testOut: true }); p = CU.progress(s, m);
  assert.ok(p.test.testedOut && p.learned && p.knowledge === 1);
  assert.equal(p.practicalDone, false); assert.equal(p.complete, false);
});
test('the route changes the order of recommendation, not what is open', () => {
  const s = S.fresh(); CU.cur(s).path = 'technical';
  assert.deepEqual(CU.pathOrder(s).map((m) => m.n).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const m of CU.pathOrder(s).slice(0, 3)) for (const id of m.lessons) s.done[id] = true;
  for (const m of CU.pathOrder(s).slice(0, 3)) { CU.cur(s).tried[m.experiment[0]] = 1; CU.cur(s).practical[m.id] = { at: 1 }; for (const u of CU.assignmentIds(m)) s.work[u] = { passed: true }; CU.recordTest(s, m, 9, 10); CU.cur(s).reflect[m.id] = { text: 'ok, done well' }; }
  assert.equal(CU.next(s).m.n, 10, 'technical route goes to advanced science after focus');
});
test('after a lesson the learner always has a next step', () => {
  const s = S.fresh();
  assert.equal(CU.afterLesson(s, 'u2l1').href.startsWith('lesson/'), true);
  for (const l of LESSON_LIST) s.done[l.id] = true;
  const step = CU.afterLesson(s, 'm3b'); assert.ok(step && step.href, 'something follows even when all lessons are done');
});
test('tools list the modules they belong to', () => {
  const c = CU.connections('explore/shutter', ['u2l2', 'u6l2']); const ns = c.map((x) => x.m.n);
  assert.ok(ns.includes(2) && ns.includes(6));
  assert.deepEqual(CU.connections('space/hq', []), []);
});
test('placement suggests the first module a learner missed', () => {
  assert.equal(CU.placement({ 1: true, 2: true, 3: false }).start.n, 3);
  assert.equal(CU.placement(Object.fromEntries(CU.MODULES.map((m) => [m.n, true]))).start.n, 12);
});
test('no two questions share the same wording, so each can be identified', () => {
  const seen = new Map();
  for (const l of LESSON_LIST) for (const e of l.ex) { if (e.t === 'info') continue; assert.ok(!seen.has(e.q), `"${e.q}" is in ${seen.get(e.q)} and ${l.id}`); seen.set(e.q, l.id); }
});

/* ---- anonymous usage counts ---- */
import * as USAGE from '../js/usage.js';
test('usage snapshot sends only five clamped counts and no personal data', () => {
  const state = { done: { u1l1: true, u1l2: true }, cur: { tests: { m1: { passed: true }, m2: { passed: false } }, practical: { m1: { ok: 1 } }, reflect: { m1: 'my private words' } }, prefs: { name: 'Alice' }, notes: 'secret' };
  const s = USAGE.snapshot(state);
  assert.deepEqual(Object.keys(s).sort(), ['p_lessons', 'p_modules', 'p_reflections', 'p_tasks']);
  assert.deepEqual(s, { p_lessons: 2, p_modules: 1, p_tasks: 1, p_reflections: 1 });
  assert.ok(!JSON.stringify(s).includes('Alice') && !JSON.stringify(s).includes('secret') && !JSON.stringify(s).includes('private'));
  assert.deepEqual(USAGE.snapshot({}), { p_lessons: 0, p_modules: 0, p_tasks: 0, p_reflections: 0 });
});
test('usage is off until chosen, and nothing is sent when off', () => {
  const state = { done: { u1l1: true } }, sent = [];
  assert.ok(USAGE.undecided(state)); assert.equal(USAGE.report(state, { send: (a) => sent.push(a) }), false);
  USAGE.choose(state, false); assert.equal(USAGE.report(state, { send: (a) => sent.push(a) }), false); assert.equal(sent.length, 0);
  USAGE.choose(state, true); assert.ok(state.usage.id);
});
test('usage reports at most once a day unless the counts change, and forgets the id when turned off', () => {
  const state = { done: { u1l1: true } }, sent = [], send = (a) => sent.push(a), t = Date.UTC(2026, 11, 2, 5);
  USAGE.choose(state, true);
  assert.equal(USAGE.report(state, { now: t, send }), true);
  assert.equal(USAGE.report(state, { now: t + 3600e3, send }), false);
  state.done.u1l2 = true; assert.equal(USAGE.report(state, { now: t + 7200e3, send }), true);
  assert.equal(USAGE.report(state, { now: t + 86400e3, send }), true);
  assert.deepEqual(Object.keys(sent[0]).sort(), ['p_device', 'p_lessons', 'p_modules', 'p_reflections', 'p_tasks']);
  USAGE.choose(state, false); assert.ok(!state.usage.id);
});
test('usage summary page renders totals and handles an empty database', () => {
  const html = USAGE.summaryHtml({ total: 3, today: 1, week: 2, month: 3, new_week: 2, returning: 1, started: 2, avg_lessons: 4.5, lessons_total: 14, modules_total: 1, tasks_total: 2, reflections_total: 1, by_lessons: { '0': 1, '1-5': 2 }, by_modules: { '0': 2, '1': 1 }, new_by_day: {} });
  assert.ok(html.includes('Devices counted') && html.includes('4.5') && html.includes('only people who said yes'));
  assert.ok(USAGE.summaryHtml({ total: 0, avg_lessons: 0 }).includes('Devices counted'));
});
