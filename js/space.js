// Your workspace: bookmarks, notes, recently viewed and display settings.
import { $, esc } from './util.js';

const LINK = /^[a-z]+(\/[a-z0-9]+){0,2}$/i;
export function remember(state, href, title) {
  if (!LINK.test(href)) return;
  state.recent = [{ href, title }, ...(state.recent || []).filter((r) => r.href !== href)].slice(0, 20);
}
export const isMarked = (state, href) => (state.bookmarks || []).some((b) => b.href === href);
export function toggleMark(state, href, title) {
  state.bookmarks = isMarked(state, href) ? state.bookmarks.filter((b) => b.href !== href) : [...(state.bookmarks || []), { href, title }];
  return isMarked(state, href);
}
/** A bookmark button and a private note under a page. */
export function pageExtras(root, { state, persist }, href, title) {
  remember(state, href, title); persist();
  const box = document.createElement('section'); box.className = 'block extras';
  box.innerHTML = `<button type="button" class="btn" data-mark aria-pressed="${isMarked(state, href)}"></button><details class="note"><summary>My note on this page</summary><textarea maxlength="4000" aria-label="My note"></textarea></details>`;
  const b = $('[data-mark]', box), paint = () => { const on = isMarked(state, href); b.textContent = on ? '★ Bookmarked' : '☆ Bookmark'; b.setAttribute('aria-pressed', on); };
  const area = $('textarea', box); area.value = state.notes?.[href]?.text || ''; if (area.value) $('details', box).open = true;
  b.onclick = () => { toggleMark(state, href, title); persist(); paint(); };
  area.oninput = () => { state.notes ||= {}; if (area.value.trim()) state.notes[href] = { title, text: area.value }; else delete state.notes[href]; persist(); };
  paint(); root.append(box);
}

export function applyAccess(state, root = document.documentElement) {
  const a = state.access || {};
  root.style.fontSize = a.size && a.size !== '100' ? `${+a.size}%` : '';
  root.classList.toggle('contrast', !!a.contrast); root.classList.toggle('calm', !!a.calm); root.classList.toggle('underline', !!a.underline);
}

const links = (list, empty) => (list.length ? `<ul>${list.filter((x) => LINK.test(x.href)).map((x) => `<li><a href="#${x.href}">${esc(x.title)}</a></li>`).join('')}</ul>` : `<p class="muted">${empty}</p>`);
function saved(box, { state }) {
  const notes = Object.entries(state.notes || {});
  box.innerHTML = `<section class="panel"><h3>Bookmarks</h3>${links(state.bookmarks || [], 'Use the bookmark button under any lesson tool or article page.')}</section>
    <section class="panel"><h3>Notes</h3>${notes.length ? notes.filter(([h]) => LINK.test(h)).map(([h, n]) => `<p><a href="#${h}">${esc(n.title)}</a><br>${esc(n.text)}</p>`).join('') : '<p class="muted">No notes yet.</p>'}</section>
    <section class="panel"><h3>Recently viewed</h3>${links(state.recent || [], 'Nothing yet.')}</section>`;
}
function access(box, { state, persist }) {
  const a = (state.access ||= {});
  box.innerHTML = `<label class="field">Text size<select data-a="size">${['100', '115', '130', '150'].map((s) => `<option value="${s}" ${(a.size || '100') === s ? 'selected' : ''}>${s}%</option>`).join('')}</select></label>
    ${[['contrast', 'Higher contrast'], ['calm', 'Reduce motion'], ['underline', 'Underline all links']].map(([k, t]) => `<label class="tick"><input type="checkbox" data-a="${k}" ${a[k] ? 'checked' : ''}> ${t}</label>`).join('')}
    <p class="muted">Light and dark mode is the sun button at the top. Press / on a keyboard to search.</p>`;
  box.onchange = (e) => { const k = e.target.dataset.a; if (!k) return; a[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; persist(); applyAccess(state); };
}
const make = (id, name, blurb, colour, render) => ({ id, name, blurb, colour, render, lessons: [] });
export const SPACE = [
  make('saved', 'Bookmarks, notes and recent', 'Pick up where you left off.', '#d25555', saved),
  make('access', 'Display and accessibility', 'Text size, contrast and motion.', '#4f93c4', access),
];
