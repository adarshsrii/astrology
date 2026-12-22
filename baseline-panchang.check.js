// Run: npm run build && node baseline-panchang.check.js
// run-checks: serial (it times the month view against 2.3.13's)
// Every 2026 day in six cities against the answers recorded from 2.3.13
// (fixtures/v2-baseline.json, from 2.3.13): the same tithi, nakshatra, yoga and
// karana names, and their times, sunrise and sunset within the moves the owner
// chose on 2026-12-22 to match Drik (measured here on all 2,190 days):
//  - sunrise and sunset are exact now; 2.3.13's ran up to 192 s late and were
//    truncated: up to 4 min apart (Oslo), and so is every limb time at the
//    day's edge, and a limb lasting a few minutes there can appear or go;
//  - limb ends inside the day use Drik's ayanamsa and print rule: up to 2 min;
//  - moonrise and moonset follow Drik's horizon, 3-26 min from 2.3.13's, so
//    they are not compared here: drik.check.js and moonrise.check.js hold them.
// Also the October 2026 month view, and the month's speed against 2.3.13's.
const assert = require('node:assert/strict');
const { calculateFullPanchang } = require('./dist/panchang/src/panchang-v2');
const { calculateMonthlyPanchang } = require('./dist/panchang/src/monthly');
const { panchang, monthly, cities, monthMs } = require('./fixtures/v2-baseline.json');

const LIMBS = ['tithi', 'nakshatra', 'yoga', 'karana'];
const EVENTS = ['sunrise', 'sunset'];
const MINUTES_PER_DAY = 1440;
const MAX_MINUTES = 2;
const MAX_SUN_MINUTES = 4;
const EDGE_SLIVER_MINUTES = 5;
// Days whose sunset falls between ours and 2.3.13's later one, splitting a
// karana list 2.x also mangled (it dropped the middle karana): Taitila begins
// 19:19:23, 20 s after our sunset, so the day ends in Kaulava.
const SUNSET_SPLITS = { 'SINGAPORE 2026-03-04 karana': [['Balava', 'Kaulava'], ['Balava', 'Taitila']] };
const SPEED_BUDGET = 1.25;
const TIMING_RUNS = 5;
const MAX_PROGRESS_POINTS = 0.5;

/** "06:21 pm" or "16:18" → minutes after midnight. */
function minutes(text) {
  const [, h, m, ampm] = /^(\d{1,2}):(\d{2})\s*(am|pm)?$/i.exec(text);
  const hour = ampm ? (Number(h) % 12) + (ampm.toLowerCase() === 'pm' ? 12 : 0) : Number(h);
  return hour * 60 + Number(m);
}

function closeTimes(got, want, at, worst, max = MAX_MINUTES) {
  const raw = Math.abs(minutes(got) - minutes(want));
  const d = Math.min(raw, MINUTES_PER_DAY - raw);
  worst.minutes = Math.max(worst.minutes, d);
  assert.ok(d <= max, `${at}: ${got} vs ${want}`);
}

/**
 * A limb lasting a few minutes at the day's edge is a boundary near sunrise or
 * sunset, which moved (above): it may be listed by one version only. Dropped
 * from the comparison, but listed.
 */
function shortAtEdge(list) {
  return list.filter(([, start, end], i) => (i === 0 || i === list.length - 1) && list.length > 1
    && Math.abs(minutes(end) - minutes(start)) <= EDGE_SLIVER_MINUTES).map(([name]) => name);
}

/** Both lists without the edge limbs that are short in either of them. */
function withoutSlivers(got, want, at, worst) {
  const drop = new Set([...shortAtEdge(got), ...shortAtEdge(want)]);
  drop.forEach((name) => worst.slivers.push(`${at}: ${name}`));
  const strip = (list) => list.filter(([name], i) => !((i === 0 || i === list.length - 1) && list.length > 1 && drop.has(name)));
  return [strip(got), strip(want)];
}

/**
 * 2.x listed only sunrise's and sunset's karana, so a day with three dropped
 * the middle one (3.0.0 fixed it). Accepted only in that shape: 2.3.13's list
 * plus exactly one karana, in order, with the day's first start and last end.
 */
function droppedMiddleKarana(got, want, at, worst) {
  if (got.length !== want.length + 1) return false;
  const extra = got.findIndex((x, i) => want[i]?.[0] !== x[0]);
  const rest = got.filter((_, i) => i !== extra);
  if (extra < 0 || rest.some((x, i) => x[0] !== want[i][0])) return false;
  closeTimes(got[0][1], want[0][1], `${at} start`, worst, MAX_SUN_MINUTES);
  closeTimes(got[got.length - 1][2], want[want.length - 1][2], `${at} end`, worst, MAX_SUN_MINUTES);
  worst.middleKaranas.push(`${at}: ${got[extra][0]}`);
  return true;
}

function checkDay(row, worst) {
  const [lat, lon, tz] = cities[row.city];
  const p = calculateFullPanchang(row.date, lat, lon, tz); // as recorded: the date string
  const edges = [p.sunrise, p.sunset].map(minutes);
  const allowed = (time) => (edges.includes(minutes(time)) ? MAX_SUN_MINUTES : MAX_MINUTES);
  for (const limb of LIMBS) {
    const at = `${row.city} ${row.date} ${limb}`;
    const all = p[limb].map((x) => [x.name, x.startTime, x.endTime]);
    if (limb === 'karana' && droppedMiddleKarana(all, row[limb], at, worst)) continue;
    const [got, want] = withoutSlivers(all, row[limb], at, worst);
    if (limb === 'karana' && droppedMiddleKarana(got, want, at, worst)) continue;
    const split = SUNSET_SPLITS[at];
    if (split) {
      assert.deepEqual([got, want].map((l) => l.map((x) => x[0])), split, `${at} names`);
      continue;
    }
    assert.deepEqual(got.map((x) => x[0]), want.map((x) => x[0]), `${at} names`);
    got.forEach((x, i) => {
      closeTimes(x[1], want[i][1], `${at} start`, worst, allowed(x[1]));
      closeTimes(x[2], want[i][2], `${at} end`, worst, allowed(x[2]));
    });
  }
  for (const event of EVENTS) {
    const at = `${row.city} ${row.date} ${event}`;
    assert.equal(Boolean(p[event]), Boolean(row[event]), `${at}: present or absent`);
    if (row[event]) closeTimes(p[event], row[event], at, worst, MAX_SUN_MINUTES);
  }
}

function checkMonth(worst) {
  for (const city of new Set(monthly.map((d) => d.city))) {
    const days = calculateMonthlyPanchang(2026, 10, ...cities[city]).days;
    const want = monthly.filter((d) => d.city === city);
    const names = (d) => ({ ...d, city: undefined, sunrise: undefined, sunset: undefined,
      tithi: { ...d.tithi, progress: undefined } });
    assert.deepEqual(days.map(names), want.map(names), `${city} October 2026 month view`);
    days.forEach((d, i) => {
      const dp = Math.abs(d.tithi.progress - want[i].tithi.progress);
      assert.ok(dp <= MAX_PROGRESS_POINTS, `${city} ${d.date} tithi progress ${d.tithi.progress} vs ${want[i].tithi.progress}`);
      closeTimes(d.sunrise, want[i].sunrise, `${city} ${d.date} month sunrise`, worst, MAX_SUN_MINUTES);
      closeTimes(d.sunset, want[i].sunset, `${city} ${d.date} month sunset`, worst, MAX_SUN_MINUTES);
    });
  }
}

function speedRatio() {
  const times = [];
  for (let i = 0; i < TIMING_RUNS; i++) {
    const t = process.hrtime.bigint();
    calculateMonthlyPanchang(2026, 10, ...cities.NEW_DELHI);
    times.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  return times.sort((a, b) => a - b)[Math.floor(TIMING_RUNS / 2)] / monthMs;
}

const worst = { minutes: 0, slivers: [], middleKaranas: [] };
for (const row of panchang) checkDay(row, worst);
checkMonth(worst);
const ratio = speedRatio();
console.log(`${worst.middleKaranas.length} days list the middle karana 2.3.13 dropped; ${worst.slivers.length} short edge limbs set aside`);
console.log(`worst time difference ${worst.minutes} min; month view ${ratio.toFixed(2)}× 2.3.13's time`);
assert.ok(ratio <= SPEED_BUDGET, `month view ${ratio.toFixed(2)}× slower than 2.3.13 (budget ${SPEED_BUDGET}×)`);
console.log(`baseline-panchang.check.js: ${panchang.length} days and ${monthly.length} month-view days match 2.3.13, bar the Drik changes ✓`);
