// Run: npm run build && node monthly-steps.check.js
// monthlyPanchangDays (a day per step) and specialDaysOn (one date) give exactly
// what calculateMonthlyPanchang gives, for every day of 2026 in four cities.
const assert = require('node:assert/strict');
const { monthlyPanchangDays, specialDaysOn } = require('./dist/panchang/src/monthly');
const { PLACES, yearDays } = require('./special-days.check-util');

const YEAR = 2026;
const MONTHS = 12;
const CITIES = ['NEW_DELHI', 'KATHMANDU', 'LONDON', 'SYDNEY'];
const NOT_DATES = ['2026-02-30', '2026-13-01', '2026-3-1', 'today'];

function checkCity(city) {
  const [latitude, longitude, timezone] = PLACES[city];
  const place = { latitude, longitude, timezone };
  const month = yearDays(YEAR, city);
  const stepped = [];
  for (let m = 1; m <= MONTHS; m++) stepped.push(...[...monthlyPanchangDays(YEAR, m, place)].filter(Boolean));
  assert.deepEqual(stepped, month, `${city}: monthlyPanchangDays vs calculateMonthlyPanchang`);
  for (const { date, specialDays } of month) assert.deepEqual(specialDaysOn(date, place), specialDays, `${city} ${date}: specialDaysOn`);
  for (const date of NOT_DATES) assert.throws(() => specialDaysOn(date, place), RangeError, `${date} is refused`);
  return month.length;
}

const days = CITIES.reduce((sum, city) => sum + checkCity(city), 0);
console.log(`monthly-steps.check.js: ${days} days of ${YEAR} in ${CITIES.length} cities, stepped and one at a time, equal the month ✓`);
