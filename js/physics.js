// The optics and light behind the Experiments. Standard approximations, kept pure so they can be tested.
export const SENSOR_SIZES = { 'Full frame': [36, 24], 'APS-C': [23.5, 15.6], 'Micro Four Thirds': [17.3, 13] }; // mm
/** Diameter on the sensor (mm) of the blur disc for a point at `d` metres when focused at `s` metres. */
export const blurDisc = (focal, f, s, d) => (focal * focal / (f * (s * 1000 - focal))) * (Math.abs(d - s) / d);
/** Horizontal angle of view in degrees. */
export const angleOfView = (focal, width = 36) => 2 * Math.atan(width / (2 * focal)) * 180 / Math.PI;
/** Diameter of the diffraction disc (micrometres) for green light. */
export const airyDisc = (f) => 2.44 * 0.55 * f;
/** Width of one pixel in micrometres. */
export const pixelPitch = (megapixels, [w, h]) => Math.sqrt((w * h * 1e6) / (megapixels * 1e6));
/** How far something moving at `speed` metres a second travels while the shutter is open. */
export const travel = (speed, seconds) => speed * seconds;
/** Difference between two light powers in stops. */
export const stopsBetween = (a, b) => Math.log2(a / b);
/** Light from a small source falls with the square of distance. */
export const falloff = (power, distance) => power / (distance * distance);

/** Where a light sits. Azimuth 0 is beside the camera, positive to the right; elevation is upwards. */
export function direction(azimuth, elevation) {
  const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
}
// A simple head as a height field: x right, y up, both -1..1; the value is how far it comes forward.
const bump = (x, y, cx, cy, rx, ry, h) => h * Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
export function head(x, y) {
  const r = 1 - (x / 0.68) ** 2 - ((y - 0.02) / 0.9) ** 2;
  if (r <= 0) return null;
  return 0.62 * Math.sqrt(r) + bump(x, y, 0, -0.06, 0.075, 0.2, 0.2) + bump(x, y, 0, -0.2, 0.12, 0.07, 0.09) // nose
    - bump(x, y, -0.24, 0.14, 0.13, 0.09, 0.11) - bump(x, y, 0.24, 0.14, 0.13, 0.09, 0.11) // eye sockets
    + bump(x, y, 0, 0.27, 0.45, 0.07, 0.06) + bump(x, y, 0, -0.43, 0.17, 0.05, 0.05) + bump(x, y, 0, -0.72, 0.2, 0.1, 0.07); // brow, lips, chin
}
/** Is the point shaded from the light by another part of the head? */
export function shadowed(x, y, z, [lx, ly, lz]) {
  for (let t = 0.03; t < 0.9; t += 0.03) {
    const h = head(x + lx * t, y + ly * t);
    if (h !== null && h > z + lz * t + 0.006) return true;
  }
  return false;
}
export const LIGHT_PRESETS = { // [azimuth, elevation]
  Front: [0, 10], Butterfly: [0, 45], Loop: [30, 30], Rembrandt: [50, 35], Split: [90, 0], Backlit: [150, 20],
};
/** Nearest named pattern to where the key light is now. */
export function namePattern(azimuth, elevation) {
  return Object.entries(LIGHT_PRESETS).map(([n, [a, e]]) => [n, Math.hypot(Math.abs(azimuth) - a, elevation - e)]).sort((p, q) => p[1] - q[1])[0][0];
}

/** Lens and sensor faults applied to RGBA pixels. All amounts run from 0 to 1 (distortion -1 to 1). */
export function defects(data, w, h, { vignette = 0, distortion = 0, fringe = 0, noise = 0, flare = 0, fade = 0 }, random = Math.random) {
  const out = new Uint8ClampedArray(data.length), cx = (w - 1) / 2, cy = (h - 1) / 2, norm = 1 / Math.hypot(cx, cy);
  const sample = (x, y, c) => (x < 0 || y < 0 || x > w - 1 || y > h - 1 ? 0 : data[(Math.round(y) * w + Math.round(x)) * 4 + c]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) * norm, k = 1 + distortion * 0.25 * (r * r - 0.5), i = (y * w + x) * 4;
    const dark = 1 - vignette * r * r, grain = noise ? (random() - 0.5) * 130 * noise : 0;
    const glow = flare ? flare * 230 * Math.max(0, 1 - Math.hypot(x - w * 0.2, y - h * 0.2) / (w * 0.7)) : 0;
    for (let c = 0; c < 3; c++) {
      const spread = k * (1 + (c - 1) * fringe * 0.015);
      let v = sample(cx + dx * spread, cy + dy * spread, c) * dark + grain + glow;
      v = v + (128 - v) * fade * 0.5;
      out[i + c] = v;
    }
    out[i + 3] = 255;
  }
  return out;
}
