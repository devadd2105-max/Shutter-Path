// The nine areas of Shutterpath and the frame around each tool in them.
import { LESSON_LIST } from './content.js';
import { EXPERIMENTS } from './experiments.js';
import { LABS, EDIT_LABS } from './labs.js';
import { GAMES } from './games.js';
import { CREATE } from './create.js';
import { EDITING_TOOLS } from './edit.js';
import { WORK, universe, buildIndex, search } from './work.js';
import { $, esc } from './util.js';

const link = (name, blurb, href, colour = '#9a9a9a') => ({ name, blurb, href, colour });
const tools = (base, list) => list.map((x) => ({ ...x, href: `${base}/${x.id}` }));
const pick = (list, ids) => ids.map((id) => list.find((x) => x.id === id));

/** Route prefixes that hold tools. */
export const PAGES = {
  explore: { title: 'Experiment', lead: 'Change one thing and watch what happens. Nothing here can be broken.', groups: [['Simulators', EXPERIMENTS], ['Labs', LABS], ['Games', GAMES]] },
  create: { title: 'Create', lead: 'Things to shoot, plan, sequence and show.', groups: [['Create', CREATE]] },
  edit: { title: 'Edit', lead: 'Learn what each adjustment does, then apply it in your own editor.', groups: [['Editing apps', EDITING_TOOLS], ['Editing labs', EDIT_LABS]] },
  work: { title: 'Work', lead: 'The business side of photography.', groups: [['Professional', WORK]] },
};
const AREAS = [
  ['learn', 'Learn', () => [link('Journey', 'Seven chapters, 29 lessons.', 'path', '#d25555'), link('Library', 'Guides, glossary, photographers, history and cheat sheets.', 'library', '#c9953f'), link('Daily', 'Photo of the day, news and facts.', 'daily', '#8b90d6'), link('Your quiz', 'Built from your answers.', 'quiz', '#5f9e7a')]],
  ['shoot', 'Shoot', () => [...tools('create', pick(CREATE, ['daily', 'missions', 'planner', 'roulette'])), link('Settings assistant', 'Starting settings for your kit.', 'analyse/settings', '#4f93c4'), ...tools('explore', pick(LABS, ['golden', 'camera'])), link('Studio calculators', 'Depth of field and equivalent lenses.', 'studio/calculators', '#e2733b')]],
  ['edit', 'Edit', () => [...tools('edit', EDITING_TOOLS), ...tools('edit', EDIT_LABS.slice(0, 3))]],
  ['analyse', 'Analyse', () => [link('Photo analysis', 'Measure your own photographs.', 'analyse/photo', '#d25555'), link('Coach', 'Rule-based answers for your level.', 'analyse/coach', '#c9953f'), link('Skills', 'What your results show.', 'analyse/skills', '#8b90d6'), link('Skill map', 'How the ideas connect.', 'universe', '#5f9e7a')]],
  ['organise', 'Organise', () => [...tools('create', pick(CREATE, ['portfolio', 'museum', 'moodboard', 'calendar', 'places', 'maintenance'])), link('Gallery', 'Your assignment photos.', 'gallery', '#4f93c4'), link('Journal', 'Notes after each shoot.', 'studio/journal', '#e2733b')]],
  ['connect', 'Connect', () => [link('Instructor review', 'Swap submission and feedback files.', 'me', '#d25555'), ...tools('create', pick(CREATE, ['portfolio'])), link('The founder', 'Who made this and why.', 'founder', '#c9953f')]],
  ['work', 'Work', () => tools('work', WORK)],
  ['compete', 'Compete', () => [...tools('explore', pick(GAMES, ['battle', 'contact', 'moment', 'decisions'])), link('Streak and badges', 'Compete with your own record.', 'streak', '#8b90d6'), link('Studio challenges', 'Settings puzzles.', 'studio/challenges', '#5f9e7a')]],
  ['develop', 'Develop', () => [link('Your path', 'What to do next, and why.', 'analyse', '#d25555'), link('Profile', 'Kit, interests and goals.', 'you', '#c9953f'), ...tools('create', pick(CREATE, ['projects', 'storyboard', 'museum'])), link('Privacy and data', 'See, download or reset it.', 'you/privacy', '#8b90d6')]],
];
const CONNECT_NOTE = 'Public galleries, community critique, online competitions, clubs and mentors need accounts and moderation on a server. This site has none, so they are not here rather than faked.';

const card = (x) => `<a class="hubcard" href="#${x.href}" style="--g:${x.colour}"><h3>${x.name}</h3><p>${x.blurb}</p></a>`;
const header = (kicker, title, lead) => `<header class="pagehead"><p class="kicker">${kicker}</p><h1>${title}</h1><p class="lead">${lead}</p></header>`;
const allTools = () => Object.entries(PAGES).flatMap(([base, p]) => p.groups.flatMap(([, list]) => tools(base, list)));

export function menuView(root, { area }) {
  root.innerHTML = `${header('Everything', 'Photography OS', 'Nine areas. Every stage of photography.')}
    <label class="field search">Search lessons, tools, terms and missions<input type="search" id="q" autocomplete="off"></label><div class="hubgrid results" aria-live="polite"></div>
    <nav class="areas">${AREAS.map(([id, name]) => `<a href="#menu/${id}" ${area === id ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
    <div class="menubody">${AREAS.filter(([id]) => !area || id === area).map(([id, name, list]) => `<section class="block"><div class="blockhead"><h2>${name}</h2></div><div class="hubgrid">${list().map(card).join('')}</div>${id === 'connect' ? `<p class="muted">${CONNECT_NOTE}</p>` : ''}</section>`).join('')}</div>`;
  const index = buildIndex(allTools());
  $('#q', root).oninput = (e) => {
    const found = search(index, e.target.value);
    $('.results', root).innerHTML = found.map((f) => `<a class="hubcard" href="#${f.href}" style="--g:var(--orange)"><p class="kicker">${f.kind}</p><h3>${esc(f.title)}</h3></a>`).join('') || (e.target.value.trim() ? '<p class="muted">Nothing found.</p>' : '');
  };
}

export function hubView(root, { base, id, state, persist }) {
  const page = PAGES[base], item = page.groups.flatMap(([, list]) => list).find((x) => x.id === id);
  if (!item) {
    root.innerHTML = `${header('Shutterpath', page.title, page.lead)}${page.groups.map(([name, list]) => `<section class="block">${page.groups.length > 1 ? `<div class="blockhead"><h2>${name}</h2></div>` : ''}<div class="hubgrid">${tools(base, list).map(card).join('')}</div></section>`).join('')}`;
    return;
  }
  const lessons = (item.lessons || []).map((lid) => LESSON_LIST.find((l) => l.id === lid)).filter(Boolean);
  root.innerHTML = `<p><a class="more" href="#${base}">All of ${page.title}</a></p>${header(page.title, item.name, item.blurb)}<div class="hubbody"></div>
    ${lessons.length ? `<section class="block"><div class="blockhead"><h2>Learn the idea behind it</h2></div><div class="chips">${lessons.map((l) => `<a class="pill" href="#lesson/${l.id}"><span>${esc(l.title)}${state.done[l.id] ? ' ✓' : ''}</span></a>`).join('')}</div></section>` : ''}`;
  item.render($('.hubbody', root), { state, persist });
}
export function universeView(root, ctx) {
  root.innerHTML = `${header('Analyse', 'Photography universe', 'Your skills as one connected map.')}<div class="hubbody"></div>`;
  universe($('.hubbody', root), ctx);
}
