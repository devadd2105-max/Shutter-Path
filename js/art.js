// Original flat artwork in the app's five colours, one camera motif per level, so it needs no stock photos.
const O = '#ff6700', F = '#ebebeb', S = '#c0c0c0', T = '#3a6ea5', B = '#004e98', W = '#ffffff';
const ring = (r, c, w) => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const iris = (a, b, bg) => `<circle r="50" fill="${a}"/><path d="M21.0 0.0L10.5 18.2L-10.5 18.2L-21.0 0.0L-10.5 -18.2L10.5 -18.2Z" fill="${b}"/><path d="M21.0 0.0L39.0 31.2M10.5 18.2L-7.5 49.4M-10.5 18.2L-46.6 18.2M-21.0 0.0L-39.0 -31.2M-10.5 -18.2L7.5 -49.4M10.5 -18.2L46.6 -18.2" fill="none" stroke="${bg}" stroke-width="4"/>`;
// each motif is drawn around 0,0 and fits in a circle of radius 55
const MOTIFS = [
  (a, b) => `<rect x="-52" y="-30" width="104" height="68" rx="12" fill="${a}"/><rect x="-22" y="-42" width="44" height="16" rx="5" fill="${a}"/><g transform="translate(0 4)"><circle r="25" fill="${b}"/>${ring(14, a, 5)}</g><circle cx="38" cy="-17" r="5" fill="${b}"/>`,
  iris,
  (a, b) => `<path d="M-52-36H52V36H-52ZM-17-36V36M17-36V36M-52-12H52M-52 12H52" fill="none" stroke="${a}" stroke-width="4"/><circle cx="17" cy="-12" r="11" fill="${b}"/>`,
  (a, b) => `<circle r="24" fill="${b}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="34" y="-4" width="18" height="8" rx="4" fill="${a}" transform="rotate(${i * 45})"/>`).join('')}`,
  (a, b) => `${ring(50, a, 8)}${ring(34, b, 8)}<circle r="20" fill="${a}"/><circle cx="-7" cy="-7" r="6" fill="${b}"/>`,
  (a, b) => `<path d="M-52-20V-40H-30M30-40H52V-20M52 20V40H30M-30 40H-52V20" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/><circle cy="-8" r="13" fill="${b}"/><path d="M-22 28a22 20 0 0 1 44 0Z" fill="${b}"/>`,
  (a, b) => [14, 30, 52, 70, 46, 26, 12].map((h, i) => `<rect x="${-52 + i * 15}" y="${36 - h}" width="12" height="${h}" rx="3" fill="${i === 3 ? b : a}"/>`).join(''),
];
// background, main shape, highlight
const LOOKS = [[B, F, O], [T, W, O], [O, W, B], [S, B, O], [B, S, O], [T, F, O], [B, F, O]];
export const lightCover = (n) => [O, S].includes(LOOKS[n % LOOKS.length][0]);

export function cover(n, cls = '') {
  const [bg, a, b] = LOOKS[n % LOOKS.length];
  const wide = cls === 'big' || cls === 'banner'; // keep the whole motif at the right-hand end
  const [x, y, k] = wide ? [250, 100, 1] : cls === 'hero-art' ? [160, 72, 0.8] : [160, 100, 1];
  return `<svg class="cover ${cls}" style="background:${bg}" viewBox="0 0 320 200" preserveAspectRatio="${wide ? 'xMaxYMid meet' : 'xMidYMid slice'}" aria-hidden="true"><g class="motif" transform="translate(${x} ${y}) scale(${k})">${MOTIFS[n % MOTIFS.length](a, b, bg)}</g></svg>`;
}
export const corners = '<i class="vf tl"></i><i class="vf tr"></i><i class="vf bl"></i><i class="vf br"></i>';
