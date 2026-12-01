// The Create pillar: things to shoot, plan, sequence and show.
import { LESSON_LIST } from './content.js';
import { MISSIONS, PROJECTS, spin } from './bank.js';
import * as E from './engine.js';
import { addXp, dayKey } from './store.js';
import { $, esc, download } from './util.js';

const section = (title, body) => `<section class="block"><div class="blockhead"><h2>${title}</h2></div>${body}</section>`;
const field = (name, text, extra = '') => `<label class="field">${text}<input name="${name}" maxlength="160" ${extra}></label>`;

/** A saved list with an add form and remove buttons. */
function listTool(box, { state, persist }, key, { fields, line, lead, extra = '' }) {
  const items = () => (state[key] ||= []);
  box.innerHTML = `<p class="muted">${lead}</p><form class="profile add">${fields.map(([n, t, a]) => field(n, t, a)).join('')}<button class="btn primary">Add</button></form><ul class="gear list"></ul>${extra}`;
  const draw = () => { $('.list', box).innerHTML = items().map((x, i) => `<li><span>${line(x)}</span><button type="button" class="btn" data-rm="${i}">Remove</button></li>`).join('') || '<li class="muted">Nothing yet.</li>'; };
  $('form', box).onsubmit = (e) => { e.preventDefault(); const d = new FormData(e.target), item = Object.fromEntries(fields.map(([n]) => [n, String(d.get(n)).trim()])); if (!item[fields[0][0]]) return; items().push(item); persist(); e.target.reset(); draw(); };
  $('.list', box).onclick = (e) => { const b = e.target.closest('[data-rm]'); if (b) { items().splice(+b.dataset.rm, 1); persist(); draw(); } };
  draw();
}

function missionCard(m, state) {
  const done = state.challenges?.[m.id];
  return `<article class="panel mission" data-id="${m.id}"><h3>${m.name}${done ? ' ✓' : ''}</h3><p>${m.text}</p><ul class="ticks">${m.steps.map((s) => `<li><label class="tick"><input type="checkbox" ${done ? 'checked' : ''}> ${s}</label></li>`).join('')}</ul>
    ${m.why ? `<p class="muted">Why you: ${esc(m.why)}</p>` : ''}<p><a class="more" href="#${E.skillById(m.skill).tools[0]}">Practise first</a> · <a class="more" href="#lesson/${E.skillById(m.skill).lessons[0]}">Lesson</a></p>
    <button type="button" class="btn primary" data-done>${done ? `Done on ${esc(done)}` : 'I did this'}</button><p class="feedback" aria-live="polite"></p></article>`;
}
function wireMissions(box, { state, persist }) {
  box.onclick = (e) => {
    const b = e.target.closest('[data-done]'); if (!b) return;
    const card = b.closest('.mission');
    if ([...card.querySelectorAll('input[type=checkbox]')].some((c) => !c.checked)) { $('.feedback', card).textContent = 'Tick each step you have really done first.'; return; }
    const id = card.dataset.id; if (!(state.challenges ||= {})[id]) { state.challenges[id] = dayKey(Date.now()); addXp(state, 10); persist(); }
    b.textContent = `Done on ${state.challenges[id]}`; $('.feedback', card).textContent = 'Logged. Analyse your best frame to see how it measured.';
  };
}
const daily = (box, ctx) => { const m = E.todaysChallenge(ctx.state, MISSIONS, dayKey(Date.now())); box.innerHTML = missionCard(m, ctx.state); wireMissions(box, ctx); };
const missions = (box, ctx) => { box.innerHTML = `<p class="muted">Ordered for your equipment, interests and weak spots. Missions needing kit you have not listed are hidden.</p><div class="hubgrid">${E.rank(ctx.state, MISSIONS).map((m) => missionCard(m, ctx.state)).join('')}</div>`; wireMissions(box, ctx); };

function projects(box, { state, persist }) {
  const done = (id) => (state.projects ||= {})[id] ||= [];
  const total = (p) => p.count || p.steps.length;
  box.innerHTML = PROJECTS.map((p) => `<details class="panel project" data-id="${p.id}"><summary><b>${p.name}</b> <span class="muted">${(state.projects?.[p.id] || []).length} of ${total(p)}</span></summary><p>${p.text}</p><div class="checks ${p.count ? 'grid' : ''}">${Array.from({ length: total(p) }, (_, i) => `<label class="tick"><input type="checkbox" data-i="${i}" ${(state.projects?.[p.id] || []).includes(i) ? 'checked' : ''} aria-label="${p.name} ${p.count ? `${p.unit} ${i + 1}` : p.steps[i]}"> ${p.count ? i + 1 : p.steps[i]}</label>`).join('')}</div></details>`).join('');
  box.onchange = (e) => {
    const card = e.target.closest('.project'), p = PROJECTS.find((x) => x.id === card.dataset.id), list = done(p.id), i = +e.target.dataset.i;
    if (e.target.checked) list.push(i); else list.splice(list.indexOf(i), 1);
    persist(); card.querySelector('summary span').textContent = `${list.length} of ${total(p)}`;
  };
}
function roulette(box) {
  box.innerHTML = '<p class="muted">A random brief. The constraint is the point.</p><dl class="stats panel out" aria-live="polite"></dl><button type="button" class="btn primary">Spin again</button>';
  const draw = () => { $('.out', box).innerHTML = Object.entries(spin()).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''); };
  $('button', box).onclick = draw; draw();
}
/** A shot list built from rules: genre habits plus the settings assistant. */
export function shotPlan(state, { subject, genre, place }) {
  const shots = {
    portrait: ['Half-length with the eyes on the upper third', 'Close head shot, soft light', 'Wider frame showing their surroundings', 'Hands or a telling detail'],
    sport: ['Warm-up and preparation', 'Peak action, tight', 'Wide with the venue', 'Reaction and celebration', 'A quiet moment after'],
    wildlife: ['Habitat shot', 'Eye-level portrait', 'Behaviour: feeding or moving', 'Detail of texture'],
    landscape: ['Wide with a strong foreground', 'Long-lens compression of one layer', 'Vertical version', 'Detail from the ground'],
    events: ['Venue before guests', 'Arrivals', 'The key moment', 'Candid reactions', 'Group shot', 'Details'],
    street: ['The stage: background first', 'A gesture', 'Layers', 'Detail that sets the place'],
  }[genre] || ['Establishing frame', 'Main subject', 'Close detail', 'An unexpected angle', 'Closing frame'];
  const scene = { sport: 'indoor', wildlife: 'birds', landscape: 'waterfall', events: 'concert', night: 'city' }[genre] || 'portrait';
  const advice = {
    light: genre === 'landscape' || genre === 'portrait' ? 'Aim for the hour after sunrise or before sunset, or open shade.' : 'Visit at the same time of day first and see where the light comes from.',
    location: genre === 'landscape' ? 'Look for a foreground, a middle and a far layer, and a safe place to stand.' : 'Look for a plain background, light from one side and room to step back. Check permission.',
  };
  return { title: `${subject || 'Your shoot'}${place ? ` at ${place}` : ''}`, shots, settings: E.settingsFor(scene, state), advice };
}
function planner(box, ctx) {
  box.innerHTML = `<p class="muted">Describe the picture you want. A rule-based planner (not AI) drafts the shoot.</p><form class="profile prefs">${field('subject', 'Subject', 'placeholder="my sister’s dance practice" required')}<label class="field">Genre<select name="genre">${E.INTERESTS.map((g) => `<option>${g}</option>`).join('')}</select></label>${field('place', 'Place (optional)')}${field('date', 'Date', 'type="date"')}<button class="btn primary">Plan it</button></form><div class="out" aria-live="polite"></div>`;
  $('form', box).onsubmit = (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), p = shotPlan(ctx.state, f), s = p.settings;
    $('.out', box).innerHTML = `<div class="panel"><h2>${esc(p.title)}</h2><h3>Shot list</h3><ul class="ticks">${p.shots.map((x) => `<li><label class="tick"><input type="checkbox"> ${x}</label></li>`).join('')}</ul><h3>Starting settings</h3><p>${s.aperture}, ${s.shutter}, ISO ${s.iso}. ${s.focus}.</p><h3>Light</h3><p>${p.advice.light} <a class="more" href="#explore/golden">Check the times</a></p><h3>Location</h3><p>${p.advice.location}</p><h3>Before you go</h3><p>Battery, cards, lens cloth, permission, a backup plan for weather.</p><div class="row"><button type="button" class="btn" data-save>Save to my shoots</button></div></div>`;
    $('[data-save]', box).onclick = (ev) => { (ctx.state.shoots ||= []).push({ title: p.title, date: f.date }); ctx.persist(); ev.target.textContent = 'Saved to Calendar tab'; ev.target.disabled = true; };
  };
}
export function toIcs(shoots) {
  const clean = (s) => String(s).replace(/[\;,]/g, (c) => `\\${c}`).replace(/[\r\n]+/g, ' ');
  const events = shoots.filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s.date)).map((s, i) => `BEGIN:VEVENT\r\nUID:shoot-${i}-${s.date}@shutterpath\r\nDTSTAMP:${s.date.replace(/-/g, '')}T000000Z\r\nDTSTART;VALUE=DATE:${s.date.replace(/-/g, '')}\r\nSUMMARY:${clean(s.title)}\r\nEND:VEVENT\r\n`).join('');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Shutterpath//EN\r\n${events}END:VCALENDAR\r\n`;
}
function calendar(box, ctx) {
  listTool(box, ctx, 'shoots', { lead: 'Planned shoots. Download them into your own calendar app.', fields: [['title', 'Shoot', 'required'], ['date', 'Date', 'type="date"']], line: (x) => `<b>${esc(x.date || 'No date')}</b> ${esc(x.title)}`, extra: '<button type="button" class="btn" data-ics>Download calendar file</button>' });
  $('[data-ics]', box).onclick = () => download('shutterpath-shoots.ics', toIcs(ctx.state.shoots || []), 'text/calendar');
}
const inventory = (box, ctx) => listTool(box, ctx, 'maintenance', { lead: 'Cleaning, firmware, repairs and warranty dates. Firmware: update only from the maker’s site, with a full battery, never just before a job.', fields: [['item', 'Item', 'required'], ['done', 'What was done'], ['date', 'Date', 'type="date"'], ['next', 'Next due', 'type="date"']], line: (x) => `<b>${esc(x.item)}</b> ${esc(x.done)} ${esc(x.date)}${x.next ? ` · next ${esc(x.next)}` : ''}` });
const places = (box, ctx) => listTool(box, ctx, 'places', { lead: 'Your own location notes. Nothing is read from your device’s location.', fields: [['name', 'Place', 'required'], ['light', 'Best light'], ['note', 'Note']], line: (x) => `<b>${esc(x.name)}</b> ${esc(x.light)} ${esc(x.note)}` });

function storyboard(box, { state, persist }) {
  const frames = ['Establish the place', 'Introduce someone', 'Show the action', 'A detail', 'The turn', 'Closing frame'];
  state.story ||= { title: '', frames: frames.map(() => '') };
  box.innerHTML = `<p class="muted">Plan a six-frame story before you shoot it.</p><label class="field">Title<input class="title" maxlength="80" value="${esc(state.story.title)}"></label><ol class="story">${frames.map((f, i) => `<li class="panel"><b>${f}</b><textarea maxlength="300" data-i="${i}" aria-label="${f}">${esc(state.story.frames[i])}</textarea></li>`).join('')}</ol><button type="button" class="btn">Download as text</button>`;
  box.oninput = (e) => { if (e.target.dataset.i) state.story.frames[+e.target.dataset.i] = e.target.value; else state.story.title = e.target.value; persist(); };
  $('button', box).onclick = () => download('shutterpath-storyboard.txt', `${state.story.title}\n\n${frames.map((f, i) => `${i + 1}. ${f}\n${state.story.frames[i]}`).join('\n\n')}`, 'text/plain');
}
function moodboard(box, { state, persist }) {
  box.innerHTML = '<p class="muted">Collect your own reference pictures and see them together. They stay on this device.</p><label class="btn primary">Add pictures<input type="file" accept="image/*" multiple class="sr"></label><div class="thumbs"></div><p class="feedback" aria-live="polite"></p>';
  const draw = () => { $('.thumbs', box).innerHTML = (state.mood || []).map((src, i) => `<figure><img src="${esc(src)}" alt="Moodboard picture ${i + 1}"><button type="button" class="btn" data-rm="${i}">Remove</button></figure>`).join(''); };
  $('input', box).onchange = async (e) => {
    for (const file of e.target.files) {
      try { const bm = await createImageBitmap(file), k = Math.min(1, 240 / Math.max(bm.width, bm.height)), c = Object.assign(document.createElement('canvas'), { width: bm.width * k, height: bm.height * k }); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); state.mood = [...(state.mood || []), c.toDataURL('image/jpeg', 0.7)].slice(-16); }
      catch { $('.feedback', box).textContent = 'One file could not be opened.'; }
    }
    persist(); draw(); e.target.value = '';
  };
  $('.thumbs', box).onclick = (e) => { const b = e.target.closest('[data-rm]'); if (b) { state.mood.splice(+b.dataset.rm, 1); persist(); draw(); } };
  draw();
}
const safeThumb = (s) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '');
/** A single self-contained web page of the chosen pictures: no scripts, no camera or location data. */
export function portfolioPage(title, intro, picks) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{margin:0;background:#111;color:#eee;font:16px/1.6 Georgia,serif;text-align:center;padding:24px}img{max-width:min(100%,900px);height:auto;width:640px}figure{margin:48px 0;break-inside:avoid;page-break-inside:avoid}h1{font-weight:400}</style></head><body><h1>${esc(title)}</h1><p>${esc(intro)}</p>${picks.map((p) => `<figure><img src="${safeThumb(p.thumb)}" alt="${esc(p.caption)}"><figcaption>${esc(p.caption)}</figcaption></figure>`).join('')}</body></html>`;
}
function portfolio(box, { state, persist }) {
  const shots = state.shots || [];
  if (!shots.length) { box.innerHTML = '<p class="panel">Your portfolio is built from photographs you have analysed and kept. <a class="btn" href="#analyse/photo">Analyse a photo</a></p>'; return; }
  const p = (state.portfolio ||= { title: 'My photographs', intro: '', picks: [] });
  p.picks = p.picks.filter((x) => shots.some((s) => s.id === x.id));
  box.innerHTML = `<p class="muted">Choose and order your strongest. Fewer is stronger: ten is plenty. The export is a web page you can host, share as a file, or print to PDF as a small book or exhibition.</p>
    <div class="profile"><label class="field">Title<input data-f="title" maxlength="80" value="${esc(p.title)}"></label><label class="field">Short statement<input data-f="intro" maxlength="300" value="${esc(p.intro)}"></label></div>
    <h3>Your pictures</h3><div class="thumbs all"></div><h3>In the portfolio, in order</h3><ol class="chosen"></ol><button type="button" class="btn primary" data-export>Export portfolio page</button>`;
  const draw = () => {
    $('.all', box).innerHTML = shots.map((s) => `<figure><button type="button" data-add="${s.id}" aria-pressed="${p.picks.some((x) => x.id === s.id)}"><img src="${esc(s.thumb)}" alt="Photo from ${esc(s.date)}"></button></figure>`).join('');
    $('.chosen', box).innerHTML = p.picks.map((x, i) => `<li><img src="${esc(shots.find((s) => s.id === x.id).thumb)}" alt=""><input data-cap="${i}" maxlength="160" placeholder="Caption" aria-label="Caption ${i + 1}" value="${esc(x.caption)}"><button type="button" class="btn" data-up="${i}" ${i ? '' : 'disabled'}>Move up</button></li>`).join('') || '<li class="muted">Tap pictures above to add them.</li>';
    $('[data-export]', box).disabled = !p.picks.length;
  };
  box.oninput = (e) => { if (e.target.dataset.f) p[e.target.dataset.f] = e.target.value; if (e.target.dataset.cap) p.picks[+e.target.dataset.cap].caption = e.target.value; persist(); };
  box.onclick = (e) => {
    const add = e.target.closest('[data-add]'), up = e.target.closest('[data-up]');
    if (add) { const at = p.picks.findIndex((x) => x.id === add.dataset.add); if (at < 0) p.picks.push({ id: add.dataset.add, caption: '' }); else p.picks.splice(at, 1); persist(); draw(); }
    if (up) { const i = +up.dataset.up; [p.picks[i - 1], p.picks[i]] = [p.picks[i], p.picks[i - 1]]; persist(); draw(); }
    if (e.target.closest('[data-export]')) download('portfolio.html', portfolioPage(p.title, p.intro, p.picks.map((x) => ({ ...x, thumb: shots.find((s) => s.id === x.id).thumb }))), 'text/html');
  };
  draw();
}
function museum(box, { state }) {
  const items = [
    ...(state.shots || []).map((s) => ({ date: s.date, text: 'Photograph analysed', img: s.thumb })),
    ...Object.entries(state.challenges || {}).map(([id, date]) => ({ date, text: `Mission: ${MISSIONS.find((m) => m.id === id)?.name || id}` })),
    ...Object.entries(state.doneAt || {}).map(([id, t]) => ({ date: dayKey(t), text: `Lesson: ${LESSON_LIST.find((l) => l.id === id)?.title || id}` })),
    ...(state.journal || []).map((j) => ({ date: j.date, text: `Journal: ${j.where || 'a note'}` })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  box.innerHTML = items.length ? `<ol class="museum">${items.slice(0, 60).map((i) => `<li><b>${esc(i.date)}</b> ${esc(i.text)}${i.img ? `<img src="${esc(i.img)}" alt="">` : ''}</li>`).join('')}</ol>` : '<p class="muted">Your history will collect here as you learn and shoot.</p>';
}

const make = (id, name, blurb, colour, render, lessons = []) => ({ id, name, blurb, colour, render, lessons });
export const CREATE = [
  make('daily', 'Today’s challenge', 'One mission picked for you.', '#d25555', daily),
  make('missions', 'Missions', 'Real-world tasks, each tied to a skill.', '#c9953f', missions),
  make('projects', 'Projects', '365 days, seven portraits, your first book and more.', '#8b90d6', projects),
  make('roulette', 'Brief roulette', 'Random subject, light, mood and constraint.', '#5f9e7a', roulette),
  make('planner', 'Shoot planner', 'Shot list, settings, light and location advice.', '#4f93c4', planner),
  make('storyboard', 'Storyboard', 'Six frames, planned.', '#e2733b', storyboard, ['u7l4']),
  make('moodboard', 'Moodboard', 'Gather references in one place.', '#c06c9d', moodboard),
  make('portfolio', 'Portfolio builder', 'Curate, caption and export a page of your work.', '#d25555', portfolio, ['u7l3', 'u7l4']),
  make('museum', 'Your photography museum', 'Everything you have done, in order.', '#c9953f', museum),
  make('calendar', 'Shoot calendar', 'Plan dates and export them.', '#8b90d6', calendar),
  make('places', 'Location notes', 'Places worth returning to.', '#5f9e7a', places),
  make('maintenance', 'Equipment care log', 'Cleaning, firmware and repairs.', '#4f93c4', inventory, ['u1l4']),
];
