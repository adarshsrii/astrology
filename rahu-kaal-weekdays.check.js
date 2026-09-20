/**
 * Rahu Kaal, Gulika and Yamaganda take a fixed eighth of the day, and which
 * eighth depends on the weekday. Both engines must agree with the classical
 * table — v1 had five of Rahu's seven days wrong until 2.3.3, and Saturday
 * began at sunrise.
 */
const assert = require('node:assert/strict')
const { calculatePanchang, calculateFullPanchang } = require('./index.js')

const LUCKNOW = { lat: 26.85, lon: 80.95, tz: 'Asia/Kolkata' }
// the part of the day (1-based) each kaal takes, Sunday first
const RAHU = [8, 2, 7, 5, 6, 4, 3]
const GULIKA = [7, 6, 5, 4, 3, 2, 1]
const YAMA = [5, 4, 3, 2, 1, 7, 6]

const partOf = (start, sunrise, sunset) => Math.round((start - sunrise) / ((sunset - sunrise) / 8)) + 1

let failures = 0
for (let i = 0; i < 7; i++) {
  const date = new Date(Date.UTC(2026, 8, 20 + i, 2, 30)) // 08:00 IST, Sunday 20 Sept onwards
  const day = date.getDay()
  const p = calculatePanchang(date, LUCKNOW.lat, LUCKNOW.lon, LUCKNOW.tz, 'Lucknow')
  const sunrise = +new Date(p.sunrise)
  const sunset = +new Date(p.sunset)
  const check = (name, got, want) => {
    const part = partOf(+new Date(got), sunrise, sunset)
    if (part !== want) {
      console.error(`✗ ${name} on day ${day}: part ${part}, expected ${want}`)
      failures++
    }
  }
  check('rahu', p.kalam.rahu.start, RAHU[day])
  check('gulika', p.kalam.gulikai.start, GULIKA[day])
  check('yamaganda', p.kalam.yamaganda.start, YAMA[day])

  // v2 is the engine the products actually use; the two must not disagree
  const v2 = calculateFullPanchang(date, LUCKNOW.lat, LUCKNOW.lon, LUCKNOW.tz)
  const v2Rahu = +new Date(v2.rahuKalam?.start ?? v2.rahuKaal?.start)
  if (Number.isFinite(v2Rahu)) {
    const drift = Math.abs(v2Rahu - +new Date(p.kalam.rahu.start))
    assert.ok(drift < 90 * 60_000, `v1 and v2 disagree about Rahu Kaal on day ${day} by ${Math.round(drift / 60000)} min`)
  }
}

assert.equal(failures, 0, `${failures} kaal(s) fell on the wrong part of the day`)
console.log('Rahu, Gulika and Yamaganda take the classical part of the day, all seven weekdays ✓')
