// The daily magazine, streak and notification screens.
import * as S from './store.js';
import * as P from './personal.js';
import { STORIES, storyOfDay, commonsSrc, commonsPage, livePicture } from './daily.js';
import { NEWS, NEWS_CHECKED, PUBLICATIONS } from './news.js';
import { notices, reminderIcs } from './notify.js';
import { ICONS } from './icons.js';
import { $, h, esc, download } from './util.js';

const head = (k, title, lead = '') => `<header class="pagehead"><p class="kicker">${k}</p><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
const niceDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const out = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const shot = (p, width = 1280) => `<figure class="plate story-photo"><img src="${esc(commonsSrc(p.file, width))}" alt="${esc(`${p.title}, ${p.year}`)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('figure').classList.add('missing');this.remove()"><figcaption>${out(commonsPage(p.file), `${esc(p.who)}, ${p.year} · public domain, Wikimedia Commons`)}</figcaption></figure>`;
export const newsItem = (n, full = true) => `<article><p class="kicker">${esc(n.kind)} · ${esc(n.from)} · ${niceDate(n.date)}</p><h3>${out(n.url, esc(n.title))}</h3>${full ? `<p>${esc(n.summary)}</p><p class="muted">Try: ${esc(n.study)}</p>` : ''}</article>`;
export const storyCard = (p = storyOfDay()) => `<section class="potd">${shot(p, 960)}<div><p class="kicker">Photo of the day · ${p.year}</p><h2>${esc(p.title)}</h2><p>${esc(p.story)}</p><a class="more" href="#daily">Read it and see today’s picture ${ICONS.arrow}</a></div></section>`;

/** Fills `box` with Wikimedia Commons' picture of the day once it arrives. */
export async function fillLive(box) {
  const pic = await livePicture();
  if (!box.isConnected) return;
  box.innerHTML = pic
    ? `<figure class="plate"><img src="${esc(pic.src)}" alt="${esc(pic.about || 'Wikimedia Commons picture of the day')}" referrerpolicy="no-referrer"></figure><p>${esc(pic.about)}</p><p class="muted">${esc(pic.artist)} · ${pic.licenceUrl ? out(pic.licenceUrl, esc(pic.licence)) : esc(pic.licence)} · ${out(pic.page, 'About this picture')}</p>`
    : '<p class="muted">Today’s picture could not be loaded. Check your connection and try again later.</p>';
}

export function dailyView(root, { tab = 'photo', state, persist }) {
  if (!['photo', 'archive', 'news'].includes(tab)) tab = 'photo';
  const tabs = [['photo', 'Photo of the day'], ['archive', 'The archive'], ['news', 'From the publications']];
  root.innerHTML = `${head('Daily', 'The Shutterpath journal', 'A picture and its story, a fresh frame from the world, and what photographers are talking about.')}<nav class="subnav" aria-label="Sections">${tabs.map(([id, name]) => `<a href="#daily/${id}" ${id === tab ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav><div id="daily"></div>`;
  const box = $('#daily', root), mark = (id) => { if (!state.seen[id]) { state.seen[id] = 1; persist(); } };
  if (tab === 'photo') {
    const p = storyOfDay();
    box.innerHTML = `<article class="storypage">${shot(p)}<p class="kicker">${p.year} · ${esc(p.who)}</p><h2>${esc(p.title)}</h2><p class="story">${esc(p.story)}</p><p class="panel"><b>Your turn.</b> ${esc(p.look)}</p></article>
      <section class="block"><div class="blockhead"><h2>Fresh today, from Wikimedia Commons</h2></div><div id="live" class="live"><p class="muted">Loading today’s picture…</p></div></section>`;
    mark(`photo:${S.dayKey(Date.now())}`); fillLive($('#live', box));
  }
  if (tab === 'archive') box.innerHTML = `<p class="muted">${STORIES.length} stories. A different one leads each day, then the cycle repeats.</p><div class="archive">${STORIES.map((p) => `<article class="panel">${shot(p, 640)}<p class="kicker">${p.year}</p><h2>${esc(p.title)}</h2><p>${esc(p.story)}</p><p class="muted">Try: ${esc(p.look)}</p></article>`).join('')}</div>`;
  if (tab === 'news') {
    box.innerHTML = `<p class="muted">Chosen and checked on ${niceDate(NEWS_CHECKED)}. This list is updated by hand, not live. Headlines are shortened in our words; follow the link for the full reporting.</p><div class="newslist">${NEWS.map((n) => newsItem(n)).join('')}</div>
      <section class="block"><div class="blockhead"><h2>Publications to follow</h2></div><ul class="plain">${PUBLICATIONS.map(([n, d, u]) => `<li><b>${out(u, n)}</b><small>${d}</small></li>`).join('')}</ul></section>`;
    mark(`news:${NEWS_CHECKED}`);
  }
}

export function streakView(root, { state, month }) {
  const now = new Date(), at = month || new Date(now.getFullYear(), now.getMonth(), 1);
  const streak = S.streak(state), best = S.longestStreak(state), total = Object.keys(state.days).length;
  const week = P.weekCount(state), target = P.weekTarget(state), today = S.dayKey(now);
  const next = S.MILESTONES.find((m) => m > best);
  root.innerHTML = `${head('Streak', streak ? `${streak} day${streak === 1 ? '' : 's'} in a row` : 'Start your streak', 'A day counts when you finish a lesson or a practice round, or submit a photo assignment for the first time.')}
    <div class="figures"><div><b>${streak}</b><span>current streak</span></div><div><b>${best}</b><span>longest streak</span></div><div><b>${total}</b><span>active day${total === 1 ? '' : 's'}</span></div><div><b>${week}<small>/${target}</small></b><span>lessons this week</span></div></div>
    <section class="panel calendar"><div class="calhead"><button class="btn" id="prev" aria-label="Previous month">‹</button><h2>${at.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><button class="btn" id="next" aria-label="Next month" ${at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() ? 'disabled' : ''}>›</button></div>
      <div class="days" aria-hidden="true">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => `<span class="dow">${d}</span>`).join('')}${S.monthCells(state, at.getFullYear(), at.getMonth()).map((c) => (c ? `<span class="day${c.active ? ' on' : ''}${c.key === today ? ' today' : ''}">${c.day}</span>` : '<span></span>')).join('')}</div>
      <p class="muted">${((n) => `${n} active day${n === 1 ? '' : 's'}`)(S.monthCells(state, at.getFullYear(), at.getMonth()).filter((c) => c?.active).length)} this month.</p></section>
    <section class="block"><div class="blockhead"><h2>Milestones</h2></div><ul class="milestones">${S.MILESTONES.map((m) => `<li class="${best >= m ? 'on' : ''}"><b>${m}</b><span>${best >= m ? 'reached' : 'days'}</span></li>`).join('')}</ul>${next ? `<p class="muted">${next - best} more day${next - best === 1 ? '' : 's'} beyond your best to reach ${next}.</p>` : ''}</section>`;
  const move = (by) => streakView(root, { state, month: new Date(at.getFullYear(), at.getMonth() + by, 1) });
  $('#prev', root).onclick = () => move(-1); $('#next', root).onclick = () => move(1);
}

export function inboxView(root, { state, due, persist, refresh, framed, toast }) {
  const list = notices(state, { due });
  root.innerHTML = `${head('Notifications', 'What needs your eye', 'Worked out from your progress while the app is open.')}
    <div class="row"><button class="btn" id="allread">Mark all as read</button></div>
    <ul class="notices">${list.map((n) => `<li class="${state.seen[n.id] ? 'read' : ''}"><a href="${n.href}" data-id="${esc(n.id)}"><b>${esc(n.title)}</b><small>${esc(n.body)}</small></a></li>`).join('')}</ul>
    <section class="panel"><h2>Daily reminder</h2><p>Shutterpath cannot send alerts while it is closed. Add a repeating reminder to your own calendar instead.</p>
      ${framed ? '<p class="muted">Downloads are blocked in this preview. Open the hosted app to get the file.</p>' : '<label class="field">Remind me at<input type="time" id="when" value="19:00"></label><button class="btn primary" id="ics">Download calendar reminder</button>'}</section>`;
  const read = (ids) => { const keep = {}; for (const n of list) if (state.seen[n.id] || ids.includes(n.id)) keep[n.id] = 1; state.seen = keep; persist(); };
  $('#allread', root).onclick = () => { read(list.map((n) => n.id)); refresh(); };
  root.querySelectorAll('[data-id]').forEach((a) => a.addEventListener('click', () => read([a.dataset.id])));
  const ics = $('#ics', root);
  if (ics) ics.onclick = () => {
    try { download('shutterpath-reminder.ics', reminderIcs($('#when', root).value, location.origin + location.pathname), 'text/calendar'); toast('Open the file to add it to your calendar.'); }
    catch (e) { toast(e.message); }
  };
}
