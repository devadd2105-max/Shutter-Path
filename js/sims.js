// The camera simulator: sliders change a drawn scene the way the real controls would.
export const SHUTTERS = [4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4];
export const APERTURES = [1.8, 2, 2.8, 4, 5.6, 8, 11, 16];
const AP_STOPS = [-3.3, -3, -2, -1, 0, 1, 2, 3]; // stops darker than f/5.6
export const ISOS = [100, 200, 400, 800, 1600, 3200, 6400];
export const KELVINS = [2800, 3200, 3600, 4200, 5000, 5500, 6500, 7500];
export const SCENE_K = 3200;
export const START = { s: 5, a: 4, i: 2, k: 5 }; // 1/125, f/5.6, ISO 400 is "correct" in this scene

/** Brightness in stops relative to a correct exposure. */
export const stops = (v) => (v.s - START.s) - AP_STOPS[v.a] + (v.i - START.i);
const ok = (v) => Math.abs(stops(v)) <= 0.4;
export const GOALS = {
  blurbg: { controls: ['a', 's', 'i'], hint: 'f/2.8 or wider, meter in the middle', test: (v) => APERTURES[v.a] <= 2.8 && ok(v) },
  deep: { controls: ['a', 's', 'i'], hint: 'f/8 or narrower, meter in the middle', test: (v) => APERTURES[v.a] >= 8 && ok(v) },
  freeze: { controls: ['s', 'a', 'i'], hint: '1/500 s or faster, meter in the middle', test: (v) => SHUTTERS[v.s] >= 500 && ok(v) },
  motion: { controls: ['s', 'a', 'i'], hint: '1/15 s or slower, meter in the middle', test: (v) => SHUTTERS[v.s] <= 15 && ok(v) },
  clean: { controls: ['s', 'a', 'i'], hint: 'ISO 200 or lower, meter in the middle', test: (v) => ISOS[v.i] <= 200 && ok(v) },
  wb: { controls: ['k'], hint: 'Make the white card look neutral', test: (v) => Math.abs(KELVINS[v.k] - SCENE_K) <= 400 },
};
const NAMES = { s: ['Shutter', (i) => `1/${SHUTTERS[i]} s`, SHUTTERS], a: ['Aperture', (i) => `f/${APERTURES[i]}`, APERTURES], i: ['ISO', (i) => ISOS[i], ISOS], k: ['White balance', (i) => `${KELVINS[i]} K`, KELVINS] };

const trees = `<svg viewBox="0 0 320 200" preserveAspectRatio="none"><rect width="320" height="200" fill="#9cc3d5"/><rect y="130" width="320" height="70" fill="#7d9b5b"/>${[20, 70, 118, 205, 255, 300].map((x, n) => `<rect x="${x - 3}" y="90" width="6" height="50" fill="#5d4632"/><circle cx="${x}" cy="${80 + (n % 3) * 9}" r="${22 + (n % 2) * 7}" fill="${n % 2 ? '#3f6b45' : '#52824f'}"/><circle cx="${x - 8}" cy="${74 + (n % 3) * 9}" r="4" fill="#cfe3a8"/>`).join('')}</svg>`;
const rider = (x, o) => `<g transform="translate(${x} 0)" opacity="${o}" fill="none" stroke="#1f2430" stroke-width="5" stroke-linecap="round"><circle cx="135" cy="160" r="22"/><circle cx="195" cy="160" r="22"/><path d="M135 160l24-32h28l8 32M159 128l10 32-34 0M159 128l-6-10M187 128l-4-14h10"/><path d="M155 117l18-33 17 30" stroke="#c0392b" stroke-width="9"/><circle cx="178" cy="70" r="10" fill="#e8b48c" stroke="none"/></g>`;
const card = '<rect x="22" y="146" width="46" height="34" rx="3" fill="#f4f4f4" stroke="#999"/><text x="45" y="167" font-size="9" text-anchor="middle" fill="#555">WHITE</text>';

export function simulator(goal, onChange) {
  const free = goal === 'free';
  const g = free ? { controls: ['a', 's', 'i', 'k'], hint: 'Move one control at a time and watch what changes.' } : GOALS[goal];
  const v = { ...START }; if (goal === 'wb') v.k = 6; if (free) v.k = 1;
  const el = document.createElement('div'); el.className = 'sim';
  el.innerHTML = `<div class="scene" role="img" aria-label="Simulated camera view"><div class="lay bg">${trees}</div><div class="lay fg"></div><canvas class="lay grain" width="160" height="100"></canvas><div class="lay tint"></div></div>
  <div class="meter"><span>−3</span><div class="bar"><i></i></div><span>+3</span></div><p class="hint">${g.hint}</p>
  ${g.controls.map((c) => `<label class="ctl"><span>${NAMES[c][0]} <b data-v="${c}"></b></span><input type="range" min="0" max="${NAMES[c][2].length - 1}" step="1" value="${v[c]}" data-c="${c}" aria-label="${NAMES[c][0]}"></label>`).join('')}`;
  const $ = (q) => el.querySelector(q), grain = $('.grain'), gx = grain.getContext('2d'), noise = gx.createImageData(160, 100);
  for (let i = 0, seed = 7; i < noise.data.length; i += 4) { seed = (seed * 1664525 + 1013904223) >>> 0; const n = seed >>> 24; noise.data.set([n, n, n, 255], i); }
  gx.putImageData(noise, 0, 0);
  const draw = () => {
    const ev = goal === 'wb' ? 0 : stops(v);
    $('.bg').style.filter = `blur(${goal === 'wb' ? 0 : Math.max(0, (8 - APERTURES[v.a]) * 0.9)}px)`;
    // motion trail grows as the shutter slows
    const trail = goal === 'wb' ? 0 : Math.max(0, (v.s - 4)) * 8;
    const copies = trail ? [...Array(7)].map((_, n) => rider(-trail * n / 6, 0.24)).join('') : rider(0, 1);
    $('.fg').innerHTML = `<svg viewBox="0 0 320 200" preserveAspectRatio="none">${copies}${card}</svg>`;
    grain.style.opacity = goal === 'wb' ? 0 : [0, 0.04, 0.09, 0.15, 0.22, 0.3, 0.4][v.i];
    $('.scene').style.filter = `brightness(${Math.min(2.6, Math.max(0.12, 2 ** (ev * 0.6)))})`;
    const diff = goal === 'wb' || free ? (KELVINS[v.k] - SCENE_K) : 0; // above the light's K: warmer; below: bluer
    $('.tint').style.background = diff > 0 ? `rgba(255,140,20,${Math.min(0.55, diff / 6000)})` : `rgba(40,110,255,${Math.min(0.4, -diff / 1500)})`;
    $('.meter i').style.left = `${50 + Math.max(-3, Math.min(3, ev)) * 50 / 3}%`;
    $('.meter').hidden = goal === 'wb';
    for (const c of g.controls) $(`[data-v="${c}"]`).textContent = NAMES[c][1](v[c]);
    onChange(g.test ? g.test(v) : false);
  };
  el.addEventListener('input', (e) => { const c = e.target.dataset.c; if (c) { v[c] = +e.target.value; draw(); } });
  draw();
  return el;
}

// Tiny drawn frames for the "which composition" questions.
const P = (inner) => `<svg viewBox="0 0 150 100" aria-hidden="true"><rect width="150" height="100" fill="#bcd7e3"/><rect y="66" width="150" height="34" fill="#8aa66a"/>${inner}</svg>`;
const man = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#23303f"><circle cy="-12" r="6"/><path d="M-7 14c0-24 14-24 14 0z"/></g>`;
const arrow = '<path d="M-6 -22h14l-4-4m4 4l-4 4" stroke="#c0392b" stroke-width="2" fill="none"/>';
export const PICS = {
  thirds: P(man(100, 62)), centre: P(man(75, 55)), edge: P(man(143, 82)),
  room: P(`<g transform="translate(45 62)">${arrow}</g>${man(45, 62)}`), noroom: P(`<g transform="translate(132 62)">${arrow}</g>${man(132, 62)}`),
  lines: P(`<path d="M0 100L92 52L100 52L150 100" fill="#6e6a66"/><path d="M75 100L96 54" stroke="#f2e9c9" stroke-width="2" stroke-dasharray="8 5"/>${man(96, 44, 0.8)}`),
  frame: P(`${man(75, 62)}<path d="M0 0h150v100H0zM45 18v82h60V18z" fill="#2b2622" fill-rule="evenodd"/>`),
  space: '<svg viewBox="0 0 150 100" aria-hidden="true"><rect width="150" height="100" fill="#dfe7ea"/><path d="M104 70q6-8 12 0q6-8 12 0" stroke="#23303f" stroke-width="3" fill="none"/></svg>',
  busy: P(`${[10, 28, 50, 66, 92, 110, 132].map((x, n) => man(x, 50 + (n % 3) * 16, 0.9)).join('')}<path d="M0 30L150 55M0 80L150 20" stroke="#c0392b" stroke-width="4"/>`),
};
export const thirdsHit = (x, y) => [1 / 3, 2 / 3].some((px) => [1 / 3, 2 / 3].some((py) => Math.hypot((x - px) * 1.5, y - py) < 0.16));
export const tapScene = P('');
