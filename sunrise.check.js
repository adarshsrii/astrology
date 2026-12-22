// Sunrise and sunset against the US Naval Observatory: the upper limb on a sea
// horizon with 34' refraction, printed to the nearest minute. Reference minutes
// from aa.usno.navy.mil/api/rstt/oneday, fetched 2026-12-22: 8 cities x 15 days.
//   node sunrise.check.js
'use strict';
const assert = require('node:assert/strict');
const { DateTime } = require('luxon');
const { sunRiseSet } = require('./dist/panchang/src/timings/sunrise');
const { nearestMinute } = require('./dist/panchang/src/timings/clock');
// city: [[lat, lon, zone], ['date rise set', ...]]
const USNO = {
  Chennai: [[13.08784, 80.27847, 'Asia/Kolkata'], [
    '2026-01-14 06:35 18:01', '2026-02-15 06:32 18:15', '2026-03-08 06:21 18:19', '2026-03-29 06:07 18:20', '2026-04-17 05:55 18:22', '2026-05-29 05:41 18:31', '2026-06-21 05:44 18:38', '2026-07-30 05:54 18:37', '2026-08-16 05:57 18:30', '2026-09-29 05:58 18:00', '2026-10-25 06:01 17:45', '2026-11-01 06:03 17:42', '2026-11-17 06:08 17:39', '2026-12-21 06:26 17:48', '2027-03-14 06:17 18:19']],
  Delhi: [[28.65195, 77.23149, 'Asia/Kolkata'], [
    '2026-01-14 07:15 17:45', '2026-02-15 07:00 18:11', '2026-03-08 06:39 18:25', '2026-03-29 06:15 18:37', '2026-04-17 05:54 18:48', '2026-05-29 05:24 19:13', '2026-06-21 05:24 19:22', '2026-07-30 05:41 19:13', '2026-08-16 05:51 19:00', '2026-09-29 06:13 18:10', '2026-10-25 06:28 17:42', '2026-11-01 06:33 17:36', '2026-11-17 06:45 17:27', '2026-12-21 07:09 17:29', '2027-03-14 06:33 18:29']],
  Kathmandu: [[27.70169, 85.3206, 'Asia/Kathmandu'], [
    '2026-01-14 06:56 17:30', '2026-02-15 06:41 17:55', '2026-03-08 06:21 18:08', '2026-03-29 05:58 18:20', '2026-04-17 05:37 18:30', '2026-05-29 05:09 18:53', '2026-06-21 05:09 19:02', '2026-07-30 05:26 18:54', '2026-08-16 05:35 18:41', '2026-09-29 05:55 17:52', '2026-10-25 06:10 17:26', '2026-11-01 06:14 17:20', '2026-11-17 06:26 17:11', '2026-12-21 06:50 17:13', '2027-03-14 06:15 18:11']],
  London: [[51.50853, -0.12574, 'Europe/London'], [
    '2026-01-14 08:00 16:19', '2026-02-15 07:14 17:15', '2026-03-08 06:30 17:53', '2026-03-29 06:43 19:29', '2026-04-17 06:01 20:00', '2026-05-29 04:52 21:05', '2026-06-21 04:43 21:21', '2026-07-30 05:21 20:52', '2026-08-16 05:48 20:21', '2026-09-29 06:58 18:43', '2026-10-25 06:42 16:47', '2026-11-01 06:54 16:34', '2026-11-17 07:22 16:09', '2026-12-21 08:04 15:53', '2027-03-14 06:18 18:03']],
  Mumbai: [[19.07283, 72.88261, 'Asia/Kolkata'], [
    '2026-01-14 07:15 18:20', '2026-02-15 07:07 18:38', '2026-03-08 06:53 18:46', '2026-03-29 06:35 18:52', '2026-04-17 06:20 18:56', '2026-05-29 06:01 19:11', '2026-06-21 06:02 19:19', '2026-07-30 06:15 19:15', '2026-08-16 06:20 19:06', '2026-09-29 06:29 18:29', '2026-10-25 06:36 18:09', '2026-11-01 06:39 18:05', '2026-11-17 06:47 18:00', '2026-12-21 07:07 18:06', '2027-03-14 06:48 18:48']],
  NewYork: [[40.71427, -74.00597, 'America/New_York'], [
    '2026-01-14 07:18 16:52', '2026-02-15 06:50 17:31', '2026-03-08 07:19 18:55', '2026-03-29 06:44 19:18', '2026-04-17 06:14 19:38', '2026-05-29 05:29 20:19', '2026-06-21 05:25 20:31', '2026-07-30 05:51 20:13', '2026-08-16 06:07 19:52', '2026-09-29 06:51 18:41', '2026-10-25 07:18 18:01', '2026-11-01 06:26 16:52', '2026-11-17 06:45 16:36', '2026-12-21 07:17 16:32', '2027-03-14 07:10 19:02']],
  Sydney: [[-33.86785, 151.20732, 'Australia/Sydney'], [
    '2026-01-14 05:59 20:09', '2026-02-15 06:30 19:48', '2026-03-08 06:48 19:23', '2026-03-29 07:05 18:55', '2026-04-17 06:19 17:30', '2026-05-29 06:50 16:55', '2026-06-21 07:00 16:54', '2026-07-30 06:50 17:14', '2026-08-16 06:34 17:26', '2026-09-29 05:36 17:56', '2026-10-25 06:03 19:17', '2026-11-01 05:55 19:23', '2026-11-17 05:43 19:38', '2026-12-21 05:41 20:05', '2027-03-14 06:53 19:15']],
  Toronto: [[43.70011, -79.4163, 'America/Toronto'], [
    '2026-01-14 07:49 17:05', '2026-02-15 07:16 17:48', '2026-03-08 07:42 19:15', '2026-03-29 07:04 19:41', '2026-04-17 06:31 20:04', '2026-05-29 05:41 20:50', '2026-06-21 05:36 21:03', '2026-07-30 06:05 20:43', '2026-08-16 06:23 20:20', '2026-09-29 07:13 19:02', '2026-10-25 07:45 18:18', '2026-11-01 06:54 17:08', '2026-11-17 07:15 16:50', '2026-12-21 07:48 16:44', '2027-03-14 07:32 19:23']],
};

// USNO prints the nearest minute, so its true instant lies within 30 s of it.
// 3 s more covers the two models' own difference: over these 240 events ours
// runs 5 s early at sunrise and 1 s late at sunset on average, worst 2.1 s past
// the window (London midsummer sunset, where the Sun sets at a shallow angle).
const EDGE_MS = 33000;
let n = 0, same = 0;
for (const [[lat, lon, tz], days] of Object.values(USNO)) for (const day of days) {
  const [date, rise, set] = day.split(' ');
  const s = sunRiseSet(DateTime.fromISO(`${date}T12:00`, { zone: tz }).toJSDate(), { lat, lon, altitudeM: 0 });
  for (const [label, got, want] of [['sunrise', s.sunrise, rise], ['sunset', s.sunset, set]]) {
    const minute = DateTime.fromISO(`${date}T${want}`, { zone: tz }).toMillis();
    assert.ok(Math.abs(got - minute) <= EDGE_MS, `${tz} ${date} ${label}: ${got.toISOString()} vs USNO ${want}`);
    if (DateTime.fromJSDate(nearestMinute(got), { zone: tz }).toFormat('HH:mm') === want) same++;
    n++;
  }
}

// A sunset after local midnight belongs to the day it ends, not the evening
// before: Reykjavik's clock runs 1.5 h ahead of its sun, so mid-June sunsets
// land just past 00:00. Each day's sunset must follow its own sunrise.
for (const date of ['2026-06-15', '2026-06-21', '2027-06-16']) {
  const tz = 'Atlantic/Reykjavik';
  const s = sunRiseSet(DateTime.fromISO(`${date}T12:00`, { zone: tz }).toJSDate(), { lat: 64.1466, lon: -21.9426, altitudeM: 0 });
  assert.ok(s.sunset > s.sunrise, `Reykjavik ${date}: sunset ${s.sunset.toISOString()} before sunrise ${s.sunrise.toISOString()}`);
  assert.ok(s.sunset - s.sunrise > 20 * 3600e3, `Reykjavik ${date}: day under 20 h`);
}

// Polar day and night: no event, not a wrong one.
const tromso = (date) => sunRiseSet(DateTime.fromISO(`${date}T12:00`, { zone: 'Europe/Oslo' }).toJSDate(), { lat: 69.6492, lon: 18.9553, altitudeM: 0 });
assert.deepEqual(tromso('2026-06-21'), { sunrise: null, sunset: null });
assert.deepEqual(tromso('2026-12-21'), { sunrise: null, sunset: null });

console.log(`sunrise.check.js: ${n} USNO events within their minute (${same} print identically), high-latitude and polar days hold ✓`);
