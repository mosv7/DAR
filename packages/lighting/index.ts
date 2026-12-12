import { rad, type Daylight } from '@dar/domain'
export const mansoura: Daylight = {
  latitude: 31.04,
  longitude: 31.38,
  north: 0,
  zone: 2,
  date: '2026-03-21',
  hour: 15,
}
// Fractional-year approximation. Longitude and UTC offset are positive eastward.
export function sun(d: Daylight) {
  const t = new Date(d.date + 'T00:00:00Z')
  const day = (t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000
  const g = ((2 * Math.PI) / 365) * (day + (d.hour - 12) / 24)
  const c = Math.cos,
    s = Math.sin
  const eq =
    229.18 * (0.000075 + 0.001868 * c(g) - 0.032077 * s(g) - 0.014615 * c(2 * g) - 0.040849 * s(2 * g))
  const dec =
    0.006918 -
    0.399912 * c(g) +
    0.070257 * s(g) -
    0.006758 * c(2 * g) +
    0.000907 * s(2 * g) -
    0.002697 * c(3 * g) +
    0.00148 * s(3 * g)
  const hour = rad((d.hour - d.zone - 12) * 15 + d.longitude + eq / 4),
    lat = rad(d.latitude),
    a = rad(d.north)
  const east = -c(dec) * s(hour),
    south = s(lat) * c(dec) * c(hour) - c(lat) * s(dec)
  const up = s(lat) * s(dec) + c(lat) * c(dec) * c(hour)
  return {
    x: east * c(a) - south * s(a),
    y: up,
    z: east * s(a) + south * c(a),
    altitude: (Math.asin(Math.min(1, Math.max(-1, up))) * 180) / Math.PI,
  }
}
export function temperature(k: number) {
  const t = k / 100
  const byte = (n: number) => Math.round(Math.min(255, Math.max(0, n)))
  const r = t < 66 ? 255 : 329.7 * (t - 60) ** -0.1332
  const g = t < 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755
  const b = t >= 66 ? 255 : t < 20 ? 0 : 138.52 * Math.log(t - 10) - 305.04
  return 'rgb(' + [r, g, b].map(byte).join(',') + ')'
}
