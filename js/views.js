// The login screen, dashboard and gallery. Pure rendering: app.js passes in what to show.
import { UNITS, ASSIGNMENTS, LESSON_LIST } from './content.js';
import * as S from './store.js';
import * as A from './accounts.js';
import { cover, corners } from './art.js';
import { DRILLS } from './tips.js';
import { $, h, esc } from './util.js';

/* --------------------------------------------------------------- login */
export function loginView(root, storage, { onIn, onGuest }) {
  const users = A.loadAccounts(storage).users;
  let mode = users.length ? 'in' : 'up';
  const draw = (error = '') => {
    root.innerHTML = `<section class="login">
      <div class="hero">${cover(1, 'hero-art')}${corners}<div class="herotext"><p class="exif">f/2.8 · 1/250 s · ISO 100</p><h1>See light.<br>Then catch it.</h1><p>Short lessons, a camera you can play with, and real photo assignments.</p></div></div>
      <form class="card authcard" novalidate><div class="brandline"><img src="assets/icon.svg" alt="" width="36" height="36"><b>Shutterpath</b><button type="button" class="theme"></button></div>
        <div class="tabs" role="tablist"><button type="button" role="tab" data-m="in" aria-selected="${mode === 'in'}" ${users.length ? '' : 'disabled'}>Sign in</button><button type="button" role="tab" data-m="up" aria-selected="${mode === 'up'}">Create profile</button></div>
        ${mode === 'in'
    ? `<label class="field">Profile<select id="who">${users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}${u.role === 'instructor' ? ' (instructor)' : ''}</option>`).join('')}</select></label>`
    : `<label class="field">Your name<input id="name" maxlength="40" autocomplete="username"></label>
           <label class="field">I am<select id="role"><option value="learner">Learning photography</option><option value="instructor">Teaching it (instructor)</option></select></label>`}
        ${A.canHash() ? `<label class="field">Passcode${mode === 'up' ? ' (6 characters or more)' : ''}<input id="pass" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>` : '<p class="muted">Passcodes need an https address, so this profile will have none.</p>'}
        <p class="error" role="alert">${esc(error)}</p>
        <button class="btn primary wide" type="submit">${mode === 'in' ? 'Sign in' : 'Create profile'}</button>
        <button class="btn wide" type="button" id="guest">Look around as a guest</button>
        <p class="muted small">Profiles stay in this browser. They keep people's progress apart and are not a secure online account, so do not reuse a real password. A forgotten passcode cannot be recovered.</p>
        ${mode === 'in' ? '<button type="button" class="link" id="forget">Delete this profile</button>' : ''}
      </form></section>`;
    root.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; draw(); }; });
    $('#guest', root).onclick = onGuest;
    const del = $('#forget', root);
    if (del) del.onclick = () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Press again: this erases the profile and its photos'; return; }
      A.removeProfile(storage, $('#who', root).value); loginView(root, storage, { onIn, onGuest });
    };
    $('form', root).onsubmit = async (e) => {
      e.preventDefault(); const go = $('[type=submit]', root); go.disabled = true;
      const pass = $('#pass', root)?.value;
      try { onIn(mode === 'in' ? await A.signIn(storage, $('#who', root).value, pass) : await A.signUp(storage, { name: $('#name', root).value, role: $('#role', root).value, pass })); }
      catch (err) { const msg = err.name === 'QuotaExceededError' ? 'Browser storage is full.' : err.message; const el = $('.error', root); el.textContent = msg; go.disabled = false; }
    };
  };
  draw();
}

/* ----------------------------------------------------------- dashboard */
const ring = (frac, big, small) => `<div class="dial" style="--p:${Math.round(Math.min(1, frac) * 360)}deg"><div><b>${big}</b><span>${small}</span></div></div>`;

export function week(state, now = Date.now()) {
  return [...Array(7)].map((_, i) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return { label: 'SMTWTFS'[d.getDay()], full: d.toDateString(), xp: state.days[S.dayKey(d)] || 0 }; });
}
export const nextLesson = (state) => UNITS.flatMap((u, i) => u.lessons.map((l, j) => ({ u, l, i, j }))).find(({ l, i, j }) => !state.done[l.id] && S.lessonOpen(state, UNITS, i, j));
const photosOf = (state) => UNITS.flatMap((u, i) => (state.work[u.id]?.photos || []).filter(Boolean).map((p) => ({ ...p, unit: u, n: i })));

export function dashboardView(root, { state, user, due }) {
  const next = nextLesson(state), today = state.days[S.dayKey(Date.now())] || 0, days = week(state), max = Math.max(state.goal, ...days.map((d) => d.xp));
  const done = LESSON_LIST.filter((l) => state.done[l.id]).length, passed = UNITS.filter((u) => S.passedWork(state, u.id)).length, photos = photosOf(state).slice(-6).reverse();
  const task = UNITS.find((u) => S.workOpen(state, u) && !S.passedWork(state, u.id));
  const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const tip = DRILLS[Math.floor(Date.now() / S.DAY) % DRILLS.length];
  root.innerHTML = `<h1 class="hello">${hello}, ${esc(user.name)}</h1>
  <div class="dash">
    <a class="tile resume span2" href="${next ? `#lesson/${next.l.id}` : '#review'}">${cover(0, 'big')}${corners}<div class="over"><span class="exif">${next ? `LEVEL ${next.i + 1} · ${esc(next.u.title.toUpperCase())}` : 'ALL LESSONS DONE'}</span><h2>${next ? esc(next.l.title) : 'Keep your eye sharp'}</h2><span class="btn primary">${next ? (done ? 'Continue' : 'Start learning') : 'Practise'}</span></div></a>
    <section class="tile center"><h3>Today</h3>${ring(today / state.goal, today, `of ${state.goal} XP`)}<p class="muted">${today >= state.goal ? 'Goal reached.' : `${state.goal - today} XP to go`}</p></section>
    <section class="tile"><h3>This week</h3><div class="chart" role="img" aria-label="XP for the last 7 days: ${days.map((d) => `${d.full} ${d.xp}`).join(', ')}">${days.map((d) => `<div title="${d.full}: ${d.xp} XP"><i style="height:${d.xp / max * 100}%"></i><span>${d.label}</span></div>`).join('')}</div></section>
    <section class="tile stats4"><div><b>${S.streak(state)}</b><span>day streak</span></div><div><b>${state.xp}</b><span>total XP</span></div><div><b>${done}/${LESSON_LIST.length}</b><span>lessons</span></div><div><b>${passed}/${UNITS.length}</b><span>photo tasks</span></div></section>
    <section class="tile"><h3>Up next</h3>${task ? `<p><b>Photo task:</b> ${esc(ASSIGNMENTS[task.id].title)}</p><a class="btn" href="#assign/${task.id}">Open task</a>` : '<p class="muted">Finish a level to unlock its photo task.</p>'}${due ? `<p class="gap"><b>${due}</b> question${due > 1 ? 's' : ''} to review</p><a class="btn" href="#review">Review</a>` : ''}</section>
    <section class="tile span3"><div class="head"><h3>Your course</h3><a href="#path">Open the path</a></div><div class="rolls">${UNITS.map((u, i) => {
    const open = S.unitOpen(state, UNITS, i), n = u.lessons.filter((l) => state.done[l.id]).length;
    return `<a class="roll ${open ? '' : 'locked'}" href="#path/${u.id}" style="--u:${u.colour}">${cover(i)}<div><span class="exif">LEVEL ${i + 1}${open ? '' : ' · LOCKED'}</span><b>${esc(u.title)}</b><div class="frames" aria-label="${n} of ${u.lessons.length} lessons done">${u.lessons.map((l) => `<i class="${state.done[l.id] ? 'on' : ''}"></i>`).join('')}</div></div></a>`;
  }).join('')}</div></section>
    <section class="tile span2"><div class="head"><h3>Latest frames</h3><a href="#gallery">Gallery</a></div>${photos.length ? `<div class="strip">${photos.map((p) => `<img src="${esc(p.img)}" alt="${esc(p.label)}">`).join('')}</div>` : '<p class="muted">Your assignment photos will appear here.</p>'}</section>
    <section class="tile daily"><h3>Shot of the day</h3><p><b>${esc(tip[0])}</b></p><p class="muted">${esc(tip[1])}</p></section>
    ${user.role === 'instructor' ? '<section class="tile span3"><div class="head"><h3>Instructor desk</h3></div><p class="muted">Open your learners\' submission files, score them and send feedback back.</p><a class="btn" href="#instructor">Review submissions</a></section>' : ''}
  </div>`;
}

/* ------------------------------------------------------------- gallery */
export function galleryView(root, { state }) {
  const photos = photosOf(state);
  root.innerHTML = `<h1>Gallery</h1><p class="muted">${photos.length ? 'Every frame from your photo tasks. Select one to see it larger.' : 'Nothing here yet. Finish a level and shoot its photo task.'}</p><div class="contact"></div>${photos.length ? '' : '<a class="btn primary" href="#path">Go to the path</a>'}<dialog class="light"><img alt=""><p></p><form method="dialog"><button class="btn">Close</button></form></dialog>`;
  const dlg = $('dialog', root);
  photos.forEach((p, i) => {
    const b = h(`<button class="frame"><img src="${esc(p.img)}" alt="${esc(p.label)}"><span class="exif">${String(i + 1).padStart(2, '0')} · ${esc(p.unit.title)} · ${esc(p.label)}</span></button>`);
    b.onclick = () => { $('img', dlg).src = p.img; $('img', dlg).alt = p.label; $('p', dlg).textContent = [p.label, p.settings].filter(Boolean).join(' · '); dlg.showModal(); };
    $('.contact', root).append(b);
  });
}
