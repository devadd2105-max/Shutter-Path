// Screens that only render. app.js passes in the state and handles routing.
import { UNITS, ASSIGNMENTS, LESSON_LIST } from './content.js';
import * as S from './store.js';
import * as A from './accounts.js';
import * as P from './personal.js';
import * as CU from './curriculum.js';
import { recCards } from './you.js';
import { plate, credits } from './photos.js';
import { FACTS, GUIDES, HISTORY, GLOSSARY, IDEAS, GENRES } from './library.js';
import { SENSORS, depthOfField, equivalent, shutterText } from './optics.js';
import { simulator, GOALS } from './sims.js';
import { DRILLS } from './tips.js';
import { ICONS } from './icons.js';
import { colourOfDay, PALETTES } from './colours.js';
import { SHEETS, MASTERS, GENRE_GROUPS, MIXED, EXAMPLES, ageAt, EDITING, CHECKLIST, masterOfDay } from './study.js';
import { THEME_PHOTOS, ERAS, TIMELINE, LEVELS, PROJECTS } from './galleries.js';
import { commonsSrc, commonsPage } from './daily.js';
import { photoLab, editor, composer, guesser, journal } from './tools.js';
import { ringRow, playDeck, wireDeck } from './dashboard.js';
import { storyCard, newsItem, fillLive } from './extras.js';
import { NEWS, NEWS_CHECKED } from './news.js';
import { $, h, esc } from './util.js';

const two = (n) => String(n).padStart(2, '0');
const kicker = (text) => `<p class="kicker">${text}</p>`;
const head = (k, title, lead = '') => `<header class="pagehead">${kicker(k)}<h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
const section = (title, body, link = '') => `<section class="block"><div class="blockhead"><h2>${title}</h2>${link}</div>${body}</section>`;
const more = (href, text) => `<a class="more" href="${href}">${text} ${ICONS.arrow}</a>`;
const subnav = (base, items, on) => `<nav class="subnav" aria-label="Sections">${items.map(([id, name]) => `<a href="#${base}/${id}" ${id === on ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`;
const photosOf = (state) => UNITS.flatMap((u) => (state.work[u.id]?.photos || []).filter(Boolean).map((p) => ({ ...p, unit: u })));
const colourCard = (c) => `<section class="panel colourday"><h2 class="label">Colour of the day</h2><p class="big">${c.name}</p>
  <ul class="swatches">${c.colours.map(([n, hex]) => `<li><i style="background:${hex}"></i><span>${n}</span><code>${hex}</code></li>`).join('')}</ul><p>${c.task}</p></section>`;
const progress = (done, total, label) => `<div class="progressline" role="img" aria-label="${label}: ${done} of ${total}"><i style="width:${total ? Math.min(100, done / total * 100) : 0}%"></i></div>`;

/* --------------------------------------------------------------- entry */
export function loginView(root, storage, { onIn, onGuest }) {
  const users = A.loadAccounts(storage).users;
  let mode = users.length ? 'in' : 'up';
  const draw = (error = '') => {
    root.innerHTML = `<div class="entry">
      <div class="coverpage">${plate('cover', 'fill')}<div class="covertext"><p class="kicker">Shutterpath · a photography course</p><h1>Learn to see before you shoot.</h1><blockquote class="motto"><p>Photography is just drawing with light.</p><footer>Devadarshan, founder</footer></blockquote><p>Seven chapters, a camera you can experiment with, photo assignments and a field library.</p><button class="btn accent" type="button" id="guest">Begin the journey ${ICONS.arrow}</button></div></div>
      <div class="entryside">
        <form class="authcard" novalidate><a href="#founder"><img class="biglogo" src="assets/logo.png" alt="Shutterpath, Frames by Deva: meet the founder" width="260" height="241"></a><div class="brandline"><b>Keep your own progress</b><button type="button" class="theme"></button></div>
          <div class="tabs" role="tablist"><button type="button" role="tab" data-m="in" aria-selected="${mode === 'in'}" ${users.length ? '' : 'disabled'}>Sign in</button><button type="button" role="tab" data-m="up" aria-selected="${mode === 'up'}">Create profile</button></div>
          ${mode === 'in'
    ? `<label class="field">Profile<select id="who">${users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}${u.role === 'instructor' ? ' (instructor)' : ''}</option>`).join('')}</select></label>`
    : `<label class="field">Your name<input id="name" maxlength="40" autocomplete="username"></label>
             <label class="field">I am<select id="role"><option value="learner">Learning photography</option><option value="instructor">Teaching it (instructor)</option></select></label>`}
          ${A.canHash() ? `<label class="field">Passcode${mode === 'up' ? ' (6 characters or more)' : ''}<input id="pass" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>` : '<p class="muted">Passcodes need an https address, so this profile will have none.</p>'}
          <p class="error" role="alert">${esc(error)}</p>
          <button class="btn primary wide" type="submit">${mode === 'in' ? 'Sign in' : 'Create profile'}</button>
          <p class="muted small">Profiles stay in this browser. They are not a secure online account, so do not reuse a real password. A forgotten passcode cannot be recovered.</p>
          ${mode === 'in' ? '<button type="button" class="link" id="forget">Delete this profile</button>' : ''}
        </form>
      </div></div>`;
    root.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; draw(); }; });
    $('#guest', root).onclick = onGuest;
    const del = $('#forget', root);
    if (del) del.onclick = () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Press again: this erases the profile and its photos'; return; }
      A.removeProfile(storage, $('#who', root).value); loginView(root, storage, { onIn, onGuest });
    };
    $('form', root).onsubmit = async (e) => {
      e.preventDefault(); const go = $('[type=submit]', root); go.disabled = true;
      const pass = $('#pass', root)?.value;
      try { onIn(mode === 'in' ? await A.signIn(storage, $('#who', root).value, pass) : await A.signUp(storage, { name: $('#name', root).value, role: $('#role', root).value, pass })); }
      catch (err) { const msg = err.name === 'QuotaExceededError' ? 'Browser storage is full.' : err.message; $('.error', root).textContent = msg; go.disabled = false; }
    };
  };
  draw();
}

/* ------------------------------------------------------- personalising */
function prefsForm(state, onSave) {
  const p = P.prefs(state);
  const opt = (v, now, text) => `<option value="${v}" ${v === now ? 'selected' : ''}>${text}</option>`;
  const el = h(`<form class="prefs">
    <label class="field">Experience<select name="level">${opt('new', p.level, 'New to photography')}${opt('some', p.level, 'I know the basics of cameras and exposure')}${opt('confident', p.level, 'Confident: start at lenses')}</select></label>
    <label class="field">I shoot with<select name="gear">${opt('phone', p.gear, 'A phone')}${opt('camera', p.gear, 'A camera with manual controls')}</select></label>
    <label class="field">Time each week<select name="minutes">${[[30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [180, '3 hours or more']].map(([v, t]) => opt(v, p.minutes, t)).join('')}</select></label>
    <fieldset><legend>What interests you</legend><div class="chips">${GENRES.map((g) => `<label class="pill"><input type="checkbox" name="genres" value="${g}" ${p.genres.includes(g) ? 'checked' : ''}><span>${g}</span></label>`).join('')}</div></fieldset>
    <button class="btn primary" type="submit">Save my plan</button></form>`);
  el.onsubmit = (e) => {
    e.preventDefault(); const f = new FormData(el);
    onSave({ level: f.get('level'), gear: f.get('gear'), minutes: +f.get('minutes'), genres: f.getAll('genres') });
  };
  return el;
}

/* ----------------------------------------------------------- dashboard */
export function todayView(root, { state, user, due, onPrefs, persist = () => {}, fact = Math.floor(Date.now() / S.DAY) % FACTS.length }) {
  const q = P.queue(state), next = q[0], p = P.prefs(state), step = CU.next(state);
  const done = LESSON_LIST.filter((l) => state.done[l.id]).length;
  const target = P.weekTarget(state), revisit = P.revisit(state).slice(0, 3);
  const task = UNITS.find((u) => u.lessons.every((l) => state.done[l.id]) && !S.passedWork(state, u.id)) || (next ? next.unit : UNITS[0]);
  const photos = photosOf(state).slice(-4).reverse(), tip = DRILLS[Math.floor(Date.now() / S.DAY) % DRILLS.length];
  const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const film = `<section class="panel"><h2 class="label">Chapters</h2><div class="film">${UNITS.map((u, i) => `<a href="#path/${u.id}" ${next?.unit.id === u.id ? 'aria-current="true"' : ''}>${plate(u.id, '', false)}<span>${two(i + 1)} · ${esc(u.title)}</span></a>`).join('')}</div></section>`;
  root.innerHTML = `<header class="hello"><p class="kicker">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${hello}, ${esc(user.name)}.</h1></header>
  <blockquote class="motto"><p>Photography is just drawing with light.</p><footer>Devadarshan, founder</footer></blockquote>
  <nav class="quick" aria-label="Quick start"><a class="btn primary" href="${step ? `#${step.href}` : '#review'}">${step ? (step.kind === 'lesson' ? (done ? 'Resume lesson' : 'Start first lesson') : 'Next step') : 'Practise'}</a><a class="btn" href="#journey">My Journey</a><a class="btn" href="#create/daily">Today’s challenge</a><a class="btn" href="#analyse/photo">Check a photo</a><a class="btn" href="#practise">Try a tool</a></nav>
  ${ringRow(state)(target)}
  ${state.prefs ? '' : `<section class="setup"><div>${kicker('Make it yours')}<h2>Four questions, then a plan built around you</h2></div><div id="setup"></div></section>`}
  <div class="desk">
    <div class="deskmain">
      <section class="feature">${plate(next ? next.unit.id : 'cover')}
        <div class="featuretext"><div>${kicker(step ? `Continue · Module ${two(step.m.n)} ${esc(step.m.title)}` : 'Course complete')}<h2>${step ? esc(step.label) : 'Keep your eye sharp'}</h2></div>
          <a class="btn primary" href="${step ? `#${step.href}` : '#review'}">${step ? (step.kind === 'lesson' ? (done ? 'Resume lesson' : 'Start first lesson') : 'Go') : 'Practise'} ${ICONS.arrow}</a></div></section>
    </div>
    <aside class="deskside">
      ${colourCard(colourOfDay())}
      <section class="panel"><h2 class="label">Fun fact · <span id="factcat">${FACTS[fact][0]}</span></h2><p class="factline" id="fact" aria-live="polite">${esc(FACTS[fact][1])}</p><div class="row"><button class="btn" type="button" id="nextfact">Another one</button>${more('#library/facts', 'All facts')}</div></section>
    </aside>
  </div>
  ${section('Recommended for you', recCards(state), more('#analyse', 'Your path'))}
  ${state.profile ? '' : '<p class="muted">Add your cameras, lenses and interests to sharpen these. <a href="#you">Set up your photographer profile</a></p>'}
  ${playDeck()}
  ${film}
  <div class="trio">
    <section class="panel"><h2 class="label">Develop your skills</h2>${UNITS.map((u) => { const n = u.lessons.filter((l) => state.done[l.id]).length; return `<div class="slider"><div><span>${esc(u.title)}</span><span>${n} / ${u.lessons.length}</span></div><i style="--p:${n / u.lessons.length * 100}%"></i></div>`; }).join('')}</section>
    <section class="panel"><h2 class="label">Shot of the day</h2><p class="big">${esc(tip[0])}</p><p>${esc(tip[1])}</p><p class="muted">${p.gear === 'phone' ? 'On a phone: tap to focus, then drag to brighten or darken.' : 'Try it once in aperture priority and once in shutter priority.'}</p></section>
    <section class="panel"><h2 class="label">Photographer to study</h2><p class="big">${masterOfDay()[0]}</p><p>${masterOfDay()[1]}</p><p class="muted">Try: ${masterOfDay()[2]}</p>${more('#library/masters', 'All photographers')}</section>
  </div>
  ${storyCard()}
  <div class="columns">
    ${section('Your plan this week', `<ol class="index">${q.slice(0, Math.min(4, target)).map((l, i) => `<li><a href="#lesson/${l.id}"><span class="num">${two(i + 1)}</span><span><b>${esc(l.title)}</b><small>${esc(l.unit.title)} · about ${P.LESSON_MINUTES} min</small></span>${ICONS.arrow}</a></li>`).join('') || '<li class="muted">Every lesson is done.</li>'}</ol>`, more('#me', 'Adjust plan'))}
    ${section('Worth revisiting', revisit.length ? `<ol class="index">${revisit.map((r) => `<li><a href="#review"><span class="num">${r.n}</span><span><b>${esc(r.lesson.title)}</b><small>question${r.n > 1 ? 's' : ''} you missed</small></span>${ICONS.arrow}</a></li>`).join('')}</ol>${due ? `<a class="btn" href="#review">Practise ${due} now</a>` : ''}` : '<p class="muted">Questions you miss will collect here, so you can come back to them.</p>')}
  </div>
  <div class="columns">
    ${section('Your next assignment', `<article class="assignmentcard">${plate(task.id)}<div>${kicker(esc(task.title))}<h3>${esc(ASSIGNMENTS[task.id].title)}</h3><p>${esc(ASSIGNMENTS[task.id].brief)}</p><a class="btn" href="#assign/${task.id}">Open assignment</a></div></article>`)}
    ${section('Project ideas for you', `<ul class="plain">${P.ideasFor(state).map((i) => `<li><b>${i[0]}</b><small>${i[1]}</small></li>`).join('')}</ul>`, more('#library/ideas', 'All ideas'))}
  </div>
  ${section('Your latest frames', photos.length ? `<div class="strip">${photos.map((x) => `<img src="${esc(x.img)}" alt="${esc(x.label)}">`).join('')}</div>` : '<p class="muted">Photos from your assignments will appear here.</p>', more('#gallery', 'Gallery'))}
  ${section('From the publications', `<div class="headlines">${NEWS.slice(0, 3).map((n) => newsItem(n, false)).join('')}</div><p class="muted">Checked ${new Date(`${NEWS_CHECKED}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.</p>`, more('#daily/news', 'All stories'))}
  ${section('Explore', `<div class="doors">${[['#path', 'Journey', 'Seven chapters from first shots to a portfolio'], ['#studio', 'Studio', 'Camera controls, challenges and calculators'], ['#library', 'Library', 'Field guides, glossary, history and fun facts']].map(([href, t, d]) => `<a href="${href}"><h3>${t}</h3><p>${d}</p>${ICONS.arrow}</a>`).join('')}</div>`)}
  ${user.role === 'instructor' ? section('Instructor desk', '<p>Open your learners\' submission files, score them and send feedback back.</p><a class="btn" href="#instructor">Review submissions</a>') : ''}`;
  if (!state.prefs) $('#setup', root).append(prefsForm(state, onPrefs));
  wireDeck(root, { state, persist });
  let n = fact;
  $('#nextfact', root).onclick = () => { n = (n + 1) % FACTS.length; $('#factcat', root).textContent = FACTS[n][0]; $('#fact', root).textContent = FACTS[n][1]; };
}

/* ------------------------------------------------------------- journey */
export function journeyView(root, { state, focus }) {
  const next = P.queue(state)[0];
  root.innerHTML = `${head('The journey', 'Seven chapters', 'Read them in order, or open whatever you need today. Nothing is locked.')}
  <nav class="subnav" aria-label="Chapters">${UNITS.map((u, i) => `<button type="button" data-go="${u.id}">${two(i + 1)} ${esc(u.title)}</button>`).join('')}</nav>
  ${UNITS.map((u, i) => {
    const n = u.lessons.filter((l) => state.done[l.id]).length, passed = S.passedWork(state, u.id);
    return `<article class="chapter" id="unit-${u.id}">${plate(u.id)}
      <div class="chaptertext">${kicker(`Chapter ${two(i + 1)} · ${n} of ${u.lessons.length} done`)}<h2>${esc(u.title)}</h2><p class="muted">${esc(u.blurb)}</p>
      <ol class="index">${u.lessons.map((l, j) => `<li class="${state.done[l.id] ? 'done' : ''}"><a href="#lesson/${l.id}"><span class="num">${state.done[l.id] ? ICONS.check : `${i + 1}.${j + 1}`}</span><span><b>${esc(l.title)}</b><small>${state.done[l.id] ? 'Completed' : next?.id === l.id ? 'Up next for you' : `About ${P.LESSON_MINUTES} min`}</small></span>${ICONS.arrow}</a></li>`).join('')}
      <li class="task ${passed ? 'done' : ''}"><a href="#assign/${u.id}"><span class="num">${passed ? ICONS.check : ICONS.camera}</span><span><b>${esc(ASSIGNMENTS[u.id].title)}</b><small>Photo assignment</small></span>${ICONS.arrow}</a></li></ol></div></article>`;
  }).join('')}`;
  const jump = (id) => document.getElementById(`unit-${id}`)?.scrollIntoView();
  root.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => jump(b.dataset.go); });
  if (focus) jump(focus);
}

/* -------------------------------------------------------------- studio */
const CHALLENGES = { blurbg: 'Blur the background', deep: 'Keep everything sharp', freeze: 'Freeze the rider', motion: 'Show motion', clean: 'Keep it clean', wb: 'Fix the colour' };
export function studioView(root, { tab = 'playground', arg, state, persist }) {
  const tabs = [['playground', 'Playground'], ['challenges', 'Challenges'], ['lab', 'Photo lab'], ['edit', 'Editing'], ['crop', 'Composition'], ['guess', 'Guess the setting'], ['journal', 'Journal'], ['calculators', 'Calculators'], ['checklist', 'Before you shoot']];
  if (!tabs.some(([id]) => id === tab)) tab = 'playground';
  root.innerHTML = `${head('Studio', 'Try it yourself', 'Camera controls, tools for your own photos, a guessing game and a journal. The drawn scene is a teaching approximation, not a measurement.')}${subnav('studio', tabs, tab)}<div id="studio"></div>`;
  const box = $('#studio', root);
  const tool = { lab: photoLab, edit: editor, crop: composer, guess: guesser, journal }[tab];
  if (tool) tool(box, { state, persist });
  if (tab === 'playground') box.append(h('<div class="darkroom"></div>')), box.firstChild.append(simulator('free', () => {}));
  if (tab === 'challenges') {
    const id = GOALS[arg] ? arg : 'blurbg';
    box.innerHTML = `<div class="chips">${Object.entries(CHALLENGES).map(([k, t]) => `<a class="pill ${k === id ? 'on' : ''}" href="#studio/challenges/${k}"><span>${t}</span></a>`).join('')}</div><div class="darkroom"></div><p class="verdict" aria-live="polite"></p>`;
    $('.darkroom', box).append(simulator(id, (good) => { $('.verdict', box).textContent = good ? 'You have it. That setting meets the challenge.' : 'Not yet. Adjust the controls.'; }));
  }
  if (tab === 'checklist') {
    box.innerHTML = `<section class="assign"><p class="muted">Tick through this before you leave. It starts fresh each visit.</p><div class="card">${CHECKLIST.map((c) => `<label class="tick"><input type="checkbox"> ${c}</label>`).join('')}</div><p class="verdict" aria-live="polite">0 of ${CHECKLIST.length} ready</p></section>`;
    box.onchange = () => { const n = box.querySelectorAll('input:checked').length; $('.verdict', box).textContent = n === CHECKLIST.length ? 'All set. Go and shoot.' : `${n} of ${CHECKLIST.length} ready`; };
  }
  if (tab === 'calculators') {
    box.innerHTML = `<div class="columns">
      ${section('Depth of field', `<form class="calc" id="dof"><label class="field">Sensor<select name="sensor">${Object.keys(SENSORS).map((k) => `<option>${k}</option>`).join('')}</select></label><label class="field">Focal length (mm)<input name="focal" type="number" value="50" min="8" max="800"></label><label class="field">Aperture (f/)<input name="f" type="number" value="2.8" min="0.95" max="64" step="0.1"></label><label class="field">Subject distance (m)<input name="d" type="number" value="3" min="0.1" max="1000" step="0.1"></label></form><dl class="readout" aria-live="polite"></dl><p class="muted small">Thin-lens approximation. How sharp something looks also depends on viewing size.</p>`)}
      ${section('Same exposure, different look', `<form class="calc" id="eq"><label class="field">Aperture (f/)<select name="f">${[1.4, 2, 2.8, 4, 5.6, 8, 11, 16].map((f) => `<option ${f === 4 ? 'selected' : ''}>${f}</option>`).join('')}</select></label><label class="field">Shutter<select name="s">${[2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2, 1].map((s) => `<option value="${1 / s}" ${s === 250 ? 'selected' : ''}>${s === 1 ? '1 s' : `1/${s} s`}</option>`).join('')}</select></label></form><table class="table"><thead><tr><th>Aperture</th><th>Shutter</th></tr></thead><tbody></tbody></table><p class="muted small">ISO unchanged. Times are approximate to the nearest marked step.</p>`)}</div>`;
    const dof = $('#dof', box), eq = $('#eq', box);
    const m = (v) => (v === Infinity ? 'infinity' : `${v < 10 ? v.toFixed(2) : v.toFixed(1)} m`);
    const drawDof = () => {
      const d = new FormData(dof), focal = +d.get('focal'), f = +d.get('f'), dist = +d.get('d');
      if (!(focal > 0 && f > 0 && dist * 1000 > focal)) { $('.readout', box).innerHTML = '<dt>Check the numbers</dt><dd>The subject must be farther than the focal length.</dd>'; return; }
      const r = depthOfField(focal, f, dist, SENSORS[d.get('sensor')]);
      $('.readout', box).innerHTML = `<dt>Sharp from</dt><dd>${m(r.near)}</dd><dt>Sharp to</dt><dd>${m(r.far)}</dd><dt>Hyperfocal distance</dt><dd>${m(r.hyperfocal)}</dd>`;
    };
    const drawEq = () => { const d = new FormData(eq); $('tbody', box).innerHTML = equivalent(+d.get('f'), +d.get('s')).map((r) => `<tr class="${r.f === +d.get('f') ? 'on' : ''}"><td>f/${r.f}</td><td>${shutterText(r.seconds)}</td></tr>`).join(''); };
    for (const [form, draw] of [[dof, drawDof], [eq, drawEq]]) { form.oninput = draw; form.onsubmit = (e) => e.preventDefault(); draw(); }
  }
}

/* ------------------------------------------------------------- library */
export function libraryView(root, { tab = 'guides', arg, state }) {
  const tabs = [['guides', 'Field guides'], ['sheets', 'Cheat sheets'], ['editing', 'Editing room'], ['masters', 'Photographers'], ['colour', 'Colour'], ['ideas', 'Project ideas'], ['glossary', 'Glossary'], ['history', 'History'], ['facts', 'Fun facts'], ['credits', 'Photo credits']];
  if (!tabs.some(([id]) => id === tab)) tab = 'guides';
  root.innerHTML = `${head('Library', 'Look it up', 'Short, practical reference to keep beside you while shooting.')}<p class="row libmore"><a class="more" href="#daily">Photo of the day</a><a class="more" href="#gallery">Gallery</a><a class="more" href="#know">Terms and playbooks</a><a class="more" href="#menu">Search everything</a></p>${subnav('library', tabs, tab)}<div id="lib"></div>`;
  const box = $('#lib', root);
  if (tab === 'guides') {
    const g = GUIDES.find((x) => x.id === arg);
    box.innerHTML = g
      ? `<article class="guide"><a class="back" href="#library/guides">All field guides</a>${plate(g.id === 'colour' ? 'cover' : g.photo, 'wideplate')}<h2>${g.title}</h2><p class="lead">${g.intro}</p><dl class="entries">${g.items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></article>`
      : `<div class="shelf">${GUIDES.map((x) => `<a href="#library/guides/${x.id}">${plate(x.photo, '', false)}<h3>${x.title}</h3><p>${x.intro}</p></a>`).join('')}</div>`;
  }
  if (tab === 'sheets') box.innerHTML = sheetsPage();
  if (tab === 'editing') box.innerHTML = `<p class="lead">A calm order for a basic edit in Lightroom or similar.</p><ol class="index">${EDITING.map(([t, d], i) => `<li><div><span class="num">${two(i + 1)}</span><span><b>${t}</b><small>${d}</small></span></div></li>`).join('')}</ol>`;
  if (tab === 'masters') box.innerHTML = mastersPage();
  if (tab === 'colour') { box.innerHTML = coloursPage(); box.querySelectorAll('[data-theme-name]').forEach((btn) => { btn.onclick = () => openTheme(box, btn.dataset.themeName); }); }
  if (tab === 'ideas') box.innerHTML = ideasPage(state);
  if (tab === 'glossary') {
    box.innerHTML = '<label class="field">Search the glossary<input id="term" type="search" autocomplete="off"></label><p class="muted" id="count" aria-live="polite"></p><dl class="entries"></dl>';
    const draw = () => {
      const s = $('#term', box).value.trim().toLowerCase(), hit = GLOSSARY.filter(([t, d]) => `${t} ${d}`.toLowerCase().includes(s)).sort((a, b) => a[0].localeCompare(b[0]));
      $('.entries', box).innerHTML = hit.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');
      $('#count', box).textContent = hit.length ? `${hit.length} term${hit.length > 1 ? 's' : ''}` : 'No term matches that.';
    };
    $('#term', box).oninput = draw; draw();
  }
  if (tab === 'history') box.innerHTML = historyPage();
  if (tab === 'facts') box.innerHTML = `<div class="facts">${FACTS.map(([c, t]) => `<article>${kicker(c)}<p class="serif">${esc(t)}</p></article>`).join('')}</div>`;
  if (tab === 'credits') box.innerHTML = `<ul class="plain">${credits()}</ul>`;
}

const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const wiki = (page) => `https://en.wikipedia.org/wiki/${page}`;
function masterCard([name, known, tryThis, genre, born, died, work, year, file, reading]) {
  const [, genreName, colour] = GENRE_GROUPS.find((g) => g[0] === genre);
  const initials = name.split(' ').filter((w, i, a) => i === 0 || i === a.length - 1).map((w) => w[0]).join('');
  const title = `${work}${year ? `, ${year}` : ''}`, example = EXAMPLES[name];
  const [picture, alt, credit] = file ? [file, `${title}, by ${name}`, 'Their photograph · public domain']
    : [example[0], `Style example by ${example[1]}, not a photograph by ${name}`, `Style example, not by ${name}. Photo: ${example[1]}, ${example[2]}`];
  return `<article class="master panel" style="--g:${colour}">
    <header><span class="monogram" aria-hidden="true">${initials}</span><div><h3>${name}</h3><p class="muted">${born.slice(0, 4)}–${died.slice(0, 4)} · lived ${ageAt(born, died)} years</p></div></header>
    <span class="sr">Genre: ${genreName}</span>
    <figure class="work">${file ? '' : '<span class="tag">Style example</span>'}<img src="${esc(commonsSrc(picture, 640))}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('figure').classList.add('missing');this.remove()"><figcaption>${link(commonsPage(picture), esc(credit))}</figcaption></figure>
    <p class="label">Signature work</p><p class="worktitle">${title}</p>
    <p>${known}</p><p class="muted">Try: ${tryThis}</p>
    <p class="masterlinks">${example ? link(example[3], 'See their work') : ''}${reading !== name.replace(/ /g, '_') && !reading.includes('%') ? link(wiki(reading), 'About this photograph') : ''}${link(wiki(encodeURIComponent(name.replace(/ /g, '_'))), 'Biography on Wikipedia')}</p></article>`;
}
const mastersPage = () => `<ul class="legend" aria-label="Outline colours">${GENRE_GROUPS.map(([, name, colour]) => `<li><i style="background:${colour}"></i>${name}</li>`).join('')}</ul>
  <p class="muted">The outline colour shows the genre each is best known for. “Style example” pictures are by other people.</p>
  <div class="masters">${MIXED.map((n) => masterCard(MASTERS.find((m) => m[0] === n))).join('')}</div>`;

/* ------------------------------------------------------------- gallery */
export function galleryView(root, { state }) {
  const photos = photosOf(state);
  root.innerHTML = `${head('Gallery', 'Your frames', photos.length ? 'Every photo from your assignments. Select one to see it larger.' : 'Nothing here yet. Your assignment photos will appear here.')}<div class="contact"></div>${photos.length ? '' : '<a class="btn primary" href="#path">Find an assignment</a>'}<dialog class="light"><img alt=""><p></p><form method="dialog"><button class="btn">Close</button></form></dialog>`;
  const dlg = $('dialog', root);
  photos.forEach((p, i) => {
    const b = h(`<button class="frame"><img src="${esc(p.img)}" alt="${esc(p.label)}"><span class="mono">${two(i + 1)} · ${esc(p.unit.title)} · ${esc(p.label)}</span></button>`);
    b.onclick = () => { $('img', dlg).src = p.img; $('img', dlg).alt = p.label; $('p', dlg).textContent = [p.label, p.settings].filter(Boolean).join(' · '); dlg.showModal(); };
    $('.contact', root).append(b);
  });
}

/* ------------------------------------------------------------- profile */
export function profileView(root, { state, user, onPrefs, onLeave, onReset }) {
  const done = LESSON_LIST.filter((l) => state.done[l.id]).length;
  root.innerHTML = `${head(`${user.role === 'instructor' ? 'Instructor' : 'Learner'} profile on this device`, esc(user.name), `${done} of ${LESSON_LIST.length} lessons complete.`)}
  <div class="columns">${section('Your plan', '<div id="setup"></div>')}
  ${section('Chapter progress', `<ul class="plain">${UNITS.map((u) => { const n = u.lessons.filter((l) => state.done[l.id]).length; return `<li><b>${esc(u.title)}</b><small>${n} of ${u.lessons.length} lessons${S.passedWork(state, u.id) ? ' · assignment done' : ''}</small>${progress(n, u.lessons.length, u.title)}</li>`; }).join('')}</ul>`)}</div>
  <div class="row"><a class="btn primary" href="#you">Photographer profile</a><a class="btn" href="#you/privacy">Privacy and data</a><a class="btn" href="#instructor">Instructor review</a><button class="btn" id="out">${user.id === 'guest' ? 'Create a profile or sign in' : 'Sign out'}</button><button class="btn danger" id="reset">Reset progress</button></div>`;
  $('#setup', root).append(prefsForm(state, onPrefs));
  $('#out', root).onclick = onLeave;
  $('#reset', root).onclick = (e) => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Press again to erase everything'; return; }
    onReset();
  };
}

const credit = (file, author, licence, lead = 'Photo') => `<a href="${commonsPage(file)}" target="_blank" rel="noopener">${lead}: ${esc(author)} · ${licence}</a>`;
const picture = (file, alt, width = 500) => `<img src="${commonsSrc(file, width)}" alt="${esc(alt)}" loading="lazy" onerror="this.closest('.shot').classList.add('missing')">`;

const coloursPage = () => `<p class="muted">Every palette in the colour of the day rotation, with model photographs from Wikimedia Commons.</p><div class="themes">${PALETTES.map((p) => {
  const shots = THEME_PHOTOS[p.name];
  return `<article class="panel palette" style="--g:${p.colours[1][1]}"><h2>${p.name}</h2>
    <ul class="swatches">${p.colours.map(([n, hex]) => `<li><i style="background:${hex}"></i><span>${n}</span><code>${hex}</code></li>`).join('')}</ul>
    <div class="pair">${shots.slice(0, 2).map(([f, a, l]) => `<figure><div class="shot">${picture(f, `${p.name} model photograph`)}</div><figcaption>${credit(f, a, l)}</figcaption></figure>`).join('')}</div>
    <p>${p.task}</p>
    <button class="btn" type="button" data-theme-name="${esc(p.name)}">See ${shots.length} photos</button></article>`;
}).join('')}</div>`;

function openTheme(box, name) {
  const dialog = h(`<dialog class="light themeview" aria-label="${esc(name)} photographs"><div class="themehead"><h2>${esc(name)}</h2><button class="btn" type="button">Close</button></div>
    <div class="themegrid">${THEME_PHOTOS[name].map(([f, a, l], i) => `<figure><div class="shot">${picture(f, `${name} model photograph ${i + 1}`, 960)}</div><figcaption>${credit(f, a, l)}</figcaption></figure>`).join('')}</div></dialog>`);
  box.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
}

const historyPage = () => `<ul class="legend" aria-label="Timeline colours">${Object.values(ERAS).map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join('')}</ul>
  <ol class="timeline">${TIMELINE.map(([year, title, what, extra, era, file, author, licence, note]) => `<li style="--g:${ERAS[era][1]}">
    <span class="year">${year}</span>
    <article class="event"><span class="era">${ERAS[era][0]}</span><h2>${title}</h2>
      ${file ? `<figure><div class="shot">${picture(file, note, 960)}</div><figcaption>${note}. ${credit(file, author, licence, 'Credit')}</figcaption></figure>` : '<div class="pixels" role="img" aria-label="A drawing of large square pixels"><b>0.01</b><span>megapixels</span></div>'}
      <p>${what}</p><p class="aside">${extra}</p></article></li>`).join('')}</ol>`;

function ideasPage(state) {
  const mine = P.prefs(state).genres;
  return `<p class="muted">Sixteen small projects, easiest first. Read the steps, then go and shoot. Photographs show the idea and come from Wikimedia Commons.</p>${LEVELS.map(([level, name, colour]) => `
    <section class="level" style="--g:${colour}"><h2><span class="stars" aria-hidden="true">${'●'.repeat(level)}${'○'.repeat(3 - level)}</span> ${name}</h2><div class="projects">${IDEAS.filter(([t]) => PROJECTS[t][0] === level).map(([title, chapter, genre]) => {
      const [, file, author, licence, steps] = PROJECTS[title];
      return `<article class="project"><figure><div class="shot">${picture(file, `Model photograph for ${title}`)}</div><figcaption>${credit(file, author, licence)}</figcaption></figure>
        <div class="body"><h3>${title}</h3><p class="muted">${chapter}${genre === 'any' ? '' : ` · ${genre}`}${mine.includes(genre) ? ' · <b>matches your interests</b>' : ''}</p>
        <ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></div></article>`;
    }).join('')}</div></section>`).join('')}`;
}

const SHEET_COLOURS = ['#c06c9d', '#8b90d6', '#d25555', '#5f9e7a', '#e0743a', '#c9953f', '#b0563c', '#3f9c9c', '#4f93c4', '#6c6fd1', '#a8569c', '#b88a2e'];
const PDFS = [['all', 'Everything, in one file'], ['scenes', 'Scene settings'], ['exposure', 'Exposure triangle'], ['composition', 'Composition and light'], ['editing', 'Editing order and checklist']];
const sheetsPage = () => `<section class="panel downloads"><h2>Printable PDF cheat sheets</h2><p>Save them to your phone or print one for your camera bag.</p><ul>${PDFS.map(([id, name]) => `<li><a class="btn" href="assets/cheatsheet-${id}.pdf" download>${name} (PDF)</a></li>`).join('')}</ul></section>
  <p class="muted">Places to start, then adjust to the light in front of you.</p><div class="sheets cheats">${SHEETS.map(([n, a, s, i, t], k) => `<article class="panel" style="--g:${SHEET_COLOURS[k]}"><h2>${n}</h2><dl><div><dt>Aperture</dt><dd>${a}</dd></div><div><dt>Shutter</dt><dd>${s}</dd></div><div><dt>ISO</dt><dd>${i}</dd></div></dl><p>${t}</p></article>`).join('')}</div>`;
