// Standard thin-lens approximations used by the Studio calculators.
export const SENSORS = { 'Full frame': 0.030, 'APS-C': 0.020, 'Micro Four Thirds': 0.015 }; // circle of confusion, mm

/** distance in metres; returns metres. far is Infinity at or beyond the hyperfocal distance. */
export function depthOfField(focal, f, distance, coc) {
  const s = distance * 1000, H = (focal * focal) / (f * coc) + focal;
  const near = (s * (H - focal)) / (H + s - 2 * focal);
  const far = s < H ? (s * (H - focal)) / (H - s) : Infinity;
  return { hyperfocal: H / 1000, near: near / 1000, far: far / 1000 };
}
/** Shutter times (seconds) that give the same exposure at other apertures, ISO unchanged. */
export const equivalent = (f, seconds, list = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16]) => {
  const stop = (n) => Math.round(2 * Math.log2(n)); // whole stops, so the marked f-numbers behave
  return list.map((n) => ({ f: n, seconds: seconds * 2 ** (stop(n) - stop(f)) }));
};
export const shutterText = (s) => (s >= 0.4 ? `${+s.toFixed(1)} s` : `1/${Math.round(1 / s)} s`);
