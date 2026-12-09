"use strict";
// Moments on the moon-sun elongation (moon minus sun, 0-360°; the ayanamsa
// cancels, so sidereal or tropical gives the same answer). A tithi is 12° of it.
Object.defineProperty(exports, "__esModule", { value: true });
exports.lunarMonth = exports.monthNewMoon = exports.elongationTime = exports.DEGREES_PER_TITHI = void 0;
exports.DEGREES_PER_TITHI = 12;
const DAY_MS = 86400000;
// The moon gains 10-15°/day on the sun; stepping by the mean rate shrinks the
// error at least fourfold per step, so 8 steps take a two-day miss to about a second.
const MEAN_DEGREES_PER_DAY = 12.19;
const STEPS = 8;
/** When the elongation reaches `target` degrees, starting from a guess `near` (within about a day). */
function elongationTime(elong, target, near) {
    let t = near.getTime();
    for (let i = 0; i < STEPS; i++) {
        const miss = ((elong(new Date(t)) - target) % 360 + 540) % 360 - 180;
        t -= (miss / MEAN_DEGREES_PER_DAY) * DAY_MS;
    }
    return new Date(t);
}
exports.elongationTime = elongationTime;
/** The new moon (elongation 0°) most recently before `t`. */
function lastNewMoon(elong, t) {
    const guess = new Date(t.getTime() - (elong(t) / MEAN_DEGREES_PER_DAY) * DAY_MS);
    return elongationTime(elong, 0, guess);
}
/**
 * The new moon that opens the amanta month a civil day belongs to. The day is
 * named by the tithi at its sunrise, except that a Pratipada which begins after
 * sunrise and is over before the next one (kshaya) gives its day to the new
 * month: Lucknow 19 Mar 2026 has Amavasya at sunrise and is still Drik's
 * Chaitra Shukla Pratipada.
 */
function monthNewMoon(elong, sunrise, nextSunrise) {
    const newMoon = lastNewMoon(elong, nextSunrise);
    if (newMoon < sunrise || elong(nextSunrise) >= exports.DEGREES_PER_TITHI)
        return newMoon;
    return lastNewMoon(elong, new Date(newMoon.getTime() - DAY_MS));
}
exports.monthNewMoon = monthNewMoon;
const SYNODIC_DAYS = 29.53;
const KRISHNA_START = 180; // Krishna Pratipada begins
/**
 * By the tithi at sunrise, with no kshaya exception: Drik's day panchang puts
 * Lucknow 19 Mar 2026 (Amavasya at sunrise, Pratipada wholly inside the day)
 * in Phalguna amanta / Chaitra purnimanta, Krishna paksha, though the samvat
 * turns that day (monthNewMoon); and 24 Dec 2026 (Purnima at sunrise, Krishna
 * Pratipada inside the day) in Margashirsha purnimanta.
 * ponytail: Kshaya masa (two sankrantis in one month) is not detected; the
 * month takes the first sign's name. None is due before 2124.
 */
function lunarMonth(elong, sunSignAt, sunrise) {
    const opener = lastNewMoon(elong, sunrise);
    const sign = sunSignAt(opener);
    const nextNewMoon = elongationTime(elong, 0, new Date(opener.getTime() + SYNODIC_DAYS * DAY_MS));
    return { sign, adhik: sunSignAt(nextNewMoon) === sign, krishna: elong(sunrise) >= KRISHNA_START };
}
exports.lunarMonth = lunarMonth;
