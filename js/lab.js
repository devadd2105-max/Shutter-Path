// Sums behind the Studio's picture tools. Pure functions over RGBA pixel arrays, so they can be tested.
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Histogram (64 bins of brightness), clipped ends, mean brightness and the five commonest colours. */
export function analyse(data) {
  const n = data.length / 4, hist = new Array(64).fill(0), boxes = new Map();
  let white = 0, black = 0, sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], y = luma(r, g, b);
    hist[Math.min(63, Math.floor(y / 4))]++; sum += y;
    if (y >= 250) white++; if (y <= 5) black++;
    const key = (r >> 6) * 16 + (g >> 6) * 4 + (b >> 6);
    const box = boxes.get(key) || [0, 0, 0, 0]; box[0]++; box[1] += r; box[2] += g; box[3] += b; boxes.set(key, box);
  }
  const colours = [...boxes.values()].sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => ({ hex: hex([x[1] / x[0], x[2] / x[0], x[3] / x[0]]), share: x[0] / n }));
  return { hist, white: white / n, black: black / n, mean: sum / n, colours };
}
/** Share of pixels that sit close to any colour in the palette. */
export function paletteMatch(data, hexes, within = 60) {
  const targets = hexes.map(rgb); let hit = 0;
  for (let i = 0; i < data.length; i += 4) if (targets.some((t) => Math.hypot(data[i] - t[0], data[i + 1] - t[1], data[i + 2] - t[2]) <= within)) hit++;
  return hit / (data.length / 4);
}
/** Plain observations. They describe the numbers and leave the judgement to the photographer. */
export function notes(s) {
  const pc = (v) => `${Math.round(v * 100)}%`, out = [];
  if (s.white > 0.02) out.push(`${pc(s.white)} of the picture is pure white. If you wanted detail there, expose a little darker next time.`);
  if (s.black > 0.05) out.push(`${pc(s.black)} is pure black. Fine for a silhouette; otherwise brighten the exposure or add light.`);
  if (s.mean < 70) out.push('Overall it is a dark picture. Check that this is the mood you meant.');
  else if (s.mean > 185) out.push('Overall it is a very bright picture. Check that this is the mood you meant.');
  if (!out.length) out.push('No large areas are clipped to pure black or white, so there is room to edit.');
  return out;
}
export const NEUTRAL = { exposure: 0, contrast: 0, warmth: 0, saturation: 0 };
/** A new pixel array with the edit applied. Exposure is in stops; the rest run from -100 to 100. */
export function adjust(data, { exposure = 0, contrast = 0, warmth = 0, saturation = 0 }) {
  const out = new Uint8ClampedArray(data.length), gain = 2 ** (exposure / 2.2), k = 1 + contrast / 100, sat = 1 + saturation / 100;
  for (let i = 0; i < data.length; i += 4) {
    let r = (data[i] * gain - 128) * k + 128 + warmth * 0.4, g = (data[i + 1] * gain - 128) * k + 128, b = (data[i + 2] * gain - 128) * k + 128 - warmth * 0.4;
    const y = luma(r, g, b);
    out[i] = y + (r - y) * sat; out[i + 1] = y + (g - y) * sat; out[i + 2] = y + (b - y) * sat; out[i + 3] = data[i + 3];
  }
  return out;
}
export const SHAPES = [['Original', 0], ['Square 1:1', 1], ['Portrait 4:5', 4 / 5], ['Classic 3:2', 3 / 2], ['Wide 16:9', 16 / 9]];
/** The part of a w by h picture to keep. x and y run from 0 (left or top) to 1 (right or bottom). */
export function cropRect(w, h, { ratio = 0, zoom = 1, x = 0.5, y = 0.5 }) {
  const want = ratio || w / h;
  const cw = Math.min(w, h * want) / zoom, ch = cw / want;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  return { x: (w - cw) * clamp(x), y: (h - ch) * clamp(y), w: cw, h: ch };
}
// Guess the setting: each round shows one effect in the drawn scene and nothing else.
// [what changes, question, [simulator values, answer] x3, explanation]
export const ROUNDS = [
  ['shutter', 'Look at the rider. Which shutter speed was used?', [[{ s: 3 }, '1/500 s'], [{ s: 7 }, '1/30 s'], [{ s: 10 }, '1/4 s']], 'The slower the shutter, the longer the trail behind anything that moves.'],
  ['aperture', 'Look at the trees. Which aperture was used?', [[{ a: 0 }, 'f/1.8'], [{ a: 4 }, 'f/5.6'], [{ a: 6 }, 'f/11']], 'A smaller f-number is a wider opening, which softens the background more.'],
  ['iso', 'Look at the grain. Which ISO was used?', [[{ i: 0 }, 'ISO 100'], [{ i: 4 }, 'ISO 1600'], [{ i: 6 }, 'ISO 6400']], 'Higher ISO brings more visible noise.'],
  ['light', 'How was this exposed?', [[{ i: 0 }, '2 stops under'], [{ i: 2 }, 'About right'], [{ i: 4 }, '2 stops over']], 'One stop halves or doubles the light, so two stops is a quarter or four times.'],
  ['wb', 'The lamp is 3200 K. What was the white balance set to?', [[{ k: 0 }, '2800 K'], [{ k: 1 }, '3200 K'], [{ k: 5 }, '5500 K']], 'Set above the light, the picture turns orange. Set below it, the picture turns blue.'],
];
