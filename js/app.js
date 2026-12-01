import { UNITS, ASSIGNMENTS, LESSON_LIST } from './content.js';
import * as S from './store.js';
import { play } from './lesson.js';
import { inspect, blocked } from './judge.js';
import { RUBRIC, makeSubmission, readSubmission, makeFeedback, readFeedback } from './review.js';
import * as A from './accounts.js';
import { loginView, dashboardView, galleryView, nextLesson } from './views.js';
import { cover, corners, lightCover } from './art.js';
import { $, h, esc, shuffle, download } from './util.js';

const storage = (() => { try { localStorage.getItem('x'); return localStorage; } catch { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: (k) => { delete m[k]; } }; } })();
const GUEST = { id: 'guest', name: 'Guest', role: 'learner' };
let user = null, state = S.fresh(), key = S.KEY;
function enter(who) {
  user = who; key = who.id === 'guest' ? S.KEY : A.progressKey(who.id); state = S.load(storage, key); inbox.length = 0;
  try { who.id === 'guest' ? sessionStorage.setItem('shutterpath.guest', '1') : sessionStorage.removeItem('shutterpath.guest'); } catch { /* private mode */ }
}
function leave() {
  A.signOut(storage); user = null; state = S.fresh(); inbox.length = 0;
  try { sessionStorage.removeItem('shutterpath.guest'); } catch { /* private mode */ }
  if (location.hash) location.hash = ''; else route();
}
const view = $('#view'), inbox = [];
const framed = window.self !== window.top; // embedded previews block file downloads
const persist = () => { if (!S.save(storage, state, key)) toast('Could not save: browser storage is full or blocked.'); };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3500); }
const unitById = (id) => UNITS.find((u) => u.id === id);
const exById = (qid) => { const [lid, n] = qid.split('#'), l = LESSON_LIST.find((x) => x.id === lid); return l?.ex[+n] && { ...l.ex[+n], qid }; };
const withIds = (l) => l.ex.map((e, n) => ({ ...e, qid: `${l.id}#${n}` }));

function header() {
  S.refill(state);
  $('#streak').textContent = S.streak(state); $('#xp').textContent = state.xp; $('#hearts').textContent = state.hearts;
  const page = location.hash.slice(1).split('/')[0];
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === page));
  $('[data-nav=instructor]').hidden = user?.role !== 'instructor';
  $('#avatar').textContent = (user?.name || '?').slice(0, 1).toUpperCase();
}

/* ---------------------------------------------------------------- path */
function path(focus) {
  const next = nextLesson(state);
  view.innerHTML = `<div class="head"><h1>The path</h1>${next ? `<a class="btn primary" href="#lesson/${next.l.id}">Continue</a>` : '<a class="btn primary" href="#review">Practise</a>'}</div>`;
  UNITS.forEach((u, i) => {
    const open = S.unitOpen(state, UNITS, i), nDone = u.lessons.filter((l) => state.done[l.id]).length;
    const sec = h(`<section class="unit" id="unit-${u.id}" style="--u:${u.colour}"><header class="${lightCover(i) ? 'on-light' : ''}">${cover(i, 'banner')}${corners}<span class="tag">Level ${i + 1}</span><h2>${esc(u.title)}</h2><p>${esc(u.blurb)} · ${nDone}/${u.lessons.length}</p>${!open ? `<a class="btn small" href="#test/${u.id}">Already know this? Test in</a>` : ''}</header><ol class="path"></ol></section>`);
    const list = $('.path', sec);
    u.lessons.forEach((l, j) => {
      const ok = S.lessonOpen(state, UNITS, i, j), done = !!state.done[l.id];
      list.append(h(`<li style="--x:${[0, 46, 70, 46, 0][j % 5]}px"><a class="node ${done ? 'done' : ok ? 'open' : 'locked'}" ${ok ? `href="#lesson/${l.id}"` : 'aria-disabled="true"'}><span>${done ? '✓' : j + 1}</span></a><span class="nlabel">${esc(l.title)}${ok ? '' : ' (locked)'}</span></li>`));
    });
    const wo = S.workOpen(state, u), passed = S.passedWork(state, u.id);
    list.append(h(`<li style="--x:${[0, 46, 70, 46, 0][u.lessons.length % 5]}px"><a class="node photo ${passed ? 'done' : wo ? 'open' : 'locked'}" ${wo ? `href="#assign/${u.id}"` : 'aria-disabled="true"'}><span>${passed ? '✓' : '◉'}</span></a><span class="nlabel"><b>Photo task:</b> ${esc(ASSIGNMENTS[u.id].title)}${wo ? '' : ' (finish the lessons first)'}</span></li>`));
    view.append(sec);
  });
  if (focus) document.getElementById(`unit-${focus}`)?.scrollIntoView();
}

/* -------------------------------------------------------------- lessons */
function results(title, lines, extra = '') {
  view.innerHTML = `<section class="card finish"><div class="burst" aria-hidden="true">◉</div><h1>${esc(title)}</h1>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}<div class="row">${extra}<a class="btn primary" href="#path">Back to the path</a></div></section>`;
  header();
}
function outOfHearts() {
  results('Out of hearts', ['One heart returns every 30 minutes.', 'Or earn one back now with a practice round.'], '<a class="btn" href="#review">Practise</a>');
}
function runLesson(id) {
  const l = LESSON_LIST.find((x) => x.id === id); if (!l) return go('path');
  const i = UNITS.indexOf(l.unit), j = l.unit.lessons.findIndex((x) => x.id === id);
  if (!S.lessonOpen(state, UNITS, i, j)) return go('path');
  S.refill(state); if (!state.hearts) return outOfHearts();
  play(view, withIds(l), {
    hearts: () => state.hearts, onQuit: () => go('path'), onEmpty: outOfHearts,
    onAnswer: (ex, ok) => { if (!ok) { S.loseHeart(state); S.missed(state, ex.qid); persist(); header(); } return state.hearts > 0; },
    onDone: ({ firstTry, total }) => {
      const again = !!state.done[id], xp = (again ? 5 : 10) + (firstTry === total ? 5 : 0);
      state.done[id] = true; S.addXp(state, xp); persist();
      const unitDone = l.unit.lessons.every((x) => state.done[x.id]);
      results('Lesson complete', [`+${xp} XP`, `${firstTry} of ${total} right first time`, `Streak: ${S.streak(state)} day${S.streak(state) === 1 ? '' : 's'}`], unitDone ? `<a class="btn" href="#assign/${l.unit.id}">Take the photo task</a>` : '');
    },
  });
}
function runReview() {
  let ids = S.dueReviews(state).filter(exById).slice(0, 8);
  const pool = LESSON_LIST.filter((l) => state.done[l.id]).flatMap(withIds).filter((e) => e.t !== 'info');
  const base = pool.length ? pool : withIds(LESSON_LIST[0]).filter((e) => e.t !== 'info');
  const set = [...ids.map(exById), ...shuffle(base.filter((e) => !ids.includes(e.qid)))].slice(0, Math.max(6, ids.length));
  const seen = new Set();
  play(view, shuffle(set), {
    onQuit: () => go('path'),
    onAnswer: (ex, ok) => { if (!seen.has(ex.qid)) { seen.add(ex.qid); if (ok) S.reviewed(state, ex.qid, true); else S.missed(state, ex.qid); persist(); } return true; },
    onDone: () => { S.addXp(state, 5); const had = state.hearts; state.hearts = Math.min(S.MAX_HEARTS, state.hearts + 1); persist(); results('Practice done', ['+5 XP', had < S.MAX_HEARTS ? 'You earned a heart back.' : 'Your hearts are full.']); },
  });
}
function runTest(uid) {
  const i = UNITS.findIndex((u) => u.id === uid); if (i < 0) return go('');
  if (S.unitOpen(state, UNITS, i)) return go('');
  // test out: questions from every level before this one
  const before = UNITS.slice(0, i), pool = before.flatMap((u) => u.lessons.flatMap(withIds)).filter((e) => ['mc', 'tf', 'order'].includes(e.t));
  const set = shuffle(pool).slice(0, 10); let wrong = 0; const seen = new Set();
  play(view, set, {
    onQuit: () => go('path'), onEmpty: () => results('Not this time', ['You can miss at most 2. Work through the path and try again.']),
    onAnswer: (ex, ok) => { if (!ok && !seen.has(ex.qid)) wrong++; seen.add(ex.qid); return wrong <= 2; },
    onDone: () => {
      for (const u of before) for (const l of u.lessons) state.done[l.id] = true;
      state.skipped[uid] = true; S.addXp(state, 20); persist(); results('Tested in', [`Level ${i + 1} is open. +20 XP`, 'Photo tasks from earlier levels are still there when you want them.']);
    },
  });
}

/* ---------------------------------------------------------- assignments */
function assignment(uid) {
  const u = unitById(uid), a = ASSIGNMENTS[uid]; if (!u || !a) return go('');
  if (!S.workOpen(state, u)) return go('');
  const saved = state.work[uid], draft = a.slots.map((s, n) => saved?.photos?.[n] || null);
  view.innerHTML = `<section class="assign"><a class="back" href="#path">← Path</a><span class="tag" style="--u:${u.colour}">Photo task</span><h1>${esc(a.title)}</h1><p>${esc(a.brief)}</p>
    <p class="muted">Photos are checked on this device and never uploaded. Checks are guides: camera data is often missing, and composition detection can be wrong.</p>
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
    persist(); results('Task submitted', [first ? '+30 XP' : 'Your new photos are saved.', framed ? 'Open the task again any time to swap photos.' : 'Want a person to look at it? Open the task again and save the file for your instructor.']);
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
  view.innerHTML = `<section class="assign"><a class="back" href="#">← Dashboard</a><h1>Instructor review</h1><p>Open the files your learners send you, score them, then send each feedback file back. Nothing leaves your device.</p>${framed ? '<p class="card">This preview cannot save files, so instructor review only works on the hosted copy of the app.</p>' : ''}<div class="row" ${framed ? 'hidden' : ''}><label class="btn primary">Open submissions<input type="file" id="subs" accept=".json" multiple hidden></label></div><div id="queue"></div></section>`;
  const draw = () => {
    const q = $('#queue'); q.innerHTML = inbox.length ? `<p class="muted">${inbox.length} in this session. They clear when you reload.</p>` : '';
    for (const sub of inbox) {
      const a = ASSIGNMENTS[sub.unit];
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

/* -------------------------------------------------------------- profile */
function profile() {
  const badges = [['First lesson', Object.keys(state.done).length >= 1], ['3-day streak', S.streak(state) >= 3], ['7-day streak', S.streak(state) >= 7], ['First photo task', UNITS.some((u) => S.passedWork(state, u.id))], ['100 XP', state.xp >= 100], ['Course complete', LESSON_LIST.every((l) => state.done[l.id]) && UNITS.every((u) => S.passedWork(state, u.id))]];
  view.innerHTML = `<section class="assign"><h1>${esc(user.name)}</h1><p class="muted">${user.role === 'instructor' ? 'Instructor' : 'Learner'} profile on this device</p><div class="card"><p><b>${Object.keys(state.done).length}</b> of ${LESSON_LIST.length} lessons · <b>${state.xp}</b> XP · <b>${S.streak(state)}</b>-day streak</p><label class="field">Daily goal<select id="goalsel">${[15, 30, 50].map((n) => `<option value="${n}" ${state.goal === n ? 'selected' : ''}>${n} XP</option>`).join('')}</select></label></div>
  <h2>Badges</h2><ul class="badges">${badges.map(([n, got]) => `<li class="${got ? 'got' : ''}">${got ? '★' : '☆'} ${n}</li>`).join('')}</ul>
  <div class="row"><a class="btn" href="#instructor">Instructor review</a><button class="btn" id="out">${user.id === 'guest' ? 'Create a profile or sign in' : 'Sign out'}</button><button class="btn danger" id="reset">Reset progress</button></div></section>`;
  $('#out').onclick = leave;
  $('#goalsel').onchange = (e) => { state.goal = +e.target.value; persist(); header(); };
  $('#reset').onclick = (e) => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Press again to erase everything'; return; }
    state = S.fresh(); persist(); go('');
  };
}

/* --------------------------------------------------------------- router */
const go = (hash) => { location.hash = hash; };
function route() {
  const [page, arg] = location.hash.slice(1).split('/');
  window.scrollTo(0, 0);
  document.body.classList.toggle('out', !user);
  document.body.classList.toggle('playing', !!user && ['lesson', 'review', 'test'].includes(page));
  document.body.dataset.page = page || 'home';
  if (!user) return loginView(view, storage, { onIn: (u) => { enter(u); route(); }, onGuest: () => { enter(GUEST); route(); } });
  header();
  const dash = () => dashboardView(view, { state, user, due: S.dueReviews(state).filter(exById).length });
  ({ lesson: () => runLesson(arg), review: runReview, test: () => runTest(arg), assign: () => assignment(arg), path: () => path(arg), gallery: () => galleryView(view, { state }), instructor, me: profile }[page] || dash)();
}
addEventListener('hashchange', route);
const remembered = A.currentUser(storage);
let guesting = false; try { guesting = !!sessionStorage.getItem('shutterpath.guest'); } catch { /* private mode */ }
if (remembered) enter(remembered); else if (guesting) enter(GUEST);
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
