// Work, Organise and reference: money sums, business learning, search and the skill map.
import * as E from './engine.js';
import { UNITS, LESSON_LIST } from './content.js';
import { GLOSSARY, GUIDES } from './library.js';
import { MISSIONS, PROJECTS } from './bank.js';
import { $, esc } from './util.js';

const num = (name, text, value, step = 1) => `<label class="field">${text}<input name="${name}" type="number" min="0" step="${step}" value="${value}"></label>`;
const calc = (fields, run, lead) => (box) => {
  box.innerHTML = `<p class="muted">${lead}</p><form class="profile row">${fields.map((f) => num(...f)).join('')}</form><dl class="stats panel out" aria-live="polite"></dl>`;
  const form = $('form', box), draw = () => { const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, Math.max(0, +x || 0)])); $('.out', box).innerHTML = run(v).map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join(''); };
  form.oninput = draw; form.onsubmit = (e) => e.preventDefault(); draw();
};
const money = (n) => n.toFixed(2);
export const quote = ({ hours, edit, rate, travel, costs, margin }) => { const base = (hours + edit) * rate + travel + costs; return { base, total: base * (1 + margin / 100) }; };
export const printSize = (w, h, dpi) => [w / dpi * 2.54, h / dpi * 2.54];
export const storage = ({ shots, mb, shoots, copies }) => shots * mb * shoots * copies / 1000;

const pricing = calc([['hours', 'Shooting hours', 3, 0.5], ['edit', 'Editing hours', 4, 0.5], ['rate', 'Your hourly rate', 30], ['travel', 'Travel', 20], ['costs', 'Other costs (rental, prints)', 0], ['margin', 'Profit margin %', 20]],
  (v) => { const q = quote(v); return [['Cost of the job', money(q.base)], ['Quote', money(q.total)], ['Per shooting hour', v.hours ? money(q.total / v.hours) : '–']]; }, 'A starting point in your own currency. Taxes, insurance and licensing are not included.');
const printing = calc([['w', 'Width in pixels', 6000], ['h', 'Height in pixels', 4000], ['dpi', 'Pixels per inch', 300]], (v) => { const [a, b] = printSize(v.w, v.h, v.dpi || 1); return [['Print width', `${a.toFixed(1)} cm`], ['Print height', `${b.toFixed(1)} cm`]]; }, '300 for close viewing; 150 or less is often fine for large prints seen from a distance.');
const budget = calc([['shots', 'Photos per shoot', 500], ['mb', 'Size of each in MB', 30], ['shoots', 'Shoots a year', 24], ['copies', 'Copies kept', 3], ['rental', 'Rental per day', 40], ['days', 'Rental days a year', 4]], (v) => [['Storage needed a year', `${storage(v).toFixed(0)} GB`], ['Rental a year', money(v.rental * v.days)]], 'Storage and equipment rental. 3-2-1: three copies, two kinds of storage, one elsewhere.');

const GUIDE = (items, note) => (box) => { box.innerHTML = `${note ? `<p class="panel">${note}</p>` : ''}${items.map(([h, list]) => `<section class="panel"><h3>${h}</h3><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul></section>`).join('')}`; };
const legal = GUIDE([
  ['Copyright', ['In many countries the person who takes a photo owns it unless a contract or employment says otherwise.', 'Paying for a shoot does not by itself transfer ownership.', 'Check the law where you work.']],
  ['Licensing', ['A licence says who may use a picture, where, for how long and for what.', 'Wider use is normally worth more.', 'Put it in writing.']],
  ['Model and property releases', ['A release records permission to use someone’s likeness, especially commercially.', 'For anyone under age, a parent or guardian decides.', 'Editorial use often differs from advertising use.']],
  ['Contract basics', ['Scope and deliverables', 'Fee, deposit and payment date', 'Cancellation and rescheduling', 'Delivery date and licence']],
], 'General education, not legal advice. Have real contracts checked by someone qualified where you live.');
const careers = GUIDE([
  ['Paths', ['Event and wedding', 'Portrait and school', 'Product and food', 'Sports and news', 'Architecture and property', 'Retouching and editing', 'Teaching']],
  ['To get started', ['Build a focused set of 10 to 15 pictures', 'Assist an experienced photographer', 'Shoot for a club or community group with permission', 'Keep records of money from the first job']],
  ['Marketing and social media', ['Show the work you want to be hired for', 'Post consistently rather than constantly', 'Credit people and ask before posting them', 'Ask happy clients for referrals']],
]);
const templates = (box) => {
  const brief = 'SHOOT BRIEF\nClient:\nDate, time, place:\nPurpose of the pictures:\nMust-have shots:\nStyle references:\nDeliverables and deadline:\nWhere they will be used:\nPeople who need consent:\nFee and payment terms:\n';
  box.innerHTML = `<p class="muted">Copy, fill in and agree it before the day.</p><textarea class="template" rows="12" aria-label="Brief template">${brief}</textarea>`;
};

/* ------------------------------------------------------------ search */
export function search(index, q, kind = 'All') {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return !words.length ? [] : index.filter((i) => (kind === 'All' || i.kind === kind) && words.every((w) => i.text.includes(w))).slice(0, 40);
}
export function buildIndex(extra = []) {
  const item = (kind, title, href, more = '') => ({ kind, title, href, text: `${title} ${more} ${kind}`.toLowerCase() });
  return [
    ...LESSON_LIST.map((l) => item('Lesson', l.title, `lesson/${l.id}`, l.unit.title)),
    ...GLOSSARY.map((g) => item('Glossary', g[0], 'library/glossary', g[1])),
    ...GUIDES.map((g) => item('Guide', String(g.title || g[0]), 'library/guides', JSON.stringify(g))),
    ...MISSIONS.map((m) => item('Mission', m.name, 'create/missions', m.text)),
    ...PROJECTS.map((p) => item('Project', p.name, 'create/projects', p.text)),
    ...extra.map((x) => item('Tool', x.name, x.href, x.blurb)),
  ];
}

/* ---------------------------------------------------------- skill map */
export function universe(box, { state }) {
  const skills = E.allSkills(state), colour = (c) => (c.weak ? '#2f6fed' : { mastered: '#5f9e7a', secure: '#5f9e7a', practising: '#c9953f', learning: '#c9953f' }[c.level] || '#6b6b72');
  const pos = (i) => { const a = i / skills.length * Math.PI * 2 - Math.PI / 2; return [300 + Math.cos(a) * 215, 300 + Math.sin(a) * 215]; };
  const links = [['exposure', 'depth'], ['exposure', 'motion'], ['depth', 'lenses'], ['light', 'colour'], ['composition', 'story'], ['colour', 'editing'], ['focus', 'depth'], ['genres', 'story'], ['camera', 'focus']];
  box.innerHTML = `<p class="muted">Each node is a skill, coloured by your evidence: green secure, gold in progress, red needs work, grey not started. Tap one.</p>
    <svg class="universe" viewBox="0 0 600 600" role="img" aria-label="Map of photography skills">${skills.map((c, i) => { const [x, y] = pos(i); return `<line x1="300" y1="300" x2="${x}" y2="${y}" class="spoke"/>`; }).join('')}${links.map(([a, b]) => { const [x1, y1] = pos(skills.findIndex((s) => s.id === a)), [x2, y2] = pos(skills.findIndex((s) => s.id === b)); return `<path d="M${x1} ${y1} Q300 300 ${x2} ${y2}" class="link"/>`; }).join('')}
    <circle cx="300" cy="300" r="52" class="hub"/><text x="300" y="305" text-anchor="middle">You</text>
    ${skills.map((c, i) => { const [x, y] = pos(i); return `<g class="node" data-id="${c.id}" tabindex="0" role="button" aria-label="${c.name}"><circle cx="${x}" cy="${y}" r="${30 + c.score / 8}" fill="${colour(c)}"/><text x="${x}" y="${y + 58}" text-anchor="middle">${c.name.split(' ')[0]}</text><text x="${x}" y="${y + 5}" text-anchor="middle" class="pc">${c.score}</text></g>`; }).join('')}</svg>
    <div class="panel out" aria-live="polite"></div>`;
  const show = (id) => {
    const s = E.skillById(id), c = E.competency(state, id);
    $('.out', box).innerHTML = `<h3>${c.name}</h3><p>${esc(E.explain(id, E.profile(state).experience))}</p><p>${s.lessons.map((l) => `<a class="more" href="#lesson/${l}">${esc(LESSON_LIST.find((x) => x.id === l).title)}</a>`).join(' · ')}</p><p>${s.tools.map((t) => `<a class="btn" href="#${t}">Practise: ${t.split('/')[1]}</a>`).join(' ')}</p>`;
  };
  box.onclick = (e) => { const n = e.target.closest('.node'); if (n) show(n.dataset.id); };
  box.onkeydown = (e) => { if (e.key === 'Enter' && e.target.dataset?.id) show(e.target.dataset.id); };
  show((E.weaknesses(state)[0] || { id: 'composition' }).id);
}
export const unitCount = UNITS.length;

const make = (id, name, blurb, colour, render, lessons = ['u7l3']) => ({ id, name, blurb, colour, render, lessons });
export const WORK = [
  make('pricing', 'Quote calculator', 'Price a job from time and costs.', '#2f6fed', pricing),
  make('budget', 'Budget and storage planner', 'Rental, backups and space.', '#c9953f', budget),
  make('print', 'Print size calculator', 'How large your file can go.', '#8b90d6', printing, ['u7l2']),
  make('legal', 'Copyright, licensing and releases', 'The ideas to understand before paid work.', '#5f9e7a', legal),
  make('templates', 'Brief template', 'Agree the job in writing.', '#4f93c4', templates),
  make('careers', 'Careers and marketing', 'Where photography work comes from.', '#e2733b', careers),
];
