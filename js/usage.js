// Anonymous usage counts. Off until the person says yes. Sends only a random id and five counts:
// no name, email, answers, notes or photos. Totals can be read only by the signed-in owner.
import { CLOUD } from './cloud-config.js';
import * as C from './cloud.js';
import * as CU from './curriculum.js';
import { LESSON_LIST } from './content.js';
import { $, esc, h } from './util.js';

const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
const count = (o) => Object.values(o || {}).filter(Boolean).length;
/** The five counts that may be sent. Pure, so it is easy to check. */
export function snapshot(state) {
  const c = state.cur || {};
  return {
    p_lessons: n(LESSON_LIST.filter((l) => state.done?.[l.id]).length, 100),
    p_modules: n(count(Object.fromEntries(Object.entries(c.tests || {}).map(([k, t]) => [k, t?.passed]))), 12),
    p_tasks: n(count(c.practical), 100),
    p_reflections: n(count(c.reflect), 100),
  };
}
const uuid = () => globalThis.crypto?.randomUUID?.() || null;
export const isOn = (state) => state.usage?.on === true;
export const undecided = (state) => state.usage?.on === undefined;
export function choose(state, on) {
  state.usage = { ...(state.usage || {}), on };
  if (on && !state.usage.id) state.usage.id = uuid();
  if (!on) { delete state.usage.id; delete state.usage.sent; }
}

/** Sends the counts at most once a day, or sooner when they change. Fails quietly. */
export function report(state, { now = Date.now(), send = post } = {}) {
  if (!isOn(state) || !state.usage.id || !C.ready()) return false;
  const snap = snapshot(state), key = JSON.stringify(snap), day = new Date(now).toISOString().slice(0, 10), u = state.usage;
  if (u.sent?.day === day && u.sent?.key === key) return false;
  u.sent = { day, key };
  send({ p_device: u.id, ...snap });
  return true;
}
async function post(args) {
  try { await fetch(`${CLOUD.url}/rest/v1/rpc/report_usage`, { method: 'POST', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), keepalive: true }); } catch { /* offline: try again tomorrow */ }
}

export function consentCard(state, { persist, onDone }) {
  const card = h(`<section class="panel consent" aria-label="Anonymous usage counts"><h2 class="label">Help count Shutterpath users?</h2>
    <p>Share a few anonymous numbers: how many lessons and modules you have finished, and how many days you use the app. No name, email, answers, notes or photos are sent, and nothing identifies you. You can change this under Privacy and data.</p>
    <div class="row"><button type="button" class="btn primary" data-yes>Share counts</button><button type="button" class="btn" data-no>No thanks</button></div></section>`);
  $('[data-yes]', card).onclick = () => { choose(state, true); report(state); persist(); card.remove(); onDone?.(true); };
  $('[data-no]', card).onclick = () => { choose(state, false); persist(); card.remove(); onDone?.(false); };
  return card;
}

/* ------------------------------------------------------------ owner page */
const bars = (rows, total) => `<ul class="bars">${rows.map(([label, v]) => `<li><span>${esc(label)}</span><i style="--w:${total ? Math.round(v / total * 100) : 0}%"></i><b>${v}</b></li>`).join('')}</ul>`;
const stat = (label, v, note = '') => `<div class="figure"><b>${esc(String(v))}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
export function summaryHtml(s) {
  const days = [...Array(30)].map((_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return [d.slice(5), +(s.new_by_day?.[d] || 0)]; });
  const maxd = Math.max(1, ...days.map((d) => d[1]));
  const lessons = Object.entries(s.by_lessons || {}), mods = [...Array(13)].map((_, i) => [String(i), +(s.by_modules?.[i] || 0)]);
  return `<div class="figures">${stat('Devices counted', s.total, 'only people who said yes')}${stat('Active today', s.today)}${stat('Active this week', s.week)}${stat('Active this month', s.month)}${stat('New this week', s.new_week)}${stat('Came back on another day', s.returning)}</div>
  <section class="panel"><h2 class="label">Progress</h2><div class="figures">${stat('Finished at least one lesson', s.started)}${stat('Average lessons done', s.avg_lessons, 'of 51')}${stat('Lessons finished, all users', s.lessons_total)}${stat('Module tests passed', s.modules_total)}${stat('Practical tasks done', s.tasks_total)}${stat('Reflections written', s.reflections_total)}</div></section>
  <section class="panel"><h2 class="label">How many lessons people have done</h2>${bars(lessons, s.total)}</section>
  <section class="panel"><h2 class="label">Modules passed per person</h2>${bars(mods, s.total)}</section>
  <section class="panel"><h2 class="label">New devices per day, last 30 days</h2><div class="daybars" role="img" aria-label="New devices per day">${days.map(([d, v]) => `<i title="${d}: ${v}" style="--h:${Math.round(v / maxd * 100)}%"></i>`).join('')}</div><p class="muted">Oldest on the left. Peak ${maxd} a day.</p></section>
  <p class="muted">These are minimum counts. They include only people who chose to share, and one person on two browsers counts twice. The server also sees an IP address in its ordinary logs, which this page cannot show.</p>`;
}
export async function statsView(root) {
  root.innerHTML = `<header class="pagehead"><p class="kicker">Owner</p><h1>How Shutterpath is used</h1><p class="lead">Totals from people who chose to share anonymous counts.</p></header><div id="stats"></div>`;
  const box = $('#stats', root);
  if (!C.ready()) { box.innerHTML = '<p class="panel">Cloud is not connected, so there are no totals to show.</p>'; return; }
  if (!C.signedIn()) { box.innerHTML = '<section class="panel"><p>Sign in with your cloud account to see the totals. Only the owner account can read them.</p><a class="btn primary" href="#space/cloud">Account and cloud save</a></section>'; return; }
  box.innerHTML = '<p class="muted">Loading…</p>';
  try { box.innerHTML = summaryHtml(await C.rpc('usage_summary', {})); } catch (e) {
    if (e.status === 401 || e.status === 403 || /not allowed/i.test(e.message)) {
      box.innerHTML = '<section class="panel"><p>This account is not the owner yet. If nobody has claimed ownership, you can claim it now. Do this before anyone else can sign up.</p><button type="button" class="btn primary" data-claim>Make this account the owner</button><p class="error" role="alert"></p></section>';
      $('[data-claim]', box).onclick = async () => {
        try { if (await C.rpc('claim_owner', {})) return statsView(root); $('.error', box).textContent = 'Someone else is already the owner.'; } catch (err) { $('.error', box).textContent = err.message; }
      };
    } else box.innerHTML = `<p class="panel error" role="alert">${esc(e.message)}</p>`;
  }
}
