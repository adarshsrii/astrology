const { DateTime } = require('luxon');

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The calendar day at the place that `date` names: a bare "YYYY-MM-DD" is that
 * day there, anything else the day its instant falls on there. The bare date read
 * as UTC midnight (new Date) sat nearer the previous solar noon anywhere west of
 * 0.33°E, so London and the Americas got yesterday's sunrise.
 */
function placeDay(date, timezone) {
    const day = typeof date === 'string' && DATE_ONLY.test(date)
        ? DateTime.fromISO(date, { zone: timezone })
        : DateTime.fromJSDate(new Date(date), { zone: timezone });
    return day.startOf('day');
}

/** "HH:mm:ss" at the place; "Invalid DateTime" where the day has no such event, as before. */
const clockAt = (instant, timezone) => DateTime.fromJSDate(instant || new Date(NaN)).setZone(timezone).toFormat('HH:mm:ss');

module.exports = { placeDay, clockAt };
