import { UNITS, ASSIGNMENTS, LESSON_LIST } from './content.js';
import * as S from './store.js';
import { play } from './lesson.js';
import { inspect, blocked } from './judge.js';
import { RUBRIC, makeSubmission, readSubmission, makeFeedback, readFeedback } from './review.js';
import * as A from './accounts.js';
import { loginView, todayView, journeyView, studioView, libraryView, galleryView, profileView } from './views.js';
import { queue } from './personal.js';
import { founderView } from './founder.js';
import { hubView, menuView, universeView, practiseView, findTool } from './hub.js';
import * as CU from './curriculum.js';
import { academyView, moduleView } from './journey.js';
import { youView, analyseHub } from './you.js';
import * as E from './engine.js';
import { applyAccess } from './space.js';
import { dueSoon } from './hq.js';
import * as C from './cloud.js';
import * as U from './usage.js';
import { dailyView, streakView, inboxView } from './extras.js';
import { notices, unread } from './notify.js';
import { $, h, esc, shuffle, download } from './util.js';

const storage = (() => { try { localStorage.getItem('x'); return localStorage; } catch { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: (k) => { delete m[k]; } }; } })();
const GUEST = { id: 'guest', name: 'Guest', role: 'learner' };
let user = null, state = S.fresh(), key = S.KEY;
function enter(who) {
  user = who; key = who.id === 'guest' ? S.KEY : A.progressKey(who.id); state = S.load(storage, key); inbox.length = 0; C.use(key);
  if (U.report(state)) S.save(storage, state, key);
  try { who.id === 'guest' ? sessionStorage.setItem('shutterpath.guest', '1') : sessionStorage.removeItem('shutterpath.guest'); } catch { /* private mode */ }
}
function leave() {
  C.forget(); A.signOut(storage); user = null; state = S.fresh(); inbox.length = 0;
  try { sessionStorage.removeItem('shutterpath.guest'); } catch { /* private mode */ }
  if (location.hash) location.hash = ''; else route();
}
const view = $('#view'), inbox = [];
const framed = window.self !== window.top; // embedded previews block file downloads
const persist = () => { U.report(state); if (!S.save(storage, state, key)) toast('Could not save: browser storage is full or blocked.'); C.changed(state, toast); };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3500); }
const unitById = (id) => UNITS.find((u) => u.id === id) || (CU.MODULE_ASSIGNMENTS[id] && { id, title: CU.byId(id).title, module: CU.byId(id) });
const ASSIGN = CU.ASSIGN;
const exById = (qid) => { const [lid, n] = qid.split('#'), l = LESSON_LIST.find((x) => x.id === lid); return l?.ex[+n] && { ...l.ex[+n], qid }; };
const withIds = (l) => l.ex.map((e, n) => ({ ...e, qid: `${l.id}#${n}` }));

function header() {
  const page = location.hash.slice(1).split('/')[0], TAB = { stats: 'me', path: 'path', journey: 'path', module: 'path', lesson: 'path', assign: 'path', review: 'path', unit: 'path', explore: 'practise', create: 'practise', edit: 'practise', analyse: 'practise', studio: 'practise', universe: 'practise', practise: 'practise', library: 'library', daily: 'library', gallery: 'library', know: 'library', menu: 'library', me: 'me', you: 'me', space: 'me', work: 'me', streak: 'me', inbox: 'me' };
  const tab = page in TAB ? TAB[page] : page;
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === tab));
  $('[data-nav=instructor]').hidden = user?.role !== 'instructor';
  $('#avatar').textContent = (user?.name || '?').slice(0, 1).toUpperCase();
  for (const id of ['#streakchip', '#bell', '#avatar']) $(id).hidden = !user;
  if (!user) return;
  const streak = S.streak(state), count = unread(state, notices(state, { due: dueCount() })).length;
  $('#streakchip b').textContent = streak;
  $('#streakchip').setAttribute('aria-label', `Streak: ${streak} day${streak === 1 ? '' : 's'}`);
  $('#streakchip').classList.toggle('lit', !!state.days[S.dayKey(Date.now())]);
  $('#badge').textContent = count; $('#badge').hidden = !count;
  $('#bell').setAttribute('aria-label', `Notifications: ${count} unread`);
}
const dueCount = () => S.dueReviews(state).filter(exById).length;

/* -------------------------------------------------------------- lessons */
function results(title, lines, extra = '') {
  view.innerHTML = `<section class="finish"><p class="kicker">Shutterpath</p><h1 class="serif">${esc(title)}</h1>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}<div class="row">${extra || '<a class="btn primary" href="#">Back to today</a>'}</div></section>`;
  header();
}
function runLesson(id) {
  const l = LESSON_LIST.find((x) => x.id === id); if (!l) return go('path');
  const mod = l.unit.extra ? CU.moduleOf(id)[0] : null, home = CU.moduleOf(id)[0];
  const here = home ? `Module ${home.n} · lesson ${home.lessons.indexOf(id) + 1} of ${home.lessons.length}` : '';
  const tools = (home?.experiment || []).slice(0, 2).map((h) => findTool(h)).filter(Boolean);
  const aside = home ? `${esc(here)}${tools.length ? ` · Try it (new tab): ${tools.map((t) => `<a href="#${t.href}" target="_blank" rel="noopener">${esc(t.name)}</a>`).join(' · ')}` : ''}` : '';
  play(view, withIds(l), {
    aside,
    title: `${mod ? `Module ${mod.n} · ` : `${l.unit.title} · `}${l.title}`, onQuit: () => go(mod ? `module/${mod.n}` : `path/${l.unit.id}`),
    onAnswer: (ex, ok) => { if (!ok) S.missed(state, ex.qid); E.record(state, E.skillOfLesson(ex.qid.split('#')[0]), ok); persist(); return true; },
    onDone: ({ firstTry, total }) => {
      state.done[id] = true; state.doneAt[id] = Date.now(); S.addXp(state, 10); persist();
      const step = CU.afterLesson(state, id), unitDone = !l.unit.extra && l.unit.lessons.every((x) => state.done[x.id]);
      results('Lesson complete', [`${firstTry} of ${total} right first time.`, ...(step ? [`Next: ${step.label}`, step.why] : ['You have finished every module.'])],
        `${step ? `<a class="btn primary" href="#${step.href}">${step.kind === 'lesson' ? 'Next lesson' : 'Continue'}</a>` : ''}<a class="btn" href="#${E.skillById(E.skillOfLesson(id)).tools[0]}">Try it in a simulator or tool</a><a class="btn" href="#create/missions">Shoot a mission</a>${unitDone ? `<a class="btn" href="#assign/${l.unit.id}">Take the photo assignment</a>` : ''}<a class="btn" href="#journey">My Journey</a>`);
    },
  });
}
/** A module test, or a test-out. Questions that need no picture, drawn from the module's own lessons. */
function runModuleTest(n, testOut) {
  const m = CU.byN(n); if (!m) return go('journey');
  const qs = shuffle(CU.testPool(m)).slice(0, CU.TEST_SIZE), seen = new Set();
  play(view, qs, {
    title: `${testOut ? 'Test out' : 'Module test'} · ${m.title}`, onQuit: () => go(`module/${m.n}`),
    onAnswer: (ex, ok) => { if (!seen.has(ex.qid)) { seen.add(ex.qid); if (!ok) S.missed(state, ex.qid); E.record(state, E.skillOfLesson(ex.qid.split('#')[0]), ok); persist(); } return true; },
    onDone: ({ firstTry, total }) => {
      const t = CU.recordTest(state, m, firstTry, total, { testOut }); persist();
      const score = Math.round(firstTry / total * 100), need = Math.round((testOut ? CU.TEST_OUT : CU.PASS) * 100), ok = score >= need;
      results(ok ? (testOut ? 'You tested out' : 'Module test passed') : 'Not yet', [`${firstTry} of ${total} right first time (${score}%). ${testOut ? 'Testing out needs' : 'Passing needs'} ${need}%.`, ok ? (testOut ? 'The knowledge for this module counts as shown. The practical work is still open.' : 'This counts towards your module.') : 'Questions you missed will come back in review. Study the lessons and try again when you are ready.'],
        `<a class="btn primary" href="#module/${m.n}">Back to the module</a>${ok ? '' : `<a class="btn" href="#lesson/${m.lessons[0]}">Review the lessons</a>`}<a class="btn" href="#journey">My Journey</a>`);
    },
  });
}
/** The placement check: one question per module. It suggests a start and changes nothing else. */
function runCheck() {
  const set = CU.diagnostic().map(({ m, q }) => ({ ...q, mn: m.n })), got = {}, seen = new Set();
  play(view, set, {
    title: 'Placement check', onQuit: () => go('journey'),
    onAnswer: (ex, ok) => { if (!seen.has(ex.qid)) { seen.add(ex.qid); got[ex.mn] = ok; } return true; },
    onDone: () => {
      const r = CU.placement(got), c = CU.cur(state); c.diag = { at: Date.now(), got, start: r.start.n }; persist();
      results('Your starting point', [`${r.score} of 12 right first time.`, `Suggested start: Module ${r.start.n}, ${r.start.title}.`, 'Nothing is locked. This is only a suggestion, and one question per module cannot measure much, so skip a module only by passing its test-out.'],
        `<a class="btn primary" href="#module/${r.start.n}">Open Module ${r.start.n}</a><a class="btn" href="#journey">My Journey</a>`);
    },
  });
}
function runReview() {
  const ids = S.dueReviews(state).filter(exById).slice(0, 8);
  const pool = LESSON_LIST.filter((l) => state.done[l.id]).flatMap(withIds).filter((e) => e.t !== 'info');
  const base = pool.length ? pool : withIds(LESSON_LIST[0]).filter((e) => e.t !== 'info');
  const set = [...ids.map(exById), ...shuffle(base.filter((e) => !ids.includes(e.qid)))].slice(0, Math.max(6, ids.length));
  const seen = new Set();
  play(view, shuffle(set), {
    title: 'Practice', onQuit: () => go(''),
    onAnswer: (ex, ok) => { if (!seen.has(ex.qid)) { seen.add(ex.qid); if (ok) S.reviewed(state, ex.qid, true); else S.missed(state, ex.qid); E.record(state, E.skillOfLesson(ex.qid.split('#')[0]), ok); persist(); } return true; },
    onDone: () => { S.addXp(state, 5); persist(); results('Practice done', ['Questions you got right will come back less often.']); },
  });
}

function runQuiz() {
  const { skills, questions } = E.quiz(state), seen = new Set();
  play(view, questions, {
    title: `Your quiz · ${skills.map((s) => E.skillById(s).name).join(', ')}`, onQuit: () => go('analyse'),
    onAnswer: (ex, ok) => { if (!seen.has(ex.qid)) { seen.add(ex.qid); if (!ok) S.missed(state, ex.qid); E.record(state, E.skillOfLesson(ex.qid.split('#')[0]), ok); persist(); } return true; },
    onDone: ({ firstTry, total }) => { S.addXp(state, 5); persist(); results('Quiz done', [`${firstTry} of ${total} right first time.`, 'Your path has been updated.'], '<a class="btn primary" href="#analyse">See your path</a>'); },
  });
}

/* ---------------------------------------------------------- assignments */
function assignment(uid) {
  const u = unitById(uid), a = ASSIGN[uid]; if (!u || !a) return go('');
  const saved = state.work[uid], draft = a.slots.map((s, n) => saved?.photos?.[n] || null);
  view.innerHTML = `<section class="assign"><a class="back" href="#${u.module ? `module/${u.module.n}` : `path/${uid}`}">${u.module ? 'Back to the module' : 'Back to the chapter'}</a><p class="kicker">Photo assignment · ${esc(u.title)}</p><h1>${esc(a.title)}</h1><p>${esc(a.brief)}</p>
    <p class="muted">Photos are checked on this device. Only a small copy is kept, and it leaves the device only if you use cloud save. Checks are guides: camera data is often missing, and composition detection can be wrong.</p>
    ${saved?.feedback ? feedbackHtml(saved.feedback) : ''}<div class="slots"></div>
    <fieldset class="card"><legend>Your own check</legend>${a.self.map((s, n) => `<label class="tick"><input type="checkbox" data-self="${n}" ${saved?.passed ? 'checked' : ''}> ${esc(s)}</label>`).join('')}
    <label class="field">Your name (only needed for an instructor)<input id="myname" maxlength="60" value="${esc(state.name || (user.id === 'guest' ? '' : user.name))}"></label><label class="field">What were you going for?<textarea id="note" maxlength="600">${esc(saved?.note || '')}</textarea></label></fieldset>
    <p id="why" class="muted" aria-live="polite"></p><div class="row"><button class="btn primary" id="submit">Submit</button>${framed ? '' : '<button class="btn" id="export">Save file for instructor</button>'}<label class="btn">Open instructor feedback<input type="file" id="fbfile" accept=".json" hidden></label></div></section>`;
  const slots = $('.slots', view);
  const drawSlot = (n) => {
    const s = a.slots[n], p = draft[n];
    const el = h(`<article class="card slot"><h3>${esc(s.label)}</h3>${p ? `<img src="${esc(p.img)}" alt="Your photo: ${esc(s.label)}">${p.settings ? `<p class="muted">${esc(p.settings)}</p>` : ''}<ul class="checks">${p.results.map((r) => `<li class="${r.status}"><b>${{ pass: '✓', fail: '✗', unknown: '?' }[r.status]} ${esc(r.label)}${r.req ? '' : ' (advice)'}</b> ${esc(r.note)}</li>`).join('')}</ul><p>${p.strength ? `<b>Working:</b> ${esc(p.strength)}. ` : ''}${p.tip ? `<b>Try fixing:</b> ${esc(p.tip)}.` : ''}</p>` : ''}<label class="btn">${p ? 'Replace photo' : 'Choose photo'}<input type="file" accept="image/*" hidden></label></article>`);
    $('input', el).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      $('label', el).firstChild.textContent = 'Checking…';
      try { draft[n] = { label: s.label, ...(await inspect(file, s)) }; } catch (err) { console.error(err); toast(/^That/.test(err.message) ? err.message : 'Could not open that photo. Try a JPEG or PNG.'); }
      slots.replaceChild(drawSlot(n), el); $('#why').textContent = '';
    };
    return el;
  };
  a.slots.forEach((_, n) => slots.append(drawSlot(n)));
  const gather = () => ({ photos: draft, note: $('#note').value, feedback: state.work[uid]?.feedback, id: state.work[uid]?.id });
  $('#submit').onclick = () => {
    const why = draft.some((p) => !p) ? (a.slots.length > 1 ? `Add all ${a.slots.length} photos first.` : 'Add your photo first.')
      : draft.some((p) => blocked(p.results)) ? 'A required check failed (marked ✗). Replace that photo.'
        : [...view.querySelectorAll('[data-self]')].some((c) => !c.checked) ? 'Tick every item in your own check, if it is true.' : '';
    if (why) { $('#why').textContent = why; return; }
    const first = !S.passedWork(state, uid);
    state.work[uid] = { ...gather(), passed: true };
    if (first) S.addXp(state, 30);
    persist(); results('Assignment submitted', [first ? 'Your photos are in your gallery.' : 'Your new photos are saved.', framed ? 'Open the task again any time to swap photos.' : 'Want a person to look at it? Open the task again and save the file for your instructor.']);
  };
  if (!framed) $('#export').onclick = () => {
    if (draft.some((p) => !p)) { $('#why').textContent = 'Add every photo before saving the file.'; return; }
    state.name = $('#myname').value.trim().slice(0, 60);
    if (!state.name) { $('#why').textContent = 'Type your name so your instructor knows whose work it is.'; $('#myname').focus(); return; }
    const sub = makeSubmission(state.name, uid, gather());
    state.work[uid] = { ...gather(), passed: S.passedWork(state, uid), id: sub.id }; persist();
    download(`shutterpath-${uid}-${(state.name || 'learner').replace(/[^\w-]+/g, '_')}.json`, JSON.stringify(sub));
  };
  $('#fbfile').onchange = async (e) => {
    try {
      const fb = readFeedback(await e.target.files[0].text());
      if (fb.unit !== uid) return toast('That feedback is for a different task.');
      if (state.work[uid]?.id && fb.id !== state.work[uid].id) toast('Note: this feedback is for an earlier version of your task.');
      state.work[uid] = { ...gather(), feedback: fb, passed: fb.verdict === 'pass' }; persist(); assignment(uid);
    } catch { toast('That is not a feedback file.'); }
  };
}
const feedbackHtml = (f) => `<div class="card fbcard ${f.verdict}"><b>${esc(f.reviewer)}: ${f.verdict === 'pass' ? 'Passed' : 'Try again'}</b><ul>${RUBRIC.map((r, i) => `<li>${r}: ${f.scores[i]}/4</li>`).join('')}</ul><p>${esc(f.comment)}</p></div>`;

/* ------------------------------------------------------------ instructor */
function instructor() {
  view.innerHTML = `<section class="assign"><a class="back" href="#">Back to today</a><h1>Instructor review</h1><p>Open the files your learners send you, score them, then send each feedback file back. Nothing leaves your device.</p>${framed ? '<p class="card">This preview cannot save files, so instructor review only works on the hosted copy of the app.</p>' : ''}<div class="row" ${framed ? 'hidden' : ''}><label class="btn primary">Open submissions<input type="file" id="subs" accept=".json" multiple hidden></label></div><div id="queue"></div></section>`;
  const draw = () => {
    const q = $('#queue'); q.innerHTML = inbox.length ? `<p class="muted">${inbox.length} in this session. They clear when you reload.</p>` : '';
    for (const sub of inbox) {
      const a = ASSIGN[sub.unit];
      const el = h(`<article class="card sub"><h2>${esc(sub.name)}</h2><p><b>${esc(a.title)}</b>. ${esc(a.brief)}</p>${sub.note ? `<p class="quote">“${esc(sub.note)}”</p>` : ''}<div class="grid">${sub.photos.map((p) => `<figure><img src="${esc(p.img)}" alt="${esc(p.label)}"><figcaption><b>${esc(p.label)}</b> ${esc(p.settings)}<br><span class="muted">Learner's automatic checks: ${esc(p.checks.join(', ') || 'none')}</span></figcaption></figure>`).join('')}</div>
      ${RUBRIC.map((r, i) => `<label class="field">${r}<select data-r="${i}">${[1, 2, 3, 4].map((n) => `<option ${n === 3 ? 'selected' : ''} value="${n}">${n} - ${['Not yet', 'Developing', 'Good', 'Excellent'][n - 1]}</option>`).join('')}</select></label>`).join('')}
      <label class="field">Comment: one strength, one next step<textarea maxlength="2000"></textarea></label><label class="field">Your name<input class="who" maxlength="60"></label><div class="row"><button class="btn primary" data-v="pass">Pass and save feedback</button><button class="btn" data-v="redo">Ask to try again</button></div></article>`);
      el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => {
        const fb = makeFeedback(sub, [...el.querySelectorAll('[data-r]')].map((s) => +s.value), $('textarea', el).value, b.dataset.v, $('.who', el).value);
        download(`feedback-${sub.unit}-${sub.name.replace(/[^\w-]+/g, '_')}.json`, JSON.stringify(fb)); toast('Feedback file saved. Send it to the learner.');
      }; });
      q.append(el);
    }
  };
  $('#subs').onchange = async (e) => {
    for (const f of e.target.files) {
      try { if (f.size > 25e6) throw new Error('too big'); const sub = readSubmission(await f.text()); const at = inbox.findIndex((x) => x.id === sub.id && x.name === sub.name); if (at < 0) inbox.push(sub); else inbox[at] = sub; }
      catch { toast(`${f.name} is not a submission file.`); }
    }
    draw();
  };
  draw();
}

/* --------------------------------------------------------------- router */
const go = (hash) => { location.hash = hash; };
function route() {
  const back = C.takeRedirect();
  if (back?.message) toast(back.message);
  if (C.recovering()) { document.body.classList.add('out'); return C.recoveryView(view, (said) => { route(); if (said) toast(said); }); }
  const [page, arg] = location.hash.slice(1).split('/');
  window.scrollTo(0, 0);
  document.body.classList.toggle('out', !user && page !== 'founder');
  document.body.classList.toggle('playing', !!user && ['lesson', 'review', 'quiz'].includes(page));
  document.body.dataset.page = page || 'home';
  if (!user) applyAccess({});
  if (page === 'founder') { header(); return founderView(view, { signedIn: !!user }); }
  if (!user) return loginView(view, storage, { onIn: (u) => { enter(u); route(); }, onGuest: () => { enter(GUEST); route(); } });
  header();
  applyAccess(state);
  const sub = location.hash.slice(1).split('/')[2];
  const onPrefs = (p) => { state.prefs = p; persist(); toast('Your plan is saved.'); route(); };
  const today = () => {
    todayView(view, { state, user, due: dueCount(), onPrefs, persist });
    if (U.undecided(state)) view.querySelector('.feature')?.before(U.consentCard(state, { persist }));
    const soon = dueSoon(state).slice(0, 3), last = (state.recent || []).find((r) => r.href !== 'space/hq' && /^[a-z]+(\/[a-z0-9]+){0,2}$/i.test(r.href));
    view.append(h(`<section class="block hqstrip"><div class="blockhead"><h2>Photographer HQ</h2><a class="more" href="#space/hq">Open</a></div><div class="row">${last ? `<a class="btn" href="#${last.href}">Continue: ${esc(last.title)}</a>` : ''}<a class="btn" href="#space/loop">Learning loop</a><a class="btn" href="#analyse/photo">Analyse a photo</a></div>${soon.length ? `<ul>${soon.map((d) => `<li>${esc(d.date)} · ${esc(d.text)}</li>`).join('')}</ul>` : ''}</section>`));
  };
  ({
    stats: () => U.statsView(view),
    lesson: () => runLesson(arg), review: runReview, assign: () => assignment(arg), instructor,
    path: () => journeyView(view, { state, focus: arg }),
    journey: () => (arg === 'check' ? runCheck() : academyView(view, { state, persist })),
    module: () => (sub === 'test' || sub === 'testout' ? runModuleTest(arg, sub === 'testout') : moduleView(view, { n: arg, sub, state, persist, find: findTool })), studio: () => studioView(view, { tab: arg, arg: sub, state, persist }),
    library: () => libraryView(view, { tab: arg, arg: sub, state }), gallery: () => galleryView(view, { state }),
    quiz: runQuiz, you: () => youView(view, { tab: arg, state, persist, toast }),
    analyse: () => analyseHub(view, { tab: arg, state, persist, toast }),
    explore: () => hubView(view, { base: 'explore', id: arg, state, persist }), create: () => hubView(view, { base: 'create', id: arg, state, persist }),
    edit: () => hubView(view, { base: 'edit', id: arg, state, persist }), work: () => hubView(view, { base: 'work', id: arg, state, persist }),
    know: () => hubView(view, { base: 'know', id: arg, state, persist }), space: () => hubView(view, { base: 'space', id: arg, state, persist }),
    menu: () => menuView(view, { area: arg, state }), practise: () => practiseView(view), universe: () => universeView(view, { state }),
    daily: () => { dailyView(view, { tab: arg, state, persist }); header(); },
    streak: () => streakView(view, { state }),
    inbox: () => { const draw = () => { inboxView(view, { state, due: dueCount(), persist, framed, toast, refresh: () => { draw(); header(); } }); }; draw(); },
    me: () => profileView(view, { state, user, onPrefs, onLeave: leave, onReset: () => { C.pause(); state = S.fresh(); persist(); go(''); } }),
  }[page] || today)();
}
addEventListener('hashchange', route);
addEventListener('keydown', (e) => { if (e.key === '/' && user && !e.target.closest?.('input, textarea, select')) { e.preventDefault(); go('menu'); setTimeout(() => $('#q')?.focus(), 50); } });
const remembered = A.currentUser(storage);
let guesting = false; try { guesting = !!sessionStorage.getItem('shutterpath.guest'); } catch { /* private mode */ }
if (remembered) enter(remembered); else if (guesting) enter(GUEST);
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
