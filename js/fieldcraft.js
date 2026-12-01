// Field tools and eye training. The sums are pure functions so they can be tested.
import { canvas, slider, chips, controls, label, layout } from './experiments.js';
import { sourcePicker } from './tools.js';
import { analyse } from './lab.js';
import * as P from './pictures.js';
import { depthOfField, shutterText, SENSORS } from './optics.js';
import { addXp } from './store.js';
import { $, esc } from './util.js';

/* ------------------------------------------------------------- the sums */
/** Stops of the scene lost at each end. shift is exposure in stops: positive is brighter. */
export const lostStops = (scene, camera, shift) => ({
  highlights: Math.max(0, (scene - camera) / 2 + shift),
  shadows: Math.max(0, (scene - camera) / 2 - shift),
});
/** Levels a linear raw file spends on each stop, brightest stop first. */
export const levelsPerStop = (bits, stops = 8) => Array.from({ length: stops }, (_, k) => Math.max(1, Math.floor(2 ** bits / 2 ** (k + 1))));
export const ndTime = (seconds, stops) => seconds * 2 ** stops;
/** Frames and spacing for a time-lapse of the given length. */
export const timelapse = (eventMinutes, clipSeconds, fps) => ({ frames: Math.ceil(clipSeconds * fps), interval: (eventMinutes * 60) / Math.ceil(clipSeconds * fps) });
export function longTime(s) {
  if (s < 60) return shutterText(s);
  const total = Math.round(s), m = Math.floor(total / 60), rest = total % 60;
  return `${m} min${rest ? ` ${rest} s` : ''}`;
}
export function toHsl([r, g, b]) {
  const [x, y, z] = [r / 255, g / 255, b / 255], hi = Math.max(x, y, z), lo = Math.min(x, y, z), d = hi - lo, l = (hi + lo) / 2;
  if (!d) return [0, 0, l];
  const h = hi === x ? ((y - z) / d + 6) % 6 : hi === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
export function toRgb([h, s, l]) {
  const a = s * Math.min(l, 1 - l), at = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [at(0), at(8), at(4)];
}
export const SCHEMES = { Complementary: [0, 180], Analogous: [-30, 0, 30], 'Split-complementary': [0, 150, 210], Triadic: [0, 120, 240] };
export const harmony = (hue, scheme) => SCHEMES[scheme].map((d) => (hue + d + 360) % 360);
/** Rotates hue, lifts or lowers lightness and tints shadows and highlights separately. */
export function grade(data, { turn = 0, light = 0, shadow = 210, high = 35, strength = 0 }) {
  const out = new Uint8ClampedArray(data), low = toRgb([shadow, 0.6, 0.5]), top = toRgb([high, 0.6, 0.5]);
  for (let i = 0; i < data.length; i += 4) {
    const [h, s, l] = toHsl([data[i], data[i + 1], data[i + 2]]), c = toRgb([(h + turn + 360) % 360, s, Math.max(0, Math.min(1, l + light))]);
    const dark = Math.max(0, 1 - l * 2) * strength, bright = Math.max(0, l * 2 - 1) * strength;
    for (let j = 0; j < 3; j++) out[i + j] = c[j] + (low[j] - 128) * dark + (top[j] - 128) * bright;
  }
  return out;
}
/** Splits the picture into a grid and reports busy cells along the border, and how much of it is quiet. */
export function busyEdges(data, w, h, cols = 12, rows = 8) {
  const sum = new Array(cols * rows).fill(0), n = new Array(cols * rows).fill(0), y = (i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  for (let j = 0; j < h - 1; j++) for (let x = 0; x < w - 1; x++) {
    const i = (j * w + x) * 4, c = Math.floor(j * rows / h) * cols + Math.floor(x * cols / w), here = y(i);
    sum[c] += Math.abs(here - y(i + 4)) + Math.abs(here - y(i + w * 4)); n[c]++;
  }
  const cells = sum.map((v, i) => v / (n[i] || 1)), mean = cells.reduce((a, b) => a + b, 0) / cells.length;
  const border = cells.map((v, i) => ({ x: i % cols, y: Math.floor(i / cols), v })).filter((c) => (c.x === 0 || c.y === 0 || c.x === cols - 1 || c.y === rows - 1) && c.v > Math.max(8, mean * 1.5));
  return { cols, rows, busy: border, quiet: cells.filter((v) => v < 4).length / cells.length };
}

/* ------------------------------------------------ range and bit depth */
function range(box) {
  const stage = layout(box, `${slider('scene', 'Brightness range of the scene (stops)', 5, 20, 14)}${slider('cam', 'Range your camera records (stops)', 7, 15, 12)}${slider('shift', 'Exposure', -4, 4, 0, 0.5)}${chips('bits', [[10, '10-bit raw'], [12, '12-bit raw'], [14, '14-bit raw']], 14)}<p class="reading" aria-live="polite"></p>`,
    '<p class="muted small">A simplified model. Real sensors lose shadow detail gradually into noise, not at a hard line.</p><div class="levels"></div>');
  const c = canvas(stage, 480, 240, 'A row of tones, with the ones the camera cannot hold marked'), g = c.getContext('2d');
  controls(box, { scene: 14, cam: 12, shift: 0, bits: 14 }, (v) => {
    const n = v.scene, w = 480 / n;
    g.fillStyle = '#101012'; g.fillRect(0, 0, 480, 240);
    for (let k = 0; k < n; k++) {
      const ev = k - (n - 1) / 2 + v.shift, over = ev > v.cam / 2, under = ev < -v.cam / 2;
      const tone = over ? 255 : under ? 0 : Math.round(255 * ((ev + v.cam / 2) / v.cam) ** 1.1);
      g.fillStyle = `rgb(${tone},${tone},${tone})`; g.fillRect(k * w, 20, w - 2, 170);
      if (over || under) { g.fillStyle = over ? '#e2733b' : '#4f93c4'; g.fillRect(k * w, 198, w - 2, 14); }
    }
    g.fillStyle = '#d9d6c8'; g.font = '13px sans-serif'; g.fillText('darkest part of the scene', 4, 232); g.textAlign = 'right'; g.fillText('brightest', 476, 232); g.textAlign = 'left';
    const lost = lostStops(v.scene, v.cam, v.shift);
    label(box, 'scene', v.scene); label(box, 'cam', v.cam); label(box, 'shift', v.shift > 0 ? `+${v.shift}` : v.shift);
    $('.reading', box).textContent = !lost.highlights && !lost.shadows ? 'The whole scene fits.' : `Lost: ${lost.highlights.toFixed(1)} stops of highlights and ${lost.shadows.toFixed(1)} stops of shadows.${v.scene > v.cam ? ' No single exposure holds it all: add light, bracket, or choose what to give up.' : ' Change the exposure and it will fit.'}`;
    $('.levels', box).innerHTML = `<h2 class="label">Tonal steps a ${v.bits}-bit raw file has for each stop</h2><div class="scroll"><table class="ref"><tr><th>Stop below clipping</th>${levelsPerStop(v.bits).map((_, k) => `<td>${k + 1}</td>`).join('')}</tr><tr><th>Levels</th>${levelsPerStop(v.bits).map((x) => `<td>${x}</td>`).join('')}</tr></table></div><p class="muted small">Raw data is linear, so each stop darker gets half as many steps. That is why brightening deep shadows shows banding and noise first.</p>`;
  });
}

/* --------------------------------------------- colour harmony and grade */
function wheel(box) {
  sourcePicker(box, 'Find the colours in your picture, compare them with classic harmonies, then grade.', (area, source) => {
    const k = Math.min(1, 520 / source.width), w = Math.round(source.width * k), h = Math.round(source.height * k);
    const small = Object.assign(document.createElement('canvas'), { width: w, height: h }), sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(source, 0, 0, w, h);
    const data = sg.getImageData(0, 0, w, h).data, mains = analyse(data).colours.map((x) => ({ ...x, hsl: toHsl([1, 3, 5].map((i) => parseInt(x.hex.slice(i, i + 2), 16))) }));
    const lead = [...mains].sort((a, b) => b.hsl[1] * b.share ** 0.3 - a.hsl[1] * a.share ** 0.3)[0];
    area.innerHTML = `<figure class="stage"></figure><div class="labgrid"><section class="panel"><h2 class="label">Colour wheel</h2><div class="wheelbox"></div></section><section class="panel wide"><h2 class="label">Harmony</h2>${chips('scheme', Object.keys(SCHEMES).map((s) => [s, s]), 'Complementary')}<ul class="mains"></ul></section></div>
      <div class="sliders">${slider('turn', 'Turn every hue (°)', -180, 180, 0, 5)}${slider('light', 'Lightness', -30, 30, 0)}${slider('shadow', 'Shadow tint hue (°)', 0, 360, 210, 5)}${slider('high', 'Highlight tint hue (°)', 0, 360, 35, 5)}${slider('strength', 'Tint strength', 0, 100, 0, 5)}</div>`;
    const view = canvas($('.stage', area), w, h, 'Your picture with the grade applied'), g = view.getContext('2d'), wc = canvas($('.wheelbox', area), 220, 220, 'Your main colours plotted on a colour wheel'), x = wc.getContext('2d');
    const spot = (hue, r) => [110 + r * Math.cos((hue - 90) * Math.PI / 180), 110 + r * Math.sin((hue - 90) * Math.PI / 180)];
    let waiting = false;
    const v = { scheme: 'Complementary', turn: 0, light: 0, shadow: 210, high: 35, strength: 0 };
    const paint = () => {
      waiting = false; if (!area.isConnected) return;
      g.putImageData(new ImageData(grade(data, { turn: v.turn, light: v.light / 100, shadow: v.shadow, high: v.high, strength: v.strength / 100 }), w, h), 0, 0);
      x.clearRect(0, 0, 220, 220);
      for (let a = 0; a < 360; a += 4) { x.strokeStyle = `hsl(${a},75%,55%)`; x.lineWidth = 18; x.beginPath(); x.arc(110, 110, 96, (a - 90) * Math.PI / 180, (a - 85) * Math.PI / 180); x.stroke(); }
      const targets = harmony(lead.hsl[0], v.scheme);
      x.strokeStyle = '#999'; x.lineWidth = 1.5; x.beginPath(); targets.forEach((t, i) => { const [a, b] = spot(t, 86); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.stroke();
      for (const m of mains) { const [a, b] = spot(m.hsl[0], 20 + 62 * m.hsl[1]); x.fillStyle = m.hex; x.strokeStyle = '#fff'; x.beginPath(); x.arc(a, b, 5 + 14 * Math.sqrt(m.share), 0, 7); x.fill(); x.stroke(); }
      $('.mains', area).innerHTML = targets.map((t) => { const near = mains.filter((m) => m.hsl[1] > 0.12 && Math.abs(((m.hsl[0] - t + 540) % 360) - 180) <= 25); return `<li><i style="background:hsl(${t},65%,50%)"></i><code>${Math.round(t)}°</code><span>${near.length ? `present (${Math.round(near.reduce((a, m) => a + m.share, 0) * 100)}%)` : 'not among your main colours'}</span></li>`; }).join('');
      label(area, 'turn', v.turn); label(area, 'light', v.light); label(area, 'shadow', v.shadow); label(area, 'high', v.high); label(area, 'strength', v.strength);
    };
    controls(area, v, () => { if (!waiting) { waiting = true; requestAnimationFrame(paint); } });
  });
}

/* ------------------------------------------------------- edge scanner */
function edges(box) {
  sourcePicker(box, 'Check the borders before you look at the middle.', (area, source) => {
    const k = Math.min(1, 480 / source.width), w = Math.round(source.width * k), h = Math.round(source.height * k);
    area.innerHTML = '<figure class="stage"></figure><p class="reading" aria-live="polite"></p><label class="tick"><input type="checkbox" checked> Show the marked areas</label><ul><li>Is anything cut off at a joint, a hand or a head?</li><li>Does a pole or line run into your subject?</li><li>Would one step sideways, or a slightly tighter frame, remove it?</li></ul><p class="muted small">This finds busy detail at the border. It cannot recognise objects, so you decide whether each mark is a distraction.</p>';
    const c = canvas($('.stage', area), w, h, 'Your picture with busy border areas marked'), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0, w, h);
    const clean = g.getImageData(0, 0, w, h), found = busyEdges(clean.data, w, h);
    const paint = (show) => { g.putImageData(clean, 0, 0); if (!show) return; g.strokeStyle = '#ffcf3a'; g.lineWidth = 3; for (const b of found.busy) g.strokeRect(b.x * w / found.cols + 2, b.y * h / found.rows + 2, w / found.cols - 4, h / found.rows - 4); };
    $('input', area).onchange = (e) => paint(e.target.checked); paint(true);
    $('.reading', area).textContent = `${found.busy.length ? `${found.busy.length} busy area${found.busy.length > 1 ? 's' : ''} along the edges.` : 'The edges look calm.'} About ${Math.round(found.quiet * 100)}% of the frame is smooth space.`;
  });
}

/* --------------------------------------------------- take a shot apart */
const LAYERS = { light: ['Light', '#ffcf3a', 'Drag from where each light comes from to where it lands. Where is the main light? Is anything bouncing light back?'], flow: ['Flow', '#4fd0ff', 'Draw the lines your eye follows. Where do they end?'], subject: ['Subject', '#ff6a8b', 'Draw from the centre of what you see first, outwards.'], values: ['Tones', '', 'With detail removed, does the subject still stand apart?'], edges: ['Edges', '', 'Which edges are hardest? Do they belong to the subject?'] };
function anatomy(box) {
  sourcePicker(box, 'Reverse-engineer any photograph, one layer at a time.', (area, source) => {
    const k = Math.min(1, 640 / source.width), w = Math.round(source.width * k), h = Math.round(source.height * k), marks = [];
    area.innerHTML = `${chips('layer', Object.entries(LAYERS).map(([id, [n]]) => [id, n]), 'light')}<p class="hint"></p><figure class="stage"></figure><div class="row"><button type="button" class="btn" data-undo>Undo mark</button><button type="button" class="btn primary" data-save>Save with marks</button></div>
      <section class="panel"><h2 class="label">Then decide</h2><ul><li><b>Lens and distance:</b> does the background look wide and open (close camera, short lens) or stacked up (far camera, long lens)?</li><li><b>Light:</b> hard or soft shadow edges? High or low? Which side?</li><li><b>Editing:</b> what could the camera not have done alone? This is a guess unless the photographer shows the original.</li><li><b>Recreate it:</b> what is the cheapest way to get the same light at home?</li></ul><a class="more" href="#create/blueprints">Recreate-this-shot recipes</a></section>`;
    const c = canvas($('.stage', area), w, h, 'The picture with your analysis marks'), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0, w, h);
    const clean = g.getImageData(0, 0, w, h), v = { layer: 'light' };
    c.classList.add('drag');
    const arrow = ([x1, y1, x2, y2], colour) => {
      const a = Math.atan2(y2 - y1, x2 - x1); g.strokeStyle = colour; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      for (const side of [-0.5, 0.5]) { g.moveTo(x2, y2); g.lineTo(x2 - 16 * Math.cos(a + side), y2 - 16 * Math.sin(a + side)); } g.stroke();
    };
    const paint = (draft) => {
      g.putImageData(v.layer === 'values' || v.layer === 'edges' ? new ImageData(P.xray(clean.data, w, h, v.layer), w, h) : clean, 0, 0);
      for (const m of [...marks, ...(draft ? [draft] : [])]) {
        if (m.layer === 'subject') { g.strokeStyle = LAYERS.subject[1]; g.lineWidth = 4; g.beginPath(); g.arc(m.line[0], m.line[1], Math.max(8, Math.hypot(m.line[2] - m.line[0], m.line[3] - m.line[1])), 0, 7); g.stroke(); } else arrow(m.line, LAYERS[m.layer][1]);
      }
    };
    const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
    let from = null;
    c.onpointerdown = (e) => { if (!LAYERS[v.layer][1]) return; from = at(e); c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => { if (from) paint({ layer: v.layer, line: [...from, ...at(e)] }); };
    c.onpointerup = (e) => { if (!from) return; const line = [...from, ...at(e)]; from = null; if (Math.hypot(line[2] - line[0], line[3] - line[1]) > 8) marks.push({ layer: v.layer, line }); paint(); };
    c.onpointercancel = () => { from = null; paint(); };
    $('[data-undo]', area).onclick = () => { marks.pop(); paint(); };
    $('[data-save]', area).onclick = () => c.toBlob((blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'shutterpath-analysis.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    controls(area, v, () => { $('.hint', area).textContent = LAYERS[v.layer][2]; paint(); });
  });
}

/* --------------------------------------------- field cards and ND sums */
const keepCard = (state, persist, title, lines) => { state.cards = [{ title: String(title).slice(0, 60), lines: lines.map((l) => String(l).slice(0, 80)).slice(0, 8) }, ...(state.cards || [])].slice(0, 20); addXp(state, 1); persist(); };
const BASE = [1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1, 2];
function nd(box, { state, persist }) {
  box.innerHTML = `<p class="muted">Meter without the filter, then enter that shutter speed.</p><form class="prefs"><label class="field">Metered shutter<select name="base">${BASE.map((s) => `<option value="${s}" ${s === 1 / 60 ? 'selected' : ''}>${shutterText(s)}</option>`).join('')}</select></label>
    <fieldset><legend>Filters stacked</legend>${[[1, 'ND2 (1 stop)'], [2, 'ND4 (2)'], [3, 'ND8 (3)'], [6, 'ND64 (6)'], [10, 'ND1000 (10)']].map(([n, t]) => `<label class="tick"><input type="checkbox" name="nd" value="${n}" ${n === 6 ? 'checked' : ''}> ${t}</label>`).join('')}</fieldset></form>
    <div class="panel" aria-live="polite"><p class="big"></p><p class="muted"></p></div><button type="button" class="btn primary">Save as field card</button> <a class="more" href="#create/cards">My field cards</a>`;
  const form = $('form', box);
  let now;
  const draw = () => {
    const base = +form.elements.base.value, stops = [...form.querySelectorAll('[name=nd]:checked')].reduce((a, i) => a + +i.value, 0), time = ndTime(base, stops);
    now = { base, stops, time };
    $('.big', box).textContent = longTime(time);
    $('.panel .muted', box).textContent = `${stops} stops in total. ${time > 30 ? 'Longer than most cameras time by themselves: use Bulb with a remote and a tripod.' : time >= 1 / 30 ? 'Use a tripod.' : 'Fast enough to hand hold with care.'}`;
  };
  form.oninput = draw; form.onsubmit = (e) => e.preventDefault(); draw();
  $('button', box).onclick = (e) => { keepCard(state, persist, 'ND long exposure', [`Metered ${shutterText(now.base)}`, `ND ${now.stops} stops`, `Shoot ${longTime(now.time)}`]); e.target.textContent = 'Saved'; };
}
function cardImage({ title, lines }) {
  const c = Object.assign(document.createElement('canvas'), { width: 900, height: 600 }), g = c.getContext('2d');
  g.fillStyle = '#161618'; g.fillRect(0, 0, 900, 600); g.fillStyle = '#e2733b'; g.fillRect(40, 40, 120, 10);
  g.fillStyle = '#f4efe4'; g.font = 'bold 46px sans-serif'; g.fillText(title, 40, 120, 820);
  g.font = '34px sans-serif'; lines.forEach((l, i) => g.fillText(l, 40, 190 + i * 50, 820));
  g.fillStyle = '#9a9a9a'; g.font = '24px sans-serif'; g.fillText('Shutterpath field card', 40, 565);
  return c;
}
function cards(box, { state, persist }) {
  const list = () => {
    $('.cardlist', box).innerHTML = (state.cards || []).map((x, i) => `<article class="panel"><h3>${esc(x.title)}</h3><ul>${x.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><div class="row"><button type="button" class="btn small" data-get="${i}">Save image</button><button type="button" class="btn small" data-drop="${i}">Delete</button></div></article>`).join('') || '<p class="muted">No cards yet.</p>';
  };
  box.innerHTML = `<p class="muted">Make small cards to keep on your phone when you are out. Save one as an image and it works without any app.</p>
    <section class="panel"><h2 class="label">Hyperfocal card</h2><form class="prefs" data-hyper><div class="row profile"><label class="field">Sensor<select name="sensor">${Object.keys(SENSORS).map((k) => `<option>${k}</option>`).join('')}</select></label><label class="field">Focal length (mm)<input name="focal" type="number" min="8" max="400" value="24"></label><label class="field">Aperture (f/)<input name="f" type="number" min="1" max="32" step="0.1" value="8"></label></div><button class="btn">Add hyperfocal card</button></form></section>
    <section class="panel"><h2 class="label">Your own card</h2><form class="prefs" data-own><label class="field">Title<input name="title" maxlength="60" required></label><label class="field">One setting or reminder per line<textarea name="lines" maxlength="600" rows="4" required></textarea></label><button class="btn">Add card</button></form></section><div class="hubgrid cardlist"></div>`;
  $('[data-hyper]', box).onsubmit = (e) => {
    e.preventDefault(); const d = new FormData(e.target), focal = +d.get('focal'), f = +d.get('f'); if (!(focal > 0 && f > 0)) return;
    const h = depthOfField(focal, f, 100, SENSORS[d.get('sensor')]).hyperfocal;
    keepCard(state, persist, `${focal}mm at f/${f}`, [d.get('sensor'), `Focus at ${h.toFixed(1)} m`, `Sharp from about ${(h / 2).toFixed(1)} m to infinity`]); list();
  };
  $('[data-own]', box).onsubmit = (e) => { e.preventDefault(); const d = new FormData(e.target); keepCard(state, persist, d.get('title'), String(d.get('lines')).split('\n').filter((l) => l.trim())); e.target.reset(); list(); };
  $('.cardlist', box).onclick = (e) => {
    const get = e.target.closest('[data-get]'), drop = e.target.closest('[data-drop]');
    if (get) cardImage(state.cards[+get.dataset.get]).toBlob((blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'shutterpath-card.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    if (drop) { state.cards.splice(+drop.dataset.drop, 1); persist(); list(); }
  };
  list();
}

function lapse(box) {
  box.innerHTML = `<form class="prefs"><div class="row profile"><label class="field">The event lasts (minutes)<input name="event" type="number" min="1" value="60"></label><label class="field">Clip length (seconds)<input name="clip" type="number" min="1" value="10"></label><label class="field">Frames per second<select name="fps"><option>24</option><option selected>25</option><option>30</option></select></label></div></form><div class="panel" aria-live="polite"><p class="big"></p><p class="muted">Keep each exposure shorter than the interval, set focus and exposure by hand, and check battery and card space.</p></div>`;
  const form = $('form', box);
  const draw = () => { const e = form.elements, t = timelapse(+e.event.value, +e.clip.value, +e.fps.value); $('.big', box).textContent = t.frames > 0 && t.interval > 0 ? `${t.frames} frames, one every ${t.interval.toFixed(1)} s` : 'Check the numbers'; };
  form.oninput = draw; form.onsubmit = (ev) => ev.preventDefault(); draw();
}
const tool = (id, name, blurb, lessons, colour, render) => ({ id, name, blurb, lessons, colour, render });
export const FIELD_TOOLS = [
  tool('range', 'Dynamic range and bit depth', 'See what a scene loses, and where the tonal steps go.', ['u2l5'], '#4f93c4', range),
  tool('harmony', 'Colour harmony and grading', 'Your colours on a wheel, with hue and split-tone controls.', ['u4l3', 'u7l2'], '#c06c9d', wheel),
  tool('edges', 'Edge check', 'Marks busy detail around the border of your frame.', ['u3l4'], '#c9953f', edges),
  tool('anatomy', 'Take a shot apart', 'Draw the light, flow and subject over any photograph.', ['u3l3', 'u4l1'], '#8b90d6', anatomy),
  tool('lapse', 'Time-lapse calculator', 'Frames and interval for a clip.', ['u2l2'], '#e2733b', lapse),
  tool('nd', 'ND filter calculator', 'Long exposure times with stacked filters.', ['u2l2', 'u6l3'], '#5f9e7a', nd),
];
export const CARD_TOOL = tool('cards', 'Field cards', 'Settings and reminders to save as images.', [], '#e2733b', cards);
