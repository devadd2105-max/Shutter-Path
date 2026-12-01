// What ties the departments together: headquarters, the learning loop, projects, progress, backup and help.
import { LESSON_LIST } from './content.js';
import { MISSIONS } from './bank.js';
import * as E from './engine.js';
import { recurring, evolution } from './measure.js';
import { streak, dueReviews, dayKey } from './store.js';
import { $, esc, download } from './util.js';

const LINK = /^[a-z]+(\/[a-z0-9]+){0,2}$/i;
const section = (title, body) => `<section class="block"><div class="blockhead"><h2>${title}</h2></div>${body}</section>`;
const list = (items, empty) => (items.length ? `<ul>${items.join('')}</ul>` : `<p class="muted">${empty}</p>`);
const anchor = (href, text) => `<a href="#${LINK.test(href) ? href : ''}">${esc(text)}</a>`;

/** Everything finished, newest first. */
export function activity(state) {
  return [
    ...Object.entries(state.doneAt || {}).map(([id, t]) => ({ date: dayKey(t), text: `Lesson: ${LESSON_LIST.find((l) => l.id === id)?.title || id}`, href: `lesson/${id}` })),
    ...Object.entries(state.challenges || {}).map(([id, date]) => ({ date, text: `Mission: ${MISSIONS.find((m) => m.id === id)?.name || id}`, href: 'create/missions' })),
    ...(state.shots || []).map((s) => ({ date: s.date, text: 'Photograph analysed', href: 'analyse/photo' })),
    ...(state.journal || []).map((j) => ({ date: j.date, text: `Journal: ${j.where || 'a note'}`, href: 'studio/journal' })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
/** Dated things coming up or overdue within the next two weeks. */
export function dueSoon(state, now = Date.now()) {
  const limit = dayKey(now + 14 * 86400000), r = state.records || {}, out = [];
  const add = (date, text, href) => { if (date && date <= limit) out.push({ date, text, href, late: date < dayKey(now) }); };
  for (const s of state.shoots || []) if (s.date >= dayKey(now)) add(s.date, `Shoot: ${s.title}`, 'create/calendar');
  for (const m of state.maintenance || []) add(m.next, `Equipment care: ${m.item}`, 'create/maintenance');
  for (const x of r.delivery || []) if (!x.done) add(x.due, `Deliver: ${x.job} ${x.step || ''}`, 'work/delivery');
  for (const x of r.rentals || []) if (!x.done) add(x.due, `Return: ${x.item}`, 'work/rentals');
  for (const x of r.licences || []) if (!x.done) add(x.until, `Licence ends: ${x.picture}`, 'work/licences');
  for (const p of state.plans || []) if (p.done.length < p.steps.length) add(p.deadline, `Project: ${p.name}`, 'space/projects');
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

const WIDGETS = { actions: 'Quick actions', resume: 'Continue where you left off', due: 'Coming up and unfinished', favourites: 'Favourites', activity: 'Activity' };
export function headquarters(box, { state, persist }) {
  const hidden = (state.hidden ||= []), reviews = dueReviews(state).length, plans = (state.plans || []).filter((p) => p.done.length < p.steps.length);
  const next = E.pathway(state)[0], recent = (state.recent || []).filter((r) => r.href !== 'space/hq');
  const body = {
    actions: () => `<div class="row">${[['analyse/photo', 'Analyse a photo'], [next ? `lesson/${next.id}` : 'path', 'Next lesson'], ['explore', 'Open a simulator'], ['create/daily', 'Today’s challenge'], ['space/loop', 'Learning loop'], ['menu', 'Search']].map(([h, t]) => `<a class="btn" href="#${h}">${t}</a>`).join('')}</div>`,
    resume: () => list([...(next ? [`<li>${anchor(`lesson/${next.id}`, `Lesson: ${next.title}`)}</li>`] : []), ...recent.slice(0, 4).map((r) => `<li>${anchor(r.href, r.title)}</li>`)], 'Open a lesson or tool and it appears here.'),
    due: () => list([...(reviews ? [`<li><a href="#review">${reviews} question${reviews > 1 ? 's' : ''} waiting for revision</a></li>`] : []), ...dueSoon(state).map((d) => `<li>${esc(d.date)}${d.late ? ' (overdue)' : ''} · ${anchor(d.href, d.text)}</li>`), ...plans.filter((p) => !p.deadline).map((p) => `<li>${anchor('space/projects', `Unfinished project: ${p.name}`)}</li>`)], 'Nothing due in the next two weeks.'),
    favourites: () => list((state.bookmarks || []).map((b) => `<li>${anchor(b.href, b.title)}</li>`), 'Bookmark any tool or shelf to collect it here.'),
    activity: () => list(activity(state).slice(0, 10).map((a) => `<li>${esc(a.date)} · ${anchor(a.href, a.text)}</li>`), 'Finished lessons, missions and photos appear here.'),
  };
  box.innerHTML = `<dl class="stats panel"><div><dt>Day streak</dt><dd>${streak(state)}</dd></div><div><dt>Lessons</dt><dd>${Object.keys(state.done).length}/${LESSON_LIST.length}</dd></div><div><dt>Missions</dt><dd>${Object.keys(state.challenges || {}).length}</dd></div><div><dt>Photos kept</dt><dd>${(state.shots || []).length}</dd></div></dl>
    ${Object.entries(WIDGETS).filter(([k]) => !hidden.includes(k)).map(([k, t]) => section(t, body[k]())).join('')}
    <details class="panel"><summary>Choose what appears here</summary>${Object.entries(WIDGETS).map(([k, t]) => `<label class="tick"><input type="checkbox" data-w="${k}" ${hidden.includes(k) ? '' : 'checked'}> ${t}</label>`).join('')}</details>`;
  box.onchange = (e) => { const k = e.target.dataset.w; if (!k) return; state.hidden = e.target.checked ? hidden.filter((x) => x !== k) : [...hidden, k]; persist(); headquarters(box, { state, persist }); };
}

/* ------------------------------------------------------- learning loop */
export function loopSteps(state) {
  const shot = (state.shots || []).at(-1), tip = shot?.tips[0];
  const skill = E.skillById(tip?.skill || E.weaknesses(state)[0]?.id || 'composition');
  const lesson = skill.lessons.find((l) => !state.done[l]) || skill.lessons[0];
  const mission = MISSIONS.find((m) => m.skill === skill.id && !state.challenges?.[m.id]) || MISSIONS.find((m) => m.skill === skill.id);
  return {
    skill, why: tip ? `From your latest photograph: ${tip.text}` : 'No photograph analysed yet, so this follows your results so far.',
    steps: [
      ['Analyse a photograph', 'analyse/photo', !!shot], [`Lesson: ${LESSON_LIST.find((l) => l.id === lesson)?.title}`, `lesson/${lesson}`, !!state.done[lesson]],
      ['Experiment', skill.tools[0], (state.recent || []).some((r) => r.href === skill.tools[0])], [mission ? `Shoot: ${mission.name}` : 'Shoot a mission', 'create/missions', !!(mission && state.challenges?.[mission.id])],
      ['Edit the new picture', 'studio/edit', false], ['Compare original and edit', 'edit/compare', !!(state.edits || []).length], ['Add it to your portfolio', 'create/portfolio', !!state.portfolio?.picks?.length],
    ],
  };
}
function loop(box, { state }) {
  const l = loopSteps(state);
  box.innerHTML = `<p class="panel"><b>Focus: ${l.skill.name}.</b> ${esc(l.why)}</p><ol class="route">${l.steps.map(([t, href, done]) => `<li><a href="#${href}"><b>${esc(t)}</b></a><span>${done ? 'Done' : 'To do'}</span></li>`).join('')}</ol><p class="muted">Analyse the new photograph and the loop starts again with whatever it finds.</p>`;
}

/* ------------------------------------------------------------ projects */
export const TEMPLATES = {
  Portrait: { skill: 'light', kit: ['Camera', 'Short telephoto or portrait mode', 'Reflector'], steps: ['Agree the idea with your subject', 'Get consent for where pictures will appear', 'Scout light', 'Write a shot list', 'Shoot', 'Cull', 'Edit', 'Deliver and back up'] },
  Wildlife: { skill: 'motion', kit: ['Longest lens', 'Spare battery', 'Quiet clothing'], steps: ['Research the animal and the rules of the place', 'Visit without shooting', 'Write a shot list', 'Shoot from a respectful distance', 'Cull', 'Edit', 'Caption honestly'] },
  Sports: { skill: 'motion', kit: ['Fast lens', 'Spare cards', 'Rain cover'], steps: ['Get permission from organisers', 'Learn the sport’s key moments', 'Choose your position', 'Set shutter and focus tracking', 'Shoot', 'Cull the same day', 'Edit and deliver'] },
  Street: { skill: 'composition', kit: ['One small camera and lens', 'Comfortable shoes'], steps: ['Learn local law on photographing people', 'Pick one theme', 'Walk the route', 'Shoot', 'Cull', 'Sequence ten pictures'] },
  Product: { skill: 'light', kit: ['Tripod', 'Window or soft light', 'Plain backdrop', 'Cloth for cleaning'], steps: ['List required angles', 'Clean the product', 'Build the light', 'Shoot', 'Check colour accuracy', 'Export to the client’s sizes'] },
  Documentary: { skill: 'story', kit: ['Camera', 'Notebook', 'Consent forms'], steps: ['Define the question', 'Ask the people involved', 'Plan access', 'Shoot over several visits', 'Check facts and captions', 'Sequence', 'Show the people before publishing'] },
};
export const summary = (p) => `${p.name} (${p.type})\nObjective: ${p.goal}\nDeadline: ${p.deadline || 'none'}\nLocation: ${p.place}\nShot list:\n${p.shots}\nNotes:\n${p.notes}\n\nProgress ${p.done.length}/${p.steps.length}\n${p.steps.map((s, i) => `[${p.done.includes(i) ? 'x' : ' '}] ${s}`).join('\n')}\n\nEquipment\n${p.kit.map((k) => `- ${k}`).join('\n')}\n`;
function projects(box, { state, persist }) {
  state.plans ||= [];
  const draw = () => {
    box.innerHTML = `<form class="prefs"><div class="row profile"><label class="field">Name<input name="name" required maxlength="80"></label><label class="field">Template<select name="type">${Object.keys(TEMPLATES).map((k) => `<option>${k}</option>`).join('')}</select></label><label class="field">Deadline<input name="deadline" type="date"></label><label class="field">Objective<input name="goal" maxlength="200"></label></div><button class="btn primary">Create project</button></form>
      ${state.plans.map((p, i) => { const t = TEMPLATES[p.type] || TEMPLATES.Portrait; return `<details class="panel project" ${i === 0 ? 'open' : ''}><summary><b>${esc(p.name)}</b> ${esc(p.type)} · ${p.done.length}/${p.steps.length}</summary>
        <p>${esc(p.goal)} ${p.deadline ? `Due ${esc(p.deadline)}.` : ''}</p>${p.steps.map((s, n) => `<label class="tick"><input type="checkbox" data-p="${i}" data-step="${n}" ${p.done.includes(n) ? 'checked' : ''}> ${esc(s)}</label>`).join('')}
        <p><b>Equipment:</b> ${p.kit.map(esc).join(', ')}</p>
        <label class="note">Location<textarea data-p="${i}" data-f="place" maxlength="500">${esc(p.place)}</textarea></label><label class="note">Shot list<textarea data-p="${i}" data-f="shots" maxlength="3000">${esc(p.shots)}</textarea></label><label class="note">Notes, versions and editing progress<textarea data-p="${i}" data-f="notes" maxlength="3000">${esc(p.notes)}</textarea></label>
        <div class="row"><a class="btn" href="#${E.skillById(t.skill).tools[0]}">Practise the key skill</a><a class="btn" href="#lesson/${E.skillById(t.skill).lessons[0]}">Lesson</a><a class="btn" href="#create/moodboard">Moodboard</a><button type="button" class="btn" data-sum="${i}">Export summary</button><button type="button" class="btn" data-del="${i}">Delete</button></div></details>`; }).join('') || '<p class="muted">A template gives you steps, a kit list and the lesson that matters most.</p>'}`;
    $('form', box).onsubmit = (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), t = TEMPLATES[d.type];
      state.plans.unshift({ ...d, steps: [...t.steps], kit: [...t.kit], done: [], place: '', shots: '', notes: '' }); persist(); draw();
    };
  };
  box.oninput = (e) => { const { p, f } = e.target.dataset; if (f) { state.plans[+p][f] = e.target.value; persist(); } };
  box.onchange = (e) => { const { p, step } = e.target.dataset; if (step === undefined) return; const plan = state.plans[+p]; plan.done = e.target.checked ? [...new Set([...plan.done, +step])] : plan.done.filter((n) => n !== +step); persist(); $('summary', e.target.closest('details')).innerHTML = `<b>${esc(plan.name)}</b> ${esc(plan.type)} · ${plan.done.length}/${plan.steps.length}`; };
  box.onclick = (e) => {
    const { sum, del } = e.target.dataset;
    if (sum !== undefined) download('project.txt', summary(state.plans[+sum]), 'text/plain');
    if (del !== undefined && confirm('Delete this project? This cannot be undone.')) { state.plans.splice(+del, 1); persist(); draw(); }
  };
  draw();
}

/* ------------------------------------------------------------ progress */
export function monthly(state, month) {
  const inMonth = activity(state).filter((a) => a.date.startsWith(month));
  const count = (p) => inMonth.filter((a) => a.text.startsWith(p)).length;
  return { lessons: count('Lesson'), missions: count('Mission'), photos: count('Photograph'), journal: count('Journal'), days: Object.keys(state.days || {}).filter((d) => d.startsWith(month)).length };
}
function report(box, { state, persist }) {
  const month = dayKey(Date.now()).slice(0, 7), m = monthly(state, month), skills = E.allSkills(state), evo = evolution(state.shots), again = recurring(state.shots);
  const strong = skills.filter((c) => ['secure', 'mastered'].includes(c.level) && !c.weak), weak = E.weaknesses(state);
  const rows = skills.map((c) => `${c.name}: ${c.done}/${c.total} lessons; ${c.answers ? `${Math.round(c.accuracy * 100)}% of last ${c.answers} answers` : 'not yet demonstrated'}`);
  box.innerHTML = `${section(`This month (${month})`, `<dl class="stats panel">${Object.entries({ 'Active days': m.days, Lessons: m.lessons, Missions: m.missions, Photos: m.photos, 'Journal notes': m.journal }).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`)}
    ${section('Studied against demonstrated', `<ul class="plain">${rows.map((r) => `<li><small>${esc(r)}</small></li>`).join('')}</ul><p class="muted">Answer accuracy and photo measurements are evidence. Creativity and artistic merit are not scored: judge them in your journal.</p>`)}
    ${section('Strengths and weak spots', `<p><b>Strong:</b> ${strong.map((c) => c.name).join(', ') || 'not enough evidence yet'}</p><p><b>Needs work:</b> ${weak.map((c) => c.name).join(', ') || 'nothing stands out'}</p>`)}
    ${section('Mistake journal', list([...again.map((t) => `<li>${t.n} photos: ${esc(t.text)}</li>`), ...(dueReviews(state).length ? [`<li><a href="#review">${dueReviews(state).length} missed questions to revise</a></li>`] : [])], 'Repeated mistakes will collect here.'))}
    ${evo ? section('Photographs then and now (measurements only)', `<dl class="stats">${evo.map((e) => `<div><dt>${e.name}</dt><dd>${e.before} → ${e.after}</dd></div>`).join('')}</dl>`) : ''}
    ${section('Your learning goal', `<label class="note">What do you want to be able to do next month?<textarea maxlength="500">${esc(state.goalText || '')}</textarea></label>`)}
    <button type="button" class="btn" data-dl>Download this report</button>`;
  $('textarea', box).oninput = (e) => { state.goalText = e.target.value; persist(); };
  $('[data-dl]', box).onclick = () => download(`progress-${month}.txt`, `Shutterpath progress ${month}\nActive days ${m.days}, lessons ${m.lessons}, missions ${m.missions}, photos ${m.photos}\n\n${rows.join('\n')}\n\nGoal: ${state.goalText || ''}\n`, 'text/plain');
}

/* ------------------------------------------------------------- backup */
export const MAX_BACKUP = 8e6;
/** Reads a backup, refusing anything that is not one and defusing markup in every string. */
export function readBackup(text) {
  if (text.length > MAX_BACKUP) throw new Error('That file is too large.');
  const data = JSON.parse(text);
  if (data?.app !== 'shutterpath' || typeof data.state !== 'object' || !data.state || Array.isArray(data.state)) throw new Error('That is not a Shutterpath backup.');
  const clean = (v, depth = 0) => {
    if (depth > 12) return null;
    if (typeof v === 'string') return v.replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
    if (typeof v === 'number' || typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.slice(0, 5000).map((x) => clean(x, depth + 1));
    return Object.fromEntries(Object.entries(v).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k) && !/[<>"]/.test(k)).map(([k, x]) => [k, clean(x, depth + 1)]));
  };
  const state = clean(data.state);
  for (const k of ['done', 'days', 'review', 'work']) if (state[k] && (typeof state[k] !== 'object' || Array.isArray(state[k]))) throw new Error('That backup is damaged.');
  return state;
}
function backup(box, { state, persist }) {
  const sizes = Object.entries(state).map(([k, v]) => [k, new Blob([JSON.stringify(v) || '']).size]).sort((a, b) => b[1] - a[1]), total = sizes.reduce((a, x) => a + x[1], 0);
  box.innerHTML = `<section class="panel"><h3>Back up</h3><p>One file with your progress, notes, records and the small photo copies. Keep it private. Move this file to continue on another device, or use <a href="#space/cloud">Account and cloud save</a>.</p><button type="button" class="btn primary" data-save>Download backup</button></section>
    <section class="panel"><h3>Restore</h3><p>Replaces what this profile has now.</p><label class="btn">Choose a backup file<input type="file" accept=".json,application/json" class="sr"></label><p class="error" role="alert"></p></section>
    <section class="panel"><h3>Storage used: ${(total / 1024).toFixed(0)} KB</h3><ul>${sizes.slice(0, 6).map(([k, n]) => `<li>${esc(k)}: ${(n / 1024).toFixed(1)} KB</li>`).join('')}</ul><p class="muted">Browsers usually allow a few megabytes. Photo copies take the most room; delete them under <a href="#you/privacy">Privacy and data</a>.</p></section>`;
  $('[data-save]', box).onclick = () => download(`shutterpath-backup-${dayKey(Date.now())}.json`, JSON.stringify({ app: 'shutterpath', at: new Date().toISOString(), state }));
  $('input', box).onchange = async (e) => {
    try {
      const f = e.target.files[0]; if (!f) return; if (f.size > MAX_BACKUP) throw new Error('That file is too large.');
      const next = readBackup(await f.text());
      if (!confirm('Replace this profile’s progress with the backup?')) return;
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, { xp: 0, days: {}, done: {}, doneAt: {}, review: {}, work: {}, seen: {}, name: '', prefs: null }, next);
      persist();
      location.hash = 'space/hq';
    } catch (err) { $('.error', box).textContent = err instanceof SyntaxError ? 'That is not a Shutterpath backup.' : err.message; }
  };
}

/* --------------------------------------------------------------- help */
const ISSUES = 'https://github.com/devadd2105-max/Shutter-Path/issues/new';
function help(box) {
  const qa = [
    ['Where do I start?', 'Open Today and take the next lesson. Set up your profile so tips match your kit.'],
    ['Where is everything?', 'The All page lists eight departments and has a search box. Press / on a keyboard.'],
    ['Is there AI here?', 'No. The coach and analysis follow written rules and measure your picture.'],
    ['Where is my data?', 'In this browser, unless you sign in and save to the cloud. You can also back it up to a file.'],
    ['Does it work offline?', 'Lessons and tools are cached after your first visit. Weather, reference search and some pictures need a connection.'],
    ['Can I undo a deletion?', 'No. You are asked first; keep backups.'],
    ['Keyboard', '/ searches. Tab moves between controls. Arrow keys move sliders and the tracking square.'],
  ];
  box.innerHTML = `${qa.map(([q, a]) => `<details class="panel project"><summary><b>${q}</b></summary><p>${a}</p></details>`).join('')}
    <section class="panel"><h3>Report a problem or wrong information</h3><p>Opens a public issue on GitHub (you need a GitHub account). Do not include personal details or private photos.</p><div class="row"><a class="btn" target="_blank" rel="noopener noreferrer" href="${ISSUES}?title=Bug%3A+">Report a bug</a><a class="btn" target="_blank" rel="noopener noreferrer" href="${ISSUES}?title=Correction%3A+">Report wrong or outdated information</a><a class="btn" target="_blank" rel="noopener noreferrer" href="${ISSUES}?title=Idea%3A+">Suggest a feature</a></div></section>`;
}

const make = (id, name, blurb, colour, render) => ({ id, name, blurb, colour, render, lessons: [] });
export const HQ = [
  make('hq', 'Photographer HQ', 'Resume, deadlines, favourites and activity.', '#d25555', headquarters),
  make('loop', 'Learning loop', 'From one photograph to the next, step by step.', '#e2733b', loop),
  make('projects', 'Project planner', 'Six templates with steps, kit and export.', '#c9953f', projects),
  make('report', 'Progress report', 'This month, evidence, mistakes and goals.', '#5f9e7a', report),
  make('backup', 'Backup and storage', 'Save, restore and see what takes room.', '#4f93c4', backup),
  make('help', 'Help and feedback', 'Answers, shortcuts and reporting.', '#8b90d6', help),
];
