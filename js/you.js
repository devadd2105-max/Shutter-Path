// The learner's own pages: profile and privacy, path and skills, coach, settings assistant and photo analysis.
import * as E from './engine.js';
import * as U from './usage.js';
import { measure, advise, recurring, evolution, explainExif } from './measure.js';
import { parseExif } from './focal/exif.js';
import { analyze } from './focal/analyze.js';
import { evaluate } from './focal/checks.js';
import * as bridge from './bridge.js';
import { addXp, dayKey } from './store.js';
import { $, h, esc, download } from './util.js';

const head = (kicker, title, lead) => `<header class="pagehead"><p class="kicker">${kicker}</p><h1>${title}</h1><p class="lead">${lead}</p></header>`;
const section = (title, body) => `<section class="block"><div class="blockhead"><h2>${title}</h2></div>${body}</section>`;
const tabs = (base, items, on) => `<nav class="subnav">${items.map(([id, name]) => `<a href="#${base}${id ? `/${id}` : ''}" ${id === (on || '') ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const boxes = (name, options, on, type = 'checkbox') => `<div class="chips">${options.map(([v, t]) => `<label class="pill"><input type="${type}" name="${name}" value="${esc(v)}" ${(Array.isArray(on) ? on.includes(v) : on === v) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;

/* --------------------------------------------------------------- profile */
function profileForm(box, { state, persist, toast }) {
  const p = E.profile(state), cameras = p.cameras.map((c) => ({ ...c })), lenses = p.lenses.map((l) => ({ ...l }));
  box.innerHTML = `<form class="prefs profile">
    <fieldset><legend>Experience</legend>${boxes('experience', E.EXPERIENCE.map((x) => [x, cap(x)]), p.experience, 'radio')}</fieldset>
    <fieldset><legend>Cameras</legend><ul class="gear" data-list="cameras"></ul><div class="row"><select name="brand" aria-label="Brand">${E.BRANDS.map((b) => `<option>${b}</option>`).join('')}</select><input name="model" placeholder="Model" aria-label="Camera model" maxlength="40"><button type="button" class="btn" data-add="camera">Add camera</button></div></fieldset>
    <fieldset><legend>Lenses</legend><ul class="gear" data-list="lenses"></ul><div class="row"><input name="min" type="number" min="4" max="2000" placeholder="From mm" aria-label="Shortest focal length"><input name="max" type="number" min="4" max="2000" placeholder="To mm" aria-label="Longest focal length"><input name="f" type="number" min="0.7" max="32" step="0.1" placeholder="Widest f/" aria-label="Widest aperture"><label class="tick"><input type="checkbox" name="macro"> Macro</label><button type="button" class="btn" data-add="lens">Add lens</button></div></fieldset>
    <fieldset><legend>Other equipment</legend>${boxes('extras', E.EXTRAS.map((x) => [x, cap(x)]), p.extras)}</fieldset>
    <fieldset><legend>What you like photographing</legend>${boxes('interests', E.INTERESTS.map((x) => [x, cap(x)]), p.interests)}</fieldset>
    <fieldset><legend>Shooting style</legend>${boxes('styles', E.STYLES.map((x) => [x, cap(x)]), p.styles)}</fieldset>
    <fieldset><legend>Editing software</legend>${boxes('editors', E.EDITORS.map((x) => [x, x]), p.editors)}</fieldset>
    <fieldset><legend>I want to get better at</legend>${boxes('goals', E.SKILLS.map((s) => [s.id, s.name]), p.goals)}</fieldset>
    <fieldset><legend>How you like to learn</legend>${boxes('learning', E.LEARNING, p.learning, 'radio')}</fieldset>
    <fieldset><legend>Minutes a week</legend>${boxes('minutes', [['30', '30'], ['60', '60'], ['120', '120'], ['240', '240']], String(p.minutes), 'radio')}</fieldset>
    <label class="field">Your ambition (optional)<input name="ambition" maxlength="140" value="${esc(p.ambition)}" placeholder="e.g. photograph my school’s sports day well"></label>
    <button class="btn primary">Save profile</button></form>`;
  const form = $('form', box);
  form.querySelectorAll('fieldset').forEach((fs, i) => {
    const lg = fs.querySelector('legend'); if (!lg) return;
    const set = (shut) => { fs.classList.toggle('shut', shut); lg.setAttribute('aria-expanded', String(!shut)); };
    lg.setAttribute('role', 'button'); lg.tabIndex = 0; set(i >= 3);
    lg.onclick = () => set(!fs.classList.contains('shut'));
    lg.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lg.click(); } };
  });
  const draw = () => {
    $('[data-list=cameras]', box).innerHTML = cameras.map((c, i) => `<li>${esc(c.brand)} ${esc(c.model || '')}<button type="button" class="btn" data-rm="cameras" data-i="${i}" aria-label="Remove camera">Remove</button></li>`).join('') || '<li class="muted">None added: we assume a phone.</li>';
    $('[data-list=lenses]', box).innerHTML = lenses.map((l, i) => `<li>${l.min}${l.max && l.max !== l.min ? `–${l.max}` : ''} mm${l.f ? ` f/${l.f}` : ''}${l.macro ? ' macro' : ''}<button type="button" class="btn" data-rm="lenses" data-i="${i}" aria-label="Remove lens">Remove</button></li>`).join('') || '<li class="muted">No lenses added.</li>';
  };
  draw();
  box.onclick = (e) => {
    const rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]'), el = form.elements;
    if (rm) { (rm.dataset.rm === 'cameras' ? cameras : lenses).splice(+rm.dataset.i, 1); draw(); }
    if (add?.dataset.add === 'camera') { cameras.push({ brand: el.brand.value, model: el.model.value.trim().slice(0, 40) }); el.model.value = ''; draw(); }
    if (add?.dataset.add === 'lens') {
      const min = +el.min.value; if (!(min >= 4)) return el.min.focus();
      lenses.push({ min, max: +el.max.value || min, f: +el.f.value || 0, macro: el.macro.checked }); el.min.value = el.max.value = el.f.value = ''; el.macro.checked = false; draw();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault(); const d = new FormData(form);
    E.saveProfile(state, { experience: d.get('experience'), cameras, lenses, extras: d.getAll('extras'), interests: d.getAll('interests'), styles: d.getAll('styles'), editors: d.getAll('editors'), goals: d.getAll('goals'), learning: d.get('learning'), minutes: +d.get('minutes'), ambition: d.get('ambition').trim() });
    persist(); toast('Profile saved. Your path, challenges and tips have updated.');
  };
}
const MINE = ['notes', 'bookmarks', 'recent', 'records', 'shoots', 'places', 'mood', 'edits', 'maintenance', 'story', 'projects', 'journal', 'debate', 'exam', 'academy', 'plans', 'goalText', 'hidden', 'disputed', 'course', 'cards'];
function privacy(box, { state, persist, toast }) {
  box.innerHTML = `<label class="tick"><input type="checkbox" data-track ${E.tracking(state) ? 'checked' : ''}> Use my quiz and game answers to personalise (turning this off stops new records)</label>
    <label class="tick"><input type="checkbox" data-usage ${U.isOn(state) ? 'checked' : ''}> Share anonymous usage counts (lessons and modules finished, days used; no name, email, answers or photos)</label>
    <p class="muted">Your data stays in this browser unless you use cloud save. Photos are analysed on this device; if you ask, a small copy without location data is kept, and cloud save includes it. Location is never read.</p>
    <details><summary>See the data used to personalise</summary><pre class="data"></pre></details>
    <p class="muted">The reference search and weather tools contact outside services only when you press their buttons.</p>
    <div class="row"><button type="button" class="btn" data-dl>Download my data</button><button type="button" class="btn" data-mine>Delete my notes and records</button><button type="button" class="btn" data-reset>Reset recommendations</button><button type="button" class="btn" data-shots>Delete analysed photos</button></div>`;
  const data = () => JSON.stringify({ profile: E.profile(state), stats: state.stats || {}, asked: state.asked || [], challenges: state.challenges || {}, ...Object.fromEntries(MINE.filter((k) => state[k]).map((k) => [k, k === 'mood' ? `${state[k].length} pictures` : state[k]])), photos: (state.shots || []).map(({ thumb, ...s }) => s) }, null, 1);
  const show = () => { $('.data', box).textContent = data(); }; show();
  $('[data-usage]', box).onchange = (e) => { U.choose(state, e.target.checked); U.report(state); persist(); };
  $('[data-track]', box).onchange = (e) => { state.track = e.target.checked; persist(); };
  $('[data-dl]', box).onclick = () => download('shutterpath-my-data.json', data());
  $('[data-reset]', box).onclick = () => { if (confirm('Forget quiz and game results, coach questions and challenge history? Lessons you finished stay.')) { E.resetRecommendations(state); persist(); show(); toast('Recommendations reset.'); } };
  $('[data-mine]', box).onclick = () => { if (confirm('Delete your notes, bookmarks, history, journal, plans, places, moodboard and business records? This cannot be undone. Lessons and photos stay.')) { for (const k of MINE) delete state[k]; persist(); show(); toast('Deleted.'); } };
  $('[data-shots]', box).onclick = () => { if (confirm('Delete every analysed photo record?')) { delete state.shots; delete state.portfolio; persist(); show(); toast('Deleted.'); } };
}

/* ------------------------------------------------------------ path/skills */
export const recCards = (state, max = 99) => `<div class="hubgrid">${E.recommend(state).slice(0, max).map((r) => `<a class="hubcard" href="#${r.href}" style="--g:var(--orange)"><p class="kicker">${r.kind}</p><h3>${esc(r.title)}</h3><p>Why: ${esc(r.why)}</p></a>`).join('')}</div>`;
const LEVELS = { new: 'Not started', learning: 'Learning', practising: 'Practising', secure: 'Secure', mastered: 'Mastered' };
function skillsHtml(state) {
  return `<ul class="skills">${E.allSkills(state).map((c) => `<li class="${c.weak ? 'weak' : c.level}"><a href="#${E.skillById(c.id).tools[0]}"><b>${c.name}</b></a><span>${c.weak ? 'Needs work' : LEVELS[c.level]}</span><progress max="100" value="${c.score}" aria-label="${c.name}"></progress><small>${c.done}/${c.total} lessons${c.answers ? `, ${Math.round(c.accuracy * 100)}% of last ${c.answers} answers` : ''}</small></li>`).join('')}</ul>`;
}
function pathHtml(state) {
  const path = E.pathway(state), p = E.profile(state);
  const total = path.length + Object.keys(state.done).length;
  return `${section('Recommended for you', recCards(state, 3))}
    ${section(`Your path (${total ? Math.round(Object.keys(state.done).length / total * 100) : 0}% done)`, `<ol class="route">${path.slice(0, 5).map((x, i) => `<li class="${i ? '' : 'now'}"><a href="#lesson/${x.id}"><b>${esc(x.title)}</b></a><span>${x.revise ? 'Revision' : i ? 'Upcoming' : 'Current'}</span><small>${esc(x.why)}</small></li>`).join('') || '<li>Every lesson is done. Keep shooting.</li>'}</ol>`)}
    ${section('Explained at your level', (E.quizPlan(state).length ? E.quizPlan(state) : ['composition', 'exposure']).slice(0, 3).map((id) => `<p><b>${E.skillById(id).name}.</b> ${E.explain(id, p.experience)}</p>`).join(''))}
    ${section('Next milestones', `<ul class="plain">${E.milestones(state).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`)}`;
}

/* ----------------------------------------------------------------- coach */
function coachView(box, { state, persist }) {
  box.innerHTML = `<p class="muted">A rule-based coach, not artificial intelligence. It matches your question to the course and answers using your profile and results.</p>
    <form class="row ask"><input name="q" maxlength="200" aria-label="Your question" placeholder="e.g. How do I blur the background?" required><button class="btn primary">Ask</button></form><div class="answer" aria-live="polite"></div>`;
  $('form', box).onsubmit = (e) => {
    e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return;
    const a = E.coach(state, q);
    if (a.understood && E.tracking(state)) { state.asked = [...(state.asked || []), a.skill].slice(-30); persist(); }
    $('.answer', box).innerHTML = !a.understood ? `<p class="panel">${a.text}</p>` : `<div class="panel"><h2 class="label">${a.name}</h2><p class="big-text">${esc(a.text)}</p><p>${esc(a.gear)}</p>${a.settings ? settingsHtml(a.settings) : ''}${a.memory ? `<p class="muted">${a.memory}</p>` : ''}${evidence(state, a.skill)}<div class="row"><a class="btn" href="#${a.exercise}">Practise it</a><a class="btn" href="#lesson/${a.lesson}">Open the lesson</a></div></div>`;
  };
}
function evidence(state, skill) {
  const shots = (state.shots || []).filter((s) => s.tips.some((t) => t.skill === skill));
  if (!shots.length) return '';
  const last = shots.at(-1);
  return `<p><b>From your photographs:</b> ${shots.length} of ${state.shots.length} showed this. Latest (${esc(last.date)}): ${esc(last.tips.find((t) => t.skill === skill).text)}${last.exif ? ` Settings: ${esc(settingsLine(last.exif))}.` : ''}</p>`;
}
const settingsHtml = (r) => `<dl class="stats"><div><dt>Aperture</dt><dd>${r.aperture}</dd></div><div><dt>Shutter</dt><dd>${r.shutter}</dd></div><div><dt>ISO</dt><dd>${r.iso}</dd></div><div><dt>Focus</dt><dd>${r.focus}</dd></div></dl><p>${r.tip}</p>${r.notes.map((n) => `<p class="muted">${n}</p>`).join('')}<p class="muted small">${r.why}</p>`;
function assistant(box, { state }) {
  box.innerHTML = `<label class="field">What are you photographing?<select>${E.SCENES.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label><p class="muted">Using: ${esc(E.kit(state).camera)}. <a href="#you">Change your equipment</a></p><div class="panel out" aria-live="polite"></div>`;
  const draw = () => { $('.out', box).innerHTML = settingsHtml(E.settingsFor($('select', box).value, state)); };
  $('select', box).onchange = draw; draw();
}

/* -------------------------------------------------------- photo analysis */
function shrink(bitmap, max) {
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(8, Math.round(bitmap.width * k)), height: Math.max(8, Math.round(bitmap.height * k)) });
  c.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0, c.width, c.height); return c;
}
const settingsLine = (x) => (x ? [x.camera, x.focal && `${Math.round(x.focal)} mm`, x.aperture && `f/${x.aperture}`, x.shutter && (x.shutter >= 0.4 ? `${x.shutter} s` : `1/${Math.round(1 / x.shutter)} s`), x.iso && `ISO ${x.iso}`].filter(Boolean).join(' · ') : '');
const PRACTICE = ['Panning', 'Golden hour', 'Portrait', 'Street', 'Landscape', 'Night', 'Close-up', 'Composition'];
/** First and latest analysed picture for each thing practised more than once. */
export const pairs = (shots) => PRACTICE.map((tag) => [tag, (shots || []).filter((s) => s.tag === tag)]).filter(([, l]) => l.length > 1).map(([tag, l]) => [tag, l[0], l.at(-1)]);
function analyseView(box, ctx) {
  const { state, persist, toast } = ctx;
  box.innerHTML = `<p class="muted">Measures exposure, sharpness, contrast, colour cast, noise and where the detail sits, and reads camera settings from JPEG files. It cannot judge emotion, story or originality: rate those yourself. For overlays, crops and edits on the photo itself, <a href="../Focal/">open Focal</a>.</p>
    <label class="tick"><input type="checkbox" data-consent> I agree to this photo being examined on this device</label>
    <label class="tick"><input type="checkbox" data-keep checked> Keep a small copy and the results, so progress can be tracked</label>
    <label class="field">What were you practising? (optional)<select data-tag><option value="">Nothing in particular</option>${PRACTICE.map((t) => `<option>${t}</option>`).join('')}</select></label>
    <div class="from-focal" hidden></div>
    <div class="picker"><label class="btn primary">Choose a photo<input type="file" accept="image/*" class="sr" disabled></label><p class="error" role="alert"></p></div><div class="result" aria-live="polite"></div><div class="history"></div>`;
  const input = $('input[type=file]', box);
  $('[data-consent]', box).onchange = (e) => { input.disabled = !e.target.checked; };
  const history = () => {
    const shots = state.shots || [], again = recurring(shots), evo = evolution(shots);
    $('.history', box).innerHTML = !shots.length ? '' : `${again.length ? section('Recurring patterns', `<ul class="plain">${again.map((t) => `<li><b>${t.n} photos</b><small>${t.text}</small></li>`).join('')}</ul>`) : ''}
      ${evo ? section('Then and now', `<dl class="stats">${evo.map((e) => `<div><dt>${e.name}</dt><dd>${e.before} → ${e.after}</dd></div>`).join('')}</dl>`) : ''}
      ${pairs(shots).map(([tag, first, last]) => section(`${tag}: first and latest`, `<div class="pair">${[first, last].map((s) => `<figure class="stage"><img src="${esc(s.thumb)}" alt="${esc(tag)} photo from ${esc(s.date)}"><figcaption>${esc(s.date)}</figcaption></figure>`).join('')}</div>`)).join('')}
      ${section(`Your photo record (${shots.length})`, `<div class="thumbs">${[...shots].reverse().map((s) => `<figure><img src="${esc(s.thumb)}" alt="Photo analysed on ${esc(s.date)}"><figcaption>${esc(s.date)}</figcaption></figure>`).join('')}</div>`)}`;
  };
  let current = null; // the photo on screen, so it can go to Focal
  const examine = async (file) => {
    try {
      const exif = parseExif(await file.slice(0, 262144).arrayBuffer()), bitmap = await createImageBitmap(file);
      const c = shrink(bitmap, 480), r = advise(measure(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height), exif), thumb = shrink(bitmap, 320).toDataURL('image/jpeg', 0.7);
      $('.error', box).textContent = '';
      current = file;
      // Focal's own checks, on a larger copy so focus and edges are judged properly
      let found = '';
      try {
        const big = shrink(bitmap, 1600), full = evaluate(analyze({ w: big.width, h: big.height, data: big.getContext('2d').getImageData(0, 0, big.width, big.height).data }), { settings: exif });
        const issues = full.findings.filter((f) => f.state === 'issue' && f.effective > 0.1).sort((a, b) => b.effective * b.weight - a.effective * a.weight).slice(0, 3);
        const good = full.strengths.slice(0, 3);
        found = section(`What Focal found · ${Math.round(full.overall)}/100`, `<ul class="plain">${issues.map((f) => `<li data-issue><b>${esc(f.title)}</b><small>${esc(f.fix || f.summary)}</small></li>`).join('')}${good.map((f) => `<li><b>Working well: ${esc(f.title)}</b><small>${esc(f.summary)}</small></li>`).join('')}</ul><p><button type="button" class="btn" data-to-focal>Full report in Focal</button></p><p class="muted">The photo goes straight from this page to Focal on your device. Nothing is uploaded.</p>`);
      } catch (e) { console.error(e); }
      r.tips = r.tips.filter((t) => !state.disputed?.includes(t.id));
      $('.result', box).innerHTML = `<div class="labgrid"><figure class="stage"><img src="${thumb}" alt="Your photo"></figure><section class="panel"><h2 class="label">Measured</h2><dl class="stats">${Object.entries(r.scores).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}/100</dd></div>`).join('')}</dl></section></div>
        ${section('Try this next time', r.tips.length ? `<ul class="plain">${r.tips.map((t) => `<li><small>${t.text}</small> <a class="more" href="#${E.skillById(t.skill).tools[0]}">Practise</a> <a class="more" href="#lesson/${E.skillById(t.skill).lessons[0]}">Lesson</a> <button type="button" class="btn small" data-dispute="${t.id}">I meant to do this</button></li>`).join('')}</ul>` : (found.includes('data-issue') ? '<p>The quick measures found nothing. Focal looks closer: see below.</p>' : '<p>No technical problems stood out. Now ask: what is this photo about, and does every part of the frame help?</p>'))}
        ${found}
        <p class="muted">${exif ? `Camera data: ${esc(settingsLine(exif))}` : 'No camera data found in this file.'}</p>
        ${explainExif(exif).length ? section('What your settings did', `<ul class="plain">${explainExif(exif).map((r) => `<li><b>${r.name}: ${esc(r.value)}</b><small>${r.did} ${r.other}</small></li>`).join('')}</ul>`) : ''}`;
      if ($('[data-keep]', box).checked) {
        state.shots = [...(state.shots || []), { id: String(Date.now()), date: dayKey(Date.now()), thumb, tag: $('[data-tag]', box).value, scores: r.scores, tips: r.tips, exif: exif ? { focal: exif.focal || null, aperture: exif.aperture || null, shutter: exif.shutter || null, iso: exif.iso || null } : null }].slice(-40);
        if (E.tracking(state)) for (const [skill, key] of [['exposure', 'Exposure'], ['focus', 'Focus']]) E.record(state, skill, r.scores[key] >= 60);
        addXp(state, 3); persist(); history();
      }
    } catch (err) { console.error(err); $('.error', box).textContent = 'That file could not be opened. Try a JPEG or PNG.'; }
    input.value = '';
  };
  input.onchange = () => { if (input.files[0]) examine(input.files[0]); };
  // a photo sent over from Focal waits here until the learner agrees to have it examined
  bridge.take('shutterpath').then((file) => {
    if (!file || !box.isConnected) return;
    const slot = $('.from-focal', box); slot.hidden = false;
    slot.innerHTML = '<div class="panel"><p><b>A photo from Focal is ready.</b></p><button type="button" class="btn primary">Examine it here</button></div>';
    $('button', slot).onclick = () => { const agree = $('[data-consent]', box); agree.checked = true; input.disabled = false; slot.hidden = true; examine(file); };
  });
  $('.result', box).onclick = async (e) => {
    if (e.target.closest('[data-to-focal]')) {
      try { await bridge.send('focal', current, current.name); location.href = '../Focal/#from=shutterpath'; }
      catch (err) { console.error(err); toast('This browser would not pass the photo across. Open Focal and choose it there.'); }
      return;
    }
    const b = e.target.closest('[data-dispute]'); if (!b) return;
    state.disputed = [...new Set([...(state.disputed || []), b.dataset.dispute])];
    const last = state.shots?.at(-1); if (last) last.tips = last.tips.filter((t) => t.id !== b.dataset.dispute);
    persist(); b.closest('li').innerHTML = '<small>Noted as a creative choice. It will not be raised again.</small>'; history();
  };
  history();
}

/* ----------------------------------------------------------------- pages */
export function youView(root, ctx) {
  const tab = ctx.tab || '';
  root.innerHTML = `${head('You', 'Your photographer profile', 'What you tell us here shapes your path, challenges, settings and tips.')}${tabs('you', [['', 'Profile'], ['privacy', 'Privacy and data']], tab)}<div class="body"></div>`;
  (tab === 'privacy' ? privacy : profileForm)($('.body', root), ctx);
}
export function analyseHub(root, ctx) {
  const tab = ctx.tab || '';
  root.innerHTML = `${head('Analyse', { '': 'Your progress', photo: 'Photo analysis', coach: 'Ask the coach', settings: 'Settings assistant' }[tab] || 'Your progress', 'Everything here comes from what you have done and told us.')}
    ${tabs('analyse', [['', 'Path'], ['skills', 'Skills'], ['photo', 'Photo analysis'], ['coach', 'Coach'], ['settings', 'Settings']], tab)}<div class="body"></div>`;
  const box = $('.body', root);
  if (tab === 'photo') return analyseView(box, ctx);
  if (tab === 'coach') return coachView(box, ctx);
  if (tab === 'settings') return assistant(box, ctx);
  if (tab === 'skills') { box.innerHTML = `${skillsHtml(ctx.state)}<p><a class="btn primary" href="#quiz">Take your quiz</a> <a class="btn" href="#universe">See the skill map</a></p>`; return; }
  box.innerHTML = `${E.profile(ctx.state).interests.length ? '' : '<p class="panel">Tell us about you for a path that fits. <a class="btn" href="#you">Set up your profile</a></p>'}${pathHtml(ctx.state)}`;
}
