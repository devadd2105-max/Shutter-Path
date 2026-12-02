// The nine areas of Shutterpath and the frame around each tool in them.
import { LESSON_LIST } from './content.js';
import { EXPERIMENTS } from './experiments.js';
import { LABS, EDIT_LABS } from './labs.js';
import { GAMES } from './games.js';
import { CREATE } from './create.js';
import { EDITING_TOOLS } from './edit.js';
import { WORK, universe, buildIndex, search } from './work.js';
import { HQ } from './hq.js';
import { ACCOUNT } from './cloud.js';
import { CONTACT } from './contact.js';
import { SIMS } from './simulators.js';
import { BUSINESS, EDIT_RECORDS } from './records.js';
import { SPACE, pageExtras } from './space.js';
import { SHELVES } from './almanac.js';
import { FIELD_TOOLS, CARD_TOOL } from './fieldcraft.js';
import { CLASS_TOOLS, STUDY_PAGES } from './guides.js';
import { ONLINE } from './online.js';
import { skillOfLesson } from './engine.js';
import { MISSIONS } from './bank.js';
import { cur } from './curriculum.js';
import { connectionsHtml } from './journey.js';
import { $, esc, tabsHtml, panelHtml, wireTabs } from './util.js';

const link = (name, blurb, href, colour = '#9a9a9a') => ({ name, blurb, href, colour });
const tools = (base, list) => list.map((x) => ({ ...x, href: `${base}/${x.id}` }));
const pick = (list, ids) => ids.map((id) => list.find((x) => x.id === id));

/** Route prefixes that hold tools. */
export const PAGES = {
  explore: { title: 'Experiment', lead: 'Change one thing and watch what happens. Nothing here can be broken.', groups: [['Simulators', [...EXPERIMENTS, ...SIMS]], ['Labs', LABS], ['Seeing and field tools', FIELD_TOOLS], ['Games', GAMES]] },
  create: { title: 'Create', lead: 'Things to shoot, plan, sequence and show.', groups: [['Class and recipes', CLASS_TOOLS], ['Create', [...CREATE, CARD_TOOL]]] },
  edit: { title: 'Edit', lead: 'Learn what each adjustment does, then apply it in your own editor.', groups: [['Editing apps', EDITING_TOOLS], ['Editing labs', EDIT_LABS], ['Your editing records', EDIT_RECORDS]] },
  know: { title: 'Reference', lead: 'Shelves, exam, debates and sources.', groups: [['Guides', STUDY_PAGES], ['Shelves', SHELVES], ['Live look-ups', ONLINE]] },
  space: { title: 'My workspace', lead: 'Your saved pages, notes and settings.', groups: [['Headquarters', HQ], ['Workspace', [...SPACE, ACCOUNT, CONTACT]]] },
  work: { title: 'Work', lead: 'The business side of photography.', groups: [['Business records', BUSINESS], ['Learn the trade', WORK]] },
};
const AREAS = [
  ['academy', 'Academy', () => [...tools('create', CLASS_TOOLS), ...tools('know', STUDY_PAGES), link('Journey', 'Seven chapters, 29 lessons.', 'path', '#2f6fed'), link('Library', 'Guides, glossary, photographers, history and cheat sheets.', 'library', '#c9953f'), ...tools('know', pick(SHELVES, ['exam', 'mistakes', 'formulas', 'patterns', 'genres', 'artistic', 'movements', 'cameras', 'colourspace', 'myths', 'debate'])), link('Your quiz', 'Built from your answers.', 'quiz', '#5f9e7a'), link('Daily', 'Photo of the day, news and facts.', 'daily', '#8b90d6')]],
  ['intelligence', 'Intelligence', () => [link('Photo analysis', 'Measure your own photographs.', 'analyse/photo', '#2f6fed'), link('Coach', 'Rule-based answers for your level.', 'analyse/coach', '#c9953f'), link('Skills', 'What your results show.', 'analyse/skills', '#8b90d6'), link('Skill map', 'How the ideas connect.', 'universe', '#5f9e7a'), link('Settings assistant', 'Starting settings for your kit.', 'analyse/settings', '#4f93c4'), ...tools('know', [...pick(SHELVES, ['research']), ...pick(ONLINE, ['references'])])]],
  ['studio', 'Creative Studio', () => [link('All simulators, labs and games', 'Every experiment.', 'explore', '#2f6fed'), ...tools('explore', [...EXPERIMENTS, ...SIMS]), ...tools('explore', LABS), ...tools('explore', FIELD_TOOLS), ...tools('create', [CARD_TOOL]), ...tools('create', pick(CREATE, ['daily', 'missions', 'roulette', 'planner', 'storyboard', 'moodboard']))]],
  ['editing', 'Editing Suite', () => [...tools('edit', EDITING_TOOLS), ...tools('edit', EDIT_LABS), ...tools('edit', EDIT_RECORDS), ...tools('know', pick(SHELVES, ['export', 'printing', 'batch', 'apps']))]],
  ['equipment', 'Equipment Centre', () => [link('My kit', 'Cameras, lenses and extras.', 'you', '#2f6fed'), ...tools('know', pick(SHELVES, ['gear'])), link('Studio calculators', 'Depth of field and equivalent lenses.', 'studio/calculators', '#e2733b'), ...tools('create', pick(CREATE, ['maintenance'])), ...tools('work', [...pick(WORK, ['budget']), ...pick(BUSINESS, ['rentals'])]), ...tools('explore', pick(GAMES, ['lensid'])), ...tools('know', pick(SHELVES, ['cameras']))]],
  ['professional', 'Professional Hub', () => [...tools('work', BUSINESS), ...tools('work', WORK), ...tools('explore', pick(GAMES, ['decisions']))]],
  ['world', 'Photography World', () => [...tools('know', ONLINE), ...tools('explore', pick(GAMES, ['battle', 'contact', 'moment'])), link('Studio challenges', 'Settings puzzles.', 'studio/challenges', '#5f9e7a'), link('Streak and badges', 'Compete with your own record.', 'streak', '#8b90d6'), link('Instructor review', 'Swap submission and feedback files.', 'me', '#2f6fed'), link('The founder', 'Who made this and why.', 'founder', '#c9953f')]],
  ['workspace', 'My Workspace', () => [...tools('space', HQ), ...tools('space', SPACE), ...tools('space', [ACCOUNT, CONTACT]), ...tools('create', pick(CREATE, ['projects', 'portfolio', 'museum', 'calendar', 'places'])), link('Gallery', 'Your assignment photos.', 'gallery', '#4f93c4'), link('Journal', 'Notes after each shoot.', 'studio/journal', '#e2733b'), link('Profile', 'Kit, interests and goals.', 'you', '#c9953f'), link('Privacy and data', 'See, download or delete it.', 'you/privacy', '#8b90d6')]],
];
const NOTES = {
  intelligence: 'There is no AI model here. Analysis measures pixels and camera data; the coach follows written rules.',
  world: 'Public galleries, community critique, online competitions, clubs and mentors need accounts and moderation on a server. This site has none, so they are not here rather than faked.',
};

const card = (x) => `<a class="hubcard" href="#${x.href}" style="--g:${x.colour}"><h3>${x.name}</h3><p>${x.blurb}</p></a>`;
const header = (kicker, title, lead) => `<header class="pagehead"><p class="kicker">${kicker}</p><h1>${title}</h1><p class="lead">${lead}</p></header>`;
let toolIndex = null;
/** Look a tool up by its route, for pages that link to tools by href. */
export const findTool = (href) => (toolIndex ||= new Map(allTools().map((t) => [t.href, t]))).get(href);
const allTools = () => Object.entries(PAGES).flatMap(([base, p]) => p.groups.flatMap(([, list]) => tools(base, list)));

const DOORS = [ // what do you want to do?
  ['Try camera settings', 'Virtual camera, depth of field, lighting, flash and games.', 'explore', '#2f6fed'],
  ['Check my photo', 'Measure exposure, sharpness and composition on your own picture.', 'analyse/photo', '#c9953f'],
  ['Edit a photo', 'Curves, colour, crop, black and white, before and after.', 'edit', '#5f9e7a'],
  ['Make something', 'Daily challenge, missions, projects, portfolio and the weekly class.', 'create', '#e0743a'],
  ['Look something up', 'Terms, composition, lighting, genres and outside resources.', 'know', '#8b90d6'],
  ['Photography as work', 'Quotes, invoices, clients, contracts and careers.', 'work', '#c06c9d'],
];
export function practiseView(root) {
  root.innerHTML = `${header('Practise', 'What do you want to do?', 'Pick one. Each opens a short list of tools.')}
    <div class="hubgrid doors">${DOORS.map(([t, d, href, g]) => `<a class="hubcard" href="#${href}" style="--g:${g}"><h3>${t}</h3><p>${d}</p></a>`).join('')}</div>
    <p class="row"><a class="btn" href="#menu">Search everything</a><a class="btn" href="#create/daily">Today’s challenge</a></p>`;
}

export function menuView(root, { area, state = {} }) {
  root.innerHTML = `${header('Everything', 'The Photography Institute', 'Eight departments. Every stage of photography.')}
    <label class="field search">Search lessons, tools, terms and missions<input type="search" id="q" autocomplete="off"></label><div class="chips kinds" role="group" aria-label="Filter results">${['All', 'Lesson', 'Tool', 'Glossary', 'Guide', 'Mission', 'Project', 'Note'].map((k, i) => `<button type="button" class="pill ${i ? '' : 'on'}" data-kind="${k}" aria-pressed="${!i}"><span>${k}</span></button>`).join('')}</div><div class="hubgrid results" aria-live="polite"></div>
    ${area ? `<nav class="areas">${AREAS.map(([id, name]) => `<a href="#menu/${id}" ${area === id ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>` : ''}
    <div class="menubody">${area ? AREAS.filter(([id]) => id === area).map(([id, name, list]) => `<section class="block"><div class="blockhead"><h2>${name}</h2><a class="more" href="#menu">All departments</a></div><div class="hubgrid">${list().map(card).join('')}</div>${NOTES[id] ? `<p class="muted">${NOTES[id]}</p>` : ''}</section>`).join('') : `<div class="hubgrid depts">${AREAS.map(([id, name, list], i) => { const items = list(); return `<a class="hubcard" href="#menu/${id}" style="--g:${['#2f6fed', '#c9953f', '#5f9e7a', '#8b90d6', '#c06c9d', '#e0743a', '#4f93c4', '#7a8f3a'][i % 8]}"><h3>${name}</h3><p>${items.length} pages · ${esc(items.slice(0, 3).map((x) => x.name).join(', '))}</p></a>`; }).join('')}</div>`}</div>`;
  const index = [...buildIndex(allTools()), ...Object.entries(state.notes || {}).filter(([h]) => /^[a-z]+(\/[a-z0-9]+){0,2}$/i.test(h)).map(([href, n]) => ({ kind: 'Note', title: n.title, href, text: `${n.title} ${n.text} note`.toLowerCase() }))];
  let kind = 'All';
  const run = () => {
    const term = $('#q', root).value, found = search(index, term, kind);
    $('.results', root).innerHTML = found.map((f) => `<a class="hubcard" href="#${f.href}" style="--g:var(--orange)"><p class="kicker">${f.kind}</p><h3>${esc(f.title)}</h3></a>`).join('') || (term.trim() ? '<p class="muted">Nothing found.</p>' : '');
  };
  $('#q', root).oninput = run;
  $('.kinds', root).onclick = (e) => { const b = e.target.closest('[data-kind]'); if (!b) return; kind = b.dataset.kind; root.querySelectorAll('[data-kind]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); run(); };
}

export function hubView(root, { base, id, state, persist }) {
  const page = PAGES[base], item = page.groups.flatMap(([, list]) => list).find((x) => x.id === id);
  if (!item) {
    const many = page.groups.length > 1, ids = page.groups.map(([name]) => name.toLowerCase().replace(/[^a-z]+/g, '-'));
    root.innerHTML = `${header('Shutterpath', page.title, page.lead)}${many ? tabsHtml(page.groups.map(([name, list], i) => [ids[i], `${name} <small>${list.length}</small>`]), 0, `${page.title} sections`) : ''}${page.groups.map(([, list], i) => many ? panelHtml(ids[i], `<div class="hubgrid">${tools(base, list).map(card).join('')}</div>`, i === 0) : `<section class="block"><div class="hubgrid">${tools(base, list).map(card).join('')}</div></section>`).join('')}`;
    if (many) wireTabs(root);
    return;
  }
  { const c = cur(state), k = `${base}/${id}`; if (!c.tried[k]) { c.tried[k] = Date.now(); persist(); } }
  const lessons = (item.lessons || []).map((lid) => LESSON_LIST.find((l) => l.id === lid)).filter(Boolean);
  const skill = ['explore', 'edit'].includes(base) && lessons[0] ? skillOfLesson(lessons[0].id) : null, missions = skill ? MISSIONS.filter((m) => m.skill === skill).slice(0, 3) : [];
  root.innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="#menu">All</a> / <a href="#${base}">${page.title}</a> / <span>${item.name}</span></nav>${header(page.title, item.name, item.blurb)}<div class="hubbody"></div>
    ${missions.length ? `<section class="block"><div class="blockhead"><h2>Try it for real</h2></div><div class="chips">${missions.map((m) => `<a class="pill" href="#create/missions"><span>${esc(m.name)}</span></a>`).join('')}</div></section>` : ''}
    ${lessons.length ? `<section class="block"><div class="blockhead"><h2>Learn the idea behind it</h2></div><div class="chips">${lessons.map((l) => `<a class="pill" href="#lesson/${l.id}"><span>${esc(l.title)}${state.done[l.id] ? ' ✓' : ''}</span></a>`).join('')}</div></section>` : ''}${connectionsHtml(`${base}/${id}`, item.lessons || [], state)}`;
  item.render($('.hubbody', root), { state, persist });
  if (base !== 'space') pageExtras(root, { state, persist }, `${base}/${id}`, item.name);
}
export function universeView(root, ctx) {
  root.innerHTML = `${header('Analyse', 'Photography universe', 'Your skills as one connected map.')}<div class="hubbody"></div>`;
  universe($('.hubbody', root), ctx);
}
