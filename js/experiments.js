// Experiments: change one thing in a drawn world and watch what happens.
import { SENSOR_SIZES, blurDisc, angleOfView, airyDisc, pixelPitch, travel, stopsBetween, direction, head, shadowed, LIGHT_PRESETS, namePattern, defects } from './physics.js';
import { depthOfField, shutterText, SENSORS } from './optics.js';
import { sourcePicker } from './tools.js';
import { $, h } from './util.js';

export const canvas = (box, w, ht, label) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: ht }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); box.append(c); return c; };
export const slider = (key, name, min, max, value, step = 1) => `<label class="ctl"><span>${name} <b data-v="${key}"></b></span><input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${name}"></label>`;
export const chips = (key, options, on) => `<div class="chips" role="group" data-chips="${key}">${options.map(([v, t]) => `<button type="button" class="pill ${String(v) === String(on) ? 'on' : ''}" data-val="${v}" aria-pressed="${String(v) === String(on)}"><span>${t}</span></button>`).join('')}</div>`;
/** Wires sliders and chip rows to a state object, calling draw after every change. */
export function controls(box, v, draw) {
  const go = () => draw(v);
  box.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { v[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; go(); } });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-val]'), row = b?.closest('[data-chips]'); if (!row) return;
    const key = row.dataset.chips; v[key] = Number.isNaN(+b.dataset.val) ? b.dataset.val : +b.dataset.val;
    row.querySelectorAll('[data-val]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    go();
  });
  go();
}
export const label = (box, key, text) => { const el = $(`[data-v="${key}"]`, box); if (el) el.textContent = text; };
export const layout = (box, side, below = '') => { box.innerHTML = `<div class="xp"><figure class="stage"></figure><div class="xpside">${side}</div></div>${below}`; return $('.stage', box); };

/* ------------------------------------------------------ shutter machine */
const SPEEDS = [1 / 2000, 1 / 500, 1 / 125, 1 / 30, 1 / 8, 1 / 2, 2];
function shutter(box) {
  const stage = layout(box, `${slider('i', 'Shutter speed', 0, SPEEDS.length - 1, 2)}${slider('t', 'Moment in the action', 0, 100, 40)}
    ${chips('pan', [[0, 'Camera still'], [1, 'Pan with the cyclist']], 0)}<button type="button" class="btn" data-play>Play the action</button><p class="reading" aria-live="polite"></p>`);
  const c = canvas(stage, 640, 400, 'A street scene with a cyclist, a thrown ball, a spinning wheel and a fountain'), g = c.getContext('2d');
  const disc = (x, y, r, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (pts, colour, width) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const bikeAt = (t) => 80 + t * 260; // pixels; t in seconds
  const frame = (t, shift) => {
    g.fillStyle = '#8fbcd4'; g.fillRect(0, 0, 640, 400); g.fillStyle = '#6d8a4f'; g.fillRect(0, 280, 640, 120); g.fillStyle = '#55565c'; g.fillRect(0, 300, 640, 60);
    for (let i = -6; i < 16; i++) { const x = i * 90 - shift; g.fillStyle = '#c9b79c'; g.fillRect(x, 130 + (((i % 3) + 3) % 3) * 22, 60, 150); g.fillStyle = '#4b4034'; g.fillRect(x + 22, 190, 16, 28); }
    // windmill, one turn every two seconds
    const wx = 520 - shift, a = t * Math.PI; line([[wx, 280], [wx, 110]], '#555', 8);
    for (let k = 0; k < 4; k++) line([[wx, 110], [wx + 70 * Math.cos(a + k * Math.PI / 2), 110 + 70 * Math.sin(a + k * Math.PI / 2)]], '#f1ece0', 12);
    // fountain drops
    for (let k = 0; k < 40; k++) { const p = (t * 1.3 + k / 40) % 1, side = k % 2 ? 1 : -1; disc(130 - shift + side * p * 55, 280 - 150 * 4 * p * (1 - p), 3, '#eef8ff'); }
    // ball in flight
    const q = (t * 0.9) % 1; disc(260 - shift + q * 170, 190 - 130 * 4 * q * (1 - q), 11, '#f2b134');
    // cyclist
    const x = bikeAt(t) - shift, turn = t * 14;
    for (const wheel of [x - 34, x + 34]) { g.strokeStyle = '#1d2230'; g.lineWidth = 5; g.beginPath(); g.arc(wheel, 322, 26, 0, 7); g.stroke(); line([[wheel - 24 * Math.cos(turn), 322 - 24 * Math.sin(turn)], [wheel + 24 * Math.cos(turn), 322 + 24 * Math.sin(turn)]], '#1d2230', 2); }
    line([[x - 34, 322], [x - 6, 288], [x + 22, 288], [x + 34, 322]], '#1d2230', 5); line([[x - 6, 288], [x + 6, 250], [x + 26, 276]], '#c0392b', 11); disc(x + 10, 232, 13, '#e0a47c');
  };
  const buffer = Object.assign(document.createElement('canvas'), { width: 640, height: 400 }), bg = buffer.getContext('2d');
  const v = { i: 2, t: 40, pan: 0 };
  const draw = () => {
    const s = SPEEDS[v.i], start = v.t / 100 * 2, samples = Math.min(90, Math.max(1, Math.round(s * 900)));
    // average the moments the shutter is open: each new sample is blended with weight 1/(n+1)
    bg.clearRect(0, 0, 640, 400);
    for (let k = 0; k < samples; k++) {
      const t = start + (samples === 1 ? 0 : s * k / (samples - 1));
      frame(t, v.pan ? bikeAt(t) - bikeAt(start) : 0);
      bg.globalAlpha = 1 / (k + 1); bg.drawImage(c, 0, 0);
    }
    bg.globalAlpha = 1; g.drawImage(buffer, 0, 0);
    label(box, 'i', shutterText(s)); label(box, 't', `${(start).toFixed(2)} s`);
    $('.reading', box).textContent = `While the shutter is open, a cyclist at 5 m/s moves ${(travel(5, s) * 100).toFixed(travel(5, s) < 0.1 ? 1 : 0)} cm.${v.pan ? ' Panning keeps the rider sharper and streaks the background.' : ''}`;
  };
  controls(box, v, draw);
  $('[data-play]', box).onclick = () => {
    const input = $('[data-k="t"]', box); let n = 0;
    const step = () => { if (!box.isConnected || n > 50) return; v.t = n * 2; input.value = v.t; n++; draw(); setTimeout(step, 60); };
    step();
  };
}

/* ------------------------------------------------ depth of field and bokeh */
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
function bokeh(box) {
  const stage = layout(box, `${slider('a', 'Aperture', 0, STOPS.length - 1, 2)}${slider('focal', 'Focal length (mm)', 24, 200, 85)}${slider('s', 'Distance to subject (m)', 1, 10, 2.5, 0.5)}${slider('gap', 'Subject to background (m)', 0.5, 30, 6, 0.5)}${chips('sensor', Object.keys(SENSOR_SIZES).map((k) => [k, k]), 'Full frame')}<dl class="stats reading" aria-live="polite"></dl>`,
    '<p class="muted small">Thin-lens approximation. The blur of the background is calculated; the shapes are drawn.</p>');
  const c = canvas(stage, 600, 400, 'A figure in front of a row of small lights'), g = c.getContext('2d');
  const draw = (v) => {
    const f = STOPS[v.a], bgAt = v.s + v.gap, blur = blurDisc(v.focal, f, v.s, bgAt), wide = SENSOR_SIZES[v.sensor][0], px = blur / wide * 600;
    const sky = g.createLinearGradient(0, 0, 0, 400); sky.addColorStop(0, '#14203a'); sky.addColorStop(1, '#2c2230'); g.fillStyle = sky; g.fillRect(0, 0, 600, 400);
    const mag = (v.focal / wide * 600) / bgAt; // pixels per metre at the background
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) {
      const wx = ((i * 37) % 60 - 30) * 0.12, wy = ((i * 23) % 17 - 8) * 0.12, x = 300 + wx * mag, y = 190 + wy * mag, r = Math.max(2, px / 2);
      g.fillStyle = `hsla(${[38, 12, 190, 320][i % 4]},85%,62%,${Math.max(0.1, Math.min(0.95, 14 / r))})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    const tall = 0.55 * (v.focal / wide * 600) / v.s, top = 200 - tall * 0.35; // head and shoulders, 55 cm
    g.fillStyle = '#e0a47c'; g.beginPath(); g.ellipse(300, top + tall * 0.2, tall * 0.17, tall * 0.22, 0, 0, 7); g.fill();
    g.fillStyle = '#3b6ea5'; g.beginPath(); g.ellipse(300, top + tall * 0.8, tall * 0.42, tall * 0.38, 0, Math.PI, 0); g.rect(300 - tall * 0.42, top + tall * 0.8, tall * 0.84, 400); g.fill();
    g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(300, top + tall * 0.11, tall * 0.18, Math.PI, 0); g.fill();
    for (const side of [-1, 1]) { g.fillStyle = '#1b1b1e'; g.beginPath(); g.arc(300 + side * tall * 0.065, top + tall * 0.2, tall * 0.018, 0, 7); g.fill(); }
    const d = depthOfField(v.focal, f, v.s, SENSORS[v.sensor]), m = (x) => (x === Infinity ? 'infinity' : `${x.toFixed(2)} m`);
    label(box, 'a', `f/${f}`); label(box, 'focal', v.focal); label(box, 's', v.s); label(box, 'gap', v.gap);
    $('.reading', box).innerHTML = `<div><dt>Background blur disc</dt><dd>${blur.toFixed(2)} mm</dd></div><div><dt>Sharp from</dt><dd>${m(d.near)}</dd></div><div><dt>Sharp to</dt><dd>${m(d.far)}</dd></div>`;
  };
  controls(box, { a: 2, focal: 85, s: 2.5, gap: 6, sensor: 'Full frame' }, draw);
}

/* ------------------------------------------------------ focal length portal */
const WORLD = [ // [kind, sideways m, depth beyond the subject m, height m]
  ['tower', -14, 90, 34], ['tower', 6, 110, 48], ['tower', 22, 85, 28], ['tree', -6, 22, 6], ['tree', 5, 16, 5], ['tree', -11, 40, 8], ['tree', 13, 36, 7], ['post', -2.2, 6, 2.4], ['post', 2.2, 6, 2.4], ['person', 0, 0, 1.7], ['post', -1.4, -1, 1],
];
export function drawWorld(g, { focal, dist, width = 36 }) {
  const k = focal / width * 600, eye = 1.5, horizon = 200;
  g.fillStyle = '#9cc3d5'; g.fillRect(0, 0, 600, horizon); g.fillStyle = '#76905a'; g.fillRect(0, horizon, 600, 200);
  for (let x = -9; x <= 9; x += 3) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); const near = 0.6, far = 200; g.moveTo(300 + x * k / near, horizon + eye * k / near); g.lineTo(300 + x * k / far, horizon + eye * k / far); g.stroke(); }
  for (const [kind, x, depth, tall] of [...WORLD].sort((a, b) => b[2] - a[2])) {
    const z = dist + depth; if (z < 0.3) continue;
    const s = k / z, X = 300 + x * s, base = horizon + eye * s, ht = tall * s;
    if (kind === 'tower') { g.fillStyle = '#7d7f8c'; g.fillRect(X - 5 * s, base - ht, 10 * s, ht); g.fillStyle = '#d9d6c8'; for (let y = 4; y < tall; y += 5) g.fillRect(X - 3.5 * s, base - y * s, 7 * s, 1.4 * s); }
    if (kind === 'tree') { g.fillStyle = '#5d4632'; g.fillRect(X - 0.2 * s, base - ht * 0.5, 0.4 * s, ht * 0.5); g.fillStyle = '#3f6b45'; g.beginPath(); g.arc(X, base - ht * 0.65, ht * 0.3, 0, 7); g.fill(); }
    if (kind === 'post') { g.fillStyle = '#c0433c'; g.fillRect(X - 0.08 * s, base - ht, 0.16 * s, ht); }
    if (kind === 'person') { g.fillStyle = '#2f4f9d'; g.fillRect(X - 0.24 * s, base - 1.4 * s, 0.48 * s, 0.75 * s); g.fillStyle = '#23303f'; g.fillRect(X - 0.2 * s, base - 0.66 * s, 0.16 * s, 0.66 * s); g.fillRect(X + 0.04 * s, base - 0.66 * s, 0.16 * s, 0.66 * s); g.fillStyle = '#e0a47c'; g.beginPath(); g.arc(X, base - 1.55 * s, 0.15 * s, 0, 7); g.fill(); }
  }
}
export function focal(box) {
  const stage = layout(box, `${chips('focal', [14, 24, 35, 50, 85, 135, 200].map((n) => [n, `${n}mm`]), 35)}${slider('d', 'Camera distance from subject (m)', 1.5, 30, 4, 0.5)}
    <label class="tick"><input type="checkbox" data-k="lock"> Keep the person the same size (move the camera as you change lens)</label>
    ${chips('sensor', Object.keys(SENSOR_SIZES).map((k) => [k, k]), 'Full frame')}<p class="reading" aria-live="polite"></p>`);
  const c = canvas(stage, 600, 400, 'A person in front of posts, trees and towers'), g = c.getContext('2d');
  const draw = (v) => {
    const width = SENSOR_SIZES[v.sensor][0], dist = v.lock ? v.focal * 4 / 35 : v.d;
    $('[data-k="d"]', box).disabled = !!v.lock;
    drawWorld(g, { focal: v.focal, dist, width });
    label(box, 'd', dist.toFixed(1));
    $('.reading', box).textContent = `Angle of view ${angleOfView(v.focal, width).toFixed(0)}° across, camera ${dist.toFixed(1)} m away.${v.sensor === 'Full frame' ? '' : ` Frames like about ${Math.round(v.focal * 36 / width)} mm on full frame.`} Perspective changes only when the camera moves.`;
  };
  controls(box, { focal: 35, d: 4, lock: false, sensor: 'Full frame' }, draw);
}

/* ------------------------------------------------------- lighting studio */
const TINTS = [['3200 K lamp', [1, 0.76, 0.52]], ['Daylight', [1, 1, 1]], ['Blue shade', [0.72, 0.83, 1]], ['Red gel', [1, 0.35, 0.3]]];
export function renderHead(g, w, ht, v) {
  const img = g.createImageData(w, ht), key = direction(v.az, v.el), fill = direction(v.az > 0 ? -35 : 35, 5), rim = direction(v.az > 0 ? -140 : 140, 30);
  const strength = v.power / 100 * (4 / v.dist ** 2), tint = TINTS[v.tint][1], soft = v.soft / 100, skin = [224, 168, 132];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const offsets = soft ? [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].map(([a, e]) => direction(v.az + a * soft * 2, v.el + e * soft * 2)) : [key];
  for (let py = 0; py < ht; py++) for (let px = 0; px < w; px++) {
    const x = (px - w / 2) / (ht / 2.1), y = (ht / 2 - py) / (ht / 2.1), z = head(x, y), i = (py * w + px) * 4;
    let rgb;
    if (z === null) rgb = [26, 26, 30].map((b) => b + v.back * 0.35);
    else {
      const e = 0.012, zx = ((head(x + e, y) ?? 0) - (head(x - e, y) ?? 0)) / (2 * e), zy = ((head(x, y + e) ?? 0) - (head(x, y - e) ?? 0)) / (2 * e);
      const len = Math.hypot(zx, zy, 1), n = [-zx / len, -zy / len, 1 / len];
      let lit = 0;
      for (const l of offsets) { const d = Math.max(0, dot(n, l)); if (d && !shadowed(x, y, z, l)) lit += d; }
      lit = lit / offsets.length * strength * (v.grid ? Math.exp(-(x * x + (y - 0.15) ** 2) / 0.35) : 1);
      const fl = Math.max(0, dot(n, fill)) * v.fill / 100 * 0.7, edge = Math.max(0, dot(n, rim)) ** 2 * v.rim / 100 * 1.6, bounce = v.reflector ? Math.max(0, dot(n, direction(-v.az, -25))) * strength * 0.3 : 0;
      rgb = skin.map((s, c) => s * (0.045 + lit * tint[c] + fl + bounce) + 255 * edge * 0.8);
    }
    img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
function diagram(az, fill, rim) {
  const at = (a, r) => [100 + r * Math.sin(a * Math.PI / 180), 100 + r * Math.cos(a * Math.PI / 180)];
  const lamp = (a, name, colour) => { const [x, y] = at(a, 74); return `<line x1="${x}" y1="${y}" x2="100" y2="100" stroke="${colour}" stroke-dasharray="4 4"/><circle cx="${x}" cy="${y}" r="11" fill="${colour}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#161618">${name}</text>`; };
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Plan view: camera at the bottom, subject in the middle"><circle cx="100" cy="100" r="18" fill="#e0a47c"/><rect x="86" y="178" width="28" height="18" rx="3" fill="#8a8a8e"/><text x="100" y="191" text-anchor="middle" font-size="9" fill="#161618">camera</text>${lamp(az, 'K', '#f2d06b')}${fill ? lamp(az > 0 ? -35 : 35, 'F', '#9fd0f2') : ''}${rim ? lamp(az > 0 ? -140 : 140, 'R', '#d9a0d0') : ''}</svg>`;
}
function lighting(box) {
  const stage = layout(box, `${chips('preset', Object.keys(LIGHT_PRESETS).map((k) => [k, k]), '')}
    ${chips('mod', [['bare', 'Bare bulb'], ['softbox', 'Softbox'], ['grid', 'Grid']], 'bare')}
    ${slider('az', 'Key light around the subject (°)', -170, 170, 50, 5)}${slider('el', 'Key light height (°)', -30, 70, 35, 5)}${slider('power', 'Key power', 20, 150, 100, 5)}${slider('dist', 'Key distance (m)', 1.5, 3.5, 2, 0.1)}${slider('soft', 'Softness (source size)', 0, 100, 0, 5)}${slider('fill', 'Fill light', 0, 100, 15, 5)}${slider('rim', 'Rim light', 0, 100, 0, 5)}${slider('back', 'Background brightness', 0, 100, 0, 5)}
    ${chips('tint', TINTS.map(([n], i) => [i, n]), 1)}<label class="tick"><input type="checkbox" data-k="reflector"> Reflector opposite the key</label>`,
  `<div class="columns"><section class="panel"><h2 class="label">Plan view</h2><div class="plan"></div></section><section class="panel" aria-live="polite"><h2 class="label">Reading</h2><div class="reading"></div></section><section class="panel"><h2 class="label">Match the pattern</h2><p class="target">Can you make a named pattern from memory?</p><button type="button" class="btn" data-challenge>Give me a target</button><p class="result" aria-live="polite"></p></section></div><p class="muted small">A simplified head and light model. It shows direction, falloff and softness; it is not a photographic render.</p>`);
  const c = canvas(stage, 260, 320, 'A modelled head lit by your lights'), g = c.getContext('2d');
  const v = { az: 50, el: 35, power: 100, dist: 2, soft: 0, fill: 15, rim: 0, back: 0, tint: 1, reflector: false, preset: '', mod: 'bare', grid: false };
  let last = '', lastMod = 'bare', waiting = false, target = null;
  const paint = () => {
    renderHead(g, 260, 320, v);
    for (const k of ['az', 'el', 'power', 'dist', 'soft', 'fill', 'rim', 'back']) label(box, k, v[k]);
    $('.plan', box).innerHTML = diagram(v.az, v.fill, v.rim);
    const key = v.power * 4 / v.dist ** 2, ratio = v.fill ? stopsBetween(key, v.fill * 0.7) : null;
    $('.reading', box).innerHTML = `<p class="big">${namePattern(v.az, v.el)}</p><p>${ratio === null ? 'No fill: shadows stay deep.' : `Key is ${ratio.toFixed(1)} stops stronger than fill.`}</p><p class="muted">Doubling the key distance would leave a quarter of the light.</p>`;
    if (target) {
      const [a, e] = LIGHT_PRESETS[target], off = Math.hypot(Math.abs(v.az) - a, v.el - e);
      $('.result', box).textContent = off <= 10 ? `That is ${target}. Well done.` : off <= 30 ? 'Close. Adjust a little.' : 'Not yet.';
    }
  };
  const draw = () => {
    if (v.mod !== lastMod) { lastMod = v.mod; v.grid = v.mod === 'grid'; v.soft = v.mod === 'softbox' ? 70 : 0; $('[data-k="soft"]', box).value = v.soft; }
    if (v.preset && v.preset !== last) { last = v.preset; [v.az, v.el] = LIGHT_PRESETS[v.preset]; $('[data-k="az"]', box).value = v.az; $('[data-k="el"]', box).value = v.el; }
    if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; if (box.isConnected) paint(); });
  };
  controls(box, v, draw);
  $('[data-challenge]', box).onclick = () => { const names = Object.keys(LIGHT_PRESETS).filter((n) => n !== target); target = names[Math.floor(Math.random() * names.length)]; $('.target', box).textContent = `Build: ${target} light, without pressing its button.`; paint(); };
}

/* ---------------------------------------------------- lens fault lab */
const FAULTS = [['vignette', 'Vignetting', 0], ['distortion', 'Distortion (pincushion − / barrel +)', -100], ['fringe', 'Colour fringing', 0], ['noise', 'Sensor noise', 0], ['flare', 'Flare', 0], ['fade', 'Faded, low-contrast look', 0]];
function faults(box) {
  sourcePicker(box, 'Add the faults that lenses and sensors can introduce, one at a time.', (area, source) => {
    const k = Math.min(1, 640 / source.width), small = Object.assign(document.createElement('canvas'), { width: Math.round(source.width * k), height: Math.round(source.height * k) });
    small.getContext('2d').drawImage(source, 0, 0, small.width, small.height);
    const data = small.getContext('2d').getImageData(0, 0, small.width, small.height).data;
    area.innerHTML = `<figure class="stage"></figure><div class="sliders">${FAULTS.map(([id, name, min]) => slider(id, name, min, 100, 0, 5)).join('')}</div>`;
    const c = canvas($('.stage', area), small.width, small.height, 'The picture with faults applied'), g = c.getContext('2d');
    let waiting = false;
    const v = Object.fromEntries(FAULTS.map(([id]) => [id, 0]));
    const paint = () => { const amounts = Object.fromEntries(Object.entries(v).map(([id, n]) => [id, n / 100])); g.putImageData(new ImageData(defects(data, c.width, c.height, amounts), c.width, c.height), 0, 0); for (const [id] of FAULTS) label(area, id, v[id]); };
    controls(area, v, () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; paint(); }); });
  });
}

/* ------------------------------------------------------- diffraction */
function diffraction(box) {
  box.innerHTML = `<div class="xp"><div class="panel big-reading" aria-live="polite"></div><div class="xpside">${slider('a', 'Aperture', 0, 9, 5)}${slider('mp', 'Megapixels', 8, 100, 24)}${chips('sensor', Object.keys(SENSOR_SIZES).map((k) => [k, k]), 'Full frame')}</div></div><p class="muted small">Green light, ideal lens. Real lenses also have faults that improve as you stop down.</p>`;
  const list = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32];
  controls(box, { a: 5, mp: 24, sensor: 'Full frame' }, (v) => {
    const f = list[v.a], disc = airyDisc(f), pitch = pixelPitch(v.mp, SENSOR_SIZES[v.sensor]), over = disc / pitch;
    label(box, 'a', `f/${f}`); label(box, 'mp', v.mp);
    const dot = (px) => `<i style="width:${Math.min(150, px * 8)}px;height:${Math.min(150, px * 8)}px"></i>`;
    $('.big-reading', box).innerHTML = `<div class="discs"><figure>${dot(disc)}<figcaption>Diffraction disc ${disc.toFixed(1)} µm</figcaption></figure><figure><i class="px" style="width:${pitch * 8}px;height:${pitch * 8}px"></i><figcaption>One pixel ${pitch.toFixed(1)} µm</figcaption></figure></div>
      <p class="big">${over < 2 ? 'Little softening from diffraction' : over < 3.5 ? 'Diffraction starts to show at full size' : 'Diffraction is softening fine detail'}</p><p>The disc spans ${over.toFixed(1)} pixels.</p>`;
  });
}

export const EXPERIMENTS = [
  { id: 'shutter', name: 'Shutter speed machine', blurb: 'Scrub through speeds and watch motion freeze, smear or streak.', lessons: ['u2l2', 'u6l2'], colour: '#2f6fed', render: shutter },
  { id: 'bokeh', name: 'Depth of field lab', blurb: 'Aperture, focal length and distance against a wall of lights.', lessons: ['u2l1', 'u5l2'], colour: '#c9953f', render: bokeh },
  { id: 'focal', name: 'Focal length portal', blurb: 'Seven lenses, three sensor sizes, and what moving the camera really does.', lessons: ['u5l1', 'u5l3'], colour: '#5f9e7a', render: focal },
  { id: 'lighting', name: 'Virtual lighting studio', blurb: 'Move a key, fill and rim light around a head and build classic patterns.', lessons: ['u4l1', 'u4l4', 'u7l1'], colour: '#8b90d6', render: lighting },
  { id: 'faults', name: 'Lens fault lab', blurb: 'Vignetting, distortion, fringing, noise and flare on your own photo.', lessons: ['u5l4', 'u7l2'], colour: '#4f93c4', render: faults },
  { id: 'diffraction', name: 'Diffraction experiment', blurb: 'Why the smallest aperture is not always the sharpest.', lessons: ['u2l1', 'u5l3'], colour: '#c06c9d', render: diffraction },
];
