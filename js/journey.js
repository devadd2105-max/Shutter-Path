// My Journey: the curriculum as the front door. Pages for the journey map, one module, its practical task and reflection.
import { LESSON_LIST } from './content.js';
import * as C from './curriculum.js';
import { esc, $ } from './util.js';

const two = (n) => String(n).padStart(2, '0');
const pct = (x) => `${Math.round(x * 100)}%`;
const head = (kicker, title, lead) => `<header class="pagehead"><p class="kicker">${kicker}</p><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
const lessonOf = (id) => LESSON_LIST.find((l) => l.id === id);

const dots = (state, m) => `<span class="dots" role="img" aria-label="${C.stages(state, m).map((s) => `${s.name} ${s.done ? 'done' : 'not done'}`).join(', ')}">${C.stages(state, m).map((s) => `<i class="${s.done ? 'on' : ''}"></i>`).join('')}</span>`;

function status(state, m, nextStep) {
  const p = C.progress(state, m);
  if (p.complete) return ['Complete', 'done'];
  if (nextStep?.m === m) return ['Up next', 'now'];
  if (p.lessonsDone || p.tried || p.test) return ['In progress', 'mid'];
  return ['Available', ''];
}

/** What the learner has done well and what needs another look, from their own results only. */
function revision(state) {
  const out = [];
  for (const m of C.MODULES) {
    const p = C.progress(state, m);
    if (p.test && !p.test.passed) out.push([m, `Your best test score is ${pct(p.test.best)}. The pass mark is ${pct(C.PASS)}.`]);
    const missed = Object.keys(state.review || {}).filter((q) => m.lessons.includes(q.split('#')[0])).length;
    if (missed) out.push([m, `${missed} question${missed > 1 ? 's' : ''} you missed ${missed > 1 ? 'are' : 'is'} waiting for review.`]);
  }
  return out.slice(0, 4);
}

export function academyView(root, { state, persist }) {
  const c = C.cur(state), step = C.next(state), order = C.pathOrder(state);
  const prog = order.map((m) => [m, C.progress(state, m)]);
  const complete = prog.filter(([, p]) => p.complete).length;
  const know = prog.reduce((a, [, p]) => a + p.knowledge, 0) / prog.length, prac = prog.filter(([, p]) => p.practicalDone).length / prog.length, crea = prog.filter(([, p]) => p.reflected).length / prog.length;
  const recent = Object.entries(state.doneAt || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => lessonOf(id)).filter(Boolean);
  const rev = revision(state);
  root.innerHTML = `${head('My Journey', 'Your photography course', 'Twelve modules from the camera to the craft. Each one teaches the idea, lets you try it, sends you out to shoot, then checks what you understand.')}
  <section class="nextcard"><div><p class="kicker">${step ? `Module ${two(step.m.n)} · ${esc(step.m.title)}` : 'Course complete'}</p><h2>${step ? esc(step.label) : 'You have been through every module'}</h2><p class="muted">${step ? esc(step.why) : 'Revisit any module, or take a specialist route through the library.'}</p></div>${step ? `<a class="btn primary" href="#${step.href}">${step.kind === 'lesson' ? 'Continue' : 'Go'}</a>` : '<a class="btn primary" href="#review">Practise</a>'}</section>
  ${c.diag ? '' : `<section class="panel placement"><h2 class="label">Where should you start?</h2><p>Twelve quick questions, one from each module. They suggest a starting point and nothing else: you can still open any module.</p><a class="btn" href="#journey/check">Take the check</a></section>`}
  <section class="tracks" aria-label="Progress"><div><b>${complete}<small> of 12</small></b><span>modules complete</span></div>
    <div><b>${pct(know)}</b><span>knowledge<small>from lessons and tests</small></span></div>
    <div><b>${pct(prac)}</b><span>practical<small>shooting tasks done</small></span></div>
    <div><b>${pct(crea)}</b><span>creative<small>reflections written</small></span></div></section>
  <p class="muted">Finishing a lesson is not the same as being able to do it, so the three are kept apart: knowledge comes from tests, practical from the photos and tasks you submit, creative from the reflections you write.</p>
  <section class="block"><div class="blockhead"><h2>Your route</h2></div><div class="chips" role="group" aria-label="Route">${Object.entries(C.PATHS).map(([id, p]) => `<button type="button" class="pill ${c.path === id ? 'on' : ''}" data-path="${id}" aria-pressed="${c.path === id}"><span>${p.name}</span></button>`).join('')}</div><p class="muted">${esc(C.PATHS[c.path].blurb)} Every module stays open whichever route you pick.</p></section>
  <section class="block"><div class="blockhead"><h2>The twelve modules</h2><a class="more" href="#path">Seven chapters</a></div>
  <div class="modmap">${prog.map(([m, p]) => { const [label, cls] = status(state, m, step); return `<a class="modcard ${cls}" href="#module/${m.n}" style="--g:${m.colour}"><span class="num">${two(m.n)}</span><h3>${esc(m.title)}</h3><p>${p.lessonsDone} of ${p.lessons} lessons${p.test?.passed ? ' · test passed' : ''}</p>${dots(state, m)}<span class="state">${label}</span></a>`; }).join('')}</div>
  <p class="muted legend">The five dots in each card are Learn, Experiment, Create, Assess and Reflect, in that order.</p></section>
  ${rev.length ? `<section class="block"><div class="blockhead"><h2>Worth another look</h2></div><ul class="plain">${rev.map(([m, why]) => `<li><a href="#module/${m.n}"><b>${esc(m.title)}</b></a><small>${esc(why)}</small></li>`).join('')}</ul></section>` : ''}
  ${recent.length ? `<section class="block"><div class="blockhead"><h2>Recently finished</h2></div><div class="chips">${recent.map((l) => `<a class="pill" href="#lesson/${l.id}"><span>${esc(l.title)}</span></a>`).join('')}</div></section>` : ''}`;
  root.querySelectorAll('[data-path]').forEach((b) => { b.onclick = () => { c.path = b.dataset.path; persist(); academyView(root, { state, persist }); }; });
}

const toolCards = (hrefs, find) => hrefs.map(find).filter(Boolean).map((t) => `<a class="hubcard" href="#${t.href}" style="--g:${t.colour || '#9a9a9a'}"><h3>${esc(t.name)}</h3><p>${esc(t.blurb)}</p></a>`).join('');

export function moduleView(root, { n, state, persist, find, sub }) {
  const m = C.byN(n); if (!m) return location.hash = '#journey';
  if (sub === 'task') return taskView(root, { m, state, persist });
  if (sub === 'reflect') return reflectView(root, { m, state, persist });
  const p = C.progress(state, m), st = C.stages(state, m), step = C.next(state), c = C.cur(state);
  const idx = C.MODULES.indexOf(m), prev = C.MODULES[idx - 1], after = C.MODULES[idx + 1];
  const ids = C.assignmentIds(m);
  root.innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="#journey">My Journey</a> / <span>Module ${two(m.n)}</span></nav>
  ${head(`Module ${two(m.n)} of 12`, esc(m.title), esc(m.outcome))}
  <ol class="stages" aria-label="Stages">${st.map((s) => `<li class="${s.done ? 'done' : ''}"><b>${s.name}</b><small>${esc(s.detail)}</small></li>`).join('')}</ol>
  ${step?.m === m ? `<section class="nextcard"><div><p class="kicker">Next in this module</p><h2>${esc(step.label)}</h2><p class="muted">${esc(step.why)}</p></div><a class="btn primary" href="#${step.href}">Go</a></section>` : ''}
  <section class="block"><div class="blockhead"><h2>1 · Learn</h2></div>
    <ol class="index">${C.moduleLessons(m).map((l, j) => `<li class="${state.done[l.id] ? 'done' : ''}"><a href="#lesson/${l.id}"><span class="num">${state.done[l.id] ? '✓' : j + 1}</span><span><b>${esc(l.title)}</b><small>${l.ex.filter((e) => e.t !== 'info').length} questions${l.unit.extra ? '' : ` · from ${esc(l.unit.title)}`}</small></span></a></li>`).join('')}</ol>
    <details class="covers"><summary>What this module covers</summary><ul class="plain">${m.topics.map(([name, lid]) => `<li>${esc(name)} <a class="more" href="#lesson/${lid}">${esc(lessonOf(lid)?.title || lid)}</a></li>`).join('')}</ul></details></section>
  <section class="block"><div class="blockhead"><h2>2 · Experiment</h2></div><p class="muted">Change one thing and watch what happens. These are simulations, so nothing is a real photograph.</p><div class="hubgrid">${toolCards(m.experiment, find)}</div></section>
  <section class="block"><div class="blockhead"><h2>3 · Practise</h2></div><p class="muted">Short games and drills on the same ideas.</p><div class="hubgrid">${toolCards(m.practise, find)}</div></section>
  <section class="block"><div class="blockhead"><h2>4 · Create</h2></div>${C.hasTask(m)
    ? `<article class="card"><h3>${esc(m.practical.task.title)}</h3><p>${esc(m.practical.task.brief)}</p><p class="muted">${p.practicalDone ? 'Done, and marked by you. Nothing here checks it for you.' : 'You mark this one yourself, honestly.'}</p><a class="btn ${p.practicalDone ? '' : 'primary'}" href="#module/${m.n}/task">${p.practicalDone ? 'See the task' : 'Open the task'}</a></article>`
    : `<div class="hubgrid">${ids.map((u) => `<a class="hubcard" href="#assign/${u}" style="--g:${m.colour}"><h3>${esc(C.assignmentTitle(u))}</h3><p>${state.work?.[u]?.passed ? 'Submitted. Open to swap photos.' : 'Photo assignment, checked on this device.'}</p></a>`).join('')}</div>`}
    <p class="muted">More to shoot: <a href="#create/missions">missions</a>, <a href="#create/projects">projects</a> and <a href="#create/daily">today’s challenge</a>.</p></section>
  <section class="block"><div class="blockhead"><h2>5 · Assess</h2></div><article class="card"><p>Ten questions drawn from this module’s lessons. ${C.PASS * 100}% passes.${p.test ? ` Your best is ${pct(p.test.best)}${p.test.testedOut ? ', and you tested out.' : '.'}` : ''}</p>
    <div class="row"><a class="btn ${p.test?.passed ? '' : 'primary'}" href="#module/${m.n}/test">${p.test ? 'Take it again' : 'Take the module test'}</a>${p.learned || p.test?.testedOut ? '' : `<a class="btn" href="#module/${m.n}/testout">Already know this? Test out</a>`}</div>
    ${p.learned ? '' : `<p class="muted">Testing out needs ${pct(C.TEST_OUT)}. It counts the module’s knowledge as shown. It does not skip the practical work.</p>`}</article></section>
  <section class="block"><div class="blockhead"><h2>6 · Reflect</h2></div><article class="card"><p>${esc(m.reflect)}</p>${c.reflect[m.id]?.text ? `<blockquote class="quote">${esc(c.reflect[m.id].text)}</blockquote>` : ''}<a class="btn" href="#module/${m.n}/reflect">${c.reflect[m.id]?.text ? 'Edit your note' : 'Write a few lines'}</a></article></section>
  <section class="block"><div class="blockhead"><h2>Reference</h2></div><div class="hubgrid">${toolCards(m.reference, find)}</div></section>
  <nav class="row" aria-label="Modules">${prev ? `<a class="btn" href="#module/${prev.n}">Previous: ${esc(prev.title)}</a>` : ''}${after ? `<a class="btn" href="#module/${after.n}">Next: ${esc(after.title)}</a>` : ''}</nav>`;
}

function taskView(root, { m, state, persist }) {
  const t = m.practical.task, c = C.cur(state), done = c.practical[m.id];
  if (!t) return (location.hash = `#module/${m.n}`);
  root.innerHTML = `<nav class="crumbs"><a href="#journey">My Journey</a> / <a href="#module/${m.n}">Module ${two(m.n)}</a> / <span>Task</span></nav>${head('Practical task · self-assessed', esc(t.title), esc(t.brief))}
  <section class="card"><h2>Steps</h2><ol>${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
  <fieldset class="card"><legend>Your own check</legend>${t.self.map((s, i) => `<label class="tick"><input type="checkbox" data-self="${i}" ${done ? 'checked' : ''}> ${esc(s)}</label>`).join('')}</fieldset>
  <label class="field">A note for yourself (optional)<textarea id="note" maxlength="1000">${esc(done?.note || '')}</textarea></label>
  <p class="muted">This task has no photo check, so you mark it yourself. Tick only what is true.</p><p id="why" class="muted" aria-live="polite"></p>
  <div class="row"><button class="btn primary" id="save">Mark as done</button><a class="btn" href="#module/${m.n}">Back to the module</a></div>`;
  $('#save', root).onclick = () => {
    if ([...root.querySelectorAll('[data-self]')].some((x) => !x.checked)) { $('#why', root).textContent = 'Tick every item, if it is true.'; return; }
    const first = !c.practical[m.id]; c.practical[m.id] = { at: Date.now(), note: $('#note', root).value.slice(0, 1000) };
    if (first) state.xp = (state.xp || 0) + 20; persist(); location.hash = `#module/${m.n}`;
  };
}

function reflectView(root, { m, state, persist }) {
  const c = C.cur(state);
  root.innerHTML = `<nav class="crumbs"><a href="#journey">My Journey</a> / <a href="#module/${m.n}">Module ${two(m.n)}</a> / <span>Reflect</span></nav>${head('Reflect', esc(m.title), esc(m.reflect))}
  <label class="field">Your note<textarea id="text" rows="6" maxlength="1500">${esc(c.reflect[m.id]?.text || '')}</textarea></label>
  <p class="muted">Stays on this device unless you use cloud save. Two or three honest lines are enough.</p><p id="why" class="muted" aria-live="polite"></p>
  <div class="row"><button class="btn primary" id="save">Save</button><a class="btn" href="#module/${m.n}">Back to the module</a></div>`;
  $('#save', root).onclick = () => {
    const text = $('#text', root).value.trim(); if (text.length < 10) { $('#why', root).textContent = 'Write a little more, even one sentence.'; return; }
    c.reflect[m.id] = { text, at: Date.now() }; persist(); location.hash = `#module/${m.n}`;
  };
}

/** The curriculum connections panel shown on every tool page. */
export function connectionsHtml(href, lessonIds, state) {
  const links = C.connections(href, lessonIds);
  if (!links.length) {
    const base = href.split('/')[0], note = { create: 'A way to practise the Create stage of any module.', know: 'Reference material that serves every module.', explore: 'Practice that works across the modules.' }[base];
    return note ? `<section class="block connects"><div class="blockhead"><h2>Where this fits in the course</h2></div><article class="card"><p class="muted">${note} <a href="#journey">See My Journey</a></p></article></section>` : '';
  }
  return `<section class="block connects"><div class="blockhead"><h2>Where this fits in the course</h2></div>${links.map(({ m, lessons }) => {
    const before = m.lessons.filter((id) => !state.done[id]).slice(0, 2).map(lessonOf).filter(Boolean);
    return `<article class="card"><p><a href="#module/${m.n}"><b>Module ${two(m.n)} · ${esc(m.title)}</b></a></p>${lessons.length ? `<p class="muted">Teaches it: ${lessons.map((l) => `<a href="#lesson/${l.id}">${esc(l.title)}${state.done[l.id] ? ' ✓' : ''}</a>`).join(', ')}</p>` : before.length ? `<p class="muted">Lessons in this module: ${before.map((l) => `<a href="#lesson/${l.id}">${esc(l.title)}</a>`).join(', ')}</p>` : ''}</article>`;
  }).join('')}</section>`;
}
