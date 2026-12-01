// Pure picture processing used by the labs, over RGBA arrays.
const luma = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
const map = (data, fn) => { const out = new Uint8ClampedArray(data.length); for (let i = 0; i < data.length; i += 4) { fn(i, out); out[i + 3] = 255; } return out; };
export function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
/** Warm or cool a picture: negative is blue, positive orange; tint is green (negative) to magenta. */
export const balance = (data, warmth, tint = 0) => map(data, (i, o) => { o[i] = data[i] * (1 + warmth * 0.35); o[i + 1] = data[i + 1] * (1 - tint * 0.25); o[i + 2] = data[i + 2] * (1 - warmth * 0.35); });
/** A smooth tone curve through five points given at inputs 0, 64, 128, 192, 255. */
export function curve(points) {
  const xs = [0, 64, 128, 192, 255], t = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) { let k = 0; while (k < 3 && v > xs[k + 1]) k++; t[v] = points[k] + (points[k + 1] - points[k]) * (v - xs[k]) / (xs[k + 1] - xs[k]); }
  return t;
}
export const applyCurve = (data, t) => map(data, (i, o) => { for (let c = 0; c < 3; c++) o[i + c] = t[data[i + c]]; });
/** Shift saturation and lightness of one hue family (centre in degrees), leaving the rest. */
export const hueAdjust = (data, centre, sat, light) => map(data, (i, o) => {
  const [h, s, l] = hsl(data[i], data[i + 1], data[i + 2]), gap = Math.abs(((h - centre + 540) % 360) - 180), w = s ? Math.max(0, 1 - gap / 45) : 0;
  const c = rgb(h, Math.max(0, Math.min(1, s * (1 + sat * w))), Math.max(0, Math.min(1, l + light * w * 0.3))); o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2];
});
export const isolate = (data, centre, width = 35) => map(data, (i, o) => {
  const [h, s] = hsl(data[i], data[i + 1], data[i + 2]), keep = s > 0.2 && Math.abs(((h - centre + 540) % 360) - 180) <= width, y = luma(data, i);
  for (let c = 0; c < 3; c++) o[i + c] = keep ? data[i + c] : y;
});
/** Black and white with chosen colour weights, like using a coloured filter. */
export const mono = (data, r, g, b) => { const total = r + g + b || 1; return map(data, (i, o) => { o[i] = o[i + 1] = o[i + 2] = (data[i] * r + data[i + 1] * g + data[i + 2] * b) / total; }); };
/** Dodge (positive) or burn (negative) inside a soft circle. cx, cy and radius are shares of the width and height. */
export const dodge = (data, w, h, cx, cy, radius, amount, invert = false) => map(data, (i, o) => {
  const p = i / 4, dx = (p % w) - cx * w, dy = Math.floor(p / w) - cy * h;
  let m = Math.max(0, Math.min(1, (radius * w - Math.hypot(dx, dy)) / (radius * w * 0.5))); if (invert) m = 1 - m;
  for (let c = 0; c < 3; c++) o[i + c] = data[i + c] * 2 ** (amount * m);
});
/** Box blur, and from it unsharp masking (amount > 0) or smoothing (amount < 0). */
export function blur(data, w, h, r = 1) {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sum = [0, 0, 0]; let n = 0;
    for (let b = Math.max(0, y - r); b <= Math.min(h - 1, y + r); b++) for (let a = Math.max(0, x - r); a <= Math.min(w - 1, x + r); a++) { const i = (b * w + a) * 4; sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; n++; }
    const i = (y * w + x) * 4; out[i] = sum[0] / n; out[i + 1] = sum[1] / n; out[i + 2] = sum[2] / n; out[i + 3] = 255;
  }
  return out;
}
export const sharpen = (data, w, h, amount) => { const soft = blur(data, w, h, 1); return map(data, (i, o) => { for (let c = 0; c < 3; c++) o[i + c] = data[i + c] + (data[i + c] - soft[i + c]) * amount; }); };
/** Maps for looking at structure: edges, brightness bands or saturation. */
export function xray(data, w, h, kind) {
  return map(data, (i, o) => {
    const p = i / 4, x = p % w, y = Math.floor(p / w);
    let v;
    if (kind === 'edges') { const r = x < w - 1 ? i + 4 : i, d = y < h - 1 ? i + w * 4 : i; v = (Math.abs(luma(data, i) - luma(data, r)) + Math.abs(luma(data, i) - luma(data, d))) * 4; }
    else if (kind === 'values') v = Math.floor(luma(data, i) / 52) * 63;
    else v = hsl(data[i], data[i + 1], data[i + 2])[1] * 255;
    o[i] = o[i + 1] = o[i + 2] = v;
  });
}
/** What survives of a very dark or bright capture when it is brightened or darkened, at a given bit depth. */
export const recover = (data, stops, bits) => { const levels = 2 ** bits - 1, push = 2 ** stops; return map(data, (i, o) => { for (let c = 0; c < 3; c++) { const linear = (data[i + c] / 255) ** 2.2, stored = Math.round(Math.min(1, linear / push) ** (bits > 8 ? 1 : 1 / 2.2) * levels) / levels; const back = bits > 8 ? stored : stored ** 2.2; o[i + c] = Math.min(1, back * push) ** (1 / 2.2) * 255; } }); };
/** Exposure-merged: take each pixel mostly from whichever bracket is best exposed there. */
export function merge(brackets) {
  const out = new Uint8ClampedArray(brackets[0].length);
  for (let i = 0; i < out.length; i += 4) {
    const w = brackets.map((b) => Math.exp(-(((luma(b, i) - 128) / 70) ** 2)) + 1e-4), total = w.reduce((a, b) => a + b, 0);
    for (let c = 0; c < 3; c++) out[i + c] = brackets.reduce((a, b, k) => a + b[i + c] * w[k], 0) / total;
    out[i + 3] = 255;
  }
  return out;
}
