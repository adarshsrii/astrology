// Records an engine version's answers as the baseline a later version must
// match. Run on a checkout of 2.3.13 (commit daa3923), the last 2.x:
//   npm run build && node scripts/record-baseline.js
// The output, fixtures/v2-baseline.json, is git-ignored.
const fs = require('node:fs');
const path = require('node:path');
const { Ephemeris } = require('../dist/panchang/src/calculations/ephemeris');
const { calculateFullPanchang } = require('../dist/panchang/src/panchang-v2');
const { calculateMonthlyPanchang } = require('../dist/panchang/src/monthly');

const OUT = path.join(__dirname, '..', 'fixtures', 'v2-baseline.json');
const DAY_MS = 86400000;
const HOUR_MS = 3600000;
const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu'];
const KP_AYANAMSA_ID = 5;
const POSITION_STEP_DAYS = 5;
const DENSE_STEP_HOURS = 6;
const ASCENDANT_STEP_MS = 7 * DAY_MS + 3 * HOUR_MS;
const SAMPLE_UT_OFFSET_MS = (8 * 60 + 53) * 60000; // 08:53 UT, off the hour on purpose
const TIMING_RUNS = 5;
const CITIES = {
  NEW_DELHI: [28.6139, 77.2090, 'Asia/Kolkata'],
  KATHMANDU: [27.7172, 85.3240, 'Asia/Kathmandu'],
  LONDON: [51.5074, -0.1278, 'Europe/London'],
  SYDNEY: [-33.8688, 151.2093, 'Australia/Sydney'],
  OSLO: [59.91, 10.75, 'Europe/Oslo'],
  SINGAPORE: [1.29, 103.85, 'Asia/Singapore'],
};
const PANCHANG_CITIES = ['NEW_DELHI', 'KATHMANDU', 'LONDON', 'SYDNEY'];
// Inside the Arctic circle: ascendant only (2.3.13's panchang throws there).
// The ascendant formula's 180° ambiguity shows only at these latitudes.
const POLAR = { TROMSO: [69.6492, 18.9553, 'Europe/Oslo'] };

const eph = new Ephemeris();
const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);

function* instants(fromIso, toIso, stepMs, offsetMs = 0) {
  for (let t = utc(fromIso) + offsetMs; t <= utc(toIso) + offsetMs; t += stepMs) yield new Date(t);
}

function positionRow(date) {
  const row = [date.getTime()];
  for (const body of BODIES) {
    const p = eph.calculatePositionWithSpeed(date, body);
    row.push(p.longitude, p.speed);
  }
  return row;
}

function positions() {
  const sparse = [...instants('1900-01-01', '2100-12-31', POSITION_STEP_DAYS * DAY_MS, SAMPLE_UT_OFFSET_MS)];
  const dense = [...instants('2026-01-01', '2026-12-31', DENSE_STEP_HOURS * HOUR_MS)];
  return [...sparse, ...dense].map(positionRow);
}

function ayanamsa() {
  return [...instants('1900-01-01', '2100-12-31', POSITION_STEP_DAYS * DAY_MS, SAMPLE_UT_OFFSET_MS)]
    .map((d) => [d.getTime(), eph.calculate_lahiri_ayanamsa(d), eph.getSpecificAyanamsa(d, KP_AYANAMSA_ID).degree]);
}

function ascendant() {
  const rows = [];
  for (const [city, [lat, lon]] of Object.entries({ ...CITIES, ...POLAR })) {
    for (const d of instants('1950-01-01', '2050-12-31', ASCENDANT_STEP_MS)) {
      const h = eph.calculateHouseCusps(d, lat, lon, 'whole_sign');
      rows.push([city, d.getTime(), h.ascendant, h.mc]);
    }
  }
  return rows;
}

const limbs = (list) => list.map((x) => [x.name, x.startTime, x.endTime]);

function panchangDay(city, iso) {
  const [lat, lon, tz] = CITIES[city];
  // The date string, as the apps pass it: a Date input shifted 2.x's moonrise day.
  const p = calculateFullPanchang(iso, lat, lon, tz);
  return {
    city, date: iso, sunrise: p.sunrise, sunset: p.sunset, moonrise: p.moonrise, moonset: p.moonset,
    tithi: limbs(p.tithi), nakshatra: limbs(p.nakshatra), yoga: limbs(p.yoga), karana: limbs(p.karana),
  };
}

function panchang() {
  const rows = [];
  for (const city of Object.keys(CITIES)) {
    for (const d of instants('2026-01-01', '2026-12-31', DAY_MS)) rows.push(panchangDay(city, d.toISOString().slice(0, 10)));
  }
  return rows;
}

function monthly() {
  return PANCHANG_CITIES.flatMap((city) => calculateMonthlyPanchang(2026, 10, ...CITIES[city]).days.map((d) => ({ city, ...d })));
}

function monthMs() {
  const times = [];
  for (let i = 0; i < TIMING_RUNS; i++) {
    const t = process.hrtime.bigint();
    calculateMonthlyPanchang(2026, 10, ...CITIES.NEW_DELHI);
    times.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  return times.sort((a, b) => a - b)[Math.floor(TIMING_RUNS / 2)];
}

function main() {
  const fixture = {
    bodies: BODIES, cities: { ...CITIES, ...POLAR }, positions: positions(), ayanamsa: ayanamsa(),
    ascendant: ascendant(), panchang: panchang(), monthly: monthly(), monthMs: monthMs(),
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(fixture));
  const counts = Object.entries(fixture).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${k} ${v.length}`);
  process.stdout.write(`${counts.join(', ')}, monthMs ${fixture.monthMs.toFixed(0)}\n`);
}

main();
