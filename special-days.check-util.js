// Shared by the special-day *.check.js files: the days the month view tags.
const assert = require('node:assert/strict');
const { calculateMonthlyPanchang } = require('./dist/panchang/src/monthly');

const PLACES = {
  NEW_DELHI: [28.6139, 77.2090, 'Asia/Kolkata'],
  KATHMANDU: [27.7172, 85.3240, 'Asia/Kathmandu'],
  NEW_YORK: [40.7128, -74.0060, 'America/New_York'],
  LONDON: [51.5074, -0.1278, 'Europe/London'],
  SYDNEY: [-33.8688, 151.2093, 'Australia/Sydney'],
};
const MONTHS = 12;

// A year at a place takes seconds; several checks in one file reuse it.
const cache = new Map();

/** Every DailySummary of `months` (default the whole year) at `place`. */
function yearDays(year, place, months = MONTHS) {
  const key = `${place} ${year} ${months}`;
  if (cache.has(key)) return cache.get(key);
  const days = [];
  for (let m = 1; m <= months; m++) days.push(...calculateMonthlyPanchang(year, m, ...PLACES[place]).days);
  cache.set(key, days);
  return days;
}

/** MM-DD of the days tagged `tag`. */
const tagged = (days, tag) => days.filter((d) => d.specialDays.includes(tag)).map((d) => d.date.slice(5));

/** A Drik list written as whitespace-separated MM-DD. */
const list = (text) => text.trim().split(/\s+/);

/** Assert each place's `year` days tagged `tag` are Drik's list, e.g. { KATHMANDU: [...], NEW_YORK: [...] }; returns the day count. */
function assertDrikLists({ year, tag, lists }) {
  let count = 0;
  for (const [place, want] of Object.entries(lists)) {
    assert.deepEqual(tagged(yearDays(year, place), tag), want, `${place} ${year} ${tag} vs Drik`);
    count += want.length;
  }
  return count;
}

module.exports = { PLACES, yearDays, tagged, list, assertDrikLists };
