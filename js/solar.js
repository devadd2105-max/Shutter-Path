// Where the sun is, from the standard approximate solar position formulae (good to about a degree).
const rad = Math.PI / 180;
export const sunAltitude = (date, lat, lon) => sunPosition(date, lat, lon).altitude;
/** Height above the horizon and compass bearing (clockwise from north), in degrees. */
export function sunPosition(date, lat, lon) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545; // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = 18.697374558 + 24.06570982441908 * d, ha = (((gmst % 24) * 15 + lon) * rad) - ra;
  const altitude = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
  const bearing = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat * rad) - Math.sin(lat * rad) * Math.cos(ha)) / rad;
  return { altitude, azimuth: (bearing + 360) % 360 };
}
export const phase = (alt) => (alt > 6 ? 'day' : alt > -4 ? 'golden' : alt > -6 ? 'blue' : 'night');
/** Periods of golden and blue light on a local day, as [phase, start, end] in minutes after local midnight. */
export function lightTimes(year, month, day, lat, lon, tzHours) {
  const out = []; let last = null, from = 0;
  for (let m = 0; m <= 1440; m++) {
    const p = m === 1440 ? null : phase(sunAltitude(new Date(Date.UTC(year, month - 1, day, 0, m - tzHours * 60)), lat, lon));
    if (p !== last) { if (last === 'golden' || last === 'blue') out.push([last, from, m]); last = p; from = m; }
  }
  return out;
}
export const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
