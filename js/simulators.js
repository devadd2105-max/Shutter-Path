// More simulators: tracking, long exposure, night sky, shake, venues, water, breathing, drone, reflector, darkroom.
// Each says what is simplified. Pure sums are exported for the tests.
import { canvas, slider, chips, controls, label, layout } from './experiments.js';
import { $ } from './util.js';

export const rule500 = (focal, crop) => 500 / (focal * crop);
export const npf = (focal, f, pitch) => (35 * f + 30 * pitch) / focal;
/** Length of an equatorial star trail in pixels (focal in mm, pitch in micrometres). */
export const trailPixels = (seconds, focal, pitch) => 7.292e-5 * seconds * focal / (pitch / 1000);
export const handheld = (focal, crop, stops) => (2 ** stops) / (focal * crop);
/** ISO needed for a correct exposure in light of the given EV (ISO 100). */
export const isoFor = (ev, f, seconds) => 100 * (f * f / seconds) / 2 ** ev;
export const footprint = (height, focal, sensorW = 13.2, sensorH = 8.8) => [height * sensorW / focal, height * sensorH / focal];
export const waterGain = (depth) => [0.35, 0.07, 0.035].map((k) => Math.exp(-k * depth));
export const fmtTime = (s) => (s >= 1 ? `${+s.toFixed(1)} s` : `1/${Math.round(1 / s)} s`);

const note = (box, text) => { $('.note', box).innerHTML = text; };
const NOTE = '<p class="reading note" aria-live="polite"></p>';
const wire = (box, v, draw) => { controls(box, v, draw); draw(v); };

function tracking(box) {
  const modes = { runner: 'Runner', car: 'Racing car', bird: 'Bird in flight', animal: 'Wild animal' };
  const stage = layout(box, `${chips('mode', Object.entries(modes), 'runner')}${slider('size', 'Focus area size', 30, 110, 70)}<button type="button" class="btn primary" data-start>Start 8 seconds</button><p>Keep the square on the subject. Drag on the picture or use the arrow keys.</p>${NOTE}`);
  const c = canvas(stage, 480, 300, 'A moving subject and your focus area'), g = c.getContext('2d'), v = { mode: 'runner', size: 70 };
  let af = [240, 150], run = null;
  const where = (t) => v.mode === 'runner' ? [40 + (t * 60) % 400, 190 + Math.sin(t * 9) * 5]
    : v.mode === 'car' ? [(t * 190) % 520 - 20, 200]
      : v.mode === 'bird' ? [240 + Math.sin(t * 1.3) * 190 + Math.sin(t * 4.1) * 30, 120 + Math.sin(t * 2.2) * 70 + Math.cos(t * 5.3) * 25]
        : [240 + Math.sin(Math.floor(t * 1.2) * 12.9) * 180 * Math.min(1, (t * 1.2) % 1 * 3) , 180 + Math.sin(Math.floor(t * 1.2) * 4.7) * 60];
  const paint = (t) => {
    const [x, y] = where(t);
    g.fillStyle = v.mode === 'bird' ? '#8fb8da' : '#6f8d5a'; g.fillRect(0, 0, 480, 300);
    g.fillStyle = '#1d1d20'; g.beginPath(); g.ellipse(x, y, v.mode === 'car' ? 30 : 14, v.mode === 'bird' ? 8 : 18, 0, 0, 7); g.fill();
    if (v.mode === 'bird') { g.lineWidth = 4; g.strokeStyle = '#1d1d20'; g.beginPath(); g.moveTo(x - 28, y - Math.sin(t * 14) * 12); g.lineTo(x, y); g.lineTo(x + 28, y - Math.sin(t * 14) * 12); g.stroke(); }
    const hit = Math.abs(x - af[0]) < v.size / 2 && Math.abs(y - af[1]) < v.size / 2;
    g.strokeStyle = hit ? '#7dff9b' : '#ff6a6a'; g.lineWidth = 3; g.strokeRect(af[0] - v.size / 2, af[1] - v.size / 2, v.size, v.size);
    return hit;
  };
  const move = (e) => { const r = c.getBoundingClientRect(); af = [(e.clientX - r.left) * 480 / r.width, (e.clientY - r.top) * 300 / r.height]; if (!run) paint(0); };
  c.style.touchAction = 'none'; c.tabIndex = 0; c.onpointermove = move; c.onpointerdown = move;
  c.onkeydown = (e) => { const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (d) { e.preventDefault(); af = [af[0] + d[0], af[1] + d[1]]; if (!run) paint(0); } };
  $('[data-start]', box).onclick = () => {
    const start = performance.now(); let frames = 0, hits = 0; const mine = run = {};
    const step = (now) => {
      if (run !== mine || !c.isConnected) return;
      const t = Math.max(0, (now - start) / 1000); frames++; hits += paint(t) ? 1 : 0;
      if (t < 8) return requestAnimationFrame(step);
      run = null; note(box, `On target ${Math.round(100 * hits / frames)}% of the time. A larger area is easier to keep on the subject but gives the camera more chance of choosing the wrong thing.`);
    };
    requestAnimationFrame(step);
  };
  wire(box, v, () => { label(box, 'size', String(v.size)); paint(0); });
}

function longExposure(box) {
  const TIMES = [1 / 250, 1 / 15, 1 / 2, 2, 8, 30];
  const stage = layout(box, `${slider('t', 'Shutter', 0, 5, 0)}${slider('nd', 'ND filter (stops)', 0, 10, 0)}${NOTE}`);
  const c = canvas(stage, 480, 300, 'Traffic and water at the chosen shutter speed'), g = c.getContext('2d'), v = { t: 0, nd: 0 };
  wire(box, v, () => {
    const s = TIMES[v.t]; label(box, 't', fmtTime(s)); label(box, 'nd', String(v.nd));
    g.fillStyle = '#131a2b'; g.fillRect(0, 0, 480, 300); g.fillStyle = '#2d3a55'; g.fillRect(0, 150, 480, 80); g.fillStyle = '#26262b'; g.fillRect(0, 230, 480, 70);
    const len = Math.min(480, 4 + s * 70);
    g.globalAlpha = Math.min(1, 0.25 + 6 / (len + 6));
    for (let i = 0; i < 90; i++) { const x = (i * 97) % 480, y = 153 + (i * 31) % 74; g.fillStyle = '#cfe0ff'; g.fillRect(x, y, Math.min(len / 2, 160), s < 0.1 ? 4 : 1.5); }
    g.globalAlpha = 1;
    for (const [x, y, col] of [[40, 248, '#ffdf9a'], [190, 272, '#ff5a4a'], [330, 248, '#ffdf9a']]) { g.fillStyle = col; g.fillRect(x, y, len, 6); }
    note(box, `With a ${v.nd}-stop ND filter, a metered ${fmtTime(s)} becomes <b>${fmtTime(s * 2 ** v.nd)}</b>. Use a tripod. Drawing is illustrative.`);
  });
}

function astro(box) {
  const stage = layout(box, `${slider('f', 'Focal length (mm)', 12, 200, 24)}${slider('t', 'Shutter (s)', 1, 60, 20)}${slider('a', 'Aperture f/', 1.4, 5.6, 2.8, 0.2)}${slider('pitch', 'Pixel size (µm)', 1, 8, 4, 0.1)}${chips('crop', [['1', 'Full frame'], ['1.5', 'APS-C'], ['2', 'Micro Four Thirds']], '1')}${NOTE}`);
  const c = canvas(stage, 480, 300, 'Stars drawn with the trail your settings give'), g = c.getContext('2d'), v = { f: 24, t: 20, a: 2.8, pitch: 4, crop: 1 };
  wire(box, v, () => {
    for (const k of ['f', 't', 'a', 'pitch']) label(box, k, String(+(+v[k]).toFixed(1)));
    const px = trailPixels(v.t, v.f, v.pitch), draw = Math.min(90, px);
    g.fillStyle = '#05070f'; g.fillRect(0, 0, 480, 300); g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (let i = 0; i < 130; i++) { const x = (i * 173.3) % 480, y = (i * 89.7) % 300; g.lineWidth = 1 + (i % 3) * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + draw, y + draw * 0.25); g.stroke(); }
    note(box, `Trail near the celestial equator: <b>${px.toFixed(1)} pixels</b>. 500 rule: ${rule500(v.f, +v.crop).toFixed(1)} s. Stricter NPF estimate: ${npf(v.f, v.a, v.pitch).toFixed(1)} s. Light pollution and cloud are not modelled.`);
  });
}

function shake(box) {
  const SP = [1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1];
  const stage = layout(box, `${slider('f', 'Focal length (mm)', 14, 400, 85)}${slider('i', 'Shutter', 0, SP.length - 1, 4)}${slider('st', 'Stabilisation (stops)', 0, 6, 0)}${chips('crop', [['1', 'Full frame'], ['1.5', 'APS-C'], ['2', 'Micro Four Thirds']], '1')}${NOTE}`);
  const c = canvas(stage, 480, 300, 'A sign blurred by hand shake'), g = c.getContext('2d'), v = { f: 85, i: 4, st: 0, crop: 1 };
  wire(box, v, () => {
    const s = SP[v.i], safe = handheld(v.f, +v.crop, v.st), over = s / safe;
    label(box, 'f', String(v.f)); label(box, 'i', fmtTime(s)); label(box, 'st', String(v.st));
    g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, 480, 300); g.fillStyle = '#1b1b1e'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center';
    const r = Math.min(40, Math.max(0, over - 1) * 5), n = r ? 16 : 1; g.globalAlpha = 1 / Math.sqrt(n);
    for (let k = 0; k < n; k++) { const dx = Math.sin(k * 2.4) * r * (k / n), dy = Math.cos(k * 1.7) * r * (k / n); g.fillText('PLATFORM 4', 240 + dx, 130 + dy); g.fillText('08:45 CITY', 240 + dx, 195 + dy); }
    g.globalAlpha = 1;
    note(box, `Rule-of-thumb slowest hand-held speed: <b>${fmtTime(safe)}</b>. ${over > 1 ? 'Expect visible shake.' : 'Likely steady.'} It is a guide: your hands and technique matter, and stabilisation does not stop a moving subject.`);
  });
}

function venue(box) {
  const EV = { 9: 'Floodlit stadium', 8: 'Indoor sports hall', 7: 'Concert stage', 6: 'School hall', 4: 'Candlelit room' };
  const SP = [1 / 2000, 1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60];
  const stage = layout(box, `${chips('ev', Object.entries(EV).reverse(), '8')}${slider('a', 'Aperture f/', 1.4, 8, 2.8, 0.2)}${slider('i', 'Shutter', 0, 5, 2)}${NOTE}`);
  const c = canvas(stage, 480, 300, 'A performer with blur and noise for these settings'), g = c.getContext('2d'), v = { ev: 8, a: 2.8, i: 2 };
  wire(box, v, () => {
    const s = SP[v.i], iso = isoFor(+v.ev, v.a, s); label(box, 'a', (+v.a).toFixed(1)); label(box, 'i', fmtTime(s));
    g.fillStyle = '#15121c'; g.fillRect(0, 0, 480, 300); g.fillStyle = 'rgba(255,230,180,.18)'; g.beginPath(); g.moveTo(240, 0); g.lineTo(90, 300); g.lineTo(390, 300); g.fill();
    const smear = Math.min(90, s * 2500); g.globalAlpha = Math.min(1, 8 / (smear + 7));
    for (let k = 0; k <= smear; k += 4) { g.fillStyle = '#d9804f'; g.fillRect(215 + k - smear / 2, 130, 44, 110); g.beginPath(); g.arc(237 + k - smear / 2, 108, 22, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const noise = Math.max(0, Math.min(1, Math.log2(iso / 400) / 6));
    for (let i = 0; i < noise * 5000; i++) { g.fillStyle = `rgba(${i % 2 ? 255 : 0},${(i * 7) % 255},${(i * 13) % 255},.35)`; g.fillRect((i * 271) % 480, (i * 173 + (i >> 5)) % 300, 2, 2); }
    note(box, `ISO needed: <b>${iso < 100 ? 'under 100' : Math.round(iso / 50) * 50}</b>. Light levels are typical estimates; meter the real venue. Check whether the venue allows photography and flash.`);
  });
}

function underwater(box) {
  const stage = layout(box, `${slider('d', 'Depth (m)', 0, 30, 5)}<label class="tick"><input type="checkbox" data-k="strobe"> Add a strobe close to the subject</label>${NOTE}`);
  const c = canvas(stage, 480, 300, 'A reef fish at the chosen depth'), g = c.getContext('2d'), v = { d: 5, strobe: false };
  wire(box, v, () => {
    label(box, 'd', String(v.d));
    const water = waterGain(v.d), near = v.strobe ? waterGain(1) : water, col = (rgb, k) => `rgb(${rgb.map((x, i) => Math.round(x * k[i])).join(',')})`;
    g.fillStyle = col([90, 180, 220], water); g.fillRect(0, 0, 480, 300);
    g.fillStyle = col([230, 190, 130], water); g.fillRect(0, 240, 480, 60);
    g.fillStyle = col([240, 70, 50], near); g.beginPath(); g.ellipse(220, 150, 70, 40, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(280, 150); g.lineTo(340, 105); g.lineTo(340, 195); g.fill();
    g.fillStyle = col([255, 220, 70], near); g.fillRect(200, 112, 18, 76);
    note(box, `Red light left at this depth: about <b>${Math.round(water[0] * 100)}%</b>. A strobe restores colour only close up. Approximate clear-water model.`);
  });
}

function breathing(box) {
  const stage = layout(box, `${slider('focus', 'Focus: near to far', 0, 100, 100)}${slider('amt', 'How much this lens breathes (%)', 0, 20, 10)}${NOTE}`);
  const c = canvas(stage, 480, 300, 'The frame widening or narrowing as focus moves'), g = c.getContext('2d'), v = { focus: 100, amt: 10 };
  wire(box, v, () => {
    const zoom = 1 + (v.amt / 100) * (1 - v.focus / 100); label(box, 'focus', String(v.focus)); label(box, 'amt', String(v.amt));
    g.fillStyle = '#9dc1d8'; g.fillRect(0, 0, 480, 300); g.save(); g.translate(240, 150); g.scale(zoom, zoom);
    for (let i = -3; i <= 3; i++) { g.fillStyle = '#6d6a78'; g.fillRect(i * 70 - 25, -40 - Math.abs(i) * 8, 50, 190); }
    g.fillStyle = '#d25555'; g.beginPath(); g.arc(0, 40, 26, 0, 7); g.fill(); g.restore();
    note(box, `The framing is ${((zoom - 1) * 100).toFixed(1)}% tighter than at far focus. It matters most for video focus pulls and focus stacking. Amounts differ by lens.`);
  });
}

function drone(box) {
  const stage = layout(box, `${slider('h', 'Height (m)', 5, 120, 40)}${slider('f', 'Lens (mm, 1-inch sensor)', 6, 24, 9)}${NOTE}`);
  const c = canvas(stage, 480, 300, 'The ground area seen straight down'), g = c.getContext('2d'), v = { h: 40, f: 9 };
  wire(box, v, () => {
    const [w, ht] = footprint(v.h, v.f), k = 480 / w; label(box, 'h', String(v.h)); label(box, 'f', String(v.f));
    g.fillStyle = '#7b9a63'; g.fillRect(0, 0, 480, 300); g.save(); g.translate(240, 150); g.scale(k, k);
    g.fillStyle = '#b7a58a'; g.fillRect(-300, -3, 600, 6); g.fillStyle = '#c96f52'; g.fillRect(-12, -22, 24, 14); g.fillStyle = '#f2f2f2'; g.fillRect(-2, 6, 4.5, 2); g.fillStyle = '#33603c';
    for (let i = -8; i < 9; i++) { g.beginPath(); g.arc(i * 17, 28 + (i % 3) * 6, 5, 0, 7); g.fill(); } g.restore();
    note(box, `Straight down you cover about <b>${w.toFixed(0)} × ${ht.toFixed(0)} m</b>. Rules on height, distance from people and no-fly zones differ by country: check yours before flying.`);
  });
}

function reflector(box) {
  const stage = layout(box, `${slider('d', 'Reflector distance (m)', 0.3, 3, 1, 0.1)}${chips('s', [['0.9', 'Silver'], ['0.7', 'White'], ['0', 'None'], ['-0.04', 'Black']], '0.7')}${NOTE}`);
  const c = canvas(stage, 480, 300, 'A face lit from one side with a reflector on the other'), g = c.getContext('2d'), v = { d: 1, s: 0.7 };
  wire(box, v, () => {
    label(box, 'd', (+v.d).toFixed(1));
    const fill = Math.max(0.02, 0.08 + (+v.s) / (1 + v.d * v.d)), stops = Math.log2(1 / Math.min(1, fill));
    g.fillStyle = '#1b1b1e'; g.fillRect(0, 0, 480, 300);
    const grad = g.createLinearGradient(160, 0, 320, 0), shade = (k) => `rgb(${[225, 175, 140].map((x) => Math.round(x * Math.min(1, k) ** 0.45)).join(',')})`;
    grad.addColorStop(0, shade(1)); grad.addColorStop(0.45, shade(0.8)); grad.addColorStop(1, shade(fill));
    g.fillStyle = grad; g.beginPath(); g.ellipse(240, 150, 80, 108, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8'; g.fillRect(20, 90, 26, 120);
    if (+v.s) { g.fillStyle = +v.s < 0 ? '#000' : +v.s > 0.8 ? '#c9ced6' : '#f5f5f0'; g.fillRect(340 + v.d * 38, 80, 10, 140); }
    note(box, `Shadow side is about <b>${stops.toFixed(1)} stops</b> darker than the lit side. Simplified model: one window-like key, flat reflector.`);
  });
}

function darkroom(box) {
  const stage = layout(box, `${slider('t', 'Enlarger time (s)', 2, 40, 12)}${slider('g', 'Paper grade', 0, 5, 2)}<label class="tick"><input type="checkbox" data-k="strip"> Show a test strip</label>${NOTE}`);
  const c = canvas(stage, 400, 300, 'A simulated black and white print'), g = c.getContext('2d'), v = { t: 12, g: 2, strip: false };
  const scene = (x, y) => (Math.hypot(x - 290, y - 70) < 32 ? 0.97 : y > 190 + 25 * Math.sin(x / 60) ? 0.12 + (x % 40) / 400 : Math.hypot(x - 120, (y - 170) / 1.5) < 45 ? 0.35 : 0.78 - y / 700);
  wire(box, v, () => {
    label(box, 't', String(v.t)); label(box, 'g', String(v.g));
    const img = g.createImageData(400, 300), k = 0.9 + v.g * 0.55;
    for (let y = 0; y < 300; y++) for (let x = 0; x < 400; x++) {
      const t = v.strip ? [4, 8, 12, 18, 27][Math.floor(x / 80)] : v.t, light = t * (1 - scene(x, y) * 0.92);
      const p = 245 / (1 + Math.exp(k * Math.log2(light / 5))) + 8, i = (y * 400 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = p; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    note(box, v.strip ? 'Bands from left to right: 4, 8, 12, 18 and 27 seconds. Pick the one with detail in both the sun and the hills.' : 'More time gives a darker print; a higher grade gives more contrast. A teaching model, not a chemistry simulation.');
  });
}

const make = (id, name, blurb, lessons, colour, render) => ({ id, name, blurb, lessons, colour, render });
export const SIMS = [
  make('tracking', 'Subject tracking', 'Keep your focus area on runners, cars, birds and animals.', ['u1l3', 'u6l2'], '#d25555', tracking),
  make('longexposure', 'Long exposure', 'Light trails, smooth water and ND filter sums.', ['u2l2'], '#4f93c4', longExposure),
  make('astro', 'Night sky', 'How long before stars become trails.', ['u6l3'], '#8b90d6', astro),
  make('shake', 'Camera shake', 'The slowest speed you can hand-hold.', ['u2l2'], '#c9953f', shake),
  make('venue', 'Sports and concert light', 'What indoor light does to your ISO.', ['u2l4', 'u6l2'], '#e2733b', venue),
  make('underwater', 'Underwater colour', 'Why red disappears with depth.', ['u4l2'], '#4f93c4', underwater),
  make('breathing', 'Lens breathing', 'Framing that shifts as you focus.', ['u5l1'], '#5f9e7a', breathing),
  make('drone', 'Drone framing', 'Height, lens and ground covered.', ['u5l1'], '#5f9e7a', drone),
  make('reflector', 'Reflector placement', 'Open or deepen the shadow side.', ['u4l4'], '#c9953f', reflector),
  make('darkroom', 'Analogue darkroom', 'Test strips, enlarger time and paper grade.', ['u7l2'], '#c06c9d', darkroom),
];
