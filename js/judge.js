// Turns Focal's measurements and the camera data into per-assignment results: pass, fail or unknown.
import { analyze } from './focal/analyze.js';
import { evaluate } from './focal/checks.js';
import { parseExif, formatShutter } from './focal/exif.js';

const finding = (ev, id) => ev.findings.find((f) => f.id === id);
const tech = (ev, id, name) => { const t = ev.techniques.find((x) => x.id === id); return t?.used ? ['pass', `${name} detected. ${t.detail}`] : ['unknown', `${name} not detected. The detector can miss it, so judge by eye.`]; };
const exifNum = (x, key, test, good, bad, fmt) => (!x?.[key] ? ['unknown', 'No camera data for this in the file.'] : test(x[key]) ? ['pass', `${good} (${fmt(x[key])})`] : ['fail', `${bad} (${fmt(x[key])})`]);
const mm = (v) => `${Math.round(v)} mm`;

export const CHECKS = {
  sharp: ['Sharpness', (ev) => { const f = finding(ev, 'focus'); return f.state === 'good' ? ['pass', f.summary] : f.state === 'issue' ? [f.severity >= 0.8 ? 'fail' : 'unknown', `${f.title}. ${f.fix}`] : ['unknown', f.summary]; }],
  exposure: ['Exposure', (ev) => { const f = finding(ev, 'exposure'); return f.state === 'issue' ? ['fail', `${f.title}. ${f.fix}`] : ['pass', f.summary]; }],
  level: ['Level horizon', (ev) => { const f = finding(ev, 'horizon'); return !f ? ['unknown', 'No horizon line found.'] : f.state === 'issue' ? ['fail', f.summary] : ['pass', f.summary]; }],
  cast: ['Colour', (ev) => { const f = finding(ev, 'cast'); return f ? ['unknown', `${f.title}. Fine if intended.`] : ['pass', 'No strong colour cast.']; }],
  thirds: ['Rule of thirds', (ev) => tech(ev, 'thirds', 'Thirds placement')],
  lines: ['Leading lines', (ev) => tech(ev, 'leadingLines', 'Leading lines')],
  space: ['Negative space', (ev) => tech(ev, 'negativeSpace', 'Negative space')],
  fast: ['Fast shutter', (ev, x) => exifNum(x, 'shutter', (s) => s <= 1 / 480, 'Fast enough to freeze', 'Use 1/500 s or faster', formatShutter)],
  slow: ['Slow shutter', (ev, x) => exifNum(x, 'shutter', (s) => s >= 1 / 33, 'Slow enough to show motion', 'Use 1/30 s or slower', formatShutter)],
  wide: ['Wide view', (ev, x) => exifNum(x, 'focal35', (f) => f <= 35, 'Wide angle', 'Use 35 mm equivalent or shorter', mm)],
  long: ['Long view', (ev, x) => exifNum(x, 'focal35', (f) => f >= 50, 'Zoomed in', 'Use 50 mm equivalent or longer', mm)],
};

export function judge(slot, ev, exif) {
  return slot.checks.map(({ k, req }) => { const [label, fn] = CHECKS[k], [status, note] = fn(ev, exif); return { k, label, req, status, note }; });
}
export const blocked = (results) => results.some((r) => r.req && r.status === 'fail');

const decode = async (file) => {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { const url = URL.createObjectURL(file); try { const img = new Image(); img.src = url; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } }
};

/** Reads a photo on this device. The saved thumbnail is redrawn on a canvas, so it carries no location data. */
export async function inspect(file, slot) {
  if (file.size > 60e6) throw new Error('That file is over 60 MB. Export a smaller copy.');
  const bmp = await decode(file), W = bmp.width, H = bmp.height;
  const canvas = (max) => { const k = Math.min(1, max / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); c.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, c.width, c.height); return c; };
  const big = canvas(1600), d = big.getContext('2d').getImageData(0, 0, big.width, big.height);
  let exif = null; try { exif = parseExif(await file.slice(0, 262144).arrayBuffer()); } catch { /* no camera data */ }
  const ev = evaluate(analyze({ w: d.width, h: d.height, data: d.data }), { settings: exif });
  const settings = exif ? [exif.shutter && formatShutter(exif.shutter), exif.aperture && `f/${+exif.aperture.toFixed(1)}`, exif.iso && `ISO ${exif.iso}`, exif.focal35 && mm(exif.focal35)].filter(Boolean).join(' · ') : '';
  return { img: canvas(720).toDataURL('image/jpeg', 0.75), results: judge(slot, ev, exif), score: ev.overall, tip: ev.findings.filter((f) => f.state === 'issue' && f.effective > 0.1).sort((a, b) => b.effective * b.weight - a.effective * a.weight)[0]?.title || '', strength: ev.strengths[0]?.title || '', settings };
}
