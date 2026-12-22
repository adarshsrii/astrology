"use strict";
/**
 * How the panchang prints an instant: Drik Panchang's two rules, since users
 * compare the app with Drik (owner, 2026-12-22).
 *
 *  - Sunrise, sunset, moonrise, moonset, kalams and muhurtas: the nearest
 *    minute, as USNO prints sun and moon times too.
 *  - The end of a tithi, nakshatra, yoga or karana ("upto"): the minute of the
 *    instant 34 s earlier. Our instants agree with NASA JPL to ~8 s; Drik's
 *    printed minute is this rule on 623 of 625 ends (8 cities, 15 days).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.nearestClock = exports.formatClock = exports.parseClock = exports.uptoMinute = exports.nearestMinute = exports.DRIK_UPTO_LEAD_MS = void 0;
const MINUTE_MS = 60000;
/** Drik's limb boundaries fall this much before the true instant. */
exports.DRIK_UPTO_LEAD_MS = 34000;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const SECONDS_PER_MINUTE = 60;
/** The instant at the nearest whole minute. */
const nearestMinute = (date) => date && new Date(Math.round(date.getTime() / MINUTE_MS) * MINUTE_MS);
exports.nearestMinute = nearestMinute;
/** The whole minute Drik prints as a limb's "upto" for an end at `date`. */
const uptoMinute = (date) => new Date(Math.floor((date.getTime() - exports.DRIK_UPTO_LEAD_MS) / MINUTE_MS) * MINUTE_MS);
exports.uptoMinute = uptoMinute;
/** "HH:mm", "HH:mm:ss" or an ISO timestamp's clock -> minutes from midnight. */
function parseClock(time) {
    const clock = time.includes('T') ? time.split('T')[1] : time;
    const [h, m, s = 0] = clock.split(':').map(parseFloat);
    return h * MINUTES_PER_HOUR + m + s / SECONDS_PER_MINUTE;
}
exports.parseClock = parseClock;
/** Minutes from midnight -> "HH:mm" at the nearest minute, wrapping past midnight. */
function formatClock(minutes) {
    const m = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    const hh = String(Math.floor(m / MINUTES_PER_HOUR)).padStart(2, '0');
    return `${hh}:${String(m % MINUTES_PER_HOUR).padStart(2, '0')}`;
}
exports.formatClock = formatClock;
/** "HH:mm:ss" (or ISO) -> "HH:mm" at the nearest minute. */
const nearestClock = (time) => formatClock(parseClock(time));
exports.nearestClock = nearestClock;
