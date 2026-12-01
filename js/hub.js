// The Experiments page: an index of everything to play with, and the frame around each one.
import { LESSON_LIST } from './content.js';
import { EXPERIMENTS } from './experiments.js';
import { $, esc } from './util.js';

export const SECTIONS = [['experiments', 'Experiments', EXPERIMENTS]];
export const findItem = (id) => SECTIONS.flatMap(([, , list]) => list).find((x) => x.id === id);

export function hubView(root, { id, state, persist }) {
  const item = findItem(id);
  const header = (kicker, title, lead) => `<header class="pagehead"><p class="kicker">${kicker}</p><h1>${title}</h1><p class="lead">${lead}</p></header>`;
  if (!item) {
    root.innerHTML = `${header('Explore', 'Experiments', 'Change one thing and watch what happens. Nothing here can be broken.')}${SECTIONS.map(([sid, name, list]) => `<section class="block" id="sec-${sid}">${SECTIONS.length > 1 ? `<div class="blockhead"><h2>${name}</h2></div>` : ''}<div class="hubgrid">${list.map((x) => `<a class="hubcard" href="#explore/${x.id}" style="--g:${x.colour}"><h3>${x.name}</h3><p>${x.blurb}</p></a>`).join('')}</div></section>`).join('')}`;
    return;
  }
  const lessons = (item.lessons || []).map((lid) => LESSON_LIST.find((l) => l.id === lid)).filter(Boolean);
  root.innerHTML = `<p><a class="more" href="#explore">All experiments</a></p>${header('Explore', item.name, item.blurb)}<div class="hubbody"></div>
    ${lessons.length ? `<section class="block"><div class="blockhead"><h2>Learn the idea behind it</h2></div><div class="chips">${lessons.map((l) => `<a class="pill" href="#lesson/${l.id}"><span>${esc(l.title)}${state.done[l.id] ? ' ✓' : ''}</span></a>`).join('')}</div></section>` : ''}`;
  item.render($('.hubbody', root), { state, persist });
}
