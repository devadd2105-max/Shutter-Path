// Optional account and cloud copy, using Supabase's REST interface. Nothing is sent until the user signs in and asks.
import { CLOUD } from './cloud-config.js';
import { readBackup } from './hq.js';
import { $, esc } from './util.js';

let slot = 'shutterpath.cloud';
export const MAX_SAVE = 1.8e6;
const store = () => globalThis.localStorage;
const session = () => { try { return JSON.parse(store().getItem(slot)); } catch { return null; } };
const keep = (s) => { try { s ? store().setItem(slot, JSON.stringify(s)) : store().removeItem(slot); } catch { /* storage blocked */ } };
/** A browser-safe key only: publishable, or a legacy anon token. */
export function usableKey(k) {
  if (/^sb_publishable_[\w-]+$/.test(k)) return true;
  try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon'; } catch { return false; }
}
export const ready = () => usableKey(CLOUD.key);

async function call(path, { method = 'GET', body, token, prefer } = {}) {
  const headers = { apikey: CLOUD.key, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (prefer) headers.Prefer = prefer;
  let res;
  try { res = await fetch(CLOUD.url + path, { method, headers, body: body && JSON.stringify(body) }); } catch { throw new Error('Could not reach the server. Check your connection.'); }
  const text = await res.text(); let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw Object.assign(new Error(data?.msg || data?.error_description || data?.message || `The server answered ${res.status}.`), { status: res.status });
  return data;
}

const fromTokens = (d, old = {}) => ({ ...old, access: d.access_token, refresh: d.refresh_token, expires: Date.now() + (d.expires_in || 3600) * 1000, id: d.user?.id || old.id, email: d.user?.email || old.email });
async function token() {
  let s = session(); if (!s) throw new Error('Sign in first.');
  if (s.expires - 60000 < Date.now()) {
    try { s = fromTokens(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } }), s); } catch (e) {
      if (e.status === 400 || e.status === 401) { keep(null); throw new Error('Your sign-in expired. Sign in again.'); }
      throw e;
    }
    keep(s);
  }
  return s;
}
/** Calls a database function as the signed-in person. Used by the owner's usage page. */
export async function rpc(fn, args) { const s = await token(); return call(`/rest/v1/rpc/${fn}`, { method: 'POST', token: s.access, body: args }); }
export const signedIn = () => !!session();
const here = () => encodeURIComponent(location.origin + location.pathname);
export const signUp = (email, password) => call(`/auth/v1/signup?redirect_to=${here()}`, { method: 'POST', body: { email, password } });
export const recover = (email) => call(`/auth/v1/recover?redirect_to=${here()}`, { method: 'POST', body: { email } });
export async function signIn(email, password) { keep(fromTokens(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }))); }
export async function signOut() {
  const s = session(); keep(null);
  if (s) try { await call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }); } catch { /* already gone here */ }
}

const body = (s, state, at) => {
  if (new TextEncoder().encode(JSON.stringify(state)).length > MAX_SAVE) throw new Error('Too large for cloud save. Delete some photo copies under Privacy and data.');
  return { user_id: s.id, data: state, updated_at: at };
};
export async function remote() {
  const s = await token();
  return (await call(`/rest/v1/saves?select=data,updated_at&user_id=eq.${s.id}`, { token: s.access }))[0] || null;
}
/** Overwrites the cloud copy. Only for a deliberate, confirmed save. */
export async function upload(state) {
  const s = await token();
  const rows = await call('/rest/v1/saves?on_conflict=user_id', { method: 'POST', token: s.access, prefer: 'resolution=merge-duplicates,return=representation', body: body(s, state, new Date().toISOString()) });
  keep({ ...session(), seen: rows[0].updated_at, stale: false });
}
/** Automatic save: writes only if the cloud copy is the one this device last saw. */
let queue = Promise.resolve();
/** Saves run one after another, so a slow one is not mistaken for another device. */
export function autoUpload(state) {
  const next = queue.then(() => writeIfUnchanged(state));
  queue = next.catch(() => {});
  return next;
}
async function writeIfUnchanged(state) {
  const s = await token(), row = body(s, state, new Date().toISOString());
  let rows = [];
  if (s.seen) rows = await call(`/rest/v1/saves?user_id=eq.${s.id}&updated_at=eq.${encodeURIComponent(s.seen)}`, { method: 'PATCH', token: s.access, prefer: 'return=representation', body: row });
  else try { rows = await call('/rest/v1/saves', { method: 'POST', token: s.access, prefer: 'return=representation', body: row }); } catch (e) { if (e.status !== 409) throw e; }
  if (!rows.length) { keep({ ...session(), auto: false, stale: true }); return false; }
  keep({ ...session(), seen: rows[0].updated_at });
  return true;
}
let timer;
/** Each profile on this device has its own sign-in. */
export function use(profile) { clearTimeout(timer); slot = `shutterpath.cloud:${profile}`; }
/** Called after each local save. */
export function changed(state, tell) {
  clearTimeout(timer);
  if (!ready() || !session()?.auto) return;
  timer = setTimeout(async () => {
    try { if (!(await autoUpload(state))) tell('Cloud save paused: the cloud copy changed on another device. Open Account and cloud save.'); } catch (e) { tell(`Not saved to the cloud. ${e.message}`); }
  }, 5000);
}
/** Stops automatic saving, e.g. before progress is wiped, so the cloud copy survives. */
export function pause() { clearTimeout(timer); if (session()) keep({ ...session(), auto: false }); }
export function forget() { clearTimeout(timer); signOut(); }

/* Email links come back with tokens or an error after the #. Take them out of the address at once. */
let arrived = null;
export function takeRedirect() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('access_token') && !p.has('error_description')) return null;
  history.replaceState(null, '', location.pathname + location.search);
  if (p.has('error_description')) return { message: p.get('error_description') };
  if (p.get('type') === 'recovery') { arrived = p.get('access_token'); return { recovery: true }; }
  return { message: 'Email confirmed. Sign in under My Workspace, Account and cloud save.' };
}
export const recovering = () => !!arrived;
export function recoveryView(box, done) {
  box.innerHTML = `<section class="panel"><h1>Choose a new password</h1><form><label class="field">New password<input name="p" type="password" minlength="8" required autocomplete="new-password"></label><div class="row"><button class="btn primary">Save password</button><button type="button" class="btn" data-skip>Cancel</button></div></form><p class="error" role="alert"></p></section>`;
  $('[data-skip]', box).onclick = () => { arrived = null; done(''); };
  $('form', box).onsubmit = async (e) => {
    e.preventDefault();
    try { await call('/auth/v1/user', { method: 'PUT', token: arrived, body: { password: e.target.p.value } }); arrived = null; done('Password changed. Sign in with the new one.'); } catch (err) { $('.error', box).textContent = err.message; }
  };
}

function render(box, { state, persist }) {
  if (!ready()) { box.innerHTML = `<section class="panel"><h3>Not switched on yet</h3><p>Accounts and cloud save are built but not connected. Your data stays in this browser. To move it, use <a href="#space/backup">Backup and storage</a>.</p></section>`; return; }
  const s = session();
  const run = (fn) => async (e) => {
    e?.preventDefault(); const note = $('.note-out', box), buttons = [...box.querySelectorAll('button')];
    buttons.forEach((b) => { b.disabled = true; }); note.textContent = 'Working…';
    try { const said = await fn(); if (box.contains(note)) note.textContent = said || ''; else $('.note-out', box).textContent = said || ''; } catch (err) { note.textContent = err.message; }
    buttons.forEach((b) => { b.disabled = false; });
  };
  if (!s) {
    box.innerHTML = `<section class="panel"><h3>Sign in</h3><form><label class="field">Email<input name="email" type="email" required autocomplete="email"></label><label class="field">Password (8 characters or more)<input name="password" type="password" minlength="8" required autocomplete="current-password"></label><div class="row"><button class="btn primary">Sign in</button><button type="button" class="btn" data-up>Create account</button><button type="button" class="btn" data-forgot>Forgot password</button></div></form><p class="note-out" role="status"></p></section>
      <p class="muted">Optional. This is separate from the profile on this device. Your email and password go to Supabase, which hosts the account. Nothing else is sent until you choose to save.</p>`;
    const f = $('form', box);
    f.onsubmit = run(async () => { await signIn(f.email.value, f.password.value); render(box, { state, persist }); });
    $('[data-up]', box).onclick = run(async () => { if (!f.reportValidity()) return ''; await signUp(f.email.value, f.password.value); return 'Check your email for a confirmation link, then sign in. If you already have an account, sign in instead.'; });
    $('[data-forgot]', box).onclick = run(async () => { if (!f.email.reportValidity()) return ''; await recover(f.email.value); return 'If that address has an account, a reset link is on its way.'; });
    return;
  }
  box.innerHTML = `<section class="panel"><h3>Signed in as ${esc(s.email || '')}</h3>${s.stale ? '<p class="error">Automatic saving stopped because the cloud copy changed elsewhere. Restore it, or save over it.</p>' : ''}
      <p>A cloud save holds this profile’s progress, notes, client records, location notes and small photo copies.</p>
      <div class="row"><button type="button" class="btn primary" data-push>Save to cloud</button><button type="button" class="btn" data-pull>Restore from cloud</button></div>
      <label class="tick"><input type="checkbox" data-auto ${s.auto ? 'checked' : ''}> Save to the cloud automatically after changes</label>
      <p class="muted">It never merges two devices. Restore on a device before working on it.</p><p class="note-out" role="status"></p></section>
    <section class="panel"><div class="row"><button type="button" class="btn" data-wipe>Delete cloud copy</button><button type="button" class="btn" data-out>Sign out</button></div></section>`;
  const sure = async () => { const r = await remote(); return !r || r.updated_at === session().seen || confirm(`The cloud copy from ${new Date(r.updated_at).toLocaleString()} will be replaced. Continue?`); };
  $('[data-push]', box).onclick = run(async () => { if (!(await sure())) return ''; await upload(state); return 'Saved to the cloud.'; });
  $('[data-auto]', box).onchange = run(async () => {
    const on = $('[data-auto]', box).checked;
    if (on) { if (!(await sure())) { $('[data-auto]', box).checked = false; return ''; } await upload(state); }
    keep({ ...session(), auto: on });
    return on ? 'Saved. Changes will now be saved automatically.' : 'Automatic saving is off.';
  });
  $('[data-pull]', box).onclick = run(async () => {
    const r = await remote(); if (!r) return 'There is no cloud copy yet.';
    const next = readBackup(JSON.stringify({ app: 'shutterpath', state: r.data }));
    if (!confirm(`Replace this profile with the cloud copy from ${new Date(r.updated_at).toLocaleString()}?`)) return '';
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, { xp: 0, days: {}, done: {}, doneAt: {}, review: {}, work: {}, seen: {}, name: '', prefs: null }, next);
    keep({ ...session(), seen: r.updated_at, stale: false }); persist();
    return 'Restored from the cloud.';
  });
  $('[data-wipe]', box).onclick = run(async () => {
    if (!confirm('Delete the cloud copy? Data on this device stays.')) return '';
    const t = await token();
    await call(`/rest/v1/saves?user_id=eq.${t.id}`, { method: 'DELETE', token: t.access });
    keep({ ...session(), seen: null, auto: false, stale: false }); $('[data-auto]', box).checked = false;
    return 'Cloud copy deleted. Your account still exists.';
  });
  $('[data-out]', box).onclick = run(async () => { await signOut(); render(box, { state, persist }); });
}
export const ACCOUNT = { id: 'cloud', name: 'Account and cloud save', blurb: 'Optional sign-in to move your data between devices.', colour: '#4f93c4', render, lessons: [] };
