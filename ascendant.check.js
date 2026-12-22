// Run: npm run build && node ascendant.check.js
// Tropical ascendant and MC against the answers recorded from 2.3.13
// seven cities from Singapore to Tromsø (69.6° N, inside the Arctic circle), 1950-2050.
const assert = require('node:assert/strict');
const { ascendantAndMC } = require('./dist/panchang/src/calculations/ascendant');
const { julianDayUT } = require('./dist/panchang/src/calculations/astro');
const { ascendant, cities } = require('./fixtures/v2-baseline.json');

const ARCSEC_PER_DEG = 3600;
// From 2050 the libraries' predicted-ΔT formulas change (a step of ~2″ in MC
// at 2050-01-01), the same divergence astro.check.js bands after 2035.
const TOLERANCE_ARCSEC = 3;
const TOLERANCE_FROM_2050_ARCSEC = 8;
const PREDICTED_DELTA_T_MS = Date.parse('2050-01-01T00:00:00Z');
const SIGN_DEG = 30;
const wrapArcsec = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180) * ARCSEC_PER_DEG;

const worst = {};
for (const [city, ms, asc, mc] of ascendant) {
  const [lat, lon] = cities[city];
  const got = ascendantAndMC(julianDayUT(new Date(ms)), { lat, lon });
  const at = `${city} ${new Date(ms).toISOString()}`;
  const tol = ms < PREDICTED_DELTA_T_MS ? TOLERANCE_ARCSEC : TOLERANCE_FROM_2050_ARCSEC;
  const dAsc = wrapArcsec(got.ascendant, asc);
  const dMc = wrapArcsec(got.mc, mc);
  worst[city] = Math.max(worst[city] ?? 0, dAsc, dMc);
  assert.ok(dAsc <= tol, `${at}: ascendant ${dAsc.toFixed(2)}" off`);
  assert.ok(dMc <= tol, `${at}: MC ${dMc.toFixed(2)}" off`);
  const toCuspArcsec = Math.min(asc % SIGN_DEG, SIGN_DEG - (asc % SIGN_DEG)) * ARCSEC_PER_DEG;
  if (toCuspArcsec > tol) assert.equal(Math.floor(got.ascendant / SIGN_DEG), Math.floor(asc / SIGN_DEG), `${at}: sign`);
}
assert.ok(worst.OSLO !== undefined && worst.TROMSO !== undefined, 'Oslo and Tromsø must be in the fixture: regenerate it');
for (const [city, w] of Object.entries(worst)) console.log(`${city.padEnd(10)} worst ${w.toFixed(3)}"`);
console.log(`ascendant.check.js: ${ascendant.length} charts match 2.3.13 ✓`);
