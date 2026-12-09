"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSankranti = exports.beginsBy = exports.keptInWindow = exports.moonrise = exports.nishita = exports.aparahna = exports.madhyahna = exports.skyOf = exports.elongationAt = exports.TITHI_INDEX = void 0;
const luxon_1 = require("luxon");
const lunation_1 = require("../core/lunation");
const longitudes_1 = require("../calculations/longitudes");
const index_1 = require("../utils/index");
// Tithi index across the lunar month, 0-based: Math.floor(elongation / 12°).
exports.TITHI_INDEX = { SHUKLA_CHATURTHI: 3, PURNIMA: 14, KRISHNA_CHATURTHI: 18, KRISHNA_CHATURDASHI: 28, AMAVASYA: 29 };
const DEGREES_PER_SIGN = 30;
const MAKARA = 9; // sign index from Mesha = 0
// The day in five parts: Madhyahna is the third, Aparahna the fourth. Nishita
// is the eighth of the night's fifteen muhurtas (Drik: two ghatis round
// midnight, 12:04-12:58 AM for New Delhi's Masik Shivaratri on 16 Jan 2026).
const DAY_PARTS = 5;
const MADHYAHNA_PART = 3;
const APARAHNA_PART = 4;
const NIGHT_MUHURTAS = 15;
const NISHITA_MUHURTA = 8;
/** Moon minus Sun in degrees; the ayanamsa cancels. */
const elongationAt = (dt) => {
    const l = (0, longitudes_1.computeLongitudes)(dt, 0);
    return (0, index_1.normalizeAngle)(l.moonLon - l.sunLon);
};
exports.elongationAt = elongationAt;
/** The panchang's own sunrise, sunset and moonrise as instants, so the vrat days use the times the day shows. */
function skyOf(p, timezone) {
    const midnight = luxon_1.DateTime.fromISO(p.date, { zone: timezone });
    if (!midnight.isValid)
        throw new RangeError(`vrat days: no local midnight for ${p.date} in ${timezone}`);
    // Some ICU builds write the hour after midnight as 24.
    const at = (hhmm) => (hhmm ? luxon_1.DateTime.fromISO(`${p.date}T${hhmm.replace(/^24/, '00')}`, { zone: timezone }).toJSDate() : null);
    return { midnight: midnight.toJSDate(), sunrise: at(p.sunrise), sunset: at(p.sunset), moonrise: at(p.moonrise) };
}
exports.skyOf = skyOf;
/** Part `n` (1-based) of `parts` equal parts from `from` to `to`. */
function part(from, to, parts, n) {
    if (!from || !to)
        return null;
    const step = (to.getTime() - from.getTime()) / parts;
    return { start: new Date(from.getTime() + (n - 1) * step), end: new Date(from.getTime() + n * step) };
}
const madhyahna = (day) => part(day.sunrise, day.sunset, DAY_PARTS, MADHYAHNA_PART);
exports.madhyahna = madhyahna;
const aparahna = (day) => part(day.sunrise, day.sunset, DAY_PARTS, APARAHNA_PART);
exports.aparahna = aparahna;
const nishita = (day, next) => part(day.sunset, next.sunrise, NIGHT_MUHURTAS, NISHITA_MUHURTA);
exports.nishita = nishita;
const moonrise = (day) => day.moonrise && { start: day.moonrise, end: day.moonrise };
exports.moonrise = moonrise;
/**
 * Is today the vrat day of tithi `index`, kept in the window (Madhyahna,
 * moonrise, Nishita) it prevails in? Drik: Vinayaka Chaturthi at Madhyahna,
 * Sankashti Chaturthi at moonrise, Masik Shivaratri at Nishita. In two windows
 * the longer overlap wins and the first on a tie, as for Pradosh: Vinayaka on
 * New Delhi 2 Dec 2027 (2h05 of Madhyahna, not 1 Dec's 1h31), Sankashti on
 * 3 Jun 2026 (moonrise both days). ponytail: a tithi between two windows takes
 * the one after it, as Pradosh does; Drik's New Delhi 2025-2028 lists have no
 * such case, so that branch is unverified. A day with no moonrise has no Sankashti.
 */
function keptInWindow(elong, index, [yesterday, today, tomorrow]) {
    if (!today)
        return false;
    const tithiAt = (t) => Math.floor(elong(t) / lunation_1.DEGREES_PER_TITHI);
    const touches = (w) => !!w && (tithiAt(w.start) === index || tithiAt(w.end) === index);
    if (!touches(today))
        return skipped(tithiAt, index, [yesterday, today]);
    const start = (0, lunation_1.elongationTime)(elong, index * lunation_1.DEGREES_PER_TITHI, today.start).getTime();
    const end = (0, lunation_1.elongationTime)(elong, (index + 1) * lunation_1.DEGREES_PER_TITHI, today.end).getTime();
    const overlap = (w) => (touches(w) ? Math.max(0, Math.min(w.end.getTime(), end) - Math.max(w.start.getTime(), start)) : -1);
    const mine = overlap(today);
    return overlap(yesterday) < mine && overlap(tomorrow) <= mine;
}
exports.keptInWindow = keptInWindow;
/** Did tithi `index` fall wholly between yesterday's window and today's? */
function skipped(tithiAt, index, [yesterday, today]) {
    if (!yesterday || !today)
        return false;
    return tithiAt(yesterday.end) === index - 1 && tithiAt(today.start) === index + 1;
}
/**
 * Is today the first day whose window ends after tithi `index` begins? Drik
 * (drikpanchang.com/vrats/purnimasidates.html): the Purnima fast moves to the
 * Chaturdashi day only when Purnima begins by that day's Madhyahna (New Delhi
 * 23 Dec 2026, not 24 Dec). Darsha Amavasya, the Amavasya fast, is the same
 * with Aparahna: New Delhi 7 Mar 2027, Amavasya from 1:46 PM, and 17 Feb 2026,
 * from 5:34 PM the day before.
 */
function beginsBy(elong, index, [yesterday, today]) {
    if (!yesterday || !today)
        return false;
    const start = index * lunation_1.DEGREES_PER_TITHI;
    return (0, index_1.normalizeAngle)(elong(today.end) - start) < (0, index_1.normalizeAngle)(elong(today.end) - elong(yesterday.end));
}
exports.beginsBy = beginsBy;
/** Sidereal sign of the Sun at `dt`, 0 = Mesha. */
const sunSignAt = (dt) => Math.floor((0, longitudes_1.computeLongitudes)(dt, (0, longitudes_1.lahiriAyanamsa)(dt)).sunLon / DEGREES_PER_SIGN);
/**
 * Is today Sankranti: the Sun enters a sign between today's local midnight and
 * tomorrow's? Except Makara after sunset, kept the next day as Drik does
 * (Makara Sankranti 15 Jan 2027, entry 9:14 PM on the 14th). ponytail: the
 * other night rules (Karka after midnight kept the day before) are not
 * modelled; Drik's New Delhi 2025-2028 lists need none.
 */
function isSankranti([yesterday, today, tomorrow]) {
    const makaraAfterSunset = (day, next) => !!day.sunset && sunSignAt(day.sunset) !== MAKARA && sunSignAt(next.midnight) === MAKARA;
    if (makaraAfterSunset(yesterday, today))
        return true;
    return sunSignAt(today.midnight) !== sunSignAt(tomorrow.midnight) && !makaraAfterSunset(today, tomorrow);
}
exports.isSankranti = isSankranti;
