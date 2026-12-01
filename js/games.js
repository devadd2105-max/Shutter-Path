// Games for the eye. Every result feeds the same skill records as the lessons.
import { canvas, slider, controls, label, renderHead, drawWorld } from './experiments.js';
import { SCENARIOS, scoreScenario } from './scenarios.js';
import { LIGHT_PRESETS } from './physics.js';
import { LESSON_LIST } from './content.js';
import * as P from './pictures.js';
import { analyse } from './lab.js';
import { PICS } from './sims.js';
import { record } from './engine.js';
import { addXp } from './store.js';
import { $, esc, shuffle } from './util.js';

const note = (ctx, skill, ok) => { record(ctx.state, skill, ok); ctx.persist(); };
/** A run of rounds. make(n) returns { draw(g,w,h)?, q, options: [..], answer, why }. */
function rounds(box, ctx, { skill, total = 5, w = 480, h = 320, make, intro = '' }) {
  let n = 0, score = 0;
  const next = () => {
    if (n === total) {
      addXp(ctx.state, 3); ctx.persist();
      box.innerHTML = `<div class="panel"><p class="big">${score} of ${total}</p><p>${score === total ? 'A clean sweep.' : 'Another go will build your eye.'}</p><button type="button" class="btn primary">Play again</button></div>`;
      $('button', box).onclick = () => { n = 0; score = 0; next(); }; return;
    }
    const r = make(n);
    box.innerHTML = `${intro ? `<p class="muted">${intro}</p>` : ''}<p class="muted">Round ${n + 1} of ${total}</p>${r.draw ? '<figure class="stage"></figure>' : ''}<p class="big-text">${r.q}</p><div class="answers">${r.options.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button type="button" class="btn primary" data-next hidden>Next</button>`;
    if (r.draw) r.draw(canvas($('.stage', box), w, h, 'The picture for this round').getContext('2d', { willReadFrequently: true }), w, h);
    $('.answers', box).onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const ok = +b.dataset.i === r.answer; if (ok) score++; note(ctx, skill, ok);
      box.querySelectorAll('.answers button').forEach((x, i) => { x.disabled = true; if (i === r.answer) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('.feedback', box).textContent = `${ok ? 'Right.' : 'Not this time.'} ${r.why}`; $('[data-next]', box).hidden = false;
    };
    $('[data-next]', box).onclick = () => { n++; next(); };
  };
  next();
}
const pickOf = (list) => list[Math.floor(Math.random() * list.length)];
const withAnswer = (right, wrong) => { const options = shuffle([right, ...shuffle(wrong).slice(0, 3)]); return { options, answer: options.indexOf(right) }; };

/** A drawn view: a lighthouse by the sea, optionally with one deliberate mistake. */
function seascape(g, fault) {
  const w = 480, h = 320;
  g.save(); if (fault === 'tilt') { g.translate(w / 2, h / 2); g.rotate(0.13); g.scale(1.2, 1.2); g.translate(-w / 2, -h / 2); }
  const sky = g.createLinearGradient(0, 0, 0, 190); sky.addColorStop(0, '#4d77a8'); sky.addColorStop(1, '#e8c39a'); g.fillStyle = sky; g.fillRect(0, 0, w, 190);
  g.fillStyle = '#1f4a63'; g.fillRect(0, 190, w, 130);
  const x = fault === 'edge' ? 466 : 320;
  g.fillStyle = '#eee7da'; g.fillRect(x - 15, 80, 30, 150); g.fillStyle = '#c0392b'; for (let y = 100; y < 220; y += 40) g.fillRect(x - 15, y, 30, 18); g.fillStyle = '#26262a'; g.fillRect(x - 18, 62, 36, 20); g.fillStyle = '#3b3a36'; g.beginPath(); g.ellipse(x, 232, 70, 18, 0, 0, 7); g.fill();
  if (fault === 'merger') { g.fillStyle = '#26262a'; g.fillRect(x - 3, 0, 6, 62); }
  g.restore();
  if (!['dark', 'bright', 'warm', 'noise', 'blur'].includes(fault)) return;
  if (fault === 'blur') { const copy = document.createElement('canvas'); copy.width = w; copy.height = h; copy.getContext('2d').drawImage(g.canvas, 0, 0); g.filter = 'blur(5px)'; g.drawImage(copy, 0, 0); g.filter = 'none'; return; }
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = fault === 'noise' ? (Math.random() - 0.5) * 120 : 0; const k = fault === 'dark' ? 0.28 : fault === 'bright' ? 2 : 1; d[i] = d[i] * k * (fault === 'warm' ? 1.45 : 1) + n; d[i + 1] = d[i + 1] * k + n; d[i + 2] = d[i + 2] * k * (fault === 'warm' ? 0.55 : 1) + n; }
  g.putImageData(img, 0, 0);
}
const FAULT_NAMES = { blur: ['Soft focus or shake', 'Fine edges are smeared.'], dark: ['Under-exposed', 'Shadows swallow the detail.'], bright: ['Over-exposed', 'Highlights have no detail left.'], tilt: ['Tilted horizon', 'The sea would pour out of the frame.'], warm: ['Wrong white balance', 'Everything leans orange.'], noise: ['Heavy noise', 'Smooth areas are grainy.'], edge: ['Subject cut off at the edge', 'Leave the subject room to sit in the frame.'], merger: ['Object growing out of the subject', 'A pole sprouts from the lighthouse: move a step.'] };

export const FIXES = { blur: 'Use a faster shutter or steady the camera, and check focus', dark: 'Brighten: slower shutter, wider aperture or higher ISO', bright: 'Darken: faster shutter, smaller aperture or lower ISO', tilt: 'Level the camera, or straighten when editing', noise: 'Add light and lower the ISO', edge: 'Reframe to give the subject room at the edge', merger: 'Move your feet until the line leaves the subject', warm: 'Set white balance for the light' };
/** Burst of one portrait: exactly one frame has open eyes, sharp focus, a clear background and the fullest smile. */
export function makeBurst(random = Math.random, size = 10) {
  const best = Math.floor(random() * size), faults = ['eyes', 'soft', 'intruder', 'smile'];
  return Array.from({ length: size }, (_, i) => {
    const f = { eyes: true, soft: false, intruder: false, smile: 1, shift: Math.round(random() * 8 - 4), best: i === best };
    if (i !== best) { const k = faults[(i + Math.floor(random() * 4)) % 4]; if (k === 'eyes') f.eyes = false; if (k === 'soft') f.soft = true; if (k === 'intruder') f.intruder = true; if (k === 'smile') f.smile = 0; }
    return f;
  });
}
function face(g, f) {
  g.filter = f.soft ? 'blur(3px)' : 'none';
  g.fillStyle = '#6f8f86'; g.fillRect(-10, -10, 340, 260);
  if (f.intruder) { g.fillStyle = '#c0392b'; g.beginPath(); g.arc(262, 90, 22, 0, 7); g.fill(); g.fillRect(244, 108, 36, 140); }
  const x = 160 + f.shift;
  g.fillStyle = '#31456b'; g.beginPath(); g.ellipse(x, 250, 95, 70, 0, 0, 7); g.fill(); g.fillStyle = '#d9a077'; g.beginPath(); g.ellipse(x, 118, 62, 76, 0, 0, 7); g.fill(); g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(x, 88, 66, Math.PI, 0); g.fill();
  g.strokeStyle = '#1b1b1e'; g.fillStyle = '#1b1b1e'; g.lineWidth = 3;
  for (const side of [-24, 24]) { g.beginPath(); if (f.eyes) { g.arc(x + side, 112, 6, 0, 7); g.fill(); } else { g.moveTo(x + side - 8, 112); g.lineTo(x + side + 8, 112); g.stroke(); } }
  g.beginPath(); if (f.smile) g.arc(x, 138, 24, 0.25, Math.PI - 0.25); else { g.moveTo(x - 16, 154); g.lineTo(x + 16, 154); } g.stroke(); g.filter = 'none';
}
function burst(box, ctx) {
  const frames = makeBurst();
  let at = 0, done = false;
  box.innerHTML = '<p class="muted">Ten frames from one burst. Pick the strongest: check eyes, sharpness, background and expression. Arrow keys move, Enter picks.</p><figure class="stage"></figure><div class="sheet burst"></div><div class="row"><button type="button" class="btn primary" data-pick>Pick this frame</button><button type="button" class="btn" data-new>New burst</button></div><p class="feedback" aria-live="polite"></p>';
  const big = canvas($('.stage', box), 320, 240, 'The selected frame').getContext('2d'), strip = $('.sheet', box);
  frames.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Frame ${i + 1}`); face(canvas(b, 320, 240, `Frame ${i + 1}`).getContext('2d'), f); b.onclick = () => show(i); strip.append(b); });
  const show = (i) => { at = (i + frames.length) % frames.length; face(big, frames[at]); [...strip.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === at))); };
  const choose = () => {
    if (done) return; done = true; const f = frames[at], right = frames.findIndex((x) => x.best) + 1;
    note(ctx, 'story', f.best);
    $('.feedback', box).textContent = f.best ? `Yes, frame ${right}: eyes open, sharp, clear background, full smile.` : `Frame ${right} was stronger. Yours has ${!f.eyes ? 'closed eyes' : f.soft ? 'soft focus' : f.intruder ? 'someone behind the subject' : 'a flat expression'}.`;
  };
  box.onkeydown = (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); show(at + step); } else if (e.key === 'Enter' && !e.target.closest('[data-new]')) { e.preventDefault(); choose(); } };
  $('[data-pick]', box).onclick = choose; $('[data-new]', box).onclick = () => burst(box, ctx);
  box.tabIndex = -1; show(0); box.focus({ preventScroll: true });
}
const spot = (box, ctx) => rounds(box, ctx, { skill: 'focus', total: 6, make: (n) => { const f = pickOf(Object.keys(FAULT_NAMES)), fix = n % 2 === 1; const base = { draw: (g) => seascape(g, f) }; return fix ? { ...base, q: `The fault: ${FAULT_NAMES[f][0].toLowerCase()}. Which change fixes it?`, ...withAnswer(FIXES[f], Object.keys(FIXES).filter((k) => k !== f).map((k) => FIXES[k])), why: FAULT_NAMES[f][1] } : { ...base, q: 'What went wrong?', ...withAnswer(FAULT_NAMES[f][0], Object.keys(FAULT_NAMES).filter((k) => k !== f).map((k) => FAULT_NAMES[k][0])), why: FAULT_NAMES[f][1] }; } });
const lightspot = (box, ctx) => rounds(box, ctx, { skill: 'light', w: 260, h: 320, make: () => { const name = pickOf(Object.keys(LIGHT_PRESETS)), [a, e] = LIGHT_PRESETS[name], side = Math.random() < 0.5 ? -1 : 1; return { draw: (g, w, h) => renderHead(g, w, h, { az: a * side, el: e, power: 100, dist: 2, soft: 0, fill: 10, rim: 0, back: 0, tint: 1, reflector: false }), q: 'Where is the light? Name the pattern.', ...withAnswer(name, Object.keys(LIGHT_PRESETS).filter((k) => k !== name)), why: `${name}: the key sits about ${a}° around and ${e}° up. Follow the nose shadow.` }; } });
const lensid = (box, ctx) => rounds(box, ctx, { skill: 'lenses', w: 600, h: 400, make: () => { const mm = pickOf([14, 24, 50, 85, 200]); return { draw: (g) => drawWorld(g, { focal: mm, dist: mm * 4 / 35 }), q: 'The person is the same size each time. Which focal length was this?', ...withAnswer(`${mm}mm`, [14, 24, 50, 85, 200].filter((x) => x !== mm).map((x) => `${x}mm`)), why: 'Judge the background: long lenses make it loom large and close; wide lenses push it far away.' }; } });
function histOf(g, tone) {
  const img = g.getImageData(0, 0, 480, 320);
  if (tone !== 'normal') { const t = P.curve(tone === 'dark' ? [0, 20, 40, 70, 130] : tone === 'bright' ? [120, 190, 225, 250, 255] : [80, 100, 128, 155, 175]); img.data.set(P.applyCurve(img.data, t)); g.putImageData(img, 0, 0); }
  return analyse(img.data).hist;
}
const histogram = (box, ctx) => {
  const kinds = { dark: 'Heaped on the left', normal: 'Spread across the range', bright: 'Heaped on the right', flat: 'Bunched in the middle' };
  rounds(box, ctx, { skill: 'exposure', make: () => { const t = pickOf(Object.keys(kinds)); return { draw: (g) => { seascape(g); histOf(g, t); }, q: 'What shape will this picture’s histogram be?', ...withAnswer(kinds[t], Object.keys(kinds).filter((k) => k !== t).map((k) => kinds[k])), why: 'Left is black, right is white: the shape follows how light or dark the pixels are.' }; } });
};
const settingsMatch = (box, ctx) => {
  const list = [['Moving water turned to silk', 'A shutter of half a second or longer on a tripod'], ['A sharp face against a melted background', 'A wide aperture and a subject far from the background'], ['A runner sharp against a streaked street', 'Panning at about 1/60'], ['A starry sky with points, not trails', 'A wide lens, wide aperture and about 15 seconds'], ['Sharp from foreground rocks to far hills', 'A wide lens at around f/11, focused a third of the way in'], ['A drop of water frozen mid-splash', 'A very fast shutter or a brief flash'], ['Sunbursts around a street lamp', 'A small aperture such as f/16']];
  const order = shuffle(list.slice());
  rounds(box, ctx, { skill: 'motion', make: (n) => ({ q: `Which technique makes this? “${order[n][0]}”`, ...withAnswer(order[n][1], list.filter((x) => x !== order[n]).map((x) => x[1])), why: '' }) });
};

/* ------------------------------------------------------------ tap games */
function distraction(box, ctx) {
  box.innerHTML = '<p class="muted">Something in each frame is stealing attention. Tap it.</p><figure class="stage"></figure><p class="feedback" aria-live="polite"></p><button type="button" class="btn">New frame</button>';
  const c = canvas($('.stage', box), 480, 320, 'A scene with one distraction'), g = c.getContext('2d');
  let spot0, done;
  const draw = () => {
    seascape(g); const side = Math.random() < 0.5; spot0 = [side ? 30 + Math.random() * 130 : 40 + Math.random() * 180, 200 + Math.random() * 90]; done = false;
    g.fillStyle = pickOf(['#ff2bd6', '#e8ff2b', '#2bff6a']); const [x, y] = spot0; if (Math.random() < 0.5) g.fillRect(x - 11, y - 16, 22, 32); else { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    $('.feedback', box).textContent = '';
  };
  c.style.cursor = 'crosshair';
  c.onclick = (e) => { if (done) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 480, y = (e.clientY - r.top) / r.height * 320, ok = Math.hypot(x - spot0[0], y - spot0[1]) < 34; done = ok; note(ctx, 'composition', ok); $('.feedback', box).textContent = ok ? 'Found. Before pressing the shutter, sweep the edges for things like this.' : 'Not that. Look for the colour that does not belong.'; };
  $('button', box).onclick = draw; draw();
}
function moment(box, ctx) {
  box.innerHTML = '<p class="muted">Press the shutter when the jumper is at the very top and crosses the sun. One frame per attempt.</p><figure class="stage"></figure><div class="row"><button type="button" class="btn primary" data-start>Start</button><button type="button" class="btn" data-snap disabled>Shutter</button></div><p class="feedback" aria-live="polite"></p>';
  const c = canvas($('.stage', box), 480, 320, 'A person jumping past the sun'), g = c.getContext('2d');
  let t = 0, timer = null, peak = 0.5;
  const draw = () => {
    g.fillStyle = '#e89a62'; g.fillRect(0, 0, 480, 320); g.fillStyle = '#ffe7a8'; g.beginPath(); g.arc(40 + peak * 400, 90, 36, 0, 7); g.fill(); g.fillStyle = '#35241f'; g.fillRect(0, 270, 480, 50);
    const x = 40 + t * 400, y = 250 - 160 * Math.max(0, 1 - ((t - peak) / 0.3) ** 2); g.fillStyle = '#17110f'; g.beginPath(); g.arc(x, y - 34, 10, 0, 7); g.fill(); g.fillRect(x - 6, y - 24, 12, 26); g.strokeStyle = '#17110f'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 20, y - 36); g.lineTo(x, y - 16); g.lineTo(x + 20, y - 36); g.moveTo(x - 14, y + 20); g.lineTo(x, y); g.lineTo(x + 14, y + 20); g.stroke();
  };
  const stop = () => { clearInterval(timer); timer = null; $('[data-snap]', box).disabled = true; $('[data-start]', box).disabled = false; };
  $('[data-start]', box).onclick = () => { peak = 0.35 + Math.random() * 0.4; t = 0; $('.feedback', box).textContent = ''; $('[data-start]', box).disabled = true; $('[data-snap]', box).disabled = false; timer = setInterval(() => { if (!box.isConnected) return stop(); t += 0.012; draw(); if (t >= 1) { stop(); $('.feedback', box).textContent = 'The moment passed. Try again.'; } }, 30); };
  $('[data-snap]', box).onclick = () => { const off = Math.abs(t - peak), ok = off < 0.04; stop(); note(ctx, 'story', ok); $('.feedback', box).textContent = off < 0.015 ? 'Decisive. Exactly at the peak.' : ok ? 'Very good, a whisker off.' : t < peak ? 'Early. Wait for the top.' : 'Late. Anticipate: press as they arrive.'; };
  draw();
}
function memory(box, ctx) {
  box.innerHTML = '<p class="muted">Study the frame for five seconds, as if the moment were about to vanish. Then answer.</p><figure class="stage"></figure><div class="row"><button type="button" class="btn primary">Show me</button></div><div class="ask"></div>';
  const c = canvas($('.stage', box), 480, 320, 'A frame to remember'), g = c.getContext('2d');
  $('button', box).onclick = () => {
    const colours = shuffle([['red', '#c0392b'], ['yellow', '#e9c53d'], ['blue', '#2f6fb5'], ['green', '#3d8b5a']]).slice(0, 3), counts = 2 + Math.floor(Math.random() * 4);
    g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 480, 320); colours.forEach(([, hex], i) => { g.fillStyle = hex; g.fillRect(50 + i * 140, 140, 90, 130); }); g.fillStyle = '#222'; for (let k = 0; k < counts; k++) { g.beginPath(); g.arc(70 + k * 70 + Math.random() * 20, 50 + Math.random() * 40, 11, 0, 7); g.fill(); }
    $('button', box).disabled = true; $('.ask', box).innerHTML = '<p>Look…</p>';
    setTimeout(() => {
      if (!box.isConnected) return;
      g.fillStyle = '#161618'; g.fillRect(0, 0, 480, 320);
      const birds = Math.random() < 0.5, right = birds ? String(counts) : colours[1][0], options = birds ? ['2', '3', '4', '5'] : ['red', 'yellow', 'blue', 'green'];
      $('.ask', box).innerHTML = `<p class="big-text">${birds ? 'How many dark dots were in the sky?' : 'What colour was the middle block?'}</p><div class="answers">${options.map((o) => `<button type="button">${o}</button>`).join('')}</div><p class="feedback"></p>`;
      $('.answers', box).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const ok = b.textContent === right; note(ctx, 'composition', ok); $('.feedback', box).textContent = ok ? 'Right. A trained eye takes in the whole frame.' : `It was ${right}. Sweep the corners as well as the subject.`; box.querySelectorAll('.answers button').forEach((x) => { x.disabled = true; }); $('button', box).disabled = false; };
    }, 5000);
  };
}
function rescue(box, ctx) {
  box.innerHTML = '<p class="muted">The right-hand photo came out wrong. Match it to the original.</p><div class="pair"><figure class="stage"></figure><figure class="stage"></figure></div><div class="sliders"></div><div class="row"><button type="button" class="btn primary" data-check>Check my rescue</button><button type="button" class="btn" data-new>New photo</button></div><p class="feedback" aria-live="polite"></p>';
  const [a, b] = box.querySelectorAll('.stage'), left = canvas(a, 480, 320, 'The target').getContext('2d', { willReadFrequently: true }), right = canvas(b, 480, 320, 'Your rescue').getContext('2d');
  seascape(left); const base = left.getImageData(0, 0, 480, 320).data;
  let fault; const v = { ev: 0, warm: 0 };
  const apply = (ev, warm) => { const k = 2 ** (ev / 20), d = P.balance(base, warm / 100); for (let i = 0; i < d.length; i++) if (i % 4 !== 3) d[i] *= k; return d; };
  const paint = () => { right.putImageData(new ImageData(apply(fault.ev + v.ev, fault.warm + v.warm), 480, 320), 0, 0); label(box, 'ev', (v.ev / 20).toFixed(1)); label(box, 'warm', v.warm); };
  const start = () => { fault = { ev: pickOf([-30, -20, 15]), warm: pickOf([-60, -35, 35, 60]) }; v.ev = 0; v.warm = 0; const s = $('.sliders', box); s.innerHTML = `${slider('ev', 'Exposure (stops)', -40, 40, 0)}${slider('warm', 'Blue to orange', -100, 100, 0, 5)}`; $('.feedback', box).textContent = ''; paint(); };
  box.addEventListener('input', (e) => { if (e.target.dataset.k) { v[e.target.dataset.k] = +e.target.value; paint(); } });
  $('[data-check]', box).onclick = () => { const e = Math.abs(fault.ev + v.ev) / 20, w = Math.abs(fault.warm + v.warm), ok = e <= 0.3 && w <= 15; note(ctx, 'exposure', ok); $('.feedback', box).textContent = ok ? 'Rescued. That matches.' : `Still off by ${e.toFixed(1)} stops of exposure and ${w} points of colour.`; };
  $('[data-new]', box).onclick = start; start();
}
function contact(box, ctx) {
  const faults = shuffle(['blur', 'dark', 'bright', 'tilt', 'noise', 'edge', 'merger', 'warm', 'blur', null, null, null]);
  box.innerHTML = `<p class="muted">Twelve frames from one shoot. Three are keepers. Select them.</p><div class="sheet"></div><div class="row"><button type="button" class="btn primary" data-check>Check my edit</button><button type="button" class="btn" data-new>New sheet</button></div><p class="feedback" aria-live="polite"></p>`;
  faults.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `Frame ${i + 1}`); const c = canvas(b, 480, 320, `Frame ${i + 1}`); seascape(c.getContext('2d', { willReadFrequently: true }), f); $('.sheet', box).append(b); b.onclick = () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  $('[data-check]', box).onclick = () => {
    const picked = [...box.querySelectorAll('.sheet button')].map((b) => b.getAttribute('aria-pressed') === 'true'), ok = picked.every((p, i) => p === !faults[i]);
    note(ctx, 'story', ok); box.querySelectorAll('.sheet button').forEach((b, i) => { b.dataset.why = faults[i] ? FAULT_NAMES[faults[i]][0] : 'Keeper'; b.classList.toggle('keeper', !faults[i]); });
    $('.feedback', box).textContent = ok ? 'A clean edit.' : 'Compare with the labels: each reject has one clear fault.';
  };
  $('[data-new]', box).onclick = () => contact(box, ctx);
}
function battle(box) {
  const pool = shuffle(LESSON_LIST.flatMap((l) => l.ex).filter((e) => e.t === 'mc')).slice(0, 10), score = [0, 0];
  let n = 0;
  const next = () => {
    const turn = n % 2;
    if (n === pool.length) { box.innerHTML = `<div class="panel"><p class="big">${score[0]} – ${score[1]}</p><p>${score[0] === score[1] ? 'A draw.' : `Player ${score[0] > score[1] ? 1 : 2} wins.`}</p><button type="button" class="btn primary">Rematch</button></div>`; $('button', box).onclick = () => battle(box); return; }
    const e = pool[n], options = shuffle([e.a, ...e.wrong]);
    box.innerHTML = `<p class="muted">Pass the device. Player 1: ${score[0]} · Player 2: ${score[1]}</p><p class="big">Player ${turn + 1}</p><p class="big-text">${esc(e.q)}</p><div class="answers">${options.map((o) => `<button type="button">${esc(o)}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button type="button" class="btn" data-next hidden>Pass it on</button>`;
    $('.answers', box).onclick = (ev) => { const b = ev.target.closest('button'); if (!b || b.disabled) return; if (b.textContent === e.a) score[turn]++; box.querySelectorAll('.answers button').forEach((x) => { x.disabled = true; if (x.textContent === e.a) x.classList.add('right'); }); if (b.textContent !== e.a) b.classList.add('wrong'); $('.feedback', box).textContent = e.why || ''; $('[data-next]', box).hidden = false; };
    $('[data-next]', box).onclick = () => { n++; next(); };
  };
  next();
}
function decisions(box, ctx) {
  box.innerHTML = `<div class="hubgrid">${SCENARIOS.map((s) => `<button type="button" class="hubcard" data-id="${s.id}" style="--g:var(--orange)"><h3>${s.name}</h3><p>${s.blurb}</p></button>`).join('')}</div>`;
  box.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) play(SCENARIOS.find((s) => s.id === b.dataset.id)); };
  function play(sc) {
    const picks = []; box.onclick = null;
    const step = () => {
      const i = picks.length;
      if (i === sc.steps.length) { const { got, max } = scoreScenario(sc, picks); addXp(ctx.state, 3); ctx.persist(); box.innerHTML = `<div class="panel"><h2>${sc.name}</h2><p class="big">${got} of ${max}</p><button type="button" class="btn primary">Choose another</button></div>`; $('button', box).onclick = () => decisions(box, ctx); return; }
      const [q, choices] = sc.steps[i], order = shuffle(choices.map((_, k) => k));
      box.innerHTML = `<p class="muted">${sc.name} · step ${i + 1} of ${sc.steps.length}</p><p class="big-text">${q}</p><div class="answers">${order.map((k) => `<button type="button" data-k="${k}">${choices[k][0]}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button type="button" class="btn primary" data-next hidden>Continue</button>`;
      let chosen = null;
      $('.answers', box).onclick = (e) => { const b = e.target.closest('button'); if (!b || chosen !== null) return; chosen = +b.dataset.k; const [, points, why] = choices[chosen]; b.classList.add(points === 2 ? 'right' : 'wrong'); note(ctx, sc.skill, points === 2); $('.feedback', box).textContent = why; $('[data-next]', box).hidden = false; };
      $('[data-next]', box).onclick = () => { picks.push(chosen); step(); };
    };
    step();
  }
}

const game = (id, name, blurb, lessons, colour, render) => ({ id, name, blurb, lessons, colour, render });
export const GAMES = [
  game('decisions', 'Decision rooms', 'Cricket match, client, ethics, escape room and more.', ['u6l2', 'u7l3'], '#d25555', decisions),
  game('spot', 'Spot the mistake', 'One thing is wrong. Name it.', ['u1l2', 'u2l5'], '#c9953f', spot),
  game('lightspot', 'Lighting detective', 'Read the shadows and find the lamp.', ['u4l1', 'u4l4'], '#8b90d6', lightspot),
  game('lensid', 'Which lens?', 'Guess the focal length from the background.', ['u5l1'], '#5f9e7a', lensid),
  game('histogram', 'Histogram trainer', 'Predict the graph from the picture.', ['u2l5'], '#4f93c4', histogram),
  game('rescue', 'Exposure rescue', 'Bring a spoiled frame back.', ['u2l3', 'u7l2'], '#e2733b', rescue),
  game('moment', 'The decisive moment', 'One press. Make it count.', ['u6l2'], '#c06c9d', moment),
  game('distraction', 'Find the distraction', 'Tap what pulls the eye away.', ['u3l4'], '#d25555', distraction),
  game('memory', 'Five-second photographer', 'How much of the frame did you take in?', ['u3l4'], '#c9953f', memory),
  game('burst', 'Burst cull', 'Ten near-identical frames. One is the keeper.', ['u7l4'], '#5f9e7a', burst),
  game('contact', 'Contact sheet', 'Edit twelve frames down to the keepers.', ['u7l4'], '#8b90d6', contact),
  game('match', 'Technique matching', 'Which method makes which picture?', ['u2l2', 'u5l2'], '#5f9e7a', settingsMatch),
  game('battle', 'Two-player quiz battle', 'Pass one device between two people.', [], '#4f93c4', battle),
];
