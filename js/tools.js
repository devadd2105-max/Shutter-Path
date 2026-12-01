// Studio tools that work on the learner's own pictures. Nothing leaves the browser.
import { analyse, paletteMatch, notes, adjust, NEUTRAL, SHAPES, cropRect, ROUNDS } from './lab.js';
import { simulator, START } from './sims.js';
import { landscape } from './focal/scenes.js';
import { colourOfDay } from './colours.js';
import * as S from './store.js';
import { $, h, esc, shuffle, download } from './util.js';

let picture = null; // the canvas being worked on, shared by the three picture tools

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
function sample() {
  const s = landscape({ w: 900, h: 600 }), c = canvasOf(s.w, s.h);
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.data), s.w, s.h), 0, 0);
  return c;
}
async function fromFile(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height)), c = canvasOf(bitmap.width * k, bitmap.height * k);
  c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
  return c;
}
const pixels = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
function saveJpeg(canvas, name) {
  canvas.toBlob((blob) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/jpeg', 0.92);
}
/** The "choose a photo" bar. Calls `draw` with whichever picture is current. */
export function sourcePicker(box, lead, draw) {
  box.innerHTML = `<p class="muted">${lead} Your photo stays on this device.</p>
    <div class="picker"><label class="btn primary">Choose a photo<input type="file" accept="image/*" class="sr"></label><button type="button" class="btn" data-sample>Use a sample picture</button><p class="error" role="alert"></p></div><div class="work-area"></div>`;
  const area = $('.work-area', box), show = () => { area.replaceChildren(); if (picture) draw(area, picture); };
  $('input', box).onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { picture = await fromFile(file); $('.error', box).textContent = ''; show(); }
    catch { $('.error', box).textContent = 'That file could not be opened. Try a JPEG or PNG.'; }
  };
  $('[data-sample]', box).onclick = () => { picture = sample(); show(); };
  show();
}

/* ------------------------------------------------------------ photo lab */
export const photoLab = (box) => sourcePicker(box, 'See what your picture is made of.', (area, c) => {
  const data = pixels(c).data, s = analyse(data), today = colourOfDay(), match = paletteMatch(data, today.colours.map((x) => x[1])), top = Math.max(...s.hist);
  area.innerHTML = `<div class="labgrid"><figure class="stage"></figure>
    <section class="panel"><h2 class="label">Histogram</h2><div class="histo" role="img" aria-label="Brightness from black on the left to white on the right">${s.hist.map((v) => `<i style="height:${v / top * 100}%"></i>`).join('')}</div><div class="ends"><span>black</span><span>white</span></div>
      <dl class="stats"><div><dt>Pure white</dt><dd>${(s.white * 100).toFixed(1)}%</dd></div><div><dt>Pure black</dt><dd>${(s.black * 100).toFixed(1)}%</dd></div><div><dt>Average brightness</dt><dd>${Math.round(s.mean / 2.55)}%</dd></div></dl></section>
    <section class="panel"><h2 class="label">Main colours</h2><ul class="mains">${s.colours.map((x) => `<li><i style="background:${x.hex}"></i><code>${x.hex}</code><span>${Math.round(x.share * 100)}%</span></li>`).join('')}</ul></section>
    <section class="panel"><h2 class="label">Colour of the day: ${today.name}</h2><p class="big">${Math.round(match * 100)}%</p><p class="muted">of your picture is close to one of today’s four colours.</p></section>
    <section class="panel wide"><h2 class="label">What the numbers say</h2><ul>${notes(s).map((n) => `<li>${n}</li>`).join('')}</ul></section></div>`;
  const view = canvasOf(c.width, c.height); view.getContext('2d').drawImage(c, 0, 0); view.setAttribute('aria-label', 'Your photo'); $('.stage', area).append(view);
});

/* --------------------------------------------------- editing playground */
const SLIDERS = [['exposure', 'Exposure (stops)', -2, 2, 0.1], ['contrast', 'Contrast', -60, 60, 1], ['warmth', 'Warmth', -100, 100, 1], ['saturation', 'Saturation', -100, 100, 1]];
export const editor = (box) => sourcePicker(box, 'Move the sliders and drag the divider to compare before and after.', (area, c) => {
  area.innerHTML = `<figure class="stage"></figure><label class="ctl"><span>Before | after divider</span><input type="range" data-split min="0" max="100" value="50" aria-label="Before and after divider"></label>
    <div class="sliders">${SLIDERS.map(([id, name, min, max, step]) => `<label class="ctl"><span>${name} <b data-v="${id}">0</b></span><input type="range" data-k="${id}" min="${min}" max="${max}" step="${step}" value="0" aria-label="${name}"></label>`).join('')}</div>
    <div class="row"><button type="button" class="btn" data-reset>Reset</button><button type="button" class="btn primary" data-save>Save a copy</button></div>`;
  const view = canvasOf(c.width, c.height), x = view.getContext('2d'), after = canvasOf(c.width, c.height), source = pixels(c);
  view.setAttribute('aria-label', 'Before on the left, after on the right'); $('.stage', area).append(view);
  const values = { ...NEUTRAL };
  const paint = () => {
    const cut = Math.round(c.width * $('[data-split]', area).value / 100);
    x.drawImage(after, 0, 0); if (cut) x.drawImage(c, 0, 0, cut, c.height, 0, 0, cut, c.height);
    x.fillStyle = '#fff'; x.fillRect(cut - 1, 0, 2, c.height);
  };
  let waiting = false;
  const apply = () => {
    if (waiting) return; waiting = true;
    requestAnimationFrame(() => { waiting = false; after.getContext('2d').putImageData(new ImageData(adjust(source.data, values), c.width, c.height), 0, 0); paint(); });
  };
  area.oninput = (e) => {
    const k = e.target.dataset.k;
    if (k) { values[k] = +e.target.value; $(`[data-v="${k}"]`, area).textContent = e.target.value; apply(); } else paint();
  };
  $('[data-reset]', area).onclick = () => { Object.assign(values, NEUTRAL); area.querySelectorAll('[data-k]').forEach((i) => { i.value = 0; }); area.querySelectorAll('[data-v]').forEach((b) => { b.textContent = '0'; }); apply(); };
  $('[data-save]', area).onclick = () => { const out = canvasOf(c.width, c.height); out.getContext('2d').putImageData(new ImageData(adjust(source.data, values), c.width, c.height), 0, 0); saveJpeg(out, 'shutterpath-edit.jpg'); };
  after.getContext('2d').drawImage(c, 0, 0); paint();
});

/* -------------------------------------------------- composition trainer */
const GUIDE_LINES = {
  thirds: [[1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 2 / 3, 1], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 2 / 3]],
  centre: [[0.5, 0, 0.5, 1], [0, 0.5, 1, 0.5]],
  diagonals: [[0, 0, 1, 1], [1, 0, 0, 1]],
  none: [],
};
export const composer = (box) => sourcePicker(box, 'Try a new shape, zoom in and drag the picture until it sits right.', (area, c) => {
  area.innerHTML = `<figure class="stage"></figure>
    <div class="sliders"><label class="field">Shape<select data-ratio>${SHAPES.map(([name, r]) => `<option value="${r}">${name}</option>`).join('')}</select></label>
    <label class="field">Guides<select data-guide><option value="thirds">Rule of thirds</option><option value="centre">Centre</option><option value="diagonals">Diagonals</option><option value="none">None</option></select></label>
    ${[['zoom', 'Zoom', 100, 300, 100], ['x', 'Left to right', 0, 100, 50], ['y', 'Up and down', 0, 100, 50]].map(([id, name, min, max, at]) => `<label class="ctl"><span>${name}</span><input type="range" data-${id} min="${min}" max="${max}" value="${at}" aria-label="${name}"></label>`).join('')}</div>
    <div class="row"><button type="button" class="btn primary" data-save>Save this crop</button></div>`;
  const view = canvasOf(c.width, c.height), g = view.getContext('2d'), q = (s) => $(`[data-${s}]`, area);
  view.className = 'drag'; view.setAttribute('aria-label', 'Your crop. Drag to move it.'); $('.stage', area).append(view);
  const rect = () => cropRect(c.width, c.height, { ratio: +q('ratio').value, zoom: q('zoom').value / 100, x: q('x').value / 100, y: q('y').value / 100 });
  const paint = () => {
    const r = rect(); view.width = Math.round(r.w); view.height = Math.round(r.h);
    g.drawImage(c, r.x, r.y, r.w, r.h, 0, 0, view.width, view.height);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, view.width / 450);
    for (const [x1, y1, x2, y2] of GUIDE_LINES[q('guide').value]) { g.beginPath(); g.moveTo(x1 * view.width, y1 * view.height); g.lineTo(x2 * view.width, y2 * view.height); g.stroke(); }
  };
  area.oninput = paint;
  let from = null;
  view.onpointerdown = (e) => { from = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); };
  view.onpointerup = view.onpointercancel = () => { from = null; };
  view.onpointermove = (e) => {
    if (!from) return;
    const r = rect(), scale = r.w / view.clientWidth;
    for (const [axis, moved, spare] of [['x', e.clientX - from[0], c.width - r.w], ['y', e.clientY - from[1], c.height - r.h]]) if (spare > 0) q(axis).value = +q(axis).value - moved * scale / spare * 100;
    from = [e.clientX, e.clientY]; paint();
  };
  q('save').onclick = () => { const r = rect(), out = canvasOf(r.w, r.h); out.getContext('2d').drawImage(c, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height); saveJpeg(out, 'shutterpath-crop.jpg'); };
  paint();
});

/* ---------------------------------------------------- guess the setting */
function frozen(kind, set) {
  const el = simulator('free', () => {}), v = { ...START, k: 1, ...set };
  for (const [c, value] of Object.entries(v)) { const input = el.querySelector(`[data-c="${c}"]`); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); }
  const scene = el.querySelector('.scene'), grain = el.querySelector('.grain');
  if (kind !== 'light') scene.style.filter = 'none'; // keep only the effect being asked about
  if (kind !== 'iso') grain.style.opacity = 0;
  if (kind !== 'aperture') el.querySelector('.bg').style.filter = 'none';
  const wrap = h('<div class="sim still"></div>'); wrap.append(scene);
  return wrap;
}
export function guesser(box, { state, persist, random = Math.random }) {
  const deck = shuffle(ROUNDS.flatMap(([kind, question, choices, why]) => choices.map(([set, answer]) => ({ kind, question, set, answer, options: choices.map((x) => x[1]), why }))));
  let at = 0, run = 0;
  box.innerHTML = `<p class="muted">One effect at a time, in a drawn scene. How many can you get in a row?</p><p class="score" aria-live="polite"></p><div class="game"></div>`;
  const score = () => { $('.score', box).textContent = `In a row: ${run} · Best: ${state.guessBest || 0}`; };
  const ask = () => {
    const r = deck[at % deck.length], game = $('.game', box);
    game.replaceChildren(frozen(r.kind, r.set), h(`<div><h2>${r.question}</h2><div class="answers">${r.options.map((o) => `<button type="button">${o}</button>`).join('')}</div><p class="result" aria-live="polite"></p><button type="button" class="btn" data-next hidden>Next picture</button></div>`));
    game.querySelectorAll('.answers button').forEach((b) => {
      b.onclick = () => {
        const right = b.textContent === r.answer;
        game.querySelectorAll('.answers button').forEach((x) => { x.disabled = true; if (x.textContent === r.answer) x.classList.add('right'); });
        if (right) run++; else { run = 0; b.classList.add('wrong'); }
        if (run > (state.guessBest || 0)) { state.guessBest = run; persist(); }
        $('.result', game).textContent = `${right ? 'Correct.' : `It was ${r.answer}.`} ${r.why}`;
        $('[data-next]', game).hidden = false; score();
      };
    });
    $('[data-next]', game).onclick = () => { at++; ask(); };
  };
  score(); ask();
}

/* ------------------------------------------------------- shoot journal */
export function journal(box, { state, persist }) {
  state.journal ||= [];
  box.innerHTML = `<p class="muted">A note after each shoot. It is kept in this browser with your profile.</p>
    <form class="panel entryform"><label class="field">Date<input type="date" name="date" value="${S.dayKey(Date.now())}" required></label><label class="field">Where I went<input name="where" maxlength="80" required></label>
      <label class="field">What I tried<textarea name="tried" rows="3" maxlength="600" required></textarea></label><label class="field">What I would change next time<textarea name="next" rows="2" maxlength="600"></textarea></label>
      <button class="btn primary" type="submit">Add to journal</button></form>
    <div class="row"><h2 class="count"></h2><button type="button" class="btn" data-export>Download as text</button></div><ul class="notes"></ul>`;
  const list = $('.notes', box);
  const draw = () => {
    const all = [...state.journal].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    $('.count', box).textContent = `${all.length} entr${all.length === 1 ? 'y' : 'ies'}`; $('[data-export]', box).hidden = !all.length;
    list.innerHTML = all.map((n) => `<li class="panel"><p class="kicker">${esc(n.date)}</p><h3>${esc(n.where)}</h3><p>${esc(n.tried)}</p>${n.next ? `<p class="muted"><b>Next time:</b> ${esc(n.next)}</p>` : ''}<button type="button" class="link" data-del="${n.id}">Delete</button></li>`).join('') || '<li class="muted">Nothing yet. Your first note goes here.</li>';
  };
  $('form', box).onsubmit = (e) => {
    e.preventDefault(); const f = new FormData(e.target), text = (k) => String(f.get(k)).trim();
    if (!text('where') || !text('tried')) return;
    state.journal.push({ id: Date.now(), date: text('date'), where: text('where'), tried: text('tried'), next: text('next') }); persist();
    e.target.where.value = ''; e.target.tried.value = ''; e.target.next.value = ''; draw();
  };
  list.onclick = (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Press again to delete'; return; }
    state.journal = state.journal.filter((n) => String(n.id) !== b.dataset.del); persist(); draw();
  };
  $('[data-export]', box).onclick = () => download('shutterpath-journal.txt', state.journal.map((n) => `${n.date} · ${n.where}\nTried: ${n.tried}\nNext time: ${n.next || '-'}\n`).join('\n'), 'text/plain');
  draw();
}
