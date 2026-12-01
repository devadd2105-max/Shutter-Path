// What can honestly be measured from a photograph on this device. It reads pixels, not meaning:
// it cannot judge emotion, story or originality, and says so.
import { analyse } from './lab.js';

const luma = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
export function measure(data, w, h) {
  const y = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) y[i] = luma(data, i * 4);
  const cells = new Array(36).fill(0), counts = new Array(36).fill(0), blocks = [];
  for (let j = 1; j < h - 1; j++) for (let x = 1; x < w - 1; x++) {
    const i = j * w + x, lap = 4 * y[i] - y[i - 1] - y[i + 1] - y[i - w] - y[i + w], c = Math.floor(j * 6 / h) * 6 + Math.floor(x * 6 / w);
    cells[c] += lap * lap; counts[c]++;
  }
  const detail = cells.map((v, i) => v / (counts[i] || 1)), sorted = [...detail].sort((a, b) => b - a), sharp = sorted.slice(0, 4).reduce((a, b) => a + b, 0) / 4;
  const total = detail.reduce((a, b) => a + b, 0) || 1;
  const cx = detail.reduce((a, v, i) => a + v * ((i % 6) + 0.5) / 6, 0) / total, cy = detail.reduce((a, v, i) => a + v * (Math.floor(i / 6) + 0.5) / 6, 0) / total;
  // noise: how much the quietest small blocks still flicker
  for (let j = 0; j + 8 <= h; j += 8) for (let x = 0; x + 8 <= w; x += 8) {
    let d = 0; for (let b = 0; b < 8; b++) for (let a = 0; a < 7; a++) d += Math.abs(y[(j + b) * w + x + a] - y[(j + b) * w + x + a + 1]);
    blocks.push(d / 56);
  }
  blocks.sort((a, b) => a - b);
  const s = analyse(data);
  let r = 0, b = 0, sq = 0; for (let i = 0; i < w * h; i++) { r += data[i * 4]; b += data[i * 4 + 2]; sq += (y[i] - s.mean) ** 2; }
  return { mean: s.mean, white: s.white, black: s.black, contrast: Math.sqrt(sq / (w * h)), warmth: (r - b) / (w * h), sharp, noise: blocks[Math.floor(blocks.length * 0.1)] || 0, cx, cy, colours: s.colours };
}
const clamp = (v) => Math.round(Math.max(0, Math.min(100, v)));
/** Scores for what is measurable, and for each weakness one thing to try next time. */
export function advise(m, exif = null) {
  const tips = [], tip = (id, skill, text) => tips.push({ id, skill, text });
  if (m.white > 0.03) tip('clipped-high', 'exposure', 'Bright areas have lost detail. Next time, lower exposure compensation by a stop and brighten the shadows later.');
  if (m.black > 0.15) tip('clipped-low', 'exposure', 'Large areas are pure black. If that was not the point, add light or expose brighter.');
  if (m.mean < 55) tip('dark', 'exposure', 'The picture is very dark overall. Check the meter before shooting.');
  if (m.sharp < 60) tip('soft', 'focus', 'No part of the frame is crisp. Try a faster shutter, hold still and focus on one clear point.');
  if (m.contrast < 30) tip('flat', 'light', 'Tones are close together. Look for light from the side, or add contrast when editing.');
  if (m.warmth > 55) tip('warm', 'colour', 'There is a strong warm cast. Keep it if you meant it; otherwise set white balance for the light.');
  if (m.warmth < -40) tip('cool', 'colour', 'There is a strong blue cast. Try a cloudy or shade white balance.');
  if (m.noise > 6) tip('noise', 'exposure', 'Smooth areas look grainy. Use a lower ISO by adding light or steadying the camera.');
  if (Math.abs(m.cx - 0.5) < 0.04 && Math.abs(m.cy - 0.5) < 0.04) tip('centred', 'composition', 'Most detail sits dead centre. Try a second frame with the subject on a third, leaving space where it looks or moves.');
  const focal = exif?.focal35 || exif?.focal;
  if (exif?.shutter && focal && exif.shutter > 1.5 / focal) tip('slow', 'motion', `The shutter was slow for ${Math.round(focal)} mm. Use 1/${Math.round(focal)} s or faster when handholding.`);
  if (exif?.iso > 3200) tip('high-iso', 'exposure', `ISO ${exif.iso} adds noise. Open the aperture or add light if you can.`);
  return {
    scores: {
      Exposure: clamp(100 - m.white * 400 - m.black * 120 - Math.max(0, 70 - m.mean)), Focus: clamp(35 + Math.sqrt(m.sharp) * 4), Contrast: clamp(m.contrast * 1.6),
      'Colour balance': clamp(100 - Math.max(0, Math.abs(m.warmth) - 15) * 1.4), 'Low noise': clamp(100 - m.noise * 8),
    }, tips,
  };
}
/** Tips that have come up in at least two photographs, commonest first. */
export function recurring(shots) {
  const count = {};
  for (const s of shots || []) for (const t of s.tips) (count[t.id] ||= { ...t, n: 0 }).n++;
  return Object.values(count).filter((t) => t.n >= 2).sort((a, b) => b.n - a.n);
}
/** Compares the older half of analysed photographs with the newer half. */
export function evolution(shots) {
  if ((shots || []).length < 4) return null;
  const mid = Math.floor(shots.length / 2), avg = (list, k) => Math.round(list.reduce((a, s) => a + s.scores[k], 0) / list.length);
  return Object.keys(shots[0].scores).map((k) => ({ name: k, before: avg(shots.slice(0, mid), k), after: avg(shots.slice(mid), k) }));
}
/** What each recorded setting did, and one alternative. Reads only what the file says. */
export function explainExif(x) {
  const out = [], say = (name, value, did, other) => out.push({ name, value, did, other });
  if (!x) return out;
  const focal = x.focal35 || x.focal;
  if (x.shutter) { const text = x.shutter >= 0.4 ? `${+x.shutter.toFixed(1)} s` : `1/${Math.round(1 / x.shutter)} s`;
    say('Shutter', text, x.shutter <= 1 / 500 ? 'Fast enough to freeze most action.' : x.shutter <= 1 / 100 ? 'Fine for still or slow subjects; quick movement can blur.' : 'Slow: movement and camera shake record as blur.', x.shutter <= 1 / 500 ? 'If nothing moved, a slower speed would have allowed a lower ISO.' : 'Use 1/500 s or faster to freeze action, or go slower on purpose with a tripod.'); }
  if (x.aperture) say('Aperture', `f/${x.aperture}`, x.aperture <= 2.8 ? 'Wide: lots of light and a thin zone of focus.' : x.aperture <= 7 ? 'Middle: a moderate zone of focus.' : 'Narrow: deep focus, less light.', x.aperture <= 2.8 ? 'Stop down to f/5.6 if more needed to be sharp.' : 'Open up to separate the subject from the background.');
  if (x.iso) say('ISO', String(x.iso), x.iso <= 400 ? 'Low: clean detail and the most room to edit.' : x.iso <= 3200 ? 'Raised: some noise in exchange for a usable shutter and aperture.' : 'High: noticeable noise and less shadow detail.', x.iso <= 400 ? 'You could raise it if you needed a faster shutter.' : 'Add light, open the aperture or slow the shutter if the subject allows.');
  if (focal) say('Focal length', `${Math.round(focal)} mm`, focal < 35 ? 'Wide: more of the scene, nearby things look large.' : focal <= 70 ? 'Normal: a natural-looking view.' : 'Long: a narrow view that picks the subject out.', focal < 35 ? 'Step back and use a longer length for calmer proportions.' : 'Move closer with a wider length to include the surroundings.');
  return out;
}
