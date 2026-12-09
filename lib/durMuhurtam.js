const { DateTime } = require('luxon');

const MINUTES_PER_DAY = 1440;
const MUHURTAS_PER_HALF = 15;

// Which muhurta (1-15) is Dur Muhurtam, by Luxon weekday (1 = Monday ... 7 = Sunday).
// Day muhurtas count from sunrise; Tuesday's second one is the 7th muhurta of the
// night, counted from sunset. Matches Drik Panchang for Lucknow, 6-12 Dec 2026.
const DAY_MUHURTAS = {
    7: [14],     // Sunday
    1: [9, 12],  // Monday
    2: [4],      // Tuesday (+ 7th of the night)
    3: [8],      // Wednesday
    4: [6, 12],  // Thursday
    5: [4, 9],   // Friday
    6: [1, 2],   // Saturday
};
const TUESDAY = 2;
const TUESDAY_NIGHT_MUHURTA = 7;

// The nth muhurta of a span that starts at `from` and has muhurtas of `length` minutes
const nthMuhurta = (from, n, length) => {
    const start = from.plus({ minutes: (n - 1) * length });
    const end = start.plus({ minutes: length });
    return { start: start.toFormat('HH:mm:ss'), end: end.toFormat('HH:mm:ss') };
};

// A muhurta is a fifteenth of the day (or night), not a fixed 48 minutes; that is
// only true of a 12-hour day. Lucknow's December muhurta is about 42 minutes.
const calculateDurMuhurtam = (date, sunrise, sunset, timezone) => {
    const sunRiseTime = DateTime.fromISO(`${date}T${sunrise}`, { zone: timezone });
    const sunSetTime = DateTime.fromISO(`${date}T${sunset}`, { zone: timezone });
    if (!sunRiseTime.isValid || !sunSetTime.isValid) {
        throw new Error('Invalid sunrise or sunset time format.');
    }

    const dayLength = sunSetTime.diff(sunRiseTime, 'minutes').minutes;
    const dayMuhurta = dayLength / MUHURTAS_PER_HALF;
    const weekday = sunRiseTime.weekday;

    const periods = DAY_MUHURTAS[weekday].map((n) => nthMuhurta(sunRiseTime, n, dayMuhurta));
    if (weekday === TUESDAY) {
        // ponytail: night taken as 24h minus the day (as panchang-v2's muhurats do);
        // off by the day-to-day change in sunrise, under 2 min. Pass the next sunrise if that matters.
        const nightMuhurta = (MINUTES_PER_DAY - dayLength) / MUHURTAS_PER_HALF;
        periods.push(nthMuhurta(sunSetTime, TUESDAY_NIGHT_MUHURTA, nightMuhurta));
    }
    return periods;
};

module.exports = calculateDurMuhurtam;
