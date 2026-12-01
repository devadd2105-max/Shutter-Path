// Profiles kept in this browser. They keep people's progress apart on a shared device.
// This is NOT server authentication: anyone with access to the browser's storage can read the data.
export const ACCOUNTS = 'shutterpath.accounts';
export const OLD_KEY = 'shutterpath.v1';
export const progressKey = (id) => `${OLD_KEY}.${id}`;
const ITERATIONS = 210000;

export function loadAccounts(storage) {
  try { const a = JSON.parse(storage.getItem(ACCOUNTS)); if (Array.isArray(a?.users)) return a; } catch { /* start fresh */ }
  return { users: [], current: null };
}
const saveAccounts = (storage, a) => storage.setItem(ACCOUNTS, JSON.stringify(a));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export const canHash = () => !!globalThis.crypto?.subtle;
export async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITERATIONS }, key, 256));
}

export async function signUp(storage, { name, pass, role }) {
  const a = loadAccounts(storage), clean = String(name || '').trim().slice(0, 40);
  if (!clean) throw new Error('Enter a name.');
  if (a.users.some((u) => u.name.toLowerCase() === clean.toLowerCase())) throw new Error('That name is already used on this device. Sign in instead.');
  if (canHash() && String(pass || '').length < 6) throw new Error('Use a passcode of at least 6 characters.');
  const id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const salt = canHash() ? hex(crypto.getRandomValues(new Uint8Array(16))) : '';
  const user = { id, name: clean, role: role === 'instructor' ? 'instructor' : 'learner', salt, hash: salt ? await hashPass(pass, salt) : '' };
  // progress made before logins existed (or as a guest) moves to the first profile
  const old = storage.getItem(OLD_KEY);
  if (old && !a.users.length) { storage.setItem(progressKey(id), old); storage.removeItem?.(OLD_KEY); }
  a.users.push(user); a.current = id; saveAccounts(storage, a);
  return user;
}

export async function signIn(storage, id, pass) {
  const a = loadAccounts(storage), user = a.users.find((u) => u.id === id);
  if (!user) throw new Error('Choose a profile.');
  if (user.hash) {
    if (!canHash()) throw new Error('Open the app over https to sign in to this profile.');
    if (await hashPass(String(pass || ''), user.salt) !== user.hash) throw new Error('Wrong passcode.');
  }
  a.current = id; saveAccounts(storage, a);
  return user;
}
export function signOut(storage) { const a = loadAccounts(storage); a.current = null; saveAccounts(storage, a); }
export function currentUser(storage) { const a = loadAccounts(storage); return a.users.find((u) => u.id === a.current) || null; }
export function removeProfile(storage, id) {
  const a = loadAccounts(storage); a.users = a.users.filter((u) => u.id !== id); if (a.current === id) a.current = null;
  storage.removeItem?.(progressKey(id)); saveAccounts(storage, a);
}
