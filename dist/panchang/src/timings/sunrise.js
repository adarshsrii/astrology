"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sunRiseSet = void 0;
/**
 * Sunrise and sunset: the Sun's upper limb on a sea-level horizon, with 34′ of
 * refraction, from the VSOP87 Sun. The US Naval Observatory and Drik Panchang
 * use this definition: every one of sunrise.check.js's 240 USNO events falls in
 * USNO's minute, 234 print the same minute, and Drik's minute on 224 of 240
 * page events (drik.check.js). SunCalc, which 2.x used, ran ~78 s late.
 */
const astro_1 = require("../calculations/astro");
const DEG = 180 / Math.PI;
const REFRACTION_DEG = 34 / 60;
const SUN_SEMIDIAMETER_AT_1AU_DEG = 959.63 / 3600;
const SIDEREAL_DEG_PER_DAY = 360.98564736629;
const ITERATIONS = 6; // each step lands within ~0.1 s of the last after four
const FULL_TURN = 360;
const HALF_TURN = 180;
/** Signed degrees in (-180, 180]. */
const signed = (deg) => ((((deg + HALF_TURN) % FULL_TURN) + FULL_TURN) % FULL_TURN) - HALF_TURN;
/** Hour angle of the Sun, degrees in (-180, 180]: 0 at the meridian. */
function hourAngleDeg(jd, lon) {
    return signed((0, astro_1.apparentSiderealTimeDeg)(jd) + lon - (0, astro_1.equatorial)(jd, 'Sun').ra * DEG);
}
/**
 * The rising before (or setting after) the day's solar noon; null when the Sun
 * stays up or down. It starts from the Sun's transit, not the clock's noon: where
 * the clock runs far ahead of the Sun (Reykjavik, 1.5 h), a midsummer sunset
 * just past midnight is over 180° of hour angle from clock noon, and the nearest
 * crossing was the evening before.
 */
function sunEvent(noon, site, rising) {
    const phi = Number(site.lat) / DEG;
    const lon = Number(site.lon);
    let jd = (0, astro_1.julianDayUT)(noon);
    jd -= hourAngleDeg(jd, lon) / SIDEREAL_DEG_PER_DAY;
    for (let i = 0; i < ITERATIONS; i++) {
        const sun = (0, astro_1.equatorial)(jd, 'Sun');
        const h0 = -(REFRACTION_DEG + SUN_SEMIDIAMETER_AT_1AU_DEG / sun.distanceAU) / DEG;
        const cosH = (Math.sin(h0) - Math.sin(phi) * Math.sin(sun.dec)) / (Math.cos(phi) * Math.cos(sun.dec));
        if (Math.abs(cosH) > 1)
            return null;
        const target = (rising ? -1 : 1) * Math.acos(cosH) * DEG;
        const hourAngle = (0, astro_1.apparentSiderealTimeDeg)(jd) + lon - sun.ra * DEG;
        jd += signed(target - hourAngle) / SIDEREAL_DEG_PER_DAY;
    }
    return (0, astro_1.dateFromJulianDayUT)(jd);
}
/** Sunrise and sunset of the day whose local noon is given. */
function sunRiseSet(noon, site) {
    return { sunrise: sunEvent(noon, site, true), sunset: sunEvent(noon, site, false) };
}
exports.sunRiseSet = sunRiseSet;
