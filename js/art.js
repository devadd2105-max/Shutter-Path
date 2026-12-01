// Original drawn artwork, so the app needs no stock photos.
const SKIES = [
  ['#2b1c3f', '#c8506a', '#ffb347'], ['#0f2238', '#c96f2c', '#ffd36b'], ['#0d2b2e', '#2a9d8f', '#e9e4b0'], ['#13213d', '#3a6ea5', '#f2c7a0'],
  ['#1d1433', '#7b4ea3', '#f3a6c0'], ['#2a1020', '#b23a68', '#ffc27a'], ['#070b14', '#2f4858', '#9fc3c9'],
];
const ridge = (seed, base, amp) => {
  let s = seed * 7919 + 13, d = `M0 200V${base}`;
  for (let x = 0; x <= 320; x += 32) { s = (s * 1103515245 + 12345) % 2147483648; d += `L${x} ${Math.round(base - (s / 2147483648) * amp)}`; }
  return `${d}V200Z`;
};
export function cover(n, cls = '') {
  const [top, mid, low] = SKIES[n % SKIES.length], id = `sky${n}${cls}`, sx = 70 + (n * 67) % 190;
  const dots = [...Array(9)].map((_, i) => `<circle cx="${(i * 83 + n * 31) % 320}" cy="${(i * 47 + n * 19) % 90 + 8}" r="${3 + (i * 5 + n) % 9}" fill="#fff" opacity="${0.05 + ((i + n) % 4) * 0.025}"/>`).join('');
  return `<svg class="cover ${cls}" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
  <rect width="320" height="200" fill="url(#${id})"/><circle cx="${sx}" cy="104" r="34" fill="${low}" opacity=".35"/><circle cx="${sx}" cy="104" r="19" fill="#fff4d6"/>${dots}
  <path d="${ridge(n + 1, 138, 52)}" fill="${mid}" opacity=".55"/><path d="${ridge(n + 4, 164, 40)}" fill="${top}" opacity=".82"/><path d="${ridge(n + 9, 190, 24)}" fill="#08090c"/></svg>`;
}
export const corners = '<i class="vf tl"></i><i class="vf tr"></i><i class="vf bl"></i><i class="vf br"></i>';
