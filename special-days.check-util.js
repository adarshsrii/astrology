// Shared by the special-day *.check.js files: the days the month view tags.
const { calculateMonthlyPanchang } = require('./dist/panchang/src/monthly');

const PLACES = {
  NEW_DELHI: [28.6139, 77.2090, 'Asia/Kolkata'],
  KATHMANDU: [27.7172, 85.3240, 'Asia/Kathmandu'],
  NEW_YORK: [40.7128, -74.0060, 'America/New_York'],
};
const MONTHS = 12;

/** Every DailySummary of `months` (default the whole year) at `place`. */
function yearDays(year, place, months = MONTHS) {
  const days = [];
  for (let m = 1; m <= months; m++) days.push(...calculateMonthlyPanchang(year, m, ...PLACES[place]).days);
  return days;
}

/** MM-DD of the days tagged `tag`. */
const tagged = (days, tag) => days.filter((d) => d.specialDays.includes(tag)).map((d) => d.date.slice(5));

/** A Drik list written as whitespace-separated MM-DD. */
const list = (text) => text.trim().split(/\s+/);

module.exports = { yearDays, tagged, list };
