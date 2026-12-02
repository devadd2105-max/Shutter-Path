// More laboratories: the virtual camera, light, editing and planning.
import { canvas, slider, chips, controls, label, layout } from './experiments.js';
import { sourcePicker } from './tools.js';
import * as P from './pictures.js';
import { lightTimes, clock, sunPosition } from './solar.js';
import { analyse } from './lab.js';
import { defects } from './physics.js';
import { $ } from './util.js';

const soon = (fn) => { let waiting = false; return () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; fn(); }); }; };
/** A smaller copy of the chosen photo with its pixels, so sliders stay quick. */
function working(source, max = 520) {
  const k = Math.min(1, max / source.width), c = Object.assign(document.createElement('canvas'), { width: Math.round(source.width * k), height: Math.round(source.height * k) });
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(source, 0, 0, c.width, c.height);
  return { w: c.width, h: c.height, c, data: g.getImageData(0, 0, c.width, c.height).data };
}
/** The common shape of a photo lab: pick a picture, move controls, see pixels change. */
const photoTool = (lead, controlsHtml, start, run) => (box) => sourcePicker(box, lead, (area, source) => {
  const src = working(source);
  area.innerHTML = `<figure class="stage"></figure><div class="sliders">${controlsHtml}</div><p class="reading" aria-live="polite"></p>`;
  const out = canvas($('.stage', area), src.w, src.h, 'Your picture with the changes applied'), g = out.getContext('2d'), v = { ...start };
  const paint = () => { for (const k of Object.keys(v)) label(area, k, v[k]); run({ g, v, src, area, put: (d) => g.putImageData(new ImageData(d, src.w, src.h), 0, 0) }); };
  controls(area, v, soon(paint));
});

const white = photoTool('Set white balance by eye.', `${slider('warmth', 'Blue to orange', -100, 100, 0, 5)}${slider('tint', 'Green to magenta', -100, 100, 0, 5)}`, { warmth: 0, tint: 0 }, ({ v, src, put }) => put(P.balance(src.data, v.warmth / 100, v.tint / 100)));
const HUES = [[0, 'Red'], [30, 'Orange'], [55, 'Yellow'], [120, 'Green'], [195, 'Aqua'], [225, 'Blue'], [300, 'Magenta']];
const curves = photoTool('Shape the tone curve, then adjust one colour at a time (HSL).', `${['Blacks', 'Shadows', 'Midtones', 'Highlights', 'Whites'].map((n, i) => slider(`p${i}`, n, 0, 255, [0, 64, 128, 192, 255][i])).join('')}${chips('hue', HUES, 225)}${slider('sat', 'Saturation of that colour', -100, 100, 0, 5)}${slider('light', 'Lightness of that colour', -100, 100, 0, 5)}`,
  { p0: 0, p1: 64, p2: 128, p3: 192, p4: 255, hue: 225, sat: 0, light: 0 }, ({ v, src, put }) => put(P.hueAdjust(P.applyCurve(src.data, P.curve([v.p0, v.p1, v.p2, v.p3, v.p4])), v.hue, v.sat / 100, v.light / 100)));
const burn = photoTool('Dodge and burn with a soft circular mask: the basis of local editing.', `${slider('x', 'Across', 0, 100, 50)}${slider('y', 'Down', 0, 100, 50)}${slider('r', 'Size', 5, 70, 25)}${slider('a', 'Burn − / dodge +', -20, 20, 8)}<label class="tick"><input type="checkbox" data-k="inv"> Apply outside the circle instead</label>`,
  { x: 50, y: 50, r: 25, a: 8, inv: false }, ({ v, src, put }) => put(P.dodge(src.data, src.w, src.h, v.x / 100, v.y / 100, v.r / 100, v.a / 10, v.inv)));
const bw = photoTool('Convert to black and white by choosing how much each colour counts.', `${slider('r', 'Red', 0, 100, 30)}${slider('g', 'Green', 0, 100, 60)}${slider('b', 'Blue', 0, 100, 10)}`, { r: 30, g: 60, b: 10 }, ({ v, src, put }) => put(P.mono(src.data, v.r, v.g, v.b)));
const detail = photoTool('Compare sharpening with noise reduction. Look closely at edges and smooth areas.', `${slider('noise', 'Add noise', 0, 100, 0, 5)}${slider('smooth', 'Noise reduction', 0, 3, 0)}${slider('sharp', 'Sharpening', 0, 30, 0)}`, { noise: 0, smooth: 0, sharp: 0 }, ({ v, src, put }) => {
  let d = v.noise ? defects(src.data, src.w, src.h, { noise: v.noise / 100 }, seeded(5)) : src.data;
  if (v.smooth) d = P.blur(d, src.w, src.h, v.smooth);
  put(v.sharp ? P.sharpen(d, src.w, src.h, v.sharp / 10) : d);
});
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const isolate = photoTool('Keep one colour and turn everything else grey.', `${chips('hue', HUES, 0)}${slider('width', 'How wide a range', 10, 80, 30, 5)}`, { hue: 0, width: 30 }, ({ v, src, put }) => put(P.isolate(src.data, v.hue, v.width)));
const xray = photoTool('Look through the subject at the structure: edges, tonal masses and colour.', chips('view', [['photo', 'Photo'], ['edges', 'Edges'], ['values', 'Tonal blocks'], ['saturation', 'Colour strength'], ['squint', 'Squint (visual weight)']], 'edges'), { view: 'edges' }, ({ v, src, put, area }) => {
  put(v.view === 'photo' ? src.data : v.view === 'squint' ? P.blur(src.data, src.w, src.h, 9) : P.xray(src.data, src.w, src.h, v.view));
  $('.reading', area).textContent = { photo: '', edges: 'Where do the strongest edges pull your eye?', values: 'Is there a clear separation between subject and background tones?', saturation: 'Bright here means strong colour: does it sit on your subject?', squint: 'With detail gone, what still stands out is what carries the most weight.' }[v.view];
});
function guides(g, w, h, kind) {
  const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5;
  if (kind === 'thirds' || kind === 'golden') for (const f of kind === 'thirds' ? [1 / 3, 2 / 3] : [0.382, 0.618]) { line(w * f, 0, w * f, h); line(0, h * f, w, h * f); }
  if (kind === 'diagonals') { line(0, 0, w, h); line(w, 0, 0, h); }
  if (kind === 'triangles') { line(0, h, w, 0); const t = (w * w) / (w * w + h * h); line(0, 0, w * (1 - t), h * t); line(w, h, w * t, h * (1 - t)); }
  if (kind === 'symmetry') { line(0, 0, w, h); line(w, 0, 0, h); const t = Math.min(h / w, w / h), dx = h * t, dy = w * t; line(w, 0, w - dx, dy); line(0, 0, dx, dy); line(w, h, w - dx, h - dy); line(0, h, dx, h - dy); }
  if (kind === 'centre') { line(w / 2, 0, w / 2, h); line(0, h / 2, w, h / 2); }
  if (kind === 'spiral') { let x = 0, y = 0, a = w, b = h; for (let i = 0; i < 7; i++) { const side = i % 4, s = Math.min(a, b) * 0.62; g.beginPath(); const [cx, cy] = side === 0 ? [x + s, y + b] : side === 1 ? [x, y + s] : side === 2 ? [x + a - s, y] : [x + a, y + b - s]; g.ellipse(cx, cy, side % 2 ? a * 0.618 : s, side % 2 ? s : b * 0.618, 0, [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][side], [1.5 * Math.PI, 2 * Math.PI, 0.5 * Math.PI, Math.PI][side]); g.stroke(); if (side === 0) { x += a * 0.618; a *= 0.382; } else if (side === 1) { y += b * 0.618; b *= 0.382; } else if (side === 2) { a *= 0.382; } else { b *= 0.382; } } }
}
const overlay = photoTool('Lay composition guides over your picture. They are questions to ask, not rules to obey.', `${chips('guide', [['thirds', 'Thirds'], ['golden', 'Golden ratio'], ['diagonals', 'Diagonals'], ['symmetry', 'Dynamic symmetry'], ['triangles', 'Triangles'], ['spiral', 'Spiral'], ['centre', 'Centre']], 'thirds')}<label class="tick"><input type="checkbox" data-k="flip"> Mirror the guide</label>`, { guide: 'thirds', flip: false }, ({ g, v, src, put }) => {
  put(src.data); g.save(); if (v.flip) { g.translate(src.w, 0); g.scale(-1, 1); } guides(g, src.w, src.h, v.guide); g.restore();
});

/* ------------------------------------------------------ virtual camera */
const AP = [1.8, 2.8, 4, 5.6, 8, 11, 16], SH = [2000, 1000, 500, 250, 125, 60, 30, 15], ISO = [100, 200, 400, 800, 1600, 3200, 6400, 12800];
/** Stops brighter (+) or darker (−) than a correct exposure for this evening scene (EV 10). */
export const exposureError = (a, s, i, ev = 10) => Math.log2(ISO[i] / 100) - Math.log2(AP[a] ** 2 * SH[s]) + ev;
export const LIGHT_LEVELS = [[15, 'Bright sun'], [10, 'Evening'], [7, 'Indoors']];
export const CAMERA_GOALS = {
  free: ['Free play', '', () => true],
  freeze: ['Freeze the runner', 'Correct exposure at 1/500 s or faster.', (a, s) => SH[s] >= 500],
  motion: ['Show movement', 'Correct exposure at 1/30 s or slower.', (a, s) => SH[s] <= 30],
  blur: ['Soft background', 'Correct exposure at f/2.8 or wider.', (a) => AP[a] <= 2.8],
  clean: ['Cleanest file', 'Correct exposure at ISO 200 or lower, 1/125 s or faster.', (a, s, i) => ISO[i] <= 200 && SH[s] >= 125],
};
export const goalMet = (goal, a, s, i, ev = 10) => goal !== 'free' && Math.abs(exposureError(a, s, i, ev)) < 0.6 && CAMERA_GOALS[goal][2](a, s, i);
/** With exposure held, moving one control makes another answer: aperture or shutter move ISO, ISO moves the shutter. */
export function holdExposure(v, moved, ev = 10) {
  const key = moved === 'i' ? 's' : 'i', size = key === 's' ? SH.length : ISO.length;
  let best = v[key], off = Infinity;
  for (let n = 0; n < size; n++) { const t = { ...v, [key]: n }, e = Math.abs(exposureError(t.a, t.s, t.i, ev)); if (e < off) { off = e; best = n; } }
  return { ...v, [key]: best };
}
function camera(box) {
  const stage = layout(box, `${chips('goal', Object.entries(CAMERA_GOALS).map(([k, g]) => [k, g[0]]), 'free')}<p class="camgoal" aria-live="polite"></p>${chips('ev', LIGHT_LEVELS, 10)}${slider('a', 'Aperture', 0, AP.length - 1, 3)}${slider('s', 'Shutter', 0, SH.length - 1, 3)}${slider('i', 'ISO', 0, ISO.length - 1, 1)}<label class="tick"><input type="checkbox" data-k="lock"> Hold exposure: when you move one control, another answers</label><button type="button" class="btn primary" data-shoot>Take the photo</button><p class="reading" aria-live="polite"></p>`, '<section class="block"><div class="blockhead"><h2>Compare your shots</h2></div><div class="thumbs shots"><p class="muted">Take photos with different settings and they line up here.</p></div></section>');
  const c = canvas(stage, 480, 320, 'The view through the virtual camera'), g = c.getContext('2d', { willReadFrequently: true }), v = { a: 3, s: 3, i: 1, goal: 'free', ev: 10, lock: false };
  stage.insertAdjacentHTML('beforeend', '<div class="histo camhisto" role="img" aria-label="Live histogram, black on the left"></div>');
  const draw = () => {
    const defocus = (8 / AP[v.a]) * 2.2, smear = 900 / SH[v.s];
    g.filter = `blur(${defocus.toFixed(1)}px)`; const sky = g.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, '#6a86b0'); sky.addColorStop(1, '#d8a777'); g.fillStyle = sky; g.fillRect(-20, -20, 520, 360);
    for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#4d4a55' : '#645c66'; g.fillRect(k * 56 - 10, 110 + (k * 37) % 70, 50, 220); g.fillStyle = '#ffd98a'; g.fillRect(k * 56 + 5, 190, 8, 12); }
    g.filter = 'none'; g.fillStyle = '#4a5a40'; g.fillRect(0, 262, 480, 58);
    g.fillStyle = '#e0a47c'; g.beginPath(); g.arc(165, 150, 34, 0, 7); g.fill(); g.fillStyle = '#31574a'; g.fillRect(122, 186, 86, 90); g.fillStyle = '#251a16'; g.beginPath(); g.arc(165, 142, 35, Math.PI, 0); g.fill();
    // a runner, smeared by slow shutters
    const n = Math.max(1, Math.min(30, Math.round(smear / 2)));
    for (let k = 0; k < n; k++) { const x = 340 - smear / 2 + smear * k / n; g.globalAlpha = n === 1 ? 1 : Math.min(1, 2.2 / n); g.fillStyle = '#c0392b'; g.fillRect(x - 10, 200, 20, 42); g.fillRect(x - 14, 242, 8, 30); g.fillRect(x + 6, 242, 8, 30); g.beginPath(); g.arc(x, 188, 11, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const err = exposureError(v.a, v.s, v.i, v.ev), img = g.getImageData(0, 0, 480, 320), gain = 2 ** (Math.max(-5, Math.min(5, err)) / 2.2), grain = Math.max(0, v.i - 1) * 9, r = seeded(11);
    for (let k = 0; k < img.data.length; k += 4) { const noise = grain ? (r() - 0.5) * grain : 0; for (let j = 0; j < 3; j++) img.data[k + j] = img.data[k + j] * gain + noise; }
    g.putImageData(img, 0, 0);
    label(box, 'a', `f/${AP[v.a]}`); label(box, 's', `1/${SH[v.s]}`); label(box, 'i', ISO[v.i]);
    $('.reading', box).textContent = Math.abs(err) < 0.6 ? 'Exposure looks right.' : `${Math.abs(err).toFixed(1)} stops too ${err > 0 ? 'bright' : 'dark'}.${err > 0.6 && exposureError(AP.length - 1, v.s, 0, v.ev) > 0.6 ? ' Even f/16 at ISO 100 is too bright at this speed: this is when you need an ND filter.' : ''}`;
    $('.camgoal', box).textContent = v.goal === 'free' ? '' : goalMet(v.goal, v.a, v.s, v.i, v.ev) ? 'Challenge met.' : CAMERA_GOALS[v.goal][1];
    const hist = analyse(img.data).hist, top = Math.max(...hist);
    $('.histo', box).innerHTML = hist.map((n) => `<i style="height:${n / top * 100}%"></i>`).join('');
  };
  const redraw = soon(draw);
  // registered before controls(), so the held value is in place when the frame is drawn
  box.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!v.lock || !['a', 's', 'i'].includes(k)) return;
    Object.assign(v, holdExposure({ ...v, [k]: +e.target.value }, k, v.ev));
    for (const c of ['a', 's', 'i']) $(`[data-k="${c}"]`, box).value = v[c];
  });
  controls(box, v, redraw); draw();
  $('[data-shoot]', box).onclick = () => {
    draw(); const row = $('.shots', box); row.querySelector('p')?.remove();
    const fig = document.createElement('figure'); fig.innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.8)}" alt="A captured frame"><figcaption>f/${AP[v.a]} · 1/${SH[v.s]} · ISO ${ISO[v.i]}</figcaption>`;
    row.prepend(fig); while (row.children.length > 6) row.lastChild.remove();
  };
}

/* ---------------------------------------------------------------- flash */
export const flashDistance = (gn, f, iso) => gn * Math.sqrt(iso / 100) / f;
function flash(box) {
  const stage = layout(box, `${slider('gn', 'Flash guide number (m, ISO 100)', 8, 60, 28)}${slider('a', 'Aperture', 0, AP.length - 1, 2)}${slider('i', 'ISO', 0, 5, 2)}${slider('d', 'Distance to person (m)', 1, 15, 3, 0.5)}${slider('s', 'Shutter', 1, SH.length - 1, 5)}<label class="tick"><input type="checkbox" data-k="on" checked> Flash on</label><p class="reading" aria-live="polite"></p>`);
  const c = canvas(stage, 480, 320, 'A person in a dim room'), g = c.getContext('2d');
  controls(box, { gn: 28, a: 2, i: 2, d: 3, s: 5, on: true }, (v) => {
    const iso = ISO[v.i], reach = flashDistance(v.gn, AP[v.a], iso), onPerson = v.on ? (reach / v.d) ** 2 : 0, onWall = v.on ? (reach / (v.d + 4)) ** 2 : 0;
    const ambient = 2 ** (5 - Math.log2(AP[v.a] ** 2 * SH[v.s]) + Math.log2(iso / 100));
    const shade = (base, light) => `rgb(${base.map((x) => Math.min(255, Math.round(x * Math.min(3, light) ** (1 / 2.2)))).join(',')})`;
    g.fillStyle = shade([150, 130, 112], ambient + onWall); g.fillRect(0, 0, 480, 320); g.fillStyle = shade([200, 160, 80], ambient * 6); g.beginPath(); g.arc(400, 60, 22, 0, 7); g.fill();
    const k = Math.min(1.6, 3 / v.d); g.save(); g.translate(240, 320); g.scale(k, k);
    g.fillStyle = shade([60, 110, 150], ambient + onPerson); g.fillRect(-55, -130, 110, 130); g.fillStyle = shade([225, 170, 135], ambient + onPerson); g.beginPath(); g.arc(0, -165, 38, 0, 7); g.fill(); g.restore();
    label(box, 'gn', v.gn); label(box, 'a', `f/${AP[v.a]}`); label(box, 'i', iso); label(box, 'd', v.d); label(box, 's', `1/${SH[v.s]}`);
    $('.reading', box).textContent = `Full power correctly lights a subject at ${reach.toFixed(1)} m (guide number ÷ f-number).${v.on ? ` Yours is ${Math.abs(Math.log2(onPerson || 1e-9)).toFixed(1)} stops ${onPerson > 1 ? 'over' : 'under'} at full power.` : ''} The shutter changes the room, not the flash.${SH[v.s] > 250 ? ' Faster than about 1/250 most cameras need high-speed sync.' : ''}`;
  });
}

/* ----------------------------------------------- rolling and global shutter */
function rolling(box) {
  const stage = layout(box, `${slider('speed', 'How fast the fan spins', 0, 100, 60, 5)}${slider('read', 'Sensor readout time (ms)', 0, 60, 30, 5)}<p class="reading">0 ms behaves like a global or fast mechanical shutter. A slow electronic readout bends moving things.</p>`);
  const c = canvas(stage, 400, 400, 'A three-bladed fan'), g = c.getContext('2d');
  controls(box, { speed: 60, read: 30 }, (v) => {
    const turn = v.speed * 0.9, img = g.createImageData(400, 400);
    for (let y = 0; y < 400; y++) { const at = (y / 400) * (v.read / 1000) * turn;
      for (let x = 0; x < 400; x++) { const dx = x - 200, dy = y - 200, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - at, blade = r < 180 && Math.cos(3 * a) > 0.82, i = (y * 400 + x) * 4;
        const colour = r < 22 ? [210, 85, 85] : blade ? [235, 232, 224] : [38, 52, 70]; img.data.set([...colour, 255], i); } }
    g.putImageData(img, 0, 0); label(box, 'speed', v.speed); label(box, 'read', v.read);
  });
}

/* ------------------------------------------------- computational photography */
function stacking(box) {
  box.innerHTML = `${chips('mode', [['focus', 'Focus stacking'], ['hdr', 'HDR merge'], ['pano', 'Panorama']], 'focus')}<figure class="stage"></figure><div class="sliders"></div><p class="reading" aria-live="polite"></p>`;
  const c = canvas($('.stage', box), 480, 270, 'A computational photography demonstration'), g = c.getContext('2d', { willReadFrequently: true });
  const flowers = (focus) => { g.fillStyle = '#1f3327'; g.fillRect(0, 0, 480, 270); [[90, 170, 34, '#d25555'], [240, 140, 48, '#f2d06b'], [390, 110, 62, '#8b90d6']].forEach(([x, y, r, col], k) => { g.filter = focus === null || focus === k ? 'none' : `blur(${Math.abs(focus - k) * 4}px)`; for (let p = 0; p < 8; p++) { g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(p * 0.785) * r * 0.6, y + Math.sin(p * 0.785) * r * 0.6, r * 0.45, r * 0.22, p * 0.785, 0, 7); g.fill(); } g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.fill(); }); g.filter = 'none'; };
  const room = (ev) => { const k = 2 ** (ev / 2.2), paint = (rgbv, x, y, w, h) => { g.fillStyle = `rgb(${rgbv.map((n) => Math.min(255, n * k)).join(',')})`; g.fillRect(x, y, w, h); }; paint([40, 32, 28], 0, 0, 480, 270); paint([420, 440, 480], 270, 40, 170, 130); paint([240, 250, 270], 290, 60, 60, 40); paint([14, 12, 11], 40, 150, 140, 90); paint([26, 22, 18], 60, 165, 40, 30); };
  const wide = () => { g.fillStyle = '#9cc3d5'; g.fillRect(0, 0, 480, 270); for (let k = 0; k < 7; k++) { g.fillStyle = ['#5d6b8a', '#6f7f6a', '#8a6f5d'][k % 3]; g.beginPath(); g.moveTo(k * 80 - 60, 270); g.lineTo(k * 80 + 10, 90 + (k * 53) % 80); g.lineTo(k * 80 + 100, 270); g.fill(); } };
  const v = { mode: 'focus', n: 0 };
  const draw = () => {
    const bar = $('.sliders', box);
    if (bar.dataset.mode !== v.mode) { bar.dataset.mode = v.mode; v.n = 0; bar.innerHTML = chips('n', v.mode === 'focus' ? [[0, 'Front focus'], [1, 'Middle focus'], [2, 'Back focus'], [3, 'Stacked']] : v.mode === 'hdr' ? [[0, 'Dark frame'], [1, 'Middle frame'], [2, 'Bright frame'], [3, 'Merged']] : [[0, 'Frame 1'], [1, 'Frame 2'], [2, 'Frame 3'], [3, 'Stitched']], 0); }
    if (v.mode === 'focus') flowers(v.n === 3 ? null : v.n);
    if (v.mode === 'hdr') { if (v.n === 3) { const frames = [-2, 0, 2].map((ev) => { room(ev); return g.getImageData(0, 0, 480, 270).data; }); g.putImageData(new ImageData(P.merge(frames), 480, 270), 0, 0); } else room([-2, 0, 2][v.n]); }
    if (v.mode === 'pano') { wide(); if (v.n < 3) { const x = v.n * 140; g.fillStyle = 'rgba(10,10,12,.82)'; g.fillRect(0, 0, x, 270); g.fillRect(x + 200, 0, 480 - x - 200, 270); } }
    $('.reading', box).textContent = { focus: 'Stacking keeps the sharpest part of each frame. Real software must also align them.', hdr: 'The merge takes shadows from the bright frame and highlights from the dark one.', pano: 'Each frame overlaps its neighbour by about a third so software can match them.' }[v.mode];
  };
  controls(box, v, draw);
}

/* ------------------------------------------------------- raw and JPEG */
function raw(box) {
  box.innerHTML = `<p class="muted">The same under-exposed gradient, brightened. 8 bits stands in for a JPEG and 14 bits for a raw file. Real files differ in other ways too.</p><figure class="stage"></figure>${slider('stops', 'Stops under-exposed, then recovered', 0, 8, 5)}<p class="muted small">Top: 8-bit. Bottom: 14-bit.</p>`;
  const c = canvas($('.stage', box), 480, 200, 'Two gradients after recovery'), g = c.getContext('2d');
  const src = new Uint8ClampedArray(480 * 100 * 4);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 480; x++) src.set([x / 480 * 230 + 12, x / 480 * 170 + 20, 90 + y / 3, 255], (y * 480 + x) * 4);
  controls(box, { stops: 5 }, (v) => { g.putImageData(new ImageData(P.recover(src, v.stops, 8), 480, 100), 0, 0); g.putImageData(new ImageData(P.recover(src, v.stops, 14), 480, 100), 0, 100); label(box, 'stops', v.stops); });
}

/* -------------------------------------------------- creative techniques */
function creative(box) {
  sourcePicker(box, 'Try multiple exposure, camera movement, reflections and shaped bokeh.', (area, source) => {
    const src = working(source);
    area.innerHTML = `${chips('fx', [['double', 'Multiple exposure'], ['icm', 'Camera movement'], ['reflect', 'Reflection'], ['bokeh', 'Shaped bokeh']], 'double')}<figure class="stage"></figure>${slider('n', 'Strength', 0, 100, 50, 5)}`;
    const c = canvas($('.stage', area), src.w, src.h, 'The creative effect'), g = c.getContext('2d'), { w, h } = src;
    controls(area, { fx: 'double', n: 50 }, (v) => {
      const k = v.n / 100; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(src.c, 0, 0); label(area, 'n', v.n);
      if (v.fx === 'double') { g.globalCompositeOperation = 'screen'; g.globalAlpha = k; g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(src.c, 0, 0); g.restore(); }
      if (v.fx === 'icm') for (let i = 1; i <= 24; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(src.c, 0, -k * h * 0.25 * i / 24); }
      if (v.fx === 'reflect') { const y = h * (0.35 + k * 0.5); g.fillStyle = '#10202a'; g.fillRect(0, y, w, h - y); g.save(); g.translate(0, 2 * y); g.scale(1, -1); g.globalAlpha = 0.7; g.drawImage(src.c, 0, 0); g.restore(); }
      if (v.fx === 'bokeh') { g.fillStyle = 'rgba(8,8,16,.6)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,190,90,.5)'; for (let i = 0; i < 30; i++) { const x = (i * 137) % w, y = (i * 91) % h, r = 6 + k * 30; g.beginPath(); for (let p = 0; p < 10; p++) { const a = p * Math.PI / 5 - Math.PI / 2, d = p % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    });
  });
}

/* ------------------------------------------------------- light planner */
function golden(box) {
  const today = new Date(), iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  box.innerHTML = `<p class="muted">Calculated on this device from the sun’s position, to within a few minutes. It does not know your weather or hills.</p>
    <form class="prefs"><div class="chips">${[['Singapore', 1.35, 103.82, 8], ['Mumbai', 19.08, 72.88, 5.5], ['London', 51.5, -0.13, 0], ['New York', 40.71, -74, -5], ['Sydney', -33.87, 151.21, 11], ['Tokyo', 35.68, 139.69, 9]].map((c) => `<button type="button" class="pill" data-city="${c.slice(1)}"><span>${c[0]}</span></button>`).join('')}</div>
    <div class="row profile"><label class="field">Date<input name="date" type="date" value="${iso}"></label><label class="field">Latitude<input name="lat" type="number" step="0.01" min="-90" max="90" value="1.35"></label><label class="field">Longitude<input name="lon" type="number" step="0.01" min="-180" max="180" value="103.82"></label><label class="field">Hours from UTC<input name="tz" type="number" step="0.25" min="-12" max="14" value="8"></label><label class="field">Time of day<input name="time" type="time" value="17:30"></label></div></form><p class="sunat" aria-live="polite"></p><div class="panel out" aria-live="polite"></div>`;
  const form = $('form', box);
  const draw = () => {
    const e = form.elements, [y, m, d] = e.date.value.split('-').map(Number); if (!y) return;
    const times = lightTimes(y, m, d, +e.lat.value, +e.lon.value, +e.tz.value), [hh, mm] = e.time.value.split(':').map(Number);
    if (!Number.isNaN(hh)) {
      const { altitude, azimuth } = sunPosition(new Date(Date.UTC(y, m - 1, d, hh, mm - e.tz.value * 60)), +e.lat.value, +e.lon.value), point = (a) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / 45) % 8];
      $('.sunat', box).textContent = altitude <= 0 ? `The sun is below the horizon (${altitude.toFixed(0)}°).` : `Sun ${altitude.toFixed(0)}° high in the ${point(azimuth)} (bearing ${azimuth.toFixed(0)}°). Shadows point ${point(azimuth + 180)}${altitude > 3 ? `, about ${(1 / Math.tan(altitude * Math.PI / 180)).toFixed(1)} times as long as the object is tall` : ' and are very long'}.`;
    }
    $('.out', box).innerHTML = times.length ? `<dl class="stats">${times.map(([p, a, b]) => `<div><dt>${p === 'golden' ? 'Golden light' : 'Blue hour'}</dt><dd>${clock(a)} to ${clock(b)}</dd></div>`).join('')}</dl>` : '<p>No golden or blue period on this day at this place.</p>';
  };
  box.addEventListener('input', draw); form.onsubmit = (e) => e.preventDefault();
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-city]'); if (!b) return; [form.elements.lat.value, form.elements.lon.value, form.elements.tz.value] = b.dataset.city.split(','); draw(); });
  draw();
}

const lab = (id, name, blurb, lessons, colour, render) => ({ id, name, blurb, lessons, colour, render });
export const LABS = [
  lab('camera', 'Virtual camera', 'One scene, your exposure triangle. Shoot and compare side by side.', ['u2l3', 'u2l4'], '#2f6fed', camera),
  lab('white', 'White balance lab', 'Warm, cool and tint on your own picture.', ['u4l2'], '#c9953f', white),
  lab('flash', 'Flash lab', 'Guide numbers, sync speed and dragging the shutter.', ['u7l1'], '#8b90d6', flash),
  lab('golden', 'Golden hour planner', 'When the soft light arrives, for any date and place.', ['u4l1', 'u6l3'], '#e2733b', golden),
  lab('rolling', 'Rolling shutter', 'Why fast things bend with an electronic shutter.', ['u2l2'], '#4f93c4', rolling),
  lab('stacking', 'Computational lab', 'Focus stacking, HDR and panoramas, step by step.', ['u1l3', 'u6l3'], '#5f9e7a', stacking),
  lab('creative', 'Experimental lab', 'Multiple exposure, camera movement, reflections, shaped bokeh.', ['u7l4'], '#c06c9d', creative),
];
export const EDIT_LABS = [
  lab('curves', 'Tone curve and HSL', 'Shape contrast, then colour by colour.', ['u7l2', 'u4l3'], '#2f6fed', curves),
  lab('burn', 'Masking, dodge and burn', 'Brighten or darken only where you choose.', ['u7l2'], '#c9953f', burn),
  lab('bw', 'Black and white lab', 'Filters decide how colours become greys.', ['u7l2', 'u4l3'], '#9a9a9a', bw),
  lab('detail', 'Noise and sharpening', 'What each one costs.', ['u7l2'], '#4f93c4', detail),
  lab('raw', 'Raw against JPEG', 'Push a dark file and watch which one holds.', ['u1l3', 'u2l5'], '#8b90d6', raw),
  lab('isolate', 'Colour isolation', 'Study one colour’s role in a frame.', ['u4l3'], '#e2733b', isolate),
  lab('xray', 'Photo x-ray', 'Edges, tonal masses, colour and visual weight.', ['u3l3', 'u3l4'], '#5f9e7a', xray),
  lab('overlay', 'Composition overlays', 'Thirds, golden ratio, diagonals and more.', ['u3l1', 'u3l2'], '#c06c9d', overlay),
];
