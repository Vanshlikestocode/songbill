// Where the sun is, and which season it is. Good to about a degree, which is plenty for a paper sky.
const R = Math.PI / 180;
export function sunAltitude(date, lat, lon) {
  const d = date.getTime() / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * R, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const h = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * R - ra;
  return { alt: Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(h)) / R, morning: Math.sin(h) < 0 };
}
// winter, spring, summer, autumn; flipped below the equator, no winter or autumn near it
export function season(date, lat) {
  if (Math.abs(lat) < 20) return 'summer';
  const m = (date.getMonth() + (lat < 0 ? 6 : 0)) % 12;
  return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
}
// The filter's calendar: 48 weeks, four to a month.
export const week = (d) => d.getMonth() * 4 + Math.min(4, Math.floor((d.getDate() - 1) / 7) + 1);
// A stand-in place when the visitor gives none: right longitude, middling latitude. Only used to light the sky.
export const guessPlace = (d = new Date()) => ({ lat: 48, lon: -Math.max(...[0, 6].map((m) => new Date(d.getFullYear(), m, 1).getTimezoneOffset())) / 4, guessed: true });
